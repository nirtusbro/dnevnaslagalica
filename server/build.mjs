// Fills public/, the files the server reads: the day files, and the parts of the result pictures.
// Drawing the parts takes headless Chrome about a minute and is skipped while nothing they depend on
// has changed. Needs Node 22+ and Chrome; set CHROME=/path/to/chrome if it is not found.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateSync } from 'node:zlib';
import { GAMES, gameMax, grade } from '../src/engine/rules.js';
import { poena } from '../src/engine/stats.js';
import { GRADE_COLORS } from '../src/theme.js';
import { BLOCK, COLUMNS, HEIGHT, ROWS, TOP, WIDTH, allParts, pack, partOf, totalPart } from './src/card.js';
import { encoder } from './jpeg.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'public'), cards = path.join(out, 'cards');
const QUALITY = 84;

const daysDir = path.join(here, '../src/puzzles/days'), dayFiles = readdirSync(daysDir).filter((f) => f.endsWith('.json'));
rmSync(path.join(out, 'days'), { recursive: true, force: true });
cpSync(daysDir, path.join(out, 'days'), { recursive: true });
const firstMaxes = [...new Set(dayFiles.map((f) => gameMax(0, JSON.parse(readFileSync(path.join(daysDir, f), 'utf8')))))].sort((a, b) => a - b);

const inputs = ['card.html', 'build.mjs', 'jpeg.mjs', 'src/card.js', '../src/styles.css', '../src/theme.js', '../src/engine/rules.js'];
const stamp = createHash('sha256').update(JSON.stringify([firstMaxes, ...inputs.map((f) => readFileSync(path.join(here, f), 'utf8'))])).digest('hex');
const stampFile = path.join(cards, 'stamp.txt');
if (existsSync(stampFile) && readFileSync(stampFile, 'utf8') === stamp) {
  console.log(`${dayFiles.length} days; result pictures are up to date`);
  process.exit(0);
}

/** 8-bit RGB or RGBA PNG, as Chrome writes it, to {data, width, height, channels}. */
function readPng(buf) {
  let at = 8, width, height, channels; const idat = [];
  while (at < buf.length) {
    const n = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + n);
    if (type === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); channels = body[9] === 6 ? 4 : 3; } else if (type === 'IDAT') idat.push(body);
    at += 12 + n;
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = width * channels, data = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], from = y * (stride + 1) + 1, to = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? data[to + x - channels] : 0, b = y ? data[to + x - stride] : 0, c = x >= channels && y ? data[to + x - stride - channels] : 0;
      let p = 0;
      if (filter === 1) p = a; else if (filter === 2) p = b; else if (filter === 3) p = (a + b) >> 1;
      else if (filter === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      data[to + x] = raw[from + x] + p;
    }
  }
  return { data, width, height, channels };
}

const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && existsSync(p));
if (!chrome) { console.error('Chrome not found; set CHROME=/path/to/chrome'); process.exit(1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(path.join(tmpdir(), 'result-cards-'));
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + profile, ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; !(existsSync(portFile) && readFileSync(portFile, 'utf8').includes('\n')); i++) { if (i > 100) throw new Error('Chrome did not start'); await sleep(100); }
  const targets = await (await fetch(`http://127.0.0.1:${readFileSync(portFile, 'utf8').split('\n')[0].trim()}/json`)).json();
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('DevTools connection failed')); });
  let id = 0; const pending = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data), p = pending.get(m.id); if (!p) return; pending.delete(m.id); if (m.error) p.rej(new Error(m.error.message)); else p.res(m.result); };
  const send = (method, params = {}) => new Promise((res, rej) => { pending.set(++id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };

  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(path.join(here, 'card.html')).href });
  for (let i = 0; !await run("document.readyState === 'complete' && typeof setCard === 'function'").catch(() => false); i++) { if (i > 100) throw new Error('card.html did not load'); await sleep(100); }
  if (!await run("Promise.all(['900 italic 60px Archivo', '900 27px Archivo'].map((f) => document.fonts.load(f, 'Skočko −80'))).then(() => document.fonts.ready).then(() => document.fonts.check('900 italic 60px Archivo', 'Skočko'))")) throw new Error('Archivo did not load (public/fonts)');

  rmSync(cards, { recursive: true, force: true }); mkdirSync(cards, { recursive: true });
  const jpeg = encoder(QUALITY, WIDTH, HEIGHT, WIDTH / COLUMNS / BLOCK), wide = WIDTH / COLUMNS;
  const { games, totals } = allParts(firstMaxes), lists = GAMES.map((_, gi) => games.filter((g) => g[0] === gi));
  let bytes = jpeg.header.length;
  const save = (name, data) => { bytes += data.length; writeFileSync(path.join(cards, name + '.bin'), data); };
  writeFileSync(path.join(cards, 'header.bin'), jpeg.header);
  // Each shot shows one part of every list that still has any, so there are as many shots as the longest list has parts.
  const shots = Math.max(totals.length, ...lists.map((l) => l.length));
  for (let k = 0; k < shots; k++) {
    const row = lists.map((l) => l[Math.min(k, l.length - 1)]), withGames = lists.some((l) => k < l.length), n = totals[Math.min(k, totals.length - 1)];
    const show = row.map(([gi, score, max]) => ({ name: GAMES[gi].name, score, max, color: GRADE_COLORS[grade(gi, score, max)] }));
    await run(`setCard(${withGames ? JSON.stringify(show) : 'null'}, ${JSON.stringify({ n, word: poena(n) })}); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    const y0 = withGames ? 0 : TOP * BLOCK;
    const img = readPng(Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: y0, width: WIDTH, height: HEIGHT - y0, scale: 1 } })).data, 'base64'));
    if (img.width !== WIDTH || img.height !== HEIGHT - y0) throw new Error('unexpected picture size');
    row.forEach(([gi, score, max], c) => { if (k < lists[c].length) save(partOf(gi, score, max), pack(Array.from({ length: TOP }, (_, r) => jpeg.piece(img, c * wide, r * BLOCK)))); });
    if (k < totals.length) save(totalPart(n), pack(Array.from({ length: (ROWS - TOP) * COLUMNS }, (_, i) => jpeg.piece(img, (i % COLUMNS) * wide, (TOP + Math.floor(i / COLUMNS)) * BLOCK - y0))));
  }
  ws.close();
  writeFileSync(stampFile, stamp);
  console.log(`${dayFiles.length} days; ${games.length + totals.length} parts of result pictures (${(bytes / 1048576).toFixed(1)} MB)`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  proc.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold the profile; it is in the temp folder */ }
}
