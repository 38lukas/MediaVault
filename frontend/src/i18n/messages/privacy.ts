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
    en: 'Your account: username, password (only as a hash, never in plain text), join date, settings and, if you upload one, your profile picture. Username and password are needed for an account, everything else is up to you.\nYour library: entries, ratings, notes, journal days, playtimes, lists, favourites, friends, achievements and notifications.\nThis is needed to run your account (Art. 6(1)(b) GDPR).',
    de: 'Dein Konto: Benutzername, Passwort (nur als Hash, nie im Klartext), Beitrittsdatum, Einstellungen und, wenn du eins hochlädst, dein Profilbild. Benutzername und Passwort sind für ein Konto nötig, alles andere ist freiwillig.\nDeine Bibliothek: Einträge, Bewertungen, Notizen, Tagebuchtage, Spielzeiten, Listen, Favoriten, Freunde, Erfolge und Benachrichtigungen.\nDas ist nötig, um dein Konto zu betreiben (Art. 6 Abs. 1 lit. b DSGVO).',
  },

  'privacy.friends': { en: 'What others can see', de: 'Was andere sehen' },
  'privacy.friends.text': {
    en: 'Anyone with an account who adds your username as a friend can see your profile, library, lists, journal and library value, without you having to confirm. Your notes are never shown to others. You can hide parts of your profile page in the settings.',
    de: 'Wer ein Konto hat und deinen Benutzernamen als Freund hinzufügt, sieht dein Profil, deine Bibliothek, Listen, dein Tagebuch und deinen Bibliothekswert, ohne dass du zustimmen musst. Deine Notizen sieht niemand außer dir. Teile deiner Profilseite kannst du in den Einstellungen ausblenden.',
  },

  'privacy.steam': { en: 'Steam', de: 'Steam' },
  'privacy.steam.text': {
    en: 'Only if you connect Steam: your SteamID, your Steam name, your games with playtime and last played date and, if you enter one, your own Steam API key are stored in the USA. While Steam is connected, playtimes can be fetched when you open the app; you can turn that off or disconnect Steam in the settings. MediaVault never gets your Steam password.',
    de: 'Nur wenn du Steam verbindest: Gespeichert werden in den USA deine SteamID, dein Steam-Name, deine Spiele mit Spielzeit und letztem Spieldatum und, falls du einen einträgst, dein eigener Steam-API-Schlüssel. Solange Steam verbunden ist, können beim Öffnen der App Spielzeiten abgerufen werden; das kannst du in den Einstellungen abschalten oder Steam dort trennen. Dein Steam-Passwort bekommt MediaVault nie.',
  },

  'privacy.hosting': { en: 'Where the data is', de: 'Wo die Daten liegen' },
  'privacy.hosting.text': {
    en: 'These companies process data for MediaVault:\n• Render Services, Inc.: website and server (Virginia, USA). Technical access data such as your IP address is processed on every visit.\n• Databricks, Inc. (Neon): database (Ohio, USA).\n• Cloudflare, Inc.: profile pictures. They can be opened by anyone who has the address of the picture.\n• GitHub, Inc.: encrypted daily backups of the database.\nThe data is therefore transferred to the USA. According to their own statements, these companies are certified under the EU-U.S. Data Privacy Framework, for which there is an adequacy decision of the EU Commission (Art. 45 GDPR). Secure and reliable operation is a legitimate interest (Art. 6(1)(f) GDPR).',
    de: 'Diese Firmen verarbeiten Daten für MediaVault:\n• Render Services, Inc.: Website und Server (Virginia, USA). Bei jedem Besuch werden technische Zugriffsdaten wie deine IP-Adresse verarbeitet.\n• Databricks, Inc. (Neon): Datenbank (Ohio, USA).\n• Cloudflare, Inc.: Profilbilder. Wer die Adresse eines Bildes kennt, kann es öffnen.\n• GitHub, Inc.: verschlüsselte tägliche Backups der Datenbank.\nDie Daten werden also in die USA übertragen. Nach eigenen Angaben sind diese Firmen nach dem EU-US-Datenschutzrahmen zertifiziert, für den es einen Angemessenheitsbeschluss der EU-Kommission gibt (Art. 45 DSGVO). Der sichere und zuverlässige Betrieb ist ein berechtigtes Interesse (Art. 6 Abs. 1 lit. f DSGVO).',
  },

  'privacy.images': { en: 'Covers and media data', de: 'Cover und Mediendaten' },
  'privacy.images.text': {
    en: 'Your browser loads covers directly from TMDB, IGDB, Open Library (Internet Archive) and, for Steam, from its image server. These services see your IP address. Showing covers without storing copies is a legitimate interest (Art. 6(1)(f) GDPR). Searches and details go through the MediaVault server, without your name or IP address. What the services do with the data is described in their own privacy policies.',
    de: 'Cover lädt dein Browser direkt von TMDB, IGDB, Open Library (Internet Archive) und bei Steam von dessen Bildserver. Diese Dienste sehen dabei deine IP-Adresse. Cover zu zeigen, ohne Kopien zu speichern, ist ein berechtigtes Interesse (Art. 6 Abs. 1 lit. f DSGVO). Suchen und Details laufen über den Server von MediaVault, ohne deinen Namen und deine IP-Adresse. Was die Dienste mit den Daten machen, steht in ihren eigenen Datenschutzerklärungen.',
  },

  'privacy.browser': { en: 'Cookies and tracking', de: 'Cookies und Tracking' },
  'privacy.browser.text': {
    en: 'MediaVault itself uses no cookies, no ads and no tracking. Your browser only remembers your login and display settings such as language and colour. This is necessary for the app to work (§ 25(2) TDDDG).',
    de: 'MediaVault selbst nutzt keine Cookies, keine Werbung und kein Tracking. Dein Browser merkt sich nur deine Anmeldung und Anzeige-Einstellungen wie Sprache und Farbe. Das ist nötig, damit die App funktioniert (§ 25 Abs. 2 TDDDG).',
  },

  'privacy.duration': { en: 'How long data is kept', de: 'Wie lange Daten bleiben' },
  'privacy.duration.text': {
    en: 'Your data stays until you delete it. You can delete your whole account yourself at any time: Settings › Account › Delete account. A message to {email} works too. Backups are deleted automatically after 30 days. Emails are kept only as long as needed to deal with your request.',
    de: 'Deine Daten bleiben, bis du sie löschst. Dein ganzes Konto kannst du jederzeit selbst löschen: Einstellungen › Konto › Konto löschen. Eine Nachricht an {email} geht auch. Backups werden nach 30 Tagen automatisch gelöscht. E-Mails werden nur so lange aufbewahrt, wie es für dein Anliegen nötig ist.',
  },

  'privacy.rights': { en: 'Your rights', de: 'Deine Rechte' },
  'privacy.rights.text': {
    en: 'You can ask for information about your data and have it corrected, deleted or restricted. You can take your data with you: Settings › Account › Backup saves it as a file. You can object to processing that is based on a legitimate interest. You can also complain to a data protection authority, for example the one where you live. There are no automated decisions about you.',
    de: 'Du kannst Auskunft über deine Daten verlangen und sie berichtigen, löschen oder einschränken lassen. Du kannst deine Daten mitnehmen: Einstellungen › Konto › Backup speichert sie als Datei. Einer Verarbeitung, die auf einem berechtigten Interesse beruht, kannst du widersprechen. Außerdem kannst du dich bei einer Datenschutzbehörde beschweren, zum Beispiel an deinem Wohnort. Automatische Entscheidungen über dich gibt es nicht.',
  },
} satisfies Messages;
