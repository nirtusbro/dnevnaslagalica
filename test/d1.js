// Enough of Cloudflare D1 and Pages assets for the leaderboard server to run in Node, on its real schema.
import { readFileSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { COLUMNS, ROWS, TOP, pack } from '../server/src/card.js';

const at = (path) => new URL('../' + path, import.meta.url);

export function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(at('server/migrations/0001_results.sql'), 'utf8'));
  const prepare = (sql, args = []) => ({
    bind: (...next) => prepare(sql, next),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { db.prepare(sql).run(...args); return { success: true }; },
  });
  return { prepare, batch: async (list) => { const out = []; for (const s of list) out.push(await s.all()); return out; }, raw: db };
}

/** The day files. The parts of the result pictures are stand-ins: each piece holds just the letter of its part. */
export const assets = {
  fetch: async (request) => {
    const { pathname } = new URL(request.url), card = /^\/cards\/(.+)\.bin$/.exec(pathname)?.[1];
    if (card === 'header') return new Response(Uint8Array.of(0xff, 0xd8));
    if (card) return new Response(pack(Array(card[0] === 't' ? (ROWS - TOP) * COLUMNS : TOP).fill(new TextEncoder().encode(card[0]))));
    const file = at('src/puzzles' + pathname);
    return existsSync(file) ? new Response(readFileSync(file)) : new Response('', { status: 404 });
  },
};
