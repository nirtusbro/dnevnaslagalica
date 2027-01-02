import React from 'react';
import * as A from './festiveArt.jsx';

// Holiday decorations (which day gets which look: see season.js; styles: festive.css, and the
// "Nova godina" part of styles.css). All purely decorative: aria-hidden, no pointer events.
//
//   Backdrop  behind the content: sky, things drifting by, a scene in the bottom corners
//   Front     over the content: the garland across the top, and snow
//             (in the TV stage the ornaments go into the Backdrop, so they never cover the logo)
//
// During a game (`calm`) only the still background remains.

const BULBS = ['#ff4d5a', '#ffd23f', '#3ddc84', '#4fc3ff', '#ff8a3d', '#d07bff'];
const AZBUKA = 'АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ';

const pick = (list) => (i) => list[i % list.length];
const pastel = pick(['#f6e7bd', '#bfe0f5', '#f7c6c0', '#cfeab8']);
const eggColor = pick(['#c9282e', '#3f7fd6', '#e9a21f', '#4c9a45', '#9a4fb8']);
const petalColor = pick(['#f7a9c4', '#ffd0df', '#f27f9f', '#ffe08a']);
const heartColor = pick(['#ff5d7d', '#ff9db4', '#e5304f', '#ffc2d1']);

/** What hangs on the garland: (index) → drawing. */
const GARLANDS = {
  bozic: (i) => (i % 2 ? <A.OakLeaf c="#a8641f" /> : <A.OakPair c="#c98b2e" c2={i % 4 ? '#8a8f35' : '#b5702a'} />),
  savindan: (i) => <A.LetterCard l={AZBUKA[i % AZBUKA.length]} c={pastel(i)} />,
  sretenje: (i) => (i % 2 ? <A.Pennant c={['#c9282e', '#2f55c4', '#f6f8ff'][((i - 1) / 2) % 3]} /> : <A.Flag />),
  osmimart: (i) => (i % 2 ? <A.TulipHead c={i % 4 === 1 ? '#f48fb4' : '#e2385a'} /> : <A.Mimosa />),
  uskrs: (i) => <A.Egg c={eggColor(i)} k={i} />,
  prvimaj: () => <A.Carnation />,
  nocvestica: (i) => (i % 3 === 1 ? <A.Ghost /> : <A.Pumpkin />),
  valentin: (i) => <A.Heart c={heartColor(i)} />,
};

const sag = (n) => Array.from({ length: n }, (_, i) => `M${i * 100} 4 Q${i * 100 + 50} 36 ${i * 100 + 100} 4`).join(' ');

/** String sagging between hooks across the top of the screen, with lights or the holiday's own ornaments. */
function Garland({ look, n }) {
  const art = GARLANDS[look];
  return (
    <div className={'ny-garland' + (art ? ' fx-garland' : '')} aria-hidden="true">
      <svg viewBox={`0 0 ${n * 100} 40`} preserveAspectRatio="none">
        <path d={sag(n)} fill="none" stroke="oklch(0.16 0.06 270)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: n }, (_, i) => {
        const left = ((i + 0.5) / n) * 100 + '%';
        return art
          ? <b key={i} style={{ left, animationDelay: -((i * 7) % 11) * 0.4 + 's' }}>{art(i)}</b>
          : <i key={i} style={{ left, '--c': BULBS[i % BULBS.length], animationDelay: -((i * 7) % 11) * 0.23 + 's' }} />;
      })}
    </div>
  );
}

/** Two layers of falling snow over the screen. */
const Snow = () => <div className="ny-snow" aria-hidden="true"><i /><i /></div>;

/** Things slowly crossing the screen behind the content. `way`: down, up or across. */
function Drift({ art, n, way = 'down', size = 30, slow = 16 }) {
  return (
    <div className={'fx-drift fx-' + way}>
      {Array.from({ length: n }, (_, i) => {
        const dur = slow + ((i * 5) % 9);
        const at = ((i * 61.8 + 4) % 96) + '%';
        return (
          <i key={i} style={{ [way === 'across' ? 'top' : 'left']: way === 'across' ? 6 + ((i * 37) % 56) + '%' : at,
            '--s': size * (0.7 + ((i * 3) % 5) * 0.15) + 'px', animationDuration: dur + 's', animationDelay: -((i * 0.618) % 1) * dur + 's' }}>
            <span style={{ animationDelay: -(i % 7) * 0.7 + 's' }}>{art && art(i)}</span>
          </i>
        );
      })}
    </div>
  );
}

const Corners = ({ left, right }) => (
  <>
    {left && <div className="fx-corner fx-left">{left}</div>}
    {right && <div className="fx-corner fx-right">{right}</div>}
  </>
);

const SPARKS = ['#ffe08a', '#ff8a8a', '#8fd0ff', '#b6ffb0', '#f3a6ff'];
/** Fireworks: each burst is a ring of sparks that opens and fades. */
const Fireworks = () => [[14, 24], [85, 30], [26, 52], [74, 14], [90, 62], [8, 70]].map(([x, y], i) => (
  <svg key={i} className="fx-burst" viewBox="-100 -100 200 200" style={{ left: x + '%', top: y + '%', animationDelay: -i * 0.8 + 's' }}>
    {Array.from({ length: 24 }, (_, k) => (
      <path key={k} d={k % 2 ? 'M0 -40V-62' : 'M0 -66V-94'} transform={`rotate(${k * 15})`} stroke={SPARKS[(i + (k % 2)) % SPARKS.length]} strokeWidth="4" strokeLinecap="round" />
    ))}
  </svg>
));

/** The moving part behind the content, left out during the games. */
const SCENES = {
  srpskanova: () => <Fireworks />,
  bozic: () => <><div className="fx-star"><A.Star /></div><Drift n={22} way="up" size={6} slow={7} /><Corners left={<A.Fire />} right={<A.Bread />} /></>,
  savindan: () => <><Drift n={16} size={42} slow={20} art={(i) => <A.ChalkLetter l={AZBUKA[(i * 7) % AZBUKA.length]} />} /><div className="fx-ledge" /><Corners left={<A.Books />} right={<A.Quill />} /></>,
  sretenje: () => <><div className="fx-ribbon fx-ribbon-a"><A.Ribbon /></div><div className="fx-ribbon fx-ribbon-b"><A.Ribbon /></div></>,
  osmimart: () => <><Drift n={20} size={22} art={(i) => <A.Petal c={petalColor(i)} />} /><Corners left={<A.Tulips />} right={<A.Tulips />} /></>,
  uskrs: () => <><Corners left={<A.EggNest />} right={<A.EggNest />} /><div className="fx-grass" /></>,
  prvimaj: () => <><div className="fx-sun"><A.Sun /></div><div className="fx-hills"><A.Hills /></div><Corners right={<><span className="fx-smoke"><i /><i /><i /></span><A.Grill /></>} /></>,
  primirje: () => <Corners left={<A.RamondaPlant />} right={<A.RamondaPlant />} />,
  nocvestica: () => <><div className="fx-moon" /><Drift n={7} way="across" size={64} slow={15} art={() => <A.Bat />} /><Corners left={<A.PumpkinPatch />} right={<A.Graveyard />} /></>,
  valentin: () => <><Drift n={18} way="up" size={30} slow={14} art={(i) => <A.PlainHeart c={heartColor(i)} />} /><Corners left={<A.LoveTiles l="J" c="#ff5d7d" />} right={<A.LoveTiles l="A" c="#ff9db4" />} /></>,
};
const STARRY = ['ny', 'srpskanova', 'bozic', 'nocvestica'];
const SNOWY = ['ny', 'srpskanova', 'bozic'];

/** Classes for .tv-outer. The New Year styles (.ny) are also the base of the two holidays inside that season. */
export const lookClass = (look) => (!look ? '' : (SNOWY.includes(look) ? ' ny' : '') + ' fest fest-' + look);

export function Backdrop({ look, calm, n }) {
  const Scene = SCENES[look];
  return (
    <>
      {STARRY.includes(look) && <div className="ny-sky" aria-hidden="true" />}
      {Scene && !calm && <div className="fx" aria-hidden="true"><Scene /></div>}
      {n && !calm && GARLANDS[look] && <Garland look={look} n={n} />}
    </>
  );
}

export function Front({ look, n, stage }) {
  return (
    <>
      {SNOWY.includes(look) && <Snow />}
      {look !== 'primirje' && !(stage && GARLANDS[look]) && <Garland look={look} n={n} />}
    </>
  );
}

export const Greeting = ({ text, phone }) => (
  <div className={'ny-greet' + (phone ? ' ny-greet-phone' : '') + (text.length > 24 ? ' ny-greet-long' : '')}><span>{text}</span></div>
);
