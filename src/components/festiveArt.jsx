import React from 'react';

// Small drawings for the holiday decorations (see Festive.jsx). Flat colours with a dark outline,
// like the rest of the TV look, and no ids or gradients, so any of them can be repeated freely.

const INK = 'oklch(0.16 0.06 270)';
const Art = ({ box, children }) => (
  <svg viewBox={box} stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill="none">{children}</svg>
);

/* ---------- Božić ---------- */

const OAK = 'M20 4C24 5 26 8 24 12C29 10 33 13 31 18C36 18 38 23 34 27C38 29 37 35 32 36C33 41 28 44 24 42C23 46 21 48 20 51C19 48 17 46 16 42C12 44 7 41 8 36C3 35 2 29 6 27C2 23 4 18 9 18C7 13 11 10 16 12C14 8 16 5 20 4Z';
export const OakLeaf = ({ c = '#c98b2e' }) => (
  <Art box="0 0 40 53"><path d={OAK} fill={c} /><path d="M20 1V44M20 20L27 16M20 20L13 16M20 31L28 28M20 31L12 28" strokeWidth="1.5" opacity=".6" /></Art>
);
export const OakPair = ({ c, c2 }) => (
  <Art box="0 0 64 56">
    <g transform="rotate(28 32 4) translate(12 2)"><path d={OAK} fill={c} /><path d="M20 4V44" strokeWidth="1.5" opacity=".6" /></g>
    <g transform="rotate(-28 32 4) translate(12 2)"><path d={OAK} fill={c2} /><path d="M20 4V44" strokeWidth="1.5" opacity=".6" /></g>
    <path d="M26 17C26 25 29 30 32 33C35 30 38 25 38 17Z" fill="#d9a04a" /><path d="M24 17C24 10 28 8 32 8C36 8 40 10 40 17Z" fill="#6b4420" />
  </Art>
);
export const Star = () => (
  <svg viewBox="0 0 200 200">
    <path d="M100 0L107 88L128 72L112 93L200 100L112 107L128 128L107 112L100 200L93 112L72 128L88 107L0 100L88 93L72 72L93 88Z" fill="#fff2b8" />
    <circle cx="100" cy="100" r="13" fill="#fffdf0" />
  </svg>
);
/** The badnjak burning. */
export const Fire = () => (
  <Art box="0 0 240 200">
    <g className="fx-flame"><path d="M120 18C132 50 168 66 166 112C165 146 146 164 120 164C94 164 75 146 74 112C73 86 92 76 96 52C106 62 108 70 110 78C118 62 122 42 120 18Z" fill="#f0641e" /></g>
    <g className="fx-flame fx-flame-b"><path d="M122 66C130 88 150 96 148 124C147 146 136 160 120 160C104 160 93 146 92 126C92 110 104 102 107 90C112 96 114 102 115 107C121 96 124 82 122 66Z" fill="#fbb52c" stroke="none" /></g>
    <g className="fx-flame"><path d="M121 108C126 120 135 126 134 140C133 152 128 160 120 160C112 160 106 152 106 142C106 132 113 128 115 120C119 122 121 116 121 108Z" fill="#fff0a6" stroke="none" /></g>
    <g transform="rotate(-9 120 168)"><rect x="34" y="158" width="172" height="22" rx="11" fill="#7a4a24" /><ellipse cx="197" cy="169" rx="8" ry="10" fill="#d9a566" /><path d="M56 166H110M126 172H172" strokeWidth="1.5" opacity=".6" /></g>
    <g transform="rotate(10 120 172)"><rect x="30" y="162" width="176" height="22" rx="11" fill="#8f5a2c" /><ellipse cx="40" cy="173" rx="8" ry="10" fill="#e3b376" /><path d="M66 170H130M104 176H180" strokeWidth="1.5" opacity=".6" /></g>
  </Art>
);
/** Česnica with the Christmas candle. */
export const Bread = () => (
  <Art box="0 0 240 200">
    <rect x="109" y="52" width="22" height="76" fill="#f6e7bd" /><path d="M109 74L131 62M109 96L131 84M109 118L131 106" stroke="#c4252b" strokeWidth="4" />
    <path d="M120 52V44" /><g className="fx-flame"><path d="M120 12C128 26 130 32 128 38C126 45 114 45 112 38C110 32 114 26 120 12Z" fill="#fbb52c" /></g>
    <path d="M28 156C28 120 70 108 120 108C170 108 212 120 212 156C212 176 190 182 120 182C50 182 28 176 28 156Z" fill="#c9813a" />
    <path d="M44 146C52 126 84 118 120 118C156 118 188 126 196 146" stroke="#f0c07a" strokeWidth="5" />
    <path d="M60 158C72 148 82 168 94 158S116 148 128 158S150 168 162 158S176 148 184 158" stroke="#7d4717" strokeWidth="5" />
    <path d="M12 182H228L214 194H26Z" fill="#e9eefc" />
  </Art>
);

/* ---------- Sveti Sava ---------- */

export const LetterCard = ({ l, c }) => (
  <Art box="0 0 40 48">
    <path d="M20 1V8" /><rect x="3" y="7" width="34" height="38" rx="4" fill={c} />
    <text x="20" y="36" textAnchor="middle" fontFamily="Georgia,'Times New Roman',serif" fontWeight="700" fontSize="28" fill="#1b2470" stroke="none">{l}</text>
  </Art>
);
export const ChalkLetter = ({ l }) => (
  <svg viewBox="0 0 60 60"><text x="30" y="46" textAnchor="middle" fontFamily="Georgia,'Times New Roman',serif" fontWeight="700" fontSize="48" fill="#eef4ec">{l}</text></svg>
);
export const Books = () => (
  <Art box="0 0 240 200">
    <rect x="22" y="160" width="184" height="30" rx="4" fill="#b3282d" /><path d="M40 160V190M52 160V190" stroke="#f0c64a" strokeWidth="3" /><path d="M200 166V184" stroke="#f6ecd2" strokeWidth="8" />
    <rect x="38" y="130" width="156" height="30" rx="4" fill="#2f63c9" /><path d="M56 130V160" stroke="#f0c64a" strokeWidth="3" /><path d="M188 136V154" stroke="#f6ecd2" strokeWidth="8" />
    <rect x="28" y="104" width="150" height="26" rx="4" fill="#e0a52e" /><path d="M46 104V130" stroke="#7a3d12" strokeWidth="3" /><path d="M172 110V124" stroke="#f6ecd2" strokeWidth="8" />
    <path d="M100 62C88 54 72 62 72 80C72 96 84 105 94 104C98 103 102 103 106 104C116 105 128 96 128 80C128 62 112 54 100 62Z" fill="#d6342f" />
    <path d="M100 62C100 54 102 50 106 46" strokeWidth="3" /><path d="M104 54C110 44 120 44 126 48C120 56 112 58 104 54Z" fill="#5da53e" /><path d="M82 74C83 70 86 68 89 67" stroke="#ffb9a8" strokeWidth="3" />
  </Art>
);
/** Inkwell with a quill. */
export const Quill = () => (
  <Art box="0 0 240 200">
    <path d="M128 128C140 84 168 36 214 14C216 60 190 104 142 126Z" fill="#f4f1e4" /><path d="M122 146C138 100 170 52 212 16M150 104L166 108M164 82L184 84M180 60L200 60" strokeWidth="1.8" opacity=".7" />
    <path d="M92 138H152V150L172 166V190H72V166L92 150Z" fill="#2f3f9c" /><rect x="88" y="128" width="68" height="14" rx="4" fill="#4a5fd0" /><path d="M84 172H160" stroke="#9db0f4" strokeWidth="4" />
  </Art>
);

/* ---------- Sretenje ---------- */

const RED = '#c9282e', BLUE = '#1f3f9a', WHITE = '#f6f8ff';
export const Flag = () => (
  <Art box="0 0 44 48">
    <path d="M4 2H40V16H4Z" fill={RED} stroke="none" /><path d="M4 16H40V30H4Z" fill={BLUE} stroke="none" /><path d="M4 30H40V46L22 37L4 46Z" fill={WHITE} stroke="none" />
    <path d="M4 2H40V46L22 37L4 46Z" />
  </Art>
);
export const Pennant = ({ c }) => <Art box="0 0 44 48"><path d="M4 2H40L22 44Z" fill={c} /></Art>;
/** Three waving stripes, for the corners of the screen. */
export const Ribbon = () => (
  <svg viewBox="0 0 600 260" preserveAspectRatio="none">
    {[[RED, 0], [BLUE, 34], [WHITE, 68]].map(([c, y]) => (
      <path key={c} transform={`translate(0 ${y})`} fill={c} d="M0 40C110 -10 190 20 290 70C390 120 480 130 600 70V104C480 164 390 154 290 104C190 54 110 24 0 74Z" />
    ))}
    <path d="M0 40C110 -10 190 20 290 70C390 120 480 130 600 70M0 142C110 92 190 122 290 172C390 222 480 232 600 172" fill="none" stroke={INK} strokeWidth="3" vectorEffect="non-scaling-stroke" />
  </svg>
);

/* ---------- 8. mart ---------- */

export const Mimosa = () => (
  <Art box="0 0 48 56">
    <path d="M24 1C24 14 22 26 24 50M24 14C16 12 8 14 4 20M24 14C32 12 40 14 44 20M24 24C16 22 10 26 6 32M24 24C32 22 38 26 42 32" stroke="#4f8f3c" strokeWidth="4" />
    {[[10, 22], [20, 20], [30, 20], [39, 23], [14, 32], [25, 30], [35, 33], [20, 41], [30, 42], [25, 50]].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="5" fill="#ffd93b" strokeWidth="1.4" />)}
  </Art>
);
export const TulipHead = ({ c }) => (
  <Art box="0 0 48 56">
    <path d="M24 38V54" stroke="#4f8f3c" strokeWidth="4" /><path d="M24 52C14 52 8 46 6 38C16 38 22 44 24 52ZM24 52C34 52 40 46 42 38C32 38 26 44 24 52Z" fill="#62ab48" />
    <path d="M8 6C14 8 18 12 24 4C30 12 34 8 40 6C44 26 38 40 24 40C10 40 4 26 8 6Z" fill={c} /><path d="M17 12C15 24 18 34 24 39C30 34 33 24 31 12" strokeWidth="1.5" opacity=".55" />
  </Art>
);
export const Petal = ({ c }) => <svg viewBox="0 0 30 30"><path d="M15 2C25 6 28 16 20 27C10 26 2 18 4 9C8 9 12 7 15 2Z" fill={c} /></svg>;
const tulip = (x, y, h, c, r = 0) => (
  <g key={x} transform={`rotate(${r} ${x} 200)`}>
    <path d={`M${x} 200V${y + 30}`} stroke="#3f7f35" strokeWidth="7" />
    <path d={`M${x} 200C${x - 30} ${200 - h * 0.2} ${x - 34} ${200 - h * 0.5} ${x - 30} ${200 - h * 0.65}C${x - 12} ${200 - h * 0.45} ${x - 2} ${200 - h * 0.2} ${x} 200Z`} fill="#62ab48" />
    <path d={`M${x - 22} ${y}C${x - 12} ${y + 3} ${x - 8} ${y + 7} ${x} ${y - 6}C${x + 8} ${y + 7} ${x + 12} ${y + 3} ${x + 22} ${y}C${x + 28} ${y + 28} ${x + 18} ${y + 46} ${x} ${y + 46}C${x - 18} ${y + 46} ${x - 28} ${y + 28} ${x - 22} ${y}Z`} fill={c} />
    <path d={`M${x - 9} ${y + 8}C${x - 12} ${y + 24} ${x - 8} ${y + 38} ${x} ${y + 44}C${x + 8} ${y + 38} ${x + 12} ${y + 24} ${x + 9} ${y + 8}`} strokeWidth="1.6" opacity=".55" />
  </g>
);
export const Tulips = () => (
  <Art box="0 0 240 200">{[tulip(40, 84, 116, '#f48fb4', -10), tulip(146, 52, 148, '#ffd34a', 6), tulip(88, 34, 166, '#e2385a', -3), tulip(196, 92, 108, '#c77be0', 12)]}</Art>
);

/* ---------- Uskrs ---------- */

const EGG = 'M18 2C28 2 34 17 34 27C34 38 27 44 18 44C9 44 2 38 2 27C2 17 8 2 18 2Z';
const eggDeco = [
  <><path d="M3 24L8 19L13 24L18 19L23 24L28 19L33 24" stroke="#fff6dc" strokeWidth="2.6" /><path d="M4 33H32" stroke="#ffd34a" strokeWidth="3" /></>,
  <g stroke="none" fill="#fff6dc">{[[18, 9], [11, 17], [24, 17], [18, 25], [8, 27], [28, 27], [13, 35], [24, 35]].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="2.5" />)}</g>,
  <><path d="M6 16H30M3.5 23H32.5M3 30H33" stroke="#fff6dc" strokeWidth="2.4" /></>,
  <><path d="M18 14V34M8 24H28M11 17L25 31M25 17L11 31" stroke="#fff6dc" strokeWidth="2.4" /></>,
];
export const Egg = ({ c, k = 0 }) => <Art box="0 0 36 46"><path d={EGG} fill={c} />{eggDeco[k % 4]}<path d={EGG} /></Art>;
const egg = (x, y, s, r, c, k) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d={EGG} fill={c} />{eggDeco[k]}<path d={EGG} /></g>;
const daisy = (x, y, s = 1) => (
  <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0V60" stroke="#3f8a35" strokeWidth="4" />
    {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy="-10" rx="5.5" ry="9" transform={`rotate(${a})`} fill="#fdfdff" strokeWidth="1.4" />)}
    <circle r="5.5" fill="#ffcf33" strokeWidth="1.4" />
  </g>
);
/** Painted eggs in the grass. */
export const EggNest = () => (
  <Art box="0 0 240 200">
    {[daisy(28, 120), daisy(206, 104, 1.2), daisy(176, 136, 0.9)]}
    {egg(44, 104, 1.9, -12, '#3f7fd6', 0)}{egg(124, 96, 2, 10, '#e9a21f', 3)}{egg(84, 90, 2.3, 0, '#c9282e', 1)}
    <path d="M8 200C10 180 8 168 2 158C16 166 22 178 24 190C26 174 24 162 20 152C34 164 40 178 42 192C46 178 46 168 44 158C56 168 62 180 64 192C68 180 70 170 68 160C80 170 84 182 86 194C90 182 92 172 92 164C102 172 106 184 108 194C112 182 114 172 112 162C124 170 130 184 130 194C136 182 138 172 138 162C148 172 152 184 152 194C158 182 160 170 160 160C170 170 174 182 174 192C180 180 182 168 184 156C192 168 196 180 196 192C202 180 206 168 210 156C216 170 218 184 216 200V230H8Z" fill="#57a83f" />
  </Art>
);

/* ---------- Prvi maj ---------- */

export const Carnation = () => (
  <Art box="0 0 44 56">
    <path d="M22 38V55" stroke="#3f7f35" strokeWidth="4" /><path d="M22 54C12 52 8 46 8 40C16 42 20 46 22 54Z" fill="#62ab48" />
    <path d="M22 32L6 21L3 13L10 14L9 6L16 9L18 2L22 7L27 2L29 9L36 6L34 14L41 13L38 21Z" fill="#db2b35" />
    <path d="M22 30L12 17M22 30L18 13M22 30L26 13M22 30L32 17" strokeWidth="1.5" opacity=".55" /><path d="M15 27H29L27 40H17Z" fill="#4f9140" />
  </Art>
);
export const Sun = () => (
  <svg viewBox="0 0 400 400">
    <g className="fx-rays" fill="#ffd76a" opacity=".55">{Array.from({ length: 16 }, (_, i) => <path key={i} d="M200 200L188 4H212Z" transform={`rotate(${i * 22.5} 200 200)`} />)}</g>
    <circle cx="200" cy="200" r="104" fill="#ffb23e" /><circle cx="200" cy="200" r="86" fill="#ffd45a" />
  </svg>
);
/** A grill with ćevapi and skewers. */
export const Grill = () => (
  <Art box="0 0 240 200">
    <path d="M78 138L58 196M162 138L182 196M120 148V196" strokeWidth="6" />
    <path d="M44 100H196C196 132 166 150 120 150C74 150 44 132 44 100Z" fill="#c33028" /><path d="M58 112C66 128 88 138 116 139" stroke="#f08a78" strokeWidth="4" />
    <rect x="36" y="92" width="168" height="10" rx="5" fill="#aab4cf" />
    {[60, 84, 108].map((x) => <rect key={x} x={x} y="80" width="18" height="12" rx="6" fill="#8a4a22" />)}
    <path d="M134 84H212" strokeWidth="3" />{[['#8a4a22', 138], ['#5da53e', 152], ['#d6342f', 166], ['#8a4a22', 180]].map(([c, x]) => <rect key={x} x={x} y="76" width="13" height="16" rx="4" fill={c} />)}
  </Art>
);
export const Hills = () => (
  <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
    <path d="M0 110C140 40 280 40 430 100C580 40 760 30 1000 96V200H0Z" fill="#2f7a45" />
    <path d="M0 140C180 90 330 110 500 148C680 100 840 96 1000 134V200H0Z" fill="#459a3f" />
  </svg>
);

/* ---------- Dan primirja ---------- */

/** Natalijina ramonda. */
export const Ramonda = () => (
  <Art box="0 0 100 100">
    {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a} 50 50)`}><path d="M50 50C32 42 27 20 38 9C43 5 47 6 50 9C53 6 57 5 62 9C73 20 68 42 50 50Z" fill="#8f7fd0" /><path d="M50 46V24M46 42L40 26M54 42L60 26" stroke="#5d4ea6" strokeWidth="1.4" /></g>)}
    <circle cx="50" cy="50" r="10" fill="#f3c546" strokeWidth="1.6" />
    {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M50 50L46 38H54Z" transform={`rotate(${a + 36} 50 50)`} fill="#e58a2a" strokeWidth="1.2" />)}
  </Art>
);
const leaf = (a) => <path key={a} d="M0 0C-24 -18 -26 -52 0 -74C26 -52 24 -18 0 0Z" transform={`translate(120 186) rotate(${a})`} fill="#4b6b4a" />;
export const RamondaPlant = () => (
  <Art box="0 0 240 200">
    {[-84, 84, -54, 54].map(leaf)}
    <path d="M120 186C112 150 96 130 78 108M120 186C124 146 134 110 148 76" stroke="#6f8a5c" strokeWidth="5" />
    <svg x="34" y="56" width="84" height="84"><Ramonda /></svg><svg x="98" y="14" width="102" height="102"><Ramonda /></svg>
  </Art>
);

/* ---------- Noć veštica ---------- */

const pumpkin = (
  <>
    <path d="M24 10C24 5 26 3 30 2" stroke="#4f8f3c" strokeWidth="4" />
    <path d="M24 10C34 6 46 12 46 26C46 38 38 43 24 42C10 43 2 38 2 26C2 12 14 6 24 10Z" fill="#f08020" /><path d="M16 10C10 18 10 34 16 42M32 10C38 18 38 34 32 42" strokeWidth="1.5" opacity=".45" />
    <path className="fx-glow" d="M11 23L17 16L21 24ZM27 24L31 16L37 23ZM10 29L15 31L18 29L22 32L26 29L30 32L33 29L38 29C36 36 31 39 24 39C17 39 12 36 10 29Z" fill="#ffe36b" strokeWidth="1.2" />
  </>
);
export const Pumpkin = () => <Art box="0 0 48 46">{pumpkin}</Art>;
export const Ghost = () => (
  <Art box="0 0 40 48">
    <path d="M4 22C4 8 11 2 20 2C29 2 36 8 36 22V44L30 39L25 45L20 39L15 45L10 39L4 44Z" fill="#f2f4ff" />
    <ellipse cx="14" cy="18" rx="3" ry="4.5" fill={INK} stroke="none" /><ellipse cx="26" cy="18" rx="3" ry="4.5" fill={INK} stroke="none" /><ellipse cx="20" cy="28" rx="3.5" ry="4.5" fill={INK} stroke="none" />
  </Art>
);
export const Bat = () => (
  <svg viewBox="0 0 80 36"><path fill="#0d0718" d="M40 12L44 5L46 12C54 4 66 2 78 6C72 10 70 16 70 22C66 18 60 18 57 24C53 20 48 22 40 34C32 22 27 20 23 24C20 18 14 18 10 22C10 16 8 10 2 6C14 2 26 4 34 12L36 5Z" /></svg>
);
export const PumpkinPatch = () => (
  <Art box="0 0 240 200">
    <g transform="translate(112 92) scale(2.2)">{pumpkin}</g><g transform="translate(8 52) scale(3.1)">{pumpkin}</g>
    <path d="M0 200C30 180 60 186 90 184C130 178 190 182 240 200Z" fill="#150b26" stroke="none" />
  </Art>
);
/** Bare tree and gravestones. */
export const Graveyard = () => (
  <svg viewBox="0 0 240 200" fill="#150b26">
    <path d="M172 200C178 160 176 130 168 104C156 92 138 88 124 92C138 82 156 84 166 92C164 72 154 56 140 46C158 52 170 64 176 82C178 60 176 40 184 18C188 42 186 64 186 84C194 66 208 56 224 54C208 64 198 80 196 102C194 134 196 168 206 200Z" />
    <path d="M36 200V140C36 120 76 120 76 140V200ZM92 200V158H84V146H92V134H104V146H112V158H104V200Z" /><path d="M0 200C40 178 120 176 240 200Z" />
  </svg>
);

/* ---------- Dan zaljubljenih ---------- */

const HEART = 'M20 36C6 25 2 18 2 12C2 5 7 2 11 2C15 2 18 4 20 8C22 4 25 2 29 2C33 2 38 5 38 12C38 18 34 25 20 36Z';
export const Heart = ({ c }) => <Art box="0 0 40 38"><path d={HEART} fill={c} /><path d="M8 13C8 9 10 7 13 7" stroke="#fff" strokeWidth="2.6" opacity=".75" /></Art>;
export const PlainHeart = ({ c }) => <svg viewBox="0 0 40 38"><path d={HEART} fill={c} /></svg>;
/** Two letter tiles in love. */
export const LoveTiles = ({ l, c }) => (
  <Art box="0 0 240 200">
    <g transform="rotate(-8 120 130)">
      <rect x="62" y="74" width="100" height="116" rx="12" fill="#2d55dc" /><rect x="68" y="80" width="88" height="104" rx="8" stroke="#d0dcfa" strokeWidth="4" />
      <text x="112" y="162" textAnchor="middle" fontFamily="Archivo,Arial,sans-serif" fontStyle="italic" fontWeight="900" fontSize="82" fill="#fff" strokeWidth="6" paintOrder="stroke">{l}</text>
    </g>
    <g className="fx-beat"><path transform="translate(132 36) scale(1.9)" d={HEART} fill={c} strokeWidth="1.4" /></g>
  </Art>
);
