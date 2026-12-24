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
    en: 'The {year} recap unlocks on January 1, {next}.',
    de: 'Das Recap {year} wird am 1. Januar {next} freigeschaltet.',
  },
  'recap.start': { en: 'Start recap', de: 'Recap starten' },
  'recap.backToProfile': { en: 'Back to profile', de: 'Zurück zum Profil' },
  'recap.carouselAria': { en: 'Recap {year}', de: 'Recap {year}' },
  'recap.previousSlide': { en: 'Previous slide', de: 'Vorherige Folie' },
  'recap.nextSlide': { en: 'Next slide', de: 'Nächste Folie' },
  'recap.slideAria': { en: '{current} of {total}: {label}', de: '{current} von {total}: {label}' },
  'recap.goToSlide': { en: 'Go to slide {number}: {label}', de: 'Zu Folie {number}: {label}' },
  'recap.navHint': {
    en: 'tap left or right, or use ← →, to navigate · hold to pause',
    de: 'links oder rechts tippen oder ← → zum Blättern · gedrückt halten pausiert',
  },
  'recap.pause': { en: 'Pause autoplay', de: 'Automatisches Weiterblättern pausieren' },
  'recap.play': { en: 'Resume autoplay', de: 'Automatisches Weiterblättern fortsetzen' },

  // Counted nouns (German dative forms where a preposition needs them).
  'recap.n.title': { en: '{count} titles', de: '{count} Titel' },
  'recap.n.title_one': { en: '{count} title', de: '{count} Titel' },
  'recap.n.log': { en: '{count} logs', de: '{count} Tagebucheinträge' },
  'recap.n.log_one': { en: '{count} log', de: '{count} Tagebucheintrag' },
  'recap.n.day': { en: '{count} days', de: '{count} Tage' },
  'recap.n.day_one': { en: '{count} day', de: '{count} Tag' },
  'recap.n.dayDat': { en: '{count} days', de: '{count} Tagen' },
  'recap.n.dayDat_one': { en: '{count} day', de: '{count} Tag' },
  'recap.n.activeDay': { en: '{count} active days', de: '{count} aktive Tage' },
  'recap.n.activeDay_one': { en: '{count} active day', de: '{count} aktiver Tag' },
  'recap.n.activeDayDat': { en: '{count} active days', de: '{count} aktiven Tagen' },
  'recap.n.activeDayDat_one': { en: '{count} active day', de: '{count} aktiven Tag' },
  'recap.n.episode': { en: '{count} episodes', de: '{count} Folgen' },
  'recap.n.episode_one': { en: '{count} episode', de: '{count} Folge' },
  'recap.n.hour': { en: '{hours} h', de: '{hours} Std.' },
  'recap.n.month': { en: '{count} months', de: '{count} Monate' },
  'recap.n.monthDat': { en: '{count} months', de: '{count} Monaten' },
  'recap.n.ratedFinish': { en: '{count} rated titles', de: '{count} bewerteten Titeln' },
  'recap.n.ratedFinish_one': { en: '{count} rated title', de: '{count} bewerteten Titel' },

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
    en: 'Add journal days or start and finish dates, and your {year} recap fills up.',
    de: 'Trage Tagebuchtage, Start- oder Enddaten ein, dann füllt sich dein Recap {year}.',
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
  'recap.intro.firstLog': { en: 'Your first log of the year', de: 'Dein erster Tagebucheintrag des Jahres' },

  'recap.compare.label': { en: 'Year over year', de: 'Jahresvergleich' },
  'recap.compare.eyebrow': { en: '{year} vs {previous}', de: '{year} vs. {previous}' },
  'recap.compare.changeTitle': {
    en: '{change} finished titles compared with {previous}',
    de: '{change} abgeschlossene Titel gegenüber {previous}',
  },
  'recap.compare.stacksUp': { en: 'How {year} stacks up', de: 'So schlägt sich {year}' },
  'recap.compare.sameDays': {
    en: 'Exactly as many active days as in {previous}.',
    de: 'Genauso viele aktive Tage wie {previous}.',
  },
  'recap.compare.moreDays': { en: '{days} more than in {previous}.', de: '{days} mehr als {previous}.' },
  'recap.compare.fewerDays': { en: '{days} fewer than in {previous}.', de: '{days} weniger als {previous}.' },
  'recap.compare.titlesLogged': { en: 'Titles logged', de: 'Titel eingetragen' },
  'recap.compare.finished': { en: 'Finished', de: 'Abgeschlossen' },
  'recap.compare.activeDays': { en: 'Active days', de: 'Aktive Tage' },
  'recap.compare.logs': { en: 'Logs', de: 'Tagebucheinträge' },
  'recap.compare.before': { en: '{value} in {year}', de: '{value} in {year}' },
  'recap.compare.beat': { en: 'Beat {year}!', de: '{year} geschlagen!' },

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
  'recap.totals.onTheGo': { en: '{value} titles started', de: '{value} Titel begonnen' },
  'recap.totals.subtitle': {
    en: '{titles} logged on {days}, {logs} in total.',
    de: '{titles} an {days} eingetragen, insgesamt {logs}.',
  },

  'recap.months.label': { en: 'Months', de: 'Monate' },
  'recap.months.eyebrow': { en: 'Month by month', de: 'Monat für Monat' },
  'recap.months.title': { en: '{month} was your busiest month', de: '{month} war dein aktivster Monat' },
  'recap.months.subtitle': { en: '{titles}, {logs}.', de: '{titles}, {logs}.' },
  'recap.months.barTitle': {
    en: '{month}: {logs}, {finished} finished',
    de: '{month}: {logs}, {finished} abgeschlossen',
  },
  'recap.months.quietest': { en: 'Quietest month', de: 'Ruhigster Monat' },
  'recap.months.avgActive': { en: 'Titles active per month (avg.)', de: 'Aktive Titel pro Monat (Ø)' },
  'recap.months.logsTotal': { en: 'Logs in total', de: 'Tagebucheinträge insgesamt' },

  'recap.rhythm.label': { en: 'Rhythm', de: 'Rhythmus' },
  'recap.rhythm.eyebrow': { en: 'Your rhythm', de: 'Dein Rhythmus' },
  'recap.rhythm.title': { en: '{weekday}s were your day', de: 'Der {weekday} war dein Tag' },
  'recap.rhythm.subtitle': {
    en: 'Logs per weekday across the whole year.',
    de: 'Tagebucheinträge pro Wochentag über das ganze Jahr.',
  },
  'recap.rhythm.busiestDay': { en: 'Busiest day: {date} ({titles})', de: 'Aktivster Tag: {date} ({titles})' },
  'recap.rhythm.longestStreak': { en: 'Longest streak', de: 'Längste Tagesserie' },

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
  'recap.group.Creators': { en: 'Creators', de: 'Serienschöpfer' },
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
    en: 'Playtime of the games plus the runtime of all movies and of the series and anime you finished this year, and the reading time of your books.',
    de: 'Spielzeit der Spiele plus Laufzeit aller Filme sowie der Serien und Anime, die du dieses Jahr abgeschlossen hast, und die Lesezeit deiner Bücher.',
  },
  'recap.time.games': { en: 'hours in finished games', de: 'Stunden in abgeschlossenen Spielen' },
  'recap.time.movies': { en: 'hours of movies', de: 'Stunden Filme' },
  'recap.time.series': { en: 'hours of series', de: 'Stunden Serien' },
  'recap.time.anime': { en: 'hours of anime', de: 'Stunden Anime' },
  'recap.time.books': { en: 'hours of reading', de: 'Stunden Lesen' },
  'recap.time.rewatches': { en: 'rewatches & replays', de: 'Wiederholungen' },

  // {hours} / {value} are the highlighted numbers; count only picks the plural.
  'recap.gaming.label': { en: 'Gaming year', de: 'Spieljahr' },
  'recap.gaming.eyebrow': { en: 'Your gaming year', de: 'Dein Spieljahr' },
  'recap.gaming.title': { en: '{hours} hours played', de: '{hours} Stunden gespielt' },
  'recap.gaming.subtitle': {
    en: 'Playtime from your journal days; finished games without daily values count with their total.',
    de: 'Spielzeit aus deinen Tagebuchtagen; abgeschlossene Spiele ohne Tageswerte zählen mit ihrer Gesamtzeit.',
  },
  'recap.gaming.playDays': { en: 'play days', de: 'Spieltage' },
  'recap.gaming.average': { en: 'hours per play day (avg.)', de: 'Stunden pro Spieltag (Ø)' },

  'recap.watching.label': { en: 'Series year', de: 'Serienjahr' },
  'recap.watching.eyebrow': { en: 'Your series year', de: 'Dein Serienjahr' },
  'recap.watching.title': { en: '{value} episodes watched', de: '{value} Folgen geschaut' },
  'recap.watching.title_one': { en: '{value} episode watched', de: '{value} Folge geschaut' },
  'recap.watching.subtitle': {
    en: 'Episodes of series and anime from your journal days.',
    de: 'Folgen von Serien und Anime aus deinen Tagebuchtagen.',
  },
  'recap.watching.watchDays': { en: 'watch days', de: 'Serientage' },
  'recap.watching.average': { en: 'episodes per watch day (avg.)', de: 'Folgen pro Serientag (Ø)' },

  'recap.marathon.label': { en: 'Marathon days', de: 'Marathon-Tage' },
  'recap.marathon.eyebrow': { en: 'Marathon days', de: 'Marathon-Tage' },
  'recap.marathon.playTitle': { en: '{hours} hours in a single day', de: '{hours} Stunden an einem einzigen Tag' },
  'recap.marathon.episodeTitle': { en: '{value} episodes in a single day', de: '{value} Folgen an einem einzigen Tag' },
  'recap.marathon.episodeTitle_one': {
    en: '{value} episode in a single day',
    de: '{value} Folge an einem einzigen Tag',
  },
  'recap.marathon.subtitle': { en: 'The days you really went for it.', de: 'Die Tage, an denen du es wissen wolltest.' },
  'recap.marathon.playDay': { en: 'Longest play day: {date} ({amount})', de: 'Längster Spieltag: {date} ({amount})' },
  'recap.marathon.episodeDay': {
    en: 'Most episodes in a day: {date} ({amount})',
    de: 'Meiste Folgen an einem Tag: {date} ({amount})',
  },
  'recap.tempo.label': { en: 'Tempo', de: 'Tempo' },
  'recap.tempo.eyebrow': { en: 'Sprint and marathon', de: 'Sprint und Marathon' },
  'recap.tempo.title': { en: 'You raced through {title}', de: 'Durch {title} bist du gerast' },
  'recap.tempo.subtitle': { en: '{title} stayed with you for {span}.', de: '{title} hat dich {span} begleitet.' },
  'recap.tempo.fastest': { en: 'Finished in {span}', de: 'In {span} abgeschlossen' },
  'recap.tempo.longest': { en: '{span} together', de: '{span} zusammen' },
  'recap.achievements.label': { en: 'Achievements', de: 'Erfolge' },
  'recap.achievements.eyebrow': { en: 'Trophy cabinet', de: 'Trophäenschrank' },
  'recap.achievements.title': { en: '{value} achievements unlocked', de: '{value} Erfolge freigeschaltet' },
  'recap.achievements.title_one': { en: '{value} achievement unlocked', de: '{value} Erfolg freigeschaltet' },
  'recap.achievements.subtitle': { en: 'And these were the rarest of your year.', de: 'Und das waren die seltensten des Jahres.' },

  // Fun equivalents of the year's hours; {count} is the highlighted number.
  'recap.fun.heading': { en: 'In that time you could also have…', de: 'In der Zeit hättest du auch…' },
  'recap.fun.shuffle': { en: 'Give me another', de: 'Noch einen' },
  'recap.fun.sydney': {
    en: 'flown from Berlin to Sydney {count} times',
    de: '{count}-mal von Berlin nach Sydney fliegen können',
  },
  'recap.fun.walk': { en: 'walked {count} km', de: '{count} km zu Fuß gehen können' },
  'recap.fun.ice': {
    en: 'taken the ICE from Hamburg to Munich {count} times (if it runs on time)',
    de: '{count}-mal mit dem ICE von Hamburg nach München fahren können (wenn er pünktlich ist)',
  },
  'recap.fun.lotr': {
    en: 'watched the extended Lord of the Rings trilogy {count} times',
    de: '{count}-mal die Extended-Edition der Herr-der-Ringe-Trilogie schauen können',
  },
  'recap.fun.tatort': { en: 'solved {count} Tatort cases', de: '{count} Tatort-Fälle lösen können' },
  'recap.fun.friends': {
    en: 'binged every single episode of Friends {count} times',
    de: '{count}-mal jede einzelne Folge Friends bingen können',
  },
  'recap.fun.starWars': {
    en: 'watched all nine Star Wars saga films {count} times',
    de: '{count}-mal alle neun Star-Wars-Saga-Filme schauen können',
  },
  'recap.fun.potter': {
    en: 'watched all eight Harry Potter films {count} times',
    de: '{count}-mal alle acht Harry-Potter-Filme schauen können',
  },
  'recap.fun.titanic': {
    en: 'watched Titanic {count} times (there was room on that door)',
    de: '{count}-mal Titanic schauen können (auf der Tür war Platz)',
  },
  'recap.fun.eggs': {
    en: 'hard-boiled {count} eggs, one after another',
    de: '{count} Eier hart kochen können, eins nach dem anderen',
  },
  'recap.fun.popcorn': { en: 'microwaved {count} bags of popcorn', de: '{count} Tüten Mikrowellen-Popcorn machen können' },
  'recap.fun.sourdough': {
    en: 'baked {count} sourdough loaves from scratch',
    de: '{count} Sauerteigbrote von Grund auf backen können',
  },
  'recap.fun.pizza': { en: 'waited for {count} pizza deliveries', de: 'auf {count} Pizzalieferungen warten können' },
  'recap.fun.coffee': { en: 'brewed {count} pots of filter coffee', de: '{count} Kannen Filterkaffee kochen können' },
  'recap.fun.iss': { en: 'orbited Earth {count} times on the ISS', de: '{count}-mal mit der ISS die Erde umrunden können' },
  'recap.fun.moon': {
    en: 'flown to the Moon {count} times at Apollo 11 speed',
    de: '{count}-mal im Apollo-11-Tempo zum Mond fliegen können',
  },
  'recap.fun.sunlight': {
    en: 'sent a beam of light to the Sun and back {count} times',
    de: '{count}-mal einen Lichtstrahl zur Sonne und zurück schicken können',
  },
  'recap.fun.naps': { en: 'taken {count} perfect power naps', de: '{count} perfekte Powernaps machen können' },
  'recap.fun.marathon': {
    en: 'run {count} marathons at a very relaxed pace',
    de: '{count} Marathons in sehr gemütlichem Tempo laufen können',
  },
  'recap.fun.teeth': {
    en: 'brushed your teeth {count} times, dentist-approved',
    de: 'dir {count}-mal zahnarztkonform die Zähne putzen können',
  },
  'recap.fun.nights': { en: 'slept through {count} full nights', de: '{count} Nächte komplett durchschlafen können' },
  'recap.fun.tour': {
    en: 'ridden the entire Tour de France {count} times at winner pace',
    de: '{count}-mal die komplette Tour de France im Siegertempo fahren können',
  },
  'recap.fun.bohemian': {
    en: 'listened to Bohemian Rhapsody {count} times. Galileo!',
    de: '{count}-mal Bohemian Rhapsody hören können. Galileo!',
  },
  'recap.fun.snail': {
    en: 'watched a snail crawl {count} km',
    de: 'einer Schnecke {count} km beim Kriechen zusehen können',
  },
  'recap.fun.sloth': {
    en: 'followed a sloth for {count} km (at full sloth speed)',
    de: 'einem Faultier {count} km hinterherlaufen können (bei Faultier-Höchstgeschwindigkeit)',
  },
  'recap.fun.minecraft': { en: 'survived {count} Minecraft days', de: '{count} Minecraft-Tage überleben können' },
  'recap.fun.warAndPeace': { en: 'read War and Peace {count} times', de: '{count}-mal Krieg und Frieden lesen können' },
  'recap.fun.rubik': {
    en: "solved {count} Rubik's cubes at beginner speed",
    de: '{count} Zauberwürfel im Anfängertempo lösen können',
  },
  'recap.fun.everest': {
    en: 'climbed Mount Everest {count} times, base camp included',
    de: '{count}-mal den Mount Everest besteigen können, Basislager inklusive',
  },
  'recap.fun.rickroll': {
    en: 'been rickrolled {count} times in a row',
    de: 'dich {count}-mal hintereinander rickrollen lassen können',
  },

  'recap.ratings.label': { en: 'Top rated', de: 'Bestbewertet' },
  'recap.ratings.eyebrow': { en: 'Best of the year', de: 'Das Beste des Jahres' },
  'recap.ratings.title': { en: 'Your top rated in {year}', de: 'Deine Bestbewerteten {year}' },
  'recap.ratings.subtitle': { en: 'On average {rating} for {finishes}.', de: 'Im Schnitt {rating} bei {finishes}.' },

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
    en: '{titles} on {days}, {finished} of them finished.',
    de: '{titles} an {days}, {finished} davon abgeschlossen.',
  },
  'recap.outro.latestLog': { en: 'Latest log · {date}', de: 'Letzter Tagebucheintrag · {date}' },
  'recap.outro.watchAgain': { en: 'Watch again', de: 'Noch einmal ansehen' },

  'recap.card.header': { en: 'MEDIAVAULT · RECAP', de: 'MEDIAVAULT · RECAP' },
  'recap.card.topGenre': { en: 'Top genre', de: 'Top-Genre' },
  'recap.card.mostLogged': { en: 'Most logged', de: 'Am häufigsten' },
  'recap.card.topRated': { en: 'Top rated', de: 'Bestbewertet' },
  'recap.card.oldest': { en: 'Oldest title', de: 'Ältester Titel' },
  'recap.card.finishedVs': { en: 'Finished vs {year}', de: 'Abgeschlossen vs. {year}' },
  'recap.card.download': { en: 'Download card', de: 'Karte herunterladen' },
  'recap.card.creating': { en: 'Creating image…', de: 'Bild wird erstellt…' },
  'recap.card.failed': {
    en: 'Couldn\'t create the image. Please try again.',
    de: 'Das Bild konnte nicht erstellt werden. Bitte versuche es noch einmal.',
  },
  'recap.card.fileName': { en: 'mediavault-recap-{year}.png', de: 'mediavault-recap-{year}.png' },
} satisfies Messages;
