import { useEffect, useRef } from 'react';
import '@fontsource/geist/latin-400.css';
import '@fontsource/geist/latin-500.css';
import '@fontsource/geist/latin-600.css';
import '@fontsource/geist/latin-700.css';
import '../landing.css';
import { Icon, I } from '../lib/ui';
import { LegalLinks } from './Legal';

// Testphase kostenlos anzeigen (Simons Entscheidung)
const FREE = true;
const MAIL = 'hallo@easyheft.de';
// Gestaltung: siehe DESIGN.md

const FEATURES: [string, string, string][] = [
  [I.mic, 'Einsprechen statt tippen', 'Nach Feierabend ein paar Stichpunkte einsprechen. Das klappt auch mit Arbeitshandschuhen in der Pause.'],
  [I.spark, 'Fertiger Tagesbericht', 'Aus den Stichpunkten entsteht ein sauberer Berichtstext. Der Azubi liest ihn, passt ihn an und speichert.'],
  [I.pen, 'iPad, Handy und PC', 'Läuft im Browser, ohne Installation. Auf dem iPad geht auch Schreiben mit dem Apple Pencil.'],
  [PLACE_KRANK(), 'Urlaub und Krankheit', 'Ganze Zeiträume mit einem Klick eintragen, statt jeden Tag einzeln. Wochenenden zählen nur, wenn gearbeitet wurde.'],
  [I.check, 'Abgabe und Bestätigung', 'Der Azubi gibt fertige Wochen ab. Sie lesen, bestätigen oder geben mit einer Rückmeldung zurück.'],
  [I.print, 'PDF für die Kammer', 'Wochen-, Monats- und Gesamt-PDF mit Deckblatt, zum Unterschreiben und für die Prüfungsanmeldung.'],
];
function PLACE_KRANK() { return 'M8 2v4M16 2v4|M3 8h18|M4 4h16v17H4z|M9 14l2 2 4-4'; }

// Von stark nach schwach sortiert (Simon, 13.12.)
const TRAINER: [string, string][] = [
  ['Kein Hinterherlaufen mehr.', 'Sie legen Abgaberhythmus und Abgabetag fest: jede Woche, alle zwei oder vier Wochen. Fertige Wochen landen von selbst in Ihrem Eingang.'],
  ['Rückmeldung mit einem Klick.', '„Bitte Dienstag genauer beschreiben“ und die Woche geht zurück an den Azubi.'],
  ['Alles geordnet in einem PDF.', 'Bestätigte Wochen mit Name und Datum, als Monats-PDF zum Unterschreiben und als Gesamt-PDF für die Prüfungsanmeldung.'],
  ['Mehrere Azubis', 'in einer Übersicht, mit allen offenen Abgaben.'],
  ['Kein Mitlesen in Echtzeit.', 'Sie sehen nur Wochen, die Ihr Azubi abgegeben hat.'],
];

const STEPS: [string, string, string][] = [
  ['Sie legen ein Ausbilder-Konto an', 'E-Mail und Passwort genügen. Danach sehen Sie Ihren sechsstelligen Verbindungscode.', 'In der Testphase ohne Kosten und ohne Installation. Den Code geben Sie Ihrem Azubi einfach mündlich oder per WhatsApp weiter.'],
  ['Ihr Azubi meldet sich an und gibt den Code ein', 'Beruf, Ausbildungsbeginn und Abgabetag einmal eintragen. Lehrjahr und Kalenderwochen rechnet EasyHeft selbst.', 'Das klappt am Handy, iPad oder PC in wenigen Minuten. Danach sehen Sie Ihren Azubi in Ihrer Übersicht.'],
  ['Schreiben, abgeben, bestätigen', 'Ihr Azubi füllt die Tage und gibt die Woche ab. Sie bekommen sie in Ihren Eingang und bestätigen sie.', 'Passt etwas nicht, geben Sie die Woche mit einer Rückmeldung zurück. Bestätigte Wochen stehen mit Ihrem Namen und Datum im PDF.'],
];

// Beispieltag aus der App, läuft als Schleife im Kopfbereich
function Demo() {
  return (
    <div className="lp-demo" aria-hidden="true">
      <div className="lp-dtop">
        <span className="lp-dday">Dienstag</span>
        <span className="lp-dmeta">08.12.2026 · KW 50</span>
        <span className="lp-dots">{[1, 1, 0, 0, 0].map((d, i) => <i key={i} className={d ? '' : 'o'} />)}</span>
      </div>
      <div className="lp-dchips"><span className="on">Betrieb</span><span>Berufsschule</span><span>Überbetrieblich</span></div>
      <div className="lp-dnotes">
        <span className="lp-dmic"><Icon d={I.mic} size={22} /></span>
        <div><span>KG-Rohre DN 150 verlegt</span><span>an Schacht angeschlossen</span><span>Gefälle mit Rohrlaser geprüft</span></div>
      </div>
      <div className="lp-dbtn"><Icon d={I.spark} size={18} /> Text neu erstellen</div>
      <div className="lp-dtext"><span>KG-Rohre DN 150 verlegt und an den Schacht angeschlossen. Das Gefälle habe ich mit dem Rohrlaser geprüft und die Leitung anschließend in Sand eingebettet.</span></div>
    </div>
  );
}

// Genau eine Kachel je Bereich hervorheben: mit Maus die unter dem Zeiger (auch nach dem Scrollen), ohne Maus die in der Bildschirmmitte
function useFocusTiles<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const grid = ref.current;
    if (!grid) return;
    const items = Array.from(grid.children) as HTMLElement[];
    let mx = -1, my = -1, mouse = false;
    const set = (el: HTMLElement | null) => {
      items.forEach((i) => i.classList.toggle('on', i === el));
      grid.classList.toggle('act', !!el);
    };
    const underMouse = () => {
      const el = document.elementFromPoint(mx, my);
      const art = el?.closest('.lp-focus');
      return items.find((i) => i === art) ?? null;
    };
    const nearest = () => {
      const r = grid.getBoundingClientRect();
      if (r.bottom < innerHeight * 0.2 || r.top > innerHeight * 0.8) return null;
      const c = innerHeight / 2;
      let best: HTMLElement | null = null, d = Infinity;
      for (const i of items) {
        const b = i.getBoundingClientRect();
        const dd = Math.abs((b.top + b.bottom) / 2 - c);
        if (dd < d) { d = dd; best = i; }
      }
      return best;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouse = true; mx = e.clientX; my = e.clientY;
      set(underMouse());
    };
    const onScroll = () => set(mouse ? underMouse() : nearest());
    const onTouch = () => { mouse = false; };
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('touchstart', onTouch, { passive: true });
    return () => {
      removeEventListener('pointermove', onMove);
      removeEventListener('scroll', onScroll);
      removeEventListener('touchstart', onTouch);
    };
  }, []);
  return ref;
}

export default function Landing() {
  const tiles = useFocusTiles<HTMLDivElement>();
  const steps = useFocusTiles<HTMLOListElement>();
  return (
    <main className="lp">
      <section className="lp-hero">
        <div className="lp-in lp-herotext">
          {FREE && <div className="lp-pill">In der Testphase kostenlos</div>}
          <h1>Das digitale Berichtsheft, das Azubis wirklich führen.</h1>
          <p className="lp-lead">Azubis sprechen ihren Arbeitstag in Stichpunkten ein, EasyHeft macht daraus den Tagesbericht. Sie als Ausbilder bekommen die fertigen Wochen zur Prüfung und bestätigen mit einem Klick.</p>
          <div className="lp-ctas">
            <a className="lp-btn lp-pri" href="#/registrieren/ausbilder">Als Ausbilder starten</a>
            <a className="lp-btn lp-sec" href="#/registrieren">Als Azubi starten</a>
          </div>
          <p className="lp-small">Schon ein Konto? <a href="#/anmelden">Hier anmelden</a></p>
        </div>
        <div className="lp-stage"><Demo /></div>
      </section>

      <section className="lp-band lp-feats">
        <div className="lp-in">
          <div className="lp-head">
            <h2>Was EasyHeft kann</h2>
            <p className="lp-sub">Gemacht für die Baustelle, nicht fürs Büro. Weniger Aufwand für Azubis, pünktlichere Berichte für Sie.</p>
          </div>
          <div className="lp-grid lp-focusgrid" ref={tiles}>
            {FEATURES.map(([ic, t, d]) => (
              <article className="lp-feat lp-focus" key={t}>
                <span className="lp-ico"><Icon d={ic} size={26} width={2} /></span>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-band lp-white">
        <div className="lp-in lp-split">
          <div>
            <h2>Für Ausbilderinnen und Ausbilder</h2>
            <ul className="lp-list">
              {TRAINER.map(([b, t]) => <li key={b}><b>{b}</b> {t}</li>)}
            </ul>
          </div>
          <img className="lp-shot lp-rise" src="/start/ausbilder-pruefen.webp" alt="Ansicht für Ausbilder: eine abgegebene Woche mit fünf Tagesberichten und dem Knopf „Woche bestätigen“" width="1200" height="763" loading="lazy" />
        </div>
      </section>

      <section className="lp-band">
        <div className="lp-in">
          <h2>In drei Schritten eingerichtet</h2>
          <ol className="lp-steps lp-focusgrid" ref={steps}>
            {STEPS.map(([h, p, more], i) => <li className="lp-focus" key={h}><span className="lp-num">{i + 1}</span><h3>{h}</h3><p>{p}</p><p className="lp-more">{more}</p></li>)}
          </ol>
          <p className="lp-small lp-center">Gern schicke ich Ihnen eine bebilderte Anleitung als PDF: <a href={'mailto:' + MAIL + '?subject=Anleitung%20EasyHeft'}>{MAIL}</a></p>
        </div>
      </section>

      <section className="lp-band lp-dark">
        <div className="lp-in lp-split lp-rev">
          <img className="lp-shot lp-rise" src="/start/pdf.webp" alt="Monats-PDF mit Tagesberichten und dem Vermerk „Digital bestätigt von“" width="1100" height="678" loading="lazy" />
          <div>
            <h2>Rechtlich auf sicherem Boden</h2>
            <ul className="lp-list">
              <li>Seit Oktober 2017 dürfen Ausbildungsnachweise <b>elektronisch geführt</b> werden (§ 13 Satz 2 Nr. 7 BBiG).</li>
              <li>Die Form wird im <b>Ausbildungsvertrag</b> festgelegt (§ 11 Abs. 1 Nr. 12 BBiG). Ein kurzer Vermerk „elektronisch“ genügt.</li>
              <li>Die digitale Bestätigung in EasyHeft ersetzt <b>keine Unterschrift</b> gegenüber der Kammer. Drucken Sie das Monats-PDF aus und unterschreiben Sie es, so wie es Ihre IHK oder HWK verlangt.</li>
              <li>Die Daten liegen auf Servern <b>in der EU</b> (Frankfurt). Details stehen in der <a href="#/datenschutz">Datenschutzerklärung</a>.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="lp-band">
        <div className="lp-in">
          <div className="lp-story">
            <div className="lp-avatar">S</div>
            <div>
              <h2>Warum es EasyHeft gibt</h2>
              <p>Ich bin Simon. Meine Ausbildung habe ich bei einem Straßenbaubetrieb im Sauerland gemacht, heute studiere ich in Südwestfalen. Das Berichtsheft war damals die lästigste Pflicht der Woche: unübersichtliche Software, kein Diktieren, jeder Krankheitstag einzeln gestempelt. Am Ende wurde vieles zu spät und auf den letzten Drücker geschrieben.</p>
              <p>EasyHeft ist das Werkzeug, das ich mir damals gewünscht hätte. Gerade suche ich die ersten Betriebe, die es mit ihren Azubis ausprobieren und mir ehrlich sagen, was fehlt.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-band lp-final">
        <div className="lp-in">
          <div className="lp-cta">
            <div>
              <h2>Mit Ihrem Betrieb testen?</h2>
              <p>{FREE ? 'In der Testphase ist EasyHeft kostenlos und unverbindlich. ' : ''}Schreiben Sie mir, ich helfe gern bei der Einrichtung.</p>
            </div>
            <div className="lp-ctas">
              <a className="lp-btn lp-pri" href={'mailto:' + MAIL + '?subject=EasyHeft%20testen'}>{MAIL}</a>
              <a className="lp-btn lp-sec" href="#/registrieren/ausbilder">Konto anlegen</a>
            </div>
          </div>
        </div>
      </section>
      <LegalLinks />
    </main>
  );
}
