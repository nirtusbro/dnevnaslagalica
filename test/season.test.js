import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonOf, easterOf, PREVIEW } from '../src/season.js';

const at = (iso, h = 12) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, h); };
const lookAt = (iso) => seasonOf(at(iso))?.look ?? null;
const greetAt = (iso) => seasonOf(at(iso))?.greet ?? null;

test('Orthodox Easter', () => {
  const days = { 2024: '5-5', 2025: '4-20', 2026: '4-12', 2027: '5-2', 2028: '4-16', 2029: '4-8', 2030: '4-28' };
  for (const [y, md] of Object.entries(days)) {
    const e = easterOf(+y);
    assert.equal(`${e.getMonth() + 1}-${e.getDate()}`, md, y);
    assert.equal(e.getDay(), 0);
  }
});

test('New Year season with Božić and Srpska Nova godina inside it', () => {
  assert.equal(seasonOf(at('2026-12-14')), null);
  assert.deepEqual(seasonOf(at('2026-12-15')), { look: 'ny', greet: 'Srećna Nova 2027!' });
  assert.deepEqual(seasonOf(at('2026-12-25')), { look: 'ny', greet: 'Srećan Božić!' });
  assert.equal(greetAt('2027-01-05'), 'Srećna Nova 2027!');
  assert.equal(greetAt('2027-01-06'), 'Srećno Badnje veče!');
  assert.deepEqual(['2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09'].map(lookAt), ['bozic', 'bozic', 'bozic', 'ny']);
  assert.deepEqual(['2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'].map(lookAt), ['ny', 'srpskanova', 'srpskanova', null]);
});

test('fixed holidays last exactly their days', () => {
  const runs = [['savindan', '2027-01-27', 1], ['valentin', '2027-02-14', 1], ['sretenje', '2027-02-15', 2],
    ['osmimart', '2027-03-08', 1], ['prvimaj', '2028-05-01', 2], ['nocvestica', '2027-10-31', 1], ['primirje', '2027-11-11', 1]];
  for (const [name, iso, n] of runs) {
    const d = at(iso);
    for (let k = -1; k <= n; k++) {
      const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 23, 59);
      assert.equal(seasonOf(x)?.look === name, k >= 0 && k < n, `${name} ${k}`);
    }
  }
});

test('Uskrs runs Friday to Monday, is greeted from Sunday and wins over Prvi maj', () => {
  assert.equal(seasonOf(at('2028-04-13')), null);
  assert.deepEqual(seasonOf(at('2028-04-14')), { look: 'uskrs', greet: null });
  assert.equal(greetAt('2028-04-15'), null);
  assert.equal(greetAt('2028-04-16'), 'Hristos vaskrse!');
  assert.equal(lookAt('2028-04-17'), 'uskrs');
  assert.equal(seasonOf(at('2028-04-18')), null);
  assert.equal(lookAt('2027-05-01'), 'uskrs');
});

test('greeting-only days', () => {
  for (const iso of ['2027-03-09', '2027-03-11', '2027-05-16', '2027-05-19', '2027-05-09', '2027-06-28', '2027-09-15']) {
    assert.equal(lookAt(iso), null, iso);
    assert.ok(greetAt(iso), iso);
  }
  assert.equal(seasonOf(at('2027-03-12')), null);
  assert.equal(seasonOf(at('2027-05-20')), null);
});

test('every preview name opens a holiday, whatever today is', () => {
  for (const now of ['2026-12-20', '2027-01-02', '2027-07-15', '2028-02-29', '2032-06-01'].map((x) => at(x))) {
    for (const [name, f] of Object.entries(PREVIEW)) assert.ok(seasonOf(f(now)), `${name} ${now}`);
    assert.equal(seasonOf(PREVIEW.prvimaj(now)).look, 'prvimaj');
  }
});
