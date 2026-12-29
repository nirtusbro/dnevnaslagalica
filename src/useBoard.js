import { useCallback, useEffect, useRef, useState } from 'react';
import { answersOf } from './engine/verify.js';
import { online, getBoard, postResult, rename, loadPlayer, savePlayer } from './online.js';

/**
 * The day's list on the results screen. A day is posted as soon as its last game is over, without a
 * name until the player gives one. On days that cannot be posted the list is only shown.
 */
export function useBoard(s) {
  const [player, setPlayer] = useState(loadPlayer);
  const [board, setBoard] = useState(null);   // the server's answer for board.day
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const turn = useRef(0);                      // only the latest request may write its answer
  const today = online && s.ready && !s.practice && s.scores.every((x) => x != null);
  const shown = today && s.done && s.screen === 'results';
  const answers = answersOf(s.reveals);
  const latest = useRef(answers); latest.current = answers;

  // Changes are put on top of what is saved now: a nickname can be given while a post is on its way.
  const keep = useCallback((change) => setPlayer(savePlayer({ ...loadPlayer(), ...change })), []);

  const load = useCallback(async (p) => {
    const mine = ++turn.current;
    const send = !!latest.current && p.posted !== s.day;
    setBusy(true); setError('');
    try {
      const data = send ? await postResult(s.day, p, latest.current) : await getBoard(s.day, p.id);
      if (send) keep({ id: data.id, posted: s.day, ...(p.name && { name: p.name }) });
      if (mine === turn.current) setBoard(data);
      return true;
    } catch (e) {
      // 410: the day is over. 422: the answers did not check out. The list itself can still be shown.
      if (send && (e.status === 410 || e.status === 422)) {
        try { const data = await getBoard(s.day, p.id); if (mine === turn.current) setBoard(data); } catch (e2) { /* the message below says enough */ }
      }
      if (mine === turn.current) setError(e.status ? e.message : 'Lista trenutno nije dostupna.');
      return false;
    } finally {
      if (mine === turn.current) setBusy(false);
    }
  }, [s.day, keep]);

  const waiting = today && !!answers && player.posted !== s.day;
  const ready = shown ? 'results' : waiting ? 'over' : '';
  useEffect(() => { if (ready) load(loadPlayer()); }, [ready, load]);

  /** Give a nickname, or change it, whether or not a day was ever posted. Throws when the server did not take it. */
  const saveName = async (name) => { await rename(player.key, name); keep({ name }); };

  /** The same from the list on the results screen, which then shows it. */
  const setName = async (name) => {
    const p = { ...player, name };
    if (player.posted !== s.day) return load(p);
    setBusy(true); setError('');
    try {
      await saveName(name);
      return await load(p);
    } catch (e) {
      setError(e.status ? e.message : 'Nadimak nije sačuvan. Pokušaj ponovo.'); setBusy(false);
      return false;
    }
  };

  return { on: online, player, board: board && board.day === s.day ? board : null, error, busy, canPost: !!answers, saveName, setName, retry: () => load(player) };
}
