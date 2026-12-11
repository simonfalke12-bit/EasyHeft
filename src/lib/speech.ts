// Spracherkennung über den Browser (Safari/Chrome). Kostenlos, läuft auf dem Gerät/Browser-Dienst.
import { useEffect, useRef, useState } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any;
const getSR = (): SR | null => (typeof window !== 'undefined' ? (window as SR).SpeechRecognition || (window as SR).webkitSpeechRecognition : null) || null;
export const speechSupported = () => !!getSR();

/** Teilt gesprochenen Text in Stichpunkte ("Punkt", "dann", "danach", Komma) */
export function splitBullets(t: string): string[] {
  return t.split(/\s*(?:[,;.]|\bund dann\b|\bdanach\b|\bdann\b|\bnächster punkt\b|\bpunkt\b)\s*/i).map((x) => x.trim()).filter((x) => x.length > 1)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1));
}

export function useSpeech(onFinal: (text: string) => void) {
  const [rec, setRec] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const r = useRef<SR>(null);
  const want = useRef(false);
  const cb = useRef(onFinal);
  cb.current = onFinal;

  useEffect(() => () => { want.current = false; try { r.current?.abort(); } catch { /* egal */ } }, []);

  function start() {
    const C = getSR();
    if (!C) { setError('Dein Browser kann keine Sprache erkennen. Nimm am iPad Safari, am PC Chrome oder Edge.'); return; }
    setError('');
    const s = new C();
    s.lang = 'de-DE'; s.continuous = true; s.interimResults = true;
    s.onresult = (ev: SR) => {
      let inter = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const tx = ev.results[i][0].transcript.trim();
        if (!tx) continue;
        if (ev.results[i].isFinal) cb.current(tx); else inter += tx + ' ';
      }
      setInterim(inter.trim());
    };
    s.onerror = (ev: SR) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { want.current = false; setError('Mikrofon ist nicht erlaubt. Bitte in den Browser-Einstellungen das Mikrofon für diese Seite erlauben.'); }
      else if (ev.error === 'audio-capture') { want.current = false; setError('Kein Mikrofon gefunden.'); }
    };
    s.onend = () => {
      setInterim('');
      if (want.current) { try { s.start(); return; } catch { /* neu starten fehlgeschlagen */ } }
      want.current = false; setRec(false);
    };
    r.current = s; want.current = true;
    try { s.start(); setRec(true); } catch { setError('Spracherkennung ließ sich nicht starten.'); }
  }
  function stop() { want.current = false; try { r.current?.stop(); } catch { /* egal */ } setRec(false); }
  return { rec, interim, error, start, stop, toggle: () => (rec ? stop() : start()) };
}
