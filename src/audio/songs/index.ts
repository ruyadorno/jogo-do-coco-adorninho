import type { TimeOfDay } from '../../game/levels';
import { MUSIC } from '../../tuning';
import type { Song } from '../notes';
import { buildBaiao, buildBossa, buildCiranda, buildCoco, buildFrevo, buildRoda, buildXote } from './day';

/**
 * The songs of the game, each built once. The title has one, and each hour of the day has its
 * own, with the rhythm of a part of Brazil.
 */

/** The tune of the game: the title, the story, the tips and the board. A samba de roda. */
export const THEME = buildRoda();

/** Midday: a coco. */
export const COCO = buildCoco();
/** The afternoon: a xote. */
export const XOTE = buildXote();
/** Sunset: a bossa nova. */
export const BOSSA = buildBossa();
/** The night of the full moon: a ciranda. */
export const CIRANDA = buildCiranda();
/** Sunrise: a baião. */
export const BAIAO = buildBaiao();
/** The morning: a frevo. */
export const FREVO = buildFrevo();

export const BY_HOUR: Readonly<Record<TimeOfDay, Song>> = { midday: COCO, afternoon: XOTE, sunset: BOSSA, night: CIRANDA, sunrise: BAIAO, morning: FREVO };

/** How much faster an hour's tune is played the `day`-th time that hour comes round: not at all the first time. */
export function quickening(day: number): number {
  return Math.min(MUSIC.most, 1 + MUSIC.faster * Math.max(0, Math.floor(day)));
}

const played = new Map<string, Song>();

/**
 * The song of a level: its hour's tune, a little faster each day the hour comes back. It is the
 * same notes at another speed, under a name of its own so that the player starts it afresh.
 */
export function songOf(time: TimeOfDay, day: number): Song {
  const base = BY_HOUR[time];
  const by = quickening(day);
  if (by === 1) return base;
  const name = `${base.name} x${by.toFixed(2)}`;
  let song = played.get(name);
  if (!song) {
    song = { ...base, name, bpm: Math.round(base.bpm * by) };
    played.set(name, song);
  }
  return song;
}
