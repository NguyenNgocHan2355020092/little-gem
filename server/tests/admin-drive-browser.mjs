// Browser contract test. No real Google account, uploads or SQL data.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import sharp from "sharp";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  const errors = [], downloads = [], uploads = [];
  const png = await sharp({ create: { width: 40, height: 40, channels: 3, background: "#75a6a4" } }).png().toBuffer();
  page.on("pageerror", e => errors.push(e.message));
  let configured = true, saved;
  const product = {
    id: "9", code: "TEST", name: "Hoa mặc", slug: "hoa-mac", category: "bracelet", element: "moc",
    listPrice: 4000000, salePrice: null, currency: "VND", status: "draft", material: "Đá", collections: [], story: [],
    images: [{ role: "main", url: "/uploads/original.webp", alt: "Ảnh gốc", sort: 0 }],
  };
  await page.route("**/api/**", async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    assert.equal(req.headers().authorization, undefined);
    assert.ok(!req.postData()?.includes("temporary-token"));
    if (path === "/api/auth/me") return route.fulfill({ json: { id: "1", role: "seller", name: "Nhân viên" } });
    if (path === "/api/admin/products") return route.fulfill({ json: [product] });
    if (path === "/api/admin/products/9") {
      if (req.method() === "PUT") saved = req.postDataJSON();
      return route.fulfill({ json: saved || product });
    }
    if (path === "/api/admin/images/drive-config")
      return route.fulfill({ body: JSON.stringify(configured ? { appId: "123", clientId: "test", apiKey: "picker" } : null), contentType: "application/json" });
    if (path === "/api/admin/images") {
      assert.equal(req.method(), "POST");
      assert.ok(req.postDataBuffer().includes(png));
      uploads.push(req.postData().match(/name="image"; filename="([^"]+)"/)[1]);
      return route.fulfill({ json: { url: "/uploads/" + uploads.length + ".webp" } });
    }
    await route.fulfill({ json: [] });
  });
  await page.route("**/uploads/*.webp", route => route.fulfill({ body: png, contentType: "image/png" }));
  await page.route("https://accounts.google.com/gsi/client", route => route.fulfill({ contentType: "application/javascript", body: `
    window.calls = 0;
    window.google = { accounts: { oauth2: {
      initTokenClient: options => ({ requestAccessToken() {
        window.calls++;
        window.scope = options.scope;
        if (window.block) return options.error_callback({type:"popup_failed_to_open"});
        options.callback({ access_token: "temporary-token", expires_in: "3600", scope: options.scope });
      }}),
      hasGrantedAllScopes: (response, scope) => response.scope === scope,
    }}};
  ` }));
  await page.route("https://apis.google.com/js/api.js", route => route.fulfill({ contentType: "application/javascript", body: `
    window.gapi = { load(name, options) {
      class View {
        setMode(){ return this }
        setIncludeFolders(value){ this.folders = value; return this }
        setSelectFolderEnabled(){ return this }
        setMimeTypes(types){ this.types = types; return this }
      }
      class Builder {
        setAppId(id){ this.id = id; return this }
        setDeveloperKey(key){ this.key = key; return this }
        setOAuthToken(token){ this.token = token; return this }
        setLocale(){ return this } setTitle(){ return this }
        setSelectableMimeTypes(types){ this.types = types; return this }
        setMaxItems(max){ this.max = max; return this }
        addView(view){ this.view = view; return this }
        enableFeature(feature){ this.multi = feature; return this }
        setCallback(callback){ this.callback = callback; return this }
        build(){ return this }
        setVisible() { window.picker = this }
        dispose() { delete window.picker }
      }
      google.picker = { PickerBuilder:Builder, DocsView:View, DocsViewMode:{LIST:"list"}, Feature:{MULTISELECT_ENABLED:"multi"}, Action:{PICKED:"picked", CANCEL:"cancel", ERROR:"error"} };
      options.callback();
    }};
  ` }));
  await page.route("https://www.googleapis.com/drive/v3/files/**", async route => {
    const req = route.request(), url = new URL(req.url());
    const id = url.pathname.split("/").pop();
    assert.equal(req.headers().authorization, "Bearer temporary-token");
    assert.equal(url.searchParams.get("alt"), "media");
    assert.equal(url.searchParams.get("supportsAllDrives"), "true");
    if (id === "main") assert.equal(req.headers()["x-goog-drive-resource-keys"], "main/resource");
    downloads.push(id);
    await route.fulfill({ status: id === "expired" ? 401 : id === "denied" ? 403 : 200, body: png, contentType: "image/png" });
  });

  const button = name => page.getByRole("button", { name, exact: true }).first();
  const drive = button("Chọn từ Google Drive");
  const editor = page.locator(".product-images");
  const urls = () => page.getByLabel("Đường dẫn ảnh", { exact: true }).evaluateAll(inputs => inputs.map(input => input.value));
  const pick = async docs => {
    await page.waitForFunction(() => window.picker);
    await page.evaluate(docs => window.picker.callback({ action: docs ? "picked" : "cancel", docs }), docs);
    await page.waitForFunction(() => !document.querySelector(".product-images").matches(":disabled"));
  };
  const doc = id => ({ id, name: id + ".png", mimeType: "image/png" });
  await page.goto((process.env.UI_BASE_URL || "http://127.0.0.1:5180") + "/admin");
  await button("Sửa / ảnh").click();
  await drive.waitFor();
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 920 });
    assert.ok(await editor.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= window.innerWidth));
    if (width === 320 || width === 1440) await editor.screenshot({ path: "/tmp/lg-drive-" + width + ".png" });
  }
  await page.evaluate(() => { window.block = true; });
  await drive.click();
  await editor.getByText(/cửa sổ bật lên/).waitFor();
  await page.evaluate(() => { window.block = false; });
  await drive.press("Enter");
  await page.waitForFunction(() => window.picker);
  assert.equal(await button("Lưu sản phẩm").isEnabled(), false);
  assert.equal(await page.evaluate(() => window.scope), "https://www.googleapis.com/auth/drive.file");
  assert.deepEqual(await page.evaluate(() => {
    const p = window.picker;
    return [p.id, p.key, p.token, p.max, !!p.multi, p.view.folders, p.view.types];
  }), ["123", "picker", "temporary-token", 1, false, true, "image/png,image/jpeg,image/webp"]);
  await pick(null);
  assert.deepEqual(await urls(), ["/uploads/original.webp"]);
  await drive.click();
  await pick([{ ...doc("main"), resourceKey: "resource" }]);
  assert.deepEqual(await urls(), ["/uploads/1.webp"]);
  assert.equal(await page.getByLabel("Mô tả ảnh").inputValue(), "Ảnh gốc");
  await page.getByLabel("Vai trò").selectOption("detail");
  await drive.click();
  await page.waitForFunction(() => window.picker?.multi === "multi");
  await pick([doc("first"), { ...doc("big"), sizeBytes: 21 * 1024 * 1024 }, doc("denied"), doc("last")]);
  assert.deepEqual(downloads, ["main", "first", "denied", "last"]);
  assert.deepEqual(uploads, ["main.png", "first.png", "last.png"]);
  assert.match(await editor.getByRole("alert").innerText(), /big.png.*20 MB[\s\S]*denied.png/);
  assert.deepEqual(await urls(), ["/uploads/2.webp", "/uploads/3.webp"]);
  assert.equal(await page.evaluate(() => window.calls), 2);
  await drive.click();
  await pick([doc("expired")]);
  await editor.getByText(/hết hạn/).waitFor();
  await drive.click();
  await pick(null);
  assert.equal(await page.evaluate(() => window.calls), 3);
  await button("Lưu sản phẩm").click();
  await button("Sửa / ảnh").waitFor();
  assert.deepEqual(saved.images, [
    { role: "detail", url: "/uploads/2.webp", alt: "Ảnh gốc", sort: 0 },
    { role: "detail", url: "/uploads/3.webp", alt: "Hoa mặc", sort: 1 },
  ]);
  configured = false;
  await button("Sửa / ảnh").click();
  await editor.getByText(/Chưa cấu hình/).waitFor();
  assert.equal(await drive.isEnabled(), false);
  assert.equal(await page.locator("input[type=file]").first().isEnabled(), true);
  assert.deepEqual(errors, []);
  console.log("PASS: Google Drive selection, cancel, role limits, partial success, reauthorization, save and local fallback");
} finally {
  await browser.close();
}
