import type { Messages } from '../types';

// Shared buttons, states and generic errors.
export const commonMessages = {
  'common.cancel': { en: 'Cancel', de: 'Abbrechen' },
  'common.edit': { en: 'Edit', de: 'Bearbeiten' },
  'common.save': { en: 'Save', de: 'Speichern' },
  'common.saving': { en: 'Saving…', de: 'Wird gespeichert…' },
  'common.apply': { en: 'Apply', de: 'Übernehmen' },
  'common.applying': { en: 'Applying…', de: 'Wird übernommen…' },
  'common.discard': { en: 'Discard', de: 'Verwerfen' },
  'common.close': { en: 'Close', de: 'Schließen' },
  'common.delete': { en: 'Delete', de: 'Löschen' },
  'common.remove': { en: 'Remove', de: 'Entfernen' },
  'common.add': { en: 'Add', de: 'Hinzufügen' },
  'common.loading': { en: 'Loading…', de: 'Lädt…' },
  'common.retry': { en: 'Try again', de: 'Erneut versuchen' },
  'common.saveFailed': { en: 'Your changes could not be saved', de: 'Deine Änderungen konnten nicht gespeichert werden' },
  // Playtimes, see utils/duration.ts
  'common.duration': { en: '{hours} h {minutes} min', de: '{hours} Std. {minutes} Min.' },
  'common.durationHours': { en: '{hours} h', de: '{hours} Std.' },
  'common.durationMinutes': { en: '{minutes} min', de: '{minutes} Min.' },
  'common.percent': { en: '{value}%', de: '{value} %' },
  'common.noDate': { en: 'No date', de: 'Kein Datum' },

  // Loader texts
  'loading.connecting': { en: 'Connecting…', de: 'Wird verbunden…' },
  'loading.ownLibrary': { en: 'Loading your library…', de: 'Deine Bibliothek wird geladen…' },
  'loading.friendLibrary': { en: "Loading {name}'s library…", de: 'Bibliothek von {name} wird geladen…' },
  'loading.slow': {
    en: 'The server is waking up. This can take up to a minute.',
    de: 'Der Server wacht gerade auf. Das kann bis zu einer Minute dauern.',
  },
  'loading.step.settings': { en: 'Loading settings…', de: 'Einstellungen werden geladen…' },
  'loading.step.entries': { en: 'Loading titles…', de: 'Titel werden geladen…' },
  'loading.step.profile': { en: 'Loading profile…', de: 'Profil wird geladen…' },
  'loading.step.lists': { en: 'Loading lists…', de: 'Listen werden geladen…' },
  'loading.step.friends': { en: 'Loading friends…', de: 'Freunde werden geladen…' },
  'loading.profile': { en: 'Loading profile…', de: 'Profil wird geladen…' },
  'loading.activity': { en: 'Loading activity…', de: 'Aktivität wird geladen…' },
  'loading.stats': { en: 'Loading statistics…', de: 'Statistiken werden geladen…' },
  'loading.friends': { en: 'Loading friends…', de: 'Freunde werden geladen…' },
  'loading.library': { en: 'Loading library…', de: 'Bibliothek wird geladen…' },
  'loading.libraryUpdating': { en: 'Updating library…', de: 'Bibliothek wird aktualisiert…' },
  'loading.lists': { en: 'Loading lists…', de: 'Listen werden geladen…' },
  'loading.achievements': { en: 'Loading achievements…', de: 'Erfolge werden geladen…' },
  'loading.journal': { en: 'Loading journal…', de: 'Tagebuch wird geladen…' },
  'loading.recap': { en: 'Loading recap…', de: 'Recap wird geladen…' },
  'loading.settings': { en: 'Loading settings…', de: 'Einstellungen werden geladen…' },
  'loading.steam': { en: 'Loading Steam connection…', de: 'Steam-Verbindung wird geladen…' },
  'loading.steamIgnored': { en: 'Loading ignored games…', de: 'Ignorierte Spiele werden geladen…' },
  'loading.details': { en: 'Loading details…', de: 'Details werden geladen…' },

  'nav.profile': { en: 'Profile', de: 'Profil' },
  'nav.friends': { en: 'Friends', de: 'Freunde' },
  'nav.library': { en: 'Library', de: 'Bibliothek' },
  'nav.lists': { en: 'Lists', de: 'Listen' },
  'nav.achievements': { en: 'Achievements', de: 'Erfolge' },
  'nav.journal': { en: 'Journal', de: 'Tagebuch' },
  'nav.more': { en: 'More', de: 'Mehr' },
  'nav.settings': { en: 'Settings', de: 'Einstellungen' },

  // Next season of a watched show, offered in the entry modal
  'nextSeason.start': { en: 'Start season {number}', de: 'Staffel {number} beginnen' },
  'nextSeason.loading': { en: 'Loading season {number}…', de: 'Staffel {number} wird geladen…' },
  'nextSeason.failed': {
    en: 'Season {number} could not be loaded. Please try again.',
    de: 'Staffel {number} konnte nicht geladen werden. Bitte versuche es noch einmal.',
  },
  'nextSeason.notFound': { en: 'TMDB does not list season {number} yet.', de: 'TMDB führt Staffel {number} noch nicht.' },

  // Rendered as prefix + highlighted username + suffix.
  'friendView.prefix': { en: 'Viewing ', de: 'Ansicht von ' },
  'friendView.suffix': { en: ' (read-only)', de: ' (nur lesen)' },
  'friendView.exit': { en: 'Exit', de: 'Verlassen' },
  'friendView.ended.waiting': {
    en: 'You can no longer see {name}: they only let in people they have added.',
    de: 'Du siehst {name} nicht mehr: Dafür müsst ihr euch gegenseitig hinzugefügt haben.',
  },
  'friendView.ended.closed': { en: '{name} is private now.', de: '{name} ist jetzt privat.' },
  'friendView.ended.removed': {
    en: '{name} is no longer in your friends list.',
    de: '{name} ist nicht mehr in deiner Freundesliste.',
  },
  'common.networkError': {
    en: 'No connection to the server. Check your internet connection and try again.',
    de: 'Keine Verbindung zum Server. Prüfe deine Internetverbindung und versuche es noch einmal.',
  },
} satisfies Messages;
