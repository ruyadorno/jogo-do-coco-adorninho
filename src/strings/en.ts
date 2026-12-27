/**
 * Every piece of interface text, in English. Each other language is a second copy of this object
 * with the same keys (src/strings/pt.ts, src/strings/fr.ts), and src/strings.ts picks the one the browser asks for.
 */
export const EN = {
  /** The game's name, the language as a page declares it, and how numbers and dates are written. */
  name: "Adorninho's Coconut Game 2",
  /** The language's own name for itself, which is how the menu lists it in every language. */
  language: 'ENGLISH',
  html: 'en',
  thousands: ',',
  months: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
  hud: { score: 'SCORE', lives: 'LIVES', level: 'LEVEL', carry: 'CARRY' },
  buttons: { left: 'Left', action: 'Action', right: 'Right', sound: 'Sound', pause: 'Pause', options: 'Options' },
  rotate: 'Turn your phone upright to play',
  title: { play: 'PLAY', /** With a game kept from before: go on with it, or begin another. */ resume: 'RESUME', newGame: 'NEW GAME', story: 'STORY', tips: 'TIPS', scores: 'BEST RUNS', album: 'ALBUM', share: 'SHARE', choose: 'CHOOSE', ok: 'OK' },
  /**
   * The title's TIPS: a thing to know to a page, with its name and a line or two on it, while
   * Adorninho does it under them (src/game/tips.ts). Three lines of 28 letters at most.
   */
  tips: {
    next: 'NEXT',
    prev: 'PREVIOUS',
    back: 'BACK',
    pages: {
      catch: { name: 'CATCH', how: 'WALK UNDER A COCONUT TO\nCATCH IT. ITS SHADOW SHOWS\nWHERE IT WILL LAND.' },
      crate: { name: 'THE CRATE', how: 'HE CARRIES 7 AT MOST.\nWALK INTO THE CRATE\nTO UNLOAD THEM.' },
      armful: { name: 'ARMFUL', how: 'THE MORE HE UNLOADS AT ONCE\nTHE MORE EACH ONE PAYS. BUT\nA TALL TOWER WALKS SLOWLY.' },
      throw: { name: 'THROW', how: 'TOO FAR TO REACH? ACTION\nTHROWS ONE AT IT. BOTH POP\nUP AND COME DOWN AGAIN.' },
      dive: { name: 'DIVE', how: 'WITH EMPTY HANDS, ACTION\nIS A DIVE ALONG THE SAND.' },
      special: { name: 'SPECIAL ONES', how: 'GOLD PAYS 5 TIMES. A COLD\nONE GIVES A LIFE BACK.\nA DRY ONE TAKES 2 PLACES.' },
      critters: { name: 'CRITTERS', how: 'A THROW MAKES THE GULL DROP\nWHAT IT TOOK. THE CRAB COSTS\nA LIFE: THROW OR DIVE AT IT.' },
      caramelo: { name: 'CARAMELO', how: 'LOSE NO LIFE IN A LEVEL\nAND CARAMELO COMES TO HELP\nIN THE NEXT ONE.' },
    },
  },
  story: {
    captions: [
      'Adorninho made it\nto the beach.',
      'But the beach\nis not free.',
      'Seu Zé, of the kiosk,\nhas a job for him.',
      'Catch every coconut\nbefore it hits the sand.',
      'Fill the crate.\nAnd mind your head!',
    ],
    next: 'NEXT',
    skip: 'SKIP',
  },
  game: {
    level: 'LEVEL {n}',
    /** The six hours of a day, as each level announces its own. */
    hours: { midday: 'MIDDAY', afternoon: 'AFTERNOON', sunset: 'SUNSET', night: 'FULL MOON', sunrise: 'SUNRISE', morning: 'MORNING' },
    gameOver: 'GAME OVER',
    extraLife: 'EXTRA LIFE!',
    clear: 'CRATE FULL!',
    bonus: 'BONUS {points}',
    clean: 'NOT ONE DROPPED: DOUBLE!',
    /** What Action does now, at the foot of the view. */
    action: { throw: 'THROW', dive: 'DIVE' },
    crate: '{n}/{of}',
    /** One line the first time a level brings something new. */
    hints: {
      full: 'ARMS FULL! TO THE CRATE',
      gold: 'GOLDEN ONES PAY 5 TIMES',
      wind: 'WIND! WATCH THE SHADOWS',
      gull: 'THROW AT THE GULL!',
      crab: 'CRAB! THROW OR DIVE AT IT',
      tide: 'THE TIDE: WADING IS SLOW',
      boy: 'HE WANTS THEM TOO!',
      dry: 'DRY ONES TAKE 2 PLACES',
      ice: 'A COLD ONE: A LIFE BACK',
      dog: 'CARAMELO CAME TO HELP!',
    },
  },
  over: {
    captions: ['"Not bad for a first day,"\nsaid Seu Zé.', 'Tomorrow the palms\nwill be full again.'],
    next: 'NEXT',
  },
  initials: { title: 'ENTER YOUR NAME', score: 'SCORE', letter: 'LETTER', ok: 'OK' },
  scores: { title: 'BEST RUNS', empty: 'NO RUNS YET', back: 'OK', share: 'SHARE' },
  /** A friend's score that came with a shared link. `{name}` and `{score}` are filled in. */
  dare: { open: '{name} MADE {score}. BEAT IT!', beaten: 'YOU BEAT {name}!' },
  share: {
    title: 'SHARE',
    send: 'SHARE',
    copy: 'COPY TEXT',
    copied: 'COPIED!',
    save: 'SAVE PICTURE',
    saved: 'SAVED!',
    close: 'CLOSE',
    sent: 'SHARED!',
    again: 'TAP SHARE ONCE MORE',
    /** The text that goes out with a picture. It has to make sense with no picture too. */
    game: 'Coconuts rain from the palm trees and Adorninho has to catch them all. Play free in your browser:',
    /** Above the rows of a shared run. */
    heading: "My Adorninho's Coconut Game 2 run:",
    run: 'Level {level}, {hour}: {score} points',
    hours: { midday: 'midday', afternoon: 'afternoon', sunset: 'sunset', night: 'full moon', sunrise: 'sunrise', morning: 'morning' },
    beat: 'Beat me:',
    beatYou: 'I beat {name}! Your turn:',
    sticker: 'I got the "{name}" sticker in Adorninho\'s Coconut Game 2 ({count} of {total}).',
    album: "My sticker album in Adorninho's Coconut Game 2: {count} of {total}.",
    play: 'Play free:',
    /** On the postcard, under the picture. How many coconuts is on its stamp. */
    card: 'LEVEL {level}',
  },
  /** Print on the postcards. A postcard is a thing of the game's world, so it stays in Portuguese. */
  postcard: { midday: 'Sol do meio-dia', afternoon: 'Brisa da tarde', sunset: 'Pôr do sol', night: 'Noite de lua cheia', sunrise: 'Nascer do sol', morning: 'Manhã na praia' },
  /** The page a sticker has on the site, which is what a shared link to it opens. `{name}` is the sticker's. */
  stickerPage: {
    title: "{name}: a sticker from Adorninho's Coconut Game 2",
    about: 'Coconuts rain from the palm trees and Adorninho has to catch them all. Every sticker in his album is something done on the beach.',
    dare: 'Can you get it too?',
    secret: 'A secret sticker. Can you find it?',
    free: 'Play free in your browser.',
    play: 'PLAY FREE',
  },
  album: { title: 'STICKER ALBUM', back: 'BACK', choose: 'CHOOSE', show: 'SHOW', ok: 'OK', secret: '???', secretHow: 'A SECRET STICKER', got: 'NEW STICKER!', cover: 'Álbum de figurinhas' },
  /** The stickers: a name, and how each is earned. A few names are Portuguese on purpose, as print from the game's world. */
  stickers: {
    first: { name: 'First crate', how: 'Fill the first crate' },
    moon: { name: 'Lua cheia', how: 'Fill the crate of the full moon' },
    day: { name: 'A whole day', how: 'Fill six crates in one game' },
    two: { name: 'See you tomorrow', how: 'Fill twelve crates in one game' },
    figures: { name: 'Six figures', how: 'Score 100,000 points in one game' },
    clean: { name: 'Not one on the sand', how: 'Fill a crate without losing a life' },
    seven: { name: 'Armful', how: 'Unload seven coconuts in one go' },
    hit: { name: 'Good arm', how: 'Hit a falling coconut with a throw' },
    juggler: { name: 'Embaixadinha', how: 'Five hits in the air before one lands' },
    dive: { name: 'Peixinho', how: 'Catch a coconut with a dive' },
    gold: { name: 'Coco de ouro', how: 'Put a golden coconut in the crate' },
    ice: { name: 'Coco gelado', how: 'Catch a cold coconut' },
    gull: { name: 'Hands off', how: 'Make the gull drop a coconut' },
    crab: { name: 'Back in your hole', how: 'Knock the crab on its back' },
    caramelo: { name: 'Caramelo', how: 'Let Caramelo save a coconut' },
    hundred: { name: 'Cem cocos', how: 'Put 100 coconuts in the crate in one game' },
    bonk: { name: 'One too many', how: 'Take an eighth coconut on the head' },
    sunk: { name: 'Butterfingers', how: 'Game over with no coconut in the crate' },
    boy: { name: 'Finders keepers', how: 'Let the boy go home with three' },
    thread: { name: 'Por um fio', how: 'Fill a crate with one life left' },
  },
  pause: { title: 'PAUSED', resume: 'RESUME', sound: 'SOUND', music: 'MUSIC', on: 'ON', off: 'OFF', /** A setting and what it is set to, on one button. */ setting: '{name}: {value}', restart: 'RESTART GAME', quit: 'QUIT TO TITLE', language: 'LANGUAGE', back: 'BACK', lose: 'YOUR SCORE OF {score} WILL BE LOST', keep: 'KEEP PLAYING' },
} as const;

/** The same shape with any words in it: what every other language has to fill in, key for key and line for line. */
type Loose<T> = T extends string ? string : { readonly [K in keyof T]: Loose<T[K]> };
export type Words = Loose<typeof EN>;
