import { BOY, CRAB, GULL, LEVELS, TUNING, WIND } from '../tuning';

/**
 * What each level is made of. A level is one crate, and each has its hour: six hours are a day,
 * and the day after has the same hours with less time to think and a second challenge in each.
 * No Phaser here.
 */
export const TIMES = ['midday', 'afternoon', 'sunset', 'night', 'sunrise', 'morning'] as const;
export type TimeOfDay = (typeof TIMES)[number];

/** What an hour brings with it. Each hour has one of its own, and from the second day one more. */
export type Challenge = 'gold' | 'wind' | 'gull' | 'crab' | 'tide' | 'boy' | 'doubles';

/** The hour's own challenge, and the one it borrows from the hour across the clock from the second day on. */
const OWN: Readonly<Record<TimeOfDay, Challenge>> = { midday: 'gold', afternoon: 'wind', sunset: 'gull', night: 'crab', sunrise: 'tide', morning: 'boy' };
const BORROWED: Readonly<Record<TimeOfDay, Challenge>> = { midday: 'crab', afternoon: 'tide', sunset: 'boy', night: 'doubles', sunrise: 'wind', morning: 'gull' };

export interface LevelPlan {
  level: number;
  time: TimeOfDay;
  /** How many times this hour has come before: 0 on the first day. */
  day: number;
  /** Coconuts that fill the crate. */
  crate: number;
  /** Seconds between two coconuts, and seconds one takes to fall. */
  interval: number;
  fall: number;
  /** The chance that a coconut is golden, or dry. */
  gold: number;
  dry: number;
  /** True when a cold coconut may come in this level, if a life is missing. */
  ice: boolean;
  /** The chance that both palms let go at once. */
  doubles: number;
  challenges: readonly Challenge[];
  /** Wind: how hard it pushes. Zero for none. */
  wind: number;
  /** Seconds between two visits of the gull, the crab and the boy. Zero for none. */
  gull: number;
  crab: number;
  boy: number;
  tide: boolean;
}

export function timeOf(level: number): TimeOfDay {
  return TIMES[(Math.max(1, level) - 1) % TIMES.length]!;
}

export function dayOf(level: number): number {
  return Math.floor((Math.max(1, level) - 1) / TIMES.length);
}

const every = (c: { every: number; least: number; less: number }, day: number): number => Math.max(c.least, c.every - c.less * day);

export function levelPlan(level: number): LevelPlan {
  const n = Math.max(1, Math.floor(level));
  const time = timeOf(n);
  const day = dayOf(n);
  const challenges: Challenge[] = [OWN[time]];
  if (day >= 1) challenges.push(BORROWED[time]);
  const has = (c: Challenge): boolean => challenges.includes(c);
  const gold = has('gold') ? LEVELS.goldMidday : n >= LEVELS.goldFrom ? LEVELS.gold : 0;
  return {
    level: n,
    time,
    day,
    crate: n === 1 ? TUNING.firstCrate : TUNING.crate,
    interval: Math.max(LEVELS.leastInterval, LEVELS.interval * LEVELS.shorter ** (n - 1)),
    fall: Math.max(LEVELS.leastFall, LEVELS.fall - LEVELS.faster * (n - 1)),
    gold,
    dry: time === 'morning' ? LEVELS.dry : day >= 2 ? LEVELS.dryLater : 0,
    ice: time === 'sunrise' || n % TIMES.length === 3,
    doubles: has('doubles') || (time === 'midday' && day >= 1) ? LEVELS.doubles : 0,
    challenges,
    wind: has('wind') ? WIND.push + WIND.more * day : 0,
    gull: has('gull') ? every(GULL, day) : 0,
    crab: has('crab') ? every(CRAB, day) : 0,
    boy: has('boy') ? every(BOY, day) : 0,
    tide: has('tide'),
  };
}
