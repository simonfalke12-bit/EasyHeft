export type Role = 'azubi' | 'ausbilder';
export type Place = 'Betrieb' | 'Berufsschule' | 'Überbetrieblich' | 'Urlaub' | 'Krank';
export const PLACES: Place[] = ['Betrieb', 'Berufsschule', 'Überbetrieblich', 'Urlaub', 'Krank'];
export const ABSENT: Place[] = ['Urlaub', 'Krank'];
export type WeekendMode = 'nie' | 'manchmal' | 'regel';
export type WeekStatus = 'entwurf' | 'abgegeben' | 'bestaetigt' | 'zurueck';

export interface Profile {
  id: string;
  role: Role;
  first_name: string;
  last_name: string;
  beruf: string | null;
  start_date: string | null;
  duration_months: number | null;
  write_from: string | null;
  weekend_mode: WeekendMode;
  betrieb: string | null;
  kammer: 'HWK' | 'IHK';
  ausbilder_name: string | null;
  ausbilder_email: string | null;
  abgabe_tag: string;
  abgabe_rhythmus_wochen: number;
  trainer_id: string | null;
  setup_done: boolean;
  invite_code?: string | null;
}
export interface Week {
  week_start: string; site: string; status: WeekStatus; feedback: string | null;
  submitted_at?: string | null; reviewed_at?: string | null; reviewed_by_name?: string | null;
}
/** Was ein Ausbilder von seinen Azubis sieht (nur abgegebene Wochen) */
export interface TrainerData {
  azubis: Profile[];
  weeks: (Week & { user_id: string })[];
  entries: (DayEntry & { user_id: string })[];
}
export interface DayEntry { day: string; place: Place; hours: number; text: string; notes: string; }

export function isDone(e: DayEntry | undefined): boolean {
  if (!e) return false;
  return ABSENT.includes(e.place) || e.text.trim().length > 0;
}
