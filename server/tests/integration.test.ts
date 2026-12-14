// Runs only against a disposable SQL Server test database, never the owner's LittleGem.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import sql from "mssql";
import sharp from "sharp";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app.js";
import { hashPassword } from "../src/security.js";
import { database } from "../src/db.js";
test(
  "SQL Server: permissions, deleted-account audit, price snapshots, COD, concurrent stock and retries",
  { skip: process.env.RUN_SQL_TESTS !== "true", timeout: 180000 },
  async () => {
    const name = "LittleGemTest_" + randomUUID().replaceAll("-", "");
    const config = {
      server: process.env.TEST_SQL_HOST || "localhost",
      port: Number(process.env.TEST_SQL_PORT || 1433),
      user: "sa",
      password: process.env.TEST_SQL_PASSWORD!,
      options: { encrypt: true, trustServerCertificate: true },
      requestTimeout: 60000,
    };
    const admin = await new sql.ConnectionPool(config).connect();
    let setup: sql.ConnectionPool | undefined;
    const login = "lgtest_" + randomUUID().replaceAll("-", "");
    const password = randomUUID() + "aA!";
    try {
      await admin
        .request()
        .query(
          `CREATE DATABASE [${name}]; CREATE LOGIN [${login}] WITH PASSWORD='${password}';`,
        );
      setup = await new sql.ConnectionPool({
        ...config,
        database: name,
      }).connect();
      for (const file of [
        "01_schema.sql",
        "02_catalog_views.sql",
        "05_store_backend.sql",
        "05_store_backend.sql",
      ]) {
        const source = (
          await fs.readFile("../little-gem-database/" + file, "utf8")
        ).replaceAll("[LittleGem]", `[${name}]`);
        for (const batch of source.split(/^GO\s*$/im))
          if (batch.trim()) await setup.request().batch(batch);
      }
      // Apply actual application permissions instead of testing as db_owner.
      const permission = (
        await fs.readFile(
          "../little-gem-database/06_app_permissions.sql",
          "utf8",
        )
      ).replaceAll("[LittleGem]", `[${name}]`);
      for (const batch of permission.split(/^GO\s*$/im))
        if (batch.trim()) await setup.request().batch(batch);
      const profileMigration = (await fs.readFile('../little-gem-database/07_customer_profile.sql', 'utf8')).replaceAll('[LittleGem]', `[${name}]`);
      for (const batch of profileMigration.split(/^GO\s*$/im)) if (batch.trim()) await setup.request().batch(batch);
      const programs = (await fs.readFile('../little-gem-database/09_special_programs.sql', 'utf8')).replaceAll('[LittleGem]', `[${name}]`);
      for (const batch of programs.split(/^GO\s*$/im)) if (batch.trim()) await setup.request().batch(batch);
      const deletion = (await fs.readFile('../little-gem-database/11_catalog_deletion.sql', 'utf8')).replaceAll('[LittleGem]', `[${name}]`);
      for (const batch of deletion.split(/^GO\s*$/im)) if (batch.trim()) await setup.request().batch(batch);
      const carts = (await fs.readFile('../little-gem-database/12_account_carts.sql', 'utf8')).replaceAll('[LittleGem]', `[${name}]`);
      for (const batch of carts.split(/^GO\s*$/im)) if (batch.trim()) await setup.request().batch(batch);
      const reviews = (await fs.readFile('../little-gem-database/13_product_reviews.sql', 'utf8')).replaceAll('[LittleGem]', `[${name}]`);
      for (const batch of [reviews, reviews].join('\nGO\n').split(/^GO\s*$/im)) if (batch.trim()) await setup.request().batch(batch);
      await setup
        .request()
        .query(
          `CREATE USER [${login}] FOR LOGIN [${login}]; ALTER ROLE little_gem_app ADD MEMBER [${login}];`,
        );
      Object.assign(process.env, {
        DB_HOST: config.server,
        DB_PORT: String(config.port),
        DB_NAME: name,
        DB_USER: login,
        DB_PASSWORD: password,
        DB_TRUST_CERTIFICATE: "true",
      });
      const accountPassword = randomUUID() + "aA!5";
      const hash = await hashPassword(accountPassword);
      await setup
        .request()
        .input("hash", hash)
        .query(
          "INSERT dbo.Customers(Email,FullName,AccountRole) VALUES('owner@example.test',N'Chủ cửa hàng','owner'); INSERT dbo.CustomerCredentials(CustomerId,PasswordHash) SELECT CustomerId,@hash FROM dbo.Customers WHERE AccountRole='owner';",
        );
      const app = createApp();
      const owner = request.agent(app),
        seller = request.agent(app),
        buyer = request.agent(app),
        buyer2 = request.agent(app);
      const post = (agent: any, url: string, body: any) =>
        agent
          .post("/api" + url)
          .set("X-Little-Gem", "1")
          .send(body)
          .on("response", (res: any) => {
            if (res.status >= 400)
              console.log("API test response", res.status, res.body);
          });
      const patch = (agent: any, url: string, body: any) =>
        agent
          .patch("/api" + url)
          .set("X-Little-Gem", "1")
          .send(body)
          .on("response", (res: any) => {
            if (res.status >= 400)
              console.log("API test response", res.status, res.body);
          });
      const put = (agent: any, url: string, body: any) =>
        agent
          .put("/api" + url)
          .set("X-Little-Gem", "1")
          .send(body)
          .on("response", (res: any) => {
            if (res.status >= 400)
              console.log("API test response", res.status, res.body);
          });
      await post(owner, "/auth/login", {
        email: "owner@example.test",
        password: accountPassword,
      }).expect(200);
      const staff = (
        await post(owner, "/admin/accounts", {
          name: "Nhân viên đã nghỉ",
          email: "staff@example.test",
          password: accountPassword,
        }).expect(201)
      ).body;
      await post(seller, "/auth/login", {
        email: "staff@example.test",
        password: accountPassword,
      }).expect(200);
      for (const [agent, email] of [
        [buyer, "buyer@example.test"],
        [buyer2, "buyer2@example.test"],
      ] as const) {
        await post(agent, "/auth/register", {
          name: "Khách hàng",
          email,
          password: accountPassword,
        }).expect(201);
        await post(agent, "/auth/login", {
          email,
          password: accountPassword,
        }).expect(200);
      }
      await buyer.get("/api/admin/products").expect(403);
      await seller.get("/api/admin/accounts").expect(403);
      const region = (
        await post(owner, "/admin/shipping-regions", {
          name: "Khu vực thử nghiệm",
          fee: 20000,
          active: true,
        }).expect(201)
      ).body;
      const profile = { name: 'Hồ sơ đã sửa', email: 'buyer@example.test', phone: '0923456789', gender: 'female', dateOfBirth: '2000-02-29' };
      await setup.request().query("UPDATE dbo.Customers SET EmailVerifiedAt=SYSUTCDATETIME() WHERE Email='buyer@example.test'");
      await patch(buyer, '/account/profile', { ...profile, email: 'updated-buyer@example.test' }).expect(204);
      assert.equal((await setup.request().query("SELECT EmailVerifiedAt FROM dbo.Customers WHERE Email='updated-buyer@example.test'")).recordset[0].EmailVerifiedAt, null);
      await patch(buyer, '/account/profile', profile).expect(204);
      const avatarImage = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#cc9723' } }).png().toBuffer();
      const avatar = (await buyer.post('/api/account/avatar').set('X-Little-Gem', '1').attach('image', avatarImage, 'test-avatar.png').expect(201)).body;
      try {
        assert.match(avatar.url, /^\/uploads\/avatar-[a-f0-9-]+\.webp$/);
        assert.equal((await buyer.get('/api/account/profile').expect(200)).body.avatarUrl, avatar.url);
        const metadata = await sharp('uploads/' + avatar.url.split('/').pop()).metadata();
        assert.equal(metadata.width, 384); assert.equal(metadata.format, 'webp');
        await buyer.post('/api/account/avatar').set('X-Little-Gem', '1').attach('image', Buffer.from('<svg/>'), 'invalid.svg').expect(400);
      } finally { await fs.unlink('uploads/' + avatar.url.split('/').pop()); }

      assert.equal((await buyer.get('/api/account/profile').expect(200)).body.name, profile.name);
      await patch(buyer, '/account/profile', { ...profile, dateOfBirth: '2001-02-29' }).expect(400);
      const savedAddress = (await post(buyer, '/account/addresses', { recipient: profile.name, phone: profile.phone, address: '123 Đường A', ward: 'Phường A', regionId: region.id, isDefault: true }).expect(201)).body;
      const secondAddress = (await post(buyer, '/account/addresses', { recipient: profile.name, phone: profile.phone, address: '456 Đường B', ward: 'Phường B', regionId: region.id, isDefault: true }).expect(201)).body;
      let savedProfile = (await buyer.get('/api/account/profile').expect(200)).body;
      assert.equal(savedProfile.addresses.length, 2);
      assert.equal(savedProfile.addresses.filter((address: any) => address.isDefault).length, 1);
      assert.equal(savedProfile.addresses.find((address: any) => address.isDefault).id, secondAddress.id);
      await patch(buyer2, '/account/addresses/' + savedAddress.id + '/default', {}).expect(404);
      assert.equal((await buyer2.get('/api/account/profile').expect(200)).body.addresses.length, 0);
      await patch(buyer, '/account/addresses/' + savedAddress.id + '/default', {}).expect(204);
      savedProfile = (await buyer.get('/api/account/profile').expect(200)).body;
      assert.equal(savedProfile.addresses.find((address: any) => address.isDefault).id, savedAddress.id);
      const product = {
        code: "VONG-01",
        slug: "vong-test",
        name: "Vòng thử nghiệm",
        phoneticName: "test",
        category: "bracelet",
        element: "thuy",
        material: "Đá",
        listPrice: 150000,
        salePrice: 100000,
        status: "active",
        collections: ["bestSelling", "justArrived"],
        images: ["default", "main", "background"].map((role) => ({
          role,
          url: "/assets/test.png",
          alt: "Vòng",
          sort: 0,
        })),
        story: [{ body: "Câu chuyện thử nghiệm" }],
      };
      const p = (await post(seller, "/admin/products", product).expect(201))
        .body;
      let row = (await seller.get("/api/admin/products/" + p.id).expect(200))
        .body;
      const stock = {
        delta: 2,
        reason: "Nhập thử",
        requestKey: randomUUID(),
        version: row.version,
      };
      await post(seller, `/admin/products/${p.id}/stock`, stock).expect((r) =>
        assert.equal(
          r.status,
          200,
          JSON.stringify({ body: r.body, version: row.version }),
        ),
      );
      await post(seller, `/admin/products/${p.id}/stock`, stock).expect((r) =>
        assert.equal(
          r.status,
          200,
          JSON.stringify({ body: r.body, version: row.version }),
        ),
      );
      const catalog = (
        await buyer.get("/api/products?collection=bestSelling").expect(200)
      ).body;
      assert.equal(catalog[0].stockQuantity, 2);
      assert.equal(catalog[0].currency, "VND");
      assert.equal(catalog[0].collections.length, 2);
      assert.equal(catalog[0].ProductCode, undefined);
      const guest = request(app);
      const remove = (agent: any, path: string, body: object) =>
        agent.delete('/api/admin/' + path).set('X-Little-Gem', '1').send(body);
      const banner = { productId: p.id, bannerUrl: '/assets/banner.webp', sortOrder: 2, active: true };
      await guest.get('/api/admin/special-programs').expect(401);
      await post(buyer, '/admin/special-programs', banner).expect(403);
      await post(seller, '/admin/special-programs', { ...banner, bannerUrl: 'javascript:void(0)' }).expect(400);
      await post(owner, '/admin/special-programs', { ...banner, productId: '999999' }).expect(404);
      await post(seller, '/admin/special-programs', banner).expect(201);
      const [saved] = (await owner.get('/api/admin/special-programs').expect(200)).body;
      const update = { ...banner, version: saved.version, active: false };
      await put(owner, '/admin/special-programs/' + saved.id, update).expect(200);
      await put(owner, '/admin/special-programs/' + saved.id, update).expect(409);
      await guest.get('/api/special-programs').expect(200, []);
      await post(owner, '/admin/special-programs', banner).expect(201);
      await post(owner, '/admin/special-programs', { ...banner, bannerUrl: '/assets/first.webp', sortOrder: 1 }).expect(201);
      const slides = (await guest.get('/api/special-programs').expect(200)).body;
      assert.deepEqual(slides.map((s: any) => s.bannerUrl), ['/assets/first.webp', banner.bannerUrl]);
      assert.equal(slides[0].slug, product.slug);
      assert.equal(slides[0].code, undefined);
      await guest.get('/api/products/' + slides[0].slug).expect(200);
      // Deleting one banner must leave its product and other banners untouched.
      const banners = (await seller.get('/api/admin/special-programs').expect(200)).body;
      const first = banners.find((b: any) => b.id === slides[0].id);
      const bannerPath = 'special-programs/' + first.id;
      await remove(guest, bannerPath, first).expect(401);
      await remove(buyer, bannerPath, first).expect(403);
      await remove(owner, bannerPath, {}).expect(400);
      await remove(owner, 'special-programs/' + saved.id, saved).expect(409);
      await remove(seller, bannerPath, { version: first.version }).expect(204);
      await remove(owner, bannerPath, first).expect(409);
      await put(owner, '/admin/' + bannerPath, first).expect(409);
      await guest.get('/api/special-programs').expect(200, [slides[1]]);
      assert.equal((await owner.get('/api/admin/special-programs')).body.length, 2);
      await guest.get('/api/products/' + product.slug).expect(200);
      const orderBody = {
        requestKey: randomUUID(),
        expectedTotal: 120000,
        items: [{ productId: p.id, quantity: 1 }],
        regionId: region.id,
        recipient: "Khách hàng",
        phone: "0901234567",
        address: "123 Đường thử nghiệm",
        ward: "Phường thử nghiệm",
      };
      const a = (await buyer.get('/api/auth/me')).body.id;
      const b = (await buyer2.get('/api/auth/me')).body.id;
      if (process.env.RUN_CART_BROWSER === 'true') {
        const { verifyCartDevices } = await import('./cart-devices.js');
        await verifyCartDevices('buyer2@example.test', accountPassword, product.slug);
      }
      const item = { productId: p.id, quantity: 1 };
      const cartOf = async (agent: any) => (await agent.get('/api/cart').expect(200)).body.items;
      await guest.get('/api/cart').expect(401);
      const secondDevice = request.agent(app);
      await post(secondDevice, '/auth/login', { email: profile.email, password: accountPassword }).expect(200);
      await Promise.all([buyer, secondDevice].map(agent =>
        post(agent, '/cart', { ...item, customerId: a }).expect(200)));
      assert.deepEqual(await cartOf(secondDevice), [{ ...item, quantity: 2 }]);
      await put(secondDevice, '/cart', { ...item, customerId: a, expectedQuantity: 1, quantity: 0 }).expect(409);
      const staleOrder = await post(secondDevice, '/orders', { ...orderBody, customerId: a }).expect(409);
      assert.equal(staleOrder.body.code, 'CHECKOUT_CHANGED');
      await post(buyer, '/cart/import', { customerId: a, items: [item] }).expect(200);
      await post(buyer, '/cart', { ...item, customerId: a }).expect(409);
      assert.deepEqual(await cartOf(buyer2), []);
      await put(buyer2, '/cart', { ...item, customerId: a, expectedQuantity: 1, quantity: 0 }).expect(409);
      await post(buyer2, '/cart/import', { customerId: a, items: [item] }).expect(409);
      await post(buyer2, '/cart/import', { customerId: b, items: [item] }).expect(200);
      await post(buyer2, '/cart/import', { customerId: b, items: [item] }).expect(200);
      await post(buyer2, '/orders', { ...orderBody, customerId: a }).expect(409);
      assert.deepEqual(await cartOf(buyer), [{ ...item, quantity: 2 }]);
      assert.deepEqual(await cartOf(buyer2), [item]);
      await put(secondDevice, '/cart', { ...item, customerId: a, expectedQuantity: 2 }).expect(200);
      assert.deepEqual(await cartOf(buyer), [item]);
      await post(buyer, "/orders", { ...orderBody, expectedTotal: 1 }).expect(
        409,
      );
      // A failed final write must roll back the order AND stock already deducted.
      await setup.request().batch("CREATE TRIGGER dbo.TestRejectPayment ON dbo.Payments AFTER INSERT AS BEGIN THROW 51000, 'Simulated payment persistence failure', 1; END");
      try {
        await post(buyer2, "/orders", { ...orderBody, customerId: b }).expect(500);
        assert.deepEqual(await cartOf(buyer2), [item]);
        const untouched = (await buyer2.get('/api/account/profile')).body;
        assert.equal(untouched.phone, null);
        assert.deepEqual(untouched.addresses, []);
        const counts = (await setup.request().query("SELECT (SELECT COUNT(*) FROM dbo.Orders) orders, (SELECT COUNT(*) FROM dbo.OrderItems) items, (SELECT COUNT(*) FROM dbo.InventoryMovements WHERE MovementType='sale') sales, (SELECT COUNT(*) FROM dbo.AuditEvents WHERE Action='order.create') audits")).recordset[0];
        assert.deepEqual(counts, { orders: 0, items: 0, sales: 0, audits: 0 });
        assert.equal((await owner.get("/api/admin/products/" + p.id)).body.stockQuantity, 2);
      } finally { await setup.request().query("DROP TRIGGER dbo.TestRejectPayment"); }
      await setup.request().input("id", region.id).query("UPDATE dbo.ShippingRegions SET IsActive=0 WHERE RegionId=@id");
      await post(buyer, "/orders", orderBody).expect(409);
      await setup.request().input("id", region.id).query("UPDATE dbo.ShippingRegions SET IsActive=1 WHERE RegionId=@id");
      await post(buyer, "/orders", { ...orderBody, items: [{ productId: p.id, quantity: 3 }] }).expect(409);
      // Browser-supplied prices and fees are ignored; only expectedTotal is compared.
      const duplicate = await Promise.all([0, 1].map(() => post(buyer, "/orders", {
        ...orderBody, subtotal: 1, shipping: 0, total: 1,
        items: [{ ...orderBody.items[0], price: 1 }],
      })));
      assert(duplicate.some(response => response.status === 201));
      for (const response of duplicate) assert([201, 409].includes(response.status));
      const order = (await post(buyer, "/orders", orderBody).expect(201)).body;
      for (const response of duplicate.filter(response => response.status === 201)) assert.equal(response.body.id, order.id);
      assert.equal((await setup.request().query("SELECT COUNT(*) count FROM dbo.Orders")).recordset[0].count, 1);
      const unchangedProfile = (await buyer.get('/api/account/profile')).body;
      assert.deepEqual(unchangedProfile.addresses, savedProfile.addresses);
      assert.equal(unchangedProfile.name, profile.name);
      assert.equal(unchangedProfile.phone, profile.phone);
      assert.equal(unchangedProfile.id, a);
      assert.equal((await owner.get("/api/admin/products/" + p.id)).body.stockQuantity, 1);
      const created = (await buyer.get("/api/orders/" + order.id)).body;
      assert.equal(created.subtotal, 100000); assert.equal(created.shipping, 20000); assert.equal(created.total, 120000);
      assert.equal(created.status, "confirmed");
      assert.equal(created.payments[0].status, "pending");
      assert.deepEqual(created.history.map((event: any) => event.toStatus), ["pending", "confirmed"]);
      assert.equal(created.history[1].actorName, "Hệ thống");
      await post(buyer, "/orders", { ...orderBody, address: "Một địa chỉ khác" }).expect(409);
      await post(buyer2, "/orders", orderBody).expect(409);

      assert.equal(
        (await post(buyer, "/orders", orderBody).expect(201)).body.id,
        order.id,
      );
      await buyer2.get("/api/orders/" + order.id).expect(404);
      let detail = (await buyer.get("/api/orders/" + order.id)).body;
      await patch(buyer2, `/orders/${order.id}/status`, {
        status: "cancelled",
        version: detail.version,
        reason: "Không phải đơn của tôi",
      }).expect(403);
      assert.equal((await buyer.get("/api/orders")).body.length, 1);
      assert.equal((await buyer2.get("/api/orders")).body.length, 0);
      await patch(buyer, `/orders/${order.id}/status`, { status: "confirmed", version: detail.version, reason: "Không được tự xác nhận" }).expect(403);
      const staleVersion = detail.version;
      await patch(buyer, `/orders/${order.id}/status`, { status: "delivered", version: detail.version, reason: "Quá sớm" }).expect(409);
      await patch(buyer, `/orders/${order.id}/status`, { status: "shipped", version: detail.version, reason: "Tự giao" }).expect(403);
      await patch(owner, `/orders/${order.id}/status`, { status: "processing", version: detail.version, reason: "Chuẩn bị đơn" }).expect(204);
      detail = (await buyer.get("/api/orders/" + order.id)).body;
      await patch(buyer, `/orders/${order.id}/status`, { status: "cancelled", version: staleVersion, reason: "Phiên bản cũ" }).expect(409);
      await setup.request().batch("CREATE TRIGGER dbo.TestRejectCancellation ON dbo.OrderStatusHistory AFTER INSERT AS BEGIN IF EXISTS(SELECT 1 FROM inserted WHERE ToStatus='cancelled') THROW 51000, 'Simulated cancellation failure', 1; END");
      try {
        await patch(buyer, `/orders/${order.id}/status`, { status: "cancelled", version: detail.version, reason: "Thử rollback" }).expect(500);
        assert.equal((await owner.get("/api/admin/products/" + p.id)).body.stockQuantity, 1);
        const unchanged = (await buyer.get("/api/orders/" + order.id)).body;
        assert.equal(unchanged.status, "processing");
        assert.equal(unchanged.payments[0].status, "pending");
      } finally { await setup.request().query("DROP TRIGGER dbo.TestRejectCancellation"); }
      const cancellations = await Promise.all([0, 1].map(() => patch(buyer, `/orders/${order.id}/status`, {
        status: "cancelled", version: detail.version, reason: "Hủy thử",
      })));
      assert.ok(cancellations.every(result => result.status === 204));
      const cancelled = (await buyer.get("/api/orders/" + order.id)).body;
      assert.equal(cancelled.history.filter((h: any) => h.toStatus === "cancelled").length, 1);
      assert.equal(cancelled.payments[0].status, "cancelled");
      await patch(buyer, `/orders/${order.id}/status`, { status: "delivered", version: cancelled.version, reason: "Đã hủy" }).expect(409);
      assert.equal((await buyer.get("/api/orders")).body[0].paymentStatus, "cancelled");
      const cancelCounts = (await setup.request().input("id", order.id).query("SELECT (SELECT COUNT(*) FROM dbo.InventoryMovements WHERE OrderId=@id AND MovementType='cancellation') movements, (SELECT COUNT(*) FROM dbo.AuditEvents WHERE Action='order.cancelled') audits")).recordset[0];
      assert.deepEqual(cancelCounts, { movements: 1, audits: 1 });
      await patch(buyer, `/orders/${order.id}/status`, {
        status: "cancelled",
        version: detail.version,
        reason: "Gửi lặp",
      }).expect(204);
      assert.equal(
        (await owner.get("/api/admin/products/" + p.id)).body.stockQuantity,
        2,
      );
      // B checks out without changing A's cart. A retry must not remove a later addition.
      const firstCheckout = { ...orderBody, customerId: b, requestKey: randomUUID(),
        phone: '0912345678', recipient: 'Người nhận B' };
      const placed = (await post(buyer2, '/orders', firstCheckout).expect(201)).body;
      assert.deepEqual(await cartOf(buyer2), []);
      assert.deepEqual(await cartOf(buyer), [item]);
      await post(buyer2, '/cart', { ...item, customerId: b }).expect(200);
      await post(buyer2, '/orders', firstCheckout).expect(201);
      assert.deepEqual(await cartOf(buyer2), [item]);
      await put(buyer2, '/cart', { ...item, customerId: b, expectedQuantity: 1, quantity: 0 }).expect(200);
      const filled = (await buyer2.get('/api/account/profile')).body;
      assert.equal(filled.phone, firstCheckout.phone);
      assert.equal(filled.addresses.length, 1);
      assert.deepEqual(filled.addresses[0], { id: filled.addresses[0].id, recipient: firstCheckout.recipient,
        phone: firstCheckout.phone, address: orderBody.address, ward: orderBody.ward,
        region: 'Khu vực thử nghiệm', regionId: region.id, isDefault: true });
      await patch(buyer2, '/orders/' + placed.id + '/status', { status: 'cancelled',
        version: (await buyer2.get('/api/orders/' + placed.id)).body.version, reason: 'Hoàn kho thử' }).expect(204);
      row = (await owner.get("/api/admin/products/" + p.id)).body;
      await put(owner, "/admin/products/" + p.id, {
        ...row,
        listPrice: 200000,
        salePrice: 120000,
        name: "Tên sản phẩm đã đổi",
        material: "Chất liệu đã đổi",
      }).expect(200);
      await put(owner, "/admin/products/" + p.id, {
        ...row,
        name: "Stale change",
      }).expect(409);
      assert.equal(
        (await buyer.get("/api/orders/" + order.id)).body.items[0].price,
        100000,
      );
      const snapshot = (await setup.request().input("id", order.id).query("SELECT DisplayName name,Material material,UnitPrice price,DefaultImageUrl image FROM dbo.OrderItems WHERE OrderId=@id")).recordset[0];
      assert.deepEqual(snapshot, { name: product.name, material: product.material, price: 100000, image: "/assets/test.png" });
      // Two simultaneous requests compete for the final two pieces: only one order with quantity 2 may commit.
      const concurrent = await Promise.all([
        post(buyer, "/orders", {
          ...orderBody,
          requestKey: randomUUID(),
          items: [{ productId: p.id, quantity: 2 }],
          expectedTotal: 260000,
        }),
        post(buyer2, "/orders", {
          ...orderBody,
          requestKey: randomUUID(),
          items: [{ productId: p.id, quantity: 2 }],
          expectedTotal: 260000,
        }),
      ]);
      assert.equal(
        concurrent.filter((r) => r.status === 201).length,
        1,
        JSON.stringify(
          concurrent.map((r) => ({ status: r.status, body: r.body })),
        ),
      );
      assert.equal(
        (await owner.get("/api/admin/products/" + p.id)).body.stockQuantity,
        0,
      );
      const sold = concurrent.find((r) => r.status === 201)!.body;
      const soldBuyer = concurrent[0].status === 201 ? buyer : buyer2;
      const otherBuyer = soldBuyer === buyer ? buyer2 : buyer;
      const reviewPath = `/products/${p.id}/reviews`;
      const publicReviews = () => guest.get('/api' + reviewPath).expect(200);
      assert.deepEqual((await publicReviews()).body, { total: 0, average: null, items: [], nextBefore: null, viewer: 'guest' });
      await post(guest, reviewPath, { rating: 5 }).expect(401);
      await post(otherBuyer, reviewPath, { rating: 4 }).expect(403);
      for (const status of ["processing", "shipped"]) {
        detail = (await owner.get("/api/orders/" + sold.id)).body;
        await patch(owner, `/orders/${sold.id}/status`, {
          status,
          version: detail.version,
          reason: "Xử lý thử nghiệm",
        }).expect(204);
        if (status === "shipped") {
          await post(soldBuyer, reviewPath, { rating: 5 }).expect(403);
          const shipped = (await soldBuyer.get("/api/orders/" + sold.id)).body;
          await patch(soldBuyer, `/orders/${sold.id}/status`, { status: "cancelled", version: shipped.version, reason: "Đã quá hạn" }).expect(409);
          const receipt = { status: 'delivered', version: shipped.version, reason: 'Ghi chú không đáng tin' };
          const path = `/orders/${sold.id}/status`;
          await patch(otherBuyer, path, receipt).expect(403);
          await patch(soldBuyer, path, { ...receipt, version: detail.version }).expect(409);
          await Promise.all([1, 2].map(() => patch(soldBuyer, path, receipt).expect(204)));
          const received = (await soldBuyer.get('/api/orders/' + sold.id)).body;
          assert.equal(received.status, 'delivered');
          assert.equal(received.payments[0].status, 'pending');
          assert.equal(received.history.filter((h: any) => h.toStatus === 'delivered').length, 1);
          assert.equal(received.history.at(-1).reason, 'Khách hàng xác nhận đã nhận hàng.');
          assert.equal(received.items[0].productId, p.id);
          assert.equal(received.items[0].reviewed, false);
          assert.equal((await owner.get("/api/admin/products/" + p.id)).body.stockQuantity, 0);
        }
      }
      assert.equal((await soldBuyer.get('/api' + reviewPath)).body.viewer, 'eligible');
      assert.equal((await soldBuyer.get('/api/orders/' + sold.id)).body.items[0].reviewSlug, product.slug);
      await post(soldBuyer, reviewPath, { rating: 3, customerId: soldBuyer === buyer ? b : a }).expect(409);
      await post(otherBuyer, reviewPath, { rating: 4 }).expect(403);
      for (const rating of [undefined, 0, 1.5, 6, "5"]) await post(soldBuyer, reviewPath, { rating }).expect(400);
      await post(soldBuyer, reviewPath, { rating: 3, comment: 'a'.repeat(1001) }).expect(400);
      const posted = await Promise.all([1, 2].map(() => post(soldBuyer, reviewPath, { rating: 4 })));
      assert.deepEqual(posted.map(response => response.status).sort(), [201, 409]);
      assert.equal(posted.find(r => r.status === 409)?.body.code, 'ALREADY_REVIEWED');
      const page = (await publicReviews()).body;
      assert.equal(page.total, 1);
      assert.equal(page.average, 4);
      assert.equal(page.items[0].comment, null);
      assert.deepEqual(Object.keys(page.items[0]).sort(), ['author', 'comment', 'createdAt', 'id', 'rating']);
      assert.ok(!page.items[0].author.includes('Khách hàng'));
      assert.equal((await soldBuyer.get('/api' + reviewPath)).body.viewer, 'reviewed');
      assert.equal((await soldBuyer.get('/api/orders/' + sold.id)).body.items[0].reviewed, true);
      const reviewedOrder = (await soldBuyer.get('/api/orders')).body.find((o: any) => o.id === sold.id);
      assert.equal(reviewedOrder.itemCount, 1);
      assert.equal(reviewedOrder.reviewedCount, 1);
      assert.equal(reviewedOrder.status, 'delivered');
      detail = (await owner.get("/api/orders/" + sold.id)).body;
      await patch(owner, `/orders/${sold.id}/status`, {
        status: "cancelled",
        version: detail.version,
        reason: "Quá muộn",
      }).expect(409);
      await post(owner, `/admin/orders/${sold.id}/collect-cod`, {}).expect(204);
      await post(owner, `/admin/orders/${sold.id}/collect-cod`, {}).expect(204);
      assert.equal(
        (await owner.get("/api/admin/statistics")).body.sales[0].received,
        260000,
      );
      await post(owner, "/admin/invoices/issue", {}).expect(503);
      // Six distinct delivered purchases exercise the public preview and the older page.
      row = (await owner.get('/api/admin/products/' + p.id)).body;
      await post(seller, `/admin/products/${p.id}/stock`, {
        ...stock, delta: 5, version: row.version, requestKey: randomUUID(),
      }).expect(200);
      for (let rating = 1; rating <= 5; rating++) {
        const reviewer = request.agent(app);
        const email = `reviewer${rating}@example.test`;
        await setup.request().input('email', email).input('hash', hash).query(`
          INSERT dbo.Customers(Email,FullName,AccountRole) VALUES(@email,N'Khách thử','customer');
          INSERT dbo.CustomerCredentials(CustomerId,PasswordHash) VALUES(SCOPE_IDENTITY(),@hash);`);
        await post(reviewer, '/auth/login', { email, password: accountPassword }).expect(200);
        const purchase = await post(reviewer, '/orders', { ...orderBody, expectedTotal: 140000, requestKey: randomUUID() }).expect(201);
        if (rating === 5 && process.env.RUN_REVIEW_BROWSER === 'true') {
          for (const status of ["processing", "shipped"]) {
            const live = (await owner.get('/api/orders/' + purchase.body.id).expect(200)).body;
            await patch(owner, `/orders/${purchase.body.id}/status`, { status, version: live.version, reason: 'Bàn giao' }).expect(204);
          }
          const { verifyReview } = await import('./review-browser.js');
          await verifyReview(email, accountPassword, purchase.body.id, product.slug);
        } else {
          await setup.request().input('id', purchase.body.id).query("UPDATE dbo.Orders SET OrderStatus='delivered' WHERE OrderId=@id");
          await post(reviewer, reviewPath, { rating, comment: `  Nhận xét ${rating}  ` }).expect(201);
        }
      }
      const preview = (await publicReviews()).body;
      assert.equal(preview.total, 6);
      assert.ok(Math.abs(preview.average - 19 / 6) < 0.001);
      assert.deepEqual(preview.items.map((r: any) => r.rating), [5, 4, 3, 2, 1]);
      assert.equal(preview.items[0].comment, 'Nhận xét 5');
      const olderReviews = (await guest.get('/api' + reviewPath + '?before=' + preview.nextBefore).expect(200)).body;
      assert.deepEqual(olderReviews.items, page.items);
      assert.equal(olderReviews.nextBefore, null);
      const regions = (await owner.get('/api/admin/shipping-regions').expect(200)).body;
      const shipping = regions.find((r: any) => r.id === region.id);
      await put(seller, '/admin/shipping-regions/' + region.id, { ...shipping, fee: 30000 }).expect(403);
      await put(owner, '/admin/shipping-regions/' + region.id, { ...shipping, fee: 30000, active: false }).expect(204);
      await put(owner, '/admin/shipping-regions/' + region.id, { ...shipping, fee: 40000 }).expect(409);
      assert.ok(!(await buyer.get('/api/shipping-regions')).body.some((r: any) => r.id === region.id));
      assert.equal((await buyer.get('/api/orders/' + order.id)).body.shipping, 20000);
      row = (await owner.get('/api/admin/products/' + p.id)).body;
      await post(seller, `/admin/products/${p.id}/stock`, { delta: -1, reason: 'Không cho kho âm', version: row.version, requestKey: randomUUID() }).expect(409);
      await owner.delete('/api/admin/products/' + p.id).set('X-Little-Gem', '1').send({ version: row.version }).expect(204);
      await guest.get('/api/special-programs').expect(200, []);
      assert.ok(!(await buyer.get('/api/products')).body.some((r: any) => r.id === p.id));
      // Legacy DELETE requests only stop sales. Explicit deletion also removes the admin entry.
      const productPath = 'products/' + p.id;
      const archived = (await owner.get('/api/admin/' + productPath).expect(200)).body;
      assert.equal(archived.status, 'archived');
      const deletionRequest = { action: 'delete', version: archived.version };
      await remove(buyer, productPath, deletionRequest).expect(403);
      await remove(seller, productPath, { action: 'delete', version: row.version }).expect(409);
      await remove(owner, productPath, deletionRequest).expect(204);
      await remove(owner, productPath, deletionRequest).expect(409);
      await owner.get('/api/admin/' + productPath).expect(404);
      await owner.get('/api/admin/products').expect(200, []);
      await guest.get('/api/products/' + product.slug).expect(404);
      await guest.get('/api' + reviewPath).expect(404);
      await put(seller, '/admin/' + productPath, { ...archived, status: 'active' }).expect(409);
      await post(owner, '/admin/' + productPath + '/stock', {
        ...stock, version: archived.version, requestKey: randomUUID(),
      }).expect(409);
      const stats = (await owner.get('/api/admin/statistics').expect(200)).body;
      assert.deepEqual(stats.stock, []);
      assert.equal(stats.sales[0].received, 260000);
      assert.equal((await buyer.get('/api/orders/' + order.id)).body.items[0].price, 100000);
      const hidden = (await owner.get('/api/admin/special-programs').expect(200)).body;
      assert.equal(hidden.length, 2);
      assert.ok(hidden.every((b: any) => !b.active));
      await post(owner, '/admin/special-programs', { ...banner, active: false }).expect(404);
      const replacement = (await post(seller, '/admin/products', product).expect(201)).body;
      assert.notEqual(replacement.id, p.id);
      const newPath = `/products/${replacement.id}/reviews`;
      assert.equal((await guest.get('/api' + newPath)).body.total, 0);
      await post(soldBuyer, newPath, { rating: 5 }).expect(403);
      await post(owner, '/admin/products', product).expect(409);
      await guest.get('/api/special-programs').expect(200, []);
      await put(owner, '/admin/special-programs/' + hidden[0].id, {
        ...hidden[0], productId: replacement.id, active: true,
      }).expect(200);
      assert.equal((await guest.get('/api/special-programs')).body.length, 1);
      await remove(owner, 'special-programs/' + hidden[1].id, hidden[1]).expect(204);
      // A replacement can reuse the old SKU but must remain a distinct cart line.
      const nextProduct = (await seller.get('/api/admin/products/' + replacement.id).expect(200)).body;
      await post(seller, '/admin/products/' + replacement.id + '/stock', {
        ...stock, version: nextProduct.version, requestKey: randomUUID(),
      }).expect(200);
      const activeRegion = (await post(owner, '/admin/shipping-regions', {
        name: 'Khu vực mới', fee: 20000, active: true,
      }).expect(201)).body;
      const selected = { productId: replacement.id, quantity: 1 };
      await post(buyer, '/cart', { ...selected, customerId: a }).expect(200);
      assert.deepEqual(await cartOf(secondDevice), [item, selected]);
      await post(secondDevice, '/orders', {
        ...orderBody, customerId: a, requestKey: randomUUID(), items: [selected], regionId: activeRegion.id,
      }).expect(201);
      assert.deepEqual(await cartOf(buyer), [item]);
      await put(buyer, '/cart', { ...item, customerId: a, expectedQuantity: 1, quantity: 0 }).expect(200);
      assert.deepEqual(await cartOf(secondDevice), []);
      const live = (await seller.get('/api/admin/products/' + replacement.id)).body;
      await remove(seller, 'products/' + replacement.id, { action: 'delete', version: live.version }).expect(204);
      await guest.get('/api/special-programs').expect(200, []);
      await guest.get('/api/products').expect(200, []);
      await patch(owner, "/admin/accounts/" + staff.id, {
        action: "lock",
      }).expect(204);
      await seller.get("/api/auth/me").expect(401);
      await patch(owner, "/admin/accounts/" + staff.id, {
        action: "unlock",
      }).expect(204);
      await post(seller, "/auth/login", {
        email: "staff@example.test",
        password: accountPassword,
      }).expect(200);
      await patch(owner, "/admin/accounts/" + staff.id, {
        action: "delete",
      }).expect(204);
      await seller.get("/api/auth/me").expect(401);
      await post(seller, "/auth/login", {
        email: "staff@example.test",
        password: accountPassword,
      }).expect(401);
      const logs = (await owner.get("/api/admin/audit").expect(200)).body;
      await buyer.get('/api/admin/audit').expect(403);
      await buyer.get('/api/admin/orders').expect(403);
      await post(buyer, `/admin/orders/${sold.id}/collect-cod`, {}).expect(403);
      assert.equal(logs.filter((l: any) => l.action === 'payment.cod-collected').length, 1);
      assert.equal(logs.filter((l: any) => l.action === 'program.delete').length, 2);
      assert.equal(logs.filter((l: any) => l.action === 'product.delete').length, 2);
      assert.equal(logs.filter((l: any) => l.action === 'product.archive').length, 1);
      const older = (await owner.get('/api/admin/audit?before=' + logs[0].id).expect(200)).body;
      assert.ok(older.every((l: any) => BigInt(l.id) < BigInt(logs[0].id)));
      await patch(owner, '/admin/accounts/' + staff.id, { action: 'unlock' }).expect(409);
      assert(
        logs.some(
          (l: any) =>
            l.action === "product.create" &&
            l.actor.deleted &&
            l.actor.label === "Tài khoản đã xóa",
        ),
      );
      const me = (await owner.get("/api/auth/me")).body;
      await patch(owner, "/admin/accounts/" + me.id, {
        action: "delete",
      }).expect(409);
      await assert.rejects(
        (await database()).request().query("DELETE dbo.AuditEvents"),
      );
    } finally {
      try {
        await (await database()).close();
      } catch {}
      await setup?.close();
      await admin
        .request()
        .query(
          `ALTER DATABASE [${name}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [${name}]; DROP LOGIN [${login}];`,
        );
      await admin.close();
    }
  },
);
