import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../src/app.js";
import { sql } from "../src/db.js";

test("Drive configuration is for sellers and owners and excludes OAuth secrets", async t => {
  // Stub the session lookup without opening a SQL connection.
  let role = "customer";
  t.mock.method(sql.ConnectionPool.prototype, "connect", async function (this: sql.ConnectionPool) { return this; });
  t.mock.method(sql.Request.prototype, "query", async () => ({ recordset: [{ role, id: "1" }] }));
  const clientId = "123456-test.apps.googleusercontent.com";
  const apiKey = randomUUID();
  Object.assign(process.env, {
    GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: randomUUID(), GOOGLE_PICKER_API_KEY: "",
    DB_USER: "test", DB_PASSWORD: randomUUID(),
  });
  const app = createApp();
  const get = () => request(app).get("/api/admin/images/drive-config");
  const signedIn = () => get().set("Cookie", "lg_session=" + "a".repeat(64));
  await get().expect(401);
  await signedIn().expect(403);
  role = "seller";
  assert.equal((await signedIn().expect(200)).body, null);
  process.env.GOOGLE_PICKER_API_KEY = apiKey;
  for (role of ["seller", "owner"]) {
    const result = await signedIn().expect("Cache-Control", "no-store").expect(200);
    assert.deepEqual(result.body, { clientId, apiKey, appId: "123456" });
  }
});
