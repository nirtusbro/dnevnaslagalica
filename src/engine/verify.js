// What the player answered in the five games, and the points those answers are worth. The game sends
// the answers with a result and the server (server/src/index.js) works the points out again, so a
// score cannot simply be made up. The solutions do ship with the game: this checks that the points
// follow from the answers, not that the player found them alone.
import * as sl from './slagalica.js';
import * as mb from './mojbroj.js';
import * as sk from './skocko.js';
import * as kz from './kozna.js';
import * as as from './asocijacije.js';

export const MAX_GUESS = 40;      // characters kept of a guess in Asocijacije
const MAX_MOVES = 300;
const FINAL = 4;                  // target number of the final answer in a move; 0-3 are the columns

/**
 * Compact answers from the reveals of a finished day, or null when a reveal does not carry them
 * (a day played before the leaderboard existed):
 *   sl: tile letters · mb: tokens (number = index, string = operator) · sk: guessed rows
 *   kz: picked options, -1 for none · as: moves, [column, field] opened or [target, 'text'] guessed
 */
export function answersOf(reveals) {
  const [a, b, c, d, e] = reveals || [];
  if (!a || !b?.tok || !c?.rows || !d?.picks || !e?.moves) return null;
  if (a.word && !a.tiles) return null;
  return {
    sl: a.tiles || [],
    mb: b.tok.map((t) => (t.n != null ? t.n : t.o)),
    sk: c.rows.map((r) => r.g),
    kz: d.picks,
    as: e.moves,
  };
}

const must = (ok) => { if (!ok) throw new Error('These are not answers'); };
const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;

function slagalica(P, tiles) {
  must(Array.isArray(tiles) && tiles.length <= P.letters.length && tiles.every((t) => typeof t === 'string'));
  return sl.evaluate(P, tiles, sl.makeChecker(P)).points;
}

function mojBroj(P, list) {
  must(Array.isArray(list) && list.length <= 60);
  let tokens = [];
  for (const x of list) {
    must(int(x, 0, P.numbers.length - 1) || mb.OPS.includes(x));
    const r = mb.push(tokens, typeof x === 'number' ? { n: x } : { o: x });
    must(r.ok);
    tokens = r.tokens;
  }
  return mb.pointsFor(P.target, mb.evaluate(tokens, P.numbers), mb.bestDiff(P));
}

function skocko(P, rows) {
  must(Array.isArray(rows) && rows.length <= sk.MAX_ATTEMPTS);
  must(rows.every((r) => Array.isArray(r) && r.length === sk.CODE_LENGTH && r.every((x) => int(x, 0, sk.SYMBOLS.length - 1))));
  const hit = rows.findIndex((r) => sk.feedback(r, P.secret).exact === sk.CODE_LENGTH);
  must(hit < 0 || hit === rows.length - 1);
  return hit < 0 ? 0 : sk.pointsFor(hit + 1);
}

function koZnaZna(Q, picks) {
  must(Array.isArray(picks) && picks.length === kz.QUESTIONS && picks.every((x) => int(x, -1, 2)));
  return kz.scoreOf(picks.map((x, i) => kz.resultFor(Q[i], x)));
}

/** Plays the moves again under the same rules as the reducer in state.js. */
function asocijacije(P, moves) {
  must(Array.isArray(moves) && moves.length <= MAX_MOVES);
  const open = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
  const sol = [0, 0, 0, 0];
  let earn = 0, tried = false, done = false;
  for (const m of moves) {
    must(!done && Array.isArray(m) && m.length === 2 && int(m[0], 0, FINAL));
    const [t, x] = m;
    if (typeof x === 'number') {
      must(t !== FINAL && int(x, 0, 3) && !open[t][x]);
      open[t][x] = 1; tried = false;
      continue;
    }
    must(typeof x === 'string' && x.length <= MAX_GUESS);
    must(open.some((r) => r.some(Boolean)) && !(tried && !as.allOpen(open)) && !sol[t]);
    const r = as.matchTarget(P, t === FINAL ? { kind: 'final' } : { kind: 'col', c: t }, x);
    must(r !== 'empty');
    if (r === 'miss') tried = true;
    else if (t === FINAL) { earn += as.finalWorth(open, sol); done = true; }
    else { earn += as.columnValue(open[t]); sol[t] = 1; open[t] = [1, 1, 1, 1]; tried = false; }
  }
  return earn;
}

/** Points per game for `answers` on `puzzle`. Throws when they could not have come from the game. */
export function scoreAnswers(puzzle, answers) {
  must(answers && typeof answers === 'object');
  return [
    slagalica(puzzle.slagalica, answers.sl),
    mojBroj(puzzle.mojBroj, answers.mb),
    skocko(puzzle.skocko, answers.sk),
    koZnaZna(puzzle.koZnaZna, answers.kz),
    asocijacije(puzzle.asocijacije, answers.as),
  ];
}
