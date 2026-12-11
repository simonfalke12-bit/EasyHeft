import { useState } from 'react';
import { addDays, dow, fmtNum, isoWeek } from '../lib/dates';
import type { Place } from '../lib/types';
import { Chips, Icon, I } from '../lib/ui';

/** Urlaub oder Krank für einen ganzen Zeitraum eintragen (nur Mo–Fr) */
export default function AbsenceSheet({ from0, onClose, onSave }: { from0: string; onClose: () => void; onSave: (type: Place, from: string, to: string) => Promise<number> }) {
  const [type, setType] = useState<Place>('Urlaub');
  const [from, setFrom] = useState(from0);
  const [to, setTo] = useState(addDays(from0, 4));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  let workdays = 0;
  if (from && to && from <= to) for (let d = from; d <= to && workdays < 400; d = addDays(d, 1)) if (dow(d) < 5) workdays++;

  async function save() {
    if (!from || !to || from > to) { setErr('Bitte einen gültigen Zeitraum wählen.'); return; }
    setBusy(true); setErr('');
    try { await onSave(type, from, to); onClose(); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  }

  return (
    <div className="sheetbg" role="dialog" aria-modal="true" aria-label="Urlaub oder Krank eintragen" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section className="card sheet">
        <div className="row between"><h2>Urlaub / Krank eintragen</h2>
          <button className="iconbtn" aria-label="Schließen" onClick={onClose}><Icon d={I.x} /></button></div>
        <Chips fill items={['Urlaub', 'Krank'] as Place[]} value={type} onPick={setType} />
        <div className="grid2">
          <label className="field">Von<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="field">Bis<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        {from && to && from <= to && (
          <div className="info">{workdays === 1 ? '1 Arbeitstag' : workdays + ' Arbeitstage'} werden als <b>{type}</b> eingetragen (KW {isoWeek(from)}{isoWeek(to) !== isoWeek(from) ? '–' + isoWeek(to) : ''}, {fmtNum(from)} bis {fmtNum(to)}). Wochenenden bleiben frei. Schon geschriebene Tage werden überschrieben.</div>
        )}
        {err && <div className="alert" role="alert">{err}</div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn ghost" onClick={onClose}>Abbrechen</button>
          <button className="btn" disabled={busy || !workdays} onClick={save}><Icon d={I.check} /> {busy ? 'Speichern …' : 'Eintragen'}</button>
        </div>
      </section>
    </div>
  );
}
