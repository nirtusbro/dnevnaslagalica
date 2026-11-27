// Text normalisation shared by Slagalica and Asocijacije answers.

/**
 * Upper-case, strip diacritics (Č/Ć→C, Š→S, Ž→Z, Đ→DJ), drop anything that is not
 * A–Z or space, collapse whitespace. Both the player's input and the accepted
 * answers go through this, so "noć", "NOC" and "Noć " all match.
 */
export function normalize(s) {
  return (s || '')
    .toUpperCase()
    .replace(/[ČĆ]/g, 'C')
    .replace(/Š/g, 'S')
    .replace(/Ž/g, 'Z')
    .replace(/Đ/g, 'DJ')
    .replace(/DŽ/g, 'DZ')
    .replace(/[^A-Z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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

/** Keyboard key → letter of the Serbian Latin alphabet, as shown on tiles. */
export function keyToLetter(key) {
  if (!key || key.length !== 1) return null;
  const u = key.toUpperCase();
  return /^[A-ZČĆŠŽĐ]$/.test(u) ? u : null;
}
