// Asocijacije: four columns of four clues, each column has a solution, and the four
// column solutions point to the final answer.
import { looseMatch, normalize } from './text.js';

// TV rule: a solved column is worth 3 + 1 per unopened field in it; the final answer is
// worth 7 + the value of every column not yet solved. Maximum 34 (final after one field).
export const COLUMN_BASE = 3;
export const FINAL_BASE = 7;
export const MAX_POINTS = 34;

/** 3 points + 1 for every clue in the column still closed. */
export function columnValue(open) {
  return COLUMN_BASE + open.filter((x) => !x).length;
}

/** Final answer is worth 7 + the value of every column not yet solved by the player. */
export function finalWorth(openRows, solved) {
  let w = FINAL_BASE;
  for (let c = 0; c < 4; c++) if (!solved[c]) w += columnValue(openRows[c]);
  return w;
}

function answers(entry) {
  return [entry.s, ...(entry.acc || [])].map(normalize);
}

function acceptsExact(entry, guess) {
  return answers(entry).includes(guess);
}

/**
 * Exact match with the solution or a listed form, or a forgiving match with the solution
 * itself: a spelling variant always, a wrong ending only when the entry lists no forms
 * (`acc` comes from the dictionary and already holds every case, number and gender).
 * A guess that is exactly another answer of the same puzzle is never absorbed.
 */
function accepts(puzzle, entry, guess) {
  if (acceptsExact(entry, guess)) return true;
  const others = [puzzle.final, ...puzzle.cols].filter((e) => e !== entry);
  if (others.some((e) => acceptsExact(e, guess))) return false;
  return looseMatch(guess, normalize(entry.s), { grammar: !(entry.acc && entry.acc.length) });
}

/** True when every field of every column is open; then attempts are no longer rationed. */
export function allOpen(open) {
  return open.every((r) => r.every(Boolean));
}

/**
 * Check a guess against one target only, the field the player typed into:
 * {kind:'final'} or {kind:'col', c}. Returns 'empty' | 'hit' | 'miss'.
 * The final answer typed into a column is a miss, and vice versa.
 */
export function matchTarget(puzzle, target, rawGuess) {
  const g = normalize(rawGuess);
  if (!g) return 'empty';
  const entry = target.kind === 'final' ? puzzle.final : puzzle.cols[target.c];
  return accepts(puzzle, entry, g) ? 'hit' : 'miss';
}

/**
 * Classify a guess against the puzzle. Returns
 *   {kind:'final'} | {kind:'column', col} | {kind:'miss'} | {kind:'empty'}
 * Already solved columns are not matched again.
 */
export function matchGuess(puzzle, rawGuess, solved) {
  const g = normalize(rawGuess);
  if (!g) return { kind: 'empty' };
  if (accepts(puzzle, puzzle.final, g)) return { kind: 'final' };
  const col = puzzle.cols.findIndex((C, i) => !solved[i] && accepts(puzzle, C, g));
  if (col >= 0) return { kind: 'column', col };
  return { kind: 'miss' };
}
