import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : {}),
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const base = process.env.UI_BASE_URL || "http://127.0.0.1:5173";
let mode = "fail";
await page.route("**/api/**", async (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path === "/api/auth/me")
    return route.fulfill({
      status: 401,
      json: { message: "Vui lòng đăng nhập." },
    });
  if (mode === "fail")
    return route.fulfill({
      status: 503,
      json: { message: "Máy chủ tạm thời không sẵn sàng." },
    });
  if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, 500));
  if (path.startsWith("/api/products/"))
    return route.fulfill({
      status: 404,
      json: { message: "Không tìm thấy sản phẩm." },
    });
  return route.fulfill({ status: 200, json: [] });
});
try {
  await page.goto(base + "/collections/bracelet");
  await page
    .getByRole("alert")
    .filter({ hasText: "Máy chủ tạm thời" })
    .waitFor();
  mode = "slow";
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Đang tải sản phẩm" })
    .waitFor();
  await page
    .getByRole("status")
    .filter({ hasText: "Chưa có sản phẩm" })
    .waitFor();
  mode = "fail";
  await page.goto(base + "/products/missing");
  await page
    .getByRole("alert")
    .filter({ hasText: "Máy chủ tạm thời" })
    .waitFor();
  mode = "ok";
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "không tồn tại" }).waitFor();
  mode = "fail";
  await page.goto(base + "/cart");
  await page
    .getByRole("alert")
    .filter({ hasText: "Máy chủ tạm thời" })
    .waitFor();
  assert.equal(
    await page.getByText("Đang tải giỏ hàng…", { exact: true }).count(),
    0,
  );
  mode = "ok";
  await page.getByRole("button", { name: "Thử tải lại" }).click();
  await page.getByText("Giỏ hàng trống.", { exact: false }).waitFor();
  console.log(
    "PASS failure recovery: listing, detail and cart distinguish loading, errors, missing data and retry.",
  );
} finally {
  await browser.close();
}
