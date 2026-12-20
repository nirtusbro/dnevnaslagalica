// One-day birthday surprise for mom. Plain script, loaded on every page (index.html and the
// page template in tools/seo-pages.mjs). It never blocks the game: outside the date it does
// nothing at all, and any failure of the IP lookup is silent.
// To remove: delete this file and its two <script> tags.
(() => {
  'use strict';

  // ---------- settings ----------
  const DATE = { year: 2026, month: 12, day: 21 };   // the visitor's local date
  const IP_PREFIX = '87.116.';                       // shown only to IPs that start with this
  const IP_URL = 'https://api.ipify.org?format=json';
  const IP_TIMEOUT_MS = 4000;                        // slower than this = give up quietly
  const TEST_PARAM = 'bdaytest';                     // ?bdaytest=1 forces the message, no analytics
  const TITLE = 'Mama, srećan rođendan!';
  const BUTTON = 'Hvala!';
  const SESSION_KEY = 'dnevna-slagalica:bday-dismissed';
  // ------------------------------

  const TEST = (() => {
    try { return new URLSearchParams(location.search).get(TEST_PARAM) === '1'; } catch (e) { return false; }
  })();

  const isTheDay = () => {
    const d = new Date();
    return d.getFullYear() === DATE.year && d.getMonth() + 1 === DATE.month && d.getDate() === DATE.day;
  };
  const dismissed = () => { try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; } };
  const track = (name) => { if (TEST) return; try { window.umami?.track(name); } catch (e) { /* ignore */ } };

  const CSS = `
.bday-back { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; overflow: hidden;
  padding: calc(16px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));
  background: oklch(0.08 0.05 270 / .8); animation: bday-fade .25s both; font-family: 'Archivo', Arial, sans-serif; }
.bday-back, .bday-back * { box-sizing: border-box; }
.bday-card { position: relative; z-index: 1; width: 100%; max-width: 380px; max-height: 100%; overflow: auto; display: flex; flex-direction: column; align-items: center; gap: 14px;
  padding: 26px 20px 22px; border-radius: 12px; border: 4px solid #c9d4f6; background: linear-gradient(180deg, #1f2c9e, #1b2690);
  box-shadow: 0 0 0 2px oklch(0.17 0.1 270), inset 0 0 0 2px oklch(0.17 0.1 270), 6px 8px 0 2px oklch(0.1 0.07 272 / .6);
  color: oklch(0.99 0.005 250); text-align: center; text-shadow: none; animation: bday-pop .5s cubic-bezier(.3, 1.4, .5, 1) both; }
.bday-cake { font-size: 56px; line-height: 1; animation: bday-bob 2.4s ease-in-out infinite; }
.bday-card h2 { margin: 0; font-weight: 900; font-style: italic; font-size: clamp(26px, 8vw, 34px); line-height: 1.08; text-transform: uppercase; text-wrap: balance;
  color: #f7c62a; text-shadow: 3px 3px 0 oklch(0.1 0.06 272); }
.bday-card h2 span { font-style: normal; text-shadow: none; white-space: nowrap; }
.bday-ok { margin-top: 6px; min-width: 160px; min-height: 52px; padding: 0 24px; border: none; border-radius: 8px; cursor: pointer;
  background: linear-gradient(180deg, #f4dc9c, #e0bc6c 45%, #d2a556 70%, #dcb468);
  box-shadow: inset 0 3px 0 #fbe6b4, inset 0 -4px 0 #7a5222, 0 0 0 3px oklch(0.18 0.1 270), 5px 6px 0 oklch(0.14 0.09 272 / .55);
  color: oklch(0.26 0.117 262); font: italic 800 18px 'Archivo', Arial, sans-serif; text-transform: uppercase; letter-spacing: .04em;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent; transition: transform .1s, box-shadow .1s; }
.bday-ok:active { transform: translate(3px, 4px); box-shadow: inset 0 3px 0 #fbe6b4, inset 0 -4px 0 #7a5222, 0 0 0 3px oklch(0.18 0.1 270); }
.bday-ok:focus-visible { outline: 2px solid #f7c62a; outline-offset: 3px; }
.bday-confetti { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.bday-confetti i { position: absolute; top: -24px; opacity: 0; border-radius: 1px; animation: bday-fall linear both; }
@keyframes bday-fade { 0% { opacity: 0 } }
@keyframes bday-pop { 0% { opacity: 0; transform: scale(.7) } 60% { transform: scale(1.04) } 100% { opacity: 1; transform: scale(1) } }
@keyframes bday-bob { 0%, 100% { transform: translateY(0) rotate(-4deg) } 50% { transform: translateY(-5px) rotate(4deg) } }
@keyframes bday-fall { 0% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0) } 85% { opacity: 1 }
  100% { opacity: 0; transform: translate3d(var(--dx), calc(100vh + 48px), 0) rotate(var(--rot)) } }
@media (prefers-reduced-motion: reduce) {
  .bday-back, .bday-card, .bday-cake { animation: none; }
  .bday-confetti { display: none; }
}`;

  const COLORS = ['#f7c62a', '#ff5a5f', '#3ddc84', '#4fc3ff', '#ffffff', '#ff8a3d', '#d07bff'];

  function confetti() {
    const box = document.createElement('div');
    box.className = 'bday-confetti';
    box.setAttribute('aria-hidden', 'true');
    for (let k = 0; k < 44; k++) {
      const i = document.createElement('i');
      const size = 6 + Math.random() * 7;
      i.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;width:${size.toFixed(1)}px;height:${(size * (0.5 + Math.random() * 0.9)).toFixed(1)}px;`
        + `background:${COLORS[k % COLORS.length]};`
        + `animation-duration:${(2.8 + Math.random() * 2.6).toFixed(2)}s;animation-delay:${(Math.random() * 2.2).toFixed(2)}s;animation-iteration-count:3;`
        + `--dx:${(Math.random() * 120 - 60).toFixed(0)}px;--rot:${(Math.random() * 1080 - 540).toFixed(0)}deg;`;
      box.appendChild(i);
    }
    return box;
  }

  function show() {
    if (document.querySelector('.bday-back') || (!TEST && dismissed())) return;
    // A timed round is on screen (the React game): wait for it to end instead of covering it.
    if (document.querySelector('.game-wrap')) { setTimeout(show, 1000); return; }

    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const back = document.createElement('div');
    back.className = 'bday-back';
    const card = document.createElement('div');
    card.className = 'bday-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'bday-title');
    const cake = document.createElement('div');
    cake.className = 'bday-cake';
    cake.setAttribute('aria-hidden', 'true');
    cake.textContent = '🎂';
    const h = document.createElement('h2');
    h.id = 'bday-title';
    // Emoji get their own upright span so the italic heading style does not slant them.
    TITLE.split(/(\p{Extended_Pictographic}\uFE0F?)/u).forEach((part, n) => {
      if (!part) return;
      if (n % 2) { const s = document.createElement('span'); s.textContent = part; h.appendChild(s); }
      else h.appendChild(document.createTextNode(part));
    });
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'bday-ok';
    ok.textContent = BUTTON;
    card.append(cake, h, ok);
    back.append(confetti(), card);

    const before = document.activeElement;
    const shownAt = Date.now();
    const close = () => {
      // The message appears on its own, so a tap already on its way must not close it unread.
      if (Date.now() - shownAt < 1000) return;
      window.removeEventListener('keydown', onKey, true);
      back.remove();
      style.remove();
      if (!TEST) { try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) { /* ignore */ } }
      track('bday-dismissed');
      try { if (before && before.focus) before.focus(); } catch (e) { /* ignore */ }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'Tab') { e.preventDefault(); ok.focus(); }   // one control: focus stays on it
    };
    ok.addEventListener('click', close);
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
    window.addEventListener('keydown', onKey, true);

    document.body.appendChild(back);
    try { ok.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    track('bday-shown');
  }

  async function isMom() {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), IP_TIMEOUT_MS);
    try {
      const res = await fetch(IP_URL, { signal: ctl.signal, cache: 'no-store' });
      const { ip } = await res.json();
      return typeof ip === 'string' && ip.startsWith(IP_PREFIX);
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    if (TEST) show();
    else if (isTheDay() && !dismissed()) isMom().then((yes) => { if (yes) show(); }).catch(() => {});
  } catch (e) { /* never in the way of the game */ }
})();
