// The picture of a shared result: the points of each game and the total, 1200x630.
//
// There are far too many results to draw them all ahead, and drawing takes more CPU than a free
// Worker has. So build.mjs draws the parts, and this puts them together without decoding anything.
// The JPEG has a restart marker after every 240 pixels of each row of blocks, which makes every such
// piece independent of the others. A picture is five columns, one per game, over a band with the total.
import { GAMES } from '../../src/engine/rules.js';

export const WIDTH = 1200, HEIGHT = 632, BLOCK = 8;
export const COLUMNS = 5, ROWS = HEIGHT / BLOCK;       // pieces across, rows of blocks down
export const TOP = 60;                                 // rows that belong to the games; the total has the rest

export const partOf = (gi, score, max) => `${gi}_${score}_${max}`;
export const totalPart = (total) => `t_${total}`;

const SCORES = [
  Array.from({ length: 28 }, (_, i) => i),             // up to 12 letters + 15
  [0, 2, 4, 6, 8, 10],
  [0, 10, 15, 20],
  Array.from({ length: 31 }, (_, i) => i * 5 - 50),
  Array.from({ length: 35 }, (_, i) => i),
];
export const isScore = (gi, score) => SCORES[gi].includes(score);

/** Every part to draw: [gi, score, max] for the games (`firstMaxes` are Slagalica's, which vary by day), and the totals. */
export function allParts(firstMaxes) {
  const games = SCORES.flatMap((list, gi) => (gi ? [GAMES[gi].max] : firstMaxes).flatMap((max) => list.map((score) => [gi, score, max])));
  return { games, totals: Array.from({ length: 242 }, (_, i) => i - 50) };
}

/** A part is its pieces in reading order: their count, their lengths (all 16-bit), then their bytes. */
export function pack(pieces) {
  const head = new Uint16Array([pieces.length, ...pieces.map((p) => p.length)]);
  const out = new Uint8Array(head.byteLength + pieces.reduce((a, p) => a + p.length, 0));
  out.set(new Uint8Array(head.buffer));
  let at = head.byteLength;
  for (const p of pieces) { out.set(p, at); at += p.length; }
  return out;
}
function unpack(buffer) {
  const n = new Uint16Array(buffer, 0, 1)[0], lengths = new Uint16Array(buffer, 2, n);
  let at = 2 + 2 * n;
  return Array.from(lengths, (length) => new Uint8Array(buffer, at, (at += length, length)));
}

/** The JPEG from its header, the parts of the five games and the part of the total (ArrayBuffers). */
export function assemble(header, games, total) {
  const columns = games.map(unpack), band = unpack(total), pieces = [];
  for (let row = 0; row < ROWS; row++) for (let c = 0; c < COLUMNS; c++) pieces.push(row < TOP ? columns[c][row] : band[(row - TOP) * COLUMNS + c]);
  const out = new Uint8Array(header.byteLength + pieces.reduce((a, p) => a + p.length + 2, 0));
  out.set(new Uint8Array(header));
  let at = header.byteLength;
  pieces.forEach((p, i) => {
    out.set(p, at); at += p.length;
    out[at++] = 0xff; out[at++] = i === pieces.length - 1 ? 0xd9 : 0xd0 + (i % 8);   // restart markers, then the end
  });
  return out;
}
