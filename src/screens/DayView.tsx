import { useEffect, useRef, useState } from 'react';
import { NAMES7, dow, fmtNum, isoWeek } from '../lib/dates';
import { ABSENT, PLACES, type DayEntry, type Place } from '../lib/types';
import { Icon, I, PLACE_ICON } from '../lib/ui';
import { splitBullets, useSpeech } from '../lib/speech';
import { aiReport } from '../lib/ai';
import { markSaved } from '../lib/fx';

interface Props {
  day: string; beruf: string; entry?: DayEntry; locked: boolean; prevDay?: string; nextDay?: string; lastDone?: DayEntry;
  go: (h: string) => void; save: (e: DayEntry) => Promise<void>; onSaved: (day: string) => void;
}

export default function DayView({ day, beruf, entry, locked, prevDay, nextDay, lastDone, go, save, onSaved }: Props) {
  const [place, setPlace] = useState<Place>(entry?.place ?? 'Betrieb');
  const [hours, setHours] = useState(entry?.hours ?? 8);
  const [text, setText] = useState(entry?.text ?? '');
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [gen, setGen] = useState(false);
  const [genNote, setGenNote] = useState('');
  const speech = useSpeech((t) => setNotes((n) => [n.trim(), ...splitBullets(t)].filter(Boolean).join('\n')));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const loaded = useRef(day);
  // Neuer KI-Text erscheint Wort für Wort (nur Anzeige; gespeichert wird immer der ganze Text)
  const [typing, setTyping] = useState<string | null>(null);
  const typeTimer = useRef<number | undefined>(undefined);
  const stopTyping = () => { window.clearInterval(typeTimer.current); setTyping(null); };
  function typeIn(full: string) {
    window.clearInterval(typeTimer.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTyping(null); return; }
    const parts = full.split(/(\s+)/);
    const step = Math.max(2, Math.ceil(parts.length / 55));
    let i = 0;
    setTyping('');
    typeTimer.current = window.setInterval(() => {
      i += step;
      if (i >= parts.length) { window.clearInterval(typeTimer.current); setTyping(null); }
      else setTyping(parts.slice(0, i).join(''));
    }, 22);
  }
  useEffect(() => () => window.clearInterval(typeTimer.current), []);
  useEffect(() => {
    loaded.current = day;
    setPlace(entry?.place ?? 'Betrieb'); setHours(entry?.hours ?? 8); setText(entry?.text ?? ''); setNotes(entry?.notes ?? ''); setErr(''); setGenNote(''); speech.stop(); stopTyping();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const absent = ABSENT.includes(place);
  const dirty = place !== (entry?.place ?? 'Betrieb') || hours !== (entry?.hours ?? 8) || text !== (entry?.text ?? '') || notes !== (entry?.notes ?? '');
  const bullets = notes.split('\n').map((x) => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);

  async function makeText() {
    if (!bullets.length || gen) return;
    if (text.trim() && !confirm('Den vorhandenen Text durch einen neuen ersetzen?')) return;
    speech.stop(); setGen(true); setGenNote('');
    const r = await aiReport(bullets, NAMES7[dow(day)], place, beruf);
    setText(r.text); setGenNote(r.note ?? ''); setGen(false); typeIn(r.text);
  }
  const canSave = !locked && (absent || text.trim().length > 0 || !!entry);

  async function doSave(then?: string) {
    if (locked) { if (then) go(then); return; }
    if (!dirty || (!absent && !text.trim() && !entry)) { if (then) go(then); return; }
    setBusy(true); setErr('');
    try {
      speech.stop(); stopTyping();
      await save({ day, place, hours: absent ? 0 : hours, text: absent ? '' : text.trim(), notes: absent ? '' : notes.trim() });
      markSaved(day);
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

      {locked && <div className="lockbar row"><Icon d={I.lock} size={18} /> Diese Woche ist abgegeben bzw. bestätigt und kann nicht mehr geändert werden.</div>}

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div className="fieldlabel">Wo warst du?</div>
          <div className="chips">
            {PLACES.map((p) => (
              <button key={p} type="button" disabled={locked} className={'chip' + (place === p ? ' on' : '')} aria-pressed={place === p} onClick={() => { setPlace(p); if (!ABSENT.includes(p) && hours === 0) setHours(8); }}>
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
          <div className="speakbox">
            <div className="row between wrap">
              <div className="fieldlabel" style={{ margin: 0 }}>Deine Stichpunkte</div>
              <span className="muted" style={{ fontSize: 13 }}>Einsprechen, tippen oder mit dem Pencil schreiben</span>
            </div>
            <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
              <button type="button" disabled={locked} className={'mic' + (speech.rec ? ' rec' : '')} onClick={speech.toggle} aria-label={speech.rec ? 'Aufnahme stoppen' : 'Einsprechen'}>
                <Icon d={speech.rec ? I.stop : I.mic} size={30} stroke="#fff" />
              </button>
              <div className="grow">
                <textarea className="report notes" disabled={locked} value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder={'Tipp auf das Mikrofon und erzähl, z. B.:\nBordsteine gesetzt, Höhen mit dem Nivelliergerät geprüft, dann Beton für die Rückenstütze angemischt'} />
                {speech.rec && <div className="muted" style={{ fontSize: 15, marginTop: 6 }}><span className="blink">●</span> Ich höre zu … {speech.interim}</div>}
                {speech.error && <div className="alert" style={{ marginTop: 8 }}>{speech.error}</div>}
              </div>
            </div>
            {!locked && (
              <button type="button" className="btn" style={{ alignSelf: 'flex-start' }} disabled={!bullets.length || gen} onClick={makeText}>
                <Icon d={I.spark} /> {gen ? 'Text wird geschrieben …' : text.trim() ? 'Text neu erstellen' : 'Text erstellen'}
              </button>
            )}
          </div>
          <label className="field">Berichtstext
            <textarea className={'report' + (typing !== null ? ' typing' : '')} disabled={locked} readOnly={typing !== null} value={typing ?? text} onChange={(e) => { stopTyping(); setText(e.target.value); }}
              placeholder={place === 'Berufsschule' ? 'z. B. Lernfeld 7: Entwässerung von Verkehrsflächen …' : 'Hier erscheint dein fertiger Text. Du kannst ihn auch direkt selbst schreiben.'} />
          </label>
          {genNote && <div className="muted" style={{ fontSize: 14 }}>{genNote}</div>}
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
