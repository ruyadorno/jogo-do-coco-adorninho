import type { BotStyle } from './bot';
import type { CocoKind, SimStart } from './sim';

/**
 * The tips: how the game is played, a move to a page. Each page is a few seconds of the game
 * itself, with coconuts written down by hand (a `Script`) and a bot that plays them, so that
 * what a tip shows is what the rules do. No Phaser here.
 */
export interface Tip {
  id: 'catch' | 'crate' | 'armful' | 'throw' | 'dive' | 'special' | 'critters' | 'caramelo';
  /** How long one showing lasts, in seconds, before it begins again. */
  seconds: number;
  start: SimStart;
  bot: BotStyle;
}

const greens = (n: number): CocoKind[] => Array.from({ length: n }, () => 'green' as const);
/** Nothing of an hour's own in a tip, unless the tip is about it. */
const PLAIN = { time: 'midday', gold: 0, dry: 0, ice: false, doubles: 0, wind: 0, gull: 0, crab: 0, boy: 0, tide: false, fall: 2.6, crate: 21, challenges: [] } as const;

export const TIPS: readonly Tip[] = [
  {
    id: 'catch',
    seconds: 9,
    start: { heroX: 84, script: { plan: PLAIN, drops: [{ at: 0.2, palm: 'left', x: 52 }, { at: 1.6, palm: 'right', x: 120 }, { at: 3.0, palm: 'left', x: 78 }] } },
    bot: { rests: true, unloadAt: 9, throws: false, dives: false },
  },
  {
    id: 'crate',
    seconds: 9,
    start: { heroX: 96, stack: greens(5), crate: greens(6), script: { plan: PLAIN, drops: [{ at: 0.2, palm: 'right', x: 124 }, { at: 1.5, palm: 'left', x: 92 }] } },
    bot: { rests: true, unloadAt: 7, throws: false, dives: false },
  },
  {
    id: 'armful',
    seconds: 7,
    start: { heroX: 60, stack: greens(7), crate: greens(3), script: { plan: PLAIN, drops: [] } },
    bot: { unloadAt: 1, throws: false, dives: false },
  },
  {
    id: 'throw',
    seconds: 10,
    start: { heroX: 36, stack: greens(1), script: { plan: { ...PLAIN, fall: 2.0 }, drops: [{ at: 0.3, palm: 'right', x: 150 }] } },
    bot: { rests: true, eager: true, unloadAt: 9, dives: false },
  },
  {
    id: 'dive',
    seconds: 6,
    start: { heroX: 20, script: { plan: { ...PLAIN, fall: 1.15 }, drops: [{ at: 0.3, palm: 'right', x: 160 }] } },
    bot: { rests: true, unloadAt: 9, throws: false },
  },
  {
    id: 'special',
    seconds: 10,
    start: { heroX: 84, lives: 4, script: { plan: PLAIN, drops: [{ at: 0.2, palm: 'left', x: 60, kind: 'gold' }, { at: 2.0, palm: 'right', x: 104, kind: 'ice' }, { at: 3.8, palm: 'left', x: 76, kind: 'dry' }] } },
    bot: { rests: true, unloadAt: 9, throws: false, dives: false },
  },
  {
    id: 'critters',
    seconds: 14,
    start: { heroX: 84, stack: greens(2), crate: greens(8), script: { plan: { ...PLAIN, fall: 3.2, gull: 1.5, crab: 9, challenges: ['gull', 'crab'] }, drops: [{ at: 0.4, palm: 'right', x: 150 }] } },
    bot: { rests: true, unloadAt: 9, dives: false },
  },
  {
    id: 'caramelo',
    seconds: 10,
    start: { heroX: 50, dog: true, crate: greens(4), script: { plan: PLAIN, drops: [{ at: 1.4, palm: 'left', x: 36 }, { at: 1.5, palm: 'right', x: 156 }] } },
    bot: { unloadAt: 9, throws: false, dives: false },
  },
];
