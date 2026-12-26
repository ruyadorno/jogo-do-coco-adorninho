import { TUNING } from '../tuning';
import { type CocoKind, NO_STATS, type SimStart, type Stats } from './sim';

/**
 * A game that is not over yet, as the browser keeps it between visits (`storage.run`): the level
 * it is in, and what he had when that level began. The title offers to go on with it, so that a
 * page opened again, for whatever reason, loses a level at most.
 *
 * It is kept in the browser and never in the address: nobody is to start where they like by
 * typing one. What is kept is the start of the level, and a life lost since then is lost in what
 * is kept too, so opening the page again is never a better move than playing on.
 */
export interface SavedRun {
  /** The shape of this record. Another number is a record from another version, and is dropped. */
  v: 1;
  level: number;
  score: number;
  lives: number;
  /** What he had in his arms when the level began. */
  stack: CocoKind[];
  /** True when Caramelo came to this level. */
  dog: boolean;
  seed: number;
  stats: Stats;
}

const KINDS: readonly CocoKind[] = ['green', 'gold', 'dry', 'ice'];
/** More than a game can hold of each, so that a record written by hand cannot ask for the absurd. */
const MOST = { level: 999, score: 9_999_999, count: 99_999 };

/** The game as it stands at the start of a level. */
export function runAt(now: { level: number; score: number; lives: number; stack: readonly CocoKind[]; dog: boolean; stats: Stats }, seed: number): SavedRun {
  return { v: 1, level: now.level, score: Math.floor(now.score), lives: now.lives, stack: [...now.stack], dog: now.dog, seed, stats: { ...now.stats } };
}

/** What is kept, less a life: he lost one since the level began. */
export function runAfterLoss(run: SavedRun, lives: number): SavedRun {
  return { ...run, lives: Math.min(run.lives, Math.max(0, lives)) };
}

/** Where the game picks up from what was kept. */
export function startOf(run: SavedRun): SimStart {
  return { level: run.level, score: run.score, lives: run.lives, stack: run.stack, dog: run.dog, seed: run.seed, stats: run.stats };
}

const whole = (v: unknown, most: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= most ? Math.floor(v) : undefined);

function cleanStats(raw: unknown): Stats {
  const out: Stats = { ...NO_STATS };
  if (typeof raw !== 'object' || raw === null) return out;
  for (const key of Object.keys(out) as Array<keyof Stats>) out[key] = whole((raw as Record<string, unknown>)[key], MOST.count) ?? 0;
  return out;
}

/** Whatever came out of storage, as a game to go on with, or nothing when it is not one. */
export function cleanRun(raw: unknown): SavedRun | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const r = raw as Record<string, unknown>;
  if (r.v !== 1) return undefined;
  const level = whole(r.level, MOST.level);
  const score = whole(r.score, MOST.score);
  const lives = whole(r.lives, TUNING.maxLives);
  const seed = whole(r.seed, 0xffffffff);
  if (!level || score === undefined || !lives || seed === undefined || !Array.isArray(r.stack)) return undefined;
  const stack = r.stack.filter((k): k is CocoKind => KINDS.includes(k as CocoKind) && k !== 'ice').slice(0, TUNING.carry);
  return { v: 1, level, score, lives, stack, dog: r.dog === true, seed, stats: cleanStats(r.stats) };
}
