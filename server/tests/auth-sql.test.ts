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
  "SQL auth: registration, login, logout, locked accounts and revoked sessions",
  { skip: process.env.RUN_SQL_TESTS !== "true", timeout: 180000 },
  async (t) => {
    const name = "LittleGemAuthTest_" + randomUUID().replaceAll("-", "");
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
      const identities = (await fs.readFile('../little-gem-database/10_customer_identities.sql', 'utf8')).replaceAll('[LittleGem]', `[${name}]`);
      for (const batch of identities.split(/^GO\s*$/im)) if (batch.trim()) await setup.request().batch(batch);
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
      const owner = request.agent(app), customer = request.agent(app);
      const post = (agent: any, path: string, body: any = {}) => agent.post("/api" + path).set("X-Little-Gem", "1").send(body);
      const credentials = { email: "customer@example.test", password: "Customer!12345" };
      let customerId = "";
      await post(owner, "/auth/login", { email: "owner@example.test", password: "Integration!12345" }).expect(200);
      await t.test("OAuth creates customer-only sessions and never merges by email", async t => {
        const origin = 'http://localhost:5180';
        Object.assign(process.env, { APP_ORIGIN: origin, GOOGLE_CLIENT_ID: 'google-test', GOOGLE_CLIENT_SECRET: randomUUID(),
          FACEBOOK_APP_ID: 'facebook-test', FACEBOOK_APP_SECRET: randomUUID() });
        let profile = { sub: 'google-sub', id: '1001', name: 'Test OAuth', email: 'owner@example.test', email_verified: true };
        t.mock.method(globalThis, 'fetch', async (url: string) =>
          Response.json(url.endsWith('token') ? { access_token: 'fixture' } : profile));
        async function login(provider: string, expected: string) {
          const path = '/api/auth/oauth/' + provider;
          const start = await request(app).post(path + '/start').set('X-Little-Gem','1').set('Origin',origin)
            .set('Host','localhost:5180').send({ register: true, remember: false, returnTo: '/checkout' }).expect(200);
          const state = new URL(start.body.url).searchParams.get('state');
          const response = await request(app).get(path + '/callback').query({ state, code: 'test' })
            .set('Host','localhost:5180').set('Cookie', start.headers['set-cookie'][0].split(';')[0]).expect(303);
          assert.equal(response.headers.location, expected === 'ok' ? '/checkout' : '/register?oauthError=' + expected + '&returnTo=%2Fcheckout');
          const session = response.headers['set-cookie'].find((c: string) => c.startsWith('lg_session='));
          if (expected !== 'ok') { assert.equal(session, undefined); return; }
          assert.doesNotMatch(session, /Max-Age|Expires/);
          const me = await request(app).get('/api/auth/me').set('Cookie', session.split(';')[0]).expect(200);
          assert.equal(me.body.role, 'customer');
          return me.body.id;
        }
        await login('google', 'exists');
        profile.email = 'google@example.test';
        const google = await login('google', 'ok');
        process.env.DEMO_PASSWORD_RECOVERY = "true";
        await post(customer, "/auth/demo-recovery", { identifier: profile.email }).expect(400);
        delete process.env.DEMO_PASSWORD_RECOVERY;
        await login('facebook', 'exists');
        profile.email = 'facebook@example.test';
        const facebook = await login('facebook', 'ok');
        assert.notEqual(google, facebook);
        assert.equal(await login('google', 'ok'), google);
        assert.equal(await login('facebook', 'ok'), facebook);
        for (const action of ['lock', 'unlock', 'grant-seller', 'revoke-seller', 'delete']) {
          await owner.patch('/api/admin/accounts/' + google).set('X-Little-Gem','1').send({action}).expect(204);
          await login('google', ['unlock','revoke-seller'].includes(action) ? 'ok' : 'blocked');
        }
      });
      await t.test("backend validates registration and forces customer role", async () => {
        await post(customer, "/auth/register", { ...credentials, name: " " }).expect(400);
        await post(customer, "/auth/register", { ...credentials, name: "Khách", password: "short" }).expect(400);
        const response = await post(customer, "/auth/register", { ...credentials, email: "CUSTOMER@example.test", name: " Khách thử ", role: "owner" }).expect(201);
        customerId = response.body.id;
        assert.equal(response.body.role, "customer");
        assert.equal(response.body.email, credentials.email);
        await post(customer, "/auth/register", { ...credentials, name: "Trùng" }).expect(409);
        const row = (await setup!.request().input("id", customerId).query("SELECT PasswordHash FROM dbo.CustomerCredentials WHERE CustomerId=@id")).recordset[0];
        assert.notEqual(row.PasswordHash, credentials.password);
        assert.equal(row.PasswordHash.split(":").length, 2);
        await customer.get("/api/auth/me").expect(401);
      });
      await t.test("wrong password fails; login issues a protected cookie and logout revokes it", async () => {
        await post(customer, "/auth/login", { ...credentials, password: "Incorrect!12345" }).expect(401);
        const response = await post(customer, "/auth/login", credentials).expect(200);
        assert.equal(response.body.PasswordHash, undefined);
        const cookie = response.headers["set-cookie"][0];
        const firstCookie = cookie.split(";")[0];
        assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Strict/); assert.match(cookie, /Path=\/api/);
        assert.equal((await customer.get("/api/auth/me").expect(200)).body.id, customerId);
        await customer.get("/api/admin/accounts").expect(403);
        await post(customer, "/auth/logout").expect(204);
        await request(app).get("/api/auth/me").set("Cookie", firstCookie).expect(401);
        await post(customer, "/auth/logout").expect(204);
      });
      await t.test("remember me controls persistent versus session cookies", async () => {
        const temporary = await post(customer, "/auth/login", { ...credentials, remember: false }).expect(200);
        assert.doesNotMatch(temporary.headers["set-cookie"][0], /Max-Age=|Expires=/);
        const remembered = await post(customer, "/auth/login", { ...credentials, remember: true }).expect(200);
        assert.match(remembered.headers["set-cookie"][0], /Max-Age=43200/);
        await post(customer, "/auth/logout").expect(204);
      });
      await t.test("locking revokes existing sessions and blocks login; unlock requires a fresh session", async () => {
        const disabledMessage = "Xin lỗi, tài khoản của quý khách hiện đã bị vô hiệu hoá.";
        const response = await post(customer, "/auth/login", credentials).expect(200);
        const lockedCookie = response.headers["set-cookie"][0].split(";")[0];
        await customer.patch("/api/admin/accounts/" + customerId).set("X-Little-Gem", "1").send({ action: "lock" }).expect(403);
        const ownerId = (await owner.get("/api/auth/me").expect(200)).body.id;
        await owner.patch("/api/admin/accounts/" + ownerId).set("X-Little-Gem", "1").send({ action: "lock" }).expect(409);
        await owner.patch("/api/admin/accounts/" + customerId).set("X-Little-Gem", "1").send({ action: "lock" }).expect(204);
        await customer.get("/api/auth/me").expect(401);
        const hint = await post(customer, "/auth/account-status", { email: "CUSTOMER@example.test" }).expect(200);
        assert.deepEqual(hint.body, { message: disabledMessage });
        assert.equal(hint.headers['cache-control'], 'no-store');
        for (const password of [credentials.password, "Incorrect!12345"]) {
          const blocked = await post(customer, "/auth/login", { ...credentials, password }).expect(403);
          assert.equal(blocked.body.message, disabledMessage);
          assert.equal(blocked.headers['set-cookie'], undefined);
        }
        assert.deepEqual((await post(customer, "/auth/account-status", { email: "unknown@example.test" }).expect(200)).body, { message: null });
        await post(customer, "/auth/account-status", { email: "invalid" }).expect(400);
        await post(customer, "/auth/logout").expect(204);
        await owner.patch("/api/admin/accounts/" + customerId).set("X-Little-Gem", "1").send({ action: "unlock" }).expect(204);
        assert.deepEqual((await post(customer, "/auth/account-status", { email: credentials.email }).expect(200)).body, { message: null });
        await request(app).get("/api/auth/me").set("Cookie", lockedCookie).expect(401);
        await post(customer, "/auth/login", credentials).expect(200);
        await customer.get("/api/auth/me").expect(200);
      });
      await t.test("password change revokes sessions and only new password can log in", async () => {
        await post(customer, "/auth/password", { currentPassword: "Wrong!1234567", newPassword: "Changed!12345" }).expect(400);
        await post(customer, "/auth/password", { currentPassword: credentials.password, newPassword: "Changed!12345" }).expect(204);
        await customer.get("/api/auth/me").expect(401);
        await post(customer, "/auth/login", credentials).expect(401);
        await post(customer, "/auth/login", { ...credentials, password: "Changed!12345" }).expect(200);
      });
      await t.test("deleted accounts do not expose disabled status or allow login", async () => {
        await owner.patch("/api/admin/accounts/" + customerId).set("X-Little-Gem", "1").send({ action: "delete" }).expect(204);
        assert.deepEqual((await post(customer, "/auth/account-status", { email: credentials.email }).expect(200)).body, { message: null });
        await post(customer, "/auth/login", { ...credentials, password: "Changed!12345" }).expect(401);
        await customer.get("/api/auth/me").expect(401);
      });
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
