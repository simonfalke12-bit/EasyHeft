// Datums-Helfer: alles in lokaler Zeit, Tage als 'YYYY-MM-DD'
export const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
export const MONTHS_LONG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const SHORTS7 = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const NAMES7 = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const pad = (n: number) => String(n).padStart(2, '0');
export function iso(d: Date): string { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
export function parse(s: string): Date { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(s: string, n: number): string { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); }
export function today(): string { return iso(new Date()); }
/** 0 = Montag … 6 = Sonntag */
export function dow(s: string): number { return (parse(s).getDay() + 6) % 7; }
export function mondayOf(s: string): string { return addDays(s, -dow(s)); }
export function isoWeek(s: string): number {
  const d = parse(s);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); // Donnerstag der Woche
  const jan4 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - jan4.getTime()) / 86400000 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
}
export function fmtShort(s: string): string { const d = parse(s); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
export function fmtNum(s: string): string { const d = parse(s); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
export function weekRange(monday: string): string {
  const a = parse(monday), b = parse(addDays(monday, 4));
  return a.getMonth() === b.getMonth()
    ? a.getDate() + '. – ' + b.getDate() + '. ' + MONTHS[b.getMonth()]
    : a.getDate() + '. ' + MONTHS[a.getMonth()] + ' – ' + b.getDate() + '. ' + MONTHS[b.getMonth()];
}
export function monthsBetween(a: string, b: string): number {
  const x = parse(a), y = parse(b);
  return (y.getFullYear() - x.getFullYear()) * 12 + y.getMonth() - x.getMonth() - (y.getDate() < x.getDate() ? 1 : 0);
}

export interface TrainingInfo { lj: number; years: number; ljStart: string; end: string; period: string; yearRange: string; }
export function trainingInfo(start: string, durMonths: number, at = today()): TrainingInfo {
  const years = Math.ceil(durMonths / 12);
  const elapsed = Math.max(0, monthsBetween(start, at));
  const lj = Math.min(years, Math.floor(elapsed / 12) + 1);
  const s = parse(start);
  const ljStartD = new Date(s.getFullYear() + lj - 1, s.getMonth(), 1);
  const endD = new Date(s.getFullYear(), s.getMonth() + durMonths, 0);
  const m = s.getMonth();
  return {
    lj, years, ljStart: iso(ljStartD), end: iso(endD),
    period: fmtNum(start) + ' – ' + fmtNum(iso(endD)),
    yearRange: lj + '. Lehrjahr · ' + MONTHS[m] + ' ' + ljStartD.getFullYear() + ' bis ' + MONTHS[(m + 11) % 12] + ' ' + (ljStartD.getFullYear() + 1),
  };
}
/** Alle Montage von `from` bis zur aktuellen Woche (aufsteigend) */
export function mondaysUntilNow(from: string): string[] {
  const out: string[] = [];
  const last = mondayOf(today());
  for (let m = mondayOf(from); m <= last; m = addDays(m, 7)) out.push(m);
  return out;
}
