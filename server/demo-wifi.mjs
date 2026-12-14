// Local presentation helper. Run from the server directory using Demo-WiFi.command.
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { BlockList } from 'node:net';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import express from 'express';
import sharp from 'sharp';
import { createApp } from './dist/app.js';
import { database, query } from './dist/db.js';

const editor = process.argv.includes('--vscode') && typeof process.send === 'function';
if (editor) process.once('disconnect', () => process.exit(0));
const check = process.argv.includes('--check');
const files = resolve('../dist');
const output = resolve('../.codex-local');
const require = createRequire(import.meta.url);

// Generate offline with the QR encoder bundled with npm on this Mac.
async function makeQR(url) {
  const npm = resolve(dirname(process.execPath), '../lib/node_modules/npm');
  const encoder = resolve(npm, 'node_modules/qrcode-terminal/vendor/QRCode');
  const QRCode = require(encoder);
  const qr = new QRCode(-1, require(resolve(encoder, 'QRErrorCorrectLevel')).M);
  qr.addData(url);
  qr.make();
  const count = qr.getModuleCount();
  const width = count + 8;
  const pixels = Buffer.alloc(width * width, 255);
  for (let r = 0; r < count; r++)
    for (let c = 0; c < count; c++)
      if (qr.isDark(r, c)) pixels[(r + 4) * width + c + 4] = 0;
  return sharp(pixels, {raw: {width, height: width, channels: 1}})
    .resize(width * 16, width * 16, {kernel: 'nearest'}).png().toBuffer();
}

function showSlide(url) {
  const file = resolve(output, 'demo-wifi.html');
  writeFileSync(file, `<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Little Gem · Đồng bộ giỏ hàng</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f4ee;color:#263f38;font:19px/1.5 system-ui}
main{margin:auto;min-height:100vh;max-width:1140px;display:flex;align-items:center;justify-content:space-between;gap:5vw;padding:5vw}
header{letter-spacing:.25em;font-size:15px;font-weight:650}h1{font:normal clamp(40px,5.3vw,78px)/1.06 Georgia,serif;margin:32px 0 22px}
p{max-width:390px}a{display:inline-block;background:#244b40;color:white;padding:14px 24px;border-radius:8px;text-decoration:none;margin-top:16px}
figure{margin:0;text-align:center;flex:none}img{width:min(40vw,52vh,470px);display:block;image-rendering:pixelated}
figcaption{font-size:16px;margin-top:14px}a:hover{background:#346556}
@media(max-width:720px){main{flex-direction:column;text-align:center;justify-content:center}img{width:min(80vw,360px)}h1{margin:16px 0}}
</style>
<main><section><header>LITTLE GEM</header><h1>Đồng bộ<br>giỏ hàng</h1>
<p>Quét mã trên điện thoại và đăng nhập cùng tài khoản thử nghiệm với máy tính.</p>
<a href="${url}" target="_blank" rel="noopener">Mở web trên máy tính ↗</a></section>
<figure><img src="little-gem-qr.png" alt="Mã QR đăng nhập Little Gem"><figcaption>${url}</figcaption></figure></main></html>`);
  execFileSync('/usr/bin/open', ['-a', 'Safari', file], {env: {HOME: process.env.HOME, PATH: process.env.PATH}});
}

function siteFor(host, subnet) {
  const site = express();
  site.disable('x-powered-by');
  site.use((req, res, next) => {
    if (!subnet.check(req.socket.remoteAddress, 'ipv4') ||
        req.get('host') !== host + ':' + req.socket.localPort ||
        (req.get('origin') && req.get('origin') !== process.env.APP_ORIGIN))
      return res.sendStatus(403);
    next();
  });
  const api = createApp();
  site.use((req, res, next) => /^\/(api|uploads)(\/|$)/.test(req.path) ? api(req, res, next) : next());
  site.use('/assets', express.static(resolve(files, 'assets'), {fallthrough: false}));
  // Mobile browsers may omit randomUUID on local HTTP. Use Web Crypto random bytes.
  const html = readFileSync(resolve(files, 'index.html'), 'utf8').replace('<head>', `<head><script>
if (!crypto.randomUUID) crypto.randomUUID = function () {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (n, i) => ([4,6,8,10].includes(i) ? '-' : '') + n.toString(16).padStart(2, '0')).join('');
};
</script>`);
  site.get('/{*path}', (_req, res) => res.set('Cache-Control', 'no-store').type('html').send(html));
  return site;
}

async function run() {
  const wifi = networkInterfaces().en0?.find(n => n.family === 'IPv4' && !n.internal);
  const privateIPs = new BlockList();
  privateIPs.addSubnet('10.0.0.0', 8);
  privateIPs.addSubnet('172.16.0.0', 12);
  privateIPs.addSubnet('192.168.0.0', 16);
  if (!wifi?.cidr || !privateIPs.check(wifi.address))
    throw new Error('Hãy kết nối Mac và điện thoại với cùng một Wi-Fi riêng rồi mở lại tệp.');
  const host = check ? '127.0.0.1' : wifi.address;
  const subnet = new BlockList();
  subnet.addSubnet(host, check ? 32 : Number(wifi.cidr.split('/')[1]));
  process.env.DEMO_PASSWORD_RECOVERY = 'false';
  try {
    await query(await database(), 'SELECT TOP 0 CartId FROM dbo.CartItems');
  } catch {
    throw new Error('Hãy mở Docker Desktop, chạy container little-gem-sql, chờ SQL Server sẵn sàng rồi mở lại tệp.');
  }
  const site = siteFor(host, subnet);
  const listen = async port => {
    const server = site.listen(port, host);
    await once(server, 'listening');
    return server;
  };
  let server;
  try {
    server = await listen(check ? 0 : 5180);
  } catch (error) {
    if (error.code !== 'EADDRINUSE') throw error;
    server = await listen(5181);
  }
  process.env.APP_ORIGIN = 'http://' + host + ':' + server.address().port;
  const base = process.env.APP_ORIGIN;
  const get = path => fetch(base + path, {signal: AbortSignal.timeout(8000)});
  if (!(await get('/login')).ok || !(await get('/api/products')).ok || (await get('/api/cart')).status !== 401)
    throw new Error('Không thể kiểm tra ứng dụng. Hãy xem lại kết nối SQL và mở lại tệp.');
  const url = base + '/login';
  const qr = await makeQR(url);
  if (check) {
    server.close();
    await (await database()).close();
    return;
  }
  if (editor) {
    process.send({ type: 'ready', url, png: qr.toString('base64') });
    setInterval(() => {
      if (!networkInterfaces().en0?.some(n => n.cidr === wifi.cidr)) {
        process.send({ type: 'networkChanged' });
        server.close();
      }
    }, 3000).unref();
    return;
  }
  mkdirSync(output, {recursive: true});
  writeFileSync(resolve(output, 'little-gem-qr.png'), qr);
  console.log('Little Gem · ' + url);
  console.log('Giữ cửa sổ này mở khi trình bày. Nhấn Control + C để dừng bản demo.');
  showSlide(url);
}

run().catch(error => {
  const message = error.code === 'EADDRINUSE'
    ? 'Cổng 5180 và 5181 đang được dùng. Hãy đóng bản demo cũ rồi thử lại.'
    : error.message;
  if (editor) process.send({ type: 'error', message }, () => process.exit(1));
  else {
    console.error(message);
    process.exit(1);
  }
});
