import type { Messages } from '../types';

export const notificationsMessages = {
  'notifications.title': { en: 'Notifications', de: 'Benachrichtigungen' },
  'notifications.unread': { en: 'Notifications, {count} new', de: 'Benachrichtigungen, {count} neu' },
  'notifications.new': { en: 'New', de: 'Neu' },
  'notifications.remove': { en: 'Remove {title}', de: '{title} entfernen' },
  'notifications.clear': { en: 'Clear all', de: 'Alle entfernen' },
  'notifications.empty': { en: 'Nothing new yet', de: 'Noch nichts Neues' },
  'notifications.emptyHint': {
    en: 'Releases, new seasons and Steam sales show up here.',
    de: 'Hier landen Releases, neue Staffeln und Steam-Sales.',
  },
  'notifications.release': { en: 'Out now', de: 'Jetzt erschienen' },
  'notifications.sale': { en: '{percent}% off on Steam · {price}', de: '{percent} % Rabatt bei Steam · {price}' },
  'notifications.season': { en: 'Season {number} is out', de: 'Staffel {number} ist da' },
} satisfies Messages;
