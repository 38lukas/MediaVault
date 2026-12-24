import type { Messages } from '../types';

// Friends page.
export const friendsMessages = {
  'friends.title': { en: 'Friends', de: 'Freunde' },
  'friends.username': { en: 'Username', de: 'Benutzername' },
  'friends.adding': { en: 'Adding…', de: 'Wird hinzugefügt…' },
  'friends.empty': {
    en: 'No friends yet',
    de: 'Noch keine Freunde',
  },
  'friends.emptyText': {
    en: 'Add someone by their username to see their profile and library.',
    de: 'Füge jemanden über den Benutzernamen hinzu, dann siehst du Profil und Bibliothek.',
  },
  'friends.removeAria': { en: 'Remove {name}', de: '{name} entfernen' },
  'friends.viewProfile': { en: 'View profile', de: 'Profil ansehen' },
  'friends.waiting': { en: 'Still has to add you', de: 'Muss dich noch hinzufügen' },
  'friends.closed': { en: 'Private', de: 'Ist privat' },
  'friends.removeTitle': { en: 'Remove {name}?', de: '{name} entfernen?' },
  'friends.removeText': {
    en: '{name} disappears from your list.',
    de: '{name} verschwindet aus deiner Liste.',
  },
  'friends.removeTextMutual': {
    en: '{name} disappears from your list and can no longer see your profile either.',
    de: '{name} verschwindet aus deiner Liste und sieht dann auch dein Profil nicht mehr.',
  },
  'friends.followers': { en: 'Added you', de: 'Haben dich hinzugefügt' },
  'friends.followersHint.everyone': {
    en: 'These people have you in their list and can see your profile. Who may do that is up to you: Settings › Privacy.',
    de: 'Diese Leute haben dich in ihrer Liste und sehen dein Profil. Wer das darf, stellst du unter Einstellungen › Privatsphäre ein.',
  },
  'friends.followersHint.mutual': {
    en: 'These people have you in their list. Only those you added too can see your profile. You can change that under Settings › Privacy.',
    de: 'Diese Leute haben dich in ihrer Liste. Dein Profil sehen nur die, die du auch hinzugefügt hast. Das änderst du unter Einstellungen › Privatsphäre.',
  },
  'friends.followersHint.nobody': {
    en: 'These people have you in their list, but nobody can see your profile at the moment. You can change that under Settings › Privacy.',
    de: 'Diese Leute haben dich in ihrer Liste, aber dein Profil sieht gerade niemand. Das änderst du unter Einstellungen › Privatsphäre.',
  },
  'friends.addBack': { en: 'Add back', de: 'Auch hinzufügen' },
  'friends.addBackAria': { en: 'Add {name} back', de: '{name} auch hinzufügen' },
  'friends.leaveAria': { en: "Leave {name}'s list", de: 'Aus der Liste von {name} entfernen' },
  'friends.leaveTitle': { en: "Leave {name}'s list?", de: 'Aus der Liste von {name} entfernen?' },
  'friends.leaveText.everyone': {
    en: '{name} can no longer see your profile, but can add you again at any time.',
    de: '{name} sieht dein Profil dann nicht mehr, kann dich aber jederzeit wieder hinzufügen.',
  },
  'friends.leaveText.hidden': {
    en: '{name} cannot see your profile anyway. This only tidies up the list.',
    de: '{name} sieht dein Profil sowieso nicht. Du räumst damit nur die Liste auf.',
  },
  'friends.leaveFailed': {
    en: 'That did not work. Please try again.',
    de: 'Das hat nicht geklappt. Bitte versuche es noch einmal.',
  },
  'friends.loadFailed': { en: 'Failed to load friends', de: 'Freunde konnten nicht geladen werden' },
  'friends.addFailed': { en: 'Failed to add friend', de: 'Freund konnte nicht hinzugefügt werden' },
  'friends.removeFailed': { en: 'Failed to remove friend', de: 'Freund konnte nicht entfernt werden' },
} satisfies Messages;
