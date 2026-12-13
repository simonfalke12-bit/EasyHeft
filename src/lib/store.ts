// Datenzugriff: Supabase (echt) oder lokaler Testmodus (nur dieses Gerät)
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DayEntry, Profile, Role, Week } from './types';
import { withOffline } from './offline';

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
  getProfile(): Promise<Profile | null>;
  saveProfile(p: Partial<Profile>): Promise<void>;
  loadAll(): Promise<{ weeks: Week[]; entries: DayEntry[] }>;
  saveWeek(w: Week): Promise<void>;
  saveEntry(e: DayEntry): Promise<void>;
  deleteEntry(day: string): Promise<void>;
}

const DEFAULT_PROFILE: Omit<Profile, 'id' | 'role'> = {
  first_name: '', last_name: '', beruf: null, start_date: null, duration_months: 36, write_from: null,
  weekend_mode: 'nie', betrieb: null, kammer: 'HWK', ausbilder_name: null, ausbilder_email: null,
  abgabe_tag: 'Fr', abgabe_rhythmus_wochen: 1, trainer_id: null, setup_done: false,
};

function germanError(msg: string): string {
  if (/Invalid login credentials/i.test(msg)) return 'E-Mail oder Passwort stimmt nicht.';
  if (/already registered|already been registered/i.test(msg)) return 'Für diese E-Mail gibt es schon ein Konto. Bitte anmelden.';
  if (/Password should be at least/i.test(msg)) return 'Das Passwort muss mindestens 6 Zeichen haben.';
  if (/Email not confirmed/i.test(msg)) return 'Die E-Mail ist noch nicht bestätigt.';
  if (/rate limit/i.test(msg)) return 'Zu viele Versuche. Bitte kurz warten.';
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
      const weeks = await check(sb.from('weeks').select('week_start,site,status,feedback').eq('user_id', id));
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
  };
}

// ---------- Lokaler Testmodus (ohne Server, Daten im Browser) ----------
function localStore(): Store {
  const K = 'easyheft-local-v1';
  type DB = { user: User | null; profile: Profile | null; weeks: Week[]; entries: DayEntry[] };
  const read = (): DB => JSON.parse(localStorage.getItem(K) || 'null') ?? { user: null, profile: null, weeks: [], entries: [] };
  const write = (db: DB) => localStorage.setItem(K, JSON.stringify(db));
  let listeners: ((u: User | null) => void)[] = [];
  const emit = () => { const u = read().user; listeners.forEach((l) => l(u)); };
  return {
    local: true,
    async currentUser() { return read().user; },
    async token() { return null; },
    async saveEntries(es) { const db = read(); const days = new Set(es.map((e) => e.day)); write({ ...db, entries: db.entries.filter((x) => !days.has(x.day)).concat(es) }); },
    onAuth(cb) { listeners.push(cb); return () => { listeners = listeners.filter((l) => l !== cb); }; },
    async signUp(email, _pw, role) {
      const db = read();
      const user = { id: 'local', email };
      write({ ...db, user, profile: db.profile ?? { id: 'local', role, ...DEFAULT_PROFILE } });
      emit();
    },
    async signIn(email) {
      const db = read();
      write({ ...db, user: { id: 'local', email }, profile: db.profile ?? { id: 'local', role: 'azubi', ...DEFAULT_PROFILE } });
      emit();
    },
    async signOut() { write({ ...read(), user: null }); emit(); },
    async getProfile() { return read().profile; },
    async saveProfile(p) { const db = read(); write({ ...db, profile: { ...(db.profile as Profile), ...p } }); },
    async loadAll() { const db = read(); return { weeks: db.weeks, entries: db.entries }; },
    async saveWeek(w) { const db = read(); write({ ...db, weeks: db.weeks.filter((x) => x.week_start !== w.week_start).concat(w) }); },
    async saveEntry(e) { const db = read(); write({ ...db, entries: db.entries.filter((x) => x.day !== e.day).concat(e) }); },
    async deleteEntry(day) { const db = read(); write({ ...db, entries: db.entries.filter((x) => x.day !== day) }); },
  };
}

export const store = withOffline(URL && KEY
  ? supabaseStore(createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } }))
  : localStore());
