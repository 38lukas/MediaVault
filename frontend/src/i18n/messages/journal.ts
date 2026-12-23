import type { Messages } from '../types';

// Journal calendars (media modal tab and journal page).
export const journalMessages = {
  // Monday first, comma separated.
  'calendar.weekdays': { en: 'Mo,Tu,We,Th,Fr,Sa,Su', de: 'Mo,Di,Mi,Do,Fr,Sa,So' },
  'calendar.previousMonth': { en: 'Previous month', de: 'Vorheriger Monat' },
  'calendar.nextMonth': { en: 'Next month', de: 'Nächster Monat' },
  'calendar.startedMarker': { en: 'S', de: 'B' },
  'calendar.finishedMarker': { en: 'F', de: 'E' },

  'journal.daysLogged': { en: '{count} days {verb}', de: '{count} Tage {verb}' },
  'journal.daysLogged_one': { en: '{count} day {verb}', de: '{count} Tag {verb}' },
  'journal.inMonth': { en: '{count} in {month}', de: '{count} im {month}' },

  'journal.title': { en: 'Journal', de: 'Tagebuch' },
  'journal.today': { en: 'Today', de: 'Heute' },
  'journal.loadFailed': { en: 'Failed to fetch media entries', de: 'Einträge konnten nicht geladen werden' },
  'journal.showAll': {
    en: 'Show all {count} entries logged this day',
    de: 'Alle {count} Einträge dieses Tages anzeigen',
  },
  'journal.noEntriesMonth': {
    en: 'No entries logged this month',
    de: 'Keine Einträge in diesem Monat',
  },
  'journal.monthEntries': { en: '{count} entries logged in {month}', de: '{count} Einträge im {month}' },
  'journal.monthEntries_one': { en: '{count} entry logged in {month}', de: '{count} Eintrag im {month}' },
  'journal.monthDays': { en: '{count} days', de: '{count} Tage' },
  'journal.monthDays_one': { en: '{count} day', de: '{count} Tag' },
  'journal.open': { en: 'Open {title}', de: '{title} öffnen' },
} satisfies Messages;
