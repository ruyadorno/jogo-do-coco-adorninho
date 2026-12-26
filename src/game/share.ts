import { STR } from '../strings';
import { type TimeOfDay, timeOf } from './levels';

/**
 * What a run turns into when it is shared: a heading, a row of coconuts for the crates filled, a
 * sentence, and a link that dares whoever opens it. Pure text in, pure text out; the picture is
 * painted elsewhere.
 */

/** The end of a run: who, how many points, and how far. */
export interface RunEnd {
  name: string;
  score: number;
  /** The level the run ended in. */
  level: number;
  /** Coconuts put in the crate in the whole run. */
  coconuts: number;
}

/** A friend's score, carried by the link they shared. */
export interface Dare {
  name: string;
  score: number;
}

/** A link is typed by hand sooner or later, so a score in one is kept within what the board can show. */
const MOST = 9999999;
/** The mark of each hour, for the row of crates filled. */
const MARKS: Readonly<Record<TimeOfDay, string>> = { midday: '☀️', afternoon: '🌤️', sunset: '🌇', night: '🌕', sunrise: '🌅', morning: '🌴' };
const CRATE = '🥥';
/** No more marks than this in a row: a long run says the rest in numbers. */
const MOST_MARKS = 12;

/** How many crates the run filled: every level before the one it ended in. */
export function cratesFilled(run: Pick<RunEnd, 'level'>): number {
  return Math.max(0, Math.floor(run.level) - 1);
}

/** The hour of the level a run ended in, which is the picture on its postcard. */
export function placeOf(run: Pick<RunEnd, 'level'>): TimeOfDay {
  return timeOf(run.level);
}

/**
 * The crates filled: a coconut for each, and the mark of the hour the run ended in. How far the
 * run went, and nothing else about it.
 */
export function progressRow(run: Pick<RunEnd, 'level'>): string {
  const filled = cratesFilled(run);
  const shown = Math.min(filled, MOST_MARKS);
  return CRATE.repeat(shown) + (filled > shown ? `+${filled - shown}` : '') + MARKS[placeOf(run)];
}

/** 48200 as "48,200", or "48.200" where the language writes it so: the same on every device. */
export function points(score: number, thousands: string = STR.thousands): string {
  return String(Math.max(0, Math.floor(score))).replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
}

/** The game's address with a dare in it. */
export function dareUrl(base: string, dare: Dare): string {
  return `${base}?beat=${Math.max(0, Math.floor(dare.score))}&by=${dare.name}`;
}

/** The dare in an address, if it has a good one: `?beat=48200&by=RUY`. */
export function parseDare(search: string): Dare | undefined {
  const params = new URLSearchParams(search);
  const name = params.get('by') ?? '';
  const raw = params.get('beat') ?? '';
  if (!/^[A-Z]{3}$/.test(name) || !/^\d{1,7}$/.test(raw)) return undefined;
  const score = Number(raw);
  return score > 0 && score <= MOST ? { name, score } : undefined;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/**
 * The text that goes out with a run's postcard. `beaten` is the friend whose dare this run
 * answered, when it did.
 */
export function runText(run: RunEnd, base: string, beaten?: Dare): string {
  // The coconuts are said with their picture, which is the same word in every language and for one as for many.
  const line = `${fill(STR.share.run, { level: run.level, hour: STR.share.hours[placeOf(run)], score: points(run.score) })}, ${run.coconuts} 🥥`;
  const call = beaten ? fill(STR.share.beatYou, { name: beaten.name }) : STR.share.beat;
  return [STR.share.heading, progressRow(run), '', line, `${call} ${dareUrl(base, run)}`].join('\n');
}

/** The text that shares the game itself, with no run. */
export function gameText(base: string): string {
  return `${STR.share.game} ${base}`;
}

/** The text that goes out with one sticker. Its own page shows its picture in the chat. */
export function stickerText(name: string, count: number, total: number, pageUrl: string): string {
  return `${fill(STR.share.sticker, { name, count, total })} ${STR.share.play} ${pageUrl}`;
}

export { fill };
