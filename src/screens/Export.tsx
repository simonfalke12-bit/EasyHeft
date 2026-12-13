import { MONTHS_LONG } from '../lib/dates';
import type { WeekInfo } from '../lib/model';
import { Icon, I } from '../lib/ui';

export default function Export({ weeks, go }: { weeks: WeekInfo[]; go: (h: string) => void }) {
  const months = Array.from(new Set(weeks.map((w) => (w.days[0]?.day ?? w.monday).slice(0, 7)))).sort().reverse();
  return (
    <main className="page" style={{ maxWidth: 900 }}>
      <div className="navhead">
        <button className="iconbtn" aria-label="Zur Übersicht" onClick={() => go('#/')}><Icon d={I.left} /></button>
        <div className="title"><h1>Abgabe und Export</h1><div className="muted">PDFs für Betrieb und Kammer</div></div>
      </div>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>Wochen-PDF</h2>
        <div className="muted">Ein Ausbildungsnachweis pro Woche, mit Unterschriftsfeldern.</div>
        <div className="row wrap">
          {weeks.slice(-6).reverse().map((w) => (
            <button key={w.monday} className="chip" onClick={() => go('#/druck/woche/' + w.monday)}>KW {w.kw}{w.open > 0 ? ' (offen)' : ''}</button>
          ))}
        </div>
      </section>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>Monats-PDF zum Abzeichnen</h2>
        <div className="muted">Alle Wochen eines Monats (nach Wochenbeginn) in einer Datei, z. B. für die monatliche Unterschrift.</div>
        <div className="row wrap">
          {months.map((ym) => (
            <button key={ym} className="chip" onClick={() => go('#/druck/monat/' + ym)}>{MONTHS_LONG[Number(ym.slice(5)) - 1]} {ym.slice(0, 4)}</button>
          ))}
        </div>
      </section>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2>Gesamt-PDF für die Prüfungsanmeldung</h2>
        <div className="muted">Deckblatt plus alle {weeks.length} Wochen aus der App.</div>
        <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => go('#/druck/gesamt')}><Icon d={I.print} /> Gesamt-PDF ansehen</button>
      </section>
    </main>
  );
}
