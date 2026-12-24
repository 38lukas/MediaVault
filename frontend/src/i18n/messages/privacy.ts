import type { Messages } from '../types';

// Privacy policy. Keep it in line with what the backend stores and which services are used.
export const privacyMessages = {
  'privacy.title': { en: 'Privacy policy', de: 'Datenschutzerklärung' },
  'privacy.date': { en: 'As of December 2026', de: 'Stand: Dezember 2026' },
  'privacy.back': { en: 'Back to MediaVault', de: 'Zurück zu MediaVault' },

  'privacy.controller': { en: 'Who is responsible', de: 'Verantwortlich' },
  'privacy.controller.text': {
    en: 'MediaVault is a private, non-commercial project by {name}. For any question about your data, write to {email}.',
    de: 'MediaVault ist ein privates, nicht kommerzielles Projekt von {name}. Bei allen Fragen zu deinen Daten schreib an {email}.',
  },

  'privacy.account': { en: 'What is stored', de: 'Was gespeichert wird' },
  'privacy.account.text': {
    en: 'Your account: username, password (only as a hash, never in plain text), join date, settings and, if you upload one, your profile picture. Username and password are needed for an account, everything else is up to you.\nYour library: entries, ratings, notes, journal days, playtimes, lists, favorites, friends, achievements and notifications.\nYour choices: who can see you and what others see, the media types and streaming services you use, the language of titles, how ratings are shown, and the status and end date of new entries.\nThis is needed to run your account (Art. 6(1)(b) GDPR).',
    de: 'Dein Konto: Benutzername, Passwort (nur als Hash, nie im Klartext), Beitrittsdatum, Einstellungen und, wenn du eins hochlädst, dein Profilbild. Benutzername und Passwort sind für ein Konto nötig, alles andere ist freiwillig.\nDeine Bibliothek: Einträge, Bewertungen, Notizen, Tagebuchtage, Spielzeiten, Listen, Favoriten, Freunde, Erfolge und Benachrichtigungen.\nDeine Auswahl: wer dich sehen darf und was andere sehen, genutzte Medientypen und Streamingdienste, Sprache der Titel, Anzeige der Bewertungen sowie Status und Enddatum neuer Einträge.\nDas ist nötig, um dein Konto zu betreiben (Art. 6 Abs. 1 lit. b DSGVO).',
  },

  'privacy.friends': { en: 'What others can see', de: 'Was andere sehen' },
  'privacy.friends.text': {
    en: 'You decide who can see you, under Settings › Privacy: everyone who adds your username, only people you have added too, or nobody. New accounts start with "only people you have added too". Accounts from before this choice existed stay with "everyone" until you change it; then anyone with an account who adds your username sees you without you having to agree.\nWhoever may see you sees your profile and your library with status, rating, start and end date and playtime, and also your journal, your lists and your library value, unless you turn these off. Whatever you turn off or hide on your profile page is not sent to others at all. Nobody but you ever sees your notes.\nOn the Friends page you see who has added you, and you can remove yourself from their list. People you add see your username there too, and your profile picture unless you chose "nobody". Anyone who has the address of the picture file can open it. You can delete the picture at any time under Settings › Design; the file is then deleted.\nWhen someone signs up, MediaVault says whether a username is taken. That way others can find out that a name exists.',
    de: 'Wer dich sehen darf, entscheidest du unter Einstellungen › Privatsphäre: alle, die deinen Benutzernamen hinzufügen, nur Leute, die du auch hinzugefügt hast, oder niemand. Neue Konten starten mit „nur Leute, die du auch hinzugefügt hast“. Konten aus der Zeit vor dieser Auswahl bleiben bei „alle“, bis du es änderst; dann sieht dich jeder mit einem Konto, der deinen Benutzernamen hinzufügt, ohne dass du zustimmen musst.\nWer dich sehen darf, sieht dein Profil und deine Bibliothek mit Status, Bewertung, Start- und Enddatum und Spielzeit, außerdem dein Tagebuch, deine Listen und deinen Bibliothekswert, wenn du sie nicht abschaltest. Was du abschaltest oder auf deiner Profilseite ausblendest, wird gar nicht erst an andere gesendet. Deine Notizen sieht niemand außer dir.\nAuf der Seite „Freunde“ siehst du, wer dich hinzugefügt hat, und kannst dich aus der Liste dieser Person entfernen. Wen du hinzufügst, der sieht dort ebenso deinen Benutzernamen und dein Profilbild, außer du hast „niemand“ gewählt. Die Bilddatei selbst kann jeder öffnen, der ihre Adresse kennt. Du kannst das Bild jederzeit unter Einstellungen › Design löschen, dann wird auch die Datei gelöscht.\nBeim Registrieren sagt MediaVault, ob ein Benutzername vergeben ist. So können andere herausfinden, dass es einen Namen gibt.',
  },

  'privacy.steam': { en: 'Steam', de: 'Steam' },
  'privacy.steam.text': {
    en: 'Only if you connect Steam: your SteamID, your Steam name, your games with playtime and last played date and, if you enter one, your own Steam API key are stored in the USA. While Steam is connected, playtimes can be fetched when you open the app; you can turn that off or disconnect Steam in the settings. MediaVault never gets your Steam password.',
    de: 'Nur wenn du Steam verbindest: Gespeichert werden in den USA deine SteamID, dein Steam-Name, deine Spiele mit Spielzeit und letztem Spieldatum und, falls du einen einträgst, dein eigener Steam-API-Schlüssel. Solange Steam verbunden ist, können beim Öffnen der App Spielzeiten abgerufen werden; das kannst du in den Einstellungen abschalten oder Steam dort trennen. Dein Steam-Passwort bekommt MediaVault nie.',
  },

  'privacy.hosting': { en: 'Where the data is', de: 'Wo die Daten liegen' },
  'privacy.hosting.text': {
    en: 'These companies process data for MediaVault:\n• Render Services, Inc.: website and server (Virginia, USA). Technical access data such as your IP address is processed on every visit. To limit wrong passwords and mass sign-ups, the server also keeps your IP address in its working memory: a failed login counts for 15 minutes, a sign-up for one hour. After a successful login it remembers the address together with your username, so nobody can lock you out. None of this is written to the database, and all of it is gone when the server restarts.\n• Databricks, Inc. (Neon): database (Ohio, USA).\n• Cloudflare, Inc.: profile pictures. They can be opened by anyone who has the address of the picture.\n• GitHub, Inc.: encrypted daily backups of the database.\nThe data is therefore transferred to the USA. According to their own statements, these companies are certified under the EU-U.S. Data Privacy Framework, for which there is an adequacy decision of the EU Commission (Art. 45 GDPR). Secure and reliable operation is a legitimate interest (Art. 6(1)(f) GDPR).',
    de: 'Diese Firmen verarbeiten Daten für MediaVault:\n• Render Services, Inc.: Website und Server (Virginia, USA). Bei jedem Besuch werden technische Zugriffsdaten wie deine IP-Adresse verarbeitet. Um falsche Passwörter und massenhafte Registrierungen zu begrenzen, hält der Server deine IP-Adresse außerdem im Arbeitsspeicher: Eine falsche Anmeldung zählt 15 Minuten, eine Registrierung eine Stunde. Nach einer erfolgreichen Anmeldung merkt er sich die Adresse zusammen mit deinem Benutzernamen, damit dich niemand aussperren kann. In die Datenbank kommt davon nichts, und bei jedem Neustart des Servers ist alles weg.\n• Databricks, Inc. (Neon): Datenbank (Ohio, USA).\n• Cloudflare, Inc.: Profilbilder. Wer die Adresse eines Bildes kennt, kann es öffnen.\n• GitHub, Inc.: verschlüsselte tägliche Backups der Datenbank.\nDie Daten werden also in die USA übertragen. Nach eigenen Angaben sind diese Firmen nach dem EU-US-Datenschutzrahmen zertifiziert, für den es einen Angemessenheitsbeschluss der EU-Kommission gibt (Art. 45 DSGVO). Der sichere und zuverlässige Betrieb ist ein berechtigtes Interesse (Art. 6 Abs. 1 lit. f DSGVO).',
  },

  'privacy.images': { en: 'Covers and media data', de: 'Cover und Mediendaten' },
  'privacy.images.text': {
    en: 'Your browser loads covers directly from TMDB, IGDB, Open Library (Internet Archive) and, for Steam, from its image server. These services see your IP address. Showing covers without storing copies is a legitimate interest (Art. 6(1)(f) GDPR). Searches and details go through the MediaVault server, without your name or IP address. What the services do with the data is described in their own privacy policies.',
    de: 'Cover lädt dein Browser direkt von TMDB, IGDB, Open Library (Internet Archive) und bei Steam von dessen Bildserver. Diese Dienste sehen dabei deine IP-Adresse. Cover zu zeigen, ohne Kopien zu speichern, ist ein berechtigtes Interesse (Art. 6 Abs. 1 lit. f DSGVO). Suchen und Details laufen über den Server von MediaVault, ohne deinen Namen und deine IP-Adresse. Was die Dienste mit den Daten machen, steht in ihren eigenen Datenschutzerklärungen.',
  },

  'privacy.browser': { en: 'Cookies and tracking', de: 'Cookies und Tracking' },
  'privacy.browser.text': {
    en: 'MediaVault itself uses no cookies, no ads and no tracking. Your browser only remembers your login and settings for this device such as language, color and start page. This is necessary for the app to work (§ 25(2) TDDDG).',
    de: 'MediaVault selbst nutzt keine Cookies, keine Werbung und kein Tracking. Dein Browser merkt sich nur deine Anmeldung und Einstellungen für dieses Gerät wie Sprache, Farbe und Startseite. Das ist nötig, damit die App funktioniert (§ 25 Abs. 2 TDDDG).',
  },

  'privacy.duration': { en: 'How long data is kept', de: 'Wie lange Daten bleiben' },
  'privacy.duration.text': {
    en: 'Your data stays until you delete it. Titles you delete from your library can be restored for 90 days under Settings › Library › History; after that they are removed for good. You can delete your whole account yourself at any time: Settings › Account › Delete account. A message to {email} works too. The daily backups of the database are deleted automatically after 30 days. Emails are kept only as long as needed to deal with your request.',
    de: 'Deine Daten bleiben, bis du sie löschst. Titel, die du aus der Bibliothek löschst, lassen sich 90 Tage lang unter Einstellungen › Bibliothek › Verlauf wiederherstellen; danach werden sie endgültig entfernt. Dein ganzes Konto kannst du jederzeit selbst löschen: Einstellungen › Konto › Konto löschen. Eine Nachricht an {email} geht auch. Die täglichen Backups der Datenbank werden nach 30 Tagen automatisch gelöscht. E-Mails werden nur so lange aufbewahrt, wie es für dein Anliegen nötig ist.',
  },

  'privacy.rights': { en: 'Your rights', de: 'Deine Rechte' },
  'privacy.rights.text': {
    en: 'You can ask for information about your data and have it corrected, deleted or restricted. You can take your data with you: Settings › Account › Backup saves it as a file, without your password, picture, friends, Steam connection and notifications. You can restore this file there; the server processes it for that and does not keep it. You can object to processing that is based on a legitimate interest. You can also complain to a data protection authority, for example the one where you live. There are no automated decisions about you.',
    de: 'Du kannst Auskunft über deine Daten verlangen und sie berichtigen, löschen oder einschränken lassen. Du kannst deine Daten mitnehmen: Einstellungen › Konto › Backup speichert sie als Datei, ohne Passwort, Bild, Freunde, Steam-Verbindung und Benachrichtigungen. Dort kannst du die Datei auch wiederherstellen; der Server verarbeitet sie nur dafür und behält sie nicht. Einer Verarbeitung, die auf einem berechtigten Interesse beruht, kannst du widersprechen. Außerdem kannst du dich bei einer Datenschutzbehörde beschweren, zum Beispiel an deinem Wohnort. Automatische Entscheidungen über dich gibt es nicht.',
  },
} satisfies Messages;
