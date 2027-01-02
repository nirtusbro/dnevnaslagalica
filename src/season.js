// Seasonal looks layered over the TV theme. Dates follow the player's local calendar.
//
// seasonOf(date) → null on an ordinary day, otherwise { look, greet }:
//   look    which decorations and background to show (see components/Festive.jsx), null = none
//   greet   the line under the logo on the home screen, null = none
//
// Preview any of them with ?tema=NAME (the names are in PREVIEW), switch off with ?tema=off.

const DAY = 864e5;
const utc = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

/** Orthodox Easter Sunday: the Julian computus, shifted 13 days to our calendar (valid 1900–2099). */
export function easterOf(year) {
  const a = year % 4, b = year % 7, c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const t = d + e + 114;
  return new Date(year, Math.floor(t / 31) - 1, (t % 31) + 1 + 13);
}

// Bajrams follow the moon, so each year is entered by hand: [first day, number of days].
const BAJRAMS = [
  ['2027-03-09', 3], // Ramazanski bajram
  ['2027-05-16', 4], // Kurban-bajram
];
const isBajram = (d) => BAJRAMS.some(([iso, n]) => {
  const [y, m, day] = iso.split('-').map(Number);
  const k = (utc(d) - Date.UTC(y, m - 1, day)) / DAY;
  return k >= 0 && k < n;
});

/** The year being welcomed: next year in December, this year in January. */
export const newYearOf = (d = new Date()) => (d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());

const look = (name, greet = null) => ({ look: name, greet });

export function seasonOf(d = new Date()) {
  const day = d.getDate();
  const md = (d.getMonth() + 1) * 100 + day; // 107 = 7 January

  // Božić, inside the New Year season
  if (md === 106) return look('bozic', 'Srećno Badnje veče!');
  if (md === 107 || md === 108) return look('bozic', 'Mir Božji, Hristos se rodi!');
  // Nova godina: 15 December through 14 January, so it lasts until the Serbian (Orthodox) New Year
  if (md === 113 || md === 114) return look('srpskanova', 'Srećna Srpska nova godina!');
  if (md === 1225) return look('ny', 'Srećan Božić!');
  if (md >= 1215 || md <= 112) return look('ny', `Srećna Nova ${newYearOf(d)}!`);

  if (md === 127) return look('savindan', 'Srećan Sveti Sava!');
  if (md === 214) return look('valentin', 'Srećan Dan zaljubljenih!');
  if (md === 215 || md === 216) return look('sretenje', 'Srećan Dan državnosti!');
  if (md === 308) return look('osmimart', 'Srećan 8. mart!');

  // Uskrs: Good Friday through Easter Monday, greeted from Sunday. It can cover Prvi maj (2027, 2032).
  const fromEaster = (utc(d) - utc(easterOf(d.getFullYear()))) / DAY;
  if (fromEaster >= -2 && fromEaster <= 1) return look('uskrs', fromEaster >= 0 ? 'Hristos vaskrse!' : null);
  if (md === 501 || md === 502) return look('prvimaj', 'Srećan Prvi maj!');

  if (md === 1031) return look('nocvestica', 'Srećna Noć veštica!');
  if (md === 1111) return look('primirje', 'Dan primirja u Prvom svetskom ratu');

  // Greeting only
  if (isBajram(d)) return look(null, 'Bajram šerif mubarek olsun!');
  if (md === 509) return look(null, 'Srećan Dan pobede!');
  if (md === 628) return look(null, 'Danas je Vidovdan');
  if (md === 915) return look(null, 'Srećan Dan srpskog jedinstva!');
  return null;
}

/** ?tema=NAME → a day of that holiday in the year of `now`. */
const on = (m, day) => (now) => new Date(now.getFullYear(), m - 1, day);
export const PREVIEW = {
  novagodina: (now) => (now.getMonth() === 11 ? on(12, 31)(now) : on(1, 1)(now)),
  badnjevece: on(1, 6),
  bozic: on(1, 7),
  srpskanova: on(1, 14),
  svetisava: on(1, 27),
  danzaljubljenih: on(2, 14),
  sretenje: on(2, 15),
  osmimart: on(3, 8),
  velikipetak: (now) => { const e = easterOf(now.getFullYear()); e.setDate(e.getDate() - 2); return e; },
  uskrs: (now) => easterOf(now.getFullYear()),
  prvimaj: (now) => [on(5, 1)(now), on(5, 2)(now), new Date(now.getFullYear() + 1, 4, 1)].find((d) => seasonOf(d).look === 'prvimaj'),
  nocvestica: on(10, 31),
  danprimirja: on(11, 11),
  katolickibozic: on(12, 25),
  bajram: () => new Date(BAJRAMS[0][0] + 'T12:00'),
  danpobede: on(5, 9),
  vidovdan: on(6, 28),
  danjedinstva: on(9, 15),
};
PREVIEW.ny = PREVIEW.novagodina;

export function activeSeason(d = new Date()) {
  try {
    const t = (new URLSearchParams(location.search).get('tema') || '').toLowerCase();
    if (Object.hasOwn(PREVIEW, t)) return seasonOf(PREVIEW[t](d));
    if (t === 'off' || t === 'obicna') return null;
  } catch (e) { /* no location (tests) */ }
  return seasonOf(d);
}
