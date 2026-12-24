import type { Messages } from '../types';

// Steam sync: settings section, review / report dialog, auto-sync snackbar.
export const steamMessages = {
  'steam.title': { en: 'Steam sync', de: 'Steam-Synchronisierung' },

  'steam.connection.profileLabel': { en: 'Steam profile URL or ID', de: 'Steam-Profil-URL oder ID' },
  'steam.connection.profileHint': {
    en: 'In your Steam privacy settings, “Game details” must be set to Public.',
    de: 'In deinen Steam-Privatsphäre-Einstellungen müssen die „Spieldetails“ öffentlich sein.',
  },
  'steam.connection.connect': { en: 'Connect', de: 'Verbinden' },
  'steam.connection.connecting': { en: 'Connecting…', de: 'Wird verbunden…' },
  'steam.connection.connectedAs': { en: 'Connected as {name}', de: 'Verbunden als {name}' },
  'steam.connection.lastSync': { en: 'Last synced: {date}', de: 'Zuletzt synchronisiert: {date}' },
  'steam.connection.neverSynced': { en: 'Not synced yet', de: 'Noch nicht synchronisiert' },
  'steam.connection.syncNow': { en: 'Sync now', de: 'Jetzt synchronisieren' },
  'steam.connection.syncing': { en: 'Syncing…', de: 'Wird synchronisiert…' },
  'steam.connection.change': { en: 'Change account', de: 'Konto ändern' },
  'steam.connection.disconnect': { en: 'Disconnect', de: 'Trennen' },
  'steam.connection.disconnectConfirm': {
    en: 'Disconnect Steam? Playtime already in your library is kept; your ignore list is cleared.',
    de: 'Steam trennen? Die Spielzeit in deiner Bibliothek bleibt erhalten, die Ignorierliste wird geleert.',
  },
  'steam.connection.details': { en: 'Details', de: 'Details' },
  'steam.connection.lastError': {
    en: 'The last sync failed. Check that your game details are public.',
    de: 'Die letzte Synchronisierung ist fehlgeschlagen. Prüfe, ob deine Spieldetails öffentlich sind.',
  },

  'steam.result.nothing': { en: 'Everything is up to date.', de: 'Alles ist aktuell.' },
  'steam.result.applied': {
    en: 'Saved: {updated} updated, {created} added, journal days: {days}, status changes: {statuses}.',
    de: 'Gespeichert: {updated} aktualisiert, {created} hinzugefügt, Tagebuchtage: {days}, Statusänderungen: {statuses}.',
  },
  'steam.snackbar': { en: 'Steam: {count} changes saved.', de: 'Steam: {count} Änderungen gespeichert.' },
  'steam.snackbar_one': { en: 'Steam: 1 change saved.', de: 'Steam: 1 Änderung gespeichert.' },

  'steam.settings.review': { en: 'Review changes before saving', de: 'Änderungen vor dem Speichern prüfen' },
  'steam.settings.reviewHint': {
    en: 'Every sync shows a list of what would change, and you decide game by game.',
    de: 'Jede Synchronisierung zeigt eine Liste der Änderungen, und du entscheidest pro Spiel.',
  },
  'steam.settings.autoSync': { en: 'Sync when MediaVault opens', de: 'Beim Öffnen von MediaVault synchronisieren' },
  'steam.settings.autoSyncHint': {
    en: 'At most every 6 hours. When off, you only sync with “Sync now”.',
    de: 'Höchstens alle 6 Stunden. Ausgeschaltet synchronisierst du nur über „Jetzt synchronisieren“.',
  },
  'steam.settings.addGames': { en: 'Add games from Steam', de: 'Spiele von Steam hinzufügen' },
  'steam.settings.addGames.off': { en: 'Off', de: 'Aus' },
  'steam.settings.addGames.offHint': {
    en: 'Only update games that are already in your library.',
    de: 'Nur Spiele aktualisieren, die schon in deiner Bibliothek sind.',
  },
  'steam.settings.addGames.new': { en: 'From now on', de: 'Ab jetzt' },
  'steam.settings.addGames.newHint': {
    en: 'Games you play after connecting Steam, added as Playing.',
    de: 'Spiele, die du nach dem Verbinden mit Steam spielst, als „Am Spielen“.',
  },
  'steam.settings.addGames.all': { en: 'Whole library', de: 'Ganze Bibliothek' },
  'steam.settings.addGames.allHint': {
    en: 'Also every game you played before. Played in the last 14 days: Playing, older: Played.',
    de: 'Auch alle Spiele, die du früher gespielt hast. In den letzten 14 Tagen gespielt: „Am Spielen“, älter: „Gespielt“.',
  },
  'steam.settings.addGames.allNotice': {
    en: 'The next sync suggests every played game from your Steam library that is not in MediaVault yet, most recently played first and up to {count} per sync. Games below the minimum playtime are left out. Skipped games are not suggested again.',
    de: 'Die nächste Synchronisierung schlägt jedes gespielte Spiel aus deiner Steam-Bibliothek vor, das noch nicht in MediaVault ist: zuletzt gespielte zuerst, bis zu {count} pro Durchlauf. Spiele unter der Mindestspielzeit fallen weg. Übersprungene Spiele werden nicht erneut vorgeschlagen.',
  },
  'steam.settings.status': { en: 'Update status', de: 'Status anpassen' },
  'steam.settings.statusHint': {
    en: 'Move games from Backlog, Wishlist or Shelved to Playing when you play them.',
    de: 'Spiele aus Backlog, Wunschliste oder Pausiert wechseln zu „Am Spielen“, sobald du sie spielst.',
  },
  'steam.settings.journal': { en: 'Journal days', de: 'Tagebuchtage' },
  'steam.settings.journal.off': { en: 'Off', de: 'Aus' },
  'steam.settings.journal.offHint': { en: 'Steam never adds journal days.', de: 'Steam trägt nie Tagebuchtage ein.' },
  'steam.settings.journal.new': { en: 'From now on', de: 'Ab jetzt' },
  'steam.settings.journal.newHint': {
    en: 'Only days you play after connecting Steam. Earlier days stay untouched.',
    de: 'Nur Tage, an denen du nach dem Verbinden spielst. Frühere Tage bleiben unberührt.',
  },
  'steam.settings.journal.all': { en: 'Also older days', de: 'Auch ältere Tage' },
  'steam.settings.journal.allHint': {
    en: 'Also the last-played day from before you connected, so “Last played” is right for your whole library.',
    de: 'Auch der zuletzt gespielte Tag aus der Zeit vor dem Verbinden, damit „Zuletzt gespielt“ für deine ganze Bibliothek stimmt.',
  },
  'steam.settings.journal.allNotice': {
    en: 'The next sync suggests the last-played day for every Steam game in your library, also from past years. That changes earlier journal days, active days, streaks and recaps. Each game gets only that one day, as Steam reports no earlier days.',
    de: 'Die nächste Synchronisierung schlägt für jedes Steam-Spiel in deiner Bibliothek den zuletzt gespielten Tag vor, auch aus früheren Jahren. Das verändert frühere Tagebuchtage, aktive Tage, Tagesserien und Recaps. Jedes Spiel bekommt nur diesen einen Tag, weil Steam keine früheren Tage meldet.',
  },
  'steam.settings.adopt': {
    en: 'Use Steam total on first match',
    de: 'Steam-Gesamtzeit bei der ersten Zuordnung übernehmen',
  },
  'steam.settings.adoptHint': {
    en: "When a game is matched for the first time and Steam shows more playtime than you entered, use Steam's. Off: keep yours and only add new playtime.",
    de: 'Wird ein Spiel zum ersten Mal zugeordnet und Steam zeigt mehr Spielzeit als deine, wird die von Steam genommen. Aus: deine bleibt, nur neue Spielzeit kommt dazu.',
  },
  'steam.settings.minMinutes': { en: 'Minimum playtime', de: 'Mindestspielzeit' },
  'steam.settings.minMinutesHint': {
    en: 'New playtime needed before a game is added or its status changes, so a quick launch is ignored.',
    de: 'So viel neue Spielzeit braucht es, bevor ein Spiel hinzugefügt oder sein Status geändert wird. Kurzes Starten zählt nicht.',
  },
  'steam.settings.minMinutesOff': { en: 'Any', de: 'Beliebig' },
  'steam.settings.apiKey': { en: 'Own Steam API key', de: 'Eigener Steam-API-Schlüssel' },
  'steam.settings.apiKeyLink': { en: 'Get your key from Steam', de: 'Schlüssel bei Steam holen' },
  'steam.settings.apiKeyPlaceholder': { en: 'Paste key', de: 'Schlüssel einfügen' },
  'steam.settings.apiKeySaved': { en: 'Key saved', de: 'Schlüssel gespeichert' },
  'steam.settings.apiKeyRemoving': { en: 'Will be removed on Apply', de: 'Wird beim Übernehmen entfernt' },
  'steam.settings.saveFailed': { en: 'Settings could not be saved.', de: 'Einstellungen konnten nicht gespeichert werden.' },

  'steam.ignored.empty': { en: 'No ignored games.', de: 'Keine ignorierten Spiele.' },
  'steam.ignored.onSteam': { en: '{time} on Steam', de: '{time} auf Steam' },
  'steam.ignored.restore': { en: 'Sync again', de: 'Wieder synchronisieren' },

  'steam.review.title': { en: 'Review changes from Steam', de: 'Änderungen von Steam prüfen' },
  'steam.report.title': { en: 'Changes from Steam', de: 'Änderungen von Steam' },
  'steam.review.subtitle': {
    en: '{count} changes · synced at {time}',
    de: '{count} Änderungen · synchronisiert um {time}',
  },
  'steam.review.subtitle_one': { en: '1 change · synced at {time}', de: '1 Änderung · synchronisiert um {time}' },
  'steam.review.group.new': { en: 'New games', de: 'Neue Spiele' },
  'steam.review.group.playtime': { en: 'Updates to your games', de: 'Änderungen an deinen Spielen' },
  'steam.review.group.unmatched': { en: 'Not found on IGDB', de: 'Nicht in IGDB gefunden' },
  'steam.review.unmatchedHint': {
    en: '{time} on Steam. Add it by hand, or ignore it.',
    de: '{time} auf Steam. Füge es von Hand hinzu oder ignoriere es.',
  },
  'steam.review.journalDay': { en: 'Journal: {day}', de: 'Tagebuch: {day}' },
  'steam.review.journalDayTime': { en: 'Journal: {day} · {time}', de: 'Tagebuch: {day} · {time}' },
  'steam.review.stat.playtime': { en: 'Playtime', de: 'Spielzeit' },
  'steam.review.stat.newGames': { en: 'New games', de: 'Neue Spiele' },
  'steam.review.stat.journalDays': { en: 'Journal days', de: 'Tagebuchtage' },
  'steam.review.stat.statuses': { en: 'Status changes', de: 'Statusänderungen' },
  'steam.review.noJournalDays': {
    en: 'No journal days: days from before you connected Steam are only added with the journal setting “Also older days” (Settings › Steam › Synchronization).',
    de: 'Keine Tagebuchtage: Tage aus der Zeit vor dem Verbinden werden nur mit der Tagebuch-Einstellung „Auch ältere Tage“ eingetragen (Einstellungen › Steam › Synchronisierung).',
  },
  'steam.review.firstMatch': { en: 'First match', de: 'Erste Zuordnung' },
  'steam.review.apply': { en: 'Apply', de: 'Übernehmen' },
  'steam.review.skip': { en: "Skip (don't count this playtime)", de: 'Überspringen (Spielzeit nicht zählen)' },
  'steam.review.ignore': { en: 'Ignore this game for good', de: 'Spiel dauerhaft ignorieren' },
  'steam.review.applyAll': { en: 'Apply all', de: 'Alle übernehmen' },
  'steam.review.skipAll': { en: 'Skip all', de: 'Alle überspringen' },
  'steam.review.legend': {
    en: 'Skipped playtime isn\'t counted and isn\'t suggested again. Ignored games are never synced. “Later” keeps everything pending.',
    de: 'Übersprungene Spielzeit wird nicht gezählt und nicht erneut vorgeschlagen. Ignorierte Spiele werden nie synchronisiert. „Später“ lässt alles offen.',
  },
  'steam.review.later': { en: 'Later', de: 'Später' },
  'steam.review.confirm': { en: 'Confirm', de: 'Bestätigen' },
  'steam.review.confirmCount': { en: 'Save {count} changes', de: '{count} Änderungen speichern' },
  'steam.review.confirmCount_one': { en: 'Save 1 change', de: '1 Änderung speichern' },
  'steam.review.applyFailed': {
    en: 'Changes could not be saved. Please try again.',
    de: 'Änderungen konnten nicht gespeichert werden. Bitte versuche es noch einmal.',
  },

  'steam.error.profile': {
    en: 'Steam profile not found, or its game details are private.',
    de: 'Steam-Profil nicht gefunden oder die Spieldetails sind privat.',
  },
  'steam.error.notConfigured': {
    en: 'Steam sync is not set up on the server.',
    de: 'Die Steam-Synchronisierung ist auf dem Server nicht eingerichtet.',
  },
  'steam.error.unreachable': {
    en: 'Steam or IGDB is not reachable right now. Try again later.',
    de: 'Steam oder IGDB ist gerade nicht erreichbar. Versuche es später noch einmal.',
  },
  'steam.error.tooSoon': {
    en: 'Synced a moment ago. Try again in a minute.',
    de: 'Gerade erst synchronisiert. Versuche es in einer Minute noch einmal.',
  },
  'steam.error.generic': { en: 'Something went wrong with Steam.', de: 'Bei Steam ist etwas schiefgelaufen.' },
} satisfies Messages;
