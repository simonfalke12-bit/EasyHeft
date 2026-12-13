// Berechnet aus Profil + Einträgen die Wochenübersicht
import { addDays, dow, isoWeek, mondayOf, mondaysUntilNow, parse, today, weekRange } from './dates';
import { ABSENT, isDone, type DayEntry, type Profile, type Week, type WeekStatus } from './types';

export interface DayInfo { day: string; i: number; entry?: DayEntry; done: boolean; future: boolean; absent: boolean; }
export interface WeekInfo {
  monday: string; kw: number; range: string; site: string; status: WeekStatus; feedback: string | null;
  days: DayInfo[]; submittedAt: string | null; reviewedAt: string | null; reviewedBy: string | null; doneCount: number; dueCount: number; open: number; fin: boolean; hours: number; nr: number;
}
export type Data = { weeks: Record<string, Week>; entries: Record<string, DayEntry> };

export function daysOfWeek(monday: string, p: Profile, entries: Record<string, DayEntry>): string[] {
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i);
    if (p.start_date && d < p.start_date && !entries[d]) continue; // vor Ausbildungsbeginn
    if (i < 5 || entries[d] || (i === 5 && p.weekend_mode === 'regel')) out.push(d);
  }
  return out;
}

export function weekInfo(monday: string, p: Profile, data: Data): WeekInfo {
  const t = today();
  const w = data.weeks[monday];
  const days = daysOfWeek(monday, p, data.entries).map((day) => {
    const entry = data.entries[day];
    return { day, i: dow(day), entry, done: isDone(entry), future: day > t, absent: !!entry && ABSENT.includes(entry.place) };
  });
  const due = days.filter((d) => !d.future || d.done);
  const doneCount = due.filter((d) => d.done).length;
  const startMonday = p.start_date ? mondayOf(p.start_date) : monday;
  return {
    monday, kw: isoWeek(monday), range: weekRange(monday), site: w?.site ?? '', status: w?.status ?? 'entwurf', feedback: w?.feedback ?? null,
    submittedAt: w?.submitted_at ?? null, reviewedAt: w?.reviewed_at ?? null, reviewedBy: w?.reviewed_by_name ?? null,
    days, doneCount, dueCount: due.length, open: due.length - doneCount,
    fin: days.every((d) => d.done),
    hours: days.reduce((a, d) => a + (d.entry && !d.absent ? d.entry.hours : 0), 0),
    nr: Math.round((Date.parse(monday) - Date.parse(startMonday)) / (7 * 86400000)) + 1,
  };
}

export function allWeeks(p: Profile, data: Data): WeekInfo[] {
  const from = p.write_from ?? mondayOf(today());
  return mondaysUntilNow(from).map((m) => weekInfo(m, p, data)).filter((w) => w.days.length > 0);
}

/** Wie viele Wochen hintereinander vollständig (ab der letzten fertigen Woche rückwärts) */
export function streak(weeks: WeekInfo[]): number {
  let k = weeks.length - 1, n = 0;
  if (k >= 0 && !weeks[k].fin) k--; // laufende Woche zählt nicht dagegen
  while (k >= 0 && weeks[k].fin) { n++; k--; }
  return n;
}

export const isLocked = (s: WeekStatus) => s === 'abgegeben' || s === 'bestaetigt';

/** Fertige Wochen, die noch abgegeben werden können (nicht die laufende, außer sie ist schon komplett) */
export const readyToSubmit = (weeks: WeekInfo[]) => weeks.filter((w) => (w.status === 'entwurf' || w.status === 'zurueck') && w.fin && w.days.length > 0);
export const RHYTHM = (n: number) => (n <= 1 ? 'jede Woche' : 'alle ' + n + ' Wochen');
/** ISO-Zeitstempel -> "12.12.2026" */
export const fmtStamp = (ts: string | null) => (ts ? new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');

export function lehrjahrAt(p: Profile, day: string): number {
  if (!p.start_date) return 1;
  const s = parse(p.start_date), d = parse(day);
  const m = (d.getFullYear() - s.getFullYear()) * 12 + d.getMonth() - s.getMonth();
  return Math.max(1, Math.floor(m / 12) + 1);
}
