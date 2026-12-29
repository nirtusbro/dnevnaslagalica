/** A nickname as it will be shown, or null if it will not do. The game and the server apply the same rule. */
export function nameOf(text) {
  const name = typeof text === 'string' ? text.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
  return /^[\p{L}\p{N} _.-]{2,16}$/u.test(name) && /[\p{L}\p{N}]/u.test(name) ? name : null;
}

/** Share of the other players on a day's list with fewer points, 0–100; null while there is nobody to compare with. */
export function beatPercent(board) {
  if (!board || !board.me || board.total < 2) return null;
  return Math.floor(board.me.below / (board.total - 1) * 100);
}
