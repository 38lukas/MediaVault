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
  'common.noDate': { en: 'No date', de: 'Kein Datum' },
  'common.loadingAria': { en: 'Loading', de: 'Lädt' },

  'nav.profile': { en: 'Profile', de: 'Profil' },
  'nav.friends': { en: 'Friends', de: 'Freunde' },
  'nav.library': { en: 'Library', de: 'Bibliothek' },
  'nav.lists': { en: 'Lists', de: 'Listen' },
  'nav.achievements': { en: 'Achievements', de: 'Erfolge' },
  'nav.journal': { en: 'Journal', de: 'Tagebuch' },
  'nav.settings': { en: 'Settings', de: 'Einstellungen' },

  // Rendered as prefix + highlighted username + suffix.
  'friendView.prefix': { en: 'Viewing ', de: 'Ansicht von ' },
  'friendView.suffix': { en: ' (read-only)', de: ' (nur lesen)' },
  'friendView.exit': { en: 'Exit', de: 'Verlassen' },
  'common.networkError': {
    en: 'Unable to reach the server. Check that the backend is running.',
    de: 'Der Server ist nicht erreichbar. Prüfe, ob das Backend läuft.',
  },
} satisfies Messages;
