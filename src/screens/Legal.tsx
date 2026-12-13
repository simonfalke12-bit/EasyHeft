// Impressum und Datenschutzerklärung. Die Anbieterangaben stehen gesammelt in LEGAL.
import type { ReactNode } from 'react';
import { Icon, I } from '../lib/ui';

/** Anbieter laut § 5 DDG. Leere Felder werden als „wird ergänzt“ angezeigt. */
export const LEGAL = {
  name: 'Simon Falke',
  street: 'Mittelstraße 31',
  city: '59872 Meschede',
  email: 'hallo@easyheft.de',
  stand: 'Dezember 2026',
};
const v = (s: string) => s || 'wird ergänzt';
const who = () => (LEGAL.name ? `${LEGAL.name}, ${LEGAL.street}, ${LEGAL.city}. E-Mail: ${LEGAL.email}.` : 'Die Angaben zum Anbieter werden in Kürze ergänzt.');

export function LegalLinks() {
  return (
    <nav className="legal" aria-label="Rechtliches">
      <a href="#/impressum">Impressum</a>
      <a href="#/datenschutz">Datenschutz</a>
    </nav>
  );
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="page" style={{ maxWidth: 780 }}>
      <div className="navhead">
        <button className="iconbtn" aria-label="Zurück" onClick={() => (history.length > 1 ? history.back() : (location.hash = '#/'))}><Icon d={I.left} /></button>
        <div className="title"><h1>{title}</h1></div>
      </div>
      <section className="card legaltext">{children}</section>
    </main>
  );
}

export function Impressum() {
  return (
    <Page title="Impressum">
      <h2>Angaben gemäß § 5 DDG</h2>
      {LEGAL.name ? <p>{LEGAL.name}<br />{LEGAL.street}<br />{LEGAL.city}</p> : <p>Die Angaben zum Anbieter werden in Kürze ergänzt.</p>}
      <h2>Kontakt</h2>
      <p>E-Mail: {LEGAL.email ? <a href={'mailto:' + LEGAL.email}>{LEGAL.email}</a> : v('')}</p>
      <h2>Verantwortlich für den Inhalt</h2>
      <p>{v(LEGAL.name)}, Anschrift wie oben.</p>
      <h2>Hinweis</h2>
      <p>EasyHeft befindet sich in einer Testphase. Funktionen können sich ändern. Die App ersetzt nicht die Vorgaben der zuständigen Kammer zum Ausbildungsnachweis.</p>
    </Page>
  );
}

export function Datenschutz() {
  return (
    <Page title="Datenschutzerklärung">
      <p>Stand: {LEGAL.stand}. Hier steht in einfachen Worten, welche Daten EasyHeft verarbeitet, wofür und wer sie sieht.</p>

      <h2>1. Verantwortlicher</h2>
      <p>{who()} Weitere Angaben im <a href="#/impressum">Impressum</a>.</p>

      <h2>2. Welche Daten verarbeitet werden</h2>
      <ul>
        <li><b>Konto:</b> E-Mail-Adresse und Passwort. Das Passwort wird nur verschlüsselt (als Hash) gespeichert.</li>
        <li><b>Profil:</b> Name, Rolle (Azubi oder Ausbilder), Ausbildungsberuf, Ausbildungsbeginn und -dauer, Betrieb, Kammer, Name und ggf. E-Mail des Ausbilders, Abgabetag und -rhythmus.</li>
        <li><b>Berichtsheft:</b> Tageseinträge mit Ort, Stunden, Berichtstext und Stichpunkten, Baustelle der Woche, Abgabe- und Bestätigungsstatus, Rückmeldungen des Ausbilders.</li>
        <li><b>Technische Daten:</b> Beim Aufruf der App verarbeitet der Hosting-Dienst technisch notwendige Daten wie IP-Adresse, Zeitpunkt und aufgerufene Adresse.</li>
      </ul>

      <h2>3. Zweck und Rechtsgrundlage</h2>
      <p>Die Daten werden verarbeitet, um das digitale Berichtsheft bereitzustellen: Einträge speichern, PDFs erstellen, Wochen an den verbundenen Ausbilder abgeben und bestätigen lassen (Art. 6 Abs. 1 lit. b DSGVO, Nutzungsvertrag). Technische Daten werden zum sicheren Betrieb verarbeitet (Art. 6 Abs. 1 lit. f DSGVO).</p>

      <h2>4. Wer deine Einträge sieht</h2>
      <p>Deine Einträge siehst nur du. Wenn du dich per Code mit deinem Ausbilder verbindest, sieht er nur die Wochen, die du aktiv abgibst, und nur deren Berichtstexte. Entwürfe und Stichpunkte sieht er nicht. Die Verbindung kannst du jederzeit trennen.</p>

      <h2>5. Dienstleister</h2>
      <p>Für den Betrieb setzt EasyHeft folgende Dienstleister als Auftragsverarbeiter ein:</p>
      <ul>
        <li><b>Supabase Inc.</b> (USA): Datenbank und Anmeldung. Die Daten werden in einem Rechenzentrum in Frankfurt am Main (EU) gespeichert.</li>
        <li><b>Vercel Inc.</b> (USA): Auslieferung der App und Weiterleitung der KI-Anfragen. Dabei werden technische Daten wie die IP-Adresse verarbeitet, auch außerhalb der EU.</li>
        <li><b>Anthropic PBC</b> (USA): Erstellt den Berichtstext, aber nur, wenn du auf „Text erstellen“ tippst. Übermittelt werden dann deine Stichpunkte, Wochentag, Ort und Ausbildungsberuf, nicht dein Name. Nach den geschäftlichen Bedingungen von Anthropic werden diese Daten nicht zum Training von KI-Modellen verwendet.</li>
      </ul>
      <p>Soweit Daten in die USA übermittelt werden, geschieht das auf Grundlage des EU-US Data Privacy Framework (Art. 45 DSGVO), soweit der Anbieter zertifiziert ist, oder von Standardvertragsklauseln der EU-Kommission (Art. 46 DSGVO).</p>

      <h2>6. Spracheingabe</h2>
      <p>Beim Einsprechen nutzt EasyHeft die Spracherkennung deines Browsers bzw. Geräts. Je nach Gerät verarbeitet dabei der Hersteller (z. B. Apple oder Google) die Aufnahme nach seinen eigenen Datenschutzbestimmungen. EasyHeft selbst erhält keine Tonaufnahme, sondern nur den erkannten Text.</p>

      <h2>7. Speicherung auf deinem Gerät</h2>
      <p>Die App speichert im Browser (Local Storage), dass du angemeldet bist, deine Darstellung (hell/dunkel) und eine Kopie deiner Einträge, damit du auch offline weiterschreiben kannst. Es gibt keine Werbe- oder Analyse-Cookies und kein Tracking. Schriften werden von EasyHeft selbst geladen, nicht von Google.</p>

      <h2>8. Speicherdauer</h2>
      <p>Deine Daten bleiben gespeichert, solange dein Konto besteht. Wenn du dein Konto löschen lassen möchtest, schreib eine E-Mail an {LEGAL.email || 'den Anbieter (siehe Impressum)'}. Vorher kannst du deine Berichte als PDF herunterladen.</p>

      <h2>9. Deine Rechte</h2>
      <p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15 bis 21 DSGVO). Wende dich dafür an die oben genannte E-Mail-Adresse. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der deines Bundeslandes.</p>
    </Page>
  );
}
