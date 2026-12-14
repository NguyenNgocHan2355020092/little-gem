// Called only by the disposable SQL integration test after the frontend has been built.
import assert from "node:assert/strict";
import { once } from "node:events";
import { resolve } from "node:path";
import express from "express";
import { chromium } from "playwright";
import { createApp } from "../src/app.js";

export async function verifyCartDevices(email: string, password: string, slug: string) {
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
      const device = async () => {
        const context = await browser.newContext({ baseURL });
        const response = await context.request.post("/api/auth/login", {
          headers: { "X-Little-Gem": "1" }, data: { email, password },
        });
        assert.equal(response.status(), 200);
        const page = await context.newPage();
        page.setDefaultTimeout(18000);
        return page;
      };
      const first = await device();
      const second = await device();
      await second.goto("/cart");
      await second.getByText("Giỏ hàng trống.", { exact: false }).waitFor();
      await first.goto("/products/" + slug);
      await first.getByRole("button", { name: "Thêm vào giỏ", exact: true }).click();
      await first.getByText("Đã thêm vào giỏ", { exact: true }).waitFor();
      await first.goto("/cart");
      await first.locator(".cart-select").check();
      assert.equal(await second.getByRole("spinbutton").inputValue(), "1");
      assert.equal(await second.locator(".cart-select").isChecked(), false);
      await second.getByRole("button", { name: /Tăng số lượng/ }).click();
      await first.waitForFunction(() => document.querySelector<HTMLInputElement>(".cart-line input[type=number]")?.value === "2");
      await first.getByRole("button", { name: "Bỏ khỏi giỏ" }).click();
      await first.getByText("Giỏ hàng trống.", { exact: false }).waitFor();
      await second.getByText("Giỏ hàng trống.", { exact: false }).waitFor();
      assert.equal(await second.getByRole("link", { name: "Xem giỏ hàng" }).innerText(), "0");
      console.log("Passed two independent Chrome sessions using the SQL cart.");
    } finally { await browser.close(); }
  } finally { server.close(); }
}
