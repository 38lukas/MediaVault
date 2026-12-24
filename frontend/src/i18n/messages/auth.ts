import type { Messages } from '../types';

// Login / sign-up form.
export const authMessages = {
  'auth.signIn': { en: 'Sign in', de: 'Anmelden' },
  'auth.signingIn': { en: 'Signing in…', de: 'Wird angemeldet…' },
  'auth.createAccount': { en: 'Create account', de: 'Konto erstellen' },
  'auth.creatingAccount': { en: 'Creating account…', de: 'Konto wird erstellt…' },
  'auth.username': { en: 'Username', de: 'Benutzername' },
  'auth.password': { en: 'Password', de: 'Passwort' },
  'auth.confirmPassword': { en: 'Confirm password', de: 'Passwort bestätigen' },
  'auth.passwordTooShort': { en: 'At least {count} characters', de: 'Mindestens {count} Zeichen' },
  'auth.passwordsDontMatch': { en: 'Passwords do not match', de: 'Die Passwörter stimmen nicht überein' },
  'auth.loginFailed': { en: 'Login failed', de: 'Anmeldung fehlgeschlagen' },
  'auth.signUpFailed': { en: 'Sign-up failed', de: 'Registrierung fehlgeschlagen' },
  'auth.switchToSignIn': { en: 'Already have an account? Sign in', de: 'Schon ein Konto? Anmelden' },
  'auth.switchToSignUp': { en: 'New here? Create an account', de: 'Neu hier? Konto erstellen' },
  'auth.language': { en: 'Language', de: 'Sprache' },
} satisfies Messages;
