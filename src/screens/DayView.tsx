import { useEffect, useRef, useState } from 'react';
import { NAMES7, dow, fmtNum, isoWeek } from '../lib/dates';
import { ABSENT, PLACES, type DayEntry, type Place } from '../lib/types';
import { Icon, I, PLACE_ICON } from '../lib/ui';

interface Props {
  day: string; entry?: DayEntry; locked: boolean; prevDay?: string; nextDay?: string; lastDone?: DayEntry;
  go: (h: string) => void; save: (e: DayEntry) => Promise<void>; onSaved: (day: string) => void;
}

export default function DayView({ day, entry, locked, prevDay, nextDay, lastDone, go, save, onSaved }: Props) {
  const [place, setPlace] = useState<Place>(entry?.place ?? 'Betrieb');
  const [hours, setHours] = useState(entry?.hours ?? 8);
  const [text, setText] = useState(entry?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const loaded = useRef(day);
  useEffect(() => {
    loaded.current = day;
    setPlace(entry?.place ?? 'Betrieb'); setHours(entry?.hours ?? 8); setText(entry?.text ?? ''); setErr('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const absent = ABSENT.includes(place);
  const dirty = place !== (entry?.place ?? 'Betrieb') || hours !== (entry?.hours ?? 8) || text !== (entry?.text ?? '');
  const canSave = !locked && (absent || text.trim().length > 0 || !!entry);

  async function doSave(then?: string) {
    if (locked) { if (then) go(then); return; }
    if (!dirty || (!absent && !text.trim() && !entry)) { if (then) go(then); return; }
    setBusy(true); setErr('');
    try {
      await save({ day, place, hours: absent ? 0 : hours, text: absent ? '' : text.trim(), notes: entry?.notes ?? '' });
      if (then) go(then); else onSaved(day);
    } catch (x) { setErr((x as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <main className="page" style={{ maxWidth: 900 }}>
      <div className="navhead">
        <button className="iconbtn" aria-label="Zur Woche" onClick={() => doSave('#/woche/' + day)}><Icon d={I.left} /></button>
        <div className="title">
          <h1>{NAMES7[dow(day)]}</h1>
          <div className="muted">{fmtNum(day)} · KW {isoWeek(day)}</div>
        </div>
        <button className="iconbtn" aria-label="Vorheriger Tag" disabled={!prevDay || busy} onClick={() => prevDay && doSave('#/tag/' + prevDay)}><Icon d={I.left} /></button>
        <button className="iconbtn" aria-label="Nächster Tag" disabled={!nextDay || busy} onClick={() => nextDay && doSave('#/tag/' + nextDay)}><Icon d={I.right} /></button>
      </div>

      {locked && <div className="lockbar row"><Icon d={I.lock} size={18} /> Diese Woche ist abgegeben und kann nicht mehr geändert werden.</div>}

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div className="fieldlabel">Wo warst du?</div>
          <div className="chips">
            {PLACES.map((p) => (
              <button key={p} type="button" disabled={locked} className={'chip' + (place === p ? ' on' : '')} aria-pressed={place === p} onClick={() => setPlace(p)}>
                <Icon d={PLACE_ICON[p]} size={18} /> {p}
              </button>
            ))}
          </div>
        </div>

        {absent ? (
          <div className="hint">{place} eingetragen. Dafür brauchst du keinen Text. Einfach speichern.</div>
        ) : <>
          <div className="row between wrap">
            <div className="row"><span className="fieldlabel" style={{ margin: 0 }}>Stunden</span>
              <div className="stepper">
                <button type="button" aria-label="Eine halbe Stunde weniger" disabled={locked || hours <= 0.5} onClick={() => setHours(Math.max(0.5, hours - 0.5))}>−</button>
                <span>{String(hours).replace('.', ',')}</span>
                <button type="button" aria-label="Eine halbe Stunde mehr" disabled={locked || hours >= 14} onClick={() => setHours(Math.min(14, hours + 0.5))}>+</button>
              </div>
            </div>
            {lastDone && !locked && (
              <button type="button" className="btn ghost small" onClick={() => { setPlace(lastDone.place); setHours(lastDone.hours); setText(lastDone.text); }}>
                <Icon d={I.copy} size={18} /> Wie {NAMES7[dow(lastDone.day)]}
              </button>
            )}
          </div>
          <label className="field">Was hast du gemacht?
            <textarea className="report" disabled={locked} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={place === 'Berufsschule' ? 'z. B. Lernfeld 7: Entwässerung von Verkehrsflächen …' : 'z. B. Bordsteine gesetzt, Höhen mit dem Nivelliergerät geprüft …'} />
          </label>
          <div className="muted" style={{ fontSize: 14 }}>Tipp fürs iPad: Mit dem Apple Pencil einfach ins Feld schreiben, die Schrift wird automatisch zu Text. Einsprechen mit KI-Text kommt im nächsten Schritt.</div>
        </>}

        {lastDone && !absent && (
          <div className="hint"><b>Zur Erinnerung, {NAMES7[dow(lastDone.day)]} {fmtNum(lastDone.day)}:</b> {lastDone.text}</div>
        )}
        {err && <div className="alert" role="alert">{err}</div>}
        {!locked && (
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="btn" disabled={busy || !canSave} onClick={() => doSave()}><Icon d={I.check} /> {busy ? 'Speichern …' : 'Speichern'}</button>
          </div>
        )}
      </section>
    </main>
  );
}
