import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  canTransition,
  auditActor,
  checkoutInput,
  productInput,
} from "../src/domain.js";
import { hashPassword, checkPassword } from "../src/security.js";
const product = {
  code: "TEST",
  slug: "test",
  name: "Vòng",
  phoneticName: null,
  category: "bracelet",
  element: "thuy",
  material: "Đá",
  listPrice: 100000,
  salePrice: null,
  status: "draft",
  collections: [],
  images: [],
  story: [],
};
test("oversized JSON returns an understandable client error", async () => {
  const response = await request(createApp()).post('/api/auth/login')
    .set('X-Little-Gem', '1').send({ email: 'x'.repeat(1024 * 1024) }).expect(413);
  assert.match(response.body.message, /1 MB/);
});
test("password hashes are salted and wrong passwords fail", async () => {
  const a = await hashPassword("TwelveChars!123");
  const b = await hashPassword("TwelveChars!123");
  assert.notEqual(a, b);
  assert.equal(await checkPassword("TwelveChars!123", a), true);
  assert.equal(await checkPassword("wrong", a), false);
});
test("cancel allowed only before shipping; delivery cannot skip preparation", () => {
  for (const s of ["pending", "confirmed", "processing"])
    assert.equal(canTransition(s, "cancelled"), true);
  for (const s of ["shipped", "delivered", "cancelled"])
    assert.equal(canTransition(s, "cancelled"), false);
  assert.equal(canTransition("pending", "delivered"), false);
  assert.equal(canTransition("processing", "shipped"), true);
});
test("deleted actors retain names and receive an explicit label", () => {
  assert.deepEqual(auditActor("Nhân viên A", new Date()), {
    name: "Nhân viên A",
    deleted: true,
    label: "Tài khoản đã xóa",
  });
  assert.equal(auditActor("A", null).deleted, false);
});
test("VND prices must be integer; discounts and active images are validated", () => {
  assert.equal(productInput.safeParse(product).success, true);
  for (const patch of [
    { listPrice: 0 },
    { listPrice: 1.5 },
    { salePrice: 100000 },
    { status: "active" },
    { collections: ["bestSelling", "bestSelling"] },
    {
      images: [{ role: "main", url: "javascript:alert(1)", alt: "x", sort: 0 }],
    },
  ])
    assert.equal(
      productInput.safeParse({ ...product, ...patch }).success,
      false,
    );
});
test("checkout rejects duplicates, negative quantities and malformed identity", () => {
  const body = {
    requestKey: crypto.randomUUID(),
    expectedTotal: 120000,
    items: [{ productId: "1", quantity: 1 }],
    regionId: 1,
    recipient: "A",
    phone: "0901234567",
    address: "123 Đường A",
    ward: "Phường A",
  };
  assert.equal(checkoutInput.safeParse(body).success, true);
  assert.equal(
    checkoutInput.safeParse({ ...body, items: [...body.items, ...body.items] })
      .success,
    false,
  );
  assert.equal(
    checkoutInput.safeParse({
      ...body,
      items: [{ productId: "1", quantity: -1 }],
    }).success,
    false,
  );
  assert.equal(
    checkoutInput.safeParse({
      ...body,
      items: [{ productId: "9223372036854775808", quantity: 1 }],
    }).success,
    false,
  );
});
test("protected endpoints reject anonymous requests before touching database", async () => {
  const app = createApp();
  for (const path of [
    "/admin/accounts",
    "/admin/products",
    "/admin/orders",
    "/admin/statistics",
    "/admin/audit",
    "/orders",
  ])
    await request(app)
      .get("/api" + path)
      .expect(401);
  await request(app)
    .post("/api/orders")
    .set("X-Little-Gem", "1")
    .send({})
    .expect(401);
});
test("mutations reject cross-origin and missing CSRF header", async () => {
  const app = createApp();
  await request(app).post("/api/auth/register").send({}).expect(403);
  await request(app)
    .post("/api/auth/register")
    .set("X-Little-Gem", "1")
    .set("Origin", "https://evil.example")
    .send({})
    .expect(403);
  await request(app)
    .post("/api/auth/register")
    .set("X-Little-Gem", "1")
    .send({})
    .expect(400);
});

test("product edits round-trip nullable SQL story headings", () => {
  assert.equal(
    productInput.safeParse({
      ...product,
      story: [{ heading: null, body: "Nội dung" }],
    }).success,
    true,
  );
});

test("catalog rejects invalid and repeated filters before database access", async () => {
  const app = createApp();
  for (const query of ["element=invalid", "element=kim&element=thuy", "category=invalid", "collection=invalid"])
    await request(app).get("/api/products?" + query).expect(400);
});

test("logout succeeds and clears cookie even when no session remains", async () => {
  const app = createApp();
  await request(app).post("/api/auth/logout").expect(403);
  await request(app).post("/api/auth/logout").set("X-Little-Gem", "1").set("Origin", "https://evil.example").expect(403);
  const response = await request(app).post("/api/auth/logout").set("X-Little-Gem", "1").expect(204);
  assert.match(response.headers["set-cookie"].join(";"), /lg_session=;/);
});
