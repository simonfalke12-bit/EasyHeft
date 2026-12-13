import { useCallback, useEffect, useMemo, useState } from 'react';
import { addDays, dow, mondayOf, today } from './lib/dates';
import { allWeeks, daysOfWeek, isLocked, weekInfo, type Data } from './lib/model';
import { store, type User } from './lib/store';
import { ABSENT, isDone, type DayEntry, type Profile } from './lib/types';
import { Icon, I } from './lib/ui';
import Auth, { NewPassword } from './screens/Auth';
import { Datenschutz, Impressum, LegalLinks } from './screens/Legal';
import Setup from './screens/Setup';
import Home from './screens/Home';
import WeekView from './screens/WeekView';
import DayView from './screens/DayView';
import AbsenceSheet from './screens/AbsenceSheet';
import Export from './screens/Export';
import Print from './screens/Print';
import Trainer from './screens/Trainer';
import Landing from './screens/Landing';
import { celebrate } from './lib/fx';

const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

type Theme = 'light' | 'dark';
function useHash() {
  const [h, setH] = useState(location.hash || '#/');
  useEffect(() => { const f = () => { setH(location.hash || '#/'); window.scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return h;
}
const go = (h: string) => { if (location.hash !== h) location.hash = h; };

export default function App() {
  const [theme, setThemeS] = useState<Theme>(() => (localStorage.getItem('easyheft-theme') as Theme) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const setTheme = (t: Theme) => { setThemeS(t); localStorage.setItem('easyheft-theme', t); };
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [data, setData] = useState<Data>({ weeks: {}, entries: {} });
  const [loadErr, setLoadErr] = useState('');
  const [toast, setToast] = useState('');
  const [okfx, setOkfx] = useState('');
  useEffect(() => {
    let t: number | undefined;
    const on = (e: Event) => { setOkfx((e as CustomEvent<string>).detail); window.clearTimeout(t); t = window.setTimeout(() => setOkfx(''), 1600); };
    window.addEventListener('eh-celebrate', on);
    return () => { window.removeEventListener('eh-celebrate', on); window.clearTimeout(t); };
  }, []);
  const [absence, setAbsence] = useState<string | null>(null);
  const [pending, setPending] = useState(store.pending());
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    addEventListener('online', on); addEventListener('offline', off);
    const un = store.onPending(setPending);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); un(); };
  }, []);
  const hash = useHash();

  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    store.currentUser().then(setUser);
    const a = store.onAuth((u) => setUser(u));
    const r = store.onRecovery(() => { setRecovery(true); history.replaceState(null, '', location.pathname + '#/'); });
    return () => { a(); r(); };
  }, []);

  const load = useCallback(async () => {
    setLoadErr('');
    try {
      const p = await store.getProfile();
      setProfile(p);
      const all = await store.loadAll();
      setData({ weeks: Object.fromEntries(all.weeks.map((w) => [w.week_start, w])), entries: Object.fromEntries(all.entries.map((e) => [e.day, e])) });
    } catch (x) { setLoadErr((x as Error).message); }
  }, []);
  useEffect(() => { if (user) load(); else { setProfile(null); setData({ weeks: {}, entries: {} }); } }, [user, load]);

  // Nach dem Anmelden nicht auf der Anmelde-Adresse stehen bleiben
  useEffect(() => { if (user && /^#\/(anmelden|registrieren)/.test(hash)) go('#/'); }, [user, hash]);

  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(''), 1800); };
  const weeks = useMemo(() => (profile?.setup_done ? allWeeks(profile, data) : []), [profile, data]);

  const saveEntry = async (e: DayEntry) => {
    await store.saveEntry(e);
    setData((d) => ({ ...d, entries: { ...d.entries, [e.day]: e } }));
  };
  const removeDay = async (day: string) => {
    await store.deleteEntry(day);
    setData((d) => { const entries = { ...d.entries }; delete entries[day]; return { ...d, entries }; });
  };
  const saveAbsence = async (type: DayEntry['place'], from: string, to: string) => {
    const es: DayEntry[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (dow(d) >= 5) continue;
      if (isLocked(data.weeks[mondayOf(d)]?.status ?? 'entwurf')) continue;
      es.push({ day: d, place: type, hours: 0, text: '', notes: data.entries[d]?.notes ?? '' });
    }
    await store.saveEntries(es);
    setData((dd) => ({ ...dd, entries: { ...dd.entries, ...Object.fromEntries(es.map((e) => [e.day, e])) } }));
    flash(es.length + (es.length === 1 ? ' Tag' : ' Tage') + ' als ' + type + ' eingetragen');
    return es.length;
  };
  const submitWeeks = async (mondays: string[]) => {
    const n = await store.submitWeeks(mondays);
    setData((d) => ({ ...d, weeks: { ...d.weeks, ...Object.fromEntries(mondays.map((m) => [m, { ...(d.weeks[m] ?? { week_start: m, site: '', feedback: null }), status: 'abgegeben' as const, submitted_at: new Date().toISOString() }])) } }));
    celebrate(n === 1 ? '1 Woche abgegeben' : n + ' Wochen abgegeben');
  };
  const connect = async (code: string) => { const name = await store.connectTrainer(code); await load(); flash('Verbunden mit ' + name); };
  const disconnect = async () => { await store.disconnectTrainer(); await load(); flash('Verbindung getrennt'); };
  const saveSite = async (monday: string, site: string) => {
    const w = data.weeks[monday] ?? { week_start: monday, site: '', status: 'entwurf' as const, feedback: null };
    await store.saveWeek({ ...w, site });
    setData((d) => ({ ...d, weeks: { ...d.weeks, [monday]: { ...w, site } } }));
    flash('Baustelle gespeichert');
  };

  const cls = theme === 'dark' ? 'd' : 'l';
  const name = profile ? (profile.first_name + ' ' + profile.last_name).trim() : '';
  const initials = profile ? ((profile.first_name[0] ?? '') + (profile.last_name[0] ?? '')).toUpperCase() : '';

  let body;
  let landing = false;
  if (hash === '#/impressum') body = <Impressum />;
  else if (hash === '#/datenschutz') body = <Datenschutz />;
  else if (recovery && user) body = <NewPassword onDone={() => { setRecovery(false); flash('Neues Passwort gespeichert'); go('#/'); }} />;
  else if (user === undefined) body = <div className="center muted">Lädt …</div>;
  else if (!user) {
    const a = hash.match(/^#\/(anmelden|registrieren)(\/ausbilder)?$/);
    if (a) body = <Auth key={hash} theme={theme} setTheme={setTheme} mode0={a[1] === 'anmelden' ? 'login' : 'register'} role0={a[2] ? 'ausbilder' : 'azubi'} back />;
    else if (standalone()) body = <Auth theme={theme} setTheme={setTheme} mode0="login" />;
    else { body = <Landing />; landing = true; }
  }
  else if (loadErr) body = <div className="center"><div className="authbox"><div className="alert">{loadErr}</div><button className="btn" onClick={load}>Nochmal versuchen</button></div></div>;
  else if (!profile) body = <div className="center muted">Lädt …</div>;
  else if (profile.role === 'ausbilder') body = <Trainer profile={profile} hash={hash} go={go} flash={flash} reloadProfile={async () => setProfile(await store.getProfile())} />;
  else if (!profile.setup_done) body = <Setup profile={profile} onDone={async (p) => { await store.saveProfile(p); setProfile({ ...profile, ...p }); go('#/'); }} />;
  else {
    const m = hash.match(/^#\/(woche|tag)\/(\d{4}-\d{2}-\d{2})$/);
    const pm = hash.match(/^#\/druck\/(woche|monat|gesamt)(?:\/([\d-]+))?$/);
    if (hash === '#/export') body = <Export weeks={weeks} go={go} />;
    else if (pm) body = <Print kind={pm[1] === 'woche' ? { k: 'woche', monday: pm[2] } : pm[1] === 'monat' ? { k: 'monat', ym: pm[2] } : { k: 'gesamt' }} profile={profile} weeks={weeks} data={data} go={go} />;
    else if (m && m[1] === 'woche') {
      const monday = mondayOf(m[2]);
      const idx = weeks.findIndex((w) => w.monday === monday);
      const w = idx >= 0 ? weeks[idx] : weekInfo(monday, profile, data);
      body = <WeekView w={w} profile={profile} prev={weeks[idx - 1]?.monday} next={weeks[idx + 1]?.monday} go={go}
        saveSite={(s) => saveSite(monday, s)} openAbsence={() => setAbsence(monday)}
        addWeekend={async (day) => { await saveEntry({ day, place: 'Betrieb', hours: 8, text: '', notes: '' }); go('#/tag/' + day); }}
        removeDay={removeDay} submit={() => submitWeeks([monday])} />;
    } else if (m && m[1] === 'tag') {
      const day = m[2];
      const monday = mondayOf(day);
      // Alle Tage aller Wochen in Reihenfolge, für ‹ › und "Wie gestern"
      const flat = weeks.flatMap((w) => w.days.map((d) => d.day));
      const i = flat.indexOf(day);
      const lastDone = flat.slice(0, i < 0 ? 0 : i).reverse().map((d) => data.entries[d]).find((e) => e && isDone(e) && !ABSENT.includes(e.place));
      const locked = isLocked(data.weeks[monday]?.status ?? 'entwurf');
      body = <DayView day={day} beruf={profile.beruf ?? ''} entry={data.entries[day]} locked={locked} prevDay={flat[i - 1]} nextDay={flat[i + 1]} lastDone={lastDone} go={go} save={saveEntry}
        onSaved={(d) => {
          flash('Gespeichert');
          const wd = daysOfWeek(monday, profile, { ...data.entries });
          const nextOpen = wd.find((x) => x > d && !isDone(data.entries[x]) && x <= today());
          go(nextOpen ? '#/tag/' + nextOpen : '#/woche/' + monday);
        }} />;
    } else body = <Home profile={profile} weeks={weeks} go={go} submit={submitWeeks} connect={connect} disconnect={disconnect} />;
  }

  return (
    <div className={'app ' + cls}>
      {store.local && <div className="banner">Testmodus: Daten werden nur auf diesem Gerät gespeichert.</div>}
      {!store.local && (!online || pending > 0) && (
        <div className="banner" role="status">{!online ? 'Offline: Du kannst weiterschreiben. ' : ''}{pending > 0 ? (pending === 1 ? '1 Änderung wird' : pending + ' Änderungen werden') + ' gespeichert, sobald wieder Internet da ist.' : 'Alles ist gespeichert.'}</div>
      )}
      <header className={landing ? 'top lp-top' : 'top'}>
        <button className="logo" onClick={() => go('#/')} aria-label="EasyHeft Startseite">
          <span className="mark"><Icon d={I.book} size={20} stroke="#2F5BEA" /></span>
          <span><b>Easy</b>Heft</span>
        </button>
        <div className="topright">
          <button className="roundbtn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Helle Darstellung' : 'Dunkle Darstellung'}>
            <Icon d={theme === 'dark' ? I.sun : I.moon} size={20} />
          </button>
          {user === null && !/^#\/(anmelden|registrieren)/.test(hash) && <a className="topbtn" href="#/anmelden">Anmelden</a>}
          {user && profile && <>
            {name && <div className="who"><div>{name}</div><div>{profile.role === 'ausbilder' ? 'Ausbilder/in' : profile.beruf}</div></div>}
            <button className="avatar" title="Abmelden" aria-label="Abmelden" onClick={() => { if (confirm('Abmelden?')) { store.signOut(); go('#/'); } }}>{initials || <Icon d={I.logout} size={18} />}</button>
          </>}
        </div>
      </header>
      {body}
      {user && !hash.startsWith('#/druck') && <LegalLinks />}
      {absence && <AbsenceSheet from0={absence} onClose={() => setAbsence(null)} onSave={saveAbsence} />}
      {toast && <div className="toast" role="status">{toast}</div>}
      {okfx && <div className="okfx" role="status"><div className="okfx-box"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg><span>{okfx}</span></div></div>}
    </div>
  );
}
