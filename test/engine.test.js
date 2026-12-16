import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as sl from '../src/engine/slagalica.js';
import * as mb from '../src/engine/mojbroj.js';
import * as sk from '../src/engine/skocko.js';
import * as kz from '../src/engine/kozna.js';
import * as as from '../src/engine/asocijacije.js';
import * as stats from '../src/engine/stats.js';
import { grade, totalOf, MAX_TOTAL, maxesOf, maxTotalOf, gameMax, percent } from '../src/engine/rules.js';
import { isRootOfAdjective, normalize } from '../src/engine/text.js';
import { makeStorage, memoryStore } from '../src/engine/storage.js';
import { dayNumber, rawDayNumber, monthGrid, LAUNCH, dateOfDay, dani } from '../src/engine/day.js';
import { SAMPLE_PUZZLE } from '../src/puzzles/sample.js';
import { validatePuzzle } from '../src/puzzles/schema.js';

const P = SAMPLE_PUZZLE;

test('sample puzzle validates', () => {
  assert.deepEqual(validatePuzzle(P), []);
  assert.ok(validatePuzzle({}).length > 0);
});

test('slagalica: spelling, dictionary and scoring', () => {
  const ok = sl.makeChecker(P.slagalica);
  assert.equal(ok('KRASTAVAC'), true);
  assert.equal(ok('KRAVA'), true);
  assert.equal(ok('AAAA'), false, 'only three A tiles');
  assert.equal(ok('XYZ'), false);
  assert.equal(ok('ZZZZ'), false);
  assert.equal(sl.scoreWord('KRASTAVAC', 'KRASTAVAC'), 14, '9 letters + 5 set-word bonus');
  assert.equal(sl.scoreWord('KRASTAVCE', 'KRASTAVAC'), 19, 'same length, different word: +10');
  assert.equal(sl.scoreWord('KRAVA', 'KRASTAVAC'), 5);
  assert.equal(sl.bonusFor('ABCDEFGHIJ', 'KRASTAVAC'), 15, 'longer than the set word');
  assert.equal(sl.bestWord(P.slagalica), 'KRASTAVAC');
  const r = sl.evaluate(P.slagalica, ['K', 'R', 'A', 'V', 'A'], ok);
  assert.deepEqual([r.ok, r.points, r.bonus, r.word], [true, 5, 0, 'KRAVA']);
  const rb = sl.evaluate(P.slagalica, 'KRASTAVAC'.split(''), ok);
  assert.deepEqual([rb.points, rb.bonus], [14, 5]);
  assert.equal(sl.evaluate(P.slagalica, [], ok).reason, 'empty');
  assert.equal(sl.evaluate(P.slagalica, ['S', 'A', 'K', 'Q'], ok).reason, 'unknown');
  // every listed word must be spellable with the tiles
  for (const w of P.slagalica.words) assert.ok(sl.canSpell(w, P.slagalica.letters), w);
  const dict = new Set(['SAKO']);
  assert.equal(sl.makeChecker({ letters: P.slagalica.letters, words: [] }, dict)('SAKO'), true);
});

test('slagalica: LJ, NJ and DŽ are single letters', () => {
  const tiles = ['K', 'O', 'NJ', 'A', 'L', 'J', 'U', 'B', 'DŽ', 'E', 'P', 'I'];
  const pz = { letters: tiles, words: ['KONJ', 'LJUBAK', 'DŽEP', 'KONJUBE', 'INJEKCIJA'], best: 'KONJ' };
  const ok = sl.makeChecker(pz);
  assert.equal(sl.canSpell('KONJ', tiles), true, 'needs the NJ tile');
  assert.equal(sl.canSpell('KONJ', ['K', 'O', 'N', 'J']), false, 'N + J is not NJ');
  assert.equal(sl.canSpell('LJUBAK', tiles), false, 'no LJ tile; L + J does not make LJ');
  assert.equal(sl.canSpell('DŽEP', tiles), true);
  assert.equal(sl.canSpell('INJEKCIJA', ['I', 'N', 'J', 'E', 'K', 'C', 'I', 'J', 'A']), true, 'in-jekcija is N + J');
  assert.equal(sl.basePoints('KONJ'), 3, 'one point per letter, NJ counts once');
  assert.equal(sl.scoreWord('KONJ', 'KONJ'), 3 + sl.BONUS_SAME_WORD);
  assert.equal(sl.bonusFor('DŽEP', 'KONJ'), sl.BONUS_SAME_LENGTH, 'both are 3 letters');
  assert.equal(sl.bonusFor('KONJUBE', 'KONJ'), sl.BONUS_LONGER);
  const r = sl.evaluate(pz, ['K', 'O', 'NJ'], ok);
  assert.deepEqual([r.ok, r.points, r.word], [true, 8, 'KONJ']);
  assert.equal(sl.evaluate(pz, ['K', 'O', 'N', 'J'], () => true).reason, 'unknown', 'picking N then J is not the word KONJ');
  assert.deepEqual(sl.splitLetters('nadživeti'), ['n', 'a', 'd', 'ž', 'i', 'v', 'e', 't', 'i']);
  assert.deepEqual(sl.splitLetters('odžak'), ['o', 'dž', 'a', 'k']);
});

test('moj broj: token grammar', () => {
  let t = [];
  const N = P.mojBroj.numbers; // [3,8,2,7,15,75]
  assert.equal(mb.push(t, { o: '+' }).ok, false, 'operator first');
  assert.equal(mb.push(t, { o: ')' }).ok, false);
  t = mb.push(t, { n: 5 }).tokens;
  assert.equal(mb.push(t, { n: 0 }).ok, false, 'number after number');
  assert.equal(mb.push(t, { o: '(' }).ok, false, 'bracket after value');
  t = mb.push(t, { o: '×' }).tokens;
  assert.equal(mb.push(t, { n: 5 }).ok, false, 'reuse number');
  t = mb.push(t, { o: '(' }).tokens;
  t = mb.push(t, { n: 1 }).tokens;
  t = mb.push(t, { o: '+' }).tokens;
  t = mb.push(t, { n: 2 }).tokens;
  assert.equal(mb.openBrackets(t), 1);
  assert.equal(mb.evaluate(t, N), 750, 'auto-closed bracket');
  t = mb.push(t, { o: ')' }).tokens;
  assert.equal(mb.push(t, { o: ')' }).ok, false, 'no open bracket');
  t = mb.push(t, { o: '−' }).tokens;
  t = mb.push(t, { n: 4 }).tokens;
  t = mb.push(t, { o: '+' }).tokens;
  t = mb.push(t, { n: 3 }).tokens;
  assert.equal(mb.evaluate(t, N), 742);
  assert.equal(mb.format(t, N), '75 × (8 + 2) − 15 + 7');
  assert.equal(mb.pointsFor(742, 742), 10);
});

test('moj broj: precedence, division, trailing operators and scoring', () => {
  const N = [3, 8, 2, 7, 15, 75];
  const tk = (...xs) => xs.map((x) => (typeof x === 'number' ? { n: x } : { o: x }));
  assert.equal(mb.evaluate(tk(0, '+', 1, '×', 2), N), 19, '3 + 8 × 2');
  assert.equal(mb.evaluate(tk(5, '÷', 4), N), 5);
  assert.equal(mb.evaluate(tk(1, '÷', 0), N), 8 / 3);
  assert.equal(mb.evaluate(tk(1, '÷', '(', 0, '−', 0), N), null, 'division by zero');
  assert.equal(mb.evaluate(tk(1, '+'), N), 8, 'trailing operator dropped');
  assert.equal(mb.evaluate(tk('(', '('), N), null, 'only brackets');
  assert.equal(mb.evaluate([], N), null);
  assert.equal(mb.pointsFor(742, 741), 8, 'off by 1');
  assert.equal(mb.pointsFor(742, 744), 8, 'off by 2');
  assert.equal(mb.pointsFor(742, 737), 6, 'off by 5');
  assert.equal(mb.pointsFor(742, 752), 4, 'off by 10');
  assert.equal(mb.pointsFor(742, 722), 2, 'off by 20');
  assert.equal(mb.pointsFor(742, 721), 0, 'off by 21');
  assert.equal(mb.pointsFor(742, 740, 2), 10, 'closest reachable when the target is unreachable');
  assert.equal(mb.pointsFor(742, 739, 2), 8, 'one beyond the closest reachable');
  assert.equal(mb.pointsFor(742, 700), 0);
  assert.equal(mb.pointsFor(742, 742.5), 0);
  assert.equal(mb.pointsFor(742, null), 0);
});

test('moj broj: solver finds an exact expression', () => {
  const r = mb.solve([3, 8, 2, 7, 15, 75], 742);
  assert.equal(r.diff, 0);
  assert.equal(r.value, 742);
  // the printed expression must evaluate back to the target
  const expr = r.text.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  assert.equal(Function('return (' + expr + ')')(), 742);
  const near = mb.solve([1, 1, 1, 1, 1, 1], 999);
  assert.ok(near.diff > 0 && near.value != null);
});

test('skocko: feedback and points', () => {
  const S = [0, 4, 1, 3];
  assert.deepEqual(sk.feedback([0, 4, 1, 3], S), { exact: 4, near: 0 });
  assert.deepEqual(sk.feedback([3, 1, 4, 0], S), { exact: 0, near: 4 });
  assert.deepEqual(sk.feedback([0, 0, 0, 0], S), { exact: 1, near: 0 }, 'duplicates count once');
  assert.deepEqual(sk.feedback([4, 4, 1, 5], S), { exact: 2, near: 0 });
  assert.deepEqual(sk.feedback([4, 0, 5, 1], S), { exact: 0, near: 3 });
  assert.deepEqual(sk.feedback([2, 2, 5, 5], S), { exact: 0, near: 0 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(sk.pointsFor), [20, 20, 15, 15, 10, 10]);
});

test('ko zna zna: results and score', () => {
  const q = P.koZnaZna[0];
  assert.equal(kz.resultFor(q, 1), 1);
  assert.equal(kz.resultFor(q, 0), -1);
  assert.equal(kz.resultFor(q, -1), 0);
  assert.equal(kz.resultFor(q, null), 0);
  assert.equal(kz.scoreOf([1, 1, -1, 0, 1]), 25);
  assert.equal(kz.scoreOf([-1, -1, -1, -1, -1]), -25);
});

test('asocijacije: matching and worth', () => {
  const A = P.asocijacije;
  const none = [0, 0, 0, 0];
  assert.deepEqual(as.matchGuess(A, 'noć', none), { kind: 'column', col: 0 });
  assert.deepEqual(as.matchGuess(A, ' NOC ', none), { kind: 'column', col: 0 });
  assert.deepEqual(as.matchGuess(A, 'filmovi', none), { kind: 'column', col: 1 });
  assert.deepEqual(as.matchGuess(A, 'sreca', none), { kind: 'column', col: 3 });
  assert.deepEqual(as.matchGuess(A, 'zvezde', none), { kind: 'final' });
  assert.deepEqual(as.matchGuess(A, 'sunce', none), { kind: 'miss' });
  assert.deepEqual(as.matchGuess(A, '', none), { kind: 'empty' });
  assert.deepEqual(as.matchGuess(A, 'noć', [1, 0, 0, 0]), { kind: 'miss' }, 'solved column is not re-matched');
  const open = [[1, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]];
  assert.equal(as.columnValue(open[0]), 6);
  assert.equal(as.columnValue(open[1]), 3);
  assert.equal(as.finalWorth(open, [0, 0, 0, 0]), 7 + 6 + 3 + 7 + 7);
  assert.equal(as.finalWorth(open, [1, 1, 0, 0]), 7 + 7 + 7);
  assert.equal(as.finalWorth(open.map((r) => r.map(() => 1)), [0, 0, 0, 0]), 7 + 4 * 3);
  assert.equal(as.finalWorth([[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], [0, 0, 0, 0]), 34, 'TV maximum: final after one field');
});

test('asocijacije: the noun behind an adjective solution is accepted', () => {
  const col = (s, acc, f = ['A1', 'A2', 'A3', 'A4']) => ({ f, s, ...(acc ? { acc } : {}) });
  const A = {
    cols: [
      col('RATNI', ['RATNA', 'RATNE', 'RATNO'], ['BUBNJEVI', 'PLEN', 'POKLIČ', 'SUKOB']),
      col('RUČNA', ['RUČNE', 'RUČNI', 'RUČNO']),
      col('MAČKA', ['MAČAKA', 'MAČCI', 'MAČKAMA', 'MAČKE', 'MAČKI', 'MAČKO', 'MAČKOM', 'MAČKU']),
      col('MUZIČKA', ['MUZIČKE', 'MUZIČKI', 'MUZIČKO'], ['B1', 'B2', 'B3', 'MUZIKA']),
    ],
    final: col('MORSKI', ['MORSKA', 'MORSKE', 'MORSKO']),
  };
  const hit = (target, g) => as.matchTarget(A, target, g);
  for (const g of ['rat', 'RATA', 'ratni', 'ratno']) assert.equal(hit({ kind: 'col', c: 0 }, g), 'hit', g);
  for (const g of ['ratnik', 'ratovi', 'ra', 'rt']) assert.equal(hit({ kind: 'col', c: 0 }, g), 'miss', g);
  assert.equal(hit({ kind: 'col', c: 1 }, 'ruka'), 'hit', 'softened consonant: RUKA / RUČNA');
  assert.equal(hit({ kind: 'col', c: 1 }, 'rat'), 'miss', 'the noun counts only in its own column');
  assert.equal(hit({ kind: 'col', c: 2 }, 'mač'), 'miss', 'a noun solution has no root rule');
  assert.equal(hit({ kind: 'col', c: 3 }, 'muzika'), 'miss', 'a clue on the board is never an answer');
  assert.equal(hit({ kind: 'col', c: 3 }, 'muzike'), 'hit');
  assert.equal(hit({ kind: 'final' }, 'more'), 'hit');
  assert.equal(hit({ kind: 'final' }, 'rat'), 'miss');
  const pairs = [['DRZAVA', 'DRZAVNI'], ['GRAD', 'GRADSKI'], ['HEMIJA', 'HEMIJSKA'], ['VAZDUH', 'VAZDUSNI'], ['KRUG', 'KRUZNA'],
    ['KINA', 'KINESKI'], ['NEBO', 'NEBESKA'], ['VRH', 'VRHOVNI'], ['VOJSKA', 'VOJNI'], ['POSAO', 'POSLOVNA'], ['DRUSTVO', 'DRUSTVENA']];
  for (const [noun, adj] of pairs) assert.ok(isRootOfAdjective(noun, adj), `${noun} / ${adj}`);
  for (const [noun, adj] of [['BAKA', 'BACKA'], ['GRC', 'GRCKI'], ['CRV', 'CRVENA'], ['ISKRE', 'ISKRENA'], ['RATN', 'RATNI'], ['GRADS', 'GRADSKI']]) {
    assert.ok(!isRootOfAdjective(noun, adj), `${noun} / ${adj}`);
  }
});

test('asocijacije: the adjective built from a noun solution is accepted', () => {
  const col = (s, acc, f = ['A1', 'A2', 'A3', 'A4']) => ({ f, s, acc });
  const A = {
    cols: [
      col('ATOM', ['ATOMA', 'ATOME', 'ATOMI', 'ATOMIMA', 'ATOMOM', 'ATOMU'], ['JEZGRO', 'REAKTOR', 'BOMBA', 'MRAV']),
      col('RUKA', ['RUKAMA', 'RUKE', 'RUKOM', 'RUKU']),
      col('VOJSKA', ['VOJSCI', 'VOJSKAMA', 'VOJSKE', 'VOJSKOM'], ['B1', 'B2', 'B3', 'VOJNA']),
      col('RAT', ['RATA', 'RATOM', 'RATOVI', 'RATU']),
    ],
    final: col('MORE', ['MORA', 'MORIMA', 'MOREM', 'MORU']),
  };
  const hit = (target, g) => as.matchTarget(A, target, g);
  for (const g of ['atom', 'atomski', 'ATOMSKA', 'atomsko', 'атомски']) assert.equal(hit({ kind: 'col', c: 0 }, g), 'hit', g);
  for (const g of ['atomistika', 'atomsk', 'anatomski', 'ratni']) assert.equal(hit({ kind: 'col', c: 0 }, g), 'miss', g);
  assert.equal(hit({ kind: 'col', c: 1 }, 'ručni'), 'hit', 'softened consonant: RUČNI / RUKA');
  assert.equal(hit({ kind: 'col', c: 2 }, 'vojna'), 'miss', 'a clue on the board is never an answer');
  assert.equal(hit({ kind: 'col', c: 2 }, 'vojni'), 'hit');
  assert.equal(hit({ kind: 'col', c: 3 }, 'ratni'), 'hit');
  assert.equal(hit({ kind: 'col', c: 3 }, 'ratnik'), 'miss', 'another noun from the same root is not');
  assert.equal(hit({ kind: 'final' }, 'morski'), 'hit');
  assert.equal(hit({ kind: 'final' }, 'atomski'), 'miss');
});

test('asocijacije: Đ typed as DJ or in Cyrillic, never as a plain D', () => {
  const col = (s, acc) => ({ f: ['A1', 'A2', 'A3', 'A4'], s, ...(acc ? { acc } : {}) });
  const A = {
    cols: [col('VAĐENJE', ['VAĐENJA', 'VAĐENJEM', 'VAĐENJIMA', 'VAĐENJU']), col('LAĐA'), col('LADA'), col('MEĐA', ['MEĐE'])],
    final: col('KROMPIR'),
  };
  const hit = (c, g) => as.matchTarget(A, { kind: 'col', c }, g);
  for (const g of ['vađenje', 'VADJENJE', 'ВАЂЕЊЕ', 'vađenju', 'VADJENJU', 'vaðenje']) assert.equal(hit(0, g), 'hit', g);
  for (const g of ['vadenje', 'VADENJU', 'vodenje', 'vajenje']) assert.equal(hit(0, g), 'miss', g);
  assert.equal(hit(1, 'lada'), 'miss');
  assert.equal(hit(1, 'ladja'), 'hit');
  assert.equal(hit(2, 'lada'), 'hit');
  assert.equal(hit(2, 'lađa'), 'miss');
  assert.equal(hit(3, 'mede'), 'miss');
  assert.equal(hit(3, 'medje'), 'hit');
});

test('normalize', () => {
  assert.equal(normalize('Đorđe Čavić-Šić ž'), 'DJORDJE CAVICSIC Z');
  assert.equal(normalize('  more   mora '), 'MORE MORA');
  assert.equal(normalize('вађење'), 'VADJENJE', 'Cyrillic input');
  assert.equal(normalize('Љубав, џеп и ћуп'), 'LJUBAV DZEP I CUP');
  assert.equal(normalize('VAÐENJE'), 'VADJENJE', 'eth looks like Đ');
});

test('grades and totals', () => {
  assert.equal(grade(0, 18, 18), 0);
  assert.equal(grade(0, 13), 1, 'fixed ceiling is 17');
  assert.equal(grade(0, 10, 18), 1);
  assert.equal(grade(0, 4, 18), 2);
  assert.equal(grade(0, 2, 18), 3);
  assert.equal(grade(3, -25), 3);
  assert.equal(grade(0, null), null);
  assert.equal(totalOf([14, 7, null, -5, 13]), 29);
  assert.equal(MAX_TOTAL, 181);
  assert.equal(maxTotalOf(P), 14 + 10 + 20 + 100 + 34);
  assert.deepEqual(maxesOf(P), [14, 10, 20, 100, 34]);
  assert.equal(gameMax(0, { slagalica: { letters: [], words: ['ABC', 'ABCDEFGHIJKL'] } }), 17);
  assert.equal(percent(19, 14), 100, 'above-max scores cap at 100%');
  assert.equal(percent(7, 14), 50);
});

test('stats: streaks, histogram, per-game averages', () => {
  const h = {
    10: { scores: [17, 10, 20, 50, 25], total: 122 },
    11: { scores: [10, 0, 0, 0, 0], total: 10 },
    13: { scores: [8, 7, 15, 35, 13], total: 78 },
    14: { scores: [8, 7, 15, 35, 13], total: 78 },
  };
  assert.equal(stats.currentStreak(h, 14), 2);
  assert.equal(stats.currentStreak(h, 15), 2, 'today not played yet keeps yesterday streak');
  assert.equal(stats.currentStreak(h, 16), 0);
  assert.equal(stats.bestStreak(h), 2);
  const s = stats.summarize(h, 14);
  assert.equal(s.played, 4);
  assert.deepEqual(s.hist, [1, 0, 2, 0, 1]);
  assert.equal(s.perGame[0], Math.round((17 + 10 + 8 + 8) / 4 / 17 * 100), 'entries without maxes use the fixed ceiling');
  const h2 = { 1: { scores: [18, 0, 0, 0, 0], total: 18, maxes: [18, 10, 20, 100, 25] } };
  assert.equal(stats.summarize(h2, 1).perGame[0], 100);
  assert.deepEqual(stats.gradesOf(h2[1])[0], 0);
  assert.equal(stats.recentDays(h, 14, 3).length, 3);
  assert.equal(stats.recentDays(h, 14, 3)[0].day, 12);
  assert.equal(stats.recentDays(h, 14, 3)[0].grades[0], null);
  const txt = stats.shareText(58, [14, 7, 15, 35, 13], 84, 7, 'https://x.y', [18, 10, 20, 100, 26]);
  assert.ok(stats.shareText(1, [20, 10, 20, 100, 25], 175, 1, 'u', [20, 10, 20, 100, 25]).includes('🟩🟩🟩🟩🟩'));
  assert.ok(txt.startsWith('Dnevna Slagalica #058'));
  assert.ok(txt.includes('🔤🔢🙂❓🧩\n🟨🟨🟨🟧🟨\n'), 'game icons sit above the squares; Ko zna zna 35/100 is the orange tier');
  assert.ok(txt.includes('7 dana'));
});

test('share code and link', () => {
  assert.equal(stats.shareCode([14, 7, 15, 35, 13], [18, 10, 20, 100, 26]), '11121');
  assert.equal(stats.shareCode([20, null, 0, 100, 5], [20, 10, 20, 100, 25]), '03302', 'an unplayed game is the lowest tier');
  assert.equal(stats.shareUrl('https://x.y', [20, 10, 20, 100, 25], [20, 10, 20, 100, 25]), 'https://x.y/r/00000/');
  const codes = stats.shareCodes();
  assert.equal(codes.length, 1024);
  assert.equal(new Set(codes).size, 1024);
  assert.ok(codes.every((c) => /^[0-3]{5}$/.test(c)));
});

test('storage round trip', () => {
  const st = makeStorage(memoryStore());
  assert.equal(st.loadProgress(5), null);
  st.saveProgress({ day: 5, scores: [1, null, null, null, null] });
  assert.equal(st.loadProgress(5).scores[0], 1);
  assert.equal(st.loadProgress(6), null, 'different day');
  st.recordDay(5, [1, 2, 3, 4, 5], 15);
  assert.equal(st.loadHistory()[5].total, 15);
  st.clearAll();
  assert.deepEqual(st.loadHistory(), {});
});

test('storage: practice results are kept apart from the history, first result wins', () => {
  const st = makeStorage(memoryStore());
  assert.deepEqual(st.loadPractice(), {});
  st.recordPractice(3, [1, 2, 3, 4, 5], 15, [14, 10, 20, 100, 34]);
  assert.equal(st.loadPractice()[3].total, 15);
  assert.deepEqual(st.loadHistory(), {}, 'practice never reaches the history (streak, stats)');
  const again = st.recordPractice(3, [9, 9, 9, 9, 9], 45, [14, 10, 20, 100, 34]);
  assert.equal(again[3].total, 15, 'a replay does not overwrite the first result');
  st.clearAll();
  assert.deepEqual(st.loadPractice(), {});
});

test('day numbering', () => {
  assert.equal(dayNumber(LAUNCH), 1, 'launch day is challenge #1');
  assert.equal(dayNumber(dateOfDay(40)), 40);
  const before = new Date(LAUNCH); before.setDate(before.getDate() - 10);
  assert.equal(dayNumber(before), 1, 'before launch the app shows challenge #1');
  assert.equal(dateOfDay(1).getTime(), LAUNCH.getTime());
  assert.equal(dani(1), 'dan');
  assert.equal(dani(11), 'dana');
  assert.equal(dani(21), 'dan');
  assert.equal(dani(5), 'dana');
});

test('month calendar: Monday first, every day carries its challenge number', () => {
  // LAUNCH is 2026-11-06, a Friday
  const nov = monthGrid(2026, 10);
  assert.ok(nov.every((w) => w.length === 7));
  assert.deepEqual(nov[0].map((c) => c && c.d), [null, null, null, null, null, null, 1], '1 November 2026 is a Sunday');
  const cells = nov.flat().filter(Boolean);
  assert.equal(cells.length, 30);
  assert.equal(cells.find((c) => c.d === 6).n, 1, 'launch day is challenge #1');
  assert.equal(cells.find((c) => c.d === 5).n, 0, 'the day before the launch is not a challenge');
  assert.equal(cells.find((c) => c.d === 30).n, 25);
  const dec = monthGrid(2026, 11).flat().filter(Boolean);
  assert.equal(dec.length, 31);
  assert.equal(dec[0].n, 26, 'numbering runs on across months');
  for (const c of dec) assert.equal(dateOfDay(c.n).getDate(), c.d);
  assert.equal(rawDayNumber(dateOfDay(-3)), -3);
  // a month that starts on a Monday has no padding in front: February 2027
  assert.equal(monthGrid(2027, 1)[0][0].d, 1);
  assert.equal(monthGrid(2027, 1).length, 4);
});
