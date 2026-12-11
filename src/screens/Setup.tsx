import { useState } from 'react';
import { MONTHS_LONG, iso, mondayOf, parse, today, trainingInfo } from '../lib/dates';
import type { Profile, WeekendMode } from '../lib/types';
import { Chips } from '../lib/ui';

const BERUFE = ['Straßenbauer/in', 'Tiefbaufacharbeiter/in', 'Kanalbauer/in', 'Maurer/in', 'Hochbaufacharbeiter/in', 'Rohrleitungsbauer/in'];
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
const mailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

export default function Setup({ profile, onDone }: { profile: Profile; onDone: (p: Partial<Profile>) => Promise<void> }) {
  const now = new Date();
  const [step, setStep] = useState(1);
  const [showErr, setShowErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveErr, setSaveErr] = useState('');
  const start0 = profile.start_date ? parse(profile.start_date) : new Date(now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1, 7, 1);
  const [f, setF] = useState({
    first: profile.first_name, last: profile.last_name,
    beruf: profile.beruf ?? 'Straßenbauer/in', berufOther: '',
    month: start0.getMonth(), year: start0.getFullYear(), dur: profile.duration_months ?? 36,
    betrieb: profile.betrieb ?? '', kammer: profile.kammer ?? 'HWK', ausbilder: profile.ausbilder_name ?? '', ausbilderMail: profile.ausbilder_email ?? '',
    abgabe: profile.abgabe_tag ?? 'Fr', weekend: (profile.weekend_mode ?? 'nie') as WeekendMode, from: 'year' as 'year' | 'now',
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const startDate = iso(new Date(f.year, f.month, 1));
  const t = trainingInfo(startDate, f.dur);
  const beruf = f.beruf === 'anderer' ? f.berufOther.trim() : f.beruf;

  const missing: { k: string; label: string }[] = [];
  if (step === 1) {
    if (!f.first.trim()) missing.push({ k: 'first', label: 'Vorname' });
    if (!f.last.trim()) missing.push({ k: 'last', label: 'Nachname' });
  }
  if (step === 2 && !beruf) missing.push({ k: 'beruf', label: 'Ausbildungsberuf' });
  if (step === 2 && startDate > today()) missing.push({ k: 'start', label: 'Ausbildungsbeginn liegt in der Zukunft' });
  if (step === 3) {
    if (!f.betrieb.trim()) missing.push({ k: 'betrieb', label: 'Ausbildungsbetrieb' });
    if (!f.ausbilder.trim()) missing.push({ k: 'ausbilder', label: 'Name Ausbilder/in' });
    if (f.ausbilderMail.trim() && !mailOk(f.ausbilderMail)) missing.push({ k: 'ausbilderMail', label: 'gültige E-Mail Ausbilder/in' });
  }
  const bad = (k: string) => (showErr && missing.some((m) => m.k === k) ? 'bad' : '');

  async function next() {
    if (missing.length) { setShowErr(true); return; }
    setShowErr(false);
    if (step < 3) { setStep(step + 1); return; }
    setBusy(true); setSaveErr('');
    try {
      const ljStart = t.ljStart < startDate ? startDate : t.ljStart;
      await onDone({
        first_name: f.first.trim(), last_name: f.last.trim(), beruf, start_date: startDate, duration_months: f.dur,
        write_from: f.from === 'year' ? mondayOf(ljStart) : mondayOf(today()),
        weekend_mode: f.weekend, betrieb: f.betrieb.trim(), kammer: f.kammer as 'HWK' | 'IHK',
        ausbilder_name: f.ausbilder.trim(), ausbilder_email: f.ausbilderMail.trim() || null, abgabe_tag: f.abgabe, setup_done: true,
      });
    } catch (x) { setSaveErr((x as Error).message); setBusy(false); }
  }

  const years = [now.getFullYear() - 3, now.getFullYear() - 2, now.getFullYear() - 1, now.getFullYear()];
  return (
    <main className="page" style={{ maxWidth: 820 }}>
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: 28 }}>
        <div className="row between">
          <div className="muted" style={{ fontSize: 14, fontWeight: 600 }}>Schritt {step} von 3</div>
          <div className="row" style={{ gap: 6 }}>{[1, 2, 3].map((n) => <span key={n} style={{ width: 48, height: 6, borderRadius: 3, background: n <= step ? 'var(--brand)' : 'var(--line2)' }} />)}</div>
        </div>

        {step === 1 && <>
          <h1>Wer bist du?</h1>
          <div className="grid2">
            <label className="field">Vorname<input className={bad('first')} value={f.first} onChange={(e) => set('first', e.target.value)} placeholder="z. B. Jonas" autoComplete="given-name" /></label>
            <label className="field">Nachname<input className={bad('last')} value={f.last} onChange={(e) => set('last', e.target.value)} placeholder="z. B. Becker" autoComplete="family-name" /></label>
          </div>
          <div className="hint">Dein Name steht später auf jedem Ausbildungsnachweis und auf dem PDF für die Prüfung.</div>
        </>}

        {step === 2 && <>
          <h1>Deine Ausbildung</h1>
          <div>
            <div className="fieldlabel">Ausbildungsberuf</div>
            <Chips items={[...BERUFE, ['anderer', 'Anderer …'] as [string, string]]} value={f.beruf} onPick={(v) => set('beruf', v)} />
            {f.beruf === 'anderer' && <label className="field" style={{ marginTop: 10 }}><input className={bad('beruf')} value={f.berufOther} onChange={(e) => set('berufOther', e.target.value)} placeholder="Dein Ausbildungsberuf" /></label>}
          </div>
          <div className="grid2">
            <div>
              <div className="fieldlabel">Ausbildungsbeginn</div>
              <div className="row">
                <label className="field grow"><span className="sr-only" style={{ display: 'none' }}>Monat</span>
                  <select aria-label="Monat" value={f.month} onChange={(e) => set('month', Number(e.target.value))}>{MONTHS_LONG.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
                </label>
                <label className="field grow">
                  <select aria-label="Jahr" value={f.year} onChange={(e) => set('year', Number(e.target.value))}>{years.map((y) => <option key={y}>{y}</option>)}</select>
                </label>
              </div>
            </div>
            <div>
              <div className="fieldlabel">Dauer der Ausbildung</div>
              <Chips fill items={[[24, '2 J.'], [30, '2,5 J.'], [36, '3 J.'], [42, '3,5 J.']] as [number, string][]} value={f.dur} onPick={(v) => set('dur', v)} />
            </div>
          </div>
          {startDate <= today()
            ? <div className="info"><b>Du bist im {t.lj}. Lehrjahr.</b><br />Ausbildung {t.period}</div>
            : <div className="alert">Der Ausbildungsbeginn liegt in der Zukunft. Bitte prüfen.</div>}
        </>}

        {step === 3 && <>
          <h1>Betrieb und Abgabe</h1>
          <div className="grid2">
            <label className="field">Ausbildungsbetrieb<input className={bad('betrieb')} value={f.betrieb} onChange={(e) => set('betrieb', e.target.value)} placeholder="z. B. Müller Tiefbau GmbH" /></label>
            <div><div className="fieldlabel">Zuständige Kammer</div><Chips fill items={['HWK', 'IHK']} value={f.kammer} onPick={(v) => set('kammer', v)} /></div>
            <label className="field">Name Ausbilder/in<input className={bad('ausbilder')} value={f.ausbilder} onChange={(e) => set('ausbilder', e.target.value)} placeholder="z. B. Thomas Schneider" /></label>
            <label className="field">E-Mail Ausbilder/in (für PDFs)<input type="email" className={bad('ausbilderMail')} value={f.ausbilderMail} onChange={(e) => set('ausbilderMail', e.target.value)} placeholder="optional" /></label>
            <div><div className="fieldlabel">Abgabetag im Betrieb</div><Chips fill items={DAYS} value={f.abgabe} onPick={(v) => set('abgabe', v)} /></div>
            <div><div className="fieldlabel">Ab wann schreibst du in der App?</div>
              <Chips fill items={[['year', 'Ab Lehrjahr-Beginn'], ['now', 'Ab dieser Woche']] as ['year' | 'now', string][]} value={f.from} onPick={(v) => set('from', v)} /></div>
            <div className="full"><div className="fieldlabel">Arbeitest du am Wochenende?</div>
              <Chips fill items={[['nie', 'Nur Mo–Fr'], ['manchmal', 'Ab und zu samstags'], ['regel', 'Jeden Samstag']] as [WeekendMode, string][]} value={f.weekend} onPick={(v) => set('weekend', v)} /></div>
          </div>
        </>}

        {showErr && missing.length > 0 && <div className="alert" role="alert">Bitte noch ausfüllen: {missing.map((m) => m.label).join(', ')}</div>}
        {saveErr && <div className="alert" role="alert">{saveErr}</div>}
        <div className="row between" style={{ marginTop: 8 }}>
          <button className="btn ghost" disabled={step === 1} onClick={() => setStep(step - 1)}>Zurück</button>
          <button className="btn" disabled={busy} onClick={next}>{step < 3 ? 'Weiter' : busy ? 'Speichern …' : 'Fertig – los geht’s'}</button>
        </div>
      </section>
    </main>
  );
}
