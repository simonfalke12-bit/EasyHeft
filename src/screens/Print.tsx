// Druckansicht = PDF: Über "Drucken / Als PDF sichern" wird daraus eine PDF-Datei (iPad: Teilen → Drucken → PDF).
import { MONTHS_LONG, NAMES7, fmtNum, today, trainingInfo } from '../lib/dates';
import { fmtStamp, lehrjahrAt, type Data, type WeekInfo } from '../lib/model';
import { useState } from 'react';
import type { Profile } from '../lib/types';
import { Icon, I } from '../lib/ui';

type Kind = { k: 'woche'; monday: string } | { k: 'monat'; ym: string } | { k: 'gesamt' };

export default function Print({ kind, profile, weeks, data, go }: { kind: Kind; profile: Profile; weeks: WeekInfo[]; data: Data; go: (h: string) => void }) {
  void data;
  const list = kind.k === 'woche' ? weeks.filter((w) => w.monday === kind.monday)
    : kind.k === 'monat' ? weeks.filter((w) => (w.days[0]?.day ?? w.monday).startsWith(kind.ym))
    : weeks;
  const title = kind.k === 'woche' ? 'Ausbildungsnachweis KW ' + (list[0]?.kw ?? '')
    : kind.k === 'monat' ? 'Ausbildungsnachweise ' + MONTHS_LONG[Number(kind.ym.slice(5)) - 1] + ' ' + kind.ym.slice(0, 4)
    : 'Ausbildungsnachweise – Gesamtübersicht';
  const t = profile.start_date && profile.duration_months ? trainingInfo(profile.start_date, profile.duration_months) : null;
  const name = profile.first_name + ' ' + profile.last_name;
  const openCount = list.filter((w) => w.open > 0).length;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  return (
    <main className="page printpage">
      <div className="navhead noprint">
        <button className="iconbtn" aria-label="Zurück" onClick={() => history.back()}><Icon d={I.left} /></button>
        <div className="title"><h1>{title}</h1><div className="muted">{list.length} {list.length === 1 ? 'Woche' : 'Wochen'} · Vorschau</div></div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn" disabled={busy || !list.length} onClick={async () => {
            setBusy(true); setErr('');
            try { const { makePdf } = await import('../lib/pdf'); await makePdf({ title, cover: kind.k === 'gesamt', profile, weeks: list }); }
            catch (x) { if ((x as Error).name !== 'AbortError') setErr('PDF konnte nicht erstellt werden: ' + (x as Error).message); }
            finally { setBusy(false); }
          }}><Icon d={I.print} /> {busy ? 'Wird erstellt …' : 'PDF herunterladen'}</button>
          <button className="btn ghost" onClick={() => { document.title = title + ' – ' + name; window.print(); }}>Drucken</button>
        </div>
      </div>
      {openCount > 0 && <div className="alert noprint">Achtung: {openCount === 1 ? '1 Woche ist' : openCount + ' Wochen sind'} noch nicht vollständig.</div>}
      {err && <div className="alert noprint" role="alert">{err}</div>}
      <div className="hint noprint">„PDF herunterladen“ speichert die Datei direkt. Am iPad und Handy öffnet sich das Teilen-Menü: dort „In Dateien sichern“ oder per Mail verschicken.</div>

      {kind.k === 'gesamt' && (
        <section className="sheetpaper">
          <h2 className="ph">Ausbildungsnachweise</h2>
          <table className="ptable kv"><tbody>
            <tr><th>Name</th><td>{name}</td></tr>
            <tr><th>Ausbildungsberuf</th><td>{profile.beruf}</td></tr>
            <tr><th>Ausbildungsbetrieb</th><td>{profile.betrieb}</td></tr>
            <tr><th>Ausbilder/in</th><td>{profile.ausbilder_name}</td></tr>
            <tr><th>Ausbildungszeit</th><td>{t?.period}</td></tr>
            <tr><th>Zuständige Stelle</th><td>{profile.kammer === 'IHK' ? 'Industrie- und Handelskammer' : 'Handwerkskammer'}</td></tr>
            <tr><th>Enthaltene Wochen</th><td>{list.length} (KW {list[0]?.kw} bis KW {list[list.length - 1]?.kw}), davon {list.length - openCount} vollständig</td></tr>
            <tr><th>Erstellt am</th><td>{fmtNum(today())}</td></tr>
          </tbody></table>
        </section>
      )}

      {list.map((w) => (
        <section key={w.monday} className="sheetpaper">
          <div className="phead">
            <div><b>Ausbildungsnachweis Nr. {w.nr}</b><br />Woche vom {fmtNum(w.monday)} bis {fmtNum(w.days[w.days.length - 1]?.day ?? w.monday)} (KW {w.kw})</div>
            <div style={{ textAlign: 'right' }}>{name}<br />{profile.beruf} · {t ? lehrjahrAt(profile, w.monday) + '. Ausbildungsjahr' : ''}</div>
          </div>
          {w.site && <div className="psite">Baustelle / Einsatzort: {w.site}</div>}
          <table className="ptable">
            <thead><tr><th style={{ width: '17%' }}>Tag</th><th>Ausgeführte Tätigkeiten, Unterricht, Unterweisungen</th><th style={{ width: '9%' }}>Std.</th></tr></thead>
            <tbody>
              {w.days.map((d) => (
                <tr key={d.day}>
                  <td><b>{NAMES7[d.i]}</b><br />{fmtNum(d.day).slice(0, 6)}<br /><span className="pplace">{d.entry?.place ?? 'Betrieb'}</span></td>
                  <td>{d.absent ? d.entry?.place : d.entry?.text || <i style={{ color: '#9A3412' }}>(noch offen)</i>}</td>
                  <td>{d.absent ? '–' : d.entry ? String(d.entry.hours).replace('.', ',') : ''}</td>
                </tr>
              ))}
              <tr><td colSpan={2} style={{ textAlign: 'right' }}><b>Summe</b></td><td><b>{String(w.hours).replace('.', ',')}</b></td></tr>
            </tbody>
          </table>
          <div className="psign">
            <div><div className="pline" />Datum, Unterschrift Auszubildende/r</div>
            <div>{w.status === 'bestaetigt' && <div className="psigned">✓ Digital bestätigt{w.reviewedBy ? ' von ' + w.reviewedBy : ''}{w.reviewedAt ? ' am ' + fmtStamp(w.reviewedAt) : ''} (EasyHeft)</div>}<div className="pline" />Datum, Unterschrift Ausbilder/in</div>
          </div>
        </section>
      ))}
      <div className="noprint row" style={{ justifyContent: 'center' }}><button className="btn ghost" onClick={() => go('#/export')}>Zurück zu Abgabe und Export</button></div>
    </main>
  );
}

