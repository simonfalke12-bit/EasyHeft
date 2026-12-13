// Ausbilder-Bereich: Code zum Verbinden, Abgaberegel des Betriebs, Eingang mit Abgaben, Bestätigen oder Zurückgeben.
// Der Ausbilder sieht nur, was ein Azubi aktiv abgegeben hat (kein Live-Einblick in Entwürfe).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NAMES7, fmtShort } from '../lib/dates';
import { RHYTHM, fmtStamp, weekInfo, type Data, type WeekInfo } from '../lib/model';
import { store } from '../lib/store';
import type { Profile, TrainerData } from '../lib/types';
import { Icon, I, PlaceIcon } from '../lib/ui';
import { celebrate } from '../lib/fx';

const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
const fullName = (p: Profile) => (p.first_name + ' ' + p.last_name).trim() || 'Ohne Namen';

interface Props { profile: Profile; hash: string; go: (h: string) => void; flash: (t: string) => void; reloadProfile: () => Promise<void>; }

export default function Trainer({ profile, hash, go, flash, reloadProfile }: Props) {
  const [td, setTd] = useState<TrainerData | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    setErr('');
    try { setTd(await store.trainerData()); } catch (x) { setErr((x as Error).message); }
  }, []);
  useEffect(() => { if (profile.setup_done) load(); }, [profile.setup_done, load]);
  // Beim Zurückkehren in die App neu laden (neue Abgaben)
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible' && profile.setup_done) load(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [load, profile.setup_done]);

  // Pro Azubi: Daten im selben Format wie beim Azubi, damit Wochen gleich berechnet werden
  const per = useMemo(() => {
    const m = new Map<string, { p: Profile; data: Data; weeks: WeekInfo[] }>();
    if (!td) return m;
    for (const p of td.azubis) {
      const data: Data = {
        weeks: Object.fromEntries(td.weeks.filter((w) => w.user_id === p.id).map((w) => [w.week_start, w])),
        entries: Object.fromEntries(td.entries.filter((e) => e.user_id === p.id).map((e) => [e.day, e])),
      };
      const weeks = Object.keys(data.weeks).sort().map((mo) => weekInfo(mo, p, data));
      m.set(p.id, { p, data, weeks });
    }
    return m;
  }, [td]);

  if (!profile.setup_done) return <TrainerSetup profile={profile} onDone={reloadProfile} />;
  if (err) return <main className="page"><div className="alert">{err}</div><button className="btn" onClick={load}>Nochmal versuchen</button></main>;
  if (!td) return <div className="center muted">Lädt …</div>;

  const rm = hash.match(/^#\/pruefen\/([^/]+)\/(\d{4}-\d{2}-\d{2})$/);
  const am = hash.match(/^#\/azubi\/([^/]+)$/);
  if (rm && per.get(rm[1])) {
    const a = per.get(rm[1])!;
    const w = a.weeks.find((x) => x.monday === rm[2]);
    if (w) return <Review a={a.p} w={w} go={go} onDone={async (ok) => { if (ok) celebrate('Woche bestätigt'); else flash('Zurückgegeben'); await load(); go(nextInbox(per, rm[1], rm[2])); }} />;
  }
  if (am && per.get(am[1])) { const a = per.get(am[1])!; return <AzubiWeeks a={a.p} weeks={a.weeks} go={go} />; }
  return <TrainerHome profile={profile} per={per} go={go} flash={flash} reloadProfile={reloadProfile} reload={load} />;
}

function inbox(per: Map<string, { p: Profile; weeks: WeekInfo[] }>) {
  return [...per.values()].flatMap(({ p, weeks }) => weeks.filter((w) => w.status === 'abgegeben').map((w) => ({ p, w })))
    .sort((x, y) => (x.w.submittedAt ?? '').localeCompare(y.w.submittedAt ?? '') || x.w.monday.localeCompare(y.w.monday));
}
function nextInbox(per: Map<string, { p: Profile; weeks: WeekInfo[] }>, uid: string, monday: string) {
  const n = inbox(per).find((x) => !(x.p.id === uid && x.w.monday === monday));
  return n ? '#/pruefen/' + n.p.id + '/' + n.w.monday : '#/';
}

function TrainerSetup({ profile, onDone }: { profile: Profile; onDone: () => Promise<void> }) {
  const [f, setF] = useState({ first: profile.first_name, last: profile.last_name, betrieb: profile.betrieb ?? '' });
  const [showErr, setShowErr] = useState(false);
  const [saveErr, setSaveErr] = useState('');
  const missing = !f.first.trim() || !f.last.trim() || !f.betrieb.trim();
  const bad = (v: string) => (showErr && !v.trim() ? 'bad' : '');
  return (
    <main className="page" style={{ maxWidth: 640 }}>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h1>Ausbilder-Konto einrichten</h1>
        <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>Dein Name steht später bei jeder Bestätigung und im PDF deiner Azubis.</p>
        <div className="grid2">
          <label className="field">Vorname<input className={bad(f.first)} autoComplete="given-name" value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} /></label>
          <label className="field">Nachname<input className={bad(f.last)} autoComplete="family-name" value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} /></label>
        </div>
        <label className="field">Ausbildungsbetrieb<input className={bad(f.betrieb)} placeholder="z. B. Müller Tiefbau GmbH" value={f.betrieb} onChange={(e) => setF({ ...f, betrieb: e.target.value })} /></label>
        {showErr && missing && <div className="alert" role="alert">Bitte Vorname, Nachname und Betrieb ausfüllen.</div>}
        {saveErr && <div className="alert" role="alert">{saveErr}</div>}
        <button className="btn" onClick={async () => {
          if (missing) { setShowErr(true); return; }
          try { await store.saveProfile({ first_name: f.first.trim(), last_name: f.last.trim(), betrieb: f.betrieb.trim(), setup_done: true }); await onDone(); }
          catch (x) { setSaveErr((x as Error).message); }
        }}>Fertig</button>
      </section>
    </main>
  );
}

function TrainerHome({ profile, per, go, flash, reloadProfile, reload }: {
  profile: Profile; per: Map<string, { p: Profile; weeks: WeekInfo[] }>; go: (h: string) => void; flash: (t: string) => void; reloadProfile: () => Promise<void>; reload: () => Promise<void>;
}) {
  const [code, setCode] = useState(profile.invite_code ?? '');
  const [codeErr, setCodeErr] = useState('');
  const [tag, setTag] = useState(profile.abgabe_tag || 'Fr');
  const [rh, setRh] = useState(profile.abgabe_rhythmus_wochen || 1);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!profile.invite_code) store.inviteCode().then(setCode).catch((x) => setCodeErr((x as Error).message)); }, [profile.invite_code]);
  const items = inbox(per);
  const azubis = [...per.values()].sort((a, b) => fullName(a.p).localeCompare(fullName(b.p)));
  const ruleChanged = tag !== profile.abgabe_tag || rh !== profile.abgabe_rhythmus_wochen;

  return (
    <main className="page">
      <section className="hero">
        <div>
          <h1>Hallo {profile.first_name}!</h1>
          <div className="sub">{profile.betrieb} · {azubis.length === 1 ? '1 Azubi' : azubis.length + ' Azubis'} verbunden</div>
          <div className="sub" style={{ color: '#fff', fontWeight: 600, marginTop: 6 }}>{items.length === 0 ? 'Keine offenen Abgaben' : items.length === 1 ? '1 Abgabe wartet auf dich' : items.length + ' Abgaben warten auf dich'}</div>
        </div>
        {items[0] && <button className="btn" onClick={() => go('#/pruefen/' + items[0].p.id + '/' + items[0].w.monday)}><Icon d={I.check} /> Jetzt prüfen</button>}
      </section>

      <div className="row between"><h2>Eingang</h2><button className="btn ghost small" onClick={() => reload().then(() => flash('Aktualisiert'))}>Aktualisieren</button></div>
      {items.length === 0 && <div className="card muted">Hier erscheinen die Wochen, die deine Azubis abgeben. Du siehst nur Abgegebenes, keine Entwürfe.</div>}
      <div className="daylist">
        {items.map(({ p, w }) => (
          <button key={p.id + w.monday} className="dayrow" onClick={() => go('#/pruefen/' + p.id + '/' + w.monday)}>
            <div className="placeicon" style={{ background: 'var(--iconBg)', color: 'var(--iconFg)' }}><Icon d={I.book} /></div>
            <div className="grow">
              <div className="row between"><b>{fullName(p)} · KW {w.kw}</b><span className="status st-open">wartet</span></div>
              <div className="muted" style={{ fontSize: 14 }}>{w.range} · {w.hours} Std.{w.submittedAt ? ' · abgegeben am ' + fmtStamp(w.submittedAt) : ''}</div>
            </div>
            <Icon d={I.right} />
          </button>
        ))}
      </div>

      <div className="grid2">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 style={{ fontSize: 18 }}>Azubis verbinden</h2>
          <div className="muted" style={{ fontSize: 15, lineHeight: 1.45 }}>Gib diesen Code deinen Azubis. Sie tippen ihn einmal in ihrem EasyHeft ein und können dir dann ihre Wochen abgeben.</div>
          {codeErr ? <div className="alert">{codeErr}</div> : <div className="codebig" aria-label="Dein Code">{code || '······'}</div>}
          {code && <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => navigator.clipboard?.writeText(code).then(() => flash('Code kopiert'), () => flash('Kopieren ging nicht'))}><Icon d={I.copy} size={18} /> Code kopieren</button>}
        </section>
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: 18 }}>Abgaberegel des Betriebs</h2>
          <div className="muted" style={{ fontSize: 14 }}>Gilt für alle verbundenen Azubis.</div>
          <div className="chips" role="group" aria-label="Abgabetag">{TAGE.map((t) => <button key={t} type="button" className={'chip' + (tag === t ? ' on' : '')} aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}</div>
          <div className="chips" role="group" aria-label="Rhythmus">{[1, 2, 3, 4].map((n) => <button key={n} type="button" className={'chip' + (rh === n ? ' on' : '')} aria-pressed={rh === n} onClick={() => setRh(n)}>{RHYTHM(n)}</button>)}</div>
          <button className="btn small" style={{ alignSelf: 'flex-start' }} disabled={!ruleChanged || busy} onClick={async () => {
            setBusy(true);
            try { await store.setRhythm(tag, rh); await reloadProfile(); flash('Abgaberegel gespeichert'); } catch (x) { flash((x as Error).message); } finally { setBusy(false); }
          }}>Speichern</button>
        </section>
      </div>

      <h2>Deine Azubis</h2>
      {azubis.length === 0 && <div className="card muted">Noch niemand verbunden. Gib deinen Code weiter.</div>}
      <div className="weeks">
        {azubis.map(({ p, weeks }) => {
          const wait = weeks.filter((w) => w.status === 'abgegeben').length, ok = weeks.filter((w) => w.status === 'bestaetigt').length, back = weeks.filter((w) => w.status === 'zurueck').length;
          return (
            <button key={p.id} className="weekcard" onClick={() => go('#/azubi/' + p.id)}>
              <div className="row between" style={{ width: '100%' }}>
                <div><div className="kw" style={{ fontSize: 20 }}>{fullName(p)}</div><div className="muted" style={{ fontSize: 14 }}>{p.beruf}</div></div>
                {wait > 0 && <span className="status st-open">{wait} wartet</span>}
              </div>
              <div className="muted" style={{ fontSize: 14 }}>{ok} bestätigt{back ? ' · ' + back + ' zurückgegeben' : ''}</div>
            </button>
          );
        })}
      </div>
    </main>
  );
}

function AzubiWeeks({ a, weeks, go }: { a: Profile; weeks: WeekInfo[]; go: (h: string) => void }) {
  const label = (w: WeekInfo) => w.status === 'abgegeben' ? ['wartet', 'st-open'] : w.status === 'bestaetigt' ? ['bestätigt', 'st-done'] : ['zurückgegeben', 'st-abs'];
  return (
    <main className="page">
      <div className="navhead">
        <button className="iconbtn" aria-label="Zurück" onClick={() => go('#/')}><Icon d={I.left} /></button>
        <div className="title"><h1>{fullName(a)}</h1><div className="muted">{a.beruf}{a.betrieb ? ' · ' + a.betrieb : ''}</div></div>
      </div>
      {weeks.length === 0 && <div className="card muted">Noch keine Abgaben.</div>}
      <div className="daylist">
        {weeks.slice().reverse().map((w) => {
          const [t, c] = label(w);
          return (
            <button key={w.monday} className="dayrow" onClick={() => go('#/pruefen/' + a.id + '/' + w.monday)}>
              <div className="grow">
                <div className="row between"><b>KW {w.kw} · {w.range}</b><span className={'status ' + c}>{t}</span></div>
                <div className="muted" style={{ fontSize: 14 }}>{w.status === 'zurueck' ? 'Rückmeldung: ' + (w.feedback ?? '') : w.status === 'bestaetigt' ? 'am ' + fmtStamp(w.reviewedAt) : 'abgegeben am ' + fmtStamp(w.submittedAt)}</div>
              </div>
              <Icon d={I.right} />
            </button>
          );
        })}
      </div>
    </main>
  );
}

function Review({ a, w, go, onDone }: { a: Profile; w: WeekInfo; go: (h: string) => void; onDone: (ok: boolean) => Promise<void> }) {
  const [fb, setFb] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setFb(''); setErr(''); }, [w.monday, a.id]);
  const act = async (ok: boolean) => {
    if (!ok && !fb.trim()) { setErr('Bitte schreib kurz dazu, was geändert werden soll.'); return; }
    setBusy(true); setErr('');
    try { await store.reviewWeek(a.id, w.monday, ok, ok ? '' : fb); await onDone(ok); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <main className="page">
      <div className="navhead">
        <button className="iconbtn" aria-label="Zurück" onClick={() => go('#/')}><Icon d={I.left} /></button>
        <div className="title"><h1>{fullName(a)} · KW {w.kw}</h1><div className="muted">{w.range} · Woche {w.nr} der Ausbildung · {w.hours} Std.</div></div>
      </div>
      {w.site && <div className="card" style={{ padding: 14 }}><span className="muted">Baustelle / Einsatzort:</span> <b>{w.site}</b></div>}
      {w.status === 'bestaetigt' && <div className="okbar row"><Icon d={I.check} size={18} /> Bestätigt{w.reviewedBy ? ' von ' + w.reviewedBy : ''} am {fmtStamp(w.reviewedAt)}.</div>}
      {w.status === 'zurueck' && <div className="lockbar">Zurückgegeben am {fmtStamp(w.reviewedAt)}: „{w.feedback}“. {a.first_name} überarbeitet die Woche gerade, deshalb ist der Inhalt bis zur neuen Abgabe nicht sichtbar.</div>}
      {w.status !== 'zurueck' && (
        <div className="daylist">
          {w.days.map((d) => (
            <div key={d.day} className="readday">
              <PlaceIcon place={d.entry?.place ?? 'Betrieb'} />
              <div className="grow">
                <div className="row between"><b>{NAMES7[d.i]} {fmtShort(d.day)}</b><span className="muted" style={{ fontSize: 14 }}>{d.absent ? d.entry?.place : (d.entry?.place ?? 'Betrieb') + ' · ' + (d.entry?.hours ?? 0) + ' Std.'}</span></div>
                <div className="txt">{d.absent ? <span className="muted">{d.entry?.place}, kein Bericht nötig</span> : d.entry?.text || <i className="muted">(leer)</i>}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {w.status === 'abgegeben' && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn" disabled={busy} onClick={() => act(true)}><Icon d={I.check} /> Woche bestätigen</button>
          <div className="muted" style={{ fontSize: 14 }}>Mit deinem Namen und dem heutigen Datum. Das steht dann auch im PDF.</div>
          <label className="field" style={{ marginTop: 8 }}>Oder mit Rückmeldung zurückgeben
            <textarea className="fb" value={fb} onChange={(e) => setFb(e.target.value)} placeholder="z. B. Bitte Dienstag genauer beschreiben: Welche Maschinen, welches Material?" />
          </label>
          <button className="btn ghost" disabled={busy} onClick={() => act(false)}>Zurückgeben</button>
          {err && <div className="alert" role="alert">{err}</div>}
        </section>
      )}
    </main>
  );
}
