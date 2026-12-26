import { STICKER } from '../tuning';
import type { SimEvent, Stats } from './sim';

/**
 * The sticker album: the game's achievements. This file says which stickers there are and what
 * earns each one. It knows nothing of the screen; the game scene tells it what happened.
 */
export type StickerKind = 'journey' | 'skill' | 'collection' | 'secret';

/** Every sticker, in the order of the album's page. Names and words are in src/strings/. */
export const STICKERS = [
  { id: 'first', kind: 'journey' },
  { id: 'moon', kind: 'journey' },
  { id: 'day', kind: 'journey' },
  { id: 'two', kind: 'journey' },
  { id: 'figures', kind: 'skill' },
  { id: 'clean', kind: 'skill' },
  { id: 'seven', kind: 'skill' },
  { id: 'hit', kind: 'skill' },
  { id: 'juggler', kind: 'skill' },
  { id: 'dive', kind: 'skill' },
  { id: 'gold', kind: 'collection' },
  { id: 'ice', kind: 'collection' },
  { id: 'gull', kind: 'collection' },
  { id: 'crab', kind: 'collection' },
  { id: 'caramelo', kind: 'collection' },
  { id: 'hundred', kind: 'collection' },
  { id: 'bonk', kind: 'secret' },
  { id: 'sunk', kind: 'secret' },
  { id: 'boy', kind: 'secret' },
  { id: 'thread', kind: 'secret' },
] as const satisfies ReadonlyArray<{ id: string; kind: StickerKind }>;

export type StickerId = (typeof STICKERS)[number]['id'];

/** The side of one sticker on the sheet (tools/art/stickers.py), in game pixels, and how many stand in a row. */
export const STICKER_SIDE = 38;
export const STICKER_COLUMNS = 5;

/** Where a sticker is on the sheet, counted from 0. */
export function stickerIndex(id: StickerId): number {
  return STICKERS.findIndex((s) => s.id === id);
}

export function isSticker(id: string): id is StickerId {
  return STICKERS.some((s) => s.id === id);
}

/** A secret sticker shows as a question mark until it is earned. */
export function isSecret(id: StickerId): boolean {
  return STICKERS.find((s) => s.id === id)?.kind === 'secret';
}

/** The game as the album needs to see it when something happens. */
export interface Seen {
  score: number;
  lives: number;
  /** The hour of the level being played. */
  time: string;
  stats: Stats;
}

/** What one thing that happened in the game earns, if anything. */
export function forEvent(e: SimEvent, now: Seen): StickerId[] {
  const got: StickerId[] = [];
  switch (e.type) {
    case 'clear':
      got.push('first');
      if (now.time === 'night') got.push('moon');
      if (e.level >= STICKER.day) got.push('day');
      if (e.level >= STICKER.week) got.push('two');
      if (e.clean) got.push('clean');
      if (now.lives === 1) got.push('thread');
      break;
    case 'unload':
      if (e.armful >= 7) got.push('seven');
      if (e.kind === 'gold') got.push('gold');
      if (now.stats.delivered >= 100) got.push('hundred');
      break;
    case 'hit':
      if (e.thief === 'gull') got.push('gull');
      else if (e.thief === 'crab') got.push('crab');
      else {
        got.push('hit');
        if (e.combo >= STICKER.juggle) got.push('juggler');
      }
      break;
    case 'crabDrop':
      if (e.scared) got.push('crab');
      break;
    case 'catch':
      if (e.dive) got.push('dive');
      break;
    case 'ice':
      got.push('ice');
      break;
    case 'dogDeliver':
      got.push('caramelo');
      break;
    case 'bonk':
      got.push('bonk');
      break;
    case 'boyAway':
      if (e.got >= 3) got.push('boy');
      break;
    case 'over':
      if (now.stats.delivered === 0) got.push('sunk');
      break;
    default:
      break;
  }
  if (now.score >= STICKER.figures) got.push('figures');
  return got;
}

/** The stickers earned so far, each with the day it was earned (YYYY-MM-DD). */
export type Album = Readonly<Partial<Record<StickerId, string>>>;

/** Whatever came out of storage, as a clean album. */
export function cleanAlbum(raw: unknown): Album {
  const album: Partial<Record<StickerId, string>> = {};
  if (typeof raw !== 'object' || raw === null) return album;
  for (const [id, day] of Object.entries(raw as Record<string, unknown>)) {
    if (isSticker(id) && typeof day === 'string') album[id] = day;
  }
  return album;
}

/** Pastes stickers in. Returns the new album and the ones that were not there before, in the album's order. */
export function paste(album: Album, ids: readonly StickerId[], day: string): { album: Album; fresh: StickerId[] } {
  const fresh = STICKERS.map((s) => s.id).filter((id) => ids.includes(id) && album[id] === undefined);
  if (fresh.length === 0) return { album, fresh };
  const next: Partial<Record<StickerId, string>> = { ...album };
  for (const id of fresh) next[id] = day;
  return { album: next, fresh };
}

export function countStickers(album: Album): number {
  return STICKERS.filter((s) => album[s.id] !== undefined).length;
}
