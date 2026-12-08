// Text normalisation shared by Slagalica and Asocijacije answers.

/** Serbian Cyrillic, upper-case → the same diacritic-free Latin the rest of `normalize` produces. */
const CYRILLIC = {
  А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Ђ: 'DJ', Е: 'E', Ж: 'Z', З: 'Z', И: 'I', Ј: 'J', К: 'K', Л: 'L', Љ: 'LJ', М: 'M',
  Н: 'N', Њ: 'NJ', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', Ћ: 'C', У: 'U', Ф: 'F', Х: 'H', Ц: 'C', Ч: 'C', Џ: 'DZ', Ш: 'S',
};

/**
 * Upper-case, strip diacritics (Č/Ć→C, Š→S, Ž→Z, Đ→DJ), transliterate Cyrillic, drop
 * anything that is not A–Z or space, collapse whitespace. Both the player's input and the
 * accepted answers go through this, so "noć", "NOC", "ноћ" and "Noć " all match.
 * Ð and Ɖ look exactly like Đ and sit next to it on a phone's long-press menu.
 */
export function normalize(s) {
  return (s || '')
    .toUpperCase()
    .replace(/[\u0400-\u04FF]/g, (ch) => CYRILLIC[ch] ?? '')
    .replace(/[ČĆ]/g, 'C')
    .replace(/Š/g, 'S')
    .replace(/Ž/g, 'Z')
    .replace(/[ĐÐƉ]/g, 'DJ')
    .replace(/DŽ/g, 'DZ')
    .replace(/[^A-Z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A normalized answer as typed by someone who writes Đ as a plain D (VADENJE for VAĐENJE):
 * every DJ becomes D. Compare two answers in this form only after the exact forms failed.
 */
export function plainD(s) {
  return s.replace(/DJ/g, 'D');
}

const VOWEL = /[AEIOU]/;

/** Spelling-insensitive form: no spaces, FIJAT = FIAT, doubled letters collapsed. */
function canon(s) {
  return s
    .replace(/ /g, '')
    .replace(/IJ(?=[AEOU])/g, 'I')
    .replace(/(.)\1+/g, '$1');
}

/** Same stem (3+ letters), only the final vowel differs or is missing: LEP/LEPA, MACKA/MACKE. */
function sameButEnding(a, b) {
  if (a.length > b.length) [a, b] = [b, a];
  if (b.length - a.length > 1) return false;
  const stem = b.length - 1;
  if (stem < 3 || a.slice(0, stem) !== b.slice(0, stem)) return false;
  return VOWEL.test(b[stem]) && (a.length === stem || VOWEL.test(a[stem]));
}

/** Fleeting A: DOBAR/DOBRA, TUZAN/TUZNO. Stem of 2+ letters, then A+consonant vs consonant+vowel. */
function fleetingA(a, b) {
  if (a.length !== b.length || a.length < 4) return false;
  const n = a.length - 2;
  if (a.slice(0, n) !== b.slice(0, n)) return false;
  const one = (x, y) => x[n] === 'A' && !VOWEL.test(x[n + 1]) && y[n] === x[n + 1] && VOWEL.test(y[n + 1]);
  return one(a, b) || one(b, a);
}

/**
 * Forgiving comparison of two already-normalized answers. Always accepts spelling
 * variants (FIAT/FIJAT, NOVISAD/NOVI SAD). With `grammar` it also accepts a wrong
 * gender/number ending (stem of 5+ letters) and a fleeting A (DOBAR/DOBRA); use that only
 * for answers the dictionary gave no forms for, since it cannot tell TESTER from TESTERA.
 * Single-letter typos are deliberately not accepted: an audit of the 366 daily puzzles
 * found 830 other real words one letter away from a solution (BATERIJA/MATERIJA).
 */
export function looseMatch(guess, answer, { grammar = false } = {}) {
  const a = canon(guess);
  const b = canon(answer);
  if (a === b) return true;
  if (!grammar) return false;
  return (Math.min(a.length, b.length) >= 5 && sameButEnding(a, b)) || fleetingA(a, b);
}

/** Nouns an adjective is built from irregularly, by normalized adjective stem (no final vowel). */
const IRREGULAR_ROOTS = { VOJN: 'VOJSK', POSLOVN: 'POSA', DRUSTVEN: 'DRUSTV' };

/** The stem's last consonant softens before the suffix: RUKA/RUČNI, KNJIGA/KNJIŽNI, VAZDUH/VAZDUŠNI. */
const SOFTENED = { K: 'C', G: 'Z', H: 'S' };
const soften = (s) => s.slice(0, -1) + (SOFTENED[s.slice(-1)] || s.slice(-1));

/**
 * True when `guess` is the noun the adjective is derived from, in the nominative or with
 * another one-vowel ending: RAT/RATNI, MORE/MORSKI, DRŽAVA/DRŽAVNA, MUZIKA/MUZIČKI,
 * RUKA/RUČNI, KINA/KINESKI. Both arguments are normalized. The noun stem must have 3+
 * letters. The caller decides whether the answer is an adjective at all; this function
 * would also take MAČ for MAČKA.
 */
export function isRootOfAdjective(guess, adjective) {
  if (!/[AEIO]$/.test(adjective)) return false;
  const base = adjective.slice(0, -1);
  const roots = [];
  if (/[^AEIOU]N$/.test(base)) roots.push(base.slice(0, -1));   // RATN-I, RUCN-A
  if (/[OE]VN$/.test(base)) roots.push(base.slice(0, -3));       // VRH-OVNI, KNJIZ-EVNA
  // 4+ letters here: with 3 the rule takes BAKA for BAČKA and GRČ for GRČKI
  if (/.{3}CK$/.test(base)) roots.push(base.slice(0, -1));       // MUZIC-KI
  else if (/SK$/.test(base)) roots.push(base.slice(0, -2));      // GRAD-SKI, HEMIJ-SKA
  if (/ESK$/.test(base)) roots.push(base.slice(0, -3));          // KIN-ESKI, NEB-ESKA
  if (IRREGULAR_ROOTS[base]) roots.push(IRREGULAR_ROOTS[base]);
  const stems = [guess, guess.replace(/[AEIOU]$/, '')].filter((s) => s.length >= 3 && !s.includes(' ')).map(soften);
  return roots.some((r) => r.length >= 3 && stems.includes(soften(r)));
}

/** Keyboard key → letter of the Serbian Latin alphabet, as shown on tiles. */
export function keyToLetter(key) {
  if (!key || key.length !== 1) return null;
  const u = key.toUpperCase();
  return /^[A-ZČĆŠŽĐ]$/.test(u) ? u : null;
}
