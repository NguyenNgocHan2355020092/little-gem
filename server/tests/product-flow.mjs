import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const root = fileURLToPath(new URL("../../", import.meta.url));
export async function runProductFlow({
  base = "http://127.0.0.1:5173",
  configure,
  verifyDraft = async () => {},
  verifyPublished = async () => {},
} = {}) {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}),
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 1728, height: 1100 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const slug = "qa-images-" + Date.now();
  const screenshots = path.join(
    root,
    "qa/product-flow",
    process.env.RUN_BROWSER_SQL_TESTS === "true" ? "sql" : "fixtures",
  );
  await fs.mkdir(screenshots, { recursive: true });
  async function imageLoaded(locator) {
    await locator.waitFor();
    await locator.evaluate((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          }),
    );
    assert(
      await locator.evaluate((img) => img.naturalWidth > 0),
      "Image failed to load",
    );
  }
  async function shot(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: path.join(screenshots, name + ".png"),
      fullPage: true,
    });
  }
  try {
    await configure?.(page);
    await page.goto(base + "/login");
    await page.getByLabel("Email", { exact: true }).fill("owner@example.test");
    await page
      .getByLabel("Mật khẩu (ít nhất 12 ký tự)")
      .fill("Integration!12345");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await page.getByRole("heading", { name: "Quản trị Little Gem" }).waitFor();
    await page
      .getByRole("button", { name: "Thêm sản phẩm", exact: true })
      .click();
    await page.getByLabel("Mã quản lý (SKU)").fill(slug.toUpperCase());
    await page.getByLabel("Đường dẫn (chữ thường, số, dấu -)").fill(slug);
    await page
      .getByLabel("Tên sản phẩm", { exact: true })
      .fill("Vòng kiểm thử ảnh");
    await page.getByLabel("Chất liệu", { exact: true }).fill("Ngọc và bạc");
    await page.getByLabel("Giá niêm yết VND", { exact: true }).fill("250000");
    await page
      .getByLabel("Giá giảm VND (để trống nếu không giảm)")
      .fill("200000");
    await page
      .getByLabel("Phân loại", { exact: true })
      .selectOption("bracelet");
    await page.getByLabel("Mệnh", { exact: true }).selectOption("thuy");
    await page.getByLabel("Best-selling", { exact: true }).check();
    await page.getByLabel("Just arrived", { exact: true }).check();
    // Publish is blocked until each required role has an image and description.
    await page.getByLabel("Trạng thái", { exact: true }).selectOption("active");
    await page
      .getByRole("button", { name: "Lưu sản phẩm", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Để bán cần đủ" })
      .waitFor();
    await page.getByLabel("Trạng thái", { exact: true }).selectOption("draft");
    const upload = async (label, file) => {
      await page
        .getByLabel(label, { exact: true })
        .setInputFiles(path.join(root, file));
      await page
        .getByText("Đã tải ảnh. Bấm Lưu sản phẩm để áp dụng.", { exact: true })
        .waitFor();
    };
    await upload(
      "Tải ảnh danh sách",
      "public/assets/page2/244-115-imgProductPhotograph.png",
    );
    await upload(
      "Tải ảnh chính tách nền",
      "public/assets/page2/246-485-imgProductMini.png",
    );
    await upload(
      "Tải ảnh nền",
      "public/assets/page2/246-485-imgProductMini1.png",
    );
    await page
      .getByLabel("Tải nhiều ảnh chi tiết", { exact: true })
      .setInputFiles([
        path.join(root, "public/assets/page2/244-115-imgProductPhotograph.png"),
        path.join(root, "public/assets/page2/246-485-imgProductMini.png"),
        path.join(root, "public/assets/page2/246-485-imgProductMini1.png"),
      ]);
    await page
      .getByRole("heading", { name: "Ảnh chi tiết (3/100)", exact: true })
      .waitFor();
    await page
      .getByRole("region", { name: "Ảnh danh sách", exact: true })
      .getByLabel("Mô tả ảnh")
      .fill("Ảnh danh sách ngọc xanh");
    await page
      .getByRole("region", { name: "Ảnh chính tách nền", exact: true })
      .getByLabel("Mô tả ảnh")
      .fill("Ảnh chính ngọc xanh");
    const detail = (n) =>
      page.getByRole("region", { name: "Ảnh chi tiết " + n, exact: true });
    await detail(1).getByLabel("Mô tả ảnh").fill("Chi tiết A");
    await detail(2).getByLabel("Mô tả ảnh").fill("Chi tiết B");
    await detail(3)
      .getByRole("button", { name: "Xóa ảnh khỏi sản phẩm" })
      .click();
    await detail(2)
      .getByRole("button", { name: "Đưa lên", exact: true })
      .click();
    assert.equal(
      await detail(1).getByLabel("Mô tả ảnh").inputValue(),
      "Chi tiết B",
    );
    const defaultImage = await page
      .getByRole("region", { name: "Ảnh danh sách", exact: true })
      .getByLabel("Đường dẫn ảnh")
      .inputValue();
    const mainImage = await page
      .getByRole("region", { name: "Ảnh chính tách nền", exact: true })
      .getByLabel("Đường dẫn ảnh")
      .inputValue();
    const background = await page
      .getByRole("region", { name: "Ảnh nền", exact: true })
      .getByLabel("Đường dẫn ảnh")
      .inputValue();
    await shot("admin-images");
    await page
      .getByRole("button", { name: "Lưu sản phẩm", exact: true })
      .click();
    await page
      .getByText(
        "Đã lưu sản phẩm. Tồn kho được cập nhật riêng và có lịch sử.",
        { exact: true },
      )
      .waitFor();
    await verifyDraft(slug);
    const draftStatus = await page.evaluate(
      async (slug) => (await fetch("/api/products/" + slug)).status,
      slug,
    );
    assert.equal(draftStatus, 404, "Draft must not be public");
    let row = page.locator("tr").filter({ hasText: slug.toUpperCase() });
    let dialogs = 0;
    page.on("dialog", (dialog) =>
      dialog.accept(++dialogs === 1 ? "4" : "Nhập kho kiểm thử"),
    );
    await row
      .getByRole("button", { name: "Điều chỉnh kho", exact: true })
      .click();
    await page.waitForFunction(
      (code) =>
        [...document.querySelectorAll("tbody tr")].some(
          (row) =>
            row.textContent.includes(code) &&
            row.querySelectorAll("td")[2].textContent === "4",
        ),
      slug.toUpperCase(),
    );
    await row.getByRole("button", { name: "Sửa / ảnh", exact: true }).click();
    assert.equal(
      await detail(1).getByLabel("Mô tả ảnh").inputValue(),
      "Chi tiết B",
    );
    await page.getByLabel("Trạng thái", { exact: true }).selectOption("active");
    await page
      .getByRole("button", { name: "Lưu sản phẩm", exact: true })
      .click();
    await page
      .getByText(
        "Đã lưu sản phẩm. Tồn kho được cập nhật riêng và có lịch sử.",
        { exact: true },
      )
      .waitFor();
    await verifyPublished(slug);
    const response = await page.evaluate(async (slug) => {
      const response = await fetch("/api/products/" + slug);
      return { status: response.status, product: await response.json() };
    }, slug);
    assert.equal(response.status, 200);
    const product = response.product;
    assert.equal(product.currency, "VND");
    assert.equal(product.stockQuantity, 4);
    assert.equal(product.salePrice, 200000);
    assert.equal(product.originalPrice, 250000);
    assert.equal(product.category, "bracelet");
    assert.equal(product.elementCode, "thuy");
    assert.deepEqual(
      new Set(product.collections),
      new Set(["bestSelling", "justArrived"]),
    );
    assert.deepEqual(
      product.detailImages.map((i) => i.alt),
      ["Chi tiết B", "Chi tiết A"],
    );
    await page.goto(base + "/");
    for (const collection of ["bestSelling", "justArrived"]) {
      await page.locator("#home-tab-" + collection).click();
      const card = page.locator("#home-products .page2-product-card").filter({ hasText: "Vòng kiểm thử ảnh" });
      const img = card.getByAltText("Ảnh danh sách ngọc xanh");
      await imageLoaded(img);
      assert.equal(await img.getAttribute("src"), defaultImage);
    }
    for (const route of [
      "/collections/bracelet",
      "/collections/featured?collection=bestSelling",
      "/collections/featured?collection=justArrived",
    ]) {
      await page.goto(base + route);
      const card = page
        .locator(".page2-product-card")
        .filter({ hasText: "Vòng kiểm thử ảnh" });
      const img = card.getByAltText("Ảnh danh sách ngọc xanh");
      await imageLoaded(img);
      assert.equal(await img.getAttribute("src"), defaultImage);
      assert((await card.textContent()).includes("200.000"));
      await shot(
        route.includes("justArrived")
          ? "just-arrived"
          : route.includes("bestSelling")
            ? "best-selling"
            : "category",
      );
    }
    await page.goto(base + "/products/" + slug);
    await imageLoaded(page.locator(".page2-product-summary img"));
    assert.equal(
      await page.locator(".page2-product-summary img").getAttribute("src"),
      mainImage,
    );
    assert.equal(
      await page
        .locator('[data-name="product background"] img')
        .getAttribute("src"),
      background,
    );
    await imageLoaded(page.getByAltText("Chi tiết B"));
    assert.deepEqual(
      await page
        .locator(".page2-gallery img")
        .evaluateAll((imgs) => imgs.map((i) => i.alt)),
      ["Chi tiết B", "Chi tiết A"],
    );
    await page
      .getByRole("button", { name: "View product picture 1 full screen" })
      .click();
    await page.getByRole("dialog").waitFor();
    assert.equal(
      await page.getByRole("dialog").locator("img").getAttribute("alt"),
      "Chi tiết B",
    );
    await page.getByRole("button", { name: "Close picture" }).click();
    const prices = await page.locator(".page2-product-summary .fg-599a2ce1b2 p").evaluateAll(
      (nodes) => nodes.map((n) => { const r = n.getBoundingClientRect(); return { left: r.left, right: r.right }; }),
    );
    assert(prices[0].right <= prices[1].left, "VND sale and original prices overlap");
    await shot("detail");
    await page
      .getByRole("button", { name: "Thêm vào giỏ", exact: true })
      .click();
    await page.goto(base + "/cart");
    await imageLoaded(page.locator(".shop-line img"));
    assert.equal(
      await page.locator(".shop-line img").getAttribute("src"),
      defaultImage,
    );
    await page.getByRole("spinbutton").fill("2");
    await shot("cart");
    await page
      .getByRole("link", { name: "Tiến hành đặt hàng", exact: true })
      .click();
    await imageLoaded(page.locator(".shop-line img"));
    assert.equal(
      await page.locator(".shop-line img").getAttribute("src"),
      defaultImage,
    );
    await page.getByLabel("Khu vực giao hàng").selectOption({ index: 1 });
    assert(
      (await page.locator(".shop-total").textContent()).includes("420.000"),
    );
    await shot("checkout");
    await page.setViewportSize({ width: 390, height: 844 });
    assert((await page.locator(".shop-chrome-header").boundingBox()).height >= 60, "Mobile header must stay readable");
    await shot("checkout-mobile");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Mobile horizontal overflow",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS product flow: admin draft, uploads, descriptions, ordering, publication, collection/category, detail, cart, checkout.",
    );
    return { slug, id: product.id };
  } catch (error) {
    await page
      .screenshot({
        path: path.join(screenshots, "failure.png"),
        fullPage: true,
      })
      .catch(() => {});
    console.error((await page.locator("body").innerText()).slice(0, 5000));
    throw error;
  } finally {
    await browser.close();
  }
}
