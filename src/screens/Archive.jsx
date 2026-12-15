import React, { useState } from 'react';
import { gradesOf } from '../engine/stats.js';
import { pad3, dateOfDay, longDate, monthGrid, MONTHS } from '../engine/day.js';
import { GRADE_COLORS, MUTE, Y, W } from '../theme.js';
import { Btn, Gold, Panel, Kicker } from '../components/ui.jsx';

const WEEKDAYS = ['P', 'U', 'S', 'Č', 'P', 'S', 'N'];
/** A month as one number (year × 12 + month), so "previous" and "next" are −1 and +1. */
const monthOf = (d) => d.getFullYear() * 12 + d.getMonth();

/** One day of the calendar: a past challenge is a button, today and days outside the game are plain. */
function Cell({ c, today, res, selected, onSelect }) {
  if (!c) return <span />;
  if (c.n === today) return <span className="cal-cell cal-today"><span className="cal-num">{c.d}</span><small>danas</small></span>;
  if (c.n < 1 || c.n > today) return <span className="cal-cell cal-off"><span className="cal-num">{c.d}</span></span>;
  const state = !res ? 'nije odigran' : res.kind === 'day' ? 'odigran, ' + res.e.total + ' poena' : 'vežba, ' + res.e.total + ' poena';
  return (
    <button className="cal-cell cal-day" aria-pressed={selected} aria-label={'Izazov ' + c.n + ', ' + longDate(dateOfDay(c.n)) + ', ' + state} onClick={onSelect}>
      <span className="cal-num" style={{ color: res && res.kind === 'day' ? Y : W }}>{c.d}</span>
      <span className="cal-dots">{gradesOf(res && res.e).map((g, i) => <i key={i} style={{ background: g == null ? MUTE : GRADE_COLORS[g] }} />)}</span>
    </button>
  );
}

/** The selected challenge: when and how it was played, and the button that starts it as practice. */
function DayDetail({ n, res, onPlay }) {
  const status = !res ? 'Nije odigrano' : res.kind === 'day' ? 'Odigrano na dan' : 'Odigrano kao vežba';
  return (
    <div className="row-card col" style={{ gap: 10, padding: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '4px 10px' }}>
        <span style={{ display: 'flex', alignItems: 'baseline', gap: 10, minWidth: 0 }}>
          <span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 20 }}>#{pad3(n)}</span>
          <span className="soft" style={{ fontSize: 13, fontWeight: 800, fontStyle: 'italic' }}>{longDate(dateOfDay(n))}</span>
        </span>
        <Kicker y={!!res && res.kind === 'day'} style={{ fontSize: 11 }}>{status}</Kicker>
      </div>
      {res ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', gap: 4 }}>{gradesOf(res.e).map((g, i) => <span key={i} style={{ width: 20, height: 20, borderRadius: 2, background: g == null ? MUTE : GRADE_COLORS[g] }} />)}</div>
          <span className="well mono" style={{ minWidth: 52, height: 36, padding: '0 8px', display: 'grid', placeItems: 'center', fontWeight: 800, fontStyle: 'italic', fontSize: 18, color: Y }}>{res.e.total}</span>
          <Btn onClick={onPlay} style={{ height: 44, padding: '0 16px', marginLeft: 'auto', whiteSpace: 'nowrap' }}>Igraj ponovo</Btn>
        </div>
      ) : (
        <Gold onClick={onPlay} style={{ height: 48, fontSize: 16 }}>Igraj izazov #{pad3(n)}</Gold>
      )}
    </div>
  );
}

/**
 * Archive: every past challenge on a month calendar. A day played on its own date shows its result
 * (yellow number), one played later as practice shows that result (white number); any past day can
 * be started as practice. One month at a time, so the page fits the TV stage without scrolling.
 */
export default function Archive({ s, nav }) {
  const last = s.day - 1;
  const resultOf = (n) => (s.history[n] ? { e: s.history[n], kind: 'day' } : s.practiced && s.practiced[n] ? { e: s.practiced[n], kind: 'practice' } : null);
  const pastIn = (m) => monthGrid(Math.floor(m / 12), m % 12).flat().filter((c) => c && c.n >= 1 && c.n <= last).map((c) => c.n);
  /** The day a month opens on: its latest challenge not played yet, else its latest one. */
  const pick = (m) => { const days = pastIn(m); const open = days.filter((n) => !resultOf(n)); return (open.length ? open : days).pop() ?? null; };

  const first = monthOf(dateOfDay(1)), current = monthOf(dateOfDay(s.day));
  const [month, setMonth] = useState(() => monthOf(dateOfDay(Math.max(1, last))));
  const [sel, setSel] = useState(() => pick(monthOf(dateOfDay(Math.max(1, last)))));
  const go = (m) => { setMonth(m); setSel(pick(m)); };

  const weeks = monthGrid(Math.floor(month / 12), month % 12);
  const days = pastIn(month);
  const played = days.filter((n) => resultOf(n)).length;
  const arrow = (on) => ({ width: 44, height: 40, padding: 0, fontSize: 18, opacity: on ? 1 : 0.35 });

  return (
    <div className="col" style={{ width: '100%', maxWidth: 640, margin: '0 auto', gap: 14, padding: '4px 0 36px', animation: 'rise .4s both' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><h2 className="h2">Arhiva</h2><Btn onClick={nav.home} style={{ height: 44, padding: '0 18px' }}>Zatvori</Btn></div>
      <span className="soft" style={{ fontSize: 15 }}>Svaki prošli izazov možeš da odigraš kao vežbu. Vežba ne utiče na niz ni na statistiku.</span>
      {last < 1 ? (
        <Panel style={{ padding: 8 }}><span className="soft" style={{ display: 'block', padding: 12, fontSize: 15 }}>Ovo je prvi izazov. Arhiva počinje sutra.</span></Panel>
      ) : (
        <Panel style={{ padding: 'clamp(10px,2.4cqw,14px)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Btn aria-label="Prethodni mesec" disabled={month <= first} onClick={() => go(month - 1)} style={arrow(month > first)}>‹</Btn>
            <div className="col" style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 3 }}>
              <span style={{ fontWeight: 800, fontStyle: 'italic', fontSize: 19, lineHeight: 1, textTransform: 'uppercase' }}>{MONTHS[month % 12]} {Math.floor(month / 12)}</span>
              <span className="soft" style={{ fontSize: 12, fontWeight: 800 }}>{days.length ? 'Odigrano ' + played + ' od ' + days.length : 'Nema prošlih izazova'}</span>
            </div>
            <Btn aria-label="Sledeći mesec" disabled={month >= current} onClick={() => go(month + 1)} style={arrow(month < current)}>›</Btn>
          </div>
          <div className="cal">
            {WEEKDAYS.map((d, i) => <span key={'h' + i} className="cal-head" aria-hidden="true">{d}</span>)}
            {weeks.flat().map((c, i) => <Cell key={i} c={c} today={s.day} res={c ? resultOf(c.n) : null} selected={!!c && c.n === sel} onSelect={() => setSel(c.n)} />)}
          </div>
          {sel != null && <DayDetail n={sel} res={resultOf(sel)} onPlay={() => nav.practice(sel)} />}
          <span className="soft" style={{ fontSize: 12, lineHeight: 1.4, textAlign: 'center' }}>Žut broj: izazov odigran na svoj dan. Beo broj sa obojenim kvadratima: odigran kao vežba.</span>
        </Panel>
      )}
    </div>
  );
}
