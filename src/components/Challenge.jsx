import React from 'react';
import { GAMES, totalOf } from '../engine/rules.js';
import { pad3 } from '../engine/day.js';
import { Btn, Panel, Kicker } from './ui.jsx';

/** Whoever shared the result may not have given a nickname. */
const friend = (c) => c.name || 'Prijatelj';

/** Home: whose result the link was for, and the way to play against it. */
export function ChallengeBar({ c, s, nav }) {
  if (!c) return null;
  const mine = c.day === s.day ? (s.done ? totalOf(s.scores) : null) : (s.history[c.day] || s.practiced[c.day])?.total ?? null;
  const past = c.day < s.day;
  const line = mine != null ? `Ti: ${mine} poena` : past ? `Izazov #${pad3(c.day)}` : c.day === s.day ? 'Možeš li bolje?' : `Izazov #${pad3(c.day)} za tebe počinje sutra`;
  return (
    <div className="panel challenge-bar">
      <div>
        <span><b>{friend(c)}</b> · {c.points} poena</span>
        <span className="board-note">{line}</span>
      </div>
      {past && mine == null && <Btn onClick={() => nav.practice(c.day)} style={{ height: 40, padding: '0 14px' }}>Odigraj</Btn>}
    </div>
  );
}

/** Results: game by game against the friend. */
export function Compare({ c, scores }) {
  const rows = [...GAMES.map((g, i) => [g.name, scores[i] || 0, c.scores[i]]), ['Ukupno', totalOf(scores), c.points]];
  const [, me, other] = rows[rows.length - 1];
  return (
    <Panel className="board">
      <div className="board-head"><Kicker>Ti i {friend(c)}</Kicker><span className="board-note">{me > other ? 'Pobeda!' : me === other ? 'Nerešeno' : `Razlika ${other - me}`}</span></div>
      <table className="compare">
        <thead><tr><th scope="col"><span className="sr-only">Igra</span></th><th scope="col">Ti</th><th scope="col">{friend(c)}</th></tr></thead>
        <tbody>{rows.map(([name, a, b]) => (
          <tr key={name}><th scope="row">{name}</th><td className={'mono' + (a > b ? ' win' : '')}>{a}</td><td className={'mono' + (b > a ? ' win' : '')}>{b}</td></tr>
        ))}</tbody>
      </table>
    </Panel>
  );
}
