// The leaderboard server, on Cloudflare Pages Functions with a D1 database. It shares the game's own
// rules, so it can work out the points of a posted day itself.
//
//   GET  /v1/days/:day?me=      the day's list: the best players, and where `me` stands
//   POST /v1/results  {day, key, name, answers}   post a finished day, get the list back. Without a
//                               name the result is on the list as anonymous
//   POST /v1/players  {key, name}                 give or change a nickname
//   GET  /v1/shared/:code?me=   one shared result
//   GET  /54/15-10-20-30-18     the link to a result: a preview with the points of each game, then on
//                               to the game. ?i=code is the shared result to play against.
//   GET  /54/15-10-20-30-18.jpg   the picture in that preview
import { scoreAnswers } from '../../src/engine/verify.js';
import { nameOf } from '../../src/engine/player.js';
import { GAMES, gameMax, totalOf } from '../../src/engine/rules.js';
import { poena } from '../../src/engine/stats.js';
import { assemble, isScore, partOf, totalPart } from './card.js';
import { LAUNCH_DATE, pad3 } from '../../src/engine/day.js';

const SITE = 'https://dnevnaslagalica.rs';
const TOP = 20, MOST = 20000;   // rows on the list, the most characters in a post
const HOUR = 36e5, DAY = 24 * HOUR;

// The game is a static page and nothing here uses cookies, so every origin is welcome.
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' } });

class Refusal extends Error { constructor(status, message) { super(message); this.status = status; } }
const refuse = (status, message) => { throw new Refusal(status, message); };

/** A challenge follows the player's own calendar, so its list takes results while it is that date anywhere on Earth. */
function isOpen(day) {
  const at = (ms) => Math.floor((ms - Date.parse(LAUNCH_DATE)) / DAY) + 1;
  return day >= at(Date.now() - 12 * HOUR) && day <= at(Date.now() + 14 * HOUR);
}

const puzzles = new Map();   // the last few days asked for, for as long as this instance lives
async function puzzleOf(env, day) {
  if (!puzzles.has(day)) {
    const file = await env.ASSETS.fetch(new Request('https://files/days/' + pad3(day) + '.json'));
    if (!file.ok) refuse(404, 'Nema tog izazova.');
    if (puzzles.size >= 4) puzzles.clear();
    puzzles.set(day, await file.json());
  }
  return puzzles.get(day);
}

/** Players are known by a hash of their key, so the database never holds anything that could post as them. */
async function idOf(key) {
  if (typeof key !== 'string' || !/^[0-9a-f]{32}$/.test(key)) refuse(400, 'Nedostaje ključ igrača.');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return [...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';   // 32 characters, without l, o, 0 and 1
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => LETTERS[b % 32]).join('');

// Each address may post 60 times a minute: phones of one mobile network can share an address. Every instance of the server counts for itself, so this only
// slows a flood down: Pages has no shared rate limiter.
const posts = new Map();
let minute = 0;
function tooMany(address) {
  const now = Math.floor(Date.now() / 6e4);
  if (now !== minute) { minute = now; posts.clear(); }
  posts.set(address, (posts.get(address) ?? 0) + 1);
  return posts.get(address) > 60;
}

async function posted(request) {
  if (tooMany(request.headers.get('cf-connecting-ip') ?? 'local')) refuse(429, 'Previše zahteva. Pokušaj ponovo za minut.');
  if (Number(request.headers.get('content-length')) > MOST) refuse(413, 'Predugačko.');
  const text = await request.text();
  if (text.length > MOST) refuse(413, 'Predugačko.');
  let body;
  try { body = JSON.parse(text); } catch { refuse(400, 'Neispravan zahtev.'); }
  if (!body || typeof body !== 'object') refuse(400, 'Neispravan zahtev.');
  return body;
}

const enrol = (db, id, name) => db.prepare('INSERT INTO players (id, name, joined) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE excluded.name <> players.name')
  .bind(id, nameOf(name) ?? refuse(400, 'Nadimak ima 2 do 16 slova ili brojeva.'), Date.now());

/** A player without a nickname has an empty one. It never replaces a nickname given before. */
const enrolAnonymous = (db, id) => db.prepare("INSERT INTO players (id, name, joined) VALUES (?, '', ?) ON CONFLICT (id) DO NOTHING").bind(id, Date.now());

/** Players with the same points share a place: 1, 2, 2, 4. */
function placeOf(tallies, points) {
  const count = (test) => tallies.reduce((a, t) => a + (test(t.points) ? t.n : 0), 0);
  return { rank: 1 + count((p) => p > points), below: count((p) => p < points) };
}
const tally = (db, day) => db.prepare('SELECT points, n FROM tallies WHERE day = ?').bind(day);
const sum = (tallies) => tallies.reduce((a, t) => a + t.n, 0);

async function standing(db, day, me) {
  const [top, tallies, mine] = (await db.batch([
    db.prepare('SELECT r.player, p.name, r.points FROM results r JOIN players p ON p.id = r.player WHERE r.day = ? ORDER BY r.points DESC, r.at LIMIT ?').bind(day, TOP),
    tally(db, day),
    db.prepare('SELECT p.name, r.points, r.share FROM results r JOIN players p ON p.id = r.player WHERE r.day = ? AND r.player = ?').bind(day, me),
  ])).map((r) => r.results);
  return {
    day,
    total: sum(tallies),
    top: top.map((r) => ({ rank: placeOf(tallies, r.points).rank, name: r.name, points: r.points, you: r.player === me })),
    me: mine[0] ? { ...mine[0], ...placeOf(tallies, mine[0].points) } : null,
  };
}

async function postResult(request, env) {
  const { day, key, name, answers } = await posted(request);
  if (!Number.isSafeInteger(day)) refuse(400, 'Nema tog izazova.');
  if (!isOpen(day)) refuse(410, 'Lista za taj dan je zaključena.');
  const id = await idOf(key), db = env.DB, player = name ? enrol(db, id, name) : enrolAnonymous(db, id), puzzle = await puzzleOf(env, day);
  let scores;
  try { scores = scoreAnswers(puzzle, answers); } catch { refuse(422, 'Rezultat nije mogao da se proveri.'); }
  const share = newCode();
  // The first result of a day stays. The tally goes up only if this very row, known by its code, went in.
  await db.batch([
    player,
    db.prepare('INSERT INTO results (day, player, points, scores, share, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
      .bind(day, id, totalOf(scores), JSON.stringify(scores), share, Date.now()),
    db.prepare('INSERT INTO tallies (day, points, n) SELECT day, points, 1 FROM results WHERE share = ? ON CONFLICT (day, points) DO UPDATE SET n = n + 1').bind(share),
  ]);
  return json({ id, ...await standing(db, day, id) });
}

async function shared(env, code, me) {
  const r = await env.DB.prepare('SELECT r.day, r.player, r.points, r.scores, p.name FROM results r JOIN players p ON p.id = r.player WHERE r.share = ?').bind(code).first();
  if (!r) refuse(404, 'Nema tog rezultata.');
  return json({ code, day: r.day, name: r.name, points: r.points, scores: JSON.parse(r.scores), you: r.player === me });
}

const minus = (n) => String(n).replace('-', '−');

/** The five scores of a link, or null when no day ends like that. */
function scoresIn(text) {
  const scores = /^(\d+)-(\d+)-(\d+)-(-?\d+)-(\d+)$/.exec(text)?.slice(1).map(Number);
  return scores?.every((x, gi) => isScore(gi, x)) ? scores : null;
}

const KEEP = { 'cache-control': 'public, max-age=604800' };
async function picture(env, day, scores) {
  const puzzle = await puzzleOf(env, day);
  const part = async (name) => {
    const file = await env.ASSETS.fetch(new Request('https://files/cards/' + name + '.bin'));
    if (!file.ok) throw new Error('No picture part ' + name);
    return file.arrayBuffer();
  };
  const [header, total, ...games] = await Promise.all([part('header'), part(totalPart(totalOf(scores))), ...scores.map((x, gi) => part(partOf(gi, x, gameMax(gi, puzzle))))]);
  return new Response(assemble(header, games, total), { headers: { ...KEEP, 'content-type': 'image/jpeg' } });
}

/** Everything written into the page comes from numbers and a checked code, so nothing needs escaping. */
function sharePage(url, day, scores) {
  const code = /^[a-z0-9]{10}$/.test(url.searchParams.get('i') ?? '') ? url.searchParams.get('i') : '';
  const to = SITE + '/' + (code && '?izazov=' + code), here = url.origin + '/' + day + '/' + scores.join('-');
  const total = totalOf(scores), title = `${minus(total)} ${poena(total)} · Dnevna Slagalica #${pad3(day)}`;
  const text = GAMES.map((g, gi) => g.name + ' ' + minus(scores[gi])).join(' · ');
  return new Response(`<!doctype html>
<html lang="sr-Latn">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="description" content="${text}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dnevna Slagalica">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<meta property="og:url" content="${here}${code && '?i=' + code}">
<meta property="og:image" content="${here}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="632">
<meta property="og:image:alt" content="${text}">
<meta property="og:locale" content="sr_RS">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace('${to}');</script>
</head>
<body><p><a href="${to}">Dnevna Slagalica – igraj današnji izazov</a></p></body>
</html>
`, { headers: { ...KEEP, 'content-type': 'text/html; charset=utf-8' } });
}

async function route(request, env) {
  const url = new URL(request.url), { pathname } = url, get = request.method === 'GET' || request.method === 'HEAD', post = request.method === 'POST';
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const asked = url.searchParams.get('me') ?? '', me = /^[0-9a-f]{32}$/.test(asked) ? asked : '';
  const [, kind, arg] = /^\/v1\/(days|shared)\/([a-z0-9]{1,10})\/?$/.exec(pathname) ?? [];
  if (get && kind === 'days' && /^\d{1,5}$/.test(arg)) return json(await standing(env.DB, Number(arg), me));
  if (get && kind === 'shared') return shared(env, arg, me);
  const [, day, result, jpg] = /^\/([1-9]\d{0,3})\/([\d-]{9,20})(\.jpg)?$/.exec(pathname) ?? [], scores = result && scoresIn(result);
  if (get && scores) return jpg ? picture(env, Number(day), scores) : sharePage(url, Number(day), scores);
  if (get && !pathname.startsWith('/v1/') && !jpg) return Response.redirect(SITE + '/', 302);   // a mangled link still leads to the game
  if (post && pathname === '/v1/results') return postResult(request, env);
  if (post && pathname === '/v1/players') {
    const { key, name } = await posted(request), id = await idOf(key);
    await enrol(env.DB, id, name).run();
    return json({ id, name: nameOf(name) });
  }
  return refuse(404, 'Ovde nema ničega.');
}

export default {
  async fetch(request, env) {
    try { return await route(request, env); } catch (e) {
      if (e instanceof Refusal) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Lista trenutno ne radi. Pokušaj ponovo.' }, 500);
    }
  },
};
