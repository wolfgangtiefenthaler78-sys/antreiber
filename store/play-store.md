# Antreiber im Google Play Store veröffentlichen

Derzeit läuft der Test mit ausgewählten Personen, ganz ohne Store. Diese Liste ist für später: Sie führt Schritt für Schritt durch die Play Console.
Stand der Angaben: Dezember 2026.

## Was schon da ist

| Was | Wo |
|---|---|
| Unterschriebene App-Datei für den Store (`.aab`), ohne eigene Suche nach Neuerungen (im Play Store aktualisiert Google) | bei jedem Release: https://github.com/wolfgangtiefenthaler78-sys/antreiber/releases/latest/download/antreiber.aab |
| App-Symbol 512 × 512 | `store/icon-512.png` |
| Vorschaubild 1024 × 500 („Feature-Grafik“) | `store/feature-graphic.png` |
| Bildschirmfotos Handy (1080 × 2340) | `store/screenshots/` (mindestens 2 nötig, 8 vorhanden; neu erzeugen: `npm run build && node scripts/bilder.mjs`) |
| Datenschutzerklärung (öffentlicher Link, Pflicht) | https://wolfgangtiefenthaler78-sys.github.io/antreiber/datenschutz.html |
| Paketname | `at.mayoka.antreiber` |
| Versionsnummer | steigt bei jedem Bau automatisch (1.0.*Laufnummer*) |
| Ziel-Android-Version | 15 (API 35), mindestens Android 6 |

## Vorher ausfüllen

- **App auf Android 16 (API 36) heben.** Google Play nimmt neue Apps seit 31. August 2026 nur noch damit an
  ([Google](https://support.google.com/googleplay/android-developer/answer/11926878)). Für die Test-App zum direkten Herunterladen ist das nicht nötig.
- Impressum und Datenschutz sind vollständig (Firmenangaben laut mayoka.at).
- Prüfen, ob `https://mayoka.at` die richtige Website-Adresse ist (steht im Logo-Link und im Impressum).

## Schritte in der Play Console (https://play.google.com/console)

1. **Entwicklerkonto** anlegen (einmalig 25 US-Dollar). Als Firma (MAYOKA andersch gsund OG) registrieren,
   dafür braucht Google eine D-U-N-S-Nummer der Firma (kostenlos, kann bis zu 28 Tage dauern).
   Mit dem Konto sind auch die Firma und der Paketname bei Google bestätigt (siehe unten „Android-Entwicklerprüfung“).
2. **App erstellen**: Name „Antreiber“, Sprache Deutsch, App (kein Spiel), kostenlos.
3. **App-Signatur**: Google Play App Signing annehmen. Beim ersten Upload fragt Google nach dem Upload-Schlüssel –
   das ist unser bestehender Schlüssel (die `.aab` ist damit unterschrieben), nichts weiter nötig.
4. **Store-Eintrag** (Texte unten), Symbol, Vorschaubild, Bildschirmfotos hochladen.
5. **Datenschutzerklärung**: Link oben eintragen.
6. **App-Inhalte** ausfüllen:
   - Datensicherheit: *Es werden keine Nutzerdaten erhoben oder weitergegeben.* Alle Antworten bleiben auf dem Gerät.
   - Werbung: **Ja.** Beim Ergebnis steht die gekennzeichnete Partner-Box zu MAYOKA. Google zählt auch Werbung für eigene Angebote als Werbung
     ([Google](https://support.google.com/googleplay/android-developer/answer/9859455)).
   - Zielgruppe: 18 und älter. Nicht für Kinder gestaltet.
   - Einstufung des Inhalts (IARC-Fragebogen): Kategorie „Dienstprogramm/Produktivität/…“, alle Fragen mit Nein → „Ab 0“ bzw. „PEGI 3“.
   - Gesundheits-Apps: Ja, „Gesundheit und Fitness“ → Wohlbefinden / Selbsthilfe; keine medizinische Diagnose.
   - Staatliche Apps / Nachrichten-Apps / Finanz: Nein.
7. **Test-Phasen**: Zuerst „Interner Test“ (bis 100 Tester per E-Mail-Liste, sofort nutzbar).
   Nur bei **privaten** Konten (angelegt nach dem 13. November 2023) verlangt Google vorher einen geschlossenen Test mit mindestens 12 Personen über 14 Tage
   ([Google](https://support.google.com/googleplay/android-developer/answer/14151465)). Mit einem Firmenkonto fällt das nach heutigem Stand weg.
8. **Produktion**: `.aab` hochladen, Länder wählen (Österreich, Deutschland, Schweiz oder alle), Veröffentlichung beantragen.
   Prüfung durch Google dauert meist 1–7 Tage.

## Texte für den Store-Eintrag

**Titel (max. 30 Zeichen):** Antreiber – Selbsttest

**Kurzbeschreibung (max. 80 Zeichen):**
Welche inneren Sätze treiben mich an? 50 Aussagen, alles bleibt am Handy.

**Vollständige Beschreibung:**

Viele Menschen tragen innere Sätze mit sich: „Mach keine Fehler!“ „Zeig keine Schwäche!“ „Beeil dich!“ Solche Sätze heißen Antreiber. Sie helfen uns oft. Unter Stress können sie zur Last werden.

Der Antreiber-Selbsttest zeigt in etwa 8 Minuten, welche der fünf Antreiber bei Ihnen stark sind:
• Sei perfekt!
• Sei stark!
• Beeil dich!
• Streng dich an!
• Mach es allen recht!

Das bekommen Sie:
• Ihr Profil als Fünfeck oder Balken
• Ihren Verlauf: Vergleichen Sie bis zu 12 Tests
• Zu jedem Antreiber: Ihre Stärke, die Kehrseite, Stress-Zeichen, ein Erlaubnis-Satz und eine kleine Übung
• „Gerade jetzt“: Tippen Sie an, was gerade in Ihnen passiert. Die App zeigt, welche innere Stimme laut ist und was jetzt helfen kann
• Erlaubnis-Karten: freundliche Sätze an sich selbst, immer neu zusammengestellt, zum Merken und Teilen
• 7-Tage-Übung: jeden Tag ein anderer kleiner Schritt

Ihre Antworten bleiben auf Ihrem Handy. Kein Konto, keine Weitergabe, keine fremde Werbung. Die App läuft auch ohne Internet.

Der Test hilft beim Nachdenken über sich selbst. Er ist keine Diagnose und kein Ersatz für ärztliche oder psychotherapeutische Behandlung. Grundlage: Kahler T. (1975), Transactional Analysis Journal 5(3). Die Aussagen sind eigene Formulierungen.

Eine App von MAYOKA andersch gsund, Dornbirn.

**Kategorie:** Gesundheit & Fitness · **Tags:** Selbsttest, Stress, Persönlichkeit, Achtsamkeit

**Kontakt-E-Mail (Pflicht, wird öffentlich angezeigt):** office@mayoka.at

## Android-Entwicklerprüfung (betrifft auch die App ohne Store)

Google verlangt künftig, dass sich Anbieter von Android-Apps ausweisen, auch wenn die App nicht im Play Store ist.
Ab Jänner 2027 beginnt das weltweit bei sieben Stores und wird über mehrere Monate auf alle Installationswege ausgeweitet
([Ankündigung](https://developer.android.com/blog/posts/android-developer-verification-2027), [Fragen und Antworten](https://developer.android.com/developer-verification/guides/faq)).
Direkte Downloads wie unsere APK sind vorerst nicht betroffen. Einen Termin für Österreich gibt es noch nicht.
Danach lassen sich nicht angemeldete Apps nur noch mit einer zusätzlichen Einrichtung am Handy installieren.

Was dafür nötig ist:
1. Kostenlose D-U-N-S-Nummer für MAYOKA andersch gsund OG besorgen (bis zu 28 Tage).
2. In der Android Developer Console (oder mit dem Play-Konto oben) als Firma anmelden, 25 US-Dollar einmalig.
3. Den Paketnamen `at.mayoka.antreiber` mit unserem App-Schlüssel eintragen. **Ohne den Schlüssel geht das nicht** – die Sicherung gut aufbewahren.
