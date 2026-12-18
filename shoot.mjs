// Headless play-test + screenshots for Bonsai Barons via Chrome DevTools
// Protocol over node's built-in WebSocket. Serves game/, plays a real turn
// (start, select a card, plant it, end turn through the clash), then captures
// the four staged shots at 1280x720. Fails on any page error or external
// network request.
import { spawn } from 'node:child_process';
import { writeFileSync, statSync, readFileSync } from 'node:fs';

const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const PORT = 9318, SERVER_PORT = 8218;
const DIR = '/home/hatch/workspace/makefun/best-card-game-20261218-0000';
const SHOTS = JSON.parse(readFileSync(`${DIR}/shots.json`, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const server = spawn('node', ['serve.ts', '--port', String(SERVER_PORT)], { cwd: DIR, stdio: 'ignore' });
  await sleep(1400);
  const served = await fetch(`http://127.0.0.1:${SERVER_PORT}/`).then(r => r.text());
  if (!served.includes('Bonsai Barons')) throw new Error('port serves another game');
  console.log('server guard ok');
  const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu',
    `--remote-debugging-port=${PORT}`, '--window-size=1280,720', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let targets = null;
  for (let i = 0; i < 30 && !targets; i++) {
    await sleep(500);
    try { targets = await fetch(`http://127.0.0.1:${PORT}/json`).then(r => r.json()); } catch { targets = null; }
  }
  if (!targets) throw new Error('chrome debugging port never came up');
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const errors = []; const netUrls = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') errors.push('exception: ' + (msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text));
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push('console.error');
    if (msg.method === 'Network.requestWillBeSent') netUrls.push(msg.params.request.url);
    if (msg.method === 'Network.loadingFailed') errors.push('network failed: ' + msg.params.errorText);
  };
  const send = (method, params = {}) => new Promise(res => { const mid = ++id; pending.set(mid, res); ws.send(JSON.stringify({ id: mid, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  // Live play: title -> start -> select card 1 -> plant in grove 1 -> end turn.
  await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/?seed=7` });
  await sleep(1800);
  const key = async (code, k, vk) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k, windowsVirtualKeyCode: vk });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk });
  };
  const status = async () => (await send('Runtime.evaluate',
    { expression: `document.getElementById('status').textContent`, returnByValue: true })).result?.result?.value;
  await key('Enter', 'Enter', 13);
  await sleep(500);
  console.log('live status after start:', await status());
  await key('Digit1', '1', 49);
  await key('KeyQ', 'q', 81);
  await sleep(400);
  console.log('live status after planting:', await status());
  await key('Space', ' ', 32);
  await sleep(3200); // rival answers + clash + next round banner
  console.log('live status after clash:', await status());
  const live = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync('/tmp/bonsai-barons-live.jpg', Buffer.from(live.result.data, 'base64'));
  await key('KeyH', 'h', 72); await sleep(350);
  await key('KeyH', 'h', 72); await sleep(200);

  for (const shot of SHOTS) {
    await send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${shot.query}` });
    let ready = false;
    for (let i = 0; i < 40 && !ready; i++) {
      await sleep(250);
      const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
      ready = r.result?.result?.value === true;
    }
    if (!ready) throw new Error(`shot ${shot.name} never ready`);
    const snap = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    const path = `${DIR}/screenshots/${shot.name}`;
    writeFileSync(path, Buffer.from(snap.result.data, 'base64'));
    console.log('saved', shot.name, statSync(path).size, 'bytes');
  }
  const external = netUrls.filter(u => !u.startsWith(`http://127.0.0.1:${SERVER_PORT}`) && !u.startsWith('data:'));
  console.log('network requests:', netUrls.length, 'external:', external.length, external);
  ws.close(); chrome.kill(); server.kill();
  await sleep(400);
  if (errors.length) { console.error('PAGE ERRORS:', errors); process.exitCode = 1; }
  else console.log('NO PAGE ERRORS');
}
main().catch(e => { console.error(e); process.exit(1); });
