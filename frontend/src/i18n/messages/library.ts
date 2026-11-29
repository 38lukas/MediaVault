import type { Messages } from '../types';

// Library page: toolbar, filters, sections, cards.
export const libraryMessages = {
  'library.searchPlaceholder': { en: 'Search your library', de: 'Bibliothek durchsuchen' },
  'library.searchAria': { en: 'Search by title', de: 'Nach Titel suchen' },
  'library.clearSearch': { en: 'Clear search', de: 'Suche löschen' },
  'library.addMedia': { en: 'Add Media', de: 'Medium hinzufügen' },
  'library.status': { en: 'Status', de: 'Status' },
  'library.rating': { en: 'Rating', de: 'Bewertung' },
  'library.favorites': { en: 'Favorites', de: 'Favoriten' },
  'library.sortBy': { en: 'Sort by', de: 'Sortieren nach' },
  'library.ascendingAria': { en: 'Ascending, switch to descending', de: 'Aufsteigend, zu absteigend wechseln' },
  'library.descendingAria': { en: 'Descending, switch to ascending', de: 'Absteigend, zu aufsteigend wechseln' },
  'library.ascending': { en: 'Ascending', de: 'Aufsteigend' },
  'library.descending': { en: 'Descending', de: 'Absteigend' },
  'library.reset': { en: 'Reset', de: 'Zurücksetzen' },
  'library.loadFailed': { en: 'Failed to fetch media entries', de: 'Einträge konnten nicht geladen werden' },
  'library.empty': { en: 'No media found.', de: 'Keine Medien gefunden.' },
  'library.favorite': { en: 'Favorite', de: 'Favorit' },
  'library.rewatchedAria': { en: 'Rewatched or replayed', de: 'Erneut geschaut oder gespielt' },
  'library.rewatched': { en: 'Rewatched', de: 'Wiederholt' },
  'library.noDate': { en: 'No date', de: 'Kein Datum' },
  'library.noDateTitle': { en: 'No Date', de: 'Kein Datum' },
} satisfies Messages;
