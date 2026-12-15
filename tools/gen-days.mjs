// Generates (or updates) per-day puzzle files in src/puzzles/days/NNN.json.
//
//   node tools/gen-days.mjs <fromDay> [toDay] [--force] [--only=slagalica,mojBroj,...] [--rewords] [--top]
//
// Only the games that have a generator are written; other sections of an
// existing day file are preserved, and the app fills anything missing from the
// sample puzzle. Re-running is idempotent (same day → same puzzle) unless the
// generator changes; pass --force to overwrite sections that already exist, and
// --only=<game>[,<game>] to touch just those sections, and --rewords to refresh only Slagalica's
// accepted words and set word for the existing letters after a dictionary rebuild (published days
// keep their tiles). --top only (re)writes Slagalica's `top` list (the other long words shown after
// the round) and leaves everything else in the file as it is, so it is safe for published days.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSlagalica, groupByLength, acceptedWords, spellable, topWords } from './slagalica-gen.mjs';
import { generateMojBroj } from './mojbroj-gen.mjs';
import { generateSkocko } from './skocko-gen.mjs';
import { loadBank, validateBank, makeDealer, repeatHorizon, FROZEN_THROUGH } from './kozna-gen.mjs';
import { loadBank as loadAsocBank, validateBank as validateAsocBank, makeDealer as makeAsocDealer, repeatHorizon as asocHorizon } from './asocijacije-gen.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const force = process.argv.includes('--force');
const rewords = process.argv.includes('--rewords');
const topOnly = process.argv.includes('--top');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const GAMES = ['slagalica', 'mojBroj', 'skocko', 'koZnaZna', 'asocijacije'];
const only = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',').filter(Boolean)) : new Set(GAMES);
const from = parseInt(args[0], 10);
const to = args[1] != null ? parseInt(args[1], 10) : from;
if (!Number.isInteger(from) || !Number.isInteger(to) || to < from || [...only].some((g) => !GAMES.includes(g))) {
  console.error('usage: node tools/gen-days.mjs <fromDay> [toDay] [--force] [--rewords] [--top] [--only=' + GAMES.join(',') + ']');
  process.exit(1);
}
/** Should section `game` be (re)written for this day file? */
const wants = (game, existing) => only.has(game) && (force || !existing[game]);

const readList = (f) => fs.readFileSync(path.join(root, 'data', 'dict', f), 'utf8').split('\n').filter(Boolean);
const dict = readList('core.txt');
// Accepted answers that are never the spine or set word: rare head-words, every other attested form,
// and the Hunspell/CC0 words srLex lacks (extra.txt).
const extended = readList('extended.txt').concat(readList('forms.txt'), readList('extra.txt'));
const freq = JSON.parse(fs.readFileSync(path.join(root, 'data', 'dict', 'letter-freq.json'), 'utf8'));
const byLen = groupByLength(dict);
const outDir = path.join(root, 'src', 'puzzles', 'days');
fs.mkdirSync(outDir, { recursive: true });

const bank = loadBank();
const bankErrors = validateBank(bank);
if (bankErrors.length) {
  console.error('Ko zna zna bank has problems:\n  ' + bankErrors.join('\n  '));
  process.exit(1);
}
const horizon = repeatHorizon(bank);
if (to >= horizon) console.warn(`note: Ko zna zna questions start repeating around day ${horizon} (the bank is that many days deep)`);
const kozDealer = makeDealer(bank);

const asocBank = loadAsocBank();
const asocErrors = validateAsocBank(asocBank);
if (asocErrors.length) {
  console.error('Asocijacije bank has problems:\n  ' + asocErrors.join('\n  '));
  process.exit(1);
}
const asocDealer = makeAsocDealer(asocBank);
const asocDays = asocHorizon(asocBank);
if (to >= asocDays) console.warn(`note: Asocijacije puzzles start repeating after day ${asocDays - 1} (bank has ${asocDays} puzzles)`);

const pad3 = (n) => String(n).padStart(3, '0');
let bytes = 0;
for (let day = from; day <= to; day++) {
  const file = path.join(outDir, pad3(day) + '.json');
  const existing = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const out = { day, ...existing };
  if (topOnly) {
    const sl = out.slagalica;
    if (!sl) continue;
    const core = spellable(dict, sl.letters.map((ch) => ch.toLowerCase()));
    out.slagalica = { letters: sl.letters, words: sl.words, best: sl.best, top: topWords(core, sl.best, new Set(sl.words)) };
    const json = JSON.stringify(out);
    bytes += json.length;
    fs.writeFileSync(file, json + '\n', 'utf8');
    continue;
  }
  if (rewords && out.slagalica) {
    const sl = out.slagalica;
    const low = sl.letters.map((ch) => ch.toLowerCase());
    const { words, best, top } = acceptedWords(low, dict, extended, sl.best.toLowerCase());
    if (best !== sl.best) console.log(`#${pad3(day)} set word ${sl.best} -> ${best}`);
    out.slagalica = { letters: sl.letters, words, best, top };
    console.log(`#${pad3(day)} ${sl.letters.join('')}  best=${best}  words=${sl.words.length} -> ${words.length}`);
  } else if (wants('slagalica', out)) {
    const g = generateSlagalica(day, dict, freq, { byLen, extended });
    out.slagalica = { letters: g.letters, words: g.words, best: g.best, top: g.top };
    console.log(`#${pad3(day)} ${g.letters.join('')}  best=${g.best} (${g.best.length})  words=${g.words.length}`);
  }
  if (wants('mojBroj', out)) {
    const m = generateMojBroj(day);
    out.mojBroj = m;
    console.log(`#${pad3(day)} moj broj: [${m.numbers.join(' ')}] → ${m.target}  (${m.solution})`);
  }
  if (wants('skocko', out)) {
    out.skocko = generateSkocko(day);
    console.log(`#${pad3(day)} skočko: ${out.skocko.secret.join(' ')}`);
  }
  if (wants('koZnaZna', out)) {
    // days published before the bank was rebuilt come back unchanged from the dealer
    out.koZnaZna = kozDealer.deal(day);
    console.log(`#${pad3(day)} ko zna zna: ${out.koZnaZna.map((q) => 'ABC'[q.a]).join('')}  "${out.koZnaZna[0].q}"`);
  }
  if (wants('asocijacije', out)) {
    const a = asocDealer.deal(day);
    out.asocijacije = { cols: a.cols, final: a.final };
    console.log(`#${pad3(day)} asocijacije: ${a.cols.map((c) => c.s).join(' / ')} → ${a.final.s}`);
  }
  const json = JSON.stringify(out);
  bytes += json.length;
  fs.writeFileSync(file, json + '\n', 'utf8');
}
console.log(`wrote ${to - from + 1} day file(s), ${(bytes / 1024).toFixed(0)} KB total`);
