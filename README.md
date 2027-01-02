# Dnevna Slagalica

Daily puzzle web game with five rounds: Slagalica, Moj broj, Skočko, Ko zna zna, Asocijacije.
Implemented from the Claude Design prototype "Dnevna Slagalica TV" (`design_ref/` holds the source files, not shipped).

## Run

```
npm install
npm run dev       # http://localhost:5173
npm test          # engine + reducer tests (node --test)
npm run build     # static site in dist/
```

Dev shortcuts (query string): `?game=3` opens game 3 in practice mode (does not touch the real day), `?relaxed` disables timers.

## Holiday looks

`src/season.js` decides which look and greeting a date gets (Božić, Srpska Nova godina, Sveti Sava, Dan zaljubljenih,
Sretenje, 8. mart, Uskrs, Prvi maj, Noć veštica, Dan primirja, Nova godina; some days get a greeting only).
Orthodox Easter is computed; **Bajram dates are entered by hand for each year** (`BAJRAMS`, 2027 only so far).
Drawings are in `src/components/festiveArt.jsx`, layers in `Festive.jsx`, styles in `src/festive.css`.
Preview with `?tema=bozic` (all names: `PREVIEW` in `season.js`), switch off with `?tema=off`.

## Search pages

`npm run build` runs `tools/seo-pages.mjs` after Vite. It writes plain HTML pages into `dist/`
(styled by `public/pages.css`, no React): one guide per game (`/slagalica/`, `/moj-broj/`, `/skocko/`,
`/ko-zna-zna/`, `/asocijacije/`), `/pravila/`, the archive `/arhiva/` with one solutions page per
finished challenge (`/arhiva/NNN/`), and `sitemap.xml`. Only challenges before today (Belgrade time)
are published; the deploy workflow rebuilds every night so the day that just ended gets its page.
These pages do not exist under `npm run dev`; use `npm run build && npm run preview`.
The home page is the game only, with no static text under it; search engines reach the static
pages through `sitemap.xml`. The pages link into the game with `/?igra=skocko` (one game, practice on a random
past day) and `/?dan=7` (replay challenge #7 as practice). `SEO_TODAY=40` overrides today's number.

## Layout

```
src/
  engine/        pure game logic, no React — unit-tested in test/
    rules.js       game catalogue, max points, grade tiers
    slagalica.js   word validity + scoring (2 p per letter)
    mojbroj.js     expression grammar, evaluator with precedence, scoring, exact-solution solver
    skocko.js      mastermind feedback, scoring by attempt
    kozna.js       quiz scoring (+10 / −5 / 0)
    asocijacije.js column/final matching, worth calculation
    day.js         challenge numbering (LAUNCH_DATE → #1), date formatting, midnight countdown
    stats.js       streaks, histogram, per-game averages, share text
    storage.js     localStorage progress + history (guarded)
  puzzles/
    schema.js      puzzle shape + validatePuzzle()
    sample.js      the hand-made puzzle used every day for now
    index.js       loadPuzzle(day) — replace fetchPuzzle() with the real daily feed
  state.js       the entire game flow as a pure reducer (tested in test/state.test.js)
  online.js, useBoard.js   leaderboard client
  App.jsx        side effects: timer, delayed commits, persistence, keyboard, TV stage fit
  screens/       Home, Game (+ games/*), Between (reveal), Results, Stats, Archive, How
  components/    Header, shared UI bits (buttons, panel, symbols, game art, count-up)
  theme.js       colour tokens and dynamic tile looks; styles.css holds the static chrome
```

## Daily puzzles

Puzzles are static: only results go to the server (see "Leaderboard"). Each day is a file `src/puzzles/days/NNN.json` (NNN = challenge
number; #1 is `LAUNCH_DATE` in `src/engine/day.js`, set it to the release day before shipping). Vite code-splits the folder, so the browser only
downloads the file for the day being played. A day file may define only some games; the rest is
filled from `src/puzzles/sample.js` until that game's generator exists.

```
npm run dict              # build data/dict from data/raw (see data/README.md for the sources)
npm run gen -- 1 366      # generate/update days 1..366 (deterministic per day; --force to regenerate)
```

### Slagalica (done)

`tools/slagalica-gen.mjs` builds each day from a "spine" word of 9–11 letters from the core
dictionary, tops up to 12 tiles with frequency-weighted letters (no letter more than twice, rare
letters once, 4–6 vowels). Tiles are letters of the 30-letter alphabet: LJ, NJ and DŽ are one tile
and one point each, and L + J tiles never count as LJ (`src/engine/letters.js` splits words; a few
prefixes such as nad-živeti and in-jekcija are listed there as real two-letter sequences). It then
lists every dictionary word spellable from the tiles (`words`), the
longest core word (`best`) and the other long core words (`top`, longest first: whole lengths, about 24 words at most), which the game
shows after the round as "Još dugih reči" (core words only: inflected forms and the Hunspell extras
are accepted but not fit to display). The day's maximum is `best.length × 2`, so finding the best word is always
100%. The dictionary follows the TV rules: only head-words (nominative singular and plural of nouns,
infinitive, masculine singular positive adjective, invariable words), built from srLex with a Croatian filter, in two tiers
(core + rare extended, see `data/README.md`). A day file is ~3–10 KB. After rebuilding the dictionary
run `npm run gen -- 1 366 --force --only=slagalica` (every day's puzzle changes).
`npm run gen -- 1 366 --top` rewrites only the `top` lists and leaves the rest of every file alone.

### Moj broj (done)

`tools/mojbroj-gen.mjs` draws numbers the TV way (four digits, one of 10/15/20, one of 25/50/75/100)
and a 100–999 target, keeps a day only when the solver reaches the target exactly with at least three
numbers, and stores the solution expression.

### Skočko (done)

`tools/skocko-gen.mjs`: a seeded four-symbol code, repeats allowed.

### Ko zna zna (done, bank grows over time)

Four sources feed ten categories in TV order (jezik, književnost, istorija, geografija, nauka,
umetnost, muzika i film, priroda, opšta kultura, sport):

- **Open Trivia DB**: `data/kozna/opentdb/<category>.json`, about 1,400 questions from opentdb.com
  (CC BY-SA 4.0) translated into Serbian; questions too local to the US/UK, dependent on English,
  time-sensitive or wrongly keyed were dropped (about half). `node tools/kozna-import-opentdb.mjs
  --write` rebuilds them from `data/raw/kozna-src/opentdb/`. The translated questions remain CC BY-SA.

- **Entrance-exam questions**: `data/kozna/oz/<category>.json`, 600 questions from the OZ Eval dataset
  (DjMel/oz-eval on Hugging Face, Apache-2.0; University of Belgrade entrance exams 2003–2024).
  `node tools/kozna-import-oz.mjs --write` rebuilds them from the raw rows and the per-question review
  in `data/raw/kozna-src/oz-eval/` (category, difficulty, the two distractors kept out of four, and
  the questions dropped as time-sensitive, wrongly keyed, jargon or too slow for 10 seconds).

- **Hand-written**: `data/kozna/NN-<category>.json`, entries `{q, o:[3], a?, d?}`. `a` is the index of
  the correct option (default 0, so author with the answer first); `d` is difficulty 1–3 (default 1).
- **Wikidata-derived**: `node tools/wikidata-fetch.mjs` pulls structured facts (capitals, authors, painters,
  directors, dynasties, element symbols, currencies, Nobel fields, athletes, Olympic hosts…) into
  `data/kozna/wikidata/`, keeping only rows with Serbian labels. `node tools/wikidata-questions.mjs`
  turns them into `data/kozna/generated/<category>.json` with a `src` Wikidata id. The templates are
  mechanical and about nine in ten raw questions need a correction (random wrong options, obscure
  subjects, untranscribed names), so **only proofread questions are written**:
  `data/kozna/wikidata-review.json` maps each generated question text to `true` (fine), `false` (left
  out) or `{q?, o?, d?}` (replacement). `--all` also writes the unread ones, only to pick the next
  batch to proofread.

Proofreading of the exam and trivia questions is kept in `data/kozna/fixes.json` (`src` → `false` or
`{q?, o?, d?, cat?}`), applied by the two import scripts; hand-written files are edited directly.

Year questions (all three options are years) are rationed by `tools/kozna-gen.mjs`: at most one a
day, only on every third day (`YEAR_EVERY`). Hand-written and exam questions are preferred and paced
to last the year; a category short of non-year questions lends some of its slots to a well-stocked
one, so a day can have two questions from one category. Days up to `FROZEN_THROUGH` were published
before the current bank and are never regenerated; after a bank change run
`node tools/gen-days.mjs <tomorrow> 366 --force --only=koZnaZna` and raise `FROZEN_THROUGH` to today.

`tools/kozna-gen.mjs` merges all three per category (hand questions win on duplicate text), keeps a seeded
deal order per (category, difficulty) pool, follows a daily difficulty pattern (2 easy, 4 medium,
4 hard, rotated so every category sees every level), spills into neighbouring pools when one is used
up, and shuffles option order per day. `gen-days` validates everything and prints the repeat horizon
(the smallest category). To extend: add hand questions to any file, or new SPARQL templates to the
fetcher/builder, then `npm run gen -- 1 366 --force`.

### Asocijacije (done)

The bank in `data/asocijacije/tv-NN.json` holds 366 associations that were played on TV Slagalica
(episodes 5611–7402), taken from the fan transcription
[djordje34/PY-Asocijacije](https://github.com/djordje34/PY-Asocijacije). `tools/asocijacije-import.mjs`
builds it (`--write`): it reads the clone in `data/raw/py-asocijacije/`, turns Cyrillic into Latin,
keeps only puzzles that fit the fields (clue ≤ 14, solution ≤ 12 characters, letters only), fills
`acc` from srLex (cases and plural of a noun, genders of an adjective, a surname alone) and picks
the puzzles with no rare word (srWaC count under 100, unless listed in
`data/asocijacije/familiar.txt`), with unique finals and a column solution at most three times.
`src` is the episode and which of its two games. All usable candidates (about 2,500) go to
`data/raw/asoc-candidates.json`. Every file is an array, files are read in name order. One puzzle:

```
{ "cols": [ { "f": ["MESEC", "TAMA", "PONOĆ", "SAN"], "s": "NOĆ", "acc": ["NOĆI"] }, ...x4 ],
  "final": { "s": "ZVEZDA", "acc": ["ZVEZDE"] }, "src": "6885/1" }
```

Columns are written in the order they appear (A–D), four clues each from the most oblique to the
most direct; `s` is the solution (a noun in nominative where possible), `acc` lists other forms the
player might type (plural, another case, a synonym that is clearly the same answer) — diacritics
are irrelevant because every guess and answer goes through `normalize()`. `d` (1–3) and `tags`
are optional notes for the author. Everything is upper-case Serbian Latin with diacritics.

`tools/asocijacije-gen.mjs` exports `loadBank`, `validateBank`, `makeDealer`/`generateAsocijacije`
and `repeatHorizon`. The validator (run by `gen-days`, which exits on the first problem) enforces:
4 columns × 4 clues, clues ≤ 14 and solutions ≤ 12 characters, upper-case letters/space/hyphen
only, no duplicate clue in a puzzle, no clue equal to any column solution, a column solution never
appearing inside its own clues, the final never appearing inside any clue or column solution,
unique finals and unique puzzles across the bank, a column solution reused at most three times across
the bank, and `acc` entries distinct from the solution (and each other) after normalisation.
Errors name the file, index and final (`03.json[7] "TARA": clue B2 …`).

The dealer shuffles the bank once with a fixed seed and deals it in that order from day 0, so no
puzzle repeats before the whole bank is used (the repeat horizon printed by `gen-days` is the bank
size); after that the same order cycles. To add puzzles: append to any file (or add a new one;
note that `asocijacije-import.mjs --write` rewrites every `*.json` in the folder), run `node tools/gen-days.mjs 1 366 --force` (the shuffle changes with the bank size, so regenerate
all days) and `npm test`.

## Bodovanje (TV Slagalica rules)

Scoring follows the RTS rules as currently published (official rules page + the detailed
breakdown on Serbian Wikipedia), adapted for a single player:

| Game | Rule | Max |
|---|---|---|
| Slagalica | 1 point per letter; +5 if the word is the day's set (longest) word, +10 for a different word of the same length, +15 for a longer one | set word + 5 (day-specific; longer answers can exceed it, shown as 100%) |
| Moj broj | 10 points for the exact number; if the target is unreachable, 10 for the closest reachable number. Near misses (distance beyond the best reachable): 1–2 → 8, 3–5 → 6, 6–10 → 4, 11–20 → 2 | 10 |
| Skočko | by attempt: 1st–2nd 20, 3rd–4th 15, 5th–6th 10 | 20 |
| Ko zna zna | 10 questions, +10 correct, −5 wrong, 0 skipped | 100 |
| Asocijacije | column = 3 + 1 per unopened field; final = 7 + every unsolved column's value | 34 (final right after the first field) |

Solo adaptations: Moj broj has no opponent to be "closer" than, so the exact (or best
reachable) number is the bar; Ko zna zna uses 10 s per question instead of a buzzer.

## Leaderboard

The results screen has a list of the day: the best 20 players, your place and the share of players you
beat. On phones, where the list is under the result, the place also stands right below the points. Players with the same points share a place. It needs the server in `server/`,
Cloudflare Pages Functions with a D1 database; without it, or while it is down, the game plays as it always has.

- **Players.** A random key kept in the browser; no accounts. A day is posted by itself as soon as its
  fifth game is over and is on the list as "Anonimno". A nickname, once given, goes on that result and
  on every other one of the player. So `results` has every day finished since the launch of the list,
  one row per browser. A player without a nickname is asked for it once, on the home screen (`src/components/AskName.jsx`).
- **Checking.** The game posts the answers, not the points, and the server works the points out with
  the same code (`src/engine/verify.js`). The solutions ship with the game, so somebody who digs
  them out can still post a perfect day.
- **Days.** The first result of a day counts. A list takes results while it is that date anywhere on
  Earth, from 11:00 the day before to 13:00 the day after in Belgrade in winter.
- **Shared links.** `rezultat.dnevnaslagalica.rs/54/15-10-20-30-18` previews the points of each game, in
  the text and in the picture. No nickname is in it. The link of a listed player also carries
  `?i=CODE`: whoever opens it sees the result to beat on the home screen and a game-by-game comparison after playing. A past day opens as practice.

To try it: `npm install` and `npm run dev` in `server/`, then `npm run dev` in the root. The game on
localhost talks to http://localhost:8787. `npm test` covers the server without Cloudflare.

**The picture.** `npm run build` in `server/` draws `server/card.html` for every score of every game and
every total (about half a minute, only when something changed) and cuts the drawings into parts. The
server puts the parts of a result together into one JPEG without decoding them, which takes about 2 ms
of the 10 ms of CPU the free plan allows (`server/src/card.js`).

To deploy, in `server/`:

1. `npx wrangler login`
2. `npx wrangler d1 create slagalica`, then put the id it prints into `wrangler.jsonc`.
3. `npx wrangler pages project create dnevna-slagalica --production-branch main`
4. `npm run deploy`. It sets up the tables and puts the server on `<project>.pages.dev`.
5. In the Cloudflare dashboard open the project, Custom domains, and add `rezultat.dnevnaslagalica.rs`.
   Only then add the record it asks for at Loopia: CNAME `rezultat` → `<project>.pages.dev`.
6. When `https://rezultat.dnevnaslagalica.rs/v1/days/1` answers, put `https://rezultat.dnevnaslagalica.rs` in
   `LIVE` at the top of `src/online.js` and publish the game. While it is empty the published game has no
   leaderboard and shares the old links, which preview only the colours.

**Deploy the server again whenever day files or scoring change** (`npm run gen`, `src/engine/`): it
carries its own copy, and an old copy gives points the player did not see.

To take a nickname off the lists: `npx wrangler d1 execute slagalica --remote --command "UPDATE players
SET name = 'Igrač' WHERE name = '…'"`.

## Persistence

- `dnevna-slagalica:player:v1`: the leaderboard key, nickname and last posted day.
- `dnevna-slagalica:challenge:v1`: the friend's result opened from a shared link.
- `dnevna-slagalica:progress:v1` — today's scores, reveals and a snapshot of a paused game (survives refresh; the resume button on Home continues it).
- `dnevna-slagalica:history:v1` — `{[day]: {scores, total, finishedAt}}` feeding streaks, stats and the archive. Practice games are never recorded here.
- `dnevna-slagalica:practice:v1` — same shape, for past challenges played to the end as practice. Shown in the archive calendar only; the first result of a day is kept.
