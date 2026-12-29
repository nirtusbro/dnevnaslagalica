import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { online, loadPlayer } from '../online.js';
import { NameForm } from './Board.jsx';

const ASKED_KEY = 'dnevna-slagalica:name-asked:v1';
// A browser that saves nothing would be asked every time, so it is not asked at all.
const asked = () => { try { return !!localStorage.getItem(ASKED_KEY); } catch (e) { return true; } };
const due = () => online && !asked() && !loadPlayer().name;

/**
 * Asks a player who has no nickname for one, on the home screen, once per browser whatever the answer.
 * A nickname can still be given under the result. `save` throws when it did not go through.
 */
export default function AskName({ save, onSaved }) {
  const [open, setOpen] = useState(due);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    try { localStorage.setItem(ASKED_KEY, '1'); } catch (e) { /* ignore */ }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const submit = async (name) => {
    setBusy(true); setError('');
    try { await save(name); setOpen(false); onSaved(); } catch (e) {
      setError(e.status ? e.message : 'Nadimak nije sačuvan. Pokušaj ponovo.');
    }
    setBusy(false);
  };

  // A tap beside the window does not close it: it would not come back.
  return open && createPortal(
    <div className="donate-back">
      <div className="donate-modal ask-name" role="dialog" aria-modal="true" aria-labelledby="ask-name-title">
        <h2 id="ask-name-title">Dnevna lista</h2>
        <p>Posle svakog izazova vidiš na kom si mestu među svim igračima. Pod kojim nadimkom da te upišemo?</p>
        <NameForm start="" busy={busy} label="Sačuvaj" onSave={submit} />
        {error && <p className="ask-name-error" role="alert">{error}</p>}
        <button className="donate-close" onClick={() => setOpen(false)}>Ne, hvala</button>
      </div>
    </div>,
    document.body,
  );
}
