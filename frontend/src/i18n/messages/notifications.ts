import type { Messages } from '../types';

export const notificationsMessages = {
  'notifications.title': { en: 'Notifications', de: 'Benachrichtigungen' },
  'notifications.unread': { en: 'Notifications, {count} new', de: 'Benachrichtigungen, {count} neu' },
  'notifications.new': { en: 'New', de: 'Neu' },
  'notifications.empty': { en: 'Nothing new yet', de: 'Noch nichts Neues' },
  'notifications.emptyHint': {
    en: 'Releases and new seasons from your library show up here.',
    de: 'Hier landen Releases und neue Staffeln aus deiner Bibliothek.',
  },
  'notifications.release': { en: 'Out now', de: 'Jetzt erschienen' },
  'notifications.season': { en: 'Season {number} is out', de: 'Staffel {number} ist da' },
} satisfies Messages;
