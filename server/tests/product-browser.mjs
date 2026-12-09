// This suite verifies browser behavior with explicit fixtures; it does not claim SQL persistence.
import assert from "node:assert/strict";
import { runProductFlow } from "./product-flow.mjs";
let product,
  stock = 0,
  revision = 1,
  upload = 0;
const owner = {
  id: "1",
  name: "Chủ cửa hàng",
  email: "owner@example.test",
  role: "owner",
};
const uploaded = [
  "/assets/page2/244-115-imgProductPhotograph.png",
  "/assets/page2/246-485-imgProductMini.png",
  "/assets/page2/246-485-imgProductMini1.png",
  "/assets/page2/244-115-imgProductPhotograph.png",
  "/assets/page2/246-485-imgProductMini.png",
  "/assets/page2/246-485-imgProductMini1.png",
];
const row = () => ({
  ...product,
  id: "10",
  stockQuantity: stock,
  currency: "VND",
  version: revision.toString(16).padStart(16, "0"),
});
const dto = () => ({
  ...row(),
  salePrice: product.salePrice ?? product.listPrice,
  originalPrice: product.salePrice ? product.listPrice : null,
  elementCode: product.element,
  cardPic: product.images.find((i) => i.role === "default").url,
  cardAlt: product.images.find((i) => i.role === "default").alt,
  mainPic: product.images.find((i) => i.role === "main").url,
  mainAlt: product.images.find((i) => i.role === "main").alt,
  background: product.images.find((i) => i.role === "background").url,
  menh: { label: "shuǐ", color: "#4360ab" },
  detailImages: product.images
    .filter((i) => i.role === "detail")
    .sort((a, b) => a.sort - b.sort),
  detailPictures: product.images
    .filter((i) => i.role === "detail")
    .map((i) => i.url),
});
await runProductFlow({
  configure: async (page) => {
    await page.route("**/api/**", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname;
      const method = request.method();
      let data,
        status = 200;
      if (path === "/api/auth/me" || path === "/api/auth/login") data = owner;
      else if (path === "/api/admin/images") {
        data = { url: uploaded[upload++] };
        status = 201;
      } else if (path === "/api/admin/products" && method === "POST") {
        product = request.postDataJSON();
        data = { id: "10" };
        status = 201;
      } else if (path === "/api/admin/products/10" && method === "PUT") {
        product = request.postDataJSON();
        revision++;
        data = { id: "10" };
      } else if (path === "/api/admin/products/10/stock") {
        stock += request.postDataJSON().delta;
        revision++;
        data = { quantity: stock };
      } else if (path === "/api/admin/products") data = product ? [row()] : [];
      else if (path === "/api/admin/products/10") data = row();
      else if (path === "/api/products")
        data = product?.status === "active" ? [dto()] : [];
      else if (path.startsWith("/api/products/")) {
        if (product?.status === "active") data = dto();
        else {
          status = 404;
          data = { message: "Không tìm thấy sản phẩm." };
        }
      } else if (path === "/api/shipping-regions")
        data = [{ id: 1, name: "Khu vực thử nghiệm", fee: 20000 }];
      else {
        status = 404;
        data = { message: "Missing fixture: " + path };
      }
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(data),
      });
    });
  },
  verifyDraft: async () => {
    assert.equal(product.status, "draft");
    assert.equal(stock, 0);
  },
  verifyPublished: async () => {
    assert.equal(product.status, "active");
    assert.equal(stock, 4);
  },
});
