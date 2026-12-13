import { Icon, I } from '../lib/ui';
import { LegalLinks } from './Legal';

// Testphase kostenlos anzeigen (Simons Entscheidung)
const FREE = true;
const MAIL = 'hallo@easyheft.de';

const FEATURES: [string, string, string][] = [
  [I.mic, 'Einsprechen statt tippen', 'Nach Feierabend ein paar Stichpunkte einsprechen. Das klappt auch mit Arbeitshandschuhen in der Pause.'],
  [I.spark, 'Fertiger Tagesbericht', 'Aus den Stichpunkten entsteht ein sauberer Berichtstext. Der Azubi liest ihn, passt ihn an und speichert.'],
  [I.pen, 'iPad, Handy und PC', 'Läuft im Browser, ohne Installation. Auf dem iPad geht auch Schreiben mit dem Apple Pencil.'],
  [PLACE_KRANK(), 'Urlaub und Krankheit', 'Ganze Zeiträume mit einem Klick eintragen, statt jeden Tag einzeln. Wochenenden zählen nur, wenn gearbeitet wurde.'],
  [I.check, 'Abgabe und Bestätigung', 'Der Azubi gibt fertige Wochen ab. Sie lesen, bestätigen oder geben mit einer Rückmeldung zurück.'],
  [I.print, 'PDF für die Kammer', 'Wochen-, Monats- und Gesamt-PDF mit Deckblatt, zum Unterschreiben und für die Prüfungsanmeldung.'],
];
function PLACE_KRANK() { return 'M8 2v4M16 2v4|M3 8h18|M4 4h16v17H4z|M9 14l2 2 4-4'; }

export default function Landing() {
  return (
    <main className="lp">
      <section className="lp-hero">
        <div className="lp-wrap lp-herogrid">
          <div className="lp-herotext">
            {FREE && <div className="lp-pill">In der Testphase kostenlos</div>}
            <h1>Das digitale Berichtsheft, das Azubis wirklich führen.</h1>
            <p className="lp-lead">Azubis sprechen ihren Arbeitstag in Stichpunkten ein, EasyHeft macht daraus den Tagesbericht. Sie als Ausbilder bekommen die fertigen Wochen zur Prüfung und bestätigen mit einem Klick.</p>
            <div className="lp-ctas">
              <a className="btn lp-btnwhite" href="#/registrieren/ausbilder">Als Ausbilder starten</a>
              <a className="btn lp-btnline" href="#/registrieren">Als Azubi starten</a>
            </div>
            <p className="lp-small">Schon ein Konto? <a href="#/anmelden">Hier anmelden</a></p>
          </div>
          <div className="lp-shots" aria-hidden="true">
            <img className="lp-shot-big" src="/start/azubi-tag.webp" alt="" width="1200" height="793" />
            <img className="lp-shot-phone" src="/start/handy-tag.webp" alt="" width="420" height="909" />
          </div>
        </div>
      </section>

      <section className="lp-wrap lp-sec">
        <h2>Was EasyHeft kann</h2>
        <p className="lp-sub">Gemacht für die Baustelle, nicht fürs Büro. Weniger Aufwand für Azubis, pünktlichere Berichte für Sie.</p>
        <div className="lp-features">
          {FEATURES.map(([ic, t, d]) => (
            <div className="lp-feature" key={t}>
              <span className="lp-ico"><Icon d={ic} size={24} /></span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-wrap lp-sec lp-split">
        <div>
          <h2>Für Ausbilderinnen und Ausbilder</h2>
          <ul className="lp-list">
            <li><b>Kein Mitlesen in Echtzeit.</b> Sie sehen nur Wochen, die Ihr Azubi abgegeben hat.</li>
            <li><b>Abgaberhythmus festlegen.</b> Jede Woche, alle zwei oder vier Wochen, mit festem Abgabetag.</li>
            <li><b>Rückmeldung geben.</b> „Bitte Dienstag genauer beschreiben“ und die Woche geht zurück an den Azubi.</li>
            <li><b>Bestätigt mit Name und Datum.</b> Das steht anschließend auch im PDF.</li>
            <li><b>Mehrere Azubis</b> in einer Übersicht, mit allen offenen Abgaben.</li>
          </ul>
        </div>
        <img className="lp-shot" src="/start/ausbilder-pruefen.webp" alt="Ansicht für Ausbilder: eine abgegebene Woche mit fünf Tagesberichten und dem Knopf „Woche bestätigen“" width="1200" height="763" loading="lazy" />
      </section>

      <section className="lp-wrap lp-sec">
        <h2>In drei Schritten eingerichtet</h2>
        <ol className="lp-steps">
          <li><span>1</span><div><h3>Sie legen ein Ausbilder-Konto an</h3><p>E-Mail und Passwort genügen. Danach sehen Sie Ihren sechsstelligen Verbindungscode.</p></div></li>
          <li><span>2</span><div><h3>Ihr Azubi meldet sich an und gibt den Code ein</h3><p>Beruf, Ausbildungsbeginn und Abgabetag einmal eintragen. Lehrjahr und Kalenderwochen rechnet EasyHeft selbst.</p></div></li>
          <li><span>3</span><div><h3>Schreiben, abgeben, bestätigen</h3><p>Ihr Azubi füllt die Tage und gibt die Woche ab. Sie bekommen sie in Ihren Eingang und bestätigen sie.</p></div></li>
        </ol>
        <p className="lp-small lp-center">Gern schicke ich Ihnen eine bebilderte Anleitung als PDF: <a href={'mailto:' + MAIL + '?subject=Anleitung%20EasyHeft'}>{MAIL}</a></p>
      </section>

      <section className="lp-wrap lp-sec lp-split lp-rev">
        <img className="lp-shot" src="/start/pdf.webp" alt="Monats-PDF mit Tagesberichten und dem Vermerk „Digital bestätigt von“" width="1100" height="678" loading="lazy" />
        <div>
          <h2>Rechtlich auf sicherem Boden</h2>
          <ul className="lp-list">
            <li>Seit Oktober 2017 dürfen Ausbildungsnachweise <b>elektronisch geführt</b> werden (§ 13 Satz 2 Nr. 7 BBiG).</li>
            <li>Die Form wird im <b>Ausbildungsvertrag</b> festgelegt (§ 11 Abs. 1 Nr. 12 BBiG). Ein kurzer Vermerk „elektronisch“ genügt.</li>
            <li>Die digitale Bestätigung in EasyHeft ersetzt <b>keine Unterschrift</b> gegenüber der Kammer. Drucken Sie das Monats-PDF aus und unterschreiben Sie es, so wie es Ihre IHK oder HWK verlangt.</li>
            <li>Die Daten liegen auf Servern <b>in der EU</b> (Frankfurt). Details stehen in der <a href="#/datenschutz">Datenschutzerklärung</a>.</li>
          </ul>
        </div>
      </section>

      <section className="lp-wrap lp-sec">
        <div className="lp-story">
          <div className="lp-avatar">S</div>
          <div>
            <h2>Warum es EasyHeft gibt</h2>
            <p>Ich bin Simon. Meine Ausbildung habe ich bei einem Straßenbaubetrieb im Sauerland gemacht, heute studiere ich in Südwestfalen. Das Berichtsheft war damals die lästigste Pflicht der Woche: unübersichtliche Software, kein Diktieren, jeder Krankheitstag einzeln gestempelt. Am Ende wurde vieles zu spät und auf den letzten Drücker geschrieben.</p>
            <p>EasyHeft ist das Werkzeug, das ich mir damals gewünscht hätte. Gerade suche ich die ersten Betriebe, die es mit ihren Azubis ausprobieren und mir ehrlich sagen, was fehlt.</p>
          </div>
        </div>
      </section>

      <section className="lp-wrap lp-sec">
        <div className="lp-cta">
          <div>
            <h2>Mit Ihrem Betrieb testen?</h2>
            <p>{FREE ? 'In der Testphase ist EasyHeft kostenlos und unverbindlich. ' : ''}Schreiben Sie mir, ich helfe gern bei der Einrichtung.</p>
          </div>
          <div className="lp-ctas">
            <a className="btn lp-btnwhite" href={'mailto:' + MAIL + '?subject=EasyHeft%20testen'}>{MAIL}</a>
            <a className="btn lp-btnline" href="#/registrieren/ausbilder">Konto anlegen</a>
          </div>
        </div>
      </section>
      <LegalLinks />
    </main>
  );
}
