import React from 'react';
import { GAMES, grade, gameMax, percent } from '../engine/rules.js';
import { bestWord, bonusFor, letterCount, splitLetters, BONUS_SAME_WORD, BONUS_SAME_LENGTH, BONUS_LONGER } from '../engine/slagalica.js';
import { solve } from '../engine/mojbroj.js';
import { QUESTIONS } from '../engine/kozna.js';
import { feedback } from '../engine/skocko.js';
import { GRADE_COLORS, MUTE, YS, UN, OPEN, DASH, N, Y, R, I2, SKIPC } from '../theme.js';
import { Btn, Gold, Panel, Kicker, Sym, GameArt, CountUp } from '../components/ui.jsx';
import { DayDots } from './Game.jsx';

/**
 * Reveal data for one game: verdict, note and the comparison block. `opt.full` asks for the long
 * version (results review), `opt.narrow` for the phone-sized one.
 */
export function revealOf(s, gi, opt = {}) {
  const rd = s.reveals[gi] || {};
  const pts = s.scores[gi] || 0;
  const P = s.puzzle;
  const max = gameMax(gi, P);
  if (gi === 0) {
    const w = rd.word || '';
    const best = bestWord(P.slagalica);
    const bonus = rd.ok ? bonusFor(w, best) : 0;
    const bonusTxt = bonus === BONUS_SAME_WORD ? 'To je zadata reč: +5 bonus.' : bonus === BONUS_SAME_LENGTH ? 'Iste dužine kao zadata reč: +10 bonus.' : bonus === BONUS_LONGER ? 'Duža od zadate reči: +15 bonus!' : '';
    const note = rd.ok ? (bonus ? letterCount(w) + ' slova · ' + bonusTxt : 'Tvoja reč ima ' + letterCount(w) + ' slova. Zadata reč ima ' + letterCount(best) + '.') : w ? 'Reč „' + w + '“ nije u rečniku.' : 'Vreme je isteklo pre nego što si potvrdio reč.';
    const verdict = bonus ? 'Savršeno!' : pts >= Math.max(6, max - 8) ? 'Odlična reč!' : pts > 0 ? 'Tačno!' : 'Bez poena';
    return { verdict, note, body: <SlBody w={w} tiles={rd.tiles} ok={rd.ok} best={best} top={P.slagalica.top || []} count={(P.slagalica.words || []).length} full={opt.full} narrow={opt.narrow} /> };
  }
  if (gi === 1) {
    const T = P.mojBroj.target;
    const solved = P.mojBroj.solution ? { text: P.mojBroj.solution, value: T, diff: 0 } : solve(P.mojBroj.numbers, T);
    const d = rd.val != null ? Math.abs(T - rd.val) : null;
    const full = pts >= 10;
    const note = d === 0 ? 'Tačno do broja.' : full ? 'Traženi broj nije dostižan, a tvoj rezultat je najbliži mogući.' : pts ? 'Razlika od traženog broja: ' + d + '. Blizu si, pa dobijaš ' + pts + ' poena.' : d != null ? 'Razlika od traženog broja: ' + d + '. Poene donosi rezultat udaljen najviše 20.' : 'Izraz nije završen na vreme.';
    const verdict = full ? 'Tačno!' : pts ? 'Blizu!' : 'Ovog puta ne';
    return { verdict, note, body: <MbBody expr={rd.expr} val={rd.val} sol={solved.text} target={T} solValue={solved.value} /> };
  }
  if (gi === 2) {
    const note = rd.won ? 'Pogođeno iz ' + rd.n + '. pokušaja.' : 'Kombinacija nije pogođena.';
    return { verdict: rd.won ? 'Pogođeno!' : 'Tajna otkrivena', note, body: <SkBody rows={rd.rows || (rd.last && rd.last.length ? [{ g: rd.last }] : [])} secret={P.skocko.secret} /> };
  }
  if (gi === 3) {
    const res = rd.res || [];
    const c = res.filter((x) => x === 1).length, w = res.filter((x) => x === -1).length;
    const note = c + ' tačnih · ' + w + ' netačnih · ' + (QUESTIONS - c - w) + ' bez odgovora';
    const verdict = c >= QUESTIONS ? 'Sve tačno!' : c >= QUESTIONS * 0.8 ? 'Odlično!' : c >= QUESTIONS * 0.6 ? 'Dobro!' : 'Može bolje';
    return { verdict, note, body: <KzBody res={res} qs={P.koZnaZna} /> };
  }
  const sol = rd.sol || [0, 0, 0, 0];
  const n = sol.filter((x) => x === 1).length;
  const note = (rd.fin === 1 ? 'Pogodio si konačno rešenje' : 'Konačno rešenje nije pogođeno') + ' · samostalno rešenih kolona: ' + n + ' od 4. Žuto = tvoja rešenja' + (rd.open ? ', tamna polja nisi otvorio.' : '.');
  const verdict = rd.fin === 1 ? 'Rešeno!' : pts > 0 ? 'Delimično' : 'Bez poena';
  return { verdict, note, body: <AsBody sol={sol} fin={rd.fin} open={rd.open} A={P.asocijacije} /> };
}

/** One letter tile of a revealed word. LJ, NJ and DŽ are one tile, set smaller so both characters fit. */
const Letter = ({ l, st, delay }) => (
  <span style={{ width: 'clamp(30px,7.6cqw,40px)', height: 'clamp(36px,9cqw,46px)', borderRadius: 3, display: 'grid', placeItems: 'center', fontWeight: 800, fontStyle: 'italic', fontSize: l.length > 1 ? 'clamp(13px,3.6cqw,18px)' : 'clamp(18px,5cqw,24px)', letterSpacing: l.length > 1 ? '-0.03em' : 0, background: st.bg, boxShadow: st.sh, color: st.fg, textShadow: st.fg === N ? 'none' : undefined, animation: delay != null ? 'flipIn .4s both' : undefined, animationDelay: delay != null ? delay + 'ms' : undefined }}>{l}</span>
);
const TILE = { bg: 'radial-gradient(130% 100% at 30% 10%,#5a80f6,#2d55dc 55%,#2343c0)', sh: 'inset 0 0 0 3px #d0dcfa,inset 0 0 0 5px oklch(0.45 0.17 266),inset 0 7px 9px oklch(1 0 0 / .28),0 0 0 2px oklch(0.17 0.1 270),4px 5px 0 oklch(0.1 0.07 272 / .6)', fg: 'oklch(0.99 0.005 250)' };

/** One of the day's other long words; yellow when it is the word the player found. */
const WordChip = ({ word, mine }) => (
  <span style={{ height: 26, padding: '0 8px', borderRadius: 3, display: 'inline-flex', alignItems: 'center', fontWeight: 800, fontSize: 'clamp(12px,3.4cqw,14px)', letterSpacing: '.03em', whiteSpace: 'nowrap', background: mine ? YS.bg : 'oklch(0.23 0.104 262)', boxShadow: mine ? 'none' : DASH, color: mine ? N : 'inherit', textShadow: mine ? 'none' : undefined }}>{word}</span>
);

/**
 * Other long words the letters allowed (the day's `top` list: dictionary head-words only, longest
 * first, every listed length complete). Between games only the first few are shown so the reveal
 * stays short; the results review lists all of them by length, with the number of accepted words.
 */
function MoreWords({ top, mine, full, narrow, count }) {
  if (!top.length) return null;
  const chips = (list) => <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, minWidth: 0 }}>{list.map((x) => <WordChip key={x} word={x} mine={x === mine} />)}</div>;
  if (!full) return <div className="col" style={{ gap: 8 }}><Kicker>Još dugih reči</Kicker>{chips(top.slice(0, narrow ? 4 : 6))}</div>;
  const lengths = [...new Set(top.map(letterCount))];
  return (
    <div className="col" style={{ gap: 8 }}><Kicker>Još dugih reči</Kicker>
      {lengths.map((n) => (
        <div key={n} style={{ display: 'grid', gridTemplateColumns: '58px minmax(0,1fr)', alignItems: 'start', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 800, lineHeight: '26px', color: I2, whiteSpace: 'nowrap' }}>{n} slova</span>
          {chips(top.filter((x) => letterCount(x) === n))}
        </div>
      ))}
      {count > 0 && <span style={{ fontSize: 13, lineHeight: 1.4, color: I2 }}>Od ovih slova priznaje se ukupno {count} reči, računajući sve oblike.</span>}
    </div>
  );
}

function SlBody({ w, tiles, ok, best, top = [], count = 0, full, narrow }) {
  const st = ok ? YS : { ...UN, fg: 'oklch(0.7 0.06 255)' };
  // The tiles as the player picked them; days saved before tiles were stored fall back to reading the word.
  const mine = tiles && tiles.length ? tiles : splitLetters(w);
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="col" style={{ gap: 8 }}><Kicker>Tvoja reč</Kicker>
        {w ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{mine.map((l, i) => <Letter key={i} l={l} st={st} />)}</div> : <span style={{ fontSize: 16, fontWeight: 800, fontStyle: 'italic', color: I2 }}>Nisi složio reč</span>}
      </div>
      <div className="col" style={{ gap: 8 }}><Kicker y>Najduža reč</Kicker>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{splitLetters(best).map((l, i) => <Letter key={i} l={l} st={TILE} delay={350 + i * 60} />)}</div>
      </div>
      <MoreWords top={top} mine={ok ? w : null} full={full} narrow={narrow} count={count} />
    </div>
  );
}
function MbBody({ expr, val, sol, target, solValue }) {
  const exact = solValue == null || solValue === target;
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="col" style={{ gap: 8 }}><Kicker>Tvoj izraz</Kicker>
        <div className="well" style={{ padding: '12px 14px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}><span style={{ fontWeight: 800, fontSize: 'clamp(17px,4.6cqw,21px)' }}>{expr || '—'}</span><span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 20, color: I2 }}>{val != null ? '= ' + val : ''}</span></div>
      </div>
      <div className="col" style={{ gap: 8 }}><Kicker y>{exact ? 'Jedno tačno rešenje' : 'Najbliže moguće rešenje'}</Kicker>
        <div className="well" style={{ boxShadow: 'inset 0 0 0 1.5px oklch(0.87 0.17 92 / .7)', padding: '12px 14px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, animation: 'rise .4s .3s both' }}><span style={{ fontWeight: 800, fontSize: 'clamp(17px,4.6cqw,21px)' }}>{sol}</span><span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 20, color: Y }}>= {exact ? target : solValue}</span></div>
      </div>
    </div>
  );
}
/** Every attempt with its feedback pegs, then the secret, so the whole game can be reviewed. */
function SkBody({ rows, secret }) {
  const S = 'clamp(34px,9cqw,44px)';
  const cell = (i, k, reveal) => <div key={k} className="well" style={{ width: S, height: S, display: 'grid', placeItems: 'center', boxShadow: reveal ? 'inset 0 0 0 1.5px oklch(0.87 0.17 92 / .7)' : undefined }}>{i != null && <Sym i={i} size="clamp(20px,5.4cqw,26px)" anim={reveal ? 'flipIn .45s both' : undefined} delay={reveal ? 300 + k * 140 : 0} />}</div>;
  const line = { display: 'grid', gridTemplateColumns: '14px auto auto', justifyContent: 'start', alignItems: 'center', gap: 'clamp(8px,2.4cqw,14px)' };
  const cells = { display: 'flex', gap: 'clamp(4px,1.2cqw,6px)' };
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="col" style={{ gap: 8 }}><Kicker>Tvoji pokušaji</Kicker>
        {rows.length ? (
          <div className="col" style={{ gap: 'clamp(4px,1.2cqw,6px)' }}>
            {rows.map((row, r) => {
              const f = feedback(row.g, secret);
              return (
                <div key={r} style={line}>
                  <span style={{ fontWeight: 800, fontSize: 13, textAlign: 'center', color: I2 }}>{r + 1}</span>
                  <div style={cells}>{[0, 1, 2, 3].map((k) => cell(row.g[k], k, false))}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,clamp(11px,3cqw,14px))', gap: 'clamp(3px,1cqw,5px)' }}>
                    {[0, 1, 2, 3].map((k) => { const c = k < f.exact ? R : k < f.exact + f.near ? Y : 'transparent'; return <span key={k} style={{ aspectRatio: '1', borderRadius: '50%', background: c, boxShadow: c === 'transparent' ? DASH : 'none' }} />; })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : <span style={{ fontSize: 16, fontWeight: 800, fontStyle: 'italic', color: I2 }}>Nisi potvrdio nijedan pokušaj</span>}
      </div>
      <div className="col" style={{ gap: 8 }}><Kicker y>Tajna kombinacija</Kicker>
        <div style={line}><span /><div style={cells}>{secret.map((x, k) => cell(x, k, true))}</div></div>
      </div>
    </div>
  );
}
/** One compact cell per question (points only), so the reveal fits a phone screen without scrolling. */
function KzBody({ res, qs }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(' + qs.length + ',minmax(0,1fr))', gap: 'clamp(3px,1cqw,6px)' }}>
      {qs.map((q, i) => {
        const r = res[i]; const c = r === 1 ? Y : r === -1 ? R : SKIPC;
        return (
          <div key={i} className="col" title={q.q + ' — ' + q.o[q.a]}
            style={{ height: 'clamp(44px,11cqw,56px)', borderRadius: 4, alignItems: 'center', justifyContent: 'center', gap: 2, background: c, color: N, textShadow: 'none', animation: 'pop .35s both', animationDelay: (200 + i * 60) + 'ms' }}>
            <span style={{ fontSize: 10, fontWeight: 800, opacity: 0.6 }}>{i + 1}</span>
            <span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 'clamp(12px,3.4cqw,16px)', lineHeight: 1 }}>{r === 1 ? '+10' : r === -1 ? '−5' : '0'}</span>
          </div>
        );
      })}
    </div>
  );
}
/** The whole board as on TV: columns A, B above the final, C, D below it, each with its four fields. */
function AsBody({ sol, fin, open, A }) {
  const clip = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0 6px', minWidth: 0 };
  const col = (i, rev) => {
    const C = A.cols[i];
    const st = sol[i] === 1 ? YS : OPEN;
    const fields = C.f.map((w, k) => {
      const seen = !open || open[i][k];
      return <span key={k} title={w} style={{ ...clip, height: 'clamp(26px,6.6cqw,32px)', lineHeight: 'clamp(26px,6.6cqw,32px)', borderRadius: 3, textAlign: 'center', fontWeight: 800, fontSize: 'clamp(11px,3.1cqw,14px)', background: seen ? OPEN.bg : UN.bg, boxShadow: seen ? OPEN.sh : UN.sh, color: seen ? N : I2, textShadow: 'none' }}>{w}</span>;
    });
    const head = <span key="s" title={C.s} style={{ ...clip, height: 'clamp(32px,8cqw,40px)', lineHeight: 'clamp(32px,8cqw,40px)', borderRadius: 4, textAlign: 'center', fontWeight: 800, fontStyle: 'italic', fontSize: 'clamp(12px,3.4cqw,16px)', letterSpacing: '.04em', background: st.bg, boxShadow: st.sh, color: N, textShadow: 'none' }}>{C.L} · {C.s}</span>;
    return <div key={i} className="col" style={{ gap: 4, minWidth: 0 }}>{rev ? [head, ...[...fields].reverse()] : [...fields, head]}</div>;
  };
  const st = fin === 1 ? YS : OPEN;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', columnGap: 10, rowGap: 8 }}>
      {col(0)}{col(1)}
      <div style={{ gridColumn: 'span 2', height: 50, borderRadius: 5, display: 'grid', placeItems: 'center', fontWeight: 800, fontStyle: 'italic', fontSize: 22, letterSpacing: '.05em', background: st.bg, boxShadow: st.sh, color: N, textShadow: 'none', animation: 'pop .5s .3s both' }}>{A.final.s}</div>
      {col(2, true)}{col(3, true)}
    </div>
  );
}

/** Every question with the correct answer and, when it differs, the player's own pick (results review). */
export function KzList({ res, picks, qs }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,340px),1fr))', gap: 8 }}>
      {qs.map((q, i) => {
        const r = res[i]; const c = r === 1 ? Y : r === -1 ? R : SKIPC;
        const p = picks ? picks[i] : null;
        return (
          <div key={i} className="well" style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto', alignItems: 'start', gap: 10, padding: '10px 12px', boxShadow: 'inset 3px 0 0 ' + c, animation: 'rise .3s both', animationDelay: (i * 40) + 'ms' }}>
            <span style={{ fontWeight: 800, fontSize: 13, color: I2, minWidth: 16 }}>{i + 1}.</span>
            <div className="col" style={{ gap: 5, minWidth: 0 }}>
              <span style={{ fontSize: 14, lineHeight: 1.35, textWrap: 'pretty' }}>{q.q}</span>
              <span style={{ fontSize: 14, fontWeight: 800, color: Y }}>✓ {q.o[q.a]}</span>
              {r === -1 && p != null && p >= 0 && <span style={{ fontSize: 14, fontWeight: 800, color: R, textDecoration: 'line-through' }}>✗ {q.o[p]}</span>}
              {r !== 1 && r !== -1 && <span style={{ fontSize: 13, fontStyle: 'italic', color: I2 }}>Bez odgovora</span>}
            </div>
            <span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 14, color: c, whiteSpace: 'nowrap' }}>{r === 1 ? '+10' : r === -1 ? '−5' : '0'}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Grade square, verdict and points for one finished game. */
export function RevealHead({ s, gi, verdict }) {
  const pts = s.scores[gi] || 0;
  const max = gameMax(gi, s.puzzle);
  const gr = grade(gi, s.scores[gi], max);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(12px,3cqw,18px)' }}>
      <div style={{ width: 'clamp(64px,16cqw,80px)', aspectRatio: '1', borderRadius: 5, flexShrink: 0, display: 'grid', placeItems: 'center', background: gr == null ? MUTE : GRADE_COLORS[gr], boxShadow: 'inset 0 1px 0 oklch(1 0 0 / .35),0 3px 0 oklch(0.22 0.104 262)', color: N, fontWeight: 800, fontStyle: 'italic', fontSize: 'clamp(17px,4.4cqw,21px)', animation: 'pop .5s .5s cubic-bezier(.3,1.5,.5,1) both', textShadow: 'none' }}>{percent(pts, max)}%</div>
      <div className="col" style={{ gap: 4, minWidth: 0 }}>
        <span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 'clamp(20px,5.4cqw,26px)', lineHeight: 1.05, textTransform: 'uppercase' }}>{verdict}</span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}><span className="mono" style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 'clamp(42px,11cqw,56px)', lineHeight: 1, color: Y }}>{pts < 0 ? '−' : '+'}<CountUp key={'b' + gi} to={Math.abs(pts)} /></span><span style={{ fontSize: 15, fontWeight: 800, fontStyle: 'italic', color: I2 }}>od {max} poena</span></div>
      </div>
    </div>
  );
}

export default function Between({ s, nav, vp }) {
  const gi = s.gi;
  const R0 = revealOf(s, gi, { narrow: vp && vp.narrow });
  const nx = GAMES[gi + 1];

  return (
    <div className="game-wrap" style={{ paddingTop: 16, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><Kicker>Igra {gi + 1} / 5 · {GAMES[gi].name}</Kicker><DayDots s={s} /></div>
      <Panel style={{ padding: 'clamp(16px,4cqw,24px)', display: 'flex', flexDirection: 'column', gap: 18, animation: 'rise .4s both' }}>
        <RevealHead s={s} gi={gi} verdict={R0.verdict} />
        <div className="hr" />
        {R0.body}
        <span style={{ fontSize: 15, lineHeight: 1.45, color: I2, textWrap: 'pretty' }}>{R0.note}</span>
      </Panel>
      {nx && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 12px', borderRadius: 5, boxShadow: 'inset 0 0 0 1.5px oklch(0.48 0.169 262)', animation: 'rise .4s .3s both' }}>
          <div style={{ width: 76, height: 54, borderRadius: 4, background: 'oklch(0.23 0.104 262)', display: 'grid', placeItems: 'center', flexShrink: 0 }}><GameArt gi={gi + 1} mini /></div>
          <div className="col" style={{ gap: 3, minWidth: 0 }}><Kicker y style={{ fontSize: 11 }}>Sledeće · {nx.timeL}</Kicker><span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 17, textTransform: 'uppercase' }}>{nx.name}</span><span style={{ fontSize: 14, color: I2 }}>{nx.desc}</span></div>
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10, marginTop: 'auto' }}>
        <Btn onClick={nav.home} style={{ height: 62 }}>Pauza</Btn>
        <Gold onClick={nav.next} style={{ height: 62, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><span>{gi < 4 ? 'Sledeća igra' : 'Konačni rezultat'}</span><span>→</span></Gold>
      </div>
    </div>
  );
}
