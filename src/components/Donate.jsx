import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Appeal for the families hit by the explosions in Barič (December 2026): the Red Cross of Serbia's
 * dedicated account. The QR picture (public/baric-qr.svg) carries the same NBS IPS payload as the
 * one the Red Cross published. Remove the banner from Home.jsx when the appeal is over.
 */
const ACCOUNT = '205-32824-71';
// The appeal opens by itself on the first visit to the home screen, once per browser.
const SEEN_KEY = 'dnevna-slagalica:baric-seen:v1';
function firstVisit() {
  try { return !localStorage.getItem(SEEN_KEY); } catch (e) { return false; }
}

export default function Donate({ phone }) {
  const [open, setOpen] = useState(firstVisit);
  useEffect(() => {
    if (!open) return;
    try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* ignore */ }
  }, [open]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const copy = () => {
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2000); };
    try { navigator.clipboard.writeText(ACCOUNT).then(done, () => {}); } catch (e) { /* ignore */ }
  };

  return (
    <>
      <button className={'donate-bar' + (phone ? ' donate-bar-phone' : '')} onClick={() => setOpen(true)}>
        <span className="donate-heart" aria-hidden="true">♥</span>
        <span>Pomoć porodicama u Bariču</span>
        <span className="donate-go">Doniraj</span>
      </button>
      {open && createPortal(
        <div className="donate-back" onClick={() => setOpen(false)}>
          <div className="donate-modal" role="dialog" aria-modal="true" aria-labelledby="donate-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="donate-title">Pomoć za Barič</h2>
            <p>Crveni krst Srbije otvorio je namenski račun za pomoć porodicama najteže pogođenim eksplozijama u Bariču.</p>
            <img src="/baric-qr.svg" alt="IPS QR kod za uplatu na račun Crvenog krsta Srbije" width="200" height="200" />
            <p className="donate-note">Skeniraj kod u aplikaciji svoje banke (IPS skeniraj). Kod je podešen na 2.000 din.</p>
            <dl>
              <div><dt>Primalac</dt><dd>Crveni krst Srbije, Simina 19, Beograd</dd></div>
              <div><dt>Račun</dt><dd className="donate-acc">{ACCOUNT} <span>(NLB banka)</span></dd></div>
              <div><dt>Svrha</dt><dd>Pomoć za stanovništvo Barič</dd></div>
            </dl>
            <div className="donate-actions">
              <button className="donate-copy" onClick={copy}>{copied ? 'Kopirano ✓' : 'Kopiraj broj računa'}</button>
              <button className="donate-close" onClick={() => setOpen(false)}>Zatvori</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
