import { useEffect, useState } from 'react';
import { NAMES7, addDays, fmtShort } from '../lib/dates';
import { fmtStamp, isLocked, type WeekInfo } from '../lib/model';
import type { Profile } from '../lib/types';
import { Icon, I, PLACE_ICON, PlaceIcon } from '../lib/ui';
import { justSaved } from '../lib/fx';

interface Props {
  w: WeekInfo; profile: Profile; prev?: string; next?: string; go: (h: string) => void;
  saveSite: (site: string) => Promise<void>; openAbsence: () => void; addWeekend: (day: string) => Promise<void>; removeDay: (day: string) => Promise<void>;
  submit: () => Promise<void>;
}

export default function WeekView({ w, profile, prev, next, go, saveSite, openAbsence, addWeekend, removeDay, submit }: Props) {
  const [site, setSite] = useState(w.site);
  useEffect(() => setSite(w.site), [w.monday, w.site]);
  const locked = isLocked(w.status);
  const sat = addDays(w.monday, 5), sun = addDays(w.monday, 6);
  const has = (d: string) => w.days.some((x) => x.day === d);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const connected = !!profile.trainer_id;
  const hint = w.fin ? 'Alle Tage sind fertig. Bereit zur Abgabe!' : w.open > 0 ? 'Noch ' + (w.open === 1 ? '1 Tag' : w.open + ' Tage') + ' offen.' : 'Die restlichen Tage kommen noch.';

  return (
    <main className="page">
      <div className="navhead">
        <button className="iconbtn" aria-label="Zur Übersicht" onClick={() => go('#/')}><Icon d={I.left} /></button>
        <div className="title">
          <h1>KW {w.kw}</h1>
          <div className="muted">{w.range} · Woche {w.nr} der Ausbildung · {w.hours} Std.</div>
        </div>
        <button className="iconbtn" aria-label="Vorige Woche" disabled={!prev} onClick={() => prev && go('#/woche/' + prev)}><Icon d={I.left} /></button>
        <button className="iconbtn" aria-label="Nächste Woche" disabled={!next} onClick={() => next && go('#/woche/' + next)}><Icon d={I.right} /></button>
      </div>

      {w.status === 'abgegeben' && <div className="lockbar row"><Icon d={I.lock} size={18} /> Abgegeben{w.submittedAt ? ' am ' + fmtStamp(w.submittedAt) : ''}. Wartet auf Bestätigung{profile.ausbilder_name ? ' von ' + profile.ausbilder_name : ''}. Bis dahin gesperrt.</div>}
      {w.status === 'bestaetigt' && <div className="okbar row"><Icon d={I.check} size={18} /> Bestätigt{w.reviewedBy ? ' von ' + w.reviewedBy : ''}{w.reviewedAt ? ' am ' + fmtStamp(w.reviewedAt) : ''}.{w.feedback ? ' Anmerkung: ' + w.feedback : ''}</div>}
      {w.status === 'zurueck' && <div className="alert"><span><b>Zurück{w.reviewedBy ? ' von ' + w.reviewedBy : ''}:</b> {w.feedback} <br />Überarbeite die Woche und gib sie danach erneut ab.</span></div>}

      <label className="field card" style={{ padding: 16 }}>Baustelle / Einsatzort dieser Woche
        <input value={site} disabled={locked} placeholder="z. B. Hauptstraße · Gehwegsanierung" onChange={(e) => setSite(e.target.value)} onBlur={() => site !== w.site && saveSite(site)} />
      </label>

      {!locked && <div className={'status ' + (w.fin ? 'st-done' : w.open ? 'st-open' : 'st-abs')} style={{ alignSelf: 'flex-start', fontSize: 15, padding: '8px 14px' }}>{hint}</div>}

      <div className="daylist">
        {w.days.map((d) => {
          const e = d.entry;
          const place = e?.place ?? 'Betrieb';
          const weekend = d.i >= 5;
          const status = d.absent ? place : d.done ? 'Fertig' : d.future ? 'kommt noch' : 'Offen';
          const cls = d.absent ? 'st-abs' : d.done ? 'st-done' : d.future ? 'st-abs' : 'st-open';
          return (
            <div key={d.day} className="row" style={{ gap: 8 }}>
              <button className="dayrow" onClick={() => go('#/tag/' + d.day)}>
                <PlaceIcon place={place} />
                <div className="grow">
                  <div className="row between"><b>{NAMES7[d.i]} {fmtShort(d.day)}</b><span className={'status ' + cls + (d.done && justSaved(d.day) ? ' pop' : '')}>{status}</span></div>
                  <div className="muted" style={{ fontSize: 13, margin: '2px 0 4px' }}>{d.absent ? place : place + ' · ' + (e?.hours ?? 8) + ' Std.'}</div>
                  <div className="preview" style={{ color: d.absent ? 'var(--muted)' : e?.text ? 'var(--ink)' : 'var(--warnText)' }}>
                    {d.absent ? 'Kein Bericht nötig' : e?.text || (d.future ? 'Noch nicht dran' : 'Noch kein Eintrag – antippen zum Schreiben')}
                  </div>
                </div>
              </button>
              {weekend && !locked && !(d.i === 5 && profile.weekend_mode === 'regel') && (
                <button className="iconbtn" aria-label={NAMES7[d.i] + ' entfernen'} title="Tag entfernen" onClick={() => removeDay(d.day)}><Icon d={I.x} /></button>
              )}
            </div>
          );
        })}
      </div>
      {!locked && connected && (
        <button className="btn" disabled={!w.fin || busy} onClick={async () => {
          if (!confirm('KW ' + w.kw + ' an ' + (profile.ausbilder_name || 'deinen Ausbilder') + ' abgeben?\n\nDanach kannst du sie nicht mehr ändern, außer dein Ausbilder gibt sie zurück.')) return;
          setBusy(true); setErr('');
          try { await submit(); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
        }}>
          <Icon d={I.check} /> {w.status === 'zurueck' ? 'Erneut abgeben' : 'Woche abgeben'}{!w.fin ? ' (erst alle Tage fertig machen)' : ''}
        </button>
      )}
      {err && <div className="alert" role="alert">{err}</div>}
      {locked && <div className="row wrap"><button className="btn ghost small" onClick={() => go('#/druck/woche/' + w.monday)}><Icon d={I.print} size={18} /> PDF</button></div>}
      {!locked && (
        <div className="row wrap">
          <button className="btn ghost small" onClick={() => go('#/druck/woche/' + w.monday)}><Icon d={I.print} size={18} /> PDF</button>
          <button className="btn ghost small" onClick={openAbsence}><Icon d={PLACE_ICON.Urlaub} size={18} /> Urlaub / Krank (Zeitraum)</button>
          {!has(sat) && <button className="btn ghost small" onClick={() => addWeekend(sat)}><Icon d={I.plus} size={18} /> Samstag</button>}
          {!has(sun) && <button className="btn ghost small" onClick={() => addWeekend(sun)}><Icon d={I.plus} size={18} /> Sonntag</button>}
        </div>
      )}
    </main>
  );
}
