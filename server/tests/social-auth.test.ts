import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();
const host = "localhost:5180";
const origin = "http://" + host;
const path = "/api/auth/oauth/";
const options = { register: false, remember: true, returnTo: "/products/test" };
beforeEach(() => {
  Object.assign(process.env, {
    APP_ORIGIN: "http://127.0.0.1:5180",
    GOOGLE_CLIENT_ID: "google",
    GOOGLE_CLIENT_SECRET: randomUUID(),
    FACEBOOK_APP_ID: "facebook",
    FACEBOOK_APP_SECRET: randomUUID(),
  });
});

function start(provider: string, body = options) {
  return request(app)
    .post(path + provider + "/start")
    .set("Host", host)
    .set("Origin", origin)
    .set("X-Little-Gem", "1")
    .send(body);
}
async function begin(provider: string) {
  const result = await start(provider).expect(200);
  const url = new URL(result.body.url);
  const cookie = result.headers["set-cookie"][0];
  assert.match(cookie, /HttpOnly.*SameSite=Lax/);
  assert.equal(url.searchParams.get("redirect_uri"), origin + path + provider + "/callback");
  assert.equal(url.searchParams.has("client_secret"), false);
  return { url, state: url.searchParams.get("state")!, cookie: cookie.split(";")[0] };
}
function callback(provider: string, state: string, cookie: string, query: object = { code: "example" }) {
  return request(app)
    .get(path + provider + "/callback")
    .set("Host", host)
    .set("Cookie", cookie)
    .query({ state, ...query })
    .expect(303);
}

test("OAuth credentials are independent, Apple is unsupported and destinations are restricted", async () => {
  delete process.env.GOOGLE_CLIENT_SECRET;
  assert.equal((await start("google").expect(503)).body.code, "OAUTH_DISABLED");
  await start("apple").expect(400);
  await start("facebook", { ...options, returnTo: "//example.test" }).expect(400);
  await start("facebook").set("Origin", "http://localhost:5173").expect(403);
  const fb = await begin("facebook");
  assert.equal(fb.url.host, "www.facebook.com");
  assert.equal(fb.url.searchParams.get("scope"), "public_profile,email");
});

test("Facebook requires localhost for local HTTP while Google permits the numeric address", async () => {
  const numeric = (provider: string) =>
    start(provider).set("Host", "127.0.0.1:5180").set("Origin", "http://127.0.0.1:5180");
  const res = await numeric("facebook").expect(400);
  assert.equal(res.body.code, "FACEBOOK_LOCALHOST");
  assert.equal(res.headers["set-cookie"], undefined);
  await numeric("google").expect(200);
});

test("callback requires a matching browser, provider and unused state", async () => {
  const { state, cookie } = await begin("google");
  for (const attempt of [
    callback("google", state, "lg_oauth=wrong"),
    callback("facebook", state, cookie),
    callback("google", "invalid", cookie),
  ])
    assert.equal((await attempt).headers.location, "/login?oauthError=expired");
  const cancel = await callback("google", state, cookie, { error: "access_denied" });
  assert.equal(cancel.headers.location, "/login?oauthError=cancelled&returnTo=%2Fproducts%2Ftest");
  assert.equal((await callback("google", state, cookie)).headers.location, "/login?oauthError=expired");
});

test("attempt expires after ten minutes", async (t) => {
  const { state, cookie } = await begin("facebook");
  const later = Date.now() + 600001;
  t.mock.method(Date, "now", () => later);
  assert.equal((await callback("facebook", state, cookie)).headers.location, "/login?oauthError=expired");
});

for (const provider of ["facebook", "google"]) {
  test(provider + " exchanges code server-side and rejects missing or unverified email", async (t) => {
    const { state, cookie, url } = await begin(provider);
    const google = provider === "google";
    const calls: string[] = [];
    t.mock.method(globalThis, "fetch", async (address: string, options: RequestInit) => {
      calls.push(address);
      if (calls.length === 1) {
        assert.equal(options.method, "POST");
        const form = options.body as URLSearchParams;
        assert.equal(form.get("code"), "example");
        assert.equal(form.get("redirect_uri"), url.searchParams.get("redirect_uri"));
        assert.equal(
          form.get("client_secret"),
          google ? process.env.GOOGLE_CLIENT_SECRET : process.env.FACEBOOK_APP_SECRET,
        );
        if (google) {
          const challenge = createHash("sha256").update(form.get("code_verifier")!).digest("base64url");
          assert.equal(url.searchParams.get("code_challenge"), challenge);
        }
        return Response.json({ access_token: "fixture" });
      }
      assert.equal(new Headers(options.headers).get("authorization"), "Bearer fixture");
      return Response.json(
        google ? { sub: "123", email: "test@example.test", email_verified: false } : { id: "123" },
      );
    });
    const result = await callback(provider, state, cookie);
    assert.equal(result.headers.location, "/login?oauthError=email&returnTo=%2Fproducts%2Ftest");
    assert.deepEqual(
      calls.map((address) => new URL(address).host),
      google
        ? ["oauth2.googleapis.com", "openidconnect.googleapis.com"]
        : ["graph.facebook.com", "graph.facebook.com"],
    );
    assert.doesNotMatch(JSON.stringify(result.headers), /fixture|lg_session/);
  });
}
