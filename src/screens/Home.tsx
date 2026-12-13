import { NAMES7, SHORTS7, addDays, dow, today, trainingInfo } from '../lib/dates';
import { streak, type WeekInfo } from '../lib/model';
import type { Profile } from '../lib/types';
import { Icon, I, Ring } from '../lib/ui';
import { downloadIcs } from '../lib/ics';

const DAYIDX: Record<string, number> = { Mo: 0, Di: 1, Mi: 2, Do: 3, Fr: 4 };

function nextDeadline(tag: string): string {
  const t = today();
  const diff = (DAYIDX[tag] ?? 4) - dow(t);
  const d = addDays(t, diff >= 0 ? diff : diff + 7);
  if (d === t) return 'heute';
  if (d === addDays(t, 1)) return 'morgen';
  return 'am ' + NAMES7[dow(d)];
}

export default function Home({ profile, weeks, go }: { profile: Profile; weeks: WeekInfo[]; go: (h: string) => void }) {
  const t = profile.start_date && profile.duration_months ? trainingInfo(profile.start_date, profile.duration_months) : null;
  const doneWeeks = weeks.filter((w) => w.fin).length;
  const openWeeks = weeks.filter((w) => w.open > 0);
  const st = streak(weeks);
  const td = today();
  // "Heute eintragen": heute, wenn Werktag und offen – sonst ältester offener Tag
  const cur = weeks[weeks.length - 1];
  const todayInfo = cur?.days.find((d) => d.day === td);
  const firstOpen = openWeeks.length ? openWeeks[openWeeks.length - 1].days.find((d) => !d.done && !d.future) : undefined;
  const target = todayInfo && !todayInfo.done ? todayInfo : firstOpen ?? todayInfo;
  const label = target?.day === td ? 'Heute eintragen' : target ? SHORTS7[target.i] + ' ' + target.day.slice(8, 10) + '.' + target.day.slice(5, 7) + '. eintragen' : null;

  return (
    <main className="page">
      <section className="hero">
        <div className="row" style={{ gap: 20 }}>
          <Ring value={doneWeeks} total={weeks.length} />
          <div>
            <h1>Hallo {profile.first_name}!</h1>
            <div className="sub">{t ? t.yearRange : ''}{profile.betrieb ? ' · ' + profile.betrieb : ''}</div>
            {st >= 2 && <div className="sub" style={{ color: '#fff', fontWeight: 600, marginTop: 6 }}>🔥 {st} Wochen am Stück vollständig</div>}
          </div>
        </div>
        {target && label && <button className="btn" onClick={() => go('#/tag/' + target.day)}><Icon d={I.pen} /> {label}</button>}
      </section>

      <div className="grid2">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2>Noch offen</h2>
          {openWeeks.length === 0 && <div className="muted">Alles eingetragen. Stark!</div>}
          {openWeeks.slice(-3).reverse().map((w) => (
            <button key={w.monday} className="dayrow" style={{ boxShadow: 'none', background: 'var(--soft)' }} onClick={() => go('#/woche/' + w.monday)}>
              <div className="grow"><b>KW {w.kw}</b> <span className="muted">· {w.range}</span></div>
              <span className="status st-open">{w.open === 1 ? '1 Tag' : w.open + ' Tage'} offen</span>
            </button>
          ))}
          {openWeeks.length > 3 && <div className="muted" style={{ fontSize: 14 }}>und {openWeeks.length - 3} weitere Wochen</div>}
        </section>
        <section className="card row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <div className="placeicon" style={{ background: 'var(--iconBg)', color: 'var(--iconFg)' }}><Icon d={I.bell} /></div>
          <div>
            <h2 style={{ fontSize: 18 }}>Nächste Abgabe {nextDeadline(profile.abgabe_tag)}</h2>
            <div className="muted" style={{ fontSize: 15, marginTop: 4, lineHeight: 1.45 }}>
              Abgabe jeden {NAMES7[DAYIDX[profile.abgabe_tag] ?? 4]}{profile.ausbilder_name ? ' bei ' + profile.ausbilder_name : ''}.
            </div>
            <button className="btn ghost small" style={{ marginTop: 10 }} onClick={() => downloadIcs(profile.abgabe_tag)}>
              <Icon d={I.bell} size={18} /> Wöchentliche Erinnerung in den Kalender
            </button>
            <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>Erinnert dich jeden {NAMES7[((DAYIDX[profile.abgabe_tag] ?? 4) + 6) % 7]} um 17 Uhr, einen Tag vor der Abgabe.</div>
          </div>
        </section>
      </div>

      <button className="dayrow" onClick={() => go('#/export')}>
        <div className="placeicon" style={{ background: 'var(--iconBg)', color: 'var(--iconFg)' }}><Icon d={I.print} /></div>
        <div className="grow"><b>Abgabe und Export</b><div className="muted" style={{ fontSize: 14 }}>Wochen-, Monats- und Gesamt-PDF</div></div>
        <Icon d={I.right} />
      </button>

      <div className="row between"><h2>Alle Wochen</h2><span className="muted" style={{ fontSize: 15 }}>{doneWeeks} von {weeks.length} fertig</span></div>
      <div className="weeks">
        {weeks.slice().reverse().map((w) => <WeekCard key={w.monday} w={w} onOpen={() => go('#/woche/' + w.monday)} />)}
      </div>
    </main>
  );
}

function WeekCard({ w, onOpen }: { w: WeekInfo; onOpen: () => void }) {
  const st = w.status === 'abgegeben' ? ['Abgegeben', 'st-lock'] : w.status === 'bestaetigt' ? ['Bestätigt', 'st-done'] : w.fin ? ['Fertig', 'st-done'] : w.open === 0 ? ['läuft', 'st-abs'] : [w.doneCount + '/' + w.dueCount, 'st-open'];
  return (
    <button className="weekcard" onClick={onOpen} aria-label={'KW ' + w.kw + ' öffnen'}>
      <div className="row between" style={{ width: '100%' }}>
        <div><div className="kw">KW {w.kw}</div><div className="muted" style={{ fontSize: 14 }}>{w.range}</div></div>
        <span className={'status ' + st[1]}>{st[0]}</span>
      </div>
      <div className="site">{w.site || 'Noch keine Baustelle eingetragen'}</div>
      <div className="dots" aria-hidden="true">
        {w.days.map((d) => <span key={d.day} className={'dot' + (d.absent ? ' abs' : d.done ? ' done' : d.future ? ' future' : '')} />)}
      </div>
    </button>
  );
}
