import React from 'react';
import { newYearOf } from '../season.js';

// Nova godina decorations (see season.js). All purely decorative: aria-hidden, no pointer events.

const BULBS = ['#ff4d5a', '#ffd23f', '#3ddc84', '#4fc3ff', '#ff8a3d', '#d07bff'];

/** String of lights sagging between hooks across the top of the screen. */
export function Garland({ n }) {
  const wire = Array.from({ length: n }, (_, i) => `M${i * 100} 4 Q${i * 100 + 50} 36 ${i * 100 + 100} 4`).join(' ');
  return (
    <div className="ny-garland" aria-hidden="true">
      <svg viewBox={`0 0 ${n * 100} 40`} preserveAspectRatio="none">
        <path d={wire} fill="none" stroke="oklch(0.16 0.06 270)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} style={{ left: ((i + 0.5) / n) * 100 + '%', '--c': BULBS[i % BULBS.length], animationDelay: -((i * 7) % 11) * 0.23 + 's' }} />
      ))}
    </div>
  );
}

/** Two layers of falling snow over the screen. */
export const Snow = () => <div className="ny-snow" aria-hidden="true"><i /><i /></div>;

/** Night sky behind the content: twinkling stars. */
export const Sky = () => <div className="ny-sky" aria-hidden="true" />;

export const Greeting = ({ phone }) => (
  <div className={'ny-greet' + (phone ? ' ny-greet-phone' : '')}>Srećna Nova {newYearOf()}!</div>
);
