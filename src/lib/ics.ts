// Wöchentliche Kalender-Erinnerung als .ics-Datei (iPad/iPhone/Outlook/Google übernehmen sie in den Kalender).
import { addDays, dow, today } from './dates';

const DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const IDX: Record<string, number> = { Mo: 0, Di: 1, Mi: 2, Do: 3, Fr: 4 };

export function reminderIcs(abgabeTag: string, time = '17:00', everyWeeks = 1): string {
  const target = ((IDX[abgabeTag] ?? 4) + 6) % 7; // Tag vor der Abgabe
  const t = today();
  let first = addDays(t, (target - dow(t) + 7) % 7);
  if (first === t) first = addDays(t, 7);
  const [hh, mm] = time.split(':');
  const dt = first.replace(/-/g, '') + 'T' + hh + mm + '00';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EasyHeft//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:easyheft-erinnerung-' + stamp + '@easyheft',
    'DTSTAMP:' + stamp,
    'DTSTART;TZID=Europe/Berlin:' + dt,
    'DURATION:PT15M',
    'RRULE:FREQ=WEEKLY;' + (everyWeeks > 1 ? 'INTERVAL=' + everyWeeks + ';' : '') + 'BYDAY=' + DAYS[target],
    'SUMMARY:Berichtsheft schreiben (EasyHeft)',
    'DESCRIPTION:Morgen ist Abgabe. Kurz die offenen Tage einsprechen: https://easyheft.vercel.app',
    'URL:https://easyheft.vercel.app',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Berichtsheft schreiben', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

export function downloadIcs(abgabeTag: string, everyWeeks = 1) {
  const blob = new Blob([reminderIcs(abgabeTag, '17:00', everyWeeks)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'EasyHeft-Erinnerung.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
