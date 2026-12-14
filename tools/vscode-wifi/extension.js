const vscode = require('vscode');
const { fork } = require('node:child_process');
const { join, dirname } = require('node:path');
const { homedir } = require('node:os');
const { existsSync } = require('node:fs');

const project = join(homedir(), 'Documents', 'little-gem 4.0', 'little-gem');
const cwd = join(project, 'server');
const command = 'littleGem.showQR';
let panel, child, button;

function available() {
  return vscode.workspace.isTrusted && vscode.workspace.workspaceFolders?.some(({ uri }) =>
    uri.scheme === 'file' && [project, dirname(project)].includes(uri.fsPath));
}

function stop() {
  const previous = child;
  child = undefined;
  if (previous && previous.exitCode === null) previous.kill();
}

function show(message, ready) {
  const escape = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const action = ready ? '<a href="' + ready.url + '">Mở web trên máy tính ↗</a>' :
    message ? '<a href="command:littleGem.showQR">Thử lại</a>' : '';
  const qr = ready ? '<figure><img alt="Mã QR đăng nhập" src="data:image/png;base64,' + ready.png +
    '"><figcaption>' + ready.url + '</figcaption></figure>' : '';
  panel.webview.html = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
  <style>
  *{box-sizing:border-box}body{padding:0;margin:0;background:#f8f5ee;color:#203d34;font:17px/1.55 system-ui}
  main{min-height:100vh;max-width:1120px;margin:auto;padding:6vw;display:flex;justify-content:space-between;align-items:center;gap:4vw}
  header{letter-spacing:.26em;font-size:14px;font-weight:700}h1{font:normal clamp(38px,5.1vw,72px)/1.08 Georgia,serif;margin:26px 0}
  p{max-width:380px;overflow-wrap:anywhere}a,a:visited{display:inline-block;background:#21483b;color:white;padding:12px 20px;border-radius:7px;margin:8px 0 16px;text-decoration:none}a:hover{color:white;background:#336251}
  figure{margin:0;text-align:center;flex:none}img{width:min(42vw,57vh,454px);display:block;image-rendering:pixelated}
  figcaption,small{font-size:14px;display:block;margin-top:10px;color:#465f56}small{max-width:370px}
  @media(max-width:740px){main{flex-direction:column;justify-content:center;text-align:center}img{width:min(80vw,350px)}h1{margin:12px 0}p{margin:10px auto}}
  </style></head><body><main><section><header>LITTLE GEM</header>
  <h1>${ready ? 'Đồng bộ<br>giỏ hàng' : message ? 'Chưa mở được demo' : 'Đang tạo mã QR…'}</h1>
  <p>${ready ? 'Quét mã bằng điện thoại cùng mạng Wi-Fi. Đăng nhập cùng tài khoản thử nghiệm trên hai thiết bị.' : escape(message || 'Đang kết nối Wi-Fi và SQL Server.')}</p>
  ${action}${ready ? '<small>Giữ tab này mở khi trình bày. Đóng tab để dừng bản demo.</small>' : ''}
  </section>${qr}</main></body></html>`;
}

function start() {
  stop();
  show();
  const node = ['/usr/local/bin/node','/opt/homebrew/bin/node'].find(existsSync);
  if (!node || !['dist/app.js','../dist/index.html','.env','demo-wifi.mjs'].every(file => existsSync(join(cwd, file))))
    return show('Thiếu Node.js, bản dựng Little Gem hoặc cấu hình SQL Server.');
  const worker = fork(join(cwd, 'demo-wifi.mjs'), ['--vscode'], {
    cwd, execPath: node, execArgv: ['--env-file=.env'], silent: true,
    env: {HOME: homedir(), PATH: '/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin'}
  });
  child = worker;
  worker.stdout.resume();
  worker.stderr.resume();
  function fail(message) {
    if (child !== worker) return;
    stop();
    show(message);
  }
  worker.on('error', () => fail('Không mở được Node.js trên máy Mac.'));
  worker.on('exit', () => fail('Bản demo đã dừng. Hãy kiểm tra Docker và mở lại mã QR.'));
  worker.on('message', data => {
    if (worker !== child) return;
    if (data.type === 'networkChanged') return start();
    if (data.type === 'error') return fail(data.message);
    if (data.type === 'ready' && /^http:\/\/[0-9.]+:518[01]\/login$/.test(data.url)
        && /^[A-Za-z0-9+/=]+$/.test(data.png)) show('', data);
  });
}

function activate(context) {
  button = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 250);
  button.text = '$(device-mobile) QR Little Gem';
  button.tooltip = 'Hiện mã QR đồng bộ giỏ hàng qua Wi-Fi';
  button.command = command;
  function update() {
    const active = Boolean(available());
    vscode.commands.executeCommand('setContext', 'littleGem.available', active);
    if (active) button.show();
    else { button.hide(); panel?.dispose(); }
  }
  context.subscriptions.push(button, vscode.workspace.onDidChangeWorkspaceFolders(update),
    vscode.commands.registerCommand(command, () => {
      if (!available()) return vscode.window.showInformationMessage('Mở thư mục little-gem 4.0 trên máy Mac để chạy demo.');
      if (panel) {
        panel.reveal();
        if (!child) start();
        return;
      }
      panel = vscode.window.createWebviewPanel('littleGem.wifi', 'QR Little Gem', vscode.ViewColumn.Active,
        {localResourceRoots: [], enableCommandUris: [command]});
      panel.onDidDispose(() => { panel = undefined; stop(); });
      start();
    }));
  update();
}
module.exports = {activate, deactivate: stop};
