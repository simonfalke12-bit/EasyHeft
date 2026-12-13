// Datenzugriff: Supabase (echt) oder lokaler Testmodus (nur dieses Gerät)
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DayEntry, Profile, Role, TrainerData, Week } from './types';
import { withOffline } from './offline';
import { mondayOf } from './dates';

// Öffentliche Werte (dürfen im Browser stehen; Schutz läuft über die Regeln in schema.sql).
// VITE_LOCAL=1 erzwingt den Testmodus ohne Server.
const LOCAL = import.meta.env.VITE_LOCAL === '1';
const URL = LOCAL ? undefined : (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://koofpwxduumcndfgrtve.supabase.co';
const KEY = LOCAL ? undefined : (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'sb_publishable_SiFwT1bxzHWhhd56rqqalA_VccoHfze';

export interface User { id: string; email: string; }
export interface Store {
  local: boolean;
  currentUser(): Promise<User | null>;
  token(): Promise<string | null>;
  saveEntries(es: DayEntry[]): Promise<void>;
  onAuth(cb: (u: User | null) => void): () => void;
  signUp(email: string, password: string, role: Role): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  resetPassword(email: string): Promise<void>;
  updatePassword(pw: string): Promise<void>;
  onRecovery(cb: () => void): () => void;
  getProfile(): Promise<Profile | null>;
  saveProfile(p: Partial<Profile>): Promise<void>;
  loadAll(): Promise<{ weeks: Week[]; entries: DayEntry[] }>;
  saveWeek(w: Week): Promise<void>;
  saveEntry(e: DayEntry): Promise<void>;
  deleteEntry(day: string): Promise<void>;
  // Etappe 4: Ausbilder
  inviteCode(): Promise<string>;
  connectTrainer(code: string): Promise<string>;
  disconnectTrainer(): Promise<void>;
  submitWeeks(mondays: string[]): Promise<number>;
  reviewWeek(azubi: string, monday: string, ok: boolean, feedback: string): Promise<void>;
  setRhythm(tag: string, weeks: number): Promise<void>;
  trainerData(): Promise<TrainerData>;
}

const DEFAULT_PROFILE: Omit<Profile, 'id' | 'role'> = {
  first_name: '', last_name: '', beruf: null, start_date: null, duration_months: 36, write_from: null,
  weekend_mode: 'nie', betrieb: null, kammer: 'HWK', ausbilder_name: null, ausbilder_email: null,
  abgabe_tag: 'Fr', abgabe_rhythmus_wochen: 1, trainer_id: null, setup_done: false, invite_code: null,
};
const WEEK_COLS = 'week_start,site,status,feedback,submitted_at,reviewed_at,reviewed_by_name';

function germanError(msg: string): string {
  if (/Invalid login credentials/i.test(msg)) return 'E-Mail oder Passwort stimmt nicht.';
  if (/already registered|already been registered/i.test(msg)) return 'Für diese E-Mail gibt es schon ein Konto. Bitte anmelden.';
  if (/Password should be at least/i.test(msg)) return 'Das Passwort muss mindestens 6 Zeichen haben.';
  if (/Email not confirmed/i.test(msg)) return 'Die E-Mail ist noch nicht bestätigt.';
  if (/New password should be different/i.test(msg)) return 'Das neue Passwort muss sich vom alten unterscheiden.';
  if (/rate limit/i.test(msg)) return 'Zu viele Versuche. Bitte kurz warten.';
  if (/Could not find the function|schema cache/i.test(msg)) return 'Der Ausbilder-Teil ist auf dem Server noch nicht eingerichtet (etappe4.sql fehlt).';
  if (/row-level security|violates/i.test(msg)) return 'Diese Woche ist abgegeben und kann nicht mehr geändert werden.';
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Keine Verbindung zum Internet.';
  return msg;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function check<R extends { data: any; error: { message: string } | null }>(p: PromiseLike<R>): Promise<NonNullable<R['data']>> {
  const { data, error } = await p;
  if (error) throw new Error(germanError(error.message));
  return data;
}

function supabaseStore(sb: SupabaseClient): Store {
  const uid = async () => {
    const { data } = await sb.auth.getSession();
    if (!data.session) throw new Error('Nicht angemeldet.');
    return data.session.user.id;
  };
  return {
    local: false,
    async currentUser() {
      const { data } = await sb.auth.getSession();
      const u = data.session?.user;
      return u ? { id: u.id, email: u.email ?? '' } : null;
    },
    async token() { const { data } = await sb.auth.getSession(); return data.session?.access_token ?? null; },
    async saveEntries(es) {
      if (!es.length) return;
      const id = await uid();
      const now = new Date().toISOString();
      await check(sb.from('day_entries').upsert(es.map((e) => ({ ...e, user_id: id, updated_at: now }))));
    },
    onAuth(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s?.user ? { id: s.user.id, email: s.user.email ?? '' } : null));
      return () => data.subscription.unsubscribe();
    },
    async signUp(email, password, role) {
      const data = await check(sb.auth.signUp({ email, password, options: { data: { role } } }));
      if (!data.session) throw new Error('Konto angelegt. Bitte bestätige zuerst den Link in deiner E-Mail und melde dich dann an.');
    },
    async signIn(email, password) { await check(sb.auth.signInWithPassword({ email, password })); },
    async signOut() { await sb.auth.signOut(); },
    async resetPassword(email) {
      await check(sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/' }));
    },
    async updatePassword(password) { await check(sb.auth.updateUser({ password })); },
    onRecovery(cb) {
      const { data } = sb.auth.onAuthStateChange((e) => { if (e === 'PASSWORD_RECOVERY') cb(); });
      return () => data.subscription.unsubscribe();
    },
    async getProfile() {
      const id = await uid();
      const row = await check(sb.from('profiles').select('*').eq('id', id).maybeSingle());
      return row as Profile | null;
    },
    async saveProfile(p) {
      const id = await uid();
      await check(sb.from('profiles').upsert({ ...p, id }));
    },
    async loadAll() {
      const id = await uid();
      // Falls etappe4.sql noch nicht ausgeführt wurde, fehlt reviewed_by_name: dann ohne die neuen Spalten laden
      let r: { data: unknown; error: { message: string } | null } = await sb.from('weeks').select(WEEK_COLS).eq('user_id', id);
      if (r.error && /column/i.test(r.error.message)) r = await sb.from('weeks').select('week_start,site,status,feedback').eq('user_id', id);
      const weeks = await check(Promise.resolve(r));
      const entries = await check(sb.from('day_entries').select('day,place,hours,text,notes').eq('user_id', id));
      return { weeks: weeks as Week[], entries: (entries as DayEntry[]).map((e) => ({ ...e, hours: Number(e.hours) })) };
    },
    async saveWeek(w) {
      const id = await uid();
      await check(sb.from('weeks').upsert({ user_id: id, week_start: w.week_start, site: w.site }));
    },
    async saveEntry(e) {
      const id = await uid();
      await check(sb.from('day_entries').upsert({ ...e, user_id: id, updated_at: new Date().toISOString() }));
    },
    async deleteEntry(day) {
      const id = await uid();
      await check(sb.from('day_entries').delete().eq('user_id', id).eq('day', day));
    },
    async inviteCode() { return (await check(sb.rpc('my_invite_code'))) as string; },
    async connectTrainer(code) { return (await check(sb.rpc('connect_trainer', { code }))) as string; },
    async disconnectTrainer() { await check(sb.rpc('disconnect_trainer')); },
    async submitWeeks(ws) { return (await check(sb.rpc('submit_weeks', { ws }))) as number; },
    async reviewWeek(azubi, ws, ok, fb) { await check(sb.rpc('review_week', { azubi, ws, ok, fb })); },
    async setRhythm(tag, wochen) { await check(sb.rpc('set_rhythm', { tag, wochen })); },
    async trainerData() {
      const id = await uid();
      const azubis = (await check(sb.from('profiles').select('*').eq('trainer_id', id))) as Profile[];
      if (!azubis.length) return { azubis, weeks: [], entries: [] };
      const ids = azubis.map((a) => a.id);
      // Die Regeln in etappe4.sql liefern nur abgegebene Wochen und deren Tage (keine Entwürfe, keine Stichpunkte)
      const weeks = await check(sb.from('weeks').select('user_id,' + WEEK_COLS).in('user_id', ids).neq('status', 'entwurf'));
      const entries = await check(sb.from('day_entries').select('user_id,day,place,hours,text').in('user_id', ids));
      return {
        azubis,
        weeks: weeks as unknown as TrainerData['weeks'],
        entries: (entries as unknown as TrainerData['entries']).map((e) => ({ ...e, hours: Number(e.hours), notes: '' })),
      };
    },
  };
}

// ---------- Lokaler Testmodus (ohne Server, Daten im Browser) ----------
// Mehrere Test-Konten auf einem Gerät, damit sich Azubi und Ausbilder auch ohne Server ausprobieren lassen.
function localStore(): Store {
  const K = 'easyheft-local-v2';
  type Acc = { profile: Profile; weeks: Week[]; entries: DayEntry[] };
  type DB = { cur: string | null; acc: Record<string, Acc> };
  const read = (): DB => {
    const db = JSON.parse(localStorage.getItem(K) || 'null') as DB | null;
    if (db) return db;
    const old = JSON.parse(localStorage.getItem('easyheft-local-v1') || 'null');
    if (old?.profile) { const em = old.user?.email || 'test@local'; return { cur: old.user ? em : null, acc: { [em]: { profile: { ...DEFAULT_PROFILE, ...old.profile }, weeks: old.weeks, entries: old.entries } } }; }
    return { cur: null, acc: {} };
  };
  const write = (db: DB) => localStorage.setItem(K, JSON.stringify(db));
  const me = (db: DB) => { if (!db.cur || !db.acc[db.cur]) throw new Error('Nicht angemeldet.'); return db.acc[db.cur]; };
  const byId = (db: DB, id: string) => Object.values(db.acc).find((a) => a.profile.id === id);
  const change = (f: (a: Acc, db: DB) => void) => { const db = read(); f(me(db), db); write(db); };
  const user = (db: DB): User | null => (db.cur && db.acc[db.cur] ? { id: db.acc[db.cur].profile.id, email: db.cur } : null);
  const fullName = (p: Profile) => (p.first_name + ' ' + p.last_name).trim();
  const setWeek = (a: Acc, ws: string, patch: Partial<Week>) => {
    const w = a.weeks.find((x) => x.week_start === ws) ?? { week_start: ws, site: '', status: 'entwurf' as const, feedback: null };
    a.weeks = a.weeks.filter((x) => x.week_start !== ws).concat({ ...w, ...patch });
  };
  let listeners: ((u: User | null) => void)[] = [];
  const emit = () => { const u = user(read()); listeners.forEach((l) => l(u)); };
  const locked = (a: Acc, day: string) => { const ws = a.weeks.find((w) => w.week_start === mondayOf(day)); return !!ws && (ws.status === 'abgegeben' || ws.status === 'bestaetigt'); };
  return {
    local: true,
    async currentUser() { return user(read()); },
    async token() { return null; },
    async saveEntries(es) { change((a) => { const ok = es.filter((e) => !locked(a, e.day)); const days = new Set(ok.map((e) => e.day)); a.entries = a.entries.filter((x) => !days.has(x.day)).concat(ok); }); },
    onAuth(cb) { listeners.push(cb); return () => { listeners = listeners.filter((l) => l !== cb); }; },
    async signUp(email, _pw, role) {
      const db = read();
      if (db.acc[email]) throw new Error('Für diese E-Mail gibt es schon ein Konto. Bitte anmelden.');
      db.acc[email] = { profile: { id: 'l-' + email, role, ...DEFAULT_PROFILE }, weeks: [], entries: [] };
      db.cur = email; write(db); emit();
    },
    async signIn(email) {
      const db = read();
      if (!db.acc[email]) throw new Error('E-Mail oder Passwort stimmt nicht.');
      db.cur = email; write(db); emit();
    },
    async signOut() { write({ ...read(), cur: null }); emit(); },
    async resetPassword() { throw new Error('Im Testmodus werden keine E-Mails verschickt.'); },
    async updatePassword() {},
    onRecovery() { return () => {}; },
    async getProfile() { const db = read(); return db.cur ? db.acc[db.cur]?.profile ?? null : null; },
    async saveProfile(p) { change((a) => { a.profile = { ...a.profile, ...p }; }); },
    async loadAll() { const a = me(read()); return { weeks: a.weeks, entries: a.entries }; },
    async saveWeek(w) { change((a) => setWeek(a, w.week_start, { site: w.site })); },
    async saveEntry(e) { change((a) => { if (locked(a, e.day)) throw new Error('Diese Woche ist abgegeben und kann nicht mehr geändert werden.'); a.entries = a.entries.filter((x) => x.day !== e.day).concat(e); }); },
    async deleteEntry(day) { change((a) => { if (!locked(a, day)) a.entries = a.entries.filter((x) => x.day !== day); }); },
    async inviteCode() {
      let c = '';
      change((a) => {
        if (a.profile.role !== 'ausbilder') throw new Error('Nur für Ausbilder.');
        const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        a.profile.invite_code ||= Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * 32)]).join('');
        c = a.profile.invite_code;
      });
      return c;
    },
    async connectTrainer(code) {
      let name = '';
      change((a, db) => {
        const t = Object.values(db.acc).find((x) => x.profile.role === 'ausbilder' && x.profile.invite_code === code.replace(/\s/g, '').toUpperCase());
        if (!t) throw new Error('Diesen Code gibt es nicht. Bitte genau abtippen.');
        name = fullName(t.profile) || 'deinem Ausbilder';
        a.profile = { ...a.profile, trainer_id: t.profile.id, abgabe_tag: t.profile.abgabe_tag, abgabe_rhythmus_wochen: t.profile.abgabe_rhythmus_wochen, ausbilder_name: fullName(t.profile) || a.profile.ausbilder_name, betrieb: a.profile.betrieb || t.profile.betrieb };
      });
      return name;
    },
    async disconnectTrainer() { change((a) => { a.profile.trainer_id = null; a.weeks.forEach((w) => { if (w.status === 'abgegeben') w.status = 'entwurf'; }); }); },
    async submitWeeks(ws) {
      let n = 0;
      change((a) => {
        if (!a.profile.trainer_id) throw new Error('Bitte verbinde dich zuerst mit deinem Ausbilder.');
        for (const m of ws) {
          const w = a.weeks.find((x) => x.week_start === m);
          if (w && w.status !== 'entwurf' && w.status !== 'zurueck') continue;
          setWeek(a, m, { status: 'abgegeben', submitted_at: new Date().toISOString() }); n++;
        }
      });
      return n;
    },
    async reviewWeek(azubi, ws, ok, fb) {
      change((a, db) => {
        const z = byId(db, azubi);
        if (!z || z.profile.trainer_id !== a.profile.id) throw new Error('Dieser Azubi ist nicht mit dir verbunden.');
        if (!ok && !fb.trim()) throw new Error('Bitte schreib kurz dazu, was geändert werden soll.');
        const w = z.weeks.find((x) => x.week_start === ws);
        if (!w || w.status !== 'abgegeben') throw new Error('Diese Woche ist nicht (mehr) abgegeben.');
        setWeek(z, ws, { status: ok ? 'bestaetigt' : 'zurueck', feedback: fb.trim() || null, reviewed_at: new Date().toISOString(), reviewed_by_name: fullName(a.profile) || null });
      });
    },
    async setRhythm(tag, n) {
      change((a, db) => { for (const x of Object.values(db.acc)) if (x === a || x.profile.trainer_id === a.profile.id) { x.profile.abgabe_tag = tag; x.profile.abgabe_rhythmus_wochen = n; } });
    },
    async trainerData() {
      const db = read(); const a = me(db);
      const zs = Object.values(db.acc).filter((x) => x.profile.trainer_id === a.profile.id);
      const weeks = zs.flatMap((z) => z.weeks.filter((w) => w.status !== 'entwurf').map((w) => ({ ...w, user_id: z.profile.id })));
      const entries = zs.flatMap((z) => z.entries.filter((e) => { const w = z.weeks.find((x) => x.week_start === mondayOf(e.day)); return w && (w.status === 'abgegeben' || w.status === 'bestaetigt'); }).map((e) => ({ ...e, notes: '', user_id: z.profile.id })));
      return { azubis: zs.map((z) => z.profile), weeks, entries };
    },
  };
}

export const store = withOffline(URL && KEY
  ? supabaseStore(createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } }))
  : localStore());
