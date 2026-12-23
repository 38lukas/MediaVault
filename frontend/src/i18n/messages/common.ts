import type { Messages } from '../types';

// Shared buttons, states and generic errors.
export const commonMessages = {
  'common.cancel': { en: 'Cancel', de: 'Abbrechen' },
  'common.edit': { en: 'Edit', de: 'Bearbeiten' },
  'common.save': { en: 'Save', de: 'Speichern' },
  'common.saving': { en: 'Saving…', de: 'Speichert…' },
  'common.apply': { en: 'Apply', de: 'Übernehmen' },
  'common.applying': { en: 'Applying…', de: 'Wird übernommen…' },
  'common.discard': { en: 'Discard', de: 'Verwerfen' },
  'common.close': { en: 'Close', de: 'Schließen' },
  'common.delete': { en: 'Delete', de: 'Löschen' },
  'common.remove': { en: 'Remove', de: 'Entfernen' },
  'common.add': { en: 'Add', de: 'Hinzufügen' },
  'common.search': { en: 'Search', de: 'Suchen' },
  'common.loading': { en: 'Loading…', de: 'Lädt…' },
  'common.retry': { en: 'Try again', de: 'Erneut versuchen' },
  'common.saveFailed': { en: 'Your changes could not be saved', de: 'Deine Änderungen konnten nicht gespeichert werden' },
  'common.noDate': { en: 'No date', de: 'Kein Datum' },

  // Loader texts
  'loading.connecting': { en: 'Connecting…', de: 'Verbinde…' },
  'loading.ownLibrary': { en: 'Loading your library…', de: 'Deine Bibliothek wird geladen…' },
  'loading.friendLibrary': { en: "Loading {name}'s library…", de: 'Bibliothek von {name} wird geladen…' },
  'loading.slow': {
    en: 'The server is waking up. This can take up to a minute.',
    de: 'Der Server wacht gerade auf. Das kann bis zu einer Minute dauern.',
  },
  'loading.step.settings': { en: 'Fetching settings…', de: 'Einstellungen werden abgerufen…' },
  'loading.step.entries': { en: 'Fetching media entries…', de: 'Medieneinträge werden abgerufen…' },
  'loading.step.profile': { en: 'Fetching profile stats…', de: 'Profilstatistiken werden abgerufen…' },
  'loading.step.lists': { en: 'Fetching lists…', de: 'Listen werden abgerufen…' },
  'loading.step.friends': { en: 'Fetching friends…', de: 'Freunde werden abgerufen…' },
  'loading.profile': { en: 'Loading profile…', de: 'Profil wird geladen…' },
  'loading.activity': { en: 'Loading activity…', de: 'Aktivität wird geladen…' },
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
  'loading.friendEntries': { en: "Loading friends' entries…", de: 'Einträge von Freunden werden geladen…' },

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
    de: 'Staffel {number} konnte nicht geladen werden. Bitte versuche es erneut.',
  },
  'nextSeason.notFound': { en: 'TMDB does not list season {number} yet.', de: 'TMDB führt Staffel {number} noch nicht.' },

  // Rendered as prefix + highlighted username + suffix.
  'friendView.prefix': { en: 'Viewing ', de: 'Ansicht von ' },
  'friendView.suffix': { en: ' (read-only)', de: ' (nur lesen)' },
  'friendView.exit': { en: 'Exit', de: 'Verlassen' },
  'common.networkError': {
    en: 'Unable to reach the server. Check that the backend is running.',
    de: 'Der Server ist nicht erreichbar. Prüfe, ob das Backend läuft.',
  },
} satisfies Messages;
