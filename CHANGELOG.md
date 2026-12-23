# Changelog

Alle nennenswerten Änderungen an MediaVault. Jede Version listet die Funktionen auf, die sie
hinzugefügt hat. Neue Änderungen sammeln sich unter **Unveröffentlicht**, bis eine neue Version
benannt wird.

## [Unreleased]

### Oberfläche
- Glocke mit Benachrichtigungen: meldet Releases geplanter Titel, neue Staffeln und
  Steam-Sales von der Wunschliste (mit Mindestrabatt), einzeln abschaltbar unter
  Einstellungen › Benachrichtigungen. „Rabatte prüfen“ an der Wunschliste in der Bibliothek schaut
  sofort nach. Benachrichtigungen lassen sich einzeln oder alle auf einmal entfernen.
- Suche verzeiht falsche oder fehlende Leerzeichen, Tippfehler und römische Zahlen; die Titelsuche
  startet ab dem ersten Buchstaben und findet auch halbe Wörter.
- Neues Logo: ein M mit leuchtendem V, in Kopfzeile, Anmeldung, Browser-Tab und als App-Icon.
- Einstellungen neu geordnet: feste Bereiche links, Unterseiten als Reiter,
  Erklärungen hinter einem kleinen i. Neuer Bereich „Design“ mit Akzentfarbe, Hintergründen und
  Avatar-Rahmen an einem Ort.
- Einstellungen › Über: Datenquellen mit den Hinweisen, die TMDB und JustWatch verlangen.
- Einstellungen › Konto › Konto löschen: entfernt das Konto und alle Daten endgültig, mit Passwortabfrage.
- Datenschutzerklärung, auch ohne Anmeldung lesbar (Link unter der Anmeldung und in Einstellungen › Über).
- Gespeicherte Filmdaten von TMDB werden spätestens nach fünf Monaten aufgefrischt; von Hand
  geänderte Details bleiben.
- Einstellungen › Konto › Backup: alle Einträge, Listen, Favoriten und Einstellungen als Datei
  herunterladen.
- Einstellungen › Bibliothek › Karten: Titel, Bewertung, Status, Datum und Symbole auf den Karten
  einzeln ein- und ausschalten, mit Vorschau.
- Profil: Bewertungen ohne Kasten, „Abgeschlossen“ mit Jahresauswahl und „Bibliothek nach
  Status“ als kompakte Karten mit Anteilsbalken nebeneinander, neuer Hover bei den Favoriten.
- Profil: Bibliothekswert, also was deine Spiele ohne Rabatt bei Steam kosten, auch bei Freunden.
  „Ohne Steam-Preis“ unter Einstellungen › Bibliothek prüfen zeigt, welche Spiele fehlen und warum.
- Aufklappbare Abschnitte in Bibliothek und Erfolgen ruhiger gestaltet, mit Animation beim Auf- und
  Zuklappen; die ganze Zeile ist klickbar.
- Neuer Profil-Hintergrund „Eisnacht“ mit passendem Avatar-Rahmen „Eis“.
- Alle Avatar-Rahmen schließen ohne Lücke ans Bild an; Neon-Stadt mit neuem Rahmen aus Leuchtröhren
  und ruhigerem Regen.
- Bewegter Hintergrund hinter allen Seiten, passend zu den fünf Profil-Hintergründen: Glühwürmchen,
  Polarlicht, Neon-Regen mit fliegenden Autos, goldener Lichtstaub oder Schneeflocken
  (Einstellungen › Design).
- Animierte Profilbilder: GIF und WebP bis 8 MB, mit klaren Meldungen beim Hochladen.
- Eintragsfenster neu geordnet: Status als leuchtende Pillen, nur noch Felder, die zum Status
  passen, Zeitraum als ein kompaktes Feld mit „Heute“ und „Gestern“. Pausierte und abgebrochene
  Titel haben kein Enddatum mehr; der Tag bleibt im Tagebuch.
- Karten: stärkeres Leuchten beim Überfahren, dazu nur Titel, Sterne, Status und eine passende
  Angabe. Karten sind auch per Tastatur bedienbar.
- Details zeigen nur noch Angaben, die einen Wert haben; beim Bearbeiten sind weiter alle Felder da.
- Titel ohne Cover zeigen eine dunkle Kachel mit Symbol und Name.
- Navigation: Nur der aktive Punkt ist hervorgehoben. Profilkopf ohne Lücke neu angeordnet.

### Bibliothek
- Filter „Streaming“: zeigt nur Titel, die gerade bei Netflix, Disney+ und Co. laufen.
- Neue Filterleiste mit Pillen, Trefferzahl und einzeln entfernbaren Filtern.
- Genre-Filter mit Anzahl je Genre, wahlweise „Eines davon“ oder „Alle“; auch in der
  Zufallsauswahl.
- Die Suche findet auch Reihe, Entwickler, Regie, Serienschöpfer, Autor und Originaltitel.

### Einträge
- „Läuft bei“: Filme, Serien und Anime zeigen, bei welchen Diensten sie in Deutschland laufen
  (Daten von JustWatch über TMDB).
- Das Eintragsfenster leuchtet in den Farben des Covers.
- Gesehene Serien und Anime zeigen immer den vollen Fortschritt.
- Ein neu eingetragenes Enddatum verschwindet wieder, wenn der Titel zurück auf aktiv oder geplant geht.
- Wer einen Titel auf „Abgeschlossen“, „Gesehen“ oder „Gelesen“ stellt, bekommt das heutige
  Enddatum vorausgefüllt.
- „Staffel 3 beginnen“ legt nach einer gesehenen Staffel die nächste vorausgefüllt an.
- Die Zurück-Taste schließt das Eintragsfenster, statt die Seite zu verlassen.

### Mediendetails und Suche
- Details kopieren und in einen anderen Eintrag desselben Medientyps einfügen.
- Details lassen sich von Hand ausfüllen, ohne ein Suchergebnis auszuwählen.

### Tagebuch
- Tag anklicken und direkt einen Titel eintragen, auf Wunsch mit Spielzeit oder Folgen; mit
  „Rückgängig“.
- Spiele und DLC: Jeder Tagebuch-Tag kann eine eigene Spielzeit haben; von Hand eintragbar,
  der Steam-Sync addiert neue Spielzeit automatisch zum zuletzt gespielten Tag.
- Serien und Anime: Jeder Tagebuch-Tag kann die Zahl der gesehenen Episoden haben, per
  Eingabe oder Pfeilen. Die Übersicht zeigt den Fortschritt (z. B. „4 von 12“), mit Pfeilen zum Korrigieren von Hand.

### Recap
- Drei neue Folien ab dem Recap 2027: „Dein Spieljahr“ (Stunden, Spieltage, Top-Spiele),
  „Dein Serienjahr“ (Episoden, Serientage, Top-Serien) und „Marathon-Tage“ (längster Spieltag,
  meiste Episoden an einem Tag).
- Neue Folie „Tempo“: der schnellste und der längste Abschluss des Jahres, vom Start- bis zum
  Abschlusstag (ohne Filme).
- Neue Folie „Erfolge“: Zahl der im Jahr freigeschalteten Erfolge, Aufteilung nach Seltenheit
  und die drei seltensten. In der Freundesansicht bleiben geheime Erfolge verborgen, die man
  selbst noch nicht gefunden hat.
- Die Folien bauen sich animiert auf: Überschrift, Zahlen, Karten und Poster erscheinen
  nacheinander, Diagrammbalken wachsen und der höchste Balken leuchtet kurz auf.
- Eigene Animationen für einzelne Folien: Top-5-Reihen zählen von Platz 5 zu Platz 1 herunter,
  die seltensten Erfolge drehen sich wie Karten um, der Jahresvergleich zeigt zwei Balken pro
  Wert und „Alt vs. neu“ einen Zeitstrahl vom ältesten Titel bis zum Recap-Jahr.
- Die Spielzeit im Recap wird ab 2027 aus den Tageswerten des Tagebuchs berechnet und zeigt
  damit die tatsächlich im Jahr gespielte Zeit.

### Steam-Sync
- Eigener Steam-API-Schlüssel in den Sync-Einstellungen: Damit entstehen automatische
  Tagebuch-Tage auch dann, wenn der Server-Schlüssel zu einem anderen Steam-Konto gehört.

### Behoben
- Unvollständige oder ungültige Datumseingaben löschen das gespeicherte Datum nicht mehr, und
  Zwischenstände beim Tippen landen nicht mehr als Tag im Tagebuch.
- Entfernen und Schließen mit ungespeicherten Änderungen fragen vorher nach.
- Schnelles Mehrfachklicken auf Speichern legt keine doppelten Einträge mehr an.
- Wechsel zwischen Spiel und DLC oder Serie und Anime behält die Details.
- Speichern aktualisiert nur den geänderten Eintrag, statt die ganze Bibliothek neu zu laden.
- Bibliothek und Listen bleiben sichtbar, wenn das Nachladen fehlschlägt.
- Die Suche findet Treffer auch in eingeklappten Abschnitten.
- Abgebrochene und pausierte Titel erscheinen in Aktivität und Tagebuch nicht mehr als „Beendet“.
- Fortschrittsbalken der Erfolg-Kategorien werden wieder gefüllt angezeigt.
- Aktivität: Titel sind auf dem Tablet wieder lesbar.
- Einstellungen: Fehler beim Speichern werden angezeigt, neue Standards gelten sofort.
- Neue Listeneinträge landen immer am Ende, gelöschte neue Listen verschwinden sofort.
- Steam-Sync: Ein veralteter Prüfdialog zählt Spielzeit nicht mehr doppelt.
- Erste Anfrage nach einer getrennten Datenbank-Verbindung schlägt nicht mehr fehl.

## [1.0.2] - 2026-12-06

### Behoben
- Steam-Sync: Späte Spielsitzungen landen jetzt am lokalen Tag statt am UTC-Tag (vorher oft
  einen Tag zu früh im Tagebuch).

## [1.0.1] - 2026-11-29

### Mediendetails und Suche
- Bearbeitungsmodus für den Details-Tab (Stift-Symbol): jedes Detail von Hand bearbeiten, mit
  Dropdowns, die Werte aus deiner Bibliothek vorschlagen (z. B. Genres), Datumsauswahl und
  Zahlenfeldern.

### Behoben
- Cover-Details: Die Eingabe einer TMDB-ID für Filme, Serien oder Anime lädt beim Übernehmen
  jetzt Cover und Details (auch eine Staffel über `tmdb_tv_<id>_s<n>`), wie IGDB-IDs bei Spielen.

## [1.0] - 2026-11-29

Erste vollständige Version.

### Bibliothek
- Sechs Medientypen erfassen: Spiele, DLC, Filme, Serien, Anime und Bücher.
- Status je Typ: Am Spielen/Am Schauen/Am Lesen, Abgeschlossen/Gespielt/Gesehen/Gelesen,
  Pausiert, Abgebrochen, Backlog, Wunschliste und Merkliste.
- Serien und Anime pro Staffel eintragen, mit der Option, den Staffelnamen auszublenden.
- Bewertungen von 1 bis 10 (0 = unbewertet), Favoriten, persönliche Notizen, Start- und
  Abschlussdatum, Wiederholungen mit Zähler, gespielte Plattform und Spielzeit.
- Sortierung nach Titel, Status, Start-/Abschlussdatum, Monat, Jahr, Bewertung oder zuletzt
  gespielt; die Bibliothek wird passend dazu in einklappbare Abschnitte gruppiert.
- Filter für Medientyp, Status, Bewertung und Favoriten sowie unscharfe Titelsuche.
- Fünf Kartengrößen.
- Zufallsauswahl aus deiner Bibliothek.

### Mediendetails und Suche
- Medien-Dialog mit den Tabs Übersicht, Details, Tagebuch, Notizen und Freunde.
- Titelsuche mit automatischen Covern und Details:
  - IGDB für Spiele und DLC (Entwickler, Reihen, Genres, Plattformen und mehr)
  - TMDB für Filme, Serien und Anime, inklusive Staffelauswahl
  - Open Library für Bücher
- Cover-URL und externe ID per Klick auf das Cover bearbeiten.
- Bibliothek-Check: durchsucht die Bibliothek nach fehlenden Details und ergänzt sie nach
  deiner Prüfung.

### Tagebuch
- Die Tage eintragen, an denen du etwas gespielt, geschaut oder gelesen hast.
- Tagebuch-Seite als Kalender mit allen Einträgen eines Tages, einem Popover bei mehr als
  drei Einträgen an einem Tag und einer Jahresauswahl.

### Listen
- Eigene Listen mit Name und Beschreibung.
- Titel hinzufügen und per Drag-and-drop umsortieren.

### Profil und Statistiken
- Profilseite mit Abschlusszahlen (gesamt und dieses Jahr), Diagramm der Bewertungsverteilung
  (Klick auf eine Bewertung zeigt ihre Titel), Statuszahlen und einem Zähler für Unbewertetes.
- Highlights: Beitrittsdatum, aktive Tage, aktuelle und längste Serie, Spielzeit und
  verbrachte Zeit.
- Favoriten-Vitrine: fünf Plätze insgesamt und je Medientyp, mit eigenen Covern.
- Letzte Aktivität auf dem Profil und eine vollständige Aktivitätsseite.
- Avatar-Upload (S3-kompatibler Speicher).
- Animierte Profilhintergründe und passende Avatar-Rahmen: Wald, Polarlicht, Stadt und Meer.
- Einzelne Profilabschnitte ausblenden.

### Erfolge und Level
- Erfolgsreihen mit den Stufen Bronze, Silber, Gold, Platin und Mythisch in sieben
  Kategorien: Sammlung, Abschluss, Zeit, Hingabe, Kritik, Entdecker und Jahrgänge.
- Endlose Reihen, die nach der letzten Stufe Bonussterne vergeben.
- Jährliche Jahrgangs-Herausforderungen, die jedes Jahr neu starten.
- Geheime Erfolge aus deiner Bibliothek und versteckte Easter Eggs in der App selbst.
- XP für abgeschlossene Titel (+10), Tagebuch-Tage (+5), freigeschaltete Stufen (+20 bis +500)
  und Bonussterne (+250).
- Sammler-Level mit Rängen und Medaillon-Metallen; jedes Level kostet 40 XP mehr als das davor.
- Erfolge-Seite mit Level-Übersicht, Highlights, Kategorie-Navigation, Filtern, Sortierung,
  Suche und einklappbaren Kategorien.

### Jahresrückblick
- Animierter Jahresrückblick mit Folien zu Gesamtzahlen, Gewohnheiten, Top-Genres und
  -Machern, Covern, lustigen Vergleichen und Freunden.
- Rückblick-Karte zum Herunterladen; der Rückblick eines Jahres wird am 1. Januar des
  Folgejahres freigeschaltet.

### Freunde
- Freunde per Benutzername hinzufügen.
- Freundesansicht: Profil, Bibliothek, Listen und Erfolge eines Freundes ansehen
  (noch nicht gefundene Geheimnisse bleiben verborgen).
- Im Medien-Dialog sehen, welche Freunde denselben Titel eingetragen haben.

### Steam-Sync
- Steam-Konto verbinden und Spielzeit synchronisieren.
- Änderungen vor dem Übernehmen prüfen; Spiele ignorieren, die nicht synchronisiert werden sollen.
- Einstellungen für automatische Synchronisierung, Prüfung vor dem Übernehmen,
  Statusänderungen, Übernahme der Steam-Gesamtspielzeit, Hinzufügen neuer Spiele (aus, nur neue,
  alle), Tagebuch-Tage (aus, nur neue, alle) und Mindestspielzeit.

### Einstellungen
- Konto: Benutzername und Passwort ändern.
- Darstellung: Primärfarbe und Sprache (Englisch und Deutsch).
- Bibliothek-Standards: Sortierung, Kartengröße und Medientyp.
- Profil: Hintergrund, Avatar-Rahmen und sichtbare Abschnitte.

### Konten und Sicherheit
- Registrierung und Login mit bcrypt-gehashten Passwörtern und JWT-Login-Tokens.
- Jeder Benutzer sieht und ändert nur seine eigenen Daten.

### Betrieb
- Versionierte Datenbankmigrationen mit Alembic, bei Bedarf ausgeführt.
- Nächtliche verschlüsselte Datenbank-Backups mit automatischem Wiederherstellungstest.
