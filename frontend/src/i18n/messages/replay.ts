import type { Messages } from '../types';

// Year in review: profile teaser, slideshow, share card. {placeholders} in titles may be highlighted nodes.
export const replayMessages = {
  'replay.title': { en: 'Year in Review', de: 'Jahresrückblick' },
  'replay.year': { en: 'Year', de: 'Jahr' },
  'replay.loadFailed': { en: 'Failed to load the year in review', de: 'Jahresrückblick konnte nicht geladen werden' },
  'replay.teaser': {
    en: 'The year in games, shows, movies and books, slide by slide.',
    de: 'Das Jahr in Spielen, Serien, Filmen und Büchern, Folie für Folie.',
  },
  'replay.titlesLogged': { en: 'titles logged', de: 'Titel eingetragen' },
  'replay.finished': { en: 'finished', de: 'abgeschlossen' },
  'replay.activeDays': { en: 'active days', de: 'aktive Tage' },
  'replay.dayStreak': { en: 'day streak', de: 'Tage am Stück' },
  'replay.unlocks': {
    en: 'The {year} replay unlocks on 1 January {next}.',
    de: 'Der Rückblick auf {year} wird am 1. Januar {next} freigeschaltet.',
  },
  'replay.start': { en: 'Start replay', de: 'Rückblick starten' },
  'replay.backToProfile': { en: 'Back to profile', de: 'Zurück zum Profil' },
  'replay.carouselAria': { en: 'Year in review {year}', de: 'Jahresrückblick {year}' },
  'replay.previousSlide': { en: 'Previous slide', de: 'Vorherige Folie' },
  'replay.nextSlide': { en: 'Next slide', de: 'Nächste Folie' },
  'replay.slideAria': { en: '{current} of {total}: {label}', de: '{current} von {total}: {label}' },
  'replay.goToSlide': { en: 'Go to slide {number}: {label}', de: 'Zu Folie {number}: {label}' },
  'replay.navHint': { en: 'use ← → to navigate', de: 'mit ← → blättern' },

  // Counted nouns (German dative forms where a preposition needs them).
  'replay.n.title': { en: '{count} titles', de: '{count} Titel' },
  'replay.n.title_one': { en: '{count} title', de: '{count} Titel' },
  'replay.n.log': { en: '{count} logs', de: '{count} Einträge' },
  'replay.n.log_one': { en: '{count} log', de: '{count} Eintrag' },
  'replay.n.logDat': { en: '{count} logs', de: '{count} Einträgen' },
  'replay.n.logDat_one': { en: '{count} log', de: '{count} Eintrag' },
  'replay.n.day': { en: '{count} days', de: '{count} Tage' },
  'replay.n.day_one': { en: '{count} day', de: '{count} Tag' },
  'replay.n.dayDat': { en: '{count} days', de: '{count} Tagen' },
  'replay.n.dayDat_one': { en: '{count} day', de: '{count} Tag' },
  'replay.n.activeDay': { en: '{count} active days', de: '{count} aktive Tage' },
  'replay.n.activeDay_one': { en: '{count} active day', de: '{count} aktiver Tag' },
  'replay.n.activeDayDat': { en: '{count} active days', de: '{count} aktiven Tagen' },
  'replay.n.activeDayDat_one': { en: '{count} active day', de: '{count} aktiven Tag' },
  'replay.n.ratedFinish': { en: '{count} rated finishes', de: '{count} bewertete Abschlüsse' },
  'replay.n.ratedFinish_one': { en: '{count} rated finish', de: '{count} bewerteten Abschluss' },

  'replay.verb.played': { en: 'played', de: 'gespielt' },
  'replay.verb.watched': { en: 'watched', de: 'geschaut' },
  'replay.verb.read': { en: 'read', de: 'gelesen' },
  'replay.verb.logged': { en: 'logged', de: 'eingetragen' },

  'replay.ownName': { en: 'Your {year}', de: 'Dein {year}' },
  'replay.friendName': { en: "{name}'s {year}", de: '{year} von {name}' },
  'replay.myCard': { en: 'My {year}', de: 'Mein {year}' },

  'replay.empty.label': { en: 'Nothing yet', de: 'Noch nichts' },
  'replay.empty.eyebrow': { en: '{year} in review', de: 'Rückblick {year}' },
  'replay.empty.title': { en: 'Nothing logged yet', de: 'Noch nichts eingetragen' },
  'replay.empty.subtitle': {
    en: 'Add journal days, start or finish dates to entries and your {year} replay fills up.',
    de: 'Trage Tagebuch-Tage, Start- oder Enddaten ein und dein Rückblick auf {year} füllt sich.',
  },

  'replay.intro.label': { en: 'Intro', de: 'Intro' },
  'replay.intro.eyebrow': { en: 'Year in review', de: 'Jahresrückblick' },
  'replay.intro.subtitle': {
    en: 'A look back at everything you played, watched and read.',
    de: 'Ein Blick zurück auf alles, was du gespielt, geschaut und gelesen hast.',
  },
  'replay.intro.subtitleStart': {
    en: 'A look back at everything you played, watched and read. It all started on {date}.',
    de: 'Ein Blick zurück auf alles, was du gespielt, geschaut und gelesen hast. Alles begann am {date}.',
  },
  'replay.intro.firstLog': { en: 'Your first log of the year', de: 'Dein erster Eintrag des Jahres' },

  'replay.compare.label': { en: 'Year over year', de: 'Jahresvergleich' },
  'replay.compare.eyebrow': { en: '{year} vs {previous}', de: '{year} vs. {previous}' },
  'replay.compare.changeTitle': {
    en: '{change} finished compared with {previous}',
    de: '{change} abgeschlossen im Vergleich zu {previous}',
  },
  'replay.compare.stacksUp': { en: 'How {year} stacks up', de: 'So schlägt sich {year}' },
  'replay.compare.sameDays': {
    en: 'Exactly as many active days as in {previous}.',
    de: 'Genau so viele aktive Tage wie {previous}.',
  },
  'replay.compare.moreDays': { en: '{days} more than in {previous}.', de: '{days} mehr als {previous}.' },
  'replay.compare.fewerDays': { en: '{days} fewer than in {previous}.', de: '{days} weniger als {previous}.' },
  'replay.compare.titlesLogged': { en: 'Titles logged', de: 'Titel eingetragen' },
  'replay.compare.finished': { en: 'Finished', de: 'Abgeschlossen' },
  'replay.compare.activeDays': { en: 'Active days', de: 'Aktive Tage' },
  'replay.compare.logs': { en: 'Logs', de: 'Einträge' },
  'replay.compare.before': { en: '{value} in {year}', de: '{value} in {year}' },

  'replay.types.label': { en: 'Media types', de: 'Medientypen' },
  'replay.types.eyebrow': { en: 'What filled your year', de: 'Was dein Jahr gefüllt hat' },
  'replay.types.title': { en: 'Mostly {type}', de: 'Vor allem {type}' },
  'replay.types.subtitle': {
    en: '{titles} {verb}, {started} started this year.',
    de: '{titles} {verb}, {started} dieses Jahr begonnen.',
  },
  'replay.types.logged': { en: '{type} logged', de: '{type} eingetragen' },
  'replay.types.finished': { en: '{type} finished', de: '{type} abgeschlossen' },

  'replay.totals.label': { en: 'The final count', de: 'Die Bilanz' },
  'replay.totals.eyebrow': { en: 'The final count', de: 'Die Bilanz' },
  // {value} is the highlighted number; count only picks the plural.
  'replay.totals.finished': { en: '{value} titles finished', de: '{value} Titel abgeschlossen' },
  'replay.totals.finished_one': { en: '{value} title finished', de: '{value} Titel abgeschlossen' },
  'replay.totals.onTheGo': { en: '{value} titles on the go', de: '{value} Titel in Arbeit' },
  'replay.totals.subtitle': {
    en: '{titles} logged on {days}, {logs} in total.',
    de: '{titles} an {days} eingetragen, insgesamt {logs}.',
  },

  'replay.months.label': { en: 'Months', de: 'Monate' },
  'replay.months.eyebrow': { en: 'Month by month', de: 'Monat für Monat' },
  'replay.months.title': { en: '{month} was your busiest month', de: '{month} war dein aktivster Monat' },
  'replay.months.subtitle': { en: '{titles} on {logs} that month.', de: '{titles} in {logs} in diesem Monat.' },
  'replay.months.barTitle': {
    en: '{month}: {logs}, {finished} finished',
    de: '{month}: {logs}, {finished} abgeschlossen',
  },
  'replay.months.quietest': { en: 'Quietest month', de: 'Ruhigster Monat' },
  'replay.months.avgActive': { en: 'Titles active per month (avg.)', de: 'Aktive Titel pro Monat (Ø)' },
  'replay.months.logsTotal': { en: 'Logs in total', de: 'Einträge insgesamt' },

  'replay.rhythm.label': { en: 'Rhythm', de: 'Rhythmus' },
  'replay.rhythm.eyebrow': { en: 'Your rhythm', de: 'Dein Rhythmus' },
  'replay.rhythm.title': { en: '{weekday}s were your day', de: 'Der {weekday} war dein Tag' },
  'replay.rhythm.subtitle': {
    en: 'Logs per weekday across the whole year.',
    de: 'Einträge pro Wochentag über das ganze Jahr.',
  },
  'replay.rhythm.busiestDay': { en: 'Busiest day: {date} ({titles})', de: 'Aktivster Tag: {date} ({titles})' },
  'replay.rhythm.longestStreak': { en: 'Longest streak', de: 'Längste Serie' },

  'replay.genres.label': { en: 'Genres', de: 'Genres' },
  'replay.genres.eyebrow': { en: 'Top genres', de: 'Top-Genres' },
  'replay.genres.title': { en: "You couldn't get enough of {genre}", de: 'Von {genre} konntest du nicht genug bekommen' },
  'replay.genres.subtitle': {
    en: 'Counted once per title you logged this year.',
    de: 'Einmal pro Titel gezählt, den du dieses Jahr eingetragen hast.',
  },

  'replay.creators.label': { en: 'Creators', de: 'Macher' },
  'replay.creators.eyebrow': { en: 'Studios, people & platforms', de: 'Studios, Menschen & Plattformen' },
  'replay.creators.title': { en: 'The names behind your year', de: 'Die Namen hinter deinem Jahr' },

  // Group labels sent by the backend (app/services/year_replay.py); unknown ones are shown as sent.
  'replay.group.Games': { en: 'Games', de: 'Spiele' },
  'replay.group.Movies & TV': { en: 'Movies & TV', de: 'Filme & Serien' },
  'replay.group.Books': { en: 'Books', de: 'Bücher' },
  'replay.group.Studios': { en: 'Studios', de: 'Studios' },
  'replay.group.Directors': { en: 'Directors', de: 'Regie' },
  'replay.group.Creators': { en: 'Creators', de: 'Macher' },
  'replay.group.Authors': { en: 'Authors', de: 'Autoren' },
  'replay.group.Platforms': { en: 'Platforms', de: 'Plattformen' },

  'replay.eras.label': { en: 'Old vs new', de: 'Alt vs. neu' },
  'replay.eras.eyebrow': { en: 'Old vs new', de: 'Alt vs. neu' },
  'replay.eras.allNew': { en: 'Only the {newest} for you', de: 'Für dich nur das {newest}' },
  'replay.eras.newest': { en: 'newest', de: 'Neueste' },
  'replay.eras.wentBack': { en: 'You went back to {year}', de: 'Du bist bis {year} zurückgegangen' },
  'replay.eras.allNewSubtitle': {
    en: 'Every dated title you logged came out in {year} or later.',
    de: 'Jeder datierte Titel, den du eingetragen hast, erschien {year} oder später.',
  },
  'replay.eras.oldestSubtitle': {
    en: '{title} was the oldest title you {verb} this year.',
    de: '{title} war der älteste Titel, den du dieses Jahr {verb} hast.',
  },
  'replay.eras.releasedSince': { en: 'released in {year} or later', de: 'erschienen {year} oder später' },
  'replay.eras.older': { en: 'older titles', de: 'ältere Titel' },
  'replay.eras.averageYear': { en: 'average release year', de: 'durchschnittliches Erscheinungsjahr' },
  'replay.eras.byDecade': { en: 'By decade', de: 'Nach Jahrzehnt' },

  'replay.time.label': { en: 'Time', de: 'Zeit' },
  'replay.time.eyebrow': { en: 'Time well spent', de: 'Gut investierte Zeit' },
  'replay.time.title': { en: 'Hours on the clock', de: 'Stunden auf der Uhr' },
  'replay.time.subtitle': {
    en: 'Playtime of the games, runtime of the series and anime finished this year, and every movie watch.',
    de: 'Spielzeit der Spiele, Laufzeit der dieses Jahr beendeten Serien und Anime und jedes geschauten Films.',
  },
  'replay.time.games': { en: 'hours in finished games', de: 'Stunden in abgeschlossenen Spielen' },
  'replay.time.movies': { en: 'hours of movies', de: 'Stunden Filme' },
  'replay.time.series': { en: 'hours of series', de: 'Stunden Serien' },
  'replay.time.anime': { en: 'hours of anime', de: 'Stunden Anime' },
  'replay.time.rewatches': { en: 'rewatches & replays', de: 'Wiederholungen' },

  'replay.ratings.label': { en: 'Top rated', de: 'Bestbewertet' },
  'replay.ratings.eyebrow': { en: 'Best of the year', de: 'Das Beste des Jahres' },
  'replay.ratings.title': { en: 'Your top rated in {year}', de: 'Deine Bestbewerteten {year}' },
  'replay.ratings.subtitle': {
    en: 'Average of {stars} stars over {finishes}.',
    de: 'Durchschnittlich {stars} Sterne über {finishes}.',
  },

  'replay.mostLogged.label': { en: 'Most logged', de: 'Am häufigsten' },
  'replay.mostLogged.eyebrow': { en: "Can't stop, won't stop", de: 'Nicht zu stoppen' },
  'replay.mostLogged.title': { en: '{title} kept you coming back', de: 'Zu {title} bist du immer wieder zurückgekehrt' },
  'replay.mostLogged.subtitle': { en: 'Logged on {days} this year.', de: 'Dieses Jahr an {days} eingetragen.' },

  'replay.friends.label': { en: 'Friends', de: 'Freunde' },
  'replay.friends.eyebrow': { en: 'In good company', de: 'In guter Gesellschaft' },
  'replay.friends.title': { en: 'You and {friend} both {verb} {title}', de: 'Du und {friend} habt beide {title} {verb}' },
  'replay.friends.shared': {
    en: '{titles} you both logged this year.',
    de: '{titles}, die ihr beide dieses Jahr eingetragen habt.',
  },
  'replay.friends.sharedOne': {
    en: 'The one title you both logged this year.',
    de: 'Der eine Titel, den ihr beide dieses Jahr eingetragen habt.',
  },

  'replay.outro.label': { en: 'Wrap-up', de: 'Abschluss' },
  'replay.outro.eyebrow': { en: "That's a wrap", de: 'Das war’s' },
  'replay.outro.title': { en: 'What a {year}', de: 'Was für ein {year}' },
  'replay.outro.subtitle': {
    en: '{titles}, {days} and {finished} finished.',
    de: '{titles}, {days} und {finished} abgeschlossen.',
  },
  'replay.outro.latestLog': { en: 'Latest log · {date}', de: 'Letzter Eintrag · {date}' },
  'replay.outro.watchAgain': { en: 'Watch again', de: 'Nochmal ansehen' },

  'replay.card.header': { en: 'MEDIAVAULT · YEAR IN REVIEW', de: 'MEDIAVAULT · JAHRESRÜCKBLICK' },
  'replay.card.topGenre': { en: 'Top genre', de: 'Top-Genre' },
  'replay.card.mostLogged': { en: 'Most logged', de: 'Am häufigsten' },
  'replay.card.topRated': { en: 'Top rated', de: 'Bestbewertet' },
  'replay.card.oldest': { en: 'Oldest title', de: 'Ältester Titel' },
  'replay.card.finishedVs': { en: 'Finished vs {year}', de: 'Abgeschlossen vs. {year}' },
  'replay.card.download': { en: 'Download card', de: 'Karte herunterladen' },
  'replay.card.creating': { en: 'Creating image…', de: 'Bild wird erstellt…' },
  'replay.card.failed': {
    en: "Couldn't create the image. Please try again.",
    de: 'Das Bild konnte nicht erstellt werden. Bitte versuche es erneut.',
  },
  'replay.card.fileName': { en: 'mediavault-{year}-in-review.png', de: 'mediavault-{year}-jahresrueckblick.png' },
} satisfies Messages;
