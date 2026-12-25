import type { Language } from '@/i18n/language';
import { isGameType } from '@/types/media';
import { RARITIES, type Rarity } from './rarity';

// Questions about a finished title; the answers make its rarity, so nobody has to pick one. Each one has to say
// how good the title is; what only shows a habit of the user (phone, skipping, talking about it) does not belong here.

// Icon, German, English.
type AnswerText = readonly [icon: string, de: string, en: string];

interface Source {
  // The same question in different words; one of them is asked.
  de: readonly string[];
  en: readonly string[];
  // From weak to strong. Every question shows six answers, "none" included.
  answers: readonly AnswerText[];
  // For titles the question does not fit; never counts.
  none?: AnswerText;
}

export interface Answer extends Record<Language, string> {
  icon: string;
  // 0 to 4; null does not count.
  value: number | null;
}

export interface Question extends Record<Language, string> {
  answers: Answer[];
  weight: number;
}

const STORYLESS: AnswerText = ['🤷', 'Gab keine richtige', 'There was none, really'];
const NOBODY: AnswerText = ['🤷', 'Gab keine richtigen', 'There were none, really'];
const OUR_WORLD: AnswerText = ['🏠', 'Spielt halt in unserer', 'It’s simply set in ours'];
const ENDLESS: AnswerText = ['♾️', 'Hört nie auf', 'It never ends'];
const NEVER_LOST: AnswerText = ['🤷', 'Kam nicht vor', 'Did not happen'];
const NO_SUCH: AnswerText = ['🤷', 'Gab keine', 'There were none'];
const NO_INTRO: AnswerText = ['🤷', 'Hatte keins', 'Had none'];

// Always asked, each time as another question.
const TOPICS = {
  story: [
    {
      de: ['Wie hat dir die Geschichte gefallen?'],
      en: ['How did you like the story?'],
      answers: [
        ['😴', 'Hab irgendwann abgeschaltet', 'Tuned out at some point'],
        ['😐', 'Lief so nebenher', 'Just ran along'],
        ['🙂', 'Wollte schon wissen, wie es weitergeht', 'Wanted to know what comes next'],
        ['😮', 'Hatte mich richtig', 'Really had me'],
        ['🤯', 'Hab danach nur noch darüber nachgedacht', 'Could not think about anything else'],
      ],
      none: STORYLESS,
    },
    {
      de: ['Wie spannend war es?'],
      en: ['How gripping was it?'],
      answers: [
        ['💤', 'Null', 'Zero'],
        ['😐', 'Kaum', 'Hardly'],
        ['🙂', 'Stellenweise', 'In places'],
        ['😬', 'Ziemlich', 'Quite'],
        ['😱', 'Kaum auszuhalten', 'Almost unbearable'],
      ],
      none: STORYLESS,
    },
    {
      de: ['Wie gut war die Geschichte erzählt?'],
      en: ['How well was the story told?'],
      answers: [
        ['🧩', 'Hat vorne und hinten nicht gepasst', 'Did not add up at all'],
        ['😬', 'Ziemlich holprig', 'Quite bumpy'],
        ['😐', 'Ging in Ordnung', 'It was all right'],
        ['👌', 'Richtig rund', 'Really well rounded'],
        ['🎼', 'Da saß einfach alles', 'Everything was in its place'],
      ],
      none: STORYLESS,
    },
    {
      de: ['Wie sehr hat dich die Geschichte mitgenommen?'],
      en: ['How much did the story carry you along?'],
      answers: [
        ['🧊', 'Gar nicht', 'Not at all'],
        ['😐', 'Kaum', 'Hardly'],
        ['🙂', 'Stellenweise', 'In places'],
        ['😮', 'Ziemlich', 'Quite a lot'],
        ['🌊', 'Von Anfang bis Ende', 'From start to finish'],
      ],
      none: STORYLESS,
    },
  ],
  characters: [
    {
      de: ['Wie haben dir die Figuren gefallen?'],
      en: ['How did you like the characters?'],
      answers: [
        ['😑', 'Wie hießen die nochmal?', 'What were their names again?'],
        ['😐', 'Haben ihren Job gemacht', 'They did their job'],
        ['🙂', 'Ein, zwei mochte ich echt', 'Really liked one or two'],
        ['😊', 'Mit denen hab ich mitgefiebert', 'I was rooting for them'],
        ['🫶', 'Die vermisse ich jetzt schon', 'I miss them already'],
      ],
      none: NOBODY,
    },
    {
      de: ['Stell dir vor, eine der Hauptfiguren stirbt. Was macht das mit dir?'],
      en: ['Imagine one of the main characters dies. What does that do to you?'],
      answers: [
        ['🍿', 'Ich esse weiter', 'I keep eating'],
        ['😶', 'Kurz mal hochgeguckt', 'Looked up for a second'],
        ['😟', 'Schon schade', 'A bit of a shame'],
        ['😢', 'Tut richtig weh', 'That really hurts'],
        ['😭', 'Brauche erst mal eine Pause', 'I need a break first'],
      ],
      none: NOBODY,
    },
    {
      de: ['Wie echt haben sich die Figuren angefühlt?'],
      en: ['How real did the characters feel?'],
      answers: [
        ['🪵', 'Aus Holz', 'Made of wood'],
        ['🧱', 'Wie aus dem Baukasten', 'Straight from the kit'],
        ['🙂', 'Meistens glaubhaft', 'Believable most of the time'],
        ['👀', 'Ich wusste, wie sie ticken', 'I knew how they tick'],
        ['🫀', 'Wie Leute, die ich kenne', 'Like people I know'],
      ],
      none: NOBODY,
    },
    {
      de: ['Wie sehr hängst du an den Figuren?'],
      en: ['How attached are you to the characters?'],
      answers: [
        ['👋', 'Gar nicht, tschüss', 'Not at all, bye'],
        ['😐', 'An einer vielleicht', 'To one, maybe'],
        ['🙂', 'An ein paar schon', 'To a few, yes'],
        ['🥹', 'Würde sofort mehr von ihnen nehmen', 'Would take more of them right away'],
        ['💛', 'Die vergesse ich nie', 'I will never forget them'],
      ],
      none: NOBODY,
    },
  ],
  world: [
    {
      de: ['Wie sehr hat dich die Welt der Geschichte fasziniert?'],
      en: ['How much did the world of the story fascinate you?'],
      answers: [
        ['😶', 'Hab sie kaum bemerkt', 'Hardly noticed it'],
        ['🧱', 'War halt Kulisse', 'It was just a backdrop'],
        ['🙂', 'Hatte was', 'It had something'],
        ['🔭', 'Wollte mehr davon sehen', 'Wanted to see more of it'],
        ['🗺️', 'Wollte alles über sie wissen', 'Wanted to know everything about it'],
      ],
      none: OUR_WORLD,
    },
    {
      de: ['Wie viel Atmosphäre hatte das Ganze?'],
      en: ['How much atmosphere did it have?'],
      answers: [
        ['🌫️', 'Gar keine', 'None at all'],
        ['🍃', 'Ein Hauch', 'A hint'],
        ['😐', 'Nur stellenweise', 'Only in places'],
        ['🙂', 'Schon ordentlich', 'A fair bit'],
        ['✨', 'Richtig viel', 'A whole lot'],
        ['🌌', 'Ich war einfach dort', 'I was simply there'],
      ],
    },
    {
      de: ['Wie gut passt in der Welt der Geschichte alles zusammen?'],
      en: ['How well does everything in the world of the story fit together?'],
      answers: [
        ['🕳️', 'Voller Löcher', 'Full of holes'],
        ['🤨', 'Nicht so genau hinschauen', 'Better not look too closely'],
        ['👌', 'Hat gepasst', 'It fit'],
        ['🧠', 'Da steckt richtig was drin', 'There is a lot behind it'],
        ['💎', 'Bis ins letzte Detail durchdacht', 'Thought through to the last detail'],
      ],
      none: OUR_WORLD,
    },
    {
      de: ['Wie schnell bist du in die Welt eingetaucht?'],
      en: ['How quickly did you get drawn into the world?'],
      answers: [
        ['🚪', 'Bis zum Schluss gar nicht', 'Not at all, to the very end'],
        ['🐌', 'Hat lange gedauert', 'Took a long time'],
        ['🙂', 'Nach und nach', 'Bit by bit'],
        ['🏃', 'Ziemlich schnell', 'Quite fast'],
        ['🌀', 'Ich war sofort drin', 'I was in at once'],
      ],
      none: OUR_WORLD,
    },
  ],
  gameplay: [
    {
      de: ['Wie hat es sich gespielt?'],
      en: ['How did it play?'],
      answers: [
        ['🧱', 'Zäh', 'Sluggish'],
        ['😬', 'Etwas hakelig', 'A bit clunky'],
        ['😐', 'Tut, was es soll', 'Does what it should'],
        ['🙂', 'Ging gut von der Hand', 'Went smoothly'],
        ['🎮', 'Hat richtig Laune gemacht', 'Was real fun'],
        ['🔥', 'Allein das Spielen war es wert', 'Worth it for the gameplay alone'],
      ],
    },
    {
      de: ['Wie viel Spaß hat das reine Spielen gemacht?'],
      en: ['How much fun was the playing itself?'],
      answers: [
        ['🗑️', 'Gar keinen', 'None'],
        ['😬', 'Wenig', 'Little'],
        ['😐', 'Ging so', 'So so'],
        ['🙂', 'Schon einigen', 'Quite some'],
        ['😄', 'Richtig viel', 'A whole lot'],
        ['♾️', 'Hätte ewig weiterspielen können', 'Could have played on forever'],
      ],
    },
    {
      de: ['Wie oft hat dich das Spiel beim Spielen genervt?'],
      en: ['How often did the game annoy you while playing?'],
      answers: [
        ['🤬', 'Ständig', 'All the time'],
        ['😤', 'Ziemlich oft', 'Quite often'],
        ['😕', 'Immer mal wieder', 'Now and again'],
        ['😅', 'Selten', 'Rarely'],
        ['😌', 'Fast nie', 'Almost never'],
        ['🧈', 'Lief wie Butter', 'Smooth as butter'],
      ],
    },
    {
      de: ['Wie war deine Laune meistens nach einer Stunde Spielen?'],
      en: ['How was your mood usually after an hour of playing?'],
      answers: [
        ['😡', 'Im Keller', 'Rock bottom'],
        ['🥱', 'Eher müde', 'Rather tired'],
        ['😐', 'Wie vorher', 'Same as before'],
        ['🙂', 'Ganz gut', 'Quite good'],
        ['😄', 'Richtig gut', 'Really good'],
        ['⚡', 'Bloß nicht aufhören', 'Don’t make me stop'],
      ],
    },
  ],
} satisfies Record<string, Source[]>;

// The rest of a round is drawn from these.
const POOL = {
  all: [
    {
      de: ['Wie oft warst du richtig vertieft?', 'Wie oft hat es dich richtig gefesselt?'],
      en: ['How often were you fully absorbed?', 'How often did it really captivate you?'],
      answers: [
        ['🚪', 'Gar nicht', 'Not at all'],
        ['😐', 'Kaum', 'Hardly'],
        ['🙂', 'Immer mal wieder', 'Now and again'],
        ['👍', 'Meistens', 'Most of the time'],
        ['🌀', 'Fast die ganze Zeit', 'Almost the whole time'],
        ['🕳️', 'Ich habe alles um mich herum vergessen', 'I forgot everything around me'],
      ],
    },
    {
      de: ['Wie viel ist dir davon im Kopf geblieben?', 'Wie viel davon wirkt bei dir noch nach?'],
      en: ['How much of it has stayed with you?', 'How much of it still lingers with you?'],
      answers: [
        ['💨', 'Fast nichts', 'Almost nothing'],
        ['😐', 'Nicht viel', 'Not much'],
        ['🙂', 'Ein paar Momente', 'A few moments'],
        ['💭', 'Einiges', 'Quite a bit'],
        ['🧠', 'Richtig viel', 'A whole lot'],
        ['🔁', 'Lässt mich nicht los', 'It won’t let me go'],
      ],
    },
    {
      de: ['Würdest du es gern vergessen, um es noch einmal neu zu erleben?', 'Würdest du es noch einmal zum ersten Mal erleben wollen?'],
      en: ['Would you like to forget it, just to experience it anew?', 'Would you want to experience it for the first time again?'],
      answers: [
        ['🙅', 'Einmal hat gereicht', 'Once was enough'],
        ['🤔', 'Eher nicht', 'Probably not'],
        ['🤷', 'Vielleicht', 'Maybe'],
        ['🙂', 'Irgendwann mal', 'Some day'],
        ['🙋', 'Klar', 'Sure'],
        ['🧠', 'Lösch mein Gedächtnis, jetzt', 'Wipe my memory, now'],
      ],
    },
    {
      de: ['Wie oft hattest du richtig Lust weiterzumachen?', 'Wie oft wolltest du unbedingt wissen, was als Nächstes kommt?'],
      en: ['How often did you really feel like going on?', 'How often did you badly want to know what comes next?'],
      answers: [
        ['⛓️', 'Nie, ich musste mich zwingen', 'Never, I had to force myself'],
        ['🥱', 'Selten', 'Rarely'],
        ['😐', 'Mal so, mal so', 'On and off'],
        ['🙂', 'Meistens', 'Most of the time'],
        ['🏃', 'Fast immer', 'Almost always'],
        ['🧲', 'Ich konnte nicht aufhören', 'I could not stop'],
      ],
    },
    {
      de: ['Wie viele eigene Ideen steckten drin?', 'Wie neu und eigen hat sich das Ganze angefühlt?'],
      en: ['How many ideas of its own did it have?', 'How fresh and original did it all feel?'],
      answers: [
        ['📋', 'Alles schon mal dagewesen', 'All been done before'],
        ['🥱', 'Wenig Neues', 'Little new'],
        ['😐', 'Ein paar gute Einfälle', 'A few good ideas'],
        ['🙂', 'Schon recht eigen', 'Quite its own thing'],
        ['💡', 'Voller eigener Ideen', 'Full of its own ideas'],
        ['🦄', 'Sowas gibt es kein zweites Mal', 'There is nothing else like it'],
      ],
    },
    {
      de: ['Wie gut war der Anfang?', 'Wie hat dir der Anfang gefallen?'],
      en: ['How good was the beginning?', 'How did you like the beginning?'],
      answers: [
        ['🛑', 'Hätte fast abgebrochen', 'Almost quit'],
        ['🐌', 'Sehr zäh', 'Very slow'],
        ['😐', 'Ging so', 'So so'],
        ['🙂', 'Guter Start', 'Good start'],
        ['🪝', 'Hatte mich sofort', 'Had me at once'],
        ['🚀', 'Besser kann man nicht anfangen', 'There is no better way to start'],
      ],
    },
    {
      de: ['Gab es einen Moment, der sich eingebrannt hat?', 'Gibt es eine Stelle, die du so schnell nicht vergisst?'],
      en: ['Was there a moment that burned itself in?', 'Is there a part you won’t forget any time soon?'],
      answers: [
        ['🫥', 'Nein', 'No'],
        ['🤔', 'Da muss ich lange überlegen', 'I’d have to think hard'],
        ['🤏', 'Ja, so halb', 'Sort of'],
        ['🙂', 'Auf jeden Fall', 'Definitely'],
        ['🔥', 'Gleich mehrere', 'Several'],
        ['🎞️', 'Läuft bei mir in Dauerschleife', 'It plays on repeat in my head'],
      ],
    },
    {
      de: ['Wie viel Liebe steckte drin?', 'Wie viel Mühe hat man dem Ganzen angemerkt?'],
      en: ['How much love went into it?', 'How much care could you tell went into it?'],
      answers: [
        ['🏭', 'Gar keine, lieblos runtergekurbelt', 'None, churned out'],
        ['😐', 'Nicht viel', 'Not much'],
        ['🙂', 'Stellenweise welche', 'Some, in places'],
        ['👍', 'Schon einiges', 'Quite a bit'],
        ['🛠️', 'Richtig viel', 'A whole lot'],
        ['💛', 'Steckt in jedem Detail', 'It’s in every detail'],
      ],
    },
    {
      de: ['Wie gut waren die Überraschungen und Wendungen?', 'Wie gut haben die Überraschungen funktioniert?'],
      en: ['How good were the surprises and twists?', 'How well did the surprises work?'],
      answers: [
        ['👎', 'Völlig daneben', 'Completely off'],
        ['😕', 'Eher schwach', 'Rather weak'],
        ['🙂', 'Ganz gut', 'Quite good'],
        ['😲', 'Richtig gut', 'Really good'],
        ['🤯', 'Haben mich umgehauen', 'They blew me away'],
      ],
      none: NO_SUCH,
    },
    {
      de: ['Wie sehr würdest du dich über eine Fortsetzung freuen?', 'Stell dir vor, es kommt eine Fortsetzung. Wie reagierst du?'],
      en: ['How happy would you be about a sequel?', 'Imagine a sequel is coming. How do you react?'],
      answers: [
        ['🙈', 'Bitte nicht', 'Please don’t'],
        ['😐', 'Aha', 'I see'],
        ['👀', 'Mal abwarten', 'Let’s wait and see'],
        ['🙂', 'Bin dabei', 'I’m in'],
        ['🎉', 'Kalender ist markiert', 'It’s in my calendar'],
        ['🏕️', 'Ich zelte davor', 'I’m camping outside'],
      ],
    },
    {
      de: ['Wie gut war das Ende?', 'Wie zufrieden warst du mit dem Ende?'],
      en: ['How good was the ending?', 'How satisfied were you with the ending?'],
      answers: [
        ['👎', 'Hat viel kaputt gemacht', 'Ruined a lot'],
        ['😕', 'Na ja', 'Well'],
        ['👌', 'Hat gepasst', 'It fit'],
        ['👏', 'Stark', 'Strong'],
        ['🎆', 'Besser geht es nicht', 'Could not be better'],
      ],
      none: ENDLESS,
    },
    {
      de: ['Wie gut blieb es von Anfang bis Ende?', 'Wie hat sich die Qualität über die Zeit entwickelt?'],
      en: ['How good did it stay from start to finish?', 'How did the quality develop over time?'],
      answers: [
        ['📉', 'Wurde immer schlechter', 'It kept getting worse'],
        ['🥀', 'Hat irgendwann nachgelassen', 'It let up at some point'],
        ['🎢', 'Ein ständiges Auf und Ab', 'Constant ups and downs'],
        ['🙂', 'Blieb meistens gut', 'Stayed good most of the time'],
        ['📈', 'Wurde immer besser', 'It kept getting better'],
        ['💎', 'Von vorne bis hinten stark', 'Strong from start to finish'],
      ],
    },
    {
      de: ['Wie oft wurde es langweilig?', 'Wie oft hat es sich gezogen?'],
      en: ['How often did it get boring?', 'How often did it drag?'],
      answers: [
        ['🥱', 'Eigentlich durchgehend', 'Pretty much throughout'],
        ['😮‍💨', 'Ziemlich oft', 'Quite often'],
        ['😐', 'In der Mitte mal', 'In the middle, a bit'],
        ['🙂', 'Ganz kurz', 'Very briefly'],
        ['👌', 'Kaum', 'Hardly'],
        ['⏱️', 'Keine Sekunde', 'Not for a second'],
      ],
    },
    {
      de: ['Wie viel Gefühl hat es in dir ausgelöst, egal ob Lachen, Weinen oder Zittern?', 'Wie sehr hat es dich emotional gepackt?'],
      en: ['How much did it make you feel, whether laughing, crying or shaking?', 'How much did it move you emotionally?'],
      answers: [
        ['🪨', 'Gar nichts', 'Nothing at all'],
        ['😐', 'Kaum was', 'Hardly anything'],
        ['🙂', 'Ein bisschen was', 'A little'],
        ['😮', 'Schon ordentlich', 'A fair bit'],
        ['🥹', 'Richtig viel', 'A whole lot'],
        ['🌊', 'Hat mich voll erwischt', 'It hit me hard'],
      ],
    },
    {
      de: ['Wie gut hat sich die Zeit dafür gelohnt?', 'Wie gut war deine Zeit damit angelegt?'],
      en: ['How well did it pay off to spend time on it?', 'How well spent was your time with it?'],
      answers: [
        ['🗑️', 'Reine Verschwendung', 'A pure waste'],
        ['😕', 'Eher schlecht', 'Rather badly'],
        ['😐', 'War okay', 'It was okay'],
        ['🙂', 'Gut', 'Well'],
        ['😃', 'Richtig gut', 'Really well'],
        ['💎', 'Keine Sekunde bereut', 'Don’t regret a second'],
      ],
    },
    {
      de: ['Wie viel würdest du daran ändern, wenn du könntest?', 'Wie viel hätte man besser machen können?'],
      en: ['How much would you change about it if you could?', 'How much could have been done better?'],
      answers: [
        ['🧨', 'Fast alles', 'Almost everything'],
        ['🛠️', 'Einiges', 'Quite a bit'],
        ['✂️', 'Ein paar Sachen', 'A few things'],
        ['🔧', 'Kleinigkeiten', 'Details'],
        ['🤏', 'Eine einzige Sache', 'One single thing'],
        ['🖐️', 'Gar nichts, genau so lassen', 'Nothing, leave it exactly like this'],
      ],
    },
    {
      de: ['Wie viele Stellen waren peinlich oder einfach dumm?', 'Wie viele Stellen fandest du richtig schlecht?'],
      en: ['How many parts were embarrassing or just dumb?', 'How many parts did you find really bad?'],
      answers: [
        ['🙄', 'Fast alle', 'Almost all'],
        ['😬', 'Ziemlich viele', 'Quite a lot'],
        ['😕', 'Einige', 'Several'],
        ['🙂', 'Eine Handvoll', 'A handful'],
        ['😌', 'Kaum welche', 'Hardly any'],
        ['💎', 'Keine einzige', 'Not a single one'],
      ],
    },
    {
      de: ['Wie viel daran war richtig gut?', 'Wie viel hat das Ganze richtig gut gemacht?'],
      en: ['How much of it was really good?', 'How much did it do really well?'],
      answers: [
        ['🙃', 'Nichts', 'Nothing'],
        ['🤏', 'Eine Sache, mit viel gutem Willen', 'One thing, if I’m being kind'],
        ['☝️', 'Eine Sache', 'One thing'],
        ['✌️', 'Zwei, drei Sachen', 'Two or three things'],
        ['👍', 'Das meiste', 'Most of it'],
        ['💎', 'Einfach alles', 'Simply everything'],
      ],
    },
  ],
  game: [
    {
      de: ['Wie gut sah das Spiel aus?', 'Wie hat dir der Grafikstil gefallen?'],
      en: ['How good did the game look?', 'How did you like the art style?'],
      answers: [
        ['📉', 'Hässlich', 'Ugly'],
        ['😐', 'Zweckmäßig', 'Functional'],
        ['🙂', 'Ganz gut', 'Quite good'],
        ['👀', 'Richtig gut', 'Really good'],
        ['😍', 'Wunderschön', 'Beautiful'],
        ['🖼️', 'Könnte an die Wand', 'Could go on the wall'],
      ],
    },
    {
      de: ['Wie abwechslungsreich war das Spiel?', 'Wie viel Neues kam im Lauf des Spiels dazu?'],
      en: ['How varied was the game?', 'How much new stuff came along during the game?'],
      answers: [
        ['🔁', 'Immer dasselbe', 'Always the same'],
        ['🥱', 'Schnell nichts Neues mehr', 'Soon nothing new'],
        ['😐', 'Ein bisschen Abwechslung', 'A bit of variety'],
        ['🙂', 'Genug Abwechslung', 'Enough variety'],
        ['🎨', 'Ständig etwas Neues', 'Something new all the time'],
        ['🎆', 'Bis zum Schluss neue Ideen', 'New ideas to the very end'],
      ],
    },
    {
      de: ['Wie gut waren die Nebenaufgaben und Extras?', 'Wie gut war alles, was man neben der Hauptsache machen konnte?'],
      en: ['How good were the side quests and extras?', 'How good was everything you could do besides the main part?'],
      answers: [
        ['🗑️', 'Zeitverschwendung', 'A waste of time'],
        ['😐', 'Füllmaterial', 'Filler'],
        ['🙂', 'Ganz nett', 'Quite nice'],
        ['👍', 'Richtig gut', 'Really good'],
        ['💎', 'Teilweise besser als die Hauptsache', 'Partly better than the main part'],
      ],
      none: NO_SUCH,
    },
    {
      de: ['Wie fair war das Spiel, wenn du verloren hast?', 'Wie fair fandest du das Spiel, wenn etwas schiefging?'],
      en: ['How fair was the game when you lost?', 'How fair did the game feel when something went wrong?'],
      answers: [
        ['🎲', 'Purer Zufall', 'Pure luck'],
        ['😤', 'Oft unfair', 'Often unfair'],
        ['😐', 'Mal so, mal so', 'It varied'],
        ['🙂', 'Meistens fair', 'Mostly fair'],
        ['🎯', 'Immer fair', 'Always fair'],
      ],
      none: NEVER_LOST,
    },
    {
      de: ['Wie oft hast du an das Spiel gedacht, wenn du nicht gespielt hast?', 'Wie oft hattest du zwischendurch Lust, weiterzuspielen?'],
      en: ['How often did you think about the game when you were not playing?', 'How often did you feel like playing on in between?'],
      answers: [
        ['🚫', 'Nie', 'Never'],
        ['😐', 'Selten', 'Rarely'],
        ['🙂', 'Manchmal', 'Sometimes'],
        ['💭', 'Jeden Tag mal', 'Once a day or so'],
        ['🧠', 'Oft, mit Plan für später', 'Often, with a plan for later'],
        ['🚿', 'Unter der Dusche, im Bus, überall', 'In the shower, on the bus, everywhere'],
      ],
    },
    {
      de: ['Wie gut waren Musik und Sound im Spiel?', 'Wie haben dir Musik und Geräusche im Spiel gefallen?'],
      en: ['How good were the music and sound in the game?', 'How did you like the music and sounds in the game?'],
      answers: [
        ['🙉', 'Hat genervt', 'Annoying'],
        ['😐', 'Ist mir nicht aufgefallen', 'Didn’t notice it'],
        ['🙂', 'Hat gepasst', 'It fit'],
        ['🎵', 'Richtig gut', 'Really good'],
        ['🎧', 'Höre ich auch so', 'I listen to it on its own'],
        ['🎻', 'Macht das Ganze erst groß', 'It makes the whole thing'],
      ],
    },
    {
      de: ['Wie lag dir die Steuerung in der Hand?', 'Wie gut hat sich die Steuerung angefühlt?'],
      en: ['How did the controls feel in your hands?', 'How good did the controls feel?'],
      answers: [
        ['🧱', 'Ein einziger Kampf', 'One big fight'],
        ['😬', 'Ziemlich hakelig', 'Quite clunky'],
        ['😐', 'Gewöhnungsbedürftig', 'Takes getting used to'],
        ['🙂', 'Ganz gut', 'Quite good'],
        ['👌', 'Sehr gut', 'Very good'],
        ['🧤', 'Wie angegossen', 'Like a glove'],
      ],
    },
    {
      de: ['Wie gut hat es sich angefühlt, im Spiel etwas zu schaffen?', 'Wie sehr hast du dich gefreut, wenn du im Spiel etwas geschafft hast?'],
      en: ['How good did it feel to achieve something in the game?', 'How happy were you when you achieved something in the game?'],
      answers: [
        ['🫥', 'Nichts gespürt', 'Felt nothing'],
        ['☑️', 'Nur abgehakt', 'Just ticked it off'],
        ['🙂', 'Ganz nett', 'Quite nice'],
        ['😊', 'Richtig schön', 'Really nice'],
        ['😎', 'War stolz wie sonst was', 'Was as proud as can be'],
        ['🕺', 'Bin durchs Zimmer gesprungen', 'I jumped around the room'],
      ],
    },
  ],
  screen: [
    {
      de: ['Wie gut war die Musik insgesamt?', 'Wie hat dir die Musik gefallen?'],
      en: ['How good was the music overall?', 'How did you like the music?'],
      answers: [
        ['🙉', 'Hat genervt', 'Annoying'],
        ['😐', 'Ist mir nicht aufgefallen', 'Didn’t notice it'],
        ['🙂', 'Hat gepasst', 'It fit'],
        ['🎵', 'Richtig gut', 'Really good'],
        ['🎧', 'Höre ich auch so', 'I listen to it on its own'],
        ['🎻', 'Macht das Ganze erst groß', 'It makes the whole thing'],
      ],
    },
    {
      de: ['Wie gut waren die Dialoge?', 'Wie gut waren die Gespräche geschrieben?'],
      en: ['How good was the dialogue?', 'How well were the conversations written?'],
      answers: [
        ['🙈', 'Zum Fremdschämen', 'Cringeworthy'],
        ['🪵', 'Ziemlich hölzern', 'Quite wooden'],
        ['😐', 'Erfüllen ihren Zweck', 'They do the job'],
        ['🙂', 'Meistens gut', 'Mostly good'],
        ['💬', 'Richtig stark', 'Really strong'],
        ['📌', 'Zum Mitschreiben', 'Worth writing down'],
      ],
    },
    {
      de: ['Wie gut waren die Schauspieler oder Sprecher?', 'Wie überzeugend waren die Schauspieler oder Sprecher?'],
      en: ['How good were the actors or voices?', 'How convincing were the actors or voices?'],
      answers: [
        ['🧊', 'Hölzern', 'Wooden'],
        ['😐', 'Ging so', 'So so'],
        ['🙂', 'Ganz gut', 'Quite good'],
        ['👍', 'Überzeugend', 'Convincing'],
        ['🎭', 'Richtig stark', 'Really strong'],
        ['🏆', 'Da will ich Preise sehen', 'I want to see awards'],
      ],
    },
    {
      de: ['Wie gut waren die wichtigsten Szenen umgesetzt?', 'Wie stark waren die großen Szenen?'],
      en: ['How well were the most important scenes done?', 'How strong were the big scenes?'],
      answers: [
        ['💨', 'Völlig verpufft', 'Fell completely flat'],
        ['😕', 'Eher schwach', 'Rather weak'],
        ['😐', 'Solide', 'Solid'],
        ['🙂', 'Gut', 'Good'],
        ['👏', 'Stark', 'Strong'],
        ['🤩', 'Überragend', 'Outstanding'],
      ],
    },
    {
      de: ['Wie gut sah das Ganze aus?', 'Wie haben dir die Bilder gefallen?'],
      en: ['How good did it all look?', 'How did you like the visuals?'],
      answers: [
        ['📉', 'Billig', 'Cheap'],
        ['😐', 'Reicht', 'Good enough'],
        ['🙂', 'Ganz gut', 'Quite good'],
        ['👀', 'Richtig gut', 'Really good'],
        ['😍', 'Wunderschön', 'Beautiful'],
        ['🖼️', 'Könnte an die Wand', 'Could go on the wall'],
      ],
    },
  ],
  serial: [
    {
      de: ['Wie sehr wolltest du nach einer Folge gleich die nächste sehen?', 'Wie gut haben die Folgen Lust auf die nächste gemacht?'],
      en: ['After an episode, how much did you want to see the next one?', 'How well did the episodes make you want the next one?'],
      answers: [
        ['🫥', 'Null', 'Zero'],
        ['😐', 'Kaum', 'Hardly'],
        ['🙂', 'Ein bisschen', 'A bit'],
        ['👍', 'Schon ziemlich', 'Quite a lot'],
        ['🔥', 'Richtig', 'Really'],
        ['🧲', 'So sehr, dass ich nicht aufhören konnte', 'So much that I could not stop'],
      ],
    },
    {
      de: ['Wie gut ist das Intro?', 'Wie gefällt dir das Intro mit Musik und Bildern?'],
      en: ['How good is the intro?', 'How do you like the intro with its music and pictures?'],
      answers: [
        ['🙉', 'Nervt', 'Annoying'],
        ['😐', 'Nichts Besonderes', 'Nothing special'],
        ['🙂', 'Ganz gut', 'Quite good'],
        ['🎶', 'Richtig gut', 'Really good'],
        ['🎤', 'Eins der besten überhaupt', 'One of the best ever'],
      ],
      none: NO_INTRO,
    },
    {
      de: ['Wie viele Folgen waren nur Füllmaterial?', 'Wie viele Folgen hätte man streichen können?'],
      en: ['How many episodes were just filler?', 'How many episodes could have been cut?'],
      answers: [
        ['🗑️', 'Die meisten', 'Most of them'],
        ['😮‍💨', 'Etwa die Hälfte', 'About half'],
        ['😐', 'Einige', 'Several'],
        ['🙂', 'Zwei, drei', 'Two or three'],
        ['🤏', 'Höchstens eine', 'One at most'],
        ['💎', 'Keine einzige', 'Not a single one'],
      ],
    },
    {
      de: ['Wie viele Folgen waren richtig gut?', 'Wie viele Folgen würdest du nochmal schauen?'],
      en: ['How many episodes were really good?', 'How many episodes would you watch again?'],
      answers: [
        ['👎', 'Keine', 'None'],
        ['🥀', 'Ein paar wenige', 'Very few'],
        ['😐', 'Etwa die Hälfte', 'About half'],
        ['🙂', 'Die meisten', 'Most of them'],
        ['👍', 'Fast alle', 'Almost all'],
        ['💎', 'Jede einzelne', 'Every single one'],
      ],
    },
  ],
  book: [
    {
      de: ['Wie gut war der Schreibstil?', 'Wie gut ist das Buch geschrieben?'],
      en: ['How good was the writing style?', 'How well is the book written?'],
      answers: [
        ['🧱', 'Kaum lesbar', 'Barely readable'],
        ['🥱', 'Ziemlich trocken', 'Quite dry'],
        ['😐', 'Unauffällig', 'Unremarkable'],
        ['🙂', 'Angenehm', 'Pleasant'],
        ['✍️', 'Richtig gut', 'Really good'],
        ['💎', 'Jeder Satz sitzt', 'Every sentence lands'],
      ],
    },
    {
      de: ['Wie gut ließ sich das Buch lesen?', 'Wie flüssig hat sich das Buch gelesen?'],
      en: ['How easy was the book to read?', 'How smoothly did the book read?'],
      answers: [
        ['🧱', 'Jede Seite ein Kampf', 'Every page a fight'],
        ['🐌', 'Stockend', 'Haltingly'],
        ['😐', 'Ging so', 'So so'],
        ['🙂', 'Flüssig', 'Smoothly'],
        ['💨', 'Richtig flüssig', 'Really smoothly'],
        ['🛝', 'Wie von allein', 'As if by itself'],
      ],
    },
    {
      de: ['Wie viele Stellen im Buch waren richtig stark?', 'Wie viele Stellen hättest du dir im Buch markieren können?'],
      en: ['How many passages in the book were really strong?', 'How many passages in the book could you have marked?'],
      answers: [
        ['🚫', 'Keine', 'None'],
        ['🤏', 'Kaum welche', 'Hardly any'],
        ['🙂', 'Ein paar', 'A few'],
        ['📝', 'Einige', 'Several'],
        ['🖍️', 'Viele', 'Many'],
        ['📌', 'Auf fast jeder Seite welche', 'Some on almost every page'],
      ],
    },
    {
      de: ['Wie klar konntest du dir beim Lesen alles vorstellen?', 'Wie gut war das Kopfkino beim Lesen?'],
      en: ['How clearly could you picture everything while reading?', 'How good was the film in your head while reading?'],
      answers: [
        ['🌫️', 'Nur Buchstaben', 'Just letters'],
        ['😐', 'Ein paar Umrisse', 'A few outlines'],
        ['🙂', 'Mal da, mal weg', 'On and off'],
        ['👀', 'Ziemlich klar', 'Quite clear'],
        ['🎨', 'In Farbe', 'In color'],
        ['🎬', 'Mit Ton und allem', 'With sound and everything'],
      ],
    },
    {
      de: ['Wie gut konntest du dich in die Figuren reinversetzen?', 'Wie gut hast du verstanden, was in den Figuren vorgeht?'],
      en: ['How well could you put yourself in the characters’ shoes?', 'How well did you understand what goes on inside the characters?'],
      answers: [
        ['🧱', 'Gar nicht', 'Not at all'],
        ['😐', 'Kaum', 'Hardly'],
        ['🙂', 'Ab und zu', 'Now and then'],
        ['👀', 'Ziemlich gut', 'Quite well'],
        ['🫀', 'Als wäre ich selbst drin', 'As if I were in there myself'],
      ],
      none: NOBODY,
    },
  ],
} satisfies Record<string, Source[]>;

// At ten questions, story, characters and world make up about 40 percent; every further question lowers their share.
const TOPIC_WEIGHT = 1.5;
const BEST = 4;

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

function toQuestion({ de, en, answers, none }: Source, weight = 1): Question {
  const wording = Math.floor(Math.random() * de.length);
  const toAnswer = ([icon, german, english]: AnswerText, value: number | null): Answer => ({
    icon,
    de: german,
    en: english,
    value,
  });
  const graded = answers.map((answer, index) => toAnswer(answer, (index * BEST) / (answers.length - 1)));
  return {
    de: de[wording],
    en: en[wording],
    weight,
    answers: none ? [...graded, toAnswer(none, null)] : graded,
  };
}

function shuffled<T>(list: readonly T[]): T[] {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function poolFor(mediaType: string): Source[] {
  if (isGameType(mediaType)) return [...POOL.all, ...POOL.game];
  if (mediaType === 'Book') return [...POOL.all, ...POOL.book];
  return [...POOL.all, ...POOL.screen, ...(mediaType === 'Movie' ? [] : POOL.serial)];
}

// So many questions for a title (all there are, if it asks for more), and the ones left over.
export function drawQuestions(mediaType: string, count: number): { round: Question[]; more: Question[] } {
  const topics: Source[][] = [TOPICS.story, TOPICS.characters, TOPICS.world];
  if (isGameType(mediaType)) topics.push(TOPICS.gameplay);
  const fixed = topics.map((questions) => toQuestion(pick(questions), TOPIC_WEIGHT));
  const pool = shuffled(poolFor(mediaType)).map((source) => toQuestion(source));
  const drawn = Math.max(0, count - fixed.length);
  return { round: shuffled([...fixed, ...pool.slice(0, drawn)]), more: pool.slice(drawn) };
}

// Lowest average for each rarity above "common".
const STEPS = [1.15, 2.05, 2.75, 3.4];

// Weighted average of all answers, so every further question can move the rarity up or down.
export function rarityFromAnswers(given: readonly { question: Question; answer: Answer }[]): Rarity {
  let sum = 0;
  let weights = 0;
  for (const { question, answer } of given) {
    if (answer.value === null) continue;
    sum += answer.value * question.weight;
    weights += question.weight;
  }
  const average = weights > 0 ? sum / weights : BEST / 2;
  return RARITIES[STEPS.filter((step) => average >= step).length];
}
