// Kleine Rückmeldungen im neuen Stil (siehe DESIGN.md, Abschnitt Bewegung)
let last: { day: string; t: number } | null = null;
// Merkt sich den gerade gespeicherten Tag, damit sein Punkt bzw. Status kurz aufleuchtet
export const markSaved = (day: string) => { last = { day, t: Date.now() }; };
export const justSaved = (day: string) => !!last && last.day === day && Date.now() - last.t < 8000;
// Großes, ruhiges Häkchen nach Abgeben oder Bestätigen
export const celebrate = (label: string) => window.dispatchEvent(new CustomEvent('eh-celebrate', { detail: label }));
