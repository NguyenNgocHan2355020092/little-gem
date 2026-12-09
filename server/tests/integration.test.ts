// Runs only against a disposable SQL Server test database, never the owner's LittleGem.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import sql from "mssql";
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
      const hash = await hashPassword("Integration!12345");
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
        password: "Integration!12345",
      }).expect(200);
      const staff = (
        await post(owner, "/admin/accounts", {
          name: "Nhân viên đã nghỉ",
          email: "staff@example.test",
          password: "Integration!12345",
        }).expect(201)
      ).body;
      await post(seller, "/auth/login", {
        email: "staff@example.test",
        password: "Integration!12345",
      }).expect(200);
      for (const [agent, email] of [
        [buyer, "buyer@example.test"],
        [buyer2, "buyer2@example.test"],
      ] as const) {
        await post(agent, "/auth/register", {
          name: "Khách hàng",
          email,
          password: "Integration!12345",
        }).expect(201);
        await post(agent, "/auth/login", {
          email,
          password: "Integration!12345",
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
      await post(buyer, "/orders", { ...orderBody, expectedTotal: 1 }).expect(
        409,
      );
      const order = (await post(buyer, "/orders", orderBody).expect(201)).body;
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
      await patch(buyer, `/orders/${order.id}/status`, {
        status: "cancelled",
        version: detail.version,
        reason: "Hủy thử",
      }).expect(204);
      await patch(buyer, `/orders/${order.id}/status`, {
        status: "cancelled",
        version: detail.version,
        reason: "Gửi lặp",
      }).expect(204);
      assert.equal(
        (await owner.get("/api/admin/products/" + p.id)).body.stockQuantity,
        2,
      );
      row = (await owner.get("/api/admin/products/" + p.id)).body;
      await put(owner, "/admin/products/" + p.id, {
        ...row,
        listPrice: 200000,
        salePrice: 120000,
      }).expect(200);
      await put(owner, "/admin/products/" + p.id, {
        ...row,
        name: "Stale change",
      }).expect(409);
      assert.equal(
        (await buyer.get("/api/orders/" + order.id)).body.items[0].price,
        100000,
      );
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
      for (const status of [
        "confirmed",
        "processing",
        "shipped",
        "delivered",
      ]) {
        detail = (await owner.get("/api/orders/" + sold.id)).body;
        await patch(owner, `/orders/${sold.id}/status`, {
          status,
          version: detail.version,
          reason: "Xử lý thử nghiệm",
        }).expect(204);
      }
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
      await patch(owner, "/admin/accounts/" + staff.id, {
        action: "lock",
      }).expect(204);
      await seller.get("/api/auth/me").expect(401);
      await patch(owner, "/admin/accounts/" + staff.id, {
        action: "unlock",
      }).expect(204);
      await post(seller, "/auth/login", {
        email: "staff@example.test",
        password: "Integration!12345",
      }).expect(200);
      await patch(owner, "/admin/accounts/" + staff.id, {
        action: "delete",
      }).expect(204);
      await seller.get("/api/auth/me").expect(401);
      await post(seller, "/auth/login", {
        email: "staff@example.test",
        password: "Integration!12345",
      }).expect(401);
      const logs = (await owner.get("/api/admin/audit").expect(200)).body;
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
