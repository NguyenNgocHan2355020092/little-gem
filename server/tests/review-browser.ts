// Used only by the disposable SQL integration test, with the built storefront.
import assert from "node:assert/strict";
import { once } from "node:events";
import { resolve } from "node:path";
import express from "express";
import { chromium } from "playwright";
import { createApp } from "../src/app.js";

export async function verifyReview(email: string, password: string, orderId: string, slug: string) {
  const app = createApp();
  const dist = resolve("../dist");
  app.use(express.static(dist));
  app.get("/{*path}", (_req, res) => res.sendFile(resolve(dist, "index.html")));
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const baseURL = "http://127.0.0.1:" + address.port;
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
      const context = await browser.newContext({ baseURL });
      const buyer = await context.newPage();
      buyer.setDefaultTimeout(10000);
      const login = await buyer.request.post("/api/auth/login", {
        headers: { "X-Little-Gem": "1" }, data: { email, password },
      });
      assert.equal(login.status(), 200);
      const product = await context.newPage();
      product.setDefaultTimeout(10000);
      await product.goto("/products/" + slug + "#reviews");
      await product.getByText("Bạn có thể đánh giá sau khi nhận hàng.").waitFor();
      await buyer.goto("/orders");
      await buyer.getByText("Đang giao", { exact: true }).waitFor();
      await buyer.getByRole("link", { name: "Theo dõi đơn" }).click();
      await buyer.waitForURL("**/orders/" + orderId);
      await buyer.getByRole("button", { name: "Đã nhận được hàng" }).click();
      await buyer.getByRole("heading", { name: "Sản phẩm đã mua" }).waitFor();
      await buyer.getByText("Đã đánh giá 0/1 sản phẩm", { exact: true }).waitFor();
      await product.getByRole("button", { name: "Viết đánh giá" }).waitFor();
      await buyer.getByRole("button", { name: "Viết đánh giá" }).click();
      await buyer.getByRole("radio", { name: "5 sao" }).check();
      await buyer.getByLabel("Bình luận", { exact: false }).fill("  Nhận xét 5  ");
      await buyer.getByRole("button", { name: "Gửi đánh giá" }).click();
      await buyer.getByText("Cảm ơn bạn đã đánh giá sản phẩm!").waitFor();
      await buyer.getByText("Đã đánh giá 1/1 sản phẩm", { exact: true }).waitFor();
      await product.getByText("Nhận xét 5", { exact: true }).waitFor();
      await buyer.reload();
      await buyer.getByRole("link", { name: "Xem đánh giá" }).click();
      await buyer.getByText("Bạn đã đánh giá sản phẩm này.").waitFor();

      const visitor = await browser.newPage({ viewport: { width: 390, height: 844 } });
      visitor.setDefaultTimeout(10000);
      await visitor.goto(buyer.url());
      await visitor.getByRole("link", { name: "Đăng nhập để đánh giá" }).waitFor();
      await visitor.getByText("Nhận xét 5", { exact: true }).waitFor();
      await visitor.getByRole("button", { name: /Xem thêm \(6 đánh giá\)/ }).click();
      const dialog = visitor.getByRole("dialog");
      await dialog.getByRole("article").last().scrollIntoViewIfNeeded();
      await dialog.getByRole("article").nth(5).waitFor({ state: "attached" });
      console.log("Verified a review from a delivered order, reload, and a separate mobile visitor on SQL.");
    } finally { await browser.close(); }
  } finally { server.close(); }
}
