import React, { useState } from 'react';
import { nameOf, beatPercent } from '../engine/player.js';
import { Btn, Gold, Panel, Kicker } from './ui.jsx';

const igraca = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'igrač' : 'igrača');

export function NameForm({ start, busy, label, onSave, onCancel }) {
  const [text, setText] = useState(start);
  const [bad, setBad] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const name = nameOf(text);
    setBad(!name);
    if (name && !busy) onSave(name);
  };
  return (
    <form className="board-form" onSubmit={submit}>
      <div>
        <input className="board-input" value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} maxLength={16} placeholder="Tvoj nadimak" aria-label="Nadimak" aria-invalid={bad} autoComplete="nickname" />
        <Gold type="submit" disabled={busy} style={{ height: 46, padding: '0 16px', fontSize: 16 }}>{busy ? '…' : label}</Gold>
        {onCancel && <Btn type="button" onClick={onCancel} aria-label="Odustani" style={{ height: 46, width: 46, padding: 0 }}>×</Btn>}
      </div>
      <span className="board-note" role={bad ? 'alert' : undefined}>{bad ? 'Nadimak ima 2 do 16 slova ili brojeva.' : 'Bez nadimka si na listi anonimno. Nadimak vide svi.'}</span>
    </form>
  );
}

const Row = ({ r }) => (
  <li className={'board-row' + (r.you ? ' you' : '')}>
    <span className="mono">{r.rank}.</span><span className={r.name ? undefined : 'anon'}>{r.name || (r.you ? 'Ti' : 'Anonimno')}</span><span className="mono">{r.points}</span>
  </li>
);

/** The player's place right under the points, for screens where the list itself is further down. Leads to it. */
export function PlaceBar({ b, style }) {
  const { board } = b, me = board?.me;
  const toList = () => document.getElementById('dnevna-lista')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  return (
    <button type="button" className="place-bar" onClick={toList} style={style}>
      <span className="board-place">{me ? me.rank + '. mesto' : 'Dnevna lista'}</span>
      {board && board.total > 0 && <span className="board-note">{me ? <>od {board.total}<span className="place-word"> igrača</span></> : `${board.total} ${igraca(board.total)}`}</span>}
      <span className="place-go">Lista ↓</span>
    </button>
  );
}

/** Today's list under (or beside) the result. */
export default function Board({ b }) {
  const [editing, setEditing] = useState(false);
  const { board, player, busy, error } = b;
  const me = board?.me;
  const beat = beatPercent(board);
  const save = async (name) => { if (await b.setName(name)) setEditing(false); };

  return (
    <Panel className="board" id="dnevna-lista">
      <div className="board-head">
        <Kicker>Dnevna lista</Kicker>
        {board && board.total > 0 && <span className="board-note">{board.total} {igraca(board.total)}</span>}
      </div>
      {me && !editing && (
        <div className="well board-me">
          <span className="board-place">{me.rank}. mesto</span>
          {beat > 0 && <span className="board-note">bolje od {beat}% igrača</span>}
        </div>
      )}
      {board && b.canPost && !me?.name && <NameForm start={player.name} busy={busy} label="Upiši me" onSave={save} />}
      {me?.name && editing && <NameForm start={me.name} busy={busy} label="Sačuvaj" onSave={save} onCancel={() => setEditing(false)} />}
      {!board && !error && <span className="board-note">Učitavanje…</span>}
      {error && <div className="board-error" role="alert"><span>{error}</span>{!board && <Btn onClick={b.retry} disabled={busy} style={{ height: 38, padding: '0 14px' }}>Pokušaj ponovo</Btn>}</div>}
      {board && board.top.length === 0 && <span className="board-note">Još niko nije na listi.</span>}
      {board && board.top.length > 0 && (
        <ol className="board-list">
          {board.top.map((r, i) => <Row key={i} r={r} />)}
          {me && !board.top.some((r) => r.you) && <><li className="board-gap" aria-hidden="true">···</li><Row r={{ ...me, you: true }} /></>}
        </ol>
      )}
      {me?.name && !editing && <button className="board-link" onClick={() => setEditing(true)}>Promeni nadimak</button>}
    </Panel>
  );
}
