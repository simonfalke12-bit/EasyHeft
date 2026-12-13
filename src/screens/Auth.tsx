import { useState, type FormEvent } from 'react';
import { store } from '../lib/store';
import type { Role } from '../lib/types';
import { Icon, I } from '../lib/ui';
import { LegalLinks } from './Legal';

export default function Auth({ theme, setTheme, mode0 = 'register', role0 = 'azubi', back }: { theme: string; setTheme: (t: 'light' | 'dark') => void; mode0?: 'login' | 'register'; role0?: Role; back?: boolean }) {
  const [mode, setMode] = useState<'login' | 'register'>(mode0);
  const [role, setRole] = useState<Role>(role0);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  async function forgot() {
    setErr(''); setInfo('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErr('Gib oben deine E-Mail-Adresse ein, dann schicken wir dir einen Link.');
    setBusy(true);
    try { await store.resetPassword(email.trim()); setInfo('Wenn es ein Konto mit dieser E-Mail gibt, kommt gleich eine Mail mit einem Link. Schau auch im Spam-Ordner nach.'); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErr('Bitte eine gültige E-Mail-Adresse eingeben.');
    if (pw.length < 6) return setErr('Das Passwort muss mindestens 6 Zeichen haben.');
    setBusy(true);
    try {
      if (mode === 'register') await store.signUp(email.trim(), pw, role);
      else await store.signIn(email.trim(), pw);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="center authbg">
      <form className="authbox" onSubmit={submit}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 80, height: 80, borderRadius: 22, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={I.book} size={44} stroke="#fff" width={1.8} />
          </div>
          <h1 style={{ fontSize: 36 }}>Dein Berichtsheft.<br />Einfach einsprechen.</h1>
          <p className="muted" style={{ margin: 0, fontSize: 17, lineHeight: 1.5 }}>Sag nach Feierabend kurz, was du gemacht hast. Die App schreibt daraus deinen Tagesbericht und erinnert dich an die Abgabe.</p>
        </div>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Neu hier</button>
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Anmelden</button>
        </div>
        {mode === 'register' && (
          <div>
            <div className="fieldlabel">Ich bin …</div>
            <div className="rolecards">
              <button type="button" className={'rolecard' + (role === 'azubi' ? ' on' : '')} aria-pressed={role === 'azubi'} onClick={() => setRole('azubi')}>
                <b>Auszubildende/r</b><span>Ich schreibe mein Berichtsheft.</span>
              </button>
              <button type="button" className={'rolecard' + (role === 'ausbilder' ? ' on' : '')} aria-pressed={role === 'ausbilder'} onClick={() => setRole('ausbilder')}>
                <b>Ausbilder/in</b><span>Ich prüfe und bestätige Berichte.</span>
              </button>
            </div>
          </div>
        )}
        <label className="field">E-Mail
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@beispiel.de" />
        </label>
        <label className="field">Passwort
          <input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="mindestens 6 Zeichen" />
        </label>
        {err && <div className="alert" role="alert">{err}</div>}
        {info && <div className="okbar" role="status">{info}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Einen Moment …' : mode === 'register' ? 'Konto anlegen' : 'Anmelden'}</button>
        {mode === 'login' && <button type="button" className="linkbtn" disabled={busy} onClick={forgot}>Passwort vergessen?</button>}
        {mode === 'register' && <div className="muted" style={{ fontSize: 13, textAlign: 'center' }}>Wie wir mit deinen Daten umgehen, steht in der <a href="#/datenschutz">Datenschutzerklärung</a>.</div>}
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className="muted" style={{ fontSize: 15, fontWeight: 600 }}>Darstellung</span>
          <div className="tabs" style={{ width: 200 }}>
            <button type="button" className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')}>Hell</button>
            <button type="button" className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')}>Dunkel</button>
          </div>
        </div>
        {back && <a className="linkbtn" href="#/">Zurück zur Startseite</a>}
        <LegalLinks />
      </form>
    </div>
  );
}

export function NewPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr('');
    if (pw.length < 6) return setErr('Das Passwort muss mindestens 6 Zeichen haben.');
    if (pw !== pw2) return setErr('Die beiden Passwörter sind nicht gleich.');
    setBusy(true);
    try { await store.updatePassword(pw); onDone(); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className="center authbg">
      <form className="authbox" onSubmit={submit}>
        <h1>Neues Passwort festlegen</h1>
        <label className="field">Neues Passwort<input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="mindestens 6 Zeichen" /></label>
        <label className="field">Nochmal eingeben<input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
        {err && <div className="alert" role="alert">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Einen Moment …' : 'Passwort speichern'}</button>
      </form>
    </div>
  );
}
