import type { Song } from '../notes';
import { KIT, arrange } from './band';

/**
 * The music of the beach: a tune for each hour of the day, each with the rhythm of a part of
 * Brazil, and one more for the title. They are long on purpose, forty-eight bars each in three
 * parts, so that a level hears its tune come round once or twice and not ten times.
 *
 * Each is written as the band of `band.ts` reads it: the melody, a chord for every half bar,
 * and what the bass, the strummer and the drummers do with half a bar.
 */

const join = (...parts: string[]): string => parts.join('\n');
const charts = (...parts: string[]): string => parts.join(' | ');

/**
 * "Coco do Meio-Dia" is midday: a coco de roda in D, with the flat seventh the coco likes. The
 * tune calls and the band answers; the middle part patters like an embolada, and the third part
 * holds long notes over two chords. A ganzá that never stops, a bombo and hands clapping.
 */
const COCO_A = `
  F#5 - A5 -     D6 - - B5      - - A5 -       F#5 - - -      |
  A5 - - F#5     - - D5 -       F#5 - - -      . . . .        |
  E5 - G5 -      C6 - - A5      - - G5 -       E5 - - -       |
  G5 - - F#5     - - E5 -       D5 - - -       . . . .        |
  F#5 - A5 -     D6 - - B5      - - A5 -       F#5 - - -      |
  B5 - - G5      - - B5 -       D6 - - -       . . B5 D6      |
  E6 - - C#6     - - A5 -       G5 - - E5      - - C#5 -      |
  D5 - - -       - - - -        . . . .        . . . .        |
`;
const COCO_B = `
  B5 B5 B5 A5    B5 - D6 -      B5 B5 B5 A5    G5 - - -       |
  A5 A5 A5 G5    A5 - C6 -      A5 A5 A5 G5    F#5 - - -      |
  B5 B5 B5 A5    B5 - D6 -      E6 - D6 B5     - - G5 -       |
  A5 - - F#5     - - D5 -       F#5 - A5 -     . . . .        |
  G5 G5 G5 F#5   G5 - B5 -      G5 G5 G5 F#5   E5 - - -       |
  F#5 F#5 F#5 E5 F#5 - A5 -     F#5 F#5 F#5 E5 D5 - - -       |
  E5 - G5 -      B5 - - A5      - - G5 -       E5 - C#5 -     |
  D5 - - -       F#5 - A5 -     D6 - - -       . . . .        |
`;
const COCO_C = `
  A5 - - -       - - F#5 -      - - D5 -       F#5 - - -      |
  G5 - - -       - - E5 -       - - C5 -       E5 - - -       |
  A5 - - -       - - F#5 -      - - A5 -       D6 - - -       |
  C6 - - B5      - - G5 -       E5 - - -       . . . .        |
  A5 - - -       - - F#5 -      - - D5 -       F#5 - - -      |
  B5 - - -       - - G5 -       - - B5 -       D6 - - -       |
  C#6 - - A5     - - E5 -       G5 - - E5      - - C#5 -      |
  D5 - - -       - - - -        . . D5 F#5     A5 - D6 -      |
`;
const COCO_CHART_A = 'D D | D D | C C | D D | D D | G G | A7 A7 | D D';
const COCO_CHART_B = 'G G | D7 D7 | G G | D D | Em Em | Bm Bm | A7 A7 | D D';
const COCO_CHART_C = 'D D | C C | D D | C C | D D | G G | A7 A7 | D D';

export function buildCoco(): Song {
  return arrange({
    name: 'Coco do Meio-Dia',
    bpm: 128,
    lead: join(COCO_A, COCO_B, COCO_A, COCO_C, COCO_A, COCO_B),
    chart: charts(COCO_CHART_A, COCO_CHART_B, COCO_CHART_A, COCO_CHART_C, COCO_CHART_A, COCO_CHART_B),
    kit: KIT,
    answers: {
      1: '. . . .  . . . .  . . . .  A4 - D5 -',
      3: '. . . .  . . . .  . . . .  A4 - D5 -',
      17: '. . . .  . . . .  . . . .  A4 - D5 -',
      19: '. . . .  . . . .  . . . .  A4 - D5 -',
      33: '. . . .  . . . .  . . . .  A4 - D5 -',
      35: '. . . .  . . . .  . . . .  A4 - D5 -',
    },
    groove: (half, bar) => {
      const even = half % 2 === 0;
      const part = Math.floor(bar / 8);
      // The last half bar of each part is everybody together, and a run down the drums.
      if (half % 16 === 15) return { bass: 'S... ....', strum: 'X... ....', drums: ['B... 1123'] };
      // The ganzá and the bombo of the coco, and hands clapping off the beat.
      const drums = ['XxxX xxXx', 'K..K ..K.', even ? '..T. ..T.' : '..T. T.T.'];
      // The long notes of the third part have a triangle over them and no clapping.
      if (part === 3) return { bass: 'R... ..G.', strum: '..X. ..X.', drums: ['XxxX xxXx', 'K... ..K.', 'i.iI i.iI'] };
      if (part === 1 || part === 5) drums.push(even ? 'L.H. .L.H' : '.L.H L...');
      return { bass: 'R..S ..G.', strum: '..x. .x.x', drums };
    },
  });
}

/**
 * "Xote da Brisa" is the afternoon, when the wind gets up: a xote in A, unhurried, a tune an
 * accordion would play in thirds. The middle part goes up to D and the third down to F sharp
 * minor. A zabumba, a triangle and a guitar off the beat.
 */
const XOTE_A = `
  C#6 - - B5     A5 - - E5      - - A5 -       C#6 - - -      |
  E6 - - C#6     - - A5 -       C#6 - - -      . . . .        |
  B5 - - A5      G#5 - - E5     - - G#5 -      B5 - - -       |
  D6 - - B5      - - G#5 -      B5 - - -       . . . .        |
  D6 - - C#6     B5 - - G#5     - - E5 -       G#5 - B5 -     |
  D6 - - -       C#6 - B5 -     G#5 - - -      . . E5 G#5     |
  A5 - - C#6     - - E6 -       - - C#6 -      A5 - - -       |
  A5 - - -       - - - -        . . . .        . . . .        |
`;
const XOTE_B = `
  F#5 - A5 -     D6 - - -       C#6 - B5 -     A5 - - -       |
  F#5 - A5 -     D6 - - F#6     - - D6 -       A5 - - -       |
  E5 - A5 -      C#6 - - -      B5 - A5 -      E5 - - -       |
  E5 - A5 -      C#6 - - E6     - - C#6 -      A5 - - -       |
  D6 - - B5      - - G#5 -      E5 - - G#5     - - B5 -       |
  D6 - C#6 -     B5 - G#5 -     E5 - - -       . . . .        |
  C#6 - - A5     - - E5 -       A5 - - C#6     - - E6 -       |
  G6 - - -       E6 - C#6 -     A5 - - -       . . . .        |
`;
const XOTE_C = `
  C#6 - - -      - - A5 -       F#5 - - -      A5 - C#6 -     |
  B5 - - A5      - - F#5 -      - - - -        . . . .        |
  D6 - - -       - - B5 -       F#5 - - -      B5 - D6 -      |
  C#6 - - B5     - - F#5 -      - - - -        . . . .        |
  B5 - - G#5     - - E5 -       G#5 - - B5     - - D6 -       |
  E6 - - D6      - - B5 -       G#5 - - -      . . . .        |
  C#6 - - E6     - - C#6 -      A5 - - E5      - - A5 -       |
  B5 - - -       G#5 - E5 -     G#5 - B5 -     E6 - - -       |
`;
const XOTE_CHART_A = 'A A | A A | E7 E7 | E7 E7 | E7 E7 | E7 E7 | A A | A A';
const XOTE_CHART_B = 'D D | D D | A A | A A | E7 E7 | E7 E7 | A A | A7 A7';
const XOTE_CHART_C = 'F#m F#m | F#m F#m | Bm Bm | Bm Bm | E7 E7 | E7 E7 | A A | E7 E7';

export function buildXote(): Song {
  return arrange({
    name: 'Xote da Brisa',
    bpm: 108,
    lead: join(XOTE_A, XOTE_B, XOTE_A, XOTE_C, XOTE_A, XOTE_B),
    chart: charts(XOTE_CHART_A, XOTE_CHART_B, XOTE_CHART_A, XOTE_CHART_C, XOTE_CHART_A, XOTE_CHART_B),
    kit: KIT,
    // The second voice of the accordion, a third under the tune, when the first part comes back.
    seconds: { 16: 'A4 A4 | C#5 C#5 | G#4 G#4 | B4 B4 | B4 B4 | B4 G#4 | A4 C#5 | A4 A4' },
    walks: {
      15: 'A2 - - -  B2 - C#3 -',
      31: 'A2 - - -  G2 - - -',
      47: 'A2 - - -  B2 - C#3 -',
      63: 'E2 - - -  F#2 - G#2 -',
      79: 'A2 - - -  B2 - C#3 -',
    },
    groove: (_half, bar) => {
      const part = Math.floor(bar / 8);
      // The zabumba of the xote, low and then the stick, and the triangle that opens on three.
      const drums = ['K..k ..K.', '.... s...', 'i.iI i.iI'];
      if (part === 3) return { bass: 'R... ..G.', strum: '..X. ..X.', drums: ['K... ..k.', 'i.iI i.iI'] };
      if (part % 2 === 1) drums.push('x.xx x.xx');
      return { bass: 'R... .rG.', strum: '..x. ..x.', drums };
    },
  });
}

/**
 * "Bossa do Pôr do Sol" is sunset: a bossa nova in A minor that turns to A major in its third
 * part, as the last light does. Long notes that arrive early, a guitar, a shaker and a stick on
 * the rim.
 */
const BOSSA_A = `
  E5 - - -       - - A5 -       - - C6 -       B5 - - -       |
  A5 - - -       - - E5 -       - - - -        . . . .        |
  F5 - - -       - - A5 -       - - D6 -       C6 - - -       |
  B5 - - -       - - G5 -       - - - -        . . . .        |
  G5 - - -       - - C6 -       - - E6 -       D6 - - -       |
  C6 - - -       - - A5 -       - - F5 -       A5 - - -       |
  B5 - - A5      - - F5 -       D5 - - F5      - - A5 -       |
  G#5 - - -      E5 - - -       . . . .        . . . .        |
`;
/** The first part again as an answer to itself: it comes down where the first one climbs. */
const BOSSA_A2 = `
  C6 - - -       - - B5 -       - - A5 -       E5 - - -       |
  G5 - - -       - - A5 -       - - - -        . . . .        |
  D6 - - -       - - C6 -       - - A5 -       F5 - - -       |
  A5 - - -       - - B5 -       - - - -        . . . .        |
  E6 - - -       - - D6 -       - - B5 -       G5 - - -       |
  A5 - - -       - - C6 -       - - E6 -       C6 - - -       |
  D6 - - B5      - - A5 -       F5 - - A5      - - B5 -       |
  G#5 - - -      B5 - - -       E5 - - -       . . . .        |
`;
const BOSSA_B = `
  A5 - C6 -      E6 - - D6      - - C6 -       A5 - - -       |
  C6 - - -       - - A5 -       - - - -        . . . .        |
  G5 - B5 -      D6 - - C6      - - B5 -       G5 - - -       |
  C6 - - -       - - A5 -       - - E5 -       . . . .        |
  F5 - A5 -      C6 - - B5      - - A5 -       F5 - - -       |
  B5 - - -       - - G5 -       - - D5 -       G5 - - -       |
  E5 - G5 -      B5 - - C6      - - - -        . . . .        |
  B5 - - G#5     - - E5 -       D5 - - -       . . . .        |
`;
const BOSSA_C = `
  C#6 - - -      - - E6 -       - - C#6 -      A5 - - -       |
  G#5 - - -      - - A5 -       - - C#6 -      . . . .        |
  D6 - - -       - - F#6 -      - - D6 -       B5 - - -       |
  G#5 - - -      - - B5 -       - - D6 -       . . . .        |
  C#6 - - -      - - E6 -       - - G#6 -      E6 - - -       |
  C#6 - - -      - - A5 -       - - F#5 -      A5 - - -       |
  B5 - - D6      - - F#6 -      - - D6 -       B5 - - -       |
  G#5 - - -      E5 - - -       D5 - - -       . . . .        |
`;
const BOSSA_CHART_A = 'Am7 Am7 | Am7 Am7 | Dm7 Dm7 | G7 G7 | Cmaj7 Cmaj7 | Fmaj7 Fmaj7 | Bm7b5 Bm7b5 | E7 E7';
const BOSSA_CHART_B = 'Fmaj7 Fmaj7 | Fmaj7 Fmaj7 | Em7 Em7 | Am7 Am7 | Dm7 Dm7 | G7 G7 | Cmaj7 Cmaj7 | E7 E7';
const BOSSA_CHART_C = 'Amaj7 Amaj7 | Amaj7 Amaj7 | Bm7 Bm7 | E7 E7 | Amaj7 Amaj7 | F#m7 F#m7 | Bm7 Bm7 | E7 E7';

export function buildBossa(): Song {
  return arrange({
    name: 'Bossa do Pôr do Sol',
    bpm: 118,
    lead: join(BOSSA_A, BOSSA_A2, BOSSA_B, BOSSA_A, BOSSA_C, BOSSA_A2),
    chart: charts(BOSSA_CHART_A, BOSSA_CHART_A, BOSSA_CHART_B, BOSSA_CHART_A, BOSSA_CHART_C, BOSSA_CHART_A),
    kit: KIT,
    seconds: { 8: 'C5 C5 | C5 C5 | A4 A4 | B4 B4 | E5 E5 | E5 E5 | D5 D5 | D5 B4' },
    answers: {
      7: '. . . .  . . . .  E5 G#5 B5 E6  - - . .',
      31: '. . . .  . . . .  E5 G#5 B5 E6  - - . .',
      47: '. . . .  . . . .  E5 G#5 B5 E6  - - . .',
    },
    groove: (half, bar) => {
      const even = half % 2 === 0;
      const part = Math.floor(bar / 8);
      const guitar = even ? 'X..X ..X.' : '..X. .X..';
      const drums = ['yyYy yyYy', even ? 'u..u ..u.' : '..u. .u..'];
      // From the second time round there is a soft kick under it, and in the major part a bell.
      if (part >= 1) drums.push('k... ..k.');
      if (part === 4) drums.push(even ? 'g... ..g.' : '.... g...');
      return { bass: 'R... ..rG', strum: part === 4 ? [guitar, 'a.b. c.b.'] : guitar, drums };
    },
  });
}

/**
 * "Ciranda da Lua Cheia" is the night of the full moon: a ciranda in E minor, the round dance
 * of the beaches of Pernambuco, with the bombo on the first beat that everybody steps to. The
 * middle part is in G, in the open, and the third in A minor, low, before it climbs back.
 */
const CIRANDA_A = `
  E5 - - G5      - - B5 -       - - A5 -       G5 - - -       |
  B5 - - -       - - G5 -       E5 - - -       . . . .        |
  D5 - - F#5     - - A5 -       - - G5 -       F#5 - - -      |
  A5 - - -       - - F#5 -      D5 - - -       . . . .        |
  C5 - - E5      - - G5 -       - - F#5 -      E5 - - -       |
  G5 - - -       - - A5 -       B5 - - -       . . . .        |
  B5 - - A5      - - F#5 -      D#5 - - F#5    - - A5 -       |
  G5 - - -       E5 - - -       . . . .        . . . .        |
`;
const CIRANDA_B = `
  D6 - - B5      - - G5 -       B5 - - D6      - - - -        |
  E6 - - D6      - - B5 -       D6 - - -       . . . .        |
  D6 - - A5      - - F#5 -      A5 - - D6      - - - -        |
  C6 - - A5      - - F#5 -      A5 - - -       . . . .        |
  B5 - - G5      - - E5 -       G5 - - B5      - - - -        |
  A5 - - F#5     - - D#5 -      F#5 - - -      . . . .        |
  G5 - - A5      - - B5 -       C6 - - B5      - - A5 -       |
  G5 - - -       E5 - - -       . . . .        . . . .        |
`;
const CIRANDA_C = `
  A5 - - -       C6 - - -       E6 - - D6      - - C6 -       |
  B5 - - -       - - G5 -       E5 - - -       . . . .        |
  A5 - - -       C6 - - -       E6 - - F#6     - - E6 -       |
  D6 - - -       - - B5 -       G5 - - -       . . . .        |
  E6 - - C6      - - G5 -       C6 - - E6      - - - -        |
  D6 - - B5      - - G5 -       B5 - - D6      - - - -        |
  C6 - - A5      - - F#5 -      D#5 - - F#5    - - B5 -       |
  E5 - - -       - - - -        . . . .        . . . .        |
`;
const CIRANDA_CHART_A = 'Em Em | Em Em | D D | D D | C C | C C | B7 B7 | Em Em';
const CIRANDA_CHART_B = 'G G | G G | D D | D D | Em Em | B7 B7 | C B7 | Em Em';
const CIRANDA_CHART_C = 'Am Am | Em Em | Am Am | Em Em | C C | G G | F#m7b5 B7 | Em Em';

export function buildCiranda(): Song {
  return arrange({
    name: 'Ciranda da Lua Cheia',
    bpm: 104,
    lead: join(CIRANDA_A, CIRANDA_B, CIRANDA_A, CIRANDA_C, CIRANDA_A, CIRANDA_B),
    chart: charts(CIRANDA_CHART_A, CIRANDA_CHART_B, CIRANDA_CHART_A, CIRANDA_CHART_C, CIRANDA_CHART_A, CIRANDA_CHART_B),
    kit: KIT,
    seconds: { 16: 'B4 B4 | B4 B4 | A4 A4 | A4 A4 | G4 G4 | G4 G4 | F#4 F#4 | E4 E4' },
    answers: {
      7: '. . . .  . . . .  E5 G5 B5 E6  - - . .',
      15: '. . . .  . . . .  B4 E5 G5 B5  - - . .',
      23: '. . . .  . . . .  E5 G5 B5 E6  - - . .',
      39: '. . . .  . . . .  E5 G5 B5 E6  - - . .',
      47: '. . . .  . . . .  B4 E5 G5 B5  - - . .',
    },
    groove: (half, bar) => {
      const even = half % 2 === 0;
      const part = Math.floor(bar / 8);
      // The bombo on the first beat, the caixa rolling round it and the ganzá.
      const drums = [even ? 'O... ..k.' : 'o... ....', 's.ss S.ss', 'x.xx x.xx'];
      if (part === 3) return { bass: 'R... ..G.', strum: 'a.b. c.b.', drums: [even ? 'O... ....' : 'o... ....', 'y.yy y.yy'] };
      if (part % 2 === 1) drums.push(even ? 'g... g.g.' : '..g. g...');
      return { bass: 'R... .rG.', strum: '..x. x.x.', drums };
    },
  });
}

/**
 * "Baião do Amanhecer" is sunrise: a baião in G with the flat seventh of the sertão, a tune
 * that climbs the chord as the sun does. The middle part opens out in C, and the third is in
 * E minor. A zabumba, a triangle that never stops and a guitar.
 */
const BAIAO_A = `
  D5 - G5 -      B5 - - D6      - - B5 -       G5 - - -       |
  F5 - - G5      - - B5 -       D6 - - -       . . . .        |
  D5 - G5 -      B5 - - D6      - - F6 -       E6 - - -       |
  D6 - - B5      - - G5 -       F5 - G5 -      . . . .        |
  E5 - G5 -      Bb5 - - C6     - - Bb5 -      G5 - - -       |
  E5 - - G5      - - Bb5 -      C6 - - -       . . . .        |
  D6 - - B5      - - G5 -       F5 - - G5      - - B5 -       |
  G5 - - -       - - - -        . . . .        . . D5 G5      |
`;
const BAIAO_B = `
  E6 - - C6      - - G5 -       C6 - - E6      - - G6 -       |
  E6 - - -       C6 - - -       G5 - - -       . . . .        |
  D6 - - B5      - - G5 -       B5 - - D6      - - G6 -       |
  D6 - - -       B5 - - -       G5 - - -       . . . .        |
  C6 - - A5      - - F#5 -      A5 - - C6      - - D6 -       |
  C6 - - A5      - - F#5 -      D5 - - -       . . . .        |
  B5 - - D6      - - B5 -       G5 - - B5      - - G5 -       |
  G5 - - -       - - - -        . . . .        . . . .        |
`;
const BAIAO_C = `
  B5 - - -       - - G5 -       E5 - - -       G5 - B5 -      |
  A5 - - G5      - - E5 -       - - - -        . . . .        |
  C6 - - -       - - G5 -       E5 - - -       G5 - C6 -      |
  B5 - - A5      - - G5 -       - - - -        . . . .        |
  A5 - - C6      - - E6 -       - - C6 -       A5 - - -       |
  F#5 - - A5     - - C6 -       - - A5 -       D6 - - -       |
  B5 - - D6      - - G6 -       - - D6 -       B5 - - -       |
  G5 - - -       - - - -        . . D5 G5      B5 - D6 -      |
`;
const BAIAO_CHART_A = 'G7 G7 | G7 G7 | G7 G7 | G7 G7 | C7 C7 | C7 C7 | G7 G7 | G7 G7';
const BAIAO_CHART_B = 'C C | C C | G G | G G | D7 D7 | D7 D7 | G G | G G';
const BAIAO_CHART_C = 'Em Em | Em Em | C C | C C | Am Am | D7 D7 | G G | G G';

export function buildBaiao(): Song {
  return arrange({
    name: 'Baião do Amanhecer',
    bpm: 120,
    lead: join(BAIAO_A, BAIAO_B, BAIAO_A, BAIAO_C, BAIAO_A, BAIAO_B),
    chart: charts(BAIAO_CHART_A, BAIAO_CHART_B, BAIAO_CHART_A, BAIAO_CHART_C, BAIAO_CHART_A, BAIAO_CHART_B),
    kit: KIT,
    answers: {
      1: '. . . .  . . . .  . . . .  D5 F5 G5 -',
      5: '. . . .  . . . .  . . . .  G4 Bb4 C5 -',
      17: '. . . .  . . . .  . . . .  D5 F5 G5 -',
      21: '. . . .  . . . .  . . . .  G4 Bb4 C5 -',
      33: '. . . .  . . . .  . . . .  D5 F5 G5 -',
      37: '. . . .  . . . .  . . . .  G4 Bb4 C5 -',
    },
    groove: (half, bar) => {
      const part = Math.floor(bar / 8);
      if (half % 16 === 15) return { bass: 'S... ....', strum: 'X... ....', drums: ['K... 3322', 'iiIi iiIi'] };
      // The zabumba of the baião: low, low again just before the second beat, and the stick.
      const drums = ['K..K ..s.', 'iiIi iiIi'];
      if (part === 3) return { bass: 'R... .rG.', strum: 'a.b. c.b.', drums: ['K... ..s.', 'i.iI i.iI'] };
      if (part % 2 === 1) drums.push('x.xx x.xx');
      return { bass: 'R..S ..G.', strum: '..x. .x..', drums };
    },
  });
}

/**
 * "Frevo da Manhã" is the morning, the last hour of a day and the busiest: a frevo in F, fast,
 * with the runs a brass band would play and a snare that never lets up. The middle part goes to
 * B flat, and the third takes a breath in D minor.
 */
const FREVO_A = `
  C6 - A5 C6     F6 - - E6      - D6 C6 -      A5 - C6 -      |
  A5 - F5 A5     C6 - - -       . . C6 D6      C6 - A5 -      |
  Bb5 - G5 Bb5   E6 - - D6      - C6 Bb5 -     G5 - Bb5 -     |
  G5 - E5 G5     Bb5 - - -      . . Bb5 C6     Bb5 - G5 -     |
  E5 G5 Bb5 C6   D6 - - C6      - Bb5 G5 -     E5 - G5 -      |
  Bb5 - - G5     - - E5 -       G5 - Bb5 -     C6 - D6 E6     |
  F6 - - C6      - - A5 -       C6 - F6 -      A6 - - -       |
  F6 - - -       - - - -        . . . .        . . . .        |
`;
const FREVO_B = `
  D6 - Bb5 D6    F6 - - D6      - - Bb5 -      D6 - - -       |
  F6 - D6 Bb5    - - D6 -       F6 - - -       . . . .        |
  C6 - A5 C6     F6 - - C6      - - A5 -       C6 - - -       |
  F6 - C6 A5     - - C6 -       F6 - - -       . . . .        |
  B5 - G5 B5     D6 - - B5      - - G5 -       B5 - D6 -      |
  F6 - - D6      - - B5 -       G5 - - -       . . . .        |
  E6 - - C6      - - Bb5 -      G5 - Bb5 -     C6 - E6 -      |
  G6 - - E6      - - C6 -       Bb5 - - -      . . C6 C6      |
`;
const FREVO_C = `
  D6 - - A5      - - F5 -       A5 - - D6      - - - -        |
  E6 - - D6      - - A5 -       F5 - - -       . . . .        |
  D6 - - Bb5     - - G5 -       Bb5 - - D6     - - - -        |
  E6 - - D6      - - Bb5 -      G5 - - -       . . . .        |
  C6 - - Bb5     - - G5 -       E5 - - G5      - - Bb5 -      |
  D6 - - C6      - - Bb5 -      G5 - - -       . . . .        |
  A5 - C6 -      F6 - - E6      - - D6 -       C6 - A5 -      |
  G5 - - Bb5     - - C6 -       E6 - - -       . . C6 D6      |
`;
const FREVO_CHART_A = 'F F | F F | C7 C7 | C7 C7 | C7 C7 | C7 C7 | F F | F F';
const FREVO_CHART_B = 'Bb Bb | Bb Bb | F F | F F | G7 G7 | G7 G7 | C7 C7 | C7 C7';
const FREVO_CHART_C = 'Dm Dm | Dm Dm | Gm Gm | Gm Gm | C7 C7 | C7 C7 | F F | C7 C7';

export function buildFrevo(): Song {
  return arrange({
    name: 'Frevo da Manhã',
    bpm: 144,
    lead: join(FREVO_A, FREVO_B, FREVO_A, FREVO_C, FREVO_A, FREVO_B),
    chart: charts(FREVO_CHART_A, FREVO_CHART_B, FREVO_CHART_A, FREVO_CHART_C, FREVO_CHART_A, FREVO_CHART_B),
    kit: KIT,
    walks: {
      15: 'F2 - G2 -  A2 - Bb2 -',
      31: 'C3 - Bb2 -  A2 - G2 -',
      47: 'F2 - G2 -  A2 - C3 -',
      79: 'F2 - G2 -  A2 - Bb2 -',
    },
    groove: (half, bar) => {
      const even = half % 2 === 0;
      const part = Math.floor(bar / 8);
      if (half % 16 === 15 && part !== 3) return { bass: 'S.G. S...', strum: 'X... X...', drums: ['B... RRRR'] };
      // The march of the frevo: surdo and snare, and the brass stabbing off the beat.
      const drums = ['M... O...', 'S.sS s.Ss', 'XxXx XxXx'];
      if (bar % 8 === 0 && even) drums.push('C... ....');
      if (part === 3) return { bass: 'S... G...', strum: '..X. ..X.', drums: ['M... o...', 's.ss s.ss'] };
      return { bass: 'S.G. S.G.', strum: even ? '..x. .xx.' : '..x. ..x.', drums };
    },
  });
}

/**
 * "Jogo do Coco" is the tune of the game: the title, the story, the tips and the board. A samba
 * de roda in C, the kind that is sung in a ring with hands clapping. Thirty-two bars, A A B A.
 */
const RODA_A = `
  E5 - G5 -      C6 - - E6      - - C6 -       G5 - - -       |
  A5 - - G5      - - E5 -       G5 - - -       . . . .        |
  D5 - G5 -      B5 - - D6      - - B5 -       G5 - - -       |
  A5 - - G5      - - F5 -       D5 - - -       . . . .        |
  F5 - - A5      - - B5 -       D6 - - F6      - - D6 -       |
  B5 - - G5      - - F5 -       D5 - - -       . . G5 G5      |
  C6 - - E6      - - G6 -       - - E6 -       C6 - - -       |
  C6 - - -       - - - -        . . . .        . . . .        |
`;
const RODA_B = `
  A5 - C6 -      F6 - - E6      - - D6 -       C6 - - -       |
  A5 - C6 -      F6 - - A6      - - F6 -       C6 - - -       |
  G5 - C6 -      E6 - - D6      - - C6 -       G5 - - -       |
  E5 - G5 -      C6 - - -       . . . .        . . . .        |
  F#5 - A5 -     D6 - - C6      - - A5 -       F#5 - - -      |
  A5 - - C6      - - D6 -       F#6 - - -      . . . .        |
  G6 - - F6      - - D6 -       B5 - - G5      - - F5 -       |
  D5 - - -       G5 - B5 -      D6 - - -       . . G5 G5      |
`;
const RODA_CHART_A = 'C C | C C | G7 G7 | G7 G7 | G7 G7 | G7 G7 | C C | C C';
const RODA_CHART_B = 'F F | F F | C C | C C | D7 D7 | D7 D7 | G7 G7 | G7 G7';

export function buildRoda(): Song {
  return arrange({
    name: 'Jogo do Coco',
    bpm: 124,
    lead: join(RODA_A, RODA_A, RODA_B, RODA_A),
    chart: charts(RODA_CHART_A, RODA_CHART_A, RODA_CHART_B, RODA_CHART_A),
    kit: KIT,
    answers: {
      1: '. . . .  . . . .  . . . .  G4 - C5 -',
      3: '. . . .  . . . .  . . . .  G4 - B4 -',
      9: '. . . .  . . . .  . . . .  G4 - C5 -',
      11: '. . . .  . . . .  . . . .  G4 - B4 -',
      25: '. . . .  . . . .  . . . .  G4 - C5 -',
      27: '. . . .  . . . .  . . . .  G4 - B4 -',
    },
    groove: (half, bar) => {
      const even = half % 2 === 0;
      if (half === 63) return { bass: 'S... ....', strum: 'X... ....', drums: ['B... 1122'] };
      // The surdo, the tamborim's teleco-teco, the ganzá, and from the middle part the agogô.
      const drums = ['M... O...', even ? 'T.TT .T.T' : '.T.T T.T.', 'XxxX XxxX'];
      if (bar >= 16 && bar < 24) drums.push(even ? 'L.HH .L.H' : '.L.H H.L.');
      return { bass: 'S.rS ..G.', strum: even ? 'x.xx .x.x' : '.x.x x.x.', drums };
    },
  });
}
