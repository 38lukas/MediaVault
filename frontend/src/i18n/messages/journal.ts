import type { Messages } from '../types';

// Journal calendars (media modal tab and journal page).
export const journalMessages = {
  // Monday first, comma separated.
  'calendar.weekdays': { en: 'Mo,Tu,We,Th,Fr,Sa,Su', de: 'Mo,Di,Mi,Do,Fr,Sa,So' },
  'calendar.month': { en: 'Month', de: 'Monat' },
  'calendar.year': { en: 'Year', de: 'Jahr' },
  'calendar.previousMonth': { en: 'Previous month', de: 'Vorheriger Monat' },
  'calendar.nextMonth': { en: 'Next month', de: 'Nächster Monat' },
  'calendar.startedMarker': { en: 'S', de: 'B' },
  'calendar.finishedMarker': { en: 'F', de: 'E' },

  'journal.daysLogged': { en: '{count} days {verb}', de: '{count} Tage {verb}' },
  'journal.daysLogged_one': { en: '{count} day {verb}', de: '{count} Tag {verb}' },
  'journal.inMonth': { en: '{count} in {month}', de: '{count} im {month}' },

  'journal.title': { en: 'Journal', de: 'Tagebuch' },
  'journal.today': { en: 'Today', de: 'Heute' },
  'journal.loadFailed': { en: 'Failed to load the journal', de: 'Tagebuch konnte nicht geladen werden' },
  'journal.showAll': { en: 'Show all {count} titles logged this day', de: 'Alle {count} Titel dieses Tages anzeigen' },
  'journal.noEntriesMonth': {
    en: 'No entries logged this month',
    de: 'Keine Einträge in diesem Monat',
  },
  'journal.empty': { en: 'Your journal is still empty', de: 'Dein Tagebuch ist noch leer' },
  'journal.emptyHint': {
    en: 'Log the days you played, watched or read something.',
    de: 'Trage ein, an welchen Tagen du gespielt, geschaut oder gelesen hast.',
  },
  'journal.emptyHintClick': {
    en: 'Click a day to log what you played, watched or read.',
    de: 'Klicke auf einen Tag, um einzutragen, was du gespielt, geschaut oder gelesen hast.',
  },
  'journal.monthEntries': { en: '{count} entries logged in {month}', de: '{count} Einträge im {month}' },
  'journal.monthEntries_one': { en: '{count} entry logged in {month}', de: '{count} Eintrag im {month}' },
  'journal.monthDays': { en: '{count} days', de: '{count} Tage' },
  'journal.monthDays_one': { en: '{count} day', de: '{count} Tag' },
  'journal.open': { en: 'Open {title}', de: '{title} öffnen' },

  // Logging a title on a day.
  'journal.log.day': { en: 'Log a day', de: 'Tag eintragen' },
  'journal.log.open': { en: 'Log something on {date}', de: 'Am {date} etwas eintragen' },
  'journal.log.date': { en: 'Choose date', de: 'Datum wählen' },
  'journal.log.search': { en: 'Search title', de: 'Titel suchen' },
  'journal.log.titles': { en: 'Titles', de: 'Titel' },
  'journal.log.noMatch': { en: 'No matching title in your library', de: 'Kein passender Titel in deiner Bibliothek' },
  'journal.log.addTitle': { en: 'Add “{title}”', de: '„{title}“ hinzufügen' },
  'journal.log.logged': { en: 'Logged', de: 'Eingetragen' },
  'journal.log.alreadyLogged': {
    en: 'Already logged on this day',
    de: 'An diesem Tag schon eingetragen',
  },
  'journal.log.change': { en: 'Choose another title', de: 'Anderen Titel wählen' },
  'journal.log.playtime': { en: 'Playtime (optional)', de: 'Spielzeit (optional)' },
  'journal.log.countsToTotal': { en: 'Added to the total playtime.', de: 'Zählt zur Gesamtspielzeit dazu.' },
  'journal.log.steamTotal': {
    en: 'Steam keeps the total playtime of this game.',
    de: 'Die Gesamtspielzeit kommt bei diesem Spiel von Steam.',
  },
  'journal.log.newStatus': { en: 'The status changes to “{status}”.', de: 'Der Status wechselt auf „{status}“.' },
  'journal.log.statusNow': { en: 'Status: {status}', de: 'Status: {status}' },
  'journal.log.tooLong': { en: 'A day has 24 hours at most', de: 'Ein Tag hat höchstens 24 Stunden' },
  'journal.log.badDate': { en: 'This date cannot be logged', de: 'Dieses Datum geht nicht' },
  'journal.log.episodes': { en: 'Episodes', de: 'Folgen' },
  'journal.log.episodesMore': { en: 'One more episode', de: 'Eine Folge mehr' },
  'journal.log.episodesLess': { en: 'One episode less', de: 'Eine Folge weniger' },
  'journal.log.save': { en: 'Log', de: 'Eintragen' },
  'journal.log.failed': { en: 'Could not be logged', de: 'Konnte nicht eingetragen werden' },
  'journal.log.conflict': {
    en: 'This title was changed elsewhere in the meantime. The newest version is loaded, please log it again.',
    de: 'Der Titel wurde zwischenzeitlich woanders geändert. Der neueste Stand ist geladen, bitte noch einmal eintragen.',
  },
  'journal.log.done': { en: '{title} logged on {date}', de: '{title} am {date} eingetragen' },
  'journal.log.undo': { en: 'Undo', de: 'Rückgängig' },
  'journal.log.undone': { en: 'Log undone', de: 'Eintragung rückgängig gemacht' },
  'journal.log.undoFailed': { en: 'Could not be undone', de: 'Konnte nicht rückgängig gemacht werden' },
  'journal.log.undoChanged': {
    en: 'This day was changed in the meantime and was left as it is.',
    de: 'Dieser Tag wurde zwischenzeitlich geändert und bleibt so.',
  },
} satisfies Messages;
