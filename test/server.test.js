import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import server from '../server/src/index.js';
import { database, assets } from './d1.js';
import { allParts, partOf, COLUMNS, ROWS, TOP } from '../server/src/card.js';
import { reducer, initialState } from '../src/state.js';
import { answersOf, scoreAnswers } from '../src/engine/verify.js';
import { nameOf, beatPercent } from '../src/engine/player.js';
import { shareText, poena } from '../src/engine/stats.js';
import { gameMax } from '../src/engine/rules.js';
import { splitLetters } from '../src/engine/letters.js';
import { LAUNCH_DATE } from '../src/engine/day.js';

const load = (day) => JSON.parse(readFileSync(new URL('../src/puzzles/days/' + String(day).padStart(3, '0') + '.json', import.meta.url)));
const TODAY = Math.floor((Date.now() - Date.parse(LAUNCH_DATE)) / 864e5) + 1;   // the UTC date
const key = (n) => String(n).padStart(32, '0');

/** Plays a whole day through the reducer. `skill`: how many Ko zna zna questions to get right (the rest are skipped). */
function play(puzzle, { skill = 10, perfect = true } = {}) {
  let s = reducer(initialState(), { type: 'INIT', day: 5, puzzle, progress: null, history: {} });
  const go = (type, extra) => { s = reducer(s, { type, ...extra }); };
  const commit = () => { go('COMMIT', { seq: s.pending.seq }); go('NEXT'); };
  go('PRIMARY');
  if (perfect) { for (const letter of splitLetters(puzzle.slagalica.best)) go('SL_TYPE', { letter }); go('SL_SUBMIT'); } else go('TICK', { dt: 61 });
  commit();
  go('MB_PUSH', { tok: { n: 0 } }); go('MB_PUSH', { tok: { o: '×' } }); go('MB_PUSH', { tok: { n: 5 } }); go('MB_PUSH', { tok: { o: '+' } });
  go('MB_SUBMIT'); commit();
  const { secret } = puzzle.skocko;
  for (const row of [secret.map((x) => (x + 1) % 6), secret]) { for (const i of row) go('SK_ADD', { i }); go('SK_SUBMIT'); }
  commit();
  for (let q = 0; q < 10; q++) { go('KZ_ANSWER', { i: q < skill ? puzzle.koZnaZna[q].a : -1 }); go('LATER_FIRE', { seq: s.later.seq }); }
  commit();
  const guess = (target, value) => { go('A_EDIT', target); go('A_INPUT', { value }); go('A_GUESS'); };
  go('A_OPEN', { c: 0, k: 0 }); guess({ kind: 'col', c: 0 }, 'nije to');
  go('A_OPEN', { c: 1, k: 2 }); guess({ kind: 'col', c: 1 }, puzzle.asocijacije.cols[1].s);
  guess({ kind: 'final' }, puzzle.asocijacije.final.s);
  commit();
  assert.equal(s.screen, 'results');
  return s;
}

function setup() {
  const env = { DB: database(), ASSETS: assets };
  const call = async (path, body) => {
    const r = await server.fetch(new Request('https://api' + path, body && { method: 'POST', body: JSON.stringify(body) }), env);
    return { status: r.status, body: r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text(), headers: r.headers };
  };
  return { env, call, post: (n, name, state, day = TODAY) => call('/v1/results', { day, key: key(n), name, answers: answersOf(state.reveals) }) };
}

test('answers are worth the points the game gave, on every day', () => {
  for (let day = 1; day <= 366; day += 5) {
    const puzzle = load(day);
    for (const how of [{}, { skill: 3, perfect: false }]) {
      const s = play(puzzle, how);
      assert.deepEqual(scoreAnswers(puzzle, JSON.parse(JSON.stringify(answersOf(s.reveals)))), s.scores, 'day ' + day);
    }
  }
});

test('a day given up on every game still checks out', () => {
  const puzzle = load(1);
  assert.deepEqual(scoreAnswers(puzzle, { sl: [], mb: [], sk: [], kz: Array(10).fill(-1), as: [] }), [0, 0, 0, 0, 0]);
});

test('answers the game would not allow are refused', () => {
  const puzzle = load(1), good = answersOf(play(puzzle).reveals), final = puzzle.asocijacije.final.s;
  const bad = [
    null, {}, { ...good, sl: 'x' }, { ...good, mb: [0, 1] }, { ...good, mb: [0, '×', 0] }, { ...good, mb: [9] },
    { ...good, sk: Array(7).fill([0, 0, 0, 0]) }, { ...good, sk: [puzzle.skocko.secret, puzzle.skocko.secret] }, { ...good, sk: [[0, 0, 0, 9]] },
    { ...good, kz: [0, 1] }, { ...good, kz: Array(10).fill(5) },
    { ...good, as: [[4, final]] },                                  // nothing opened yet
    { ...good, as: [[0, 0], [0, 0]] },                              // the same field twice
    { ...good, as: [[0, 0], [4, 'ne'], [4, final]] },               // two guesses without a new field
    { ...good, as: [[0, 0], [4, final], [1, 1]] },                  // a move after the end
  ];
  for (const a of bad) assert.throws(() => scoreAnswers(puzzle, a), undefined, JSON.stringify(a));
  // a word that is not in the dictionary is only worth nothing
  assert.equal(scoreAnswers(puzzle, { ...good, sl: ['X', 'X'] })[0], 0);
});

test('a day finished before moves were kept has no answers to post', () => {
  const s = play(load(1));
  const old = s.reveals.map((r) => { const { moves, tok, ...rest } = r; return rest; });
  assert.equal(answersOf(old), null);
  assert.equal(answersOf(Array(5).fill(null)), null);
});

test('list: places are shared, only the first result counts', async () => {
  const { call, post, env } = setup(), puzzle = load(TODAY);
  const best = play(puzzle), mid = play(puzzle, { skill: 4 }), low = play(puzzle, { skill: 0, perfect: false });
  const total = (s) => s.scores.reduce((a, b) => a + b, 0);
  await post(1, 'Ana', mid); await post(2, 'Voja', best); await post(3, 'Đorđe', mid);
  const r = await post(4, '  Mika   M ', low);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.top.map((x) => [x.rank, x.name, x.points, x.you]), [
    [1, 'Voja', total(best), false], [2, 'Ana', total(mid), false], [2, 'Đorđe', total(mid), false], [4, 'Mika M', total(low), true]]);
  assert.equal(r.body.total, 4);
  assert.equal(r.body.me.rank, 4); assert.equal(r.body.me.below, 0); assert.equal(beatPercent(r.body), 0);

  // a second try with better answers changes nothing but the nickname
  const again = await post(4, 'Mikica', best);
  assert.equal(again.body.me.points, total(low)); assert.equal(again.body.total, 4); assert.equal(again.body.me.name, 'Mikica');
  assert.equal(again.body.me.share, r.body.me.share);
  assert.equal(env.DB.raw.prepare('SELECT SUM(n) AS n FROM tallies').get().n, 4);

  // anybody can look; the ids of others are not given away
  const seen = await call('/v1/days/' + TODAY);
  assert.equal(seen.body.me, null); assert.equal(seen.body.top.length, 4);
  assert.deepEqual(Object.keys(seen.body.top[0]), ['rank', 'name', 'points', 'you']);
  const voja = await post(2, 'Voja', best);
  assert.equal(beatPercent(voja.body), 100);
  assert.deepEqual((await call('/v1/days/' + (TODAY + 100))).body, { day: TODAY + 100, total: 0, top: [], me: null });
});

test('without a nickname the result counts as anonymous, and a nickname given later goes on it', async () => {
  const { call, post, env } = setup(), puzzle = load(TODAY), best = play(puzzle), low = play(puzzle, { skill: 0, perfect: false });
  await post(1, 'Ana', best);
  const anonymous = await post(2, '', low);
  assert.equal(anonymous.body.total, 2); assert.equal(anonymous.body.me.rank, 2); assert.equal(anonymous.body.me.name, '');
  assert.deepEqual(anonymous.body.top.map((r) => r.name), ['Ana', '']);
  assert.equal((await call('/v1/shared/' + anonymous.body.me.share)).body.name, '');

  assert.equal((await call('/v1/players', { key: key(2), name: 'Mika' })).body.id, anonymous.body.id);
  const named = await call('/v1/days/' + TODAY + '?me=' + anonymous.body.id);
  assert.deepEqual(named.body.top.map((r) => r.name), ['Ana', 'Mika']);
  assert.equal(named.body.total, 2); assert.equal(named.body.me.share, anonymous.body.me.share);

  // an anonymous post that arrives late does not take the nickname away
  assert.equal((await post(2, '', low)).body.me.name, 'Mika');
  assert.equal((await call('/v1/players', { key: key(2), name: '' })).status, 400);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM results').get().n, 2);
});

test('posts that do not hold up are refused', async () => {
  const { call, post } = setup(), s = play(load(TODAY)), answers = answersOf(s.reveals);
  assert.equal((await post(1, 'Ana', s, TODAY - 3)).status, 410);
  assert.equal((await post(1, 'Ana', s, TODAY + 3)).status, 410);
  assert.equal((await post(1, '<b>', s)).status, 400);
  assert.equal((await call('/v1/results', { day: TODAY, key: 'x', name: 'Ana', answers })).status, 400);
  assert.equal((await call('/v1/results', { day: TODAY, key: key(1), name: 'Ana', answers: { ...answers, kz: [1] } })).status, 422);
  assert.equal((await call('/v1/results', { day: TODAY, key: key(1), name: 'Ana', answers, pad: 'x'.repeat(30000) })).status, 413);
  assert.equal((await call('/v1/nothing')).status, 404);
  for (const path of ['/054.json', '/days/054.json', '/cards/header.bin']) assert.equal((await call(path)).status, 302, path);
  assert.equal((await call('/v1/days/' + TODAY)).body.total, 0);
});

test('shared result', async () => {
  const { call, post } = setup(), s = play(load(TODAY)), { body } = await post(1, 'Ana', s), code = body.me.share;
  assert.match(code, /^[a-z0-9]{10}$/);
  const r = await call('/v1/shared/' + code);
  assert.deepEqual(r.body, { code, day: TODAY, name: 'Ana', points: body.me.points, scores: s.scores, you: false });
  assert.equal((await call('/v1/shared/' + code + '?me=' + body.id)).body.you, true);
  assert.equal((await call('/v1/shared/aaaaaaaaaa')).status, 404);
});

test('link to a result: the points of each game in the preview', async () => {
  const { env, call } = setup(), link = '/54/15-10-20--5-18';
  const { body } = await call(link + '?i=abcdefghij');
  assert.ok(body.includes('<meta property="og:title" content="58 poena · Dnevna Slagalica #054">'));
  assert.ok(body.includes('<meta property="og:description" content="Slagalica 15 · Moj broj 10 · Skočko 20 · Ko zna zna −5 · Asocijacije 18">'));
  assert.ok(body.includes(`<meta property="og:image" content="https://api${link}.jpg">`));
  assert.ok(body.includes("location.replace('https://dnevnaslagalica.rs/?izazov=abcdefghij')"));
  assert.ok((await call(link + '?i="><script>')).body.includes("location.replace('https://dnevnaslagalica.rs/')"));
  for (const bad of ['/54/99-10-20-30-18', '/54/15-10-20-31-18', '/54/1-2-3', '/']) assert.equal((await call(bad)).status, 302, bad);
  assert.equal((await call('/999/15-10-20-30-18.jpg')).status, 404);

  // the picture: each game's part in its own column, the total under them, restart markers between the pieces
  const jpg = await server.fetch(new Request('https://api' + link + '.jpg'), env), bytes = [...new Uint8Array(await jpg.arrayBuffer())];
  assert.equal(jpg.headers.get('content-type'), 'image/jpeg');
  const pieces = Array.from({ length: ROWS * COLUMNS }, (_, i) => bytes.slice(2 + i * 3, 5 + i * 3));
  assert.equal(pieces.map(([letter]) => String.fromCharCode(letter)).join(''), '01234'.repeat(TOP) + 't'.repeat((ROWS - TOP) * COLUMNS));
  assert.ok(pieces.every(([, a, b], i) => a === 0xff && b === (i === pieces.length - 1 ? 0xd9 : 0xd0 + i % 8)));
});

test('there is a picture part for every result of every day', () => {
  const maxes = new Set(Array.from({ length: 366 }, (_, i) => gameMax(0, load(i + 1))));
  const parts = new Set(allParts([...maxes]).games.map((g) => partOf(...g)));
  for (const day of [1, 54, 200]) {
    const puzzle = load(day);
    for (const how of [{}, { skill: 3, perfect: false }]) play(puzzle, how).scores.forEach((x, gi) => assert.ok(parts.has(partOf(gi, x, gameMax(gi, puzzle)))));
  }
  const { totals } = allParts([17]);
  assert.equal(totals[0], -50); assert.equal(totals.at(-1), 27 + 10 + 20 + 100 + 34);
});

test('nicknames and share text', () => {
  assert.equal(nameOf('  Žika   Đ. '), 'Žika Đ.'); assert.equal(nameOf('Жика'), 'Жика');
  for (const x of ['a', 'x'.repeat(17), '<i>x', '...', null]) assert.equal(nameOf(x), null);
  const text = (beat) => shareText(5, [1, 1, 1, 1, 1], 93, 2, 'u', undefined, beat);
  assert.ok(text(78).includes('\n93 poena · bolje od 78% igrača\n'));
  assert.deepEqual([1, 2, 11, 21, 93, 111, 121, -1].map(poena), ['poen', 'poena', 'poena', 'poen', 'poena', 'poena', 'poen', 'poen']);
  assert.ok(text(30).includes('\n93 poena\n')); assert.ok(text(null).includes('\n93 poena\n'));
});
