import { BOY, COCO, CRAB, DOG, FIELD, GULL, HERO, LEVELS, SCORE, TIDE, TUNING, WIND } from '../tuning';
import { type LevelPlan, type TimeOfDay, levelPlan } from './levels';

/**
 * The rules of the game, and nothing else: coconuts fall from two palms, Adorninho walks under
 * them, carries what he catches and unloads at the crate. No Phaser and no clock of its own:
 * `step` is given what the player holds and how much time went by, and says what happened.
 *
 * Lengths are game pixels and times are seconds. Everything it needs to know is in src/tuning.ts.
 */

export type CocoKind = 'green' | 'gold' | 'dry' | 'ice';

/**
 * Where a coconut is: hanging in a palm about to let go, falling, thrown, in a gull's feet or in
 * Caramelo's mouth. One that was still up when the crate filled is `aloft`, until it goes off in sparkles.
 */
export type CocoState = 'hang' | 'fall' | 'thrown' | 'gull' | 'dog' | 'aloft';

export interface Coco {
  id: number;
  kind: CocoKind;
  state: CocoState;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How hard it is pulled down: each has its own, from the time its fall is to take. */
  g: number;
  /** Seconds in the state it is in. */
  t: number;
  /** Seconds before he can catch it: one that bounced off a full tower, or one just hit. */
  rest: number;
  /** Where it will touch the sand, as things stand. */
  landX: number;
  palm: 'left' | 'right';
  /** True once it went up again from a hit in the air. */
  popped?: boolean;
  /** A thrown one: what it flies at, a coconut by its number or the crab, and the seconds until they meet. */
  aim?: number | 'crab';
  eta?: number;
  /** One left aloft by a full crate: the seconds until it goes off. */
  fuse?: number;
}

/** What Action would throw at: the crab, the coconut in a gull's feet, or one that falls. */
export interface Mark {
  what: 'crab' | 'gull' | 'coco';
  x: number;
  y: number;
  /** The coconut, when it is one. */
  coco?: Coco;
}

export type HeroState = 'walk' | 'dive' | 'rise' | 'cheer' | 'sunk';

export interface Hero {
  x: number;
  vx: number;
  facing: 1 | -1;
  state: HeroState;
  /** Seconds in the state he is in. */
  t: number;
  /** What he carries, the bottom of the tower first. */
  stack: CocoKind[];
  /** Seconds left of showing a throw, a catch and a bump on the head. */
  throwT: number;
  catchT: number;
  bumpT: number;
  /** Seconds left of smarting from a pinch: nothing pinches him again until they are over. */
  hurtT: number;
  /** True while he stands at the crate with something to put in it. */
  unloading: boolean;
  /** True while he is in the water of a tide. */
  wading: boolean;
}

export interface Gull {
  x: number;
  y: number;
  dir: 1 | -1;
  state: 'in' | 'carry' | 'flee';
  coco?: Coco;
}

/**
 * The crab: a heap of sand where it will come up, then out and walking, and gone under again.
 * In between it may have pinched him (`pinch`, holding up what it took) or been hit (`hit`, on its back).
 */
export interface Crab {
  x: number;
  dir: 1 | -1;
  state: 'mound' | 'walk' | 'pinch' | 'hit' | 'hide';
  t: number;
  /** Seconds it has been out of the sand. */
  out: number;
  /** What it took from his arms when it pinched him. */
  took?: CocoKind;
}

export interface Boy {
  x: number;
  facing: 1 | -1;
  state: 'in' | 'out';
  t: number;
  got: number;
  moving: boolean;
}

export interface Dog {
  x: number;
  facing: 1 | -1;
  state: 'in' | 'sit' | 'run' | 'carry' | 'home';
  saves: number;
  coco?: Coco;
  /** The coconut he is after. */
  after?: number;
}

/** The wind, as the view needs it: which way, and whether it is still only bending the fronds. */
export interface Wind {
  state: 'calm' | 'warn' | 'blow';
  dir: 1 | -1;
  t: number;
}

export interface Tide {
  state: 'out' | 'warn' | 'rise' | 'stay' | 'fall';
  t: number;
  /** How far it will come this time, and where its edge is now. */
  reach: number;
  edge: number;
}

export type SimEvent =
  | { type: 'level'; level: number; time: TimeOfDay }
  | { type: 'hang'; coco: Coco }
  | { type: 'drop'; coco: Coco }
  | { type: 'catch'; kind: CocoKind; load: number; dive: boolean; x: number; y: number }
  | { type: 'ice'; life: boolean; x: number; y: number; points: number }
  | { type: 'bonk'; x: number; y: number }
  | { type: 'wobble' }
  | { type: 'crack'; x: number; kind: CocoKind; lives: number }
  | { type: 'melt'; x: number }
  | { type: 'throw'; kind: CocoKind }
  | { type: 'nothing' }
  | { type: 'hit'; x: number; y: number; points: number; combo: number; foe?: 'gull' | 'crab' }
  | { type: 'miss' }
  | { type: 'dive' }
  | { type: 'unload'; kind: CocoKind; points: number; crate: number; armful: number }
  | { type: 'clear'; level: number; bonus: number; clean: boolean }
  | { type: 'spark'; kind: CocoKind; x: number; y: number; points: number; nth: number }
  | { type: 'over' }
  | { type: 'gust'; dir: 1 | -1; warn: boolean }
  | { type: 'tide'; warn: boolean }
  | { type: 'gull' }
  | { type: 'gullTake' }
  | { type: 'gullAway' }
  | { type: 'crab' }
  | { type: 'pinch'; x: number; lives: number; took?: CocoKind }
  | { type: 'crabHide' }
  | { type: 'boy' }
  | { type: 'boyCatch'; x: number }
  | { type: 'boyAway'; got: number }
  | { type: 'dog' }
  | { type: 'dogCatch'; x: number }
  | { type: 'dogDeliver'; points: number; crate: number };

/** What the player holds down, and whether Action was pressed since the last step. */
export interface Input {
  left: boolean;
  right: boolean;
  action: boolean;
}

/** What a game has done so far, for the sticker album. */
export interface Stats {
  caught: number;
  delivered: number;
  hits: number;
  bestCombo: number;
  diveCatches: number;
  /** Armfuls of seven put in the crate in one go. */
  sevens: number;
  gold: number;
  ice: number;
  /** Gulls made to let go, crabs hit, and times a crab pinched him. */
  thieves: number;
  crabs: number;
  pinched: number;
  stolen: number;
  dogSaves: number;
  bonks: number;
  lost: number;
  /** Levels cleared with no life lost. */
  clean: number;
}

export const NO_STATS: Stats = { caught: 0, delivered: 0, hits: 0, bestCombo: 0, diveCatches: 0, sevens: 0, gold: 0, ice: 0, thieves: 0, crabs: 0, pinched: 0, stolen: 0, dogSaves: 0, bonks: 0, lost: 0, clean: 0 };

/** A level written by hand, for the tips and the tests: these coconuts and no others. */
export interface Script {
  drops: ReadonlyArray<{ at: number; palm: 'left' | 'right'; x: number; kind?: CocoKind }>;
  plan?: Partial<LevelPlan>;
}

export interface SimStart {
  seed?: number;
  level?: number;
  score?: number;
  lives?: number;
  stack?: readonly CocoKind[];
  /** True when Caramelo comes to this level. */
  dog?: boolean;
  stats?: Stats;
  script?: Script;
  heroX?: number;
  crate?: readonly CocoKind[];
}

export type Phase = 'intro' | 'play' | 'clear' | 'over';

const sign = (n: number): number => (n > 0 ? 1 : n < 0 ? -1 : 0);
const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));
const approach = (from: number, to: number, by: number): number => (from < to ? Math.min(to, from + by) : Math.max(to, from - by));

/** How many places a coconut takes in his arms. */
export function weightOf(kind: CocoKind): number {
  return kind === 'dry' ? 2 : 1;
}

export function loadOf(stack: readonly CocoKind[]): number {
  return stack.reduce((sum, k) => sum + weightOf(k), 0);
}

/** What the k-th coconut of one visit to the crate pays, counted from 1. */
export function deliveryPoints(k: number, kind: CocoKind): number {
  const base = SCORE.deliver + SCORE.armful * (Math.max(1, k) - 1);
  return base * (kind === 'gold' ? SCORE.gold : kind === 'dry' ? SCORE.dry : 1);
}

/** What a hit in the air pays when `combo` hits came before it with nothing touching the sand. */
export function hitPoints(combo: number): number {
  return Math.min(SCORE.hitMost, SCORE.hit * 2 ** Math.max(0, combo));
}

/** What a cold coconut pays when no life is missing. */
const ICE_POINTS = SCORE.deliver * 3;

/** What one still in the air pays when the crate fills: a share of what it was worth in his hands. */
export function aloftPoints(kind: CocoKind): number {
  return Math.round((kind === 'ice' ? ICE_POINTS : deliveryPoints(1, kind)) * SCORE.aloft);
}

/** The row where a coconut touches the sand. */
const FLOOR = FIELD.ground - FIELD.radius;

export class Sim {
  level: number;
  plan: LevelPlan;
  phase: Phase = 'intro';
  /** Seconds in this phase, and seconds of play in this level. */
  phaseT = 0;
  time = 0;
  score: number;
  lives: number;
  /** Hits in the air since anything last touched the sand. */
  combo = 0;
  /** True until a life is lost in this level. */
  clean = true;
  hero: Hero;
  cocos: Coco[] = [];
  /** What is in the crate, in the order it went in. */
  crate: CocoKind[] = [];
  wind: Wind = { state: 'calm', dir: 1, t: 0 };
  tide: Tide = { state: 'out', t: 0, reach: 0, edge: 0 };
  gull?: Gull;
  crab?: Crab;
  boy?: Boy;
  dog?: Dog;
  stats: Stats;
  /** The bonus of the level just cleared, while the crate is swapped. */
  bonus = 0;

  private seed: number;
  private nextId = 1;
  private events: SimEvent[] = [];
  private spawnT = 0;
  private spawned = 0;
  private lastPalm: 'left' | 'right' = 'right';
  private lastLand = (FIELD.landLeft + FIELD.landRight) / 2;
  private iceDone = false;
  private unloadT = 0;
  private armful = 0;
  /** How many of those left aloft by a full crate have gone off. */
  private sparked = 0;
  private wobbleRest = 0;
  private gullT = 0;
  private crabT = 0;
  private boyT = 0;
  private script?: Script;
  private scriptAt = 0;

  constructor(start: SimStart = {}) {
    this.seed = (start.seed ?? 1) >>> 0 || 1;
    this.level = Math.max(1, Math.floor(start.level ?? 1));
    this.script = start.script;
    this.plan = { ...levelPlan(this.level), ...start.script?.plan };
    this.score = start.score ?? 0;
    this.lives = start.lives ?? TUNING.startLives;
    this.stats = { ...(start.stats ?? NO_STATS) };
    this.crate = [...(start.crate ?? [])];
    this.hero = { x: start.heroX ?? 84, vx: 0, facing: 1, state: 'walk', t: 0, stack: [...(start.stack ?? [])], throwT: 0, catchT: 0, bumpT: 0, hurtT: 0, unloading: false, wading: false };
    this.beginLevel(start.dog === true);
  }

  /** A number from 0 to 1, the same run of them for the same seed. */
  private rand(): number {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private between(lo: number, hi: number): number {
    return lo + (hi - lo) * this.rand();
  }

  get load(): number {
    return loadOf(this.hero.stack);
  }

  /** The row of the top of what he carries: a coconut that comes down to it is caught. */
  get topY(): number {
    return FIELD.ground - HERO.arms - HERO.stackStep * this.load;
  }

  /** How fast he walks with what he carries, where he stands. */
  get topSpeed(): number {
    const heavy = Math.max(0, this.load - HERO.lightLoad);
    return HERO.speed * (1 - HERO.weight * heavy) * (this.hero.wading ? TIDE.wade : 1);
  }

  /** The pull on a coconut that takes `seconds` to come down from a palm. */
  private pull(seconds: number): number {
    return (2 * (FLOOR - FIELD.palms.left.y)) / seconds ** 2;
  }

  /** How the wind pushes what is in the air right now. */
  get push(): number {
    return this.wind.state === 'blow' ? this.wind.dir * this.plan.wind : 0;
  }

  /** Seconds until a falling coconut touches the sand. */
  timeToGround(c: Coco): number {
    const drop = Math.max(0, FLOOR - c.y);
    if (c.g <= 0) return c.vy > 0 ? drop / c.vy : Infinity;
    return (-c.vy + Math.sqrt(c.vy * c.vy + 2 * c.g * drop)) / c.g;
  }

  /** Where a falling coconut will touch the sand, with the wind as it blows now. */
  private landing(c: Coco): number {
    const t = this.timeToGround(c);
    const blown = this.wind.state === 'blow' ? Math.min(t, Math.max(0, WIND.blow - this.wind.t)) : 0;
    const x = c.x + c.vx * t + this.push * blown * (t - blown / 2);
    return clamp(x, FIELD.left - 4, FIELD.landRight + 8);
  }

  /**
   * What Action would throw at, if anything. The crab comes first, because it is the one that
   * can hurt him, then what a gull took, then whatever is nearest the sand and out of his reach.
   */
  target(): Mark | undefined {
    // Nothing is thrown at twice: what a coconut is on its way to is left alone.
    const taken = new Set(this.cocos.filter((c) => c.state === 'thrown').map((c) => c.aim));
    const k = this.crab;
    if (k && k.state === 'walk' && !taken.has('crab')) return { what: 'crab', x: k.x, y: FIELD.ground - CRAB.height };
    const held = this.cocos.find((c) => c.state === 'gull' && !taken.has(c.id));
    if (held) return { what: 'gull', x: held.x, y: held.y, coco: held };
    let best: Coco | undefined;
    let bestT = Infinity;
    let near: Coco | undefined;
    let nearT = Infinity;
    for (const c of this.cocos) {
      if (c.state !== 'fall' || FLOOR - c.y < COCO.tooLow || taken.has(c.id)) continue;
      const t = this.timeToGround(c);
      if (Math.abs(c.landX - this.hero.x) <= HERO.reach) {
        if (t < nearT) [near, nearT] = [c, t];
      } else if (t < bestT) [best, bestT] = [c, t];
    }
    const coco = best ?? near;
    return coco && { what: 'coco', x: coco.x, y: coco.y, coco };
  }

  /** What Action does now, for the strip at the foot of the view. */
  get action(): 'throw' | 'dive' | 'none' {
    if (this.phase === 'over' || this.phase === 'clear' || this.hero.state !== 'walk') return 'none';
    if (this.hero.stack.length === 0) return 'dive';
    if (this.hero.unloading) return 'none';
    return this.target() ? 'throw' : 'none';
  }

  /** The game as it is kept between visits: where a level began. */
  snapshot(): { level: number; score: number; lives: number; stack: CocoKind[]; dog: boolean; stats: Stats } {
    return { level: this.level, score: this.score, lives: this.lives, stack: [...this.hero.stack], dog: this.dog !== undefined, stats: { ...this.stats } };
  }

  private emit(e: SimEvent): void {
    this.events.push(e);
  }

  private beginLevel(dog: boolean): void {
    this.phase = 'intro';
    this.phaseT = 0;
    this.time = 0;
    this.clean = true;
    this.combo = 0;
    this.sparked = 0;
    this.spawnT = 0.2;
    this.spawned = 0;
    this.iceDone = false;
    this.scriptAt = 0;
    this.wind = { state: 'calm', dir: 1, t: -this.between(WIND.calm[0], WIND.calm[1]) * 0.5 };
    this.tide = { state: 'out', t: -this.between(TIDE.every[0], TIDE.every[1]) * 0.5, reach: 0, edge: 0 };
    this.gull = undefined;
    this.crab = undefined;
    this.boy = undefined;
    this.gullT = this.plan.gull * 0.45;
    this.crabT = this.plan.crab * 0.7;
    this.boyT = this.plan.boy * 0.4;
    this.dog = dog ? { x: -14, facing: 1, state: 'in', saves: DOG.saves } : undefined;
    this.hero.state = 'walk';
    this.hero.t = 0;
    this.emit({ type: 'level', level: this.level, time: this.plan.time });
    if (dog) this.emit({ type: 'dog' });
  }

  /** One step of the rules. Returns what happened in it. */
  step(input: Input, dt: number = TUNING.step): SimEvent[] {
    const out = this.events;
    this.events = [];
    this.phaseT += dt;
    if (this.phase === 'over') return out;
    if (this.phase === 'clear') {
      const h = this.hero;
      h.t += dt;
      // He steps back from the crate, out of the way of whoever comes for it.
      const before = h.x;
      h.x = approach(h.x, Math.min(h.x, LEVELS.aside), HERO.speed * dt);
      h.vx = (h.x - before) / dt;
      h.facing = h.vx < 0 ? -1 : 1;
      this.stepAloft(dt);
      this.stepDog(dt);
      if (this.phaseT >= LEVELS.clear) {
        const dog = this.clean;
        this.level += 1;
        this.plan = levelPlan(this.level);
        this.crate = [];
        this.bonus = 0;
        this.beginLevel(dog);
      }
      return out.concat(this.take());
    }
    if (this.phase === 'intro' && this.phaseT >= LEVELS.intro) {
      this.phase = 'play';
      this.phaseT = 0;
    }
    if (this.phase === 'play') {
      this.time += dt;
      this.stepWind(dt);
      this.stepTide(dt);
      this.stepSpawns(dt);
    }
    this.stepHero(input, dt);
    this.stepCocos(dt);
    if (this.phase === 'play') {
      this.stepGull(dt);
      this.stepCrab(dt);
      this.stepBoy(dt);
    }
    this.stepDog(dt);
    return out.concat(this.take());
  }

  private take(): SimEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  // ---------------------------------------------------------------- Adorninho

  private stepHero(input: Input, dt: number): void {
    const h = this.hero;
    h.t += dt;
    h.throwT = Math.max(0, h.throwT - dt);
    h.catchT = Math.max(0, h.catchT - dt);
    h.bumpT = Math.max(0, h.bumpT - dt);
    h.hurtT = Math.max(0, h.hurtT - dt);
    this.wobbleRest = Math.max(0, this.wobbleRest - dt);
    h.wading = this.tide.edge > 0 && h.x < this.tide.edge;

    if (h.state === 'dive') {
      h.vx = h.facing * HERO.diveSpeed * Math.max(0, 1 - h.t / HERO.dive) * (h.wading ? TIDE.wade : 1);
      h.x = clamp(h.x + h.vx * dt, FIELD.left, FIELD.right);
      if (h.t >= HERO.dive) {
        h.state = 'rise';
        h.t = 0;
        h.vx = 0;
      }
      return;
    }
    if (h.state === 'rise') {
      if (h.t >= HERO.rise) {
        h.state = 'walk';
        h.t = 0;
      }
      return;
    }
    if (h.state !== 'walk') return;

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const top = this.topSpeed;
    if (dir !== 0) {
      const turning = sign(h.vx) === -dir;
      // A tall tower does not like a turn at full speed: the top one comes loose.
      if (turning && Math.abs(h.vx) > top * HERO.wobbleSpeed && this.load >= HERO.wobbleFrom && this.wobbleRest <= 0) this.wobble();
      h.facing = dir as 1 | -1;
      h.vx = approach(h.vx, dir * top, (turning ? HERO.brake : HERO.accel) * dt);
    } else {
      h.vx = approach(h.vx, 0, HERO.brake * dt);
    }
    h.x += h.vx * dt;
    if (h.x <= FIELD.left || h.x >= FIELD.right) {
      h.x = clamp(h.x, FIELD.left, FIELD.right);
      h.vx = 0;
    }

    // At the crate the tower goes in by itself, one at a time, for as long as he stays.
    const atCrate = h.x >= FIELD.right - 0.5;
    h.unloading = atCrate && h.stack.length > 0 && !input.left;
    if (h.unloading) {
      h.facing = 1;
      this.unloadT -= dt;
      if (this.unloadT <= 0) {
        this.unloadOne();
        this.unloadT = HERO.unload;
      }
    } else {
      this.unloadT = HERO.unload * 0.6;
      if (!atCrate) this.armful = 0;
    }

    if (input.action) this.act();
  }

  private act(): void {
    const h = this.hero;
    if (h.stack.length === 0) {
      h.state = 'dive';
      h.t = 0;
      this.emit({ type: 'dive' });
      return;
    }
    const target = h.unloading ? undefined : this.target();
    if (!target) {
      this.emit({ type: 'nothing' });
      return;
    }
    const kind = h.stack.pop()!;
    const x = h.x + h.facing * 4;
    const y = this.topY - 2;
    // Where they meet: where the target will be when the throw gets there.
    let eta = 0.25;
    let px = target.x;
    let py = target.y;
    for (let i = 0; i < 4; i++) {
      [px, py] = target.coco ? this.whereIn(target.coco, eta) : [this.crabIn(eta), target.y];
      eta = Math.max(0.05, Math.hypot(px - x, py - y) / COCO.throwSpeed);
    }
    this.cocos.push({ id: this.nextId++, kind, state: 'thrown', x, y, vx: (px - x) / eta, vy: (py - y) / eta, g: 0, t: 0, rest: 0, landX: px, palm: 'left', aim: target.coco?.id ?? 'crab', eta });
    h.throwT = HERO.throwTime;
    this.emit({ type: 'throw', kind });
  }

  /** Where something will be in a moment, if nothing happens to it. */
  private whereIn(c: Coco, t: number): [number, number] {
    if (c.state === 'gull' && this.gull) return [this.gull.x + this.gull.dir * GULL.away * t, this.gull.y + 7 - GULL.rise * t];
    return [c.x + c.vx * t, Math.min(FLOOR, c.y + c.vy * t + 0.5 * c.g * t * t)];
  }

  /** How fast the crab walks: a little faster each day. */
  private get crabSpeed(): number {
    return CRAB.walk + CRAB.faster * this.plan.day;
  }

  /** Where the crab will be in a moment, if it walks on and turns at the end of its walk. */
  private crabIn(t: number): number {
    const k = this.crab;
    if (!k) return 0;
    const x = k.x + k.dir * this.crabSpeed * t;
    return x > CRAB.to ? 2 * CRAB.to - x : x < CRAB.from ? 2 * CRAB.from - x : x;
  }

  private unloadOne(): void {
    const kind = this.hero.stack.pop();
    if (!kind) return;
    this.armful += 1;
    const points = deliveryPoints(this.armful, kind);
    this.score += points;
    this.crate.push(kind);
    this.stats.delivered += 1;
    if (kind === 'gold') this.stats.gold += 1;
    if (this.armful === TUNING.carry) this.stats.sevens += 1;
    this.emit({ type: 'unload', kind, points, crate: this.crate.length, armful: this.armful });
    this.checkFull();
  }

  private checkFull(): void {
    if (this.phase === 'clear' || this.phase === 'over' || this.crate.length < this.plan.crate) return;
    this.phase = 'clear';
    this.phaseT = 0;
    this.bonus = SCORE.clear * this.level * (this.clean ? SCORE.clean : 1);
    this.score += this.bonus;
    if (this.clean) this.stats.clean += 1;
    // Nothing falls while the crate is swapped. What had not let go of its palm stays in it, and
    // what was in the air stays up and goes off in sparkles for a share of its points, the one
    // nearest the sand first.
    this.cocos = this.cocos.filter((c) => c.state !== 'hang');
    const aloft = this.cocos.filter((c) => c.state !== 'dog');
    aloft.sort((a, b) => b.y - a.y || a.id - b.id);
    aloft.forEach((c, i) => {
      c.vx = 0;
      c.vy = -LEVELS.aloftRise;
      c.state = 'aloft';
      c.t = 0;
      c.fuse = LEVELS.aloftWait + i * LEVELS.aloftEach;
    });
    this.gull = undefined;
    this.crab = undefined;
    this.boy = undefined;
    this.wind = { state: 'calm', dir: 1, t: 0 };
    this.tide = { state: 'out', t: 0, reach: 0, edge: 0 };
    const h = this.hero;
    h.state = 'cheer';
    h.t = 0;
    h.vx = 0;
    h.unloading = false;
    this.emit({ type: 'clear', level: this.level, bonus: this.bonus, clean: this.clean });
  }

  /** The ones a full crate left in the air drift up, and go off one after another. */
  private stepAloft(dt: number): void {
    for (const c of this.cocos.slice()) {
      if (c.state !== 'aloft') continue;
      c.t += dt;
      c.y += c.vy * dt;
      if (c.t < (c.fuse ?? 0)) continue;
      const points = aloftPoints(c.kind);
      this.sparked += 1;
      this.score += points;
      this.remove(c);
      this.emit({ type: 'spark', kind: c.kind, x: c.x, y: c.y, points, nth: this.sparked });
    }
  }

  private wobble(): void {
    const kind = this.hero.stack.pop();
    if (!kind) return;
    this.wobbleRest = HERO.wobbleRest;
    const g = this.pull(this.plan.fall);
    const c: Coco = { id: this.nextId++, kind, state: 'fall', x: this.hero.x, y: this.topY - 4, vx: 0, vy: -Math.sqrt(2 * g * COCO.bonkPop), g, t: 0, rest: HERO.bonkRest, landX: 0, palm: 'left' };
    // It goes on the way he was going.
    const side = sign(this.hero.vx) || 1;
    c.vx = (clamp(c.x + side * COCO.bonkAside, FIELD.landLeft, FIELD.landRight) - c.x) / this.timeToGround(c);
    c.landX = this.landing(c);
    this.cocos.push(c);
    this.emit({ type: 'wobble' });
  }

  // ---------------------------------------------------------------- the coconuts

  private stepSpawns(dt: number): void {
    if (this.script) {
      const drops = this.script.drops;
      while (this.scriptAt < drops.length && drops[this.scriptAt]!.at <= this.time) {
        const d = drops[this.scriptAt++]!;
        this.spawn(d.palm, d.x, d.kind ?? 'green');
      }
      return;
    }
    this.spawnT -= dt;
    const inAir = this.cocos.filter((c) => c.state === 'hang' || c.state === 'fall' || c.state === 'thrown').length;
    if (this.spawnT > 0 || inAir >= COCO.most) return;
    this.spawnT = this.plan.interval * this.between(0.85, 1.15);
    const palm = this.rand() < 0.68 ? (this.lastPalm === 'left' ? 'right' : 'left') : this.lastPalm;
    // Never further from the last one than he can walk in the time between them.
    const room = LEVELS.spread * this.plan.interval + LEVELS.spreadAlways;
    const lo = Math.max(FIELD.landLeft, this.lastLand - room);
    const hi = Math.min(FIELD.landRight, this.lastLand + room);
    const x = this.between(lo, hi);
    this.spawn(palm, x, this.pickKind());
    if (this.rand() < this.plan.doubles) this.spawn(palm === 'left' ? 'right' : 'left', clamp(x + (this.rand() < 0.5 ? -1 : 1) * this.between(24, 44), FIELD.landLeft, FIELD.landRight), 'green');
  }

  private pickKind(): CocoKind {
    if (this.plan.ice && !this.iceDone && this.lives < TUNING.maxLives && this.spawned >= LEVELS.iceAfter) {
      this.iceDone = true;
      return 'ice';
    }
    const r = this.rand();
    if (r < this.plan.gold) return 'gold';
    if (r < this.plan.gold + this.plan.dry) return 'dry';
    return 'green';
  }

  private spawn(palm: 'left' | 'right', landX: number, kind: CocoKind): void {
    const at = FIELD.palms[palm];
    const slot = Math.floor(this.rand() * 3);
    const c: Coco = { id: this.nextId++, kind, state: 'hang', x: at.x + (slot - 1) * FIELD.bunch, y: at.y + [0, 3, 1][slot]!, vx: 0, vy: 0, g: 0, t: 0, rest: 0, landX, palm };
    this.cocos.push(c);
    this.spawned += 1;
    this.lastPalm = palm;
    this.lastLand = landX;
    this.emit({ type: 'hang', coco: c });
  }

  private stepCocos(dt: number): void {
    const push = this.push;
    for (const c of this.cocos.slice()) {
      c.t += dt;
      c.rest = Math.max(0, c.rest - dt);
      if (c.state === 'hang') {
        if (c.t < COCO.hang) continue;
        const seconds = this.plan.fall * (c.kind === 'dry' ? LEVELS.dryFall : 1);
        c.state = 'fall';
        c.t = 0;
        c.g = (2 * (FLOOR - c.y)) / seconds ** 2;
        c.vx = (c.landX - c.x) / seconds;
        this.emit({ type: 'drop', coco: c });
      } else if (c.state === 'fall') {
        c.vx += push * dt;
        c.vy += c.g * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        // The wind takes none past the ends of the sand. One on its way in from the palm by the crate is not past them.
        if ((c.x < FIELD.left - 4 && c.vx < 0) || (c.x > FIELD.landRight + 8 && c.vx > 0)) {
          c.x = clamp(c.x, FIELD.left - 4, FIELD.landRight + 8);
          c.vx = 0;
        }
        c.landX = this.landing(c);
        // What touches the sand within his reach is still his: the sand gets only what he did not get to.
        const his = c.rest <= 0 && c.vy > 0 && this.reachFor(c);
        if (!his && c.y >= FLOOR) this.land(c);
      } else if (c.state === 'thrown') {
        this.stepThrown(c, dt);
      }
    }
  }

  /** A falling coconut within his reach: caught, or bounced off a tower that has no room. It says whether it was. */
  private reachFor(c: Coco): boolean {
    const h = this.hero;
    const diving = h.state === 'dive' && Math.abs(c.x - (h.x + h.facing * 6)) <= HERO.diveReach && FIELD.ground - c.y <= HERO.diveHeight;
    const standing = h.state === 'walk' && Math.abs(c.x - h.x) <= HERO.reach && c.y >= this.topY - HERO.catchAbove;
    if (!diving && !standing) return false;
    if (c.kind === 'ice') {
      // He drinks it there and then: a life back, or points when none is missing.
      const life = this.lives < TUNING.maxLives;
      const points = life ? 0 : ICE_POINTS;
      if (life) this.lives += 1;
      this.score += points;
      this.stats.ice += 1;
      this.remove(c);
      h.catchT = 0.25;
      this.emit({ type: 'ice', life, x: c.x, y: c.y, points });
      return true;
    }
    if (this.load + weightOf(c.kind) > TUNING.carry) {
      // One too many: it bounces off the top and comes down beside him.
      c.y = Math.min(c.y, FLOOR - 1);
      c.vy = -Math.sqrt(2 * c.g * COCO.bonkPop);
      let side = c.x >= h.x ? 1 : -1;
      if (h.x + side * COCO.bonkAside > FIELD.landRight || h.x + side * COCO.bonkAside < FIELD.landLeft) side = -side;
      c.vx = (h.x + side * COCO.bonkAside - c.x) / this.timeToGround(c);
      c.rest = HERO.bonkRest + 0.4;
      h.bumpT = 0.3;
      this.stats.bonks += 1;
      this.emit({ type: 'bonk', x: c.x, y: c.y });
      return true;
    }
    this.remove(c);
    h.stack.push(c.kind);
    h.catchT = 0.2;
    this.score += SCORE.catch;
    this.stats.caught += 1;
    if (diving) this.stats.diveCatches += 1;
    this.emit({ type: 'catch', kind: c.kind, load: this.load, dive: diving, x: c.x, y: c.y });
    return true;
  }

  private land(c: Coco): void {
    this.remove(c);
    if (c.kind === 'ice') {
      this.emit({ type: 'melt', x: c.x });
      return;
    }
    this.combo = 0;
    if (this.phase !== 'play' && this.phase !== 'intro') return;
    this.lives -= 1;
    this.clean = false;
    this.stats.lost += 1;
    this.emit({ type: 'crack', x: c.x, kind: c.kind, lives: this.lives });
    if (this.lives <= 0) this.over();
  }

  private over(): void {
    this.phase = 'over';
    this.phaseT = 0;
    const h = this.hero;
    h.state = 'sunk';
    h.t = 0;
    h.vx = 0;
    h.unloading = false;
    this.emit({ type: 'over' });
  }

  private remove(c: Coco): void {
    const i = this.cocos.indexOf(c);
    if (i >= 0) this.cocos.splice(i, 1);
  }

  private stepThrown(c: Coco, dt: number): void {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.eta = (c.eta ?? 0) - dt;
    if (c.aim === 'crab') {
      this.stepThrownAtCrab(c);
      return;
    }
    const target = this.cocos.find((o) => o.id === c.aim);
    const live = target && (target.state === 'fall' || target.state === 'gull');
    if (!target || !live) {
      this.lostAim(c);
      return;
    }
    if (Math.hypot(target.x - c.x, target.y - c.y) > COCO.hit && c.eta > 0) return;
    if (target.state === 'gull' && this.gull) {
      // The gull lets go of what it took: both come down again.
      this.gull.state = 'flee';
      this.gull.coco = undefined;
      this.score += SCORE.thief;
      this.stats.thieves += 1;
      this.popApart(c, target);
      this.emit({ type: 'hit', x: target.x, y: target.y, points: SCORE.thief, combo: this.combo, foe: 'gull' });
    } else {
      const points = hitPoints(this.combo);
      this.combo += 1;
      this.score += points;
      this.stats.hits += 1;
      this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo);
      this.popApart(c, target);
      this.emit({ type: 'hit', x: target.x, y: target.y, points, combo: this.combo });
    }
  }

  /** One thrown at the crab: it knocks the crab on its back, and comes down again on his side of it. */
  private stepThrownAtCrab(c: Coco): void {
    const k = this.crab;
    if (!k || k.state !== 'walk') {
      this.lostAim(c);
      return;
    }
    if (Math.hypot(k.x - c.x, FIELD.ground - CRAB.height - c.y) > COCO.hit && (c.eta ?? 0) > 0) return;
    const side = sign(this.hero.x - k.x) || 1;
    this.fallFrom(c, k.x + side * this.between(CRAB.back[0], CRAB.back[1]), COCO.pop);
    this.flip(k);
  }

  /** The crab goes over on its back, by a coconut or by a dive, and is no trouble to anybody after that. */
  private flip(k: Crab): void {
    [k.state, k.t] = ['hit', 0];
    this.score += SCORE.crab;
    this.stats.crabs += 1;
    this.emit({ type: 'hit', x: k.x, y: FIELD.ground - CRAB.height, points: SCORE.crab, combo: this.combo, foe: 'crab' });
  }

  /** What it was thrown at is gone: it comes down by itself. */
  private lostAim(c: Coco): void {
    this.fallFrom(c, c.x + sign(c.vx) * 12, 8);
    this.emit({ type: 'miss' });
  }

  /** Two coconuts that met in the air: both go up and come down again, apart, and the thrown one later: time to get to both. */
  private popApart(a: Coco, b: Coco): void {
    const x = clamp(b.x, FIELD.landLeft, FIELD.landRight);
    const first = clamp(x + this.between(-40, 40), FIELD.landLeft, FIELD.landRight);
    const gap = COCO.popApart + this.between(0, 26);
    const second = first + gap <= FIELD.landRight ? first + gap : first - gap;
    a.x = b.x;
    a.y = b.y;
    this.fallFrom(a, first, COCO.popHigh);
    this.fallFrom(b, clamp(second, FIELD.landLeft, FIELD.landRight), COCO.pop);
  }

  /** Sets a coconut falling from where it is, up by `hop` first, to land at `landX`. */
  private fallFrom(c: Coco, landX: number, hop: number): void {
    c.state = 'fall';
    c.t = 0;
    c.aim = undefined;
    c.g = this.pull(this.plan.fall);
    c.y = Math.min(c.y, FLOOR - COCO.tooLow);
    c.vy = -Math.sqrt(2 * c.g * hop);
    c.rest = 0.15;
    c.popped = true;
    c.vx = (clamp(landX, FIELD.landLeft, FIELD.landRight) - c.x) / this.timeToGround(c);
    c.landX = this.landing(c);
  }

  // ---------------------------------------------------------------- the hours' own challenges

  private stepWind(dt: number): void {
    if (this.plan.wind <= 0) return;
    const w = this.wind;
    w.t += dt;
    if (w.state === 'calm' && w.t >= 0) {
      w.state = 'warn';
      w.t = 0;
      w.dir = this.rand() < 0.5 ? 1 : -1;
      this.emit({ type: 'gust', dir: w.dir, warn: true });
    } else if (w.state === 'warn' && w.t >= WIND.warn) {
      w.state = 'blow';
      w.t = 0;
      this.emit({ type: 'gust', dir: w.dir, warn: false });
    } else if (w.state === 'blow' && w.t >= WIND.blow) {
      w.state = 'calm';
      w.t = -this.between(WIND.calm[0], WIND.calm[1]) * Math.max(0.55, 1 - 0.12 * this.plan.day);
    }
  }

  private stepTide(dt: number): void {
    if (!this.plan.tide) return;
    const t = this.tide;
    t.t += dt;
    if (t.state === 'out' && t.t >= 0) {
      t.state = 'warn';
      t.t = 0;
      t.reach = this.between(TIDE.reach[0], TIDE.reach[1]);
      this.emit({ type: 'tide', warn: true });
    } else if (t.state === 'warn' && t.t >= TIDE.warn) {
      t.state = 'rise';
      t.t = 0;
      this.emit({ type: 'tide', warn: false });
    } else if (t.state === 'rise') {
      const k = Math.min(1, t.t / TIDE.rise);
      t.edge = t.reach * (1 - (1 - k) ** 2);
      if (k >= 1) [t.state, t.t] = ['stay', 0];
    } else if (t.state === 'stay' && t.t >= TIDE.stay) {
      [t.state, t.t] = ['fall', 0];
    } else if (t.state === 'fall') {
      const k = Math.min(1, t.t / TIDE.fall);
      t.edge = t.reach * (1 - k * k);
      if (k >= 1) {
        t.state = 'out';
        t.edge = 0;
        t.t = -this.between(TIDE.every[0], TIDE.every[1]) * Math.max(0.55, 1 - 0.12 * this.plan.day);
      }
    }
  }

  private stepGull(dt: number): void {
    if (this.plan.gull <= 0) return;
    const g = this.gull;
    if (!g) {
      this.gullT -= dt;
      if (this.gullT > 0) return;
      const dir = this.rand() < 0.5 ? 1 : -1;
      this.gull = { x: dir > 0 ? -16 : 256, y: GULL.height + this.between(-10, 10), dir, state: 'in' };
      this.emit({ type: 'gull' });
      return;
    }
    if (g.state === 'in') {
      // It goes for the coconut it can get to: one ahead of it and still high.
      let prey: Coco | undefined;
      let soonest = Infinity;
      for (const c of this.cocos) {
        if (c.state !== 'fall' || c.kind === 'ice' || FIELD.ground - c.y < GULL.above) continue;
        const ahead = (c.x - g.x) * g.dir;
        if (ahead < -4) continue;
        const t = ahead / GULL.speed;
        if (t < soonest) [prey, soonest] = [c, t];
      }
      let speed: number = GULL.speed;
      if (prey) {
        const [, py] = this.whereIn(prey, soonest);
        const height = clamp(py - 7, 40, FIELD.ground - GULL.above);
        // It holds back when it would get there before it is at the coconut's height.
        const climb = Math.abs(height - g.y) / GULL.climb;
        if (climb > soonest) speed = Math.max(GULL.speed * 0.35, ((prey.x - g.x) * g.dir) / climb);
        g.y = approach(g.y, height, GULL.climb * dt);
        if (Math.hypot(prey.x - g.x, prey.y - 7 - g.y) <= GULL.grab) {
          prey.state = 'gull';
          prey.vx = prey.vy = 0;
          g.coco = prey;
          g.state = 'carry';
          this.emit({ type: 'gullTake' });
        }
      }
      g.x += g.dir * speed * dt;
    } else {
      const speed = g.state === 'flee' ? GULL.speed * 1.8 : GULL.away;
      g.x += g.dir * speed * dt;
      g.y -= (g.state === 'flee' ? GULL.rise * 4 : GULL.rise) * dt;
      if (g.coco) {
        g.coco.x = g.x;
        g.coco.y = g.y + 7;
      }
    }
    if (g.x < -20 || g.x > 260) {
      if (g.coco) {
        this.remove(g.coco);
        this.stats.stolen += 1;
        this.emit({ type: 'gullAway' });
      }
      this.gull = undefined;
      this.gullT = this.plan.gull * this.between(0.8, 1.2);
    }
  }

  private stepCrab(dt: number): void {
    if (this.plan.crab <= 0) return;
    const k = this.crab;
    const h = this.hero;
    if (!k) {
      this.crabT -= dt;
      if (this.crabT > 0) return;
      // It comes up somewhere along its walk, and never right beside him.
      let x = this.between(CRAB.from, CRAB.to);
      if (Math.abs(x - h.x) < CRAB.clear) {
        const side = h.x - CRAB.clear >= CRAB.from && (x < h.x || h.x + CRAB.clear > CRAB.to) ? -1 : 1;
        x = clamp(h.x + side * CRAB.clear, CRAB.from, CRAB.to);
      }
      this.crab = { x, dir: h.x < x ? -1 : 1, state: 'mound', t: 0, out: 0 };
      this.emit({ type: 'crab' });
      return;
    }
    k.t += dt;
    const gone = (): void => {
      this.crab = undefined;
      this.crabT = this.plan.crab * this.between(0.8, 1.2);
    };
    if (k.state === 'mound') {
      if (k.t < CRAB.mound) return;
      // Out it comes, and off towards where he is now.
      [k.state, k.t] = ['walk', 0];
      k.dir = h.x < k.x ? -1 : 1;
    } else if (k.state === 'walk') {
      k.out += dt;
      k.x += k.dir * this.crabSpeed * dt;
      if (k.x >= CRAB.to || k.x <= CRAB.from) {
        k.x = clamp(k.x, CRAB.from, CRAB.to);
        k.dir = k.x >= CRAB.to ? -1 : 1;
      }
      const down = h.state === 'cheer' || h.state === 'sunk';
      // A dive that meets it head on sends it over: with empty hands that is all he has against it.
      const tackled = h.state === 'dive' && (k.x - h.x) * h.facing >= 0 && Math.abs(k.x - (h.x + h.facing * 6)) <= HERO.diveReach;
      if (tackled) this.flip(k);
      else if (!down && h.hurtT <= 0 && Math.abs(h.x - k.x) <= CRAB.near) this.pinch(k);
      else if (k.out >= CRAB.out) {
        [k.state, k.t] = ['hide', 0];
        this.emit({ type: 'crabHide' });
      }
    } else if (k.state === 'pinch') {
      if (k.t < CRAB.pinch) return;
      [k.state, k.t] = ['hide', 0];
      this.emit({ type: 'crabHide' });
    } else if (k.state === 'hit') {
      if (k.t >= CRAB.flip) gone();
    } else if (k.t >= 0.5) gone();
  }

  /** The crab got to him: a life, the top coconut of his tower, and a step back. */
  private pinch(k: Crab): void {
    const h = this.hero;
    [k.state, k.t] = ['pinch', 0];
    k.took = h.stack.pop();
    this.lives -= 1;
    this.clean = false;
    this.stats.pinched += 1;
    h.hurtT = HERO.hurt;
    h.unloading = false;
    if (h.state === 'walk') h.vx = (sign(h.x - k.x) || -k.dir) * HERO.knock;
    this.emit({ type: 'pinch', x: k.x, lives: this.lives, took: k.took });
    if (this.lives <= 0) this.over();
  }

  private stepBoy(dt: number): void {
    if (this.plan.boy <= 0) return;
    const b = this.boy;
    if (!b) {
      this.boyT -= dt;
      if (this.boyT > 0) return;
      this.boy = { x: -14, facing: 1, state: 'in', t: 0, got: 0, moving: true };
      this.emit({ type: 'boy' });
      return;
    }
    b.t += dt;
    if (b.state === 'in' && (b.t >= BOY.stay || b.got >= BOY.most)) b.state = 'out';
    if (b.state === 'out') {
      b.facing = -1;
      b.moving = true;
      b.x -= BOY.speed * dt;
      if (b.x < -16) {
        this.emit({ type: 'boyAway', got: b.got });
        this.boy = undefined;
        this.boyT = this.plan.boy * this.between(0.8, 1.2);
      }
      return;
    }
    // He runs for whatever comes down next, and a golden one before any other.
    let goal: number = FIELD.landLeft + 16;
    let soonest = Infinity;
    for (const c of this.cocos) {
      if (c.state !== 'fall' || c.kind === 'ice') continue;
      const t = this.timeToGround(c) - (c.kind === 'gold' ? 1 : 0);
      if (t < soonest) [goal, soonest] = [c.landX, t];
    }
    const before = b.x;
    b.x = approach(b.x, clamp(goal, 10, FIELD.landRight), BOY.speed * dt);
    b.moving = Math.abs(b.x - before) > 0.01;
    if (b.moving) b.facing = b.x > before ? 1 : -1;
    for (const c of this.cocos.slice()) {
      if (c.state !== 'fall' || c.kind === 'ice' || c.vy <= 0) continue;
      const up = FIELD.ground - c.y;
      if (Math.abs(c.x - b.x) <= BOY.reach && up <= BOY.height && up >= 10) {
        this.remove(c);
        b.got += 1;
        this.stats.stolen += 1;
        this.emit({ type: 'boyCatch', x: c.x });
      }
    }
  }

  private stepDog(dt: number): void {
    const d = this.dog;
    if (!d) return;
    const home = DOG.home;
    if (d.state === 'in' || d.state === 'home') {
      const before = d.x;
      d.x = approach(d.x, home, DOG.trot * dt);
      d.facing = d.x >= before ? 1 : -1;
      if (d.x === home) {
        d.state = 'sit';
        d.facing = -1;
      }
      return;
    }
    if (d.state === 'sit') {
      if (d.saves <= 0 || this.phase !== 'play') return;
      const h = this.hero;
      for (const c of this.cocos) {
        if (c.state !== 'fall' || c.kind === 'ice' || c.vy <= 0) continue;
        const t = this.timeToGround(c);
        if (t > DOG.within) continue;
        // Only one that Adorninho cannot get to any more, and that Caramelo can.
        const needs = Math.max(0, Math.abs(c.landX - h.x) - HERO.reach) / Math.max(1, this.topSpeed);
        const full = this.load + weightOf(c.kind) > TUNING.carry;
        if (needs <= t && h.state === 'walk' && !full) continue;
        if (Math.abs(c.landX - d.x) / DOG.speed > t - DOG.spare) continue;
        d.state = 'run';
        d.after = c.id;
        break;
      }
      return;
    }
    if (d.state === 'run') {
      const c = this.cocos.find((o) => o.id === d.after && o.state === 'fall');
      if (!c) {
        d.state = 'home';
        d.after = undefined;
        return;
      }
      const before = d.x;
      d.x = approach(d.x, c.landX, DOG.speed * dt);
      if (d.x !== before) d.facing = d.x > before ? 1 : -1;
      if (Math.abs(c.x - d.x) <= 12 && FIELD.ground - c.y <= 18) {
        c.state = 'dog';
        c.vx = c.vy = 0;
        d.coco = c;
        d.state = 'carry';
        d.saves -= 1;
        this.stats.dogSaves += 1;
        this.emit({ type: 'dogCatch', x: d.x });
      }
      return;
    }
    // Carrying it to the crate.
    const c = d.coco;
    d.facing = 1;
    d.x = approach(d.x, FIELD.right + 6, DOG.trot * 1.7 * dt);
    if (c) [c.x, c.y] = [d.x + DOG.jaws.x, FIELD.ground - DOG.jaws.y];
    if (d.x >= FIELD.right + 6) {
      if (c) {
        this.remove(c);
        d.coco = undefined;
        if (this.phase === 'play' || this.phase === 'intro') {
          this.crate.push(c.kind);
          this.score += SCORE.dog;
          this.emit({ type: 'dogDeliver', points: SCORE.dog, crate: this.crate.length });
          this.checkFull();
        }
      }
      d.state = 'home';
    }
  }
}
