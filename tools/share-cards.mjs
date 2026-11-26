// Result share cards: one 1200x630 image per combination of result tiers (4 tiers x 5 games
// = 1024), rendered from tools/share-card.html into public/r/<code>.jpg, where <code> is five
// digits, the tier index (rules.GRADES) of each game in order, e.g. 01230.
//
// tools/seo-pages.mjs writes the matching /r/<code>/ pages whose og:image points at these files,
// so a shared result link previews as a picture of how the player did.
//
//   npm run cards            render all cards (one headless Chrome session, about a minute)
//   npm run cards -- 01230   render only the listed codes
//
// Needs Node 22+ (built-in WebSocket) and Chrome; set CHROME=/path/to/chrome if it is not found.
// public/r is not in git (about 80 MB): the deploy workflow renders the cards before the build
// and caches them until tools/share-card.html, this script, the styles or the fonts change.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { shareCodes } from '../src/engine/stats.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const card = pathToFileURL(path.join(root, 'tools', 'share-card.html')).href;
const outDir = path.join(root, 'public', 'r');
const QUALITY = 82;

const candidates = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) {
  console.error('Chrome not found; set CHROME=/path/to/chrome');
  process.exit(1);
}

const all = shareCodes();
const asked = process.argv.slice(2);
const bad = asked.filter((c) => !all.includes(c));
if (bad.length) {
  console.error('not a card code (five digits 0-3):', bad.join(' '));
  process.exit(1);
}
const codes = asked.length ? asked : all;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(path.join(tmpdir(), 'share-cards-'));
const proc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--allow-file-access-from-files', '--no-first-run', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, '--window-size=1200,630',
  // CI runners do not allow Chrome's sandbox; the only page loaded is our own local file.
  ...(process.env.CI ? ['--no-sandbox'] : []),
  'about:blank',
], { stdio: 'ignore' });

/** Chrome writes the port it picked into <profile>/DevToolsActivePort. */
async function debugPort() {
  const f = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (existsSync(f)) {
      const port = readFileSync(f, 'utf8').split('\n')[0].trim();
      if (port) return port;
    }
    await sleep(100);
  }
  throw new Error('Chrome did not start');
}

/** Minimal DevTools protocol client for one page target. */
async function connect(port) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('DevTools connection failed')); });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    if (m.error) p.rej(new Error(m.error.message)); else p.res(m.result);
  };
  const send = (method, params = {}) => new Promise((res, rej) => { pending.set(++id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  return { send, close: () => ws.close() };
}

async function evaluate(cdp, expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('card page: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
}

let failed = false;
try {
  const cdp = await connect(await debugPort());
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: card });
  for (let i = 0; ; i++) {
    if (await evaluate(cdp, "document.readyState === 'complete' && typeof setCard === 'function'").catch(() => false)) break;
    if (i > 100) throw new Error('card page did not load');
    await sleep(100);
  }
  // Every face the card uses must be in before the first capture.
  const fonts = await evaluate(cdp, `Promise.all(['900 italic 60px Archivo', '900 27px Archivo'].map((f) => document.fonts.load(f, 'Skočko 80%+')))
    .then(() => document.fonts.ready).then(() => document.fonts.check('900 italic 60px Archivo', 'Skočko'))`);
  if (!fonts) throw new Error('Archivo did not load (public/fonts)');

  mkdirSync(outDir, { recursive: true });
  let bytes = 0;
  for (const code of codes) {
    await evaluate(cdp, `setCard('${code}'); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: QUALITY, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
    const buf = Buffer.from(shot.data, 'base64');
    bytes += buf.length;
    writeFileSync(path.join(outDir, code + '.jpg'), buf);
  }
  cdp.close();
  console.log(`wrote ${codes.length} cards to ${path.relative(root, outDir)} (${(bytes / 1048576).toFixed(1)} MB)`);
} catch (e) {
  failed = true;
  console.error(e.message);
} finally {
  proc.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold the profile; it is in the temp folder */ }
}
process.exit(failed ? 1 : 0);
