# EasyHeft – Design

Gilt für die Startseite für Betriebe (`src/screens/Landing.tsx`, `src/landing.css`) und seit 14.12. auch für die App
(Farben und Schrift in `src/index.css`, Klassen `.l` hell und `.d` dunkel).
Gewählt von Simon am 13.12.2026 (Entwurf 4: Basis „Live-Ablauf“, Überschrift zentriert).
Referenz für die Stimmung: Revolut (tiefes Blau oben, darunter ruhiges Weiß).

## Idee

Schlicht, hochwertig, mit wenigen sanften Effekten. Oben dunkel, damit der erste Eindruck nicht zu hell ist,
darunter hell und gut lesbar. Das eine Element, das auffallen darf, ist der **Beispieltag** im Kopfbereich:
Stichpunkte erscheinen, der Knopf wird gedrückt, der Bericht schreibt sich, in Dauerschleife.
Alles andere bleibt ruhig.

## Farben

| Name | Wert | Wofür |
| --- | --- | --- |
| Nacht | `#080D1E` | Kopfbereich, Abschnitt „Rechtlich“ |
| Blau | `#2F5BEA` | Hauptknöpfe, Symbole, Nummern, Lichtschein |
| Blau hell | `#3B68F2` → `#1E3FB8` | Verlauf in den Symbol-Kacheln |
| Grün | `#22C55E` | Tagespunkte, Haken in Listen, „Testphase“-Punkt |
| Grund hell | `#F6F7FA` | Hintergrund der hellen Abschnitte |
| Weiß | `#FFFFFF` | Abschnitt „Ausbilder“, Karten |
| Tinte | `#0A0F1E` | Text auf hell |
| Grau | `#525B70` | Nebentext auf hell |
| Text auf dunkel | `#B9C4DD` | Nebentext auf Nacht |

Dunkle Darstellung (Mond-Knopf): helle Abschnitte werden `#0B1122`, Karten `#131B32`, Text `#E8EDF7`.

Lichtschein im Kopf: zwei weiche radiale Verläufe in Blau über Nacht, keine harten Kanten.

## Schrift

- **Geist** (lokal über `@fontsource/geist`, nicht von Google) für die ganze Startseite, Gewichte 400/500/600/700.
- Große Überschriften eng gesetzt: H1 `clamp(38px, 6.4vw, 80px)`, Zeilenhöhe 1.02, Laufweite −0.045em.
- H2 `clamp(30px, 3.6vw, 46px)`, Laufweite −0.03em. H3 20px, −0.015em. Fließtext 17px, Zeilenhöhe 1.6.
- Keine Großbuchstaben-Etiketten, keine einzelnen eingefärbten Wörter in Überschriften.
- Die App nutzt ebenfalls Geist (Inter nur als Ersatz).

## Abstände und Formen

- Inhaltsbreite max. 1200px, Rand `max(20px, 4vw)`.
- Abschnitte oben/unten `clamp(56px, 8vw, 112px)`.
- Rundungen: Knöpfe 14px, Kacheln 24px, Abschluss-Kasten 28px, Bilder 16px.
- Knöpfe 52px hoch (Fingertippen auf Baustelle, iPad).

## Bewegung

Nur sanft, nichts springt oder poppt. Alles aus bei „Bewegung reduzieren“ (`prefers-reduced-motion`).

1. **Beispieltag:** 9-Sekunden-Schleife (Stichpunkte, Knopfdruck, Bericht erscheint), Mikrofon pulsiert leicht.
2. **Aufrichten:** Der Beispieltag liegt anfangs leicht nach hinten gekippt und richtet sich in den ersten 480px Scrollen auf.
3. **Kacheln „Was EasyHeft kann“:** Genau **eine** Kachel wächst (Faktor 1.045, weiß hinterlegt, Schatten), die anderen treten leicht zurück.
   Mit Maus: die Kachel unter dem Zeiger, auch nach dem Scrollen ohne Mausbewegung.
   Ohne Maus (iPad, Handy): die Kachel in der Bildschirmmitte. Umsetzung in `useFocusTiles`.
   Gleicher Effekt bei „In drei Schritten eingerichtet“ (Klasse `lp-focus` in einem `lp-focusgrid`). Nicht weiter ausdehnen, sonst wird es zu viel.
4. **Bilder steigen auf:** Screenshots gleiten beim Hereinscrollen 48px nach oben (nur Browser mit Scroll-Animationen).

Weiche Kurve für Bewegungen: `cubic-bezier(.2, .9, .25, 1)`, 0.45s.

## Prüfliste vor dem Livegang

- PC (1440), iPad hochkant (820), Handy (390): kein seitliches Scrollen, nichts abgeschnitten.
- Hell und dunkel lesbar.
- Tastatur: sichtbarer Fokusrahmen auf allen Links und Knöpfen.
- Texte der Seite unverändert, außer was Simon freigegeben hat.

## App (Anmelden, Übersicht, Woche, Tag, Ausbilder)

- Kopfzeile: Nacht `#080D1E` mit leichtem blauen Lichtschein oben rechts.
- Anmelden/Registrieren/Passwort: dunkle Bühne mit Lichtschein, Formular als weiße Karte (Rundung 28px).
- Übersichts-Kopf („Hallo …“): Nacht mit blauem Lichtschein, weißer Knopf.
- Hauptknöpfe, Auswahl, Fortschritt: Blau `#2F5BEA`. Tagespunkte grün, „offen“ gedecktes Rot (unverändert).
- Browserleiste (theme-color) und PDF-Akzent im selben Blau bzw. Nacht.

### Rückmeldungen in der App (14.12.)
- KI-Text erscheint Wort für Wort in ca. 1,2 s, Textfeld leuchtet dabei blau. Gespeichert wird immer der ganze Text.
- Nach dem Speichern leuchtet der Tagespunkt (Übersicht) bzw. „Fertig“ (Woche) kurz grün auf.
- Woche abgeben / bestätigen: grünes Häkchen in einer Karte, 1,6 s, dann weg.
- App-Symbol: blauer Verlauf `#4A76F5` → `#1E3FB8` mit weißem Heft.
