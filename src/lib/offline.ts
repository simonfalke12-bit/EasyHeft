// Offline-Schicht: Zuletzt geladene Daten merken, Änderungen ohne Netz in eine Warteschlange legen
// und automatisch nachspeichern, sobald wieder Internet da ist.
import type { Store } from './store';
import type { DayEntry, Profile, Week } from './types';

type Op = { t: 'entry'; e: DayEntry } | { t: 'entries'; es: DayEntry[] } | { t: 'del'; day: string } | { t: 'week'; w: Week } | { t: 'profile'; p: Partial<Profile> };
const isNetErr = (x: unknown) => !navigator.onLine || /Verbindung|fetch|network|Load failed/i.test(String((x as Error)?.message ?? x));

export function withOffline(inner: Store): Store & { pending(): number; flush(): Promise<void>; onPending(cb: (n: number) => void): () => void } {
  if (inner.local) return Object.assign(inner, { pending: () => 0, flush: async () => {}, onPending: () => () => {} });
  let uid = 'x';
  const K = () => 'easyheft-cache-' + uid;
  const Q = () => 'easyheft-outbox-' + uid;
  const readQ = (): Op[] => JSON.parse(localStorage.getItem(Q()) || '[]');
  const writeQ = (q: Op[]) => { localStorage.setItem(Q(), JSON.stringify(q)); listeners.forEach((l) => l(q.length)); };
  type Cache = { profile: Profile | null; weeks: Week[]; entries: DayEntry[] };
  const readC = (): Cache => JSON.parse(localStorage.getItem(K()) || 'null') ?? { profile: null, weeks: [], entries: [] };
  const writeC = (c: Cache) => localStorage.setItem(K(), JSON.stringify(c));
  let listeners: ((n: number) => void)[] = [];
  let flushing = false;

  const applyToCache = (op: Op) => {
    const c = readC();
    if (op.t === 'entry') c.entries = c.entries.filter((x) => x.day !== op.e.day).concat(op.e);
    if (op.t === 'entries') { const ds = new Set(op.es.map((e) => e.day)); c.entries = c.entries.filter((x) => !ds.has(x.day)).concat(op.es); }
    if (op.t === 'del') c.entries = c.entries.filter((x) => x.day !== op.day);
    if (op.t === 'week') c.weeks = c.weeks.filter((x) => x.week_start !== op.w.week_start).concat(op.w);
    if (op.t === 'profile' && c.profile) c.profile = { ...c.profile, ...op.p };
    writeC(c);
  };
  const run = (op: Op) => op.t === 'entry' ? inner.saveEntry(op.e) : op.t === 'entries' ? inner.saveEntries(op.es) : op.t === 'del' ? inner.deleteEntry(op.day) : op.t === 'week' ? inner.saveWeek(op.w) : inner.saveProfile(op.p);
  async function write(op: Op) {
    applyToCache(op);
    if (readQ().length) { writeQ(readQ().concat(op)); flush(); return; } // Reihenfolge einhalten
    try { await run(op); }
    catch (x) { if (isNetErr(x)) writeQ(readQ().concat(op)); else throw x; }
  }
  async function flush() {
    if (flushing || !navigator.onLine) return;
    flushing = true;
    try {
      let q = readQ();
      while (q.length) {
        try { await run(q[0]); }
        catch (x) { if (isNetErr(x)) break; /* sonst (z. B. Woche gesperrt) verwerfen */ }
        q = q.slice(1); writeQ(q);
      }
    } finally { flushing = false; }
  }
  addEventListener('online', () => { flush(); });

  return {
    ...inner,
    async currentUser() { const u = await inner.currentUser(); if (u) uid = u.id; return u; },
    onAuth(cb) { return inner.onAuth((u) => { if (u) uid = u.id; cb(u); }); },
    async getProfile() {
      try { const p = await inner.getProfile(); writeC({ ...readC(), profile: p }); return p; }
      catch (x) { if (isNetErr(x) && readC().profile) return readC().profile; throw x; }
    },
    async loadAll() {
      await flush();
      if (readQ().length) return readC(); // noch nicht alles hochgeladen: eigene Stände zeigen
      try { const d = await inner.loadAll(); writeC({ ...readC(), ...d }); return d; }
      catch (x) { if (isNetErr(x)) { const c = readC(); return { weeks: c.weeks, entries: c.entries }; } throw x; }
    },
    saveProfile: (p) => write({ t: 'profile', p }),
    saveEntry: (e) => write({ t: 'entry', e }),
    saveEntries: (es) => write({ t: 'entries', es }),
    deleteEntry: (day) => write({ t: 'del', day }),
    saveWeek: (w) => write({ t: 'week', w }),
    async submitWeeks(ws) {
      await flush();
      if (readQ().length) throw new Error('Erst müssen deine letzten Änderungen hochgeladen sein. Bitte mit Internet nochmal versuchen.');
      const n = await inner.submitWeeks(ws);
      const c = readC();
      for (const m of ws) { const w = c.weeks.find((x) => x.week_start === m) ?? { week_start: m, site: '', status: 'entwurf' as const, feedback: null }; c.weeks = c.weeks.filter((x) => x.week_start !== m).concat({ ...w, status: 'abgegeben' }); }
      writeC(c);
      return n;
    },
    pending: () => readQ().length,
    flush,
    onPending(cb) { listeners.push(cb); return () => { listeners = listeners.filter((l) => l !== cb); }; },
  };
}
