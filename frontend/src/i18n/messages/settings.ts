import type { Messages } from '../types';

// Settings page: sidebar, account, appearance, profile visibility, library defaults.
export const settingsMessages = {
  'settings.title': { en: 'Settings', de: 'Einstellungen' },
  'settings.section.account': { en: 'Account', de: 'Konto' },
  'settings.section.appearance': { en: 'Appearance', de: 'Darstellung' },
  'settings.section.profile': { en: 'Profile', de: 'Profil' },
  'settings.section.library': { en: 'Library', de: 'Bibliothek' },

  'settings.account.username': { en: 'Username', de: 'Benutzername' },
  'settings.account.currentPassword': { en: 'Current password', de: 'Aktuelles Passwort' },
  'settings.account.newPassword': { en: 'New password', de: 'Neues Passwort' },
  'settings.account.confirmPassword': { en: 'Confirm new password', de: 'Neues Passwort bestätigen' },
  'settings.account.passwordTooShort': {
    en: 'At least {count} characters',
    de: 'Mindestens {count} Zeichen',
  },
  'settings.account.passwordsDontMatch': {
    en: 'Passwords do not match',
    de: 'Die Passwörter stimmen nicht überein',
  },
  'settings.account.updateFailed': { en: 'Account update failed', de: 'Konto konnte nicht aktualisiert werden' },
  'settings.account.updated': { en: 'Account updated successfully.', de: 'Konto erfolgreich aktualisiert.' },
  'settings.account.logout': { en: 'Log out', de: 'Abmelden' },

  'settings.appearance.colorTitle': { en: 'Primary color', de: 'Akzentfarbe' },
  'settings.appearance.colorHint': {
    en: 'Choose the accent color used throughout the site.',
    de: 'Wähle die Akzentfarbe, die überall auf der Seite verwendet wird.',
  },
  'settings.appearance.selectColor': { en: 'Select color', de: 'Farbe wählen' },
  'settings.appearance.selectColorAria': { en: 'Select primary color', de: 'Akzentfarbe wählen' },
  'settings.appearance.reset': { en: 'Reset', de: 'Zurücksetzen' },
  'settings.appearance.languageTitle': { en: 'Language', de: 'Sprache' },
  'settings.appearance.languageHint': {
    en: 'Language of the app on this device.',
    de: 'Sprache der App auf diesem Gerät.',
  },

  'settings.profile.hint': {
    en: 'Choose which elements are shown on your profile page.',
    de: 'Wähle aus, welche Elemente auf deiner Profilseite angezeigt werden.',
  },
  'settings.profile.backgroundTitle': { en: 'Header background', de: 'Hintergrund oben' },
  'settings.profile.backgroundHint': {
    en: 'Animated scene behind your avatar, ratings and achievements. Friends see it too.',
    de: 'Animierte Szene hinter Avatar, Bewertungen und Erfolgen. Freunde sehen sie auch.',
  },
  'settings.profile.frameTitle': { en: 'Avatar frame', de: 'Avatar-Rahmen' },
  'settings.profile.frameHint': {
    en: 'Animated frame around your profile picture, matching the backgrounds.',
    de: 'Animierter Rahmen um dein Profilbild, passend zu den Hintergründen.',
  },
  'avatarFrame.none': { en: 'None', de: 'Keiner' },
  'avatarFrame.forest': { en: 'Forest', de: 'Wald' },
  'avatarFrame.aurora': { en: 'Aurora', de: 'Polarlicht' },
  'avatarFrame.city': { en: 'Neon city', de: 'Neon-Stadt' },
  'avatarFrame.ocean': { en: 'Ocean sunset', de: 'Sonnenuntergang' },
  'settings.profile.elementsTitle': { en: 'Visible elements', de: 'Sichtbare Elemente' },
  'profileBackground.none': { en: 'None', de: 'Keiner' },
  'profileBackground.forest': { en: 'Windy forest', de: 'Windiger Wald' },
  'profileBackground.aurora': { en: 'Aurora night', de: 'Polarlicht' },
  'profileBackground.city': { en: 'Neon city', de: 'Neon-Stadt' },
  'profileBackground.ocean': { en: 'Ocean sunset', de: 'Sonnenuntergang am Meer' },
  'settings.profile.hideAria': { en: 'Hide {label} on the profile', de: '{label} im Profil ausblenden' },
  'settings.profile.showAria': { en: 'Show {label} on the profile', de: '{label} im Profil anzeigen' },

  'settings.library.defaultSort': { en: 'Default Sort By', de: 'Standard-Sortierung' },
  'settings.library.defaultType': { en: 'Default Media Type', de: 'Standard-Medientyp' },
  'settings.library.defaultGrid': { en: 'Default Grid Size', de: 'Standard-Rastergröße' },
  'settings.library.expanded': {
    en: 'Expanded when opening the library',
    de: 'Beim Öffnen der Bibliothek ausgeklappt',
  },
  'settings.library.allStatuses': { en: 'All statuses', de: 'Alle Status' },
  'settings.library.noStatuses': { en: 'None (all collapsed)', de: 'Keine (alle eingeklappt)' },
  'settings.library.expandedHint': {
    en: 'Unchecked statuses start collapsed and their covers are not drawn, which makes the library open faster. Click a status header in the library to expand it.',
    de: 'Nicht ausgewählte Status starten eingeklappt und ihre Cover werden nicht geladen, dadurch öffnet sich die Bibliothek schneller. Klicke in der Bibliothek auf eine Status-Überschrift, um sie auszuklappen.',
  },
} satisfies Messages;
