// KI-Text: fragt die eigene Vercel-Funktion /api/report. Fällt bei Problemen auf eine einfache Regel-Version zurück.
import { store } from './store';

const CONNECT = ['Zuerst', 'Danach', 'Anschließend', 'Außerdem', 'Zum Schluss'];
export function simpleReport(items: string[], dayName: string, place: string): string {
  const clean = items.map((x) => x.replace(/[.!?]+$/, '').trim()).filter(Boolean);
  const intro = place === 'Berufsschule' ? 'Am ' + dayName + ' war ich in der Berufsschule.' : place === 'Überbetrieblich' ? 'Am ' + dayName + ' war ich in der überbetrieblichen Ausbildung.' : 'Am ' + dayName + ' habe ich im Betrieb folgende Arbeiten ausgeführt.';
  const sentences = clean.map((x, i) => {
    const words = x.split(/\s+/);
    const conn = i === clean.length - 1 && clean.length > 1 ? CONNECT[4] : CONNECT[Math.min(i, 3)];
    const participle = /(t|en)$/.test(words[words.length - 1]) && words.length > 1 && !/^(ich|wir|heute)$/i.test(words[0]);
    if (participle) return conn + ' habe ich ' + x + '.';
    return x.charAt(0).toUpperCase() + x.slice(1) + '.';
  });
  return intro + ' ' + sentences.join(' ');
}

export async function aiReport(bullets: string[], dayName: string, place: string, beruf: string): Promise<{ text: string; ai: boolean; note?: string }> {
  if (store.local) return { text: simpleReport(bullets, dayName, place), ai: false, note: 'Testmodus: einfacher Text ohne KI.' };
  try {
    const token = await store.token();
    const res = await fetch('/api/report', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
      body: JSON.stringify({ bullets, dayName, place, beruf }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.text) return { text: data.text, ai: true };
    return { text: simpleReport(bullets, dayName, place), ai: false, note: (data.error || 'KI nicht erreichbar.') + ' Darum ein einfacher Text.' };
  } catch {
    return { text: simpleReport(bullets, dayName, place), ai: false, note: 'Keine Verbindung zur KI. Darum ein einfacher Text.' };
  }
}
