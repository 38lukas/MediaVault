import type { Messages } from '../types';

// Year recap: profile teaser, slideshow, share card. {placeholders} in titles may be highlighted nodes.
export const recapMessages = {
  'recap.title': { en: 'Recap', de: 'Recap' },
  'recap.year': { en: 'Year', de: 'Jahr' },
  'recap.loadFailed': { en: 'Failed to load the recap', de: 'Recap konnte nicht geladen werden' },
  'recap.teaser': {
    en: 'The year in games, shows, movies and books, slide by slide.',
    de: 'Das Jahr in Spielen, Serien, Filmen und Büchern, Folie für Folie.',
  },
  'recap.titlesLogged': { en: 'titles logged', de: 'Titel eingetragen' },
  'recap.finished': { en: 'finished', de: 'abgeschlossen' },
  'recap.activeDays': { en: 'active days', de: 'aktive Tage' },
  'recap.dayStreak': { en: 'day streak', de: 'Tage am Stück' },
  'recap.unlocks': {
    en: 'The {year} recap unlocks on 1 January {next}.',
    de: 'Das Recap {year} wird am 1. Januar {next} freigeschaltet.',
  },
  'recap.start': { en: 'Start recap', de: 'Recap starten' },
  'recap.backToProfile': { en: 'Back to profile', de: 'Zurück zum Profil' },
  'recap.carouselAria': { en: 'Recap {year}', de: 'Recap {year}' },
  'recap.previousSlide': { en: 'Previous slide', de: 'Vorherige Folie' },
  'recap.nextSlide': { en: 'Next slide', de: 'Nächste Folie' },
  'recap.slideAria': { en: '{current} of {total}: {label}', de: '{current} von {total}: {label}' },
  'recap.goToSlide': { en: 'Go to slide {number}: {label}', de: 'Zu Folie {number}: {label}' },
  'recap.navHint': { en: 'use ← → to navigate', de: 'mit ← → blättern' },

  // Counted nouns (German dative forms where a preposition needs them).
  'recap.n.title': { en: '{count} titles', de: '{count} Titel' },
  'recap.n.title_one': { en: '{count} title', de: '{count} Titel' },
  'recap.n.log': { en: '{count} logs', de: '{count} Einträge' },
  'recap.n.log_one': { en: '{count} log', de: '{count} Eintrag' },
  'recap.n.logDat': { en: '{count} logs', de: '{count} Einträgen' },
  'recap.n.logDat_one': { en: '{count} log', de: '{count} Eintrag' },
  'recap.n.day': { en: '{count} days', de: '{count} Tage' },
  'recap.n.day_one': { en: '{count} day', de: '{count} Tag' },
  'recap.n.dayDat': { en: '{count} days', de: '{count} Tagen' },
  'recap.n.dayDat_one': { en: '{count} day', de: '{count} Tag' },
  'recap.n.activeDay': { en: '{count} active days', de: '{count} aktive Tage' },
  'recap.n.activeDay_one': { en: '{count} active day', de: '{count} aktiver Tag' },
  'recap.n.activeDayDat': { en: '{count} active days', de: '{count} aktiven Tagen' },
  'recap.n.activeDayDat_one': { en: '{count} active day', de: '{count} aktiven Tag' },
  'recap.n.ratedFinish': { en: '{count} rated finishes', de: '{count} bewertete Abschlüsse' },
  'recap.n.ratedFinish_one': { en: '{count} rated finish', de: '{count} bewerteten Abschluss' },

  'recap.verb.played': { en: 'played', de: 'gespielt' },
  'recap.verb.watched': { en: 'watched', de: 'geschaut' },
  'recap.verb.read': { en: 'read', de: 'gelesen' },
  'recap.verb.logged': { en: 'logged', de: 'eingetragen' },

  'recap.ownName': { en: 'Your {year}', de: 'Dein {year}' },
  'recap.friendName': { en: "{name}'s {year}", de: '{year} von {name}' },
  'recap.myCard': { en: 'My {year}', de: 'Mein {year}' },

  'recap.empty.label': { en: 'Nothing yet', de: 'Noch nichts' },
  'recap.empty.eyebrow': { en: 'Recap {year}', de: 'Recap {year}' },
  'recap.empty.title': { en: 'Nothing logged yet', de: 'Noch nichts eingetragen' },
  'recap.empty.subtitle': {
    en: 'Add journal days, start or finish dates to entries and your {year} recap fills up.',
    de: 'Trage Tagebuch-Tage, Start- oder Enddaten ein und dein Recap {year} füllt sich.',
  },

  'recap.intro.label': { en: 'Intro', de: 'Intro' },
  'recap.intro.eyebrow': { en: 'Your recap', de: 'Dein Recap' },
  'recap.intro.subtitle': {
    en: 'A look back at everything you played, watched and read.',
    de: 'Ein Blick zurück auf alles, was du gespielt, geschaut und gelesen hast.',
  },
  'recap.intro.subtitleStart': {
    en: 'A look back at everything you played, watched and read. It all started on {date}.',
    de: 'Ein Blick zurück auf alles, was du gespielt, geschaut und gelesen hast. Alles begann am {date}.',
  },
  'recap.intro.firstLog': { en: 'Your first log of the year', de: 'Dein erster Eintrag des Jahres' },

  'recap.compare.label': { en: 'Year over year', de: 'Jahresvergleich' },
  'recap.compare.eyebrow': { en: '{year} vs {previous}', de: '{year} vs. {previous}' },
  'recap.compare.changeTitle': {
    en: '{change} finished compared with {previous}',
    de: '{change} abgeschlossen im Vergleich zu {previous}',
  },
  'recap.compare.stacksUp': { en: 'How {year} stacks up', de: 'So schlägt sich {year}' },
  'recap.compare.sameDays': {
    en: 'Exactly as many active days as in {previous}.',
    de: 'Genau so viele aktive Tage wie {previous}.',
  },
  'recap.compare.moreDays': { en: '{days} more than in {previous}.', de: '{days} mehr als {previous}.' },
  'recap.compare.fewerDays': { en: '{days} fewer than in {previous}.', de: '{days} weniger als {previous}.' },
  'recap.compare.titlesLogged': { en: 'Titles logged', de: 'Titel eingetragen' },
  'recap.compare.finished': { en: 'Finished', de: 'Abgeschlossen' },
  'recap.compare.activeDays': { en: 'Active days', de: 'Aktive Tage' },
  'recap.compare.logs': { en: 'Logs', de: 'Einträge' },
  'recap.compare.before': { en: '{value} in {year}', de: '{value} in {year}' },

  'recap.types.label': { en: 'Media types', de: 'Medientypen' },
  'recap.types.eyebrow': { en: 'What filled your year', de: 'Was dein Jahr gefüllt hat' },
  'recap.types.title': { en: 'Mostly {type}', de: 'Vor allem {type}' },
  'recap.types.subtitle': {
    en: '{titles} {verb}, {started} started this year.',
    de: '{titles} {verb}, {started} dieses Jahr begonnen.',
  },
  'recap.types.logged': { en: '{type} logged', de: '{type} eingetragen' },
  'recap.types.finished': { en: '{type} finished', de: '{type} abgeschlossen' },

  'recap.totals.label': { en: 'The final count', de: 'Die Bilanz' },
  'recap.totals.eyebrow': { en: 'The final count', de: 'Die Bilanz' },
  // {value} is the highlighted number; count only picks the plural.
  'recap.totals.finished': { en: '{value} titles finished', de: '{value} Titel abgeschlossen' },
  'recap.totals.finished_one': { en: '{value} title finished', de: '{value} Titel abgeschlossen' },
  'recap.totals.onTheGo': { en: '{value} titles on the go', de: '{value} Titel in Arbeit' },
  'recap.totals.subtitle': {
    en: '{titles} logged on {days}, {logs} in total.',
    de: '{titles} an {days} eingetragen, insgesamt {logs}.',
  },

  'recap.months.label': { en: 'Months', de: 'Monate' },
  'recap.months.eyebrow': { en: 'Month by month', de: 'Monat für Monat' },
  'recap.months.title': { en: '{month} was your busiest month', de: '{month} war dein aktivster Monat' },
  'recap.months.subtitle': { en: '{titles} on {logs} that month.', de: '{titles} in {logs} in diesem Monat.' },
  'recap.months.barTitle': {
    en: '{month}: {logs}, {finished} finished',
    de: '{month}: {logs}, {finished} abgeschlossen',
  },
  'recap.months.quietest': { en: 'Quietest month', de: 'Ruhigster Monat' },
  'recap.months.avgActive': { en: 'Titles active per month (avg.)', de: 'Aktive Titel pro Monat (Ø)' },
  'recap.months.logsTotal': { en: 'Logs in total', de: 'Einträge insgesamt' },

  'recap.rhythm.label': { en: 'Rhythm', de: 'Rhythmus' },
  'recap.rhythm.eyebrow': { en: 'Your rhythm', de: 'Dein Rhythmus' },
  'recap.rhythm.title': { en: '{weekday}s were your day', de: 'Der {weekday} war dein Tag' },
  'recap.rhythm.subtitle': {
    en: 'Logs per weekday across the whole year.',
    de: 'Einträge pro Wochentag über das ganze Jahr.',
  },
  'recap.rhythm.busiestDay': { en: 'Busiest day: {date} ({titles})', de: 'Aktivster Tag: {date} ({titles})' },
  'recap.rhythm.longestStreak': { en: 'Longest streak', de: 'Längste Serie' },

  'recap.genres.label': { en: 'Genres', de: 'Genres' },
  'recap.genres.eyebrow': { en: 'Top genres', de: 'Top-Genres' },
  'recap.genres.title': { en: "You couldn't get enough of {genre}", de: 'Von {genre} konntest du nicht genug bekommen' },
  'recap.genres.subtitle': {
    en: 'Counted once per title you logged this year.',
    de: 'Einmal pro Titel gezählt, den du dieses Jahr eingetragen hast.',
  },

  'recap.creators.label': { en: 'Creators', de: 'Macher' },
  'recap.creators.eyebrow': { en: 'Studios, people & platforms', de: 'Studios, Menschen & Plattformen' },
  'recap.creators.title': { en: 'The names behind your year', de: 'Die Namen hinter deinem Jahr' },

  // Group labels sent by the backend (app/services/year_recap.py); unknown ones are shown as sent.
  'recap.group.Games': { en: 'Games', de: 'Spiele' },
  'recap.group.Movies & TV': { en: 'Movies & TV', de: 'Filme & Serien' },
  'recap.group.Books': { en: 'Books', de: 'Bücher' },
  'recap.group.Studios': { en: 'Studios', de: 'Studios' },
  'recap.group.Directors': { en: 'Directors', de: 'Regie' },
  'recap.group.Creators': { en: 'Creators', de: 'Macher' },
  'recap.group.Authors': { en: 'Authors', de: 'Autoren' },
  'recap.group.Platforms': { en: 'Platforms', de: 'Plattformen' },

  'recap.eras.label': { en: 'Old vs new', de: 'Alt vs. neu' },
  'recap.eras.eyebrow': { en: 'Old vs new', de: 'Alt vs. neu' },
  'recap.eras.allNew': { en: 'Only the {newest} for you', de: 'Für dich nur das {newest}' },
  'recap.eras.newest': { en: 'newest', de: 'Neueste' },
  'recap.eras.wentBack': { en: 'You went back to {year}', de: 'Du bist bis {year} zurückgegangen' },
  'recap.eras.allNewSubtitle': {
    en: 'Every dated title you logged came out in {year} or later.',
    de: 'Jeder datierte Titel, den du eingetragen hast, erschien {year} oder später.',
  },
  'recap.eras.oldestSubtitle': {
    en: '{title} was the oldest title you {verb} this year.',
    de: '{title} war der älteste Titel, den du dieses Jahr {verb} hast.',
  },
  'recap.eras.releasedSince': { en: 'released in {year} or later', de: 'erschienen {year} oder später' },
  'recap.eras.older': { en: 'older titles', de: 'ältere Titel' },
  'recap.eras.averageYear': { en: 'average release year', de: 'durchschnittliches Erscheinungsjahr' },
  'recap.eras.byDecade': { en: 'By decade', de: 'Nach Jahrzehnt' },

  'recap.time.label': { en: 'Time', de: 'Zeit' },
  'recap.time.eyebrow': { en: 'Time well spent', de: 'Gut investierte Zeit' },
  'recap.time.title': { en: 'Hours on the clock', de: 'Stunden auf der Uhr' },
  'recap.time.subtitle': {
    en: 'Playtime of the games, runtime of the series and anime finished this year, and every movie watch.',
    de: 'Spielzeit der Spiele, Laufzeit der dieses Jahr beendeten Serien und Anime und jedes geschauten Films.',
  },
  'recap.time.games': { en: 'hours in finished games', de: 'Stunden in abgeschlossenen Spielen' },
  'recap.time.movies': { en: 'hours of movies', de: 'Stunden Filme' },
  'recap.time.series': { en: 'hours of series', de: 'Stunden Serien' },
  'recap.time.anime': { en: 'hours of anime', de: 'Stunden Anime' },
  'recap.time.rewatches': { en: 'rewatches & replays', de: 'Wiederholungen' },

  'recap.ratings.label': { en: 'Top rated', de: 'Bestbewertet' },
  'recap.ratings.eyebrow': { en: 'Best of the year', de: 'Das Beste des Jahres' },
  'recap.ratings.title': { en: 'Your top rated in {year}', de: 'Deine Bestbewerteten {year}' },
  'recap.ratings.subtitle': {
    en: 'Average of {stars} stars over {finishes}.',
    de: 'Durchschnittlich {stars} Sterne über {finishes}.',
  },

  'recap.mostLogged.label': { en: 'Most logged', de: 'Am häufigsten' },
  'recap.mostLogged.eyebrow': { en: "Can't stop, won't stop", de: 'Nicht zu stoppen' },
  'recap.mostLogged.title': { en: '{title} kept you coming back', de: 'Zu {title} bist du immer wieder zurückgekehrt' },
  'recap.mostLogged.subtitle': { en: 'Logged on {days} this year.', de: 'Dieses Jahr an {days} eingetragen.' },

  'recap.friends.label': { en: 'Friends', de: 'Freunde' },
  'recap.friends.eyebrow': { en: 'In good company', de: 'In guter Gesellschaft' },
  'recap.friends.title': { en: 'You and {friend} both {verb} {title}', de: 'Du und {friend} habt beide {title} {verb}' },
  'recap.friends.shared': {
    en: '{titles} you both logged this year.',
    de: '{titles}, die ihr beide dieses Jahr eingetragen habt.',
  },
  'recap.friends.sharedOne': {
    en: 'The one title you both logged this year.',
    de: 'Der eine Titel, den ihr beide dieses Jahr eingetragen habt.',
  },

  'recap.outro.label': { en: 'Wrap-up', de: 'Abschluss' },
  'recap.outro.eyebrow': { en: "That's a wrap", de: 'Das war’s' },
  'recap.outro.title': { en: 'What a {year}', de: 'Was für ein {year}' },
  'recap.outro.subtitle': {
    en: '{titles}, {days} and {finished} finished.',
    de: '{titles}, {days} und {finished} abgeschlossen.',
  },
  'recap.outro.latestLog': { en: 'Latest log · {date}', de: 'Letzter Eintrag · {date}' },
  'recap.outro.watchAgain': { en: 'Watch again', de: 'Nochmal ansehen' },

  'recap.card.header': { en: 'MEDIAVAULT · RECAP', de: 'MEDIAVAULT · RECAP' },
  'recap.card.topGenre': { en: 'Top genre', de: 'Top-Genre' },
  'recap.card.mostLogged': { en: 'Most logged', de: 'Am häufigsten' },
  'recap.card.topRated': { en: 'Top rated', de: 'Bestbewertet' },
  'recap.card.oldest': { en: 'Oldest title', de: 'Ältester Titel' },
  'recap.card.finishedVs': { en: 'Finished vs {year}', de: 'Abgeschlossen vs. {year}' },
  'recap.card.download': { en: 'Download card', de: 'Karte herunterladen' },
  'recap.card.creating': { en: 'Creating image…', de: 'Bild wird erstellt…' },
  'recap.card.failed': {
    en: "Couldn't create the image. Please try again.",
    de: 'Das Bild konnte nicht erstellt werden. Bitte versuche es erneut.',
  },
  'recap.card.fileName': { en: 'mediavault-recap-{year}.png', de: 'mediavault-recap-{year}.png' },
} satisfies Messages;
