/**
 * Every speed, height, chance and timing window of the game. The rules in src/game/ read them
 * from here and write none of their own. Lengths are game pixels (the view is 240 by 240),
 * times are seconds.
 */

export const TUNING = {
  /** The rules run in fixed steps, so the game plays the same on every machine. */
  step: 1 / 60,
  startLives: 5,
  /** A cold coconut gives a life back, up to this many. */
  maxLives: 5,
  /** The most coconuts his arms hold. A dry one takes two places. */
  carry: 7,
  /** How many coconuts fill the crate: fewer in the very first level. */
  crate: 21,
  firstCrate: 14,
} as const;

/** The beach, as the rules see it: a line of sand between two palms, and the crate on the right. */
export const FIELD = {
  /** Where feet touch the sand. */
  ground: 204,
  /** How far left and right he walks. At `right` he is at the crate. */
  left: 20,
  right: 166,
  /** Where coconuts come down: between the palms, short of the crate. */
  landLeft: 26,
  landRight: 160,
  /** Where a coconut hangs before it falls, for each palm: the middle of the bunch, and how far apart they hang. */
  palms: { left: { x: 41, y: 56 }, right: { x: 198, y: 56 } },
  bunch: 9,
  /** The crate's left edge and its top, as it is drawn: it stands three pixels into the sand. */
  crateX: 180,
  crateY: 186,
  /** A coconut touches the sand when its middle is this far above it. */
  radius: 5,
} as const;

export const HERO = {
  /** Walking: the top speed with empty arms, and how fast he gets there and stops. */
  speed: 104,
  accel: 760,
  brake: 900,
  /** Every coconut past this many slows him by `weight` of his speed. */
  lightLoad: 3,
  weight: 0.055,
  /** He catches what comes down within this far of his middle, from this far above the top of what he carries down to the sand. */
  reach: 14,
  catchAbove: 7,
  /** His arms, above the sand, and how much each coconut adds to the tower. */
  arms: 25,
  stackStep: 6.3,
  /** A coconut that bounced off a full tower cannot be caught again for this long. */
  bonkRest: 0.35,
  /** The dive: its speed at the start, how long he slides and how long he takes to get up. */
  diveSpeed: 230,
  dive: 0.36,
  rise: 0.3,
  /** What a dive catches: this far ahead and behind his middle, and this low. */
  diveReach: 17,
  diveHeight: 26,
  /** Seconds a throw shows in his arms. */
  throwTime: 0.24,
  /** At the crate one coconut goes in every this many seconds. */
  unload: 0.12,
  /** With this many or more, turning round at speed shakes the top one loose. No more often than `wobbleRest`. */
  wobbleFrom: 6,
  wobbleSpeed: 0.8,
  wobbleRest: 1.2,
  /** Pinched: he is thrown back at this speed, and nothing pinches him again for this long. */
  knock: 200,
  hurt: 1.5,
} as const;

export const COCO = {
  /** How long one swings in the bunch before it lets go. */
  hang: 0.6,
  /** A thrown coconut's speed. */
  throwSpeed: 330,
  /** A throw hits what it comes this close to. */
  hit: 9,
  /** Two coconuts that met in the air go up by this much before they come down again, at least this far apart. */
  pop: 30,
  /** The one that was thrown goes higher than the one it hit, so that they come down one after the other. */
  popHigh: 66,
  popApart: 34,
  /** The one that bounced off a full tower: how high it hops and how far aside. */
  bonkPop: 20,
  bonkAside: 26,
  /** No more than this many in the air: the palms wait. */
  most: 6,
  /** Below this height over the sand there is no time left to hit one. */
  tooLow: 14,
} as const;

export const SCORE = {
  catch: 5,
  /** The k-th coconut of one visit to the crate pays `deliver + armful * (k - 1)`. */
  deliver: 100,
  armful: 50,
  gold: 5,
  dry: 2,
  /** A hit in the air, doubling with each one before anything touches the sand. */
  hit: 25,
  hitMost: 400,
  thief: 100,
  crab: 100,
  /** A level cleared pays this times the level, twice over when no life was lost in it. */
  clear: 1000,
  clean: 2,
  dog: 100,
  /** One still in the air when the crate fills pays this share of what the crate pays for it. */
  aloft: 0.5,
} as const;

/** How the levels get harder. A level is one crate, and six of them are a day. */
export const LEVELS = {
  /** Seconds between two coconuts in level 1, how much shorter each level, and the least. */
  interval: 2.0,
  shorter: 0.9,
  leastInterval: 0.62,
  /** Seconds a coconut takes to fall in level 1, how much less each level, and the least. */
  fall: 3.0,
  faster: 0.11,
  leastFall: 1.65,
  /** How far the next one may land from the last, for each second between them, and whatever the time. */
  spread: 88,
  spreadAlways: 26,
  /** A breath at the start of a level, and how long the crate swap takes at its end. */
  intro: 1.6,
  clear: 5.4,
  /** What a full crate leaves in the air goes off in sparkles: the wait before the first, the time from one to the next, and how fast they drift up meanwhile. */
  aloftWait: 0.4,
  aloftEach: 0.14,
  aloftRise: 9,
  /** Where he stands while the crate is swapped: aside, out of the way. */
  aside: 108,
  /** A chance of a golden coconut from this level on, and at midday, when they are the hour's own. */
  goldFrom: 2,
  gold: 0.06,
  goldMidday: 0.16,
  /** Dry coconuts: in the morning, and everywhere from the third day. They fall this much faster. */
  dry: 0.14,
  dryLater: 0.07,
  dryFall: 0.74,
  /** A cold coconut comes once a level at sunrise, and once a day anywhere else, only when a life is missing. */
  iceAfter: 6,
  /** Two at once, one from each palm: at midday from the second day. */
  doubles: 0.22,
} as const;

/** The afternoon's sea breeze. */
export const WIND = {
  /** Seconds of calm between gusts, most and least, and how much less each day. */
  calm: [5.5, 8.5],
  /** The fronds bend this long before it blows, and it blows this long. */
  warn: 0.9,
  blow: 2.4,
  /** What it does to everything in the air, in pixels a second squared, and how much more each day. */
  push: 46,
  more: 10,
} as const;

/** The gull of the sunset. */
export const GULL = {
  /** Seconds between two visits, at first and at least, and how much less each day. */
  every: 11,
  least: 6,
  less: 1.5,
  speed: 92,
  climb: 64,
  /** It takes a coconut it comes this close to, and only one still this high over the sand. */
  grab: 9,
  above: 44,
  /** Flying off with one. */
  away: 62,
  rise: 16,
  /** Where it comes in. */
  height: 92,
} as const;

/** The crab of the full moon: it takes nothing from the crate, it pinches. */
export const CRAB = {
  /** Seconds between two visits, at first and at least, and how much less each day. */
  every: 10,
  least: 5.5,
  less: 1.2,
  /** A heap of sand shows where it comes up, this long, and never this near to him. */
  mound: 1.1,
  clear: 46,
  /** The two ends of its walk: short of the crate, where he is safe from it. */
  from: 30,
  to: 146,
  /** How fast it walks, how much faster each day, and how long before it digs itself in again. */
  walk: 30,
  faster: 4,
  out: 6,
  /** It pinches what comes this close: a life, and the top coconut of his tower. */
  near: 11,
  /** Where a throw hits it, above the sand. */
  height: 7,
  /** It holds up what it took this long before it digs in, and lies on its back this long when it is hit. */
  pinch: 0.55,
  flip: 0.9,
  /** What was thrown at it comes down again this far from it at most, on his side. */
  back: [12, 40],
} as const;

/** The sunrise tide. */
export const TIDE = {
  every: [6, 9],
  warn: 1.0,
  /** How long it takes to come in, stays and goes out. */
  rise: 1.1,
  stay: 2.6,
  fall: 1.5,
  /** How far up the sand it comes, least and most, and how slow wading is. */
  reach: [70, 104],
  wade: 0.52,
} as const;

/** The boy with the basket, in the morning. */
export const BOY = {
  every: 12,
  least: 7,
  less: 1.5,
  /** How long he stays, and how many he goes home with at most. */
  stay: 9,
  most: 3,
  speed: 84,
  reach: 10,
  /** His basket, above the sand. */
  height: 30,
} as const;

/** Caramelo, who comes after a level with no life lost. */
export const DOG = {
  /** Where he sits, and how many coconuts he saves in a level. */
  home: 118,
  saves: 2,
  speed: 250,
  trot: 70,
  /** He goes only for one that Adorninho cannot get to, with this much time to spare. */
  spare: 0.06,
  /** And only once it is this close to the sand, in seconds. */
  within: 1.1,
  /** Where the coconut he carries is: this far ahead of him and this high off the sand, which is his mouth. */
  jaws: { x: 16, y: 11 },
} as const;

/** How far past its edge a button still hears a finger, in design pixels of the frame (src/input/reach.ts). */
export const TOUCH = { reach: { up: 20, side: 60, down: 60 } } as const;

/**
 * The sound of the first press waits this long for the browser to let sound start, in
 * milliseconds, and a sound that will not start is given up for stuck after `patience`.
 */
export const SOUND = { keep: 500, patience: 1500 } as const;

export const STICKER = {
  /** Seconds a new sticker stays in the corner of the view. */
  toast: 2.6,
  /** The score of the "figures" sticker. */
  figures: 100_000,
  /** Hits in a row for the juggler. */
  juggle: 5,
  /** Levels for the three stickers of the journey. */
  day: 6,
  week: 12,
} as const;

/** The music: each time a time of day comes round again its song is this much faster, up to `most`. */
export const MUSIC = { faster: 0.07, most: 1.42 } as const;
