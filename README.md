# EasyHeft

Digitales Berichtsheft für Azubis (Start: Baubranche). Web-App für iPad, Handy und PC.

## Technik in einem Satz
React-Web-App (Vite) · Daten und Login bei Supabase (EU, Frankfurt) · online über Vercel.

## Einrichten (einmalig)
1. **Supabase:** Projekt in Region Frankfurt anlegen. Im *SQL Editor* den Inhalt von `supabase/schema.sql` einfügen und *Run* drücken.
   Danach genauso `supabase/etappe4.sql` ausführen (Ausbilder-Konto: Verbinden per Code, Abgabe, Bestätigen/Zurückgeben).
   Unter *Authentication → Sign In / Providers → Email* „Confirm email“ ausschalten.
2. **Vercel:** „Add New → Project“, dieses Repository importieren, *Deploy*. Supabase-Adresse und öffentlicher (publishable) Schlüssel stehen in `src/lib/store.ts`.

Mit `VITE_LOCAL=1` startet die App im **Testmodus**: Alles funktioniert, aber die Daten bleiben nur im Browser.

## Lokal starten (für Entwickler)
```
npm install
npm run dev
```

## Etappen
1. Login, Einrichtung, Übersicht, Wochen und Tage eintragen ✅
2. Einsprechen + KI-Text, Urlaub/Krank für ganze Zeiträume
3. PDFs, Erinnerung, offline, Homescreen
4. Ausbilder-Konto: Abgabe, Bestätigen, Feedback, Unterschrift
