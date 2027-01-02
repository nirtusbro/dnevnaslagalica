import React, { useEffect, useReducer, useRef, useState, useCallback } from 'react';
import { reducer, initialState, progressOf } from './state.js';
import { loadPuzzle } from './puzzles/index.js';
import { makeStorage } from './engine/storage.js';
import { dayNumber } from './engine/day.js';
import { totalOf, maxesOf, GAMES } from './engine/rules.js';
import { track, dayProps } from './analytics.js';
import { summarize, shareText, shareUrl } from './engine/stats.js';
import { beatPercent } from './engine/player.js';
import { online, codeIn, getShared, linkTo, loadPlayer, loadChallenge, saveChallenge } from './online.js';
import { useBoard } from './useBoard.js';
import { buzz } from './theme.js';
import { playCue, cueFor } from './sound.js';
import Header from './components/Header.jsx';
import Home from './screens/Home.jsx';
import Game from './screens/Game.jsx';
import Between from './screens/Between.jsx';
import Results from './screens/Results.jsx';
import Stats from './screens/Stats.jsx';
import Archive from './screens/Archive.jsx';
import How from './screens/How.jsx';
import AskName from './components/AskName.jsx';
import { activeSeason } from './season.js';
import { Backdrop, Front, lookClass } from './components/Festive.jsx';

export const SHARE_URL = 'https://dnevnaslagalica.rs';
const STAGE_W = 1448, STAGE_H = 1086, STAGE_PAD = 44, MAX_ZOOM = 2.2;

const storage = makeStorage();
// Read before the boot effect can rewrite the URL (practice links), so ?tema= works on any link.
const SEASON = activeSeason();

/** Viewport mode: TV stage on wide landscape screens, scrolling column otherwise. */
function useViewport() {
  const get = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const stage = w >= 760 && w / h >= 1.05;
    return { w, h, stage, narrow: !stage && w < 640 };
  };
  const [v, setV] = useState(get);
  useEffect(() => {
    const f = () => setV(get());
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  return v;
}

export default function App() {
  const [s, dispatch] = useReducer(reducer, undefined, initialState);
  const vp = useViewport();
  const [now, setNow] = useState(Date.now());
  const board = useBoard(s);
  const [challenge, setChallenge] = useState(null); // a friend's result opened from a shared link
  const fitBox = useRef(null), fitIn = useRef(null);
  const relaxed = typeof location !== 'undefined' && /[?&]relaxed/.test(location.search);

  // Boot: today's puzzle + saved progress + history
  useEffect(() => {
    const day = dayNumber();
    // Links from the static pages: ?dan=N replays a past challenge as practice (archive pages),
    // ?igra=skocko opens one game straight away (game guide pages). Practice never touches today's
    // challenge; without ?dan a random past day is used so today's puzzle is not given away.
    const q = new URLSearchParams(location.search);
    // ?izazov=CODE is a friend's shared result: today's stays on the home screen until it is beaten.
    const code = online ? codeIn(q) : null;
    if (online) setChallenge(loadChallenge(day));
    if (code) {
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      getShared(code, loadPlayer().id).then((c) => {
        if (c.you) return;
        saveChallenge(c); setChallenge(c);
        track('challenge_opened', { today: c.day === day ? 'yes' : 'no' });
      }, () => {});
    }
    const linkGi = GAMES.findIndex((g) => g.id.toLowerCase() === (q.get('igra') || '').toLowerCase());
    const asked = q.has('dan') ? parseInt(q.get('dan'), 10) : null;
    const past = day < 2 ? 0
      : asked != null ? (asked >= 1 && asked < day ? asked : 0)
      : linkGi >= 0 ? 1 + Math.floor(Math.random() * (day - 1)) : 0;
    // The practice puzzle is loaded before the first render, so the real game cannot be started in between.
    Promise.all([loadPuzzle(day), past ? loadPuzzle(past) : null]).then(([puzzle, old]) => {
      dispatch({ type: 'INIT', day, puzzle, progress: storage.loadProgress(day), history: storage.loadHistory(), practiced: storage.loadPractice() });
      // Dev shortcut: ?game=N opens game N (1–5) in practice mode without touching the real day.
      const m = /[?&]game=([1-5])/.exec(location.search);
      if (m) { dispatch({ type: 'PRACTICE', day, puzzle }); dispatch({ type: 'START_GAME', gi: +m[1] - 1 }); return; }
      if (!old) return;
      dispatch({ type: 'PRACTICE', day: past, puzzle: old });
      if (linkGi > 0) dispatch({ type: 'START_GAME', gi: linkGi });
      track('practice_link', { game: linkGi < 0 ? 'all' : GAMES[linkGi].name });
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
    });
  }, []);

  // Timer: real elapsed time, 200 ms resolution
  useEffect(() => {
    if (!(s.screen === 'game' && s.running && !s.locked)) return undefined;
    let last = performance.now();
    const iv = setInterval(() => {
      const t = performance.now(); const dt = (t - last) / 1000; last = t;
      dispatch({ type: 'TICK', dt, relaxed });
    }, 200);
    return () => clearInterval(iv);
  }, [s.screen, s.running, s.locked, relaxed]);

  // Timer cues: a quiet note at half time and in the last seconds
  const prevT = useRef(null);
  useEffect(() => {
    const prev = prevT.current;
    prevT.current = s.t;
    if (prev == null || relaxed || s.screen !== 'game' || !s.running) return;
    const cue = cueFor(prev, s.t, s.tMax);
    if (cue) playCue(cue);
  }, [s.t, s.tMax, s.screen, s.running, relaxed]);

  // Result commit after the short "Tačno!" beat
  useEffect(() => {
    if (!s.pending) return undefined;
    const { seq, delay } = s.pending;
    const id = setTimeout(() => dispatch({ type: 'COMMIT', seq }), delay);
    return () => clearTimeout(id);
  }, [s.pending]);

  // Delayed dispatches (Ko zna zna question advance)
  useEffect(() => {
    if (!s.later || s.screen !== 'game') return undefined;
    const { seq, delay } = s.later;
    const id = setTimeout(() => dispatch({ type: 'LATER_FIRE', seq }), delay);
    return () => clearTimeout(id);
  }, [s.later, s.screen]);

  // Persist progress; record the day in history once it is finished
  useEffect(() => {
    if (!s.ready || s.practice) return;
    storage.saveProgress(progressOf(s));
  }, [s.ready, s.practice, s.scores, s.reveals, s.done, s.gi, s.game, s.t, s.screen, s.paused, s.pending]);
  useEffect(() => {
    if (!s.ready || s.practice || !s.done || s.history[s.day]) return;
    const history = storage.recordDay(s.day, s.scores, totalOf(s.scores), maxesOf(s.puzzle));
    dispatch({ type: 'HISTORY', history });
    track('day_completed', dayProps(history, s.day, totalOf(s.scores)));
  }, [s.ready, s.practice, s.done, s.day, s.scores, s.history]);

  // A past challenge played to the end as practice is remembered for the archive (never for the
  // streak or the stats). A run opened on a single game leaves the other games empty and is not kept.
  useEffect(() => {
    if (!s.ready || !s.practice || !s.done) return;
    const n = s.practiceDay;
    if (!(n >= 1 && n < s.day) || s.history[n] || s.practiced[n] || s.scores.some((x) => x == null)) return;
    dispatch({ type: 'PRACTICED', practiced: storage.recordPractice(n, s.scores, totalOf(s.scores), maxesOf(s.puzzle)) });
  }, [s.ready, s.practice, s.done, s.practiceDay, s.day, s.scores, s.history, s.practiced, s.puzzle]);

  // Analytics: one event per game finished today (shows where players drop off).
  // The first snapshot after boot is only a baseline, so restored progress is not re-sent.
  const prevScores = useRef(null);
  useEffect(() => {
    if (!s.ready || s.practice) { prevScores.current = null; return; }
    const prev = prevScores.current;
    prevScores.current = s.scores;
    if (!prev) return;
    s.scores.forEach((x, i) => {
      if (x != null && prev[i] == null) track('game_finished', { game: GAMES[i].name, score: x });
    });
  }, [s.ready, s.practice, s.scores]);

  // Wall clock for countdowns
  useEffect(() => {
    if (!(s.screen === 'results' || s.screen === 'home')) return undefined;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [s.screen]);

  // Toast auto-hide
  useEffect(() => {
    if (!s.toast) return undefined;
    const id = setTimeout(() => dispatch({ type: 'TOAST_CLEAR' }), 2200);
    return () => clearTimeout(id);
  }, [s.toast]);

  // Keyboard play on desktop
  useEffect(() => {
    const onKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (s.screen !== 'game' || s.locked) return;
      const k = e.key;
      if (s.gi === 0) {
        if (k === 'Enter') dispatch({ type: 'SL_SUBMIT' });
        else if (k === 'Backspace') dispatch({ type: 'SL_BACK' });
        else if (/^[a-zA-ZčćšžđČĆŠŽĐ]$/.test(k)) { dispatch({ type: 'SL_TYPE', letter: k.toUpperCase() }); }
        else return;
      } else if (s.gi === 1) {
        if (k === 'Backspace') dispatch({ type: 'MB_BACK' });
        else if (k === 'Enter') dispatch({ type: 'MB_SUBMIT' });
        else {
          const m = { '+': '+', '-': '−', '*': '×', '/': '÷', '(': '(', ')': ')' }[k];
          if (m) dispatch({ type: 'MB_PUSH', tok: { o: m } });
          else if (/^[1-6]$/.test(k)) dispatch({ type: 'MB_PUSH', tok: { n: +k - 1 } });
          else return;
        }
      } else if (s.gi === 2) {
        if (/^[1-6]$/.test(k)) dispatch({ type: 'SK_ADD', i: +k - 1 });
        else if (k === 'Enter') dispatch({ type: 'SK_SUBMIT' });
        else if (k === 'Backspace') dispatch({ type: 'SK_DEL' });
        else return;
      } else if (s.gi === 3) {
        const m = { a: 0, b: 1, c: 2, 1: 0, 2: 1, 3: 2 }[k.toLowerCase()];
        if (m != null) dispatch({ type: 'KZ_ANSWER', i: m });
        else if (k === 'n' || k === 'N') dispatch({ type: 'KZ_ANSWER', i: -1 });
        else return;
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s.screen, s.gi, s.locked]);

  // Stage: zoom the content column so it fills the TV frame — up when there is free
  // space, down when it would overflow — capped so the column never exceeds the frame width.
  const fit = useCallback(() => {
    const b = fitBox.current, el = fitIn.current;
    if (!b || !el) return;
    if (!vp.stage) {
      el.style.zoom = '1';
      // Phone games are laid out to fit one screen; on very short screens (or a long Ko zna zna
      // question) shrink slightly instead of scrolling, but never so much that taps get hard.
      if (!vp.narrow || s.screen !== 'game') return;
      for (let n = 0; n < 3; n++) {
        const c = b.clientHeight, sh = b.scrollHeight;
        if (sh <= c + 1) break;
        const z = Math.max(0.85, parseFloat(el.style.zoom) * c / sh * 0.995);
        el.style.zoom = String(z);
        if (z === 0.85) break;
      }
      return;
    }
    el.style.zoom = '1';
    const screen = el.querySelector('[data-screen]');
    const content = screen && screen.firstElementChild;
    // Measure the natural (unstretched) height: the column normally fills the frame.
    el.style.minHeight = '0';
    if (screen) screen.style.flex = 'none';
    const naturalH = el.scrollHeight;
    const contentW = content ? content.offsetWidth : el.clientWidth;
    el.style.minHeight = '';
    if (screen) screen.style.flex = '';
    const availW = b.clientWidth - 2 * STAGE_PAD;
    const byHeight = b.clientHeight / Math.max(1, naturalH);
    let z = Math.min(byHeight, availW / Math.max(1, contentW), MAX_ZOOM);
    z = Math.max(0.4, z);
    el.style.zoom = String(z);
    // Reflow can change the height (header wraps, text wraps); settle in a few passes.
    for (let n = 0; n < 3; n++) {
      const c = b.clientHeight, sh = b.scrollHeight;
      if (sh <= c + 1) break;
      z = Math.max(0.4, z * c / sh * 0.995);
      el.style.zoom = String(z);
    }
    b.scrollTop = 0;
  }, [vp.stage, vp.narrow, s.screen]);
  useEffect(() => { fit(); }, [s.screen, s.gi, s.ready, vp.w, vp.h, vp.stage, fit]);
  useEffect(() => {
    if (!fitIn.current) return undefined;
    // Observe the screen content, not the zoomed wrapper, so our own zoom changes do not re-trigger fitting.
    const ro = new ResizeObserver(() => fit());
    const target = fitIn.current.querySelector('[data-screen]');
    if (target) ro.observe(target);
    if (document.fonts) document.fonts.ready.then(() => fit());
    return () => ro.disconnect();
  }, [fit, s.screen, s.gi, s.ready]);

  const toast = (msg) => dispatch({ type: 'TOAST', msg });
  const act = useCallback((type, extra) => { buzz(); dispatch({ type, ...(extra || {}) }); }, []);

  const share = () => {
    const stats = summarize(s.history, s.day);
    const maxes = maxesOf(s.puzzle);
    // The preview of the server's link shows the points of each game; without the server it shows their tiers (tools/share-cards.mjs).
    const total = totalOf(s.scores);
    // On the leaderboard the link leads to this very result, so whoever opens it can play against it.
    const listed = board.board?.me?.points === total ? board.board : null;
    const url = online ? linkTo(s.day, s.scores, listed?.me.share) : shareUrl(SHARE_URL, s.scores, maxes);
    const text = shareText(s.day, s.scores, total, stats.streak, url, maxes, beatPercent(listed));
    track('share', { listed: listed ? 'yes' : 'no' });
    const done = () => toast('Rezultat je kopiran');
    const fallback = () => {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      ta.remove(); done();
    };
    try {
      if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) { navigator.share({ text }).catch(() => {}); return; }
      navigator.clipboard.writeText(text).then(done, fallback);
    } catch (e) { fallback(); }
  };

  const nav = {
    home: () => dispatch({ type: 'HOME' }),
    stats: () => dispatch({ type: 'GO', screen: 'stats' }),
    archive: () => dispatch({ type: 'GO', screen: 'archive' }),
    how: () => dispatch({ type: 'GO', screen: 'how' }),
    back: () => dispatch({ type: 'BACK' }),
    primary: () => act('PRIMARY'),
    next: () => act('NEXT'),
    practice: async (day) => { const puzzle = await loadPuzzle(day); dispatch({ type: 'PRACTICE', day, puzzle }); },
    share,
  };

  const k = Math.min(vp.w / STAGE_W, vp.h / STAGE_H);
  const screenStyle = vp.stage
    ? { left: (vp.w - STAGE_W * k) / 2, top: (vp.h - STAGE_H * k) / 2, width: STAGE_W, height: STAGE_H, transform: `scale(${k})` }
    : undefined;

  // Phone-sized home carries its own top row (day chip + buttons) and logo, so the global header is skipped there.
  const homePhone = s.screen === 'home' && vp.narrow;
  const showTop = !['game', 'between'].includes(s.screen) && !homePhone;
  const common = { s, dispatch, act, nav, vp, now, relaxed, season: SEASON, board, challenge };
  const look = SEASON && SEASON.look;
  const lights = vp.stage ? 18 : vp.narrow ? 8 : 12; // ornaments on the garland
  const calm = ['game', 'between'].includes(s.screen);

  return (
    <div className={'tv-outer' + (vp.stage ? ' stage' : '') + lookClass(look) + (look && calm ? ' fest-calm' : '')}>
      <div className="tv-screen" style={screenStyle}>
        <div aria-hidden="true" className="ov ov-scan" />
        {vp.stage && <div aria-hidden="true" className="ov ov-rgb" />}
        <div aria-hidden="true" className="ov ov-glow" />
        {vp.stage && <div aria-hidden="true" className="ov ov-noise" />}
        {vp.stage && <div aria-hidden="true" className="ov ov-vignette" />}
        {vp.stage && <div aria-hidden="true" className="ov ov-roll" />}
        {look && !calm && <Front look={look} stage={vp.stage} n={lights} />}
        {/* In the stage the content layer has its own (filtered) background, so the backdrop goes inside it. */}
        {look && !vp.stage && <Backdrop look={look} calm={calm} />}
        <div ref={fitBox} className="tv-fit">
          {look && vp.stage && <Backdrop look={look} calm={calm} n={lights} />}
          <div ref={fitIn} className={'tv-inner' + (s.screen === 'home' && !vp.narrow ? ' home' : '')}>
            {showTop && <Header nav={nav} />}
            <div data-screen className="screen">
              {!s.ready && <div style={{ flex: 1, display: 'grid', placeItems: 'center', fontWeight: 800 }}>Učitavanje…</div>}
              {s.ready && s.screen === 'home' && <Home {...common} />}
              {s.ready && s.screen === 'game' && <Game {...common} />}
              {s.ready && s.screen === 'between' && <Between {...common} />}
              {s.ready && s.screen === 'results' && <Results {...common} />}
              {s.ready && s.screen === 'stats' && <Stats {...common} />}
              {s.ready && s.screen === 'archive' && <Archive {...common} />}
              {s.ready && s.screen === 'how' && <How {...common} />}
            </div>
          </div>
        </div>
        {s.ready && s.screen === 'home' && <AskName save={board.saveName} onSaved={() => toast('Nadimak je sačuvan')} />}
        {s.toast && <div role="status" className="toast">{s.toast}</div>}
      </div>
    </div>
  );
}
