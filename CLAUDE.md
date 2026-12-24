# Antreiber – Hinweise für Claude Code

Antworte auf Deutsch (Österreich). Wolfgang (MAYOKA andersch gsund OG, Dornbirn) ist Inhaber, kein Entwickler:
Erkläre Änderungen in Alltagssprache, ohne Fachjargon, und sag am Ende, was er sehen oder testen kann.

## Was die App ist
Selbsttest zu den fünf Antreibern der Transaktionsanalyse (Kahler 1975): 50 eigene Aussagen, Skala 1–5,
Profil als Fünfeck oder Balken (10–50 Punkte, ab 38 „stark“), Vergleich mit dem Test davor, Verlauf (bis 12 Tests, je Antreiber eine Linie),
je Antreiber Stärke, Kehrseite, Stress-Zeichen, Erlaubnis-Satz, Übung. Gleichstand und knappe Werte werden immer genannt.
Werkzeuge: „Gerade jetzt“ (Stress-Zeichen antippen), Erlaubnis-Karte ziehen/merken/teilen (Baukasten je Antreiber: Anlass + Erlaubnis + kleiner Schritt,
über 2.200 Karten, keine Wiederholung, bis alle zu diesem Antreiber gesehen sind), 7-Tage-Übung (jeden Tag ein anderer Schritt).
Seite „Hintergrund“ (`src/hintergrund.html`): Herkunft, Belege und Grenzen des Modells mit Quellen – nur Belegtes eintragen.
**Die 50 Aussagen und ihre Reihenfolge nicht ändern**, sonst sind alte Ergebnisse nicht mehr vergleichbar.
Antreiber-Farben: jedes Paar ist auf Farbschwäche geprüft (hell und dunkel) – Namen stehen immer dabei, Schrift nie in Antreiber-Farbe.
Android-App `at.mayoka.antreiber` (Capacitor 7), sanfter MAYOKA-Hintergrund, läuft ohne Internet, Antworten bleiben auf dem Gerät.
Dazu Web-Fassung auf GitHub Pages (`https://wolfgangtiefenthaler78-sys.github.io/antreiber/`, am iPhone „Zum Home-Bildschirm“)
und ein iPhone-Projekt (`ios/`, Bau nur über GitHub; auf ein iPhone kommt es erst mit Apple-Entwicklerkonto via TestFlight).
Stand Dezember 2026: Test mit ausgewählten Personen, noch nicht in den Stores.
**Völlig getrennt von Atemwetter** (eigenes Projekt, eigene Unterschrift, eigene Releases) – nichts aus Atemwetter verwenden oder verlinken.

## Aufbau
| Teil | Ort |
|---|---|
| Inhalt und Logik (eine Datei) | `src/app.html` (Platzhalter `<!-- RECHTLICHES -->`, `<!-- HINTERGRUND -->`) |
| Datenschutz und Impressum (ein Text für App und Web) | `src/rechtliches.html` (Firmenangaben laut Impressum mayoka.at) |
| Wissenschaftlicher Hintergrund | `src/hintergrund.html` |
| Feste Dateien (Schriften, Logo, Capacitor-Kern) | `static/` |
| Bau: Lader `www/index.html` + Update-Dateien `dist/` + Web-Fassung `web/` (mit Service Worker) | `scripts/build.mjs` (`npm run build`, `npm run android`; `AB_STORE=1` = Fassung für Play Store und iPhone, fragt nie bei GitHub nach) |
| Automatische Prüfung (Ansichten, Testlauf, alte Daten, Löschen, Neuerungen, offline) | `scripts/pruefen.mjs` (`npm run build && npm run pruefen`) |
| Prüfung auf nachgestellten Handys (nur bei GitHub, Bilder unter „Artifacts“) | `scripts/handy-test.mjs` (Android; hell/dunkel nur per Bildschirmfoto prüfen, Playwright stellt die Seite fest auf hell), `scripts/bildpunkte.mjs` (misst Farben in Bildern, auch vom iPhone) |
| Symbole, Startbild, Vorschau- und Store-Bilder aus `assets/icon.svg`, `assets/icon-round.svg` | `scripts/icons.mjs` (nur bei Symbol-Änderung; `ic_launcher_foreground.xml` von Hand gleich halten) |
| Bildschirmfotos für die Stores | `scripts/bilder.mjs` |
| iPhone-Projekt | `ios/` (`npx cap sync ios`; Bau in `.github/workflows/ios.yml`, von Hand starten) |
| Store-Unterlagen (Texte, Bilder, Schritte, Android-Entwicklerprüfung) | `store/` |
| Nativer Stand, Update-Links | `app-meta.json` (`shell` +1 bei Änderungen an Plugins, Berechtigungen, Symbol, `capacitor.config.json`, `android/`) |
| Android-Projekt, Symbol, Startbild; Leisten oben und unten in Seitenfarbe, keine Cookies von GitHub (`MainActivity.java`) | `android/` |
| Prüfen, bauen, veröffentlichen | `.github/workflows/`: `pruefen.yml` (jeder Push auf `claude/…`, vor jeder Veröffentlichung), `android.yml` (Push auf `main` → Release „neueste Version“ mit `.apk` + `.aab`; Datei nicht umbenennen, sonst beginnt die Versionsnummer von vorne), `pages.yml` (Push auf `main` → Web-Fassung) |

## Gespeicherte Daten (localStorage) – Formate nur erweitern, nie brechen
`antreiber-v1` laufender Test `{answers:[50 × 0–5]}` · `antreiber-hist` fertige Tests `[{t,s:{perfekt,stark,beeil,streng,recht}}]` ·
`antreiber-satz` `{k,t,c}` · `antreiber-plan` `{k,on,days,last}` · `antreiber-karten3` gesehene Karten · `ab-…` nur für Neuerungen.
„Alle meine Daten löschen“ entfernt alles mit `antreiber-`. Neue Schlüssel ebenso nennen und in `src/rechtliches.html` ergänzen.

## Selbst-Aktualisierung (nur Android-App von der eigenen Seite; Play Store und TestFlight/App Store aktualisieren selbst)
- Inhalt: App prüft beim Öffnen (höchstens alle 6 h) `releases/latest/download/version.json`, lädt `app.html`, vergleicht die Prüfsumme, zeigt „Jetzt neu laden“.
  Startet eine neue Version nicht sauber, nimmt der Lader wieder die eingebaute.
- Nativ: ist `shell` im Release höher, zeigt die App „Jetzt aktualisieren“ → lädt `antreiber.apk`, Installation über die alte.
- Neue Inhalte müssen auch unter der ältesten verteilten App laufen: keine neuen Dateien aus `static/` voraussetzen, `id="quiz"` muss vorkommen.
- Nach jeder Veröffentlichung mit höherem `shell`: Umstieg von der alten auf die neue App mit den echten Dateien durchspielen (Ergebnis, angefangener Test, Cookies).
  Vorlage: `versuch/umstieg.mjs` und `.github/workflows/versuch.yml` im Commit `ba3e1cf` (danach wieder entfernen). 1.0.10 → 1.0.11 geprüft auf Android 10, 13, 15 (auf Android 12 mit WebView 91 kann `uiautomator` die alte App nicht auslesen).

## Geheimnisse – nie in Code, Commits oder Antworten
`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD` (Alias `antreiber`) nur als GitHub-Secrets; Sicherung bei Wolfgang.

## Regeln
- **Push auf `main` = Veröffentlichung an alle Tester.** Nur nach ausdrücklicher Freigabe durch Wolfgang.
- Einfache Sprache (Sätze kurz, Alltagswörter). Hinweis „keine Diagnose“ und Quelle (Kahler 1975, DOI) bleiben sichtbar.
- Partner-Box nur als „Partner-Angebot“ gekennzeichnet, mit „Kein Ersatz für ärztliche oder psychotherapeutische Behandlung“.
- Stromsparen: keine Dauer-Zeitgeber oder Animationen.
- Links nach außen nur zu mayoka.at, zu Quellen (doi.org), zur eigenen App-Datei und im Rechtstext zu GitHub-Datenschutz und Behörden (`npm run pruefen` achtet darauf).
  Datenschutzerklärung muss zu dem passen, was die App tatsächlich tut (keine Datensammlung).
- Nach Änderungen an der Oberfläche: `npm run build && npm run pruefen`, dazu Bilder bei 320, 390 und 1280 px, hell und dunkel ansehen. Kein horizontales Scrollen.
