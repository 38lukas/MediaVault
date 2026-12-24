import type { Messages } from '../types';

// Error texts of the backend. `en` has to be exactly the `detail` the server sends, because utils/apiError.ts
// finds the message by it; {name} stands for the variable part. Texts missing here show the caller's own message.
export const errorMessages = {
  'error.login': { en: 'Invalid username or password', de: 'Benutzername oder Passwort ist falsch' },
  'error.session': {
    en: 'Your session has expired. Please log in again.',
    de: 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an.',
  },
  'error.usernameTaken': { en: 'Username is already taken', de: 'Dieser Benutzername ist schon vergeben' },
  'error.usernameLength': {
    en: 'Username must be at most {count} characters',
    de: 'Der Benutzername darf höchstens {count} Zeichen haben',
  },
  'error.usernameCharacters': {
    en: 'Username contains characters that are not allowed',
    de: 'Der Benutzername enthält unerlaubte Zeichen',
  },
  'error.usernameRequired': { en: 'Username is required', de: 'Bitte gib einen Benutzernamen ein' },
  'error.loginRequired': {
    en: 'Username and password are required',
    de: 'Bitte gib Benutzername und Passwort ein',
  },
  'error.passwordShort': {
    en: 'Password must be at least {count} characters',
    de: 'Das Passwort braucht mindestens {count} Zeichen',
  },
  'error.passwordLong': { en: 'Password must be at most {count} bytes', de: 'Das Passwort ist zu lang' },
  'error.passwordWrong': { en: 'Current password is incorrect', de: 'Das aktuelle Passwort ist falsch' },

  'error.userNotFound': { en: 'User not found', de: 'Diesen Benutzer gibt es nicht' },
  'error.friendSelf': {
    en: 'You cannot add yourself as a friend',
    de: 'Dich selbst kannst du nicht hinzufügen',
  },
  'error.friendExists': {
    en: 'Already in your friends list',
    de: 'Diese Person ist schon in deiner Freundesliste',
  },
  'error.friendMissing': {
    en: 'That user is not in your friends list',
    de: 'Diese Person ist nicht in deiner Freundesliste',
  },
  'error.friendNotFound': { en: 'Friend not found', de: 'Diese Person ist nicht mehr in deiner Freundesliste' },
  'error.friendRecapHidden': { en: 'This user hid their year recap', de: 'Dieses Recap ist ausgeblendet' },
  'error.friendReadOnly': {
    en: 'Read-only while viewing a friend',
    de: 'In der Ansicht von Freunden kannst du nichts ändern',
  },
  'error.recapLocked': {
    en: 'The {year} recap unlocks on 1 January {next}',
    de: 'Das Recap {year} gibt es ab dem 1. Januar {next}',
  },

  'error.titleExists': {
    en: 'This title is already in your library',
    de: 'Diesen Titel hast du schon in deiner Bibliothek',
  },
  'error.entryNotFound': { en: 'Entry not found', de: 'Diesen Eintrag gibt es nicht mehr' },
  'error.repairConflict': {
    en: 'Another entry already uses one of these titles; nothing was saved',
    de: 'Einer dieser Titel gehört schon zu einem anderen Eintrag. Es wurde nichts gespeichert.',
  },
  'error.listNotFound': { en: 'List not found', de: 'Diese Liste gibt es nicht mehr' },
  'error.listMediaNotFound': {
    en: 'Media not found in your library',
    de: 'Dieser Titel ist nicht mehr in deiner Bibliothek',
  },
  'error.listDuplicate': { en: 'That media is already in this list', de: 'Dieser Titel ist schon in der Liste' },
  'error.listEntryNotFound': { en: 'List entry not found', de: 'Dieser Titel ist nicht mehr in der Liste' },
  'error.listOrder': {
    en: 'Order must include every entry in the list exactly once',
    de: 'Die Liste hat sich inzwischen geändert. Bitte lade die Seite neu.',
  },
  'error.favoriteDuplicate': {
    en: 'That title is already in this favorites list',
    de: 'Dieser Titel ist schon unter deinen Favoriten',
  },

  'error.igdb': { en: 'IGDB request failed', de: 'IGDB ist gerade nicht erreichbar' },
  'error.igdbDown': { en: 'IGDB is not reachable right now', de: 'IGDB ist gerade nicht erreichbar' },
  'error.tmdb': { en: 'TMDB request failed', de: 'TMDB ist gerade nicht erreichbar' },
  'error.openLibrary': { en: 'Open Library request failed', de: 'Open Library ist gerade nicht erreichbar' },
  'error.steamPrices': {
    en: 'Steam prices could not be loaded',
    de: 'Die Preise von Steam konnten nicht geladen werden',
  },
  'error.steamDown': { en: 'Steam is not reachable right now', de: 'Steam ist gerade nicht erreichbar' },
  'error.steamSetup': {
    en: 'Steam sync is not configured on the server',
    de: 'Steam ist auf dem Server nicht eingerichtet',
  },
  'error.steamInput': {
    en: 'Enter a Steam profile URL, a SteamID64 or your custom URL name',
    de: 'Gib die Adresse deines Steam-Profils, deine SteamID64 oder deinen Steam-Namen aus der Adresse ein',
  },
  'error.steamName': {
    en: 'No Steam profile found with that name',
    de: 'Zu diesem Namen gibt es kein Steam-Profil',
  },
  'error.steamId': { en: 'No Steam profile found with that ID', de: 'Zu dieser ID gibt es kein Steam-Profil' },
  'error.steamPrivate': {
    en: 'Steam returned no games. Set "Game details" to Public in your Steam privacy settings.',
    de: 'Steam zeigt keine Spiele. Stelle in den Privatsphäre-Einstellungen von Steam „Spieldetails“ auf „Öffentlich“.',
  },
  'error.steamUnlinked': { en: 'Steam is not linked', de: 'Steam ist nicht verbunden' },
  'error.steamBusy': {
    en: 'Another sync is running; try again in a minute',
    de: 'Es läuft schon eine Synchronisierung. Versuche es in einer Minute noch einmal.',
  },
  'error.steamTooSoon': {
    en: 'Synced a moment ago; try again in a minute',
    de: 'Die letzte Synchronisierung war gerade erst. Versuche es in einer Minute noch einmal.',
  },
  'error.steamNotIgnored': { en: 'Game is not ignored', de: 'Dieses Spiel wird nicht mehr ignoriert' },

  'error.avatarEmpty': { en: 'Uploaded file is empty', de: 'Die Datei ist leer' },
  'error.avatarType': {
    en: 'Avatar must be a JPEG, PNG, WebP, or GIF image',
    de: 'Das Bild muss ein JPEG, PNG, WebP oder GIF sein',
  },
  'error.avatarSize': {
    en: 'This avatar must be {mb} MB or smaller',
    de: 'Dieses Bild darf höchstens {mb} MB groß sein',
  },

  'error.tooManyPasswords': {
    en: 'Too many attempts. Please try again in a few minutes.',
    de: 'Zu viele Versuche. Bitte warte ein paar Minuten.',
  },
  'error.tooManySignUps': {
    en: 'Too many new accounts from this connection. Please try again later.',
    de: 'Zu viele neue Konten von diesem Anschluss. Bitte versuche es später noch einmal.',
  },
  'error.invalidInput': { en: 'Invalid input', de: 'Diese Eingabe lässt sich nicht speichern' },
  'error.tooLong': {
    en: 'Too long or out of range: {fields}',
    de: 'Eine Angabe ist zu lang oder zu groß',
  },
  'error.friendWaiting': {
    en: 'This user has not added you yet',
    de: 'Diese Person hat dich noch nicht hinzugefügt',
  },
  'error.friendPrivate': { en: 'This user is private', de: 'Dieses Profil ist privat' },
  'error.friendListsHidden': { en: 'This user hid their lists', de: 'Diese Listen sind ausgeblendet' },
  'error.friendValueHidden': {
    en: 'This user hid their library value',
    de: 'Dieser Bibliothekswert ist ausgeblendet',
  },
  'error.backupFile': {
    en: 'This file is not a MediaVault backup',
    de: 'Diese Datei ist kein Backup von MediaVault',
  },
  'error.backupNewer': {
    en: 'This backup comes from a newer version of MediaVault',
    de: 'Dieses Backup stammt aus einer neueren Version von MediaVault',
  },
  'error.backupInvalid': {
    en: 'This backup contains invalid data',
    de: 'Dieses Backup enthält fehlerhafte Daten',
  },
  'error.backupSize': {
    en: 'This backup must be {mb} MB or smaller',
    de: 'Dieses Backup darf höchstens {mb} MB groß sein',
  },
  'error.libraryChanged': {
    en: 'Your library changed in the meantime. Please try again.',
    de: 'Deine Bibliothek hat sich gerade geändert. Bitte versuche es noch einmal.',
  },
} satisfies Messages;
