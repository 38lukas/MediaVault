import type { Messages } from '../types';

// Friends page.
export const friendsMessages = {
  'friends.title': { en: 'Friends', de: 'Freunde' },
  'friends.username': { en: 'Username', de: 'Benutzername' },
  'friends.add': { en: 'Add friend', de: 'Freund hinzufügen' },
  'friends.adding': { en: 'Adding…', de: 'Wird hinzugefügt…' },
  'friends.empty': {
    en: 'No friends yet. Add someone by their username to follow their library.',
    de: 'Noch keine Freunde. Füge jemanden über den Benutzernamen hinzu, um seiner Bibliothek zu folgen.',
  },
  'friends.removeAria': { en: 'Remove {name}', de: '{name} entfernen' },
  'friends.viewLibrary': { en: 'View library', de: 'Bibliothek ansehen' },
  'friends.loadFailed': { en: 'Failed to load friends', de: 'Freunde konnten nicht geladen werden' },
  'friends.addFailed': { en: 'Failed to add friend', de: 'Freund konnte nicht hinzugefügt werden' },
  'friends.removeFailed': { en: 'Failed to remove friend', de: 'Freund konnte nicht entfernt werden' },
} satisfies Messages;
