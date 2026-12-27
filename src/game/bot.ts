import { CRAB, FIELD, HERO, TUNING } from '../tuning';
import { type Coco, type Input, type Sim, weightOf } from './sim';

/** How a bot plays: what it does with Action, and how tall a tower it takes to the crate. */
export interface BotStyle {
  throws?: boolean;
  dives?: boolean;
  /** It goes to the crate with this many, when nothing is about to land. */
  unloadAt?: number;
  /** It stands where it is when nothing falls, and does not take that time to unload. */
  rests?: boolean;
  /** It throws at whatever Action would throw at that was not hit yet, and not only at what it cannot reach. */
  eager?: boolean;
}

/** How near he lets the crab come before he throws at it, and how near when he has nothing to throw. */
const NEAR = 64;
const SAFE = CRAB.near + 14;
/** With empty hands he dives at it from this far. */
const DIVE = 44;
/** He minds a heap of sand in its last moments, in seconds. */
const HEAP = 0.5;

/**
 * A player made of rules, for the tips and the tests: it walks under what comes down next,
 * unloads when there is time, throws at what it cannot reach and dives when its hands are empty.
 * It sees only what a person sees: where things are and where their shadows say they will land.
 */
export class Bot {
  constructor(private readonly style: BotStyle = {}) {}

  decide(sim: Sim): Input {
    const h = sim.hero;
    const input: Input = { left: false, right: false, action: false };
    if (sim.phase === 'clear' || sim.phase === 'over' || h.state !== 'walk') return input;
    const load = sim.load;
    const speed = Math.max(1, sim.topSpeed);

    // What comes down next that he could still take.
    let next: Coco | undefined;
    let soonest = Infinity;
    let lost: Coco | undefined;
    for (const c of sim.cocos) {
      if (c.state !== 'fall') continue;
      const t = sim.timeToGround(c);
      const walk = Math.max(0, Math.abs(c.landX - h.x) - HERO.reach * 0.6) / speed;
      const fits = c.kind === 'ice' || load + weightOf(c.kind) <= TUNING.carry;
      if (walk > t + 0.05 || !fits) {
        if (!lost || t < sim.timeToGround(lost)) lost = c;
        continue;
      }
      if (t < soonest) [next, soonest] = [c, t];
    }

    // The crab once it is near enough to mind, what a gull took, or anything at all for a bot that likes to throw.
    const crab = sim.crab?.state === 'walk' ? sim.crab : undefined;
    // A heap of sand about to open is a place not to be standing on.
    const heap = sim.crab?.state === 'mound' && sim.crab.t > CRAB.mound - HEAP ? sim.crab : undefined;
    const target = load > 0 && this.style.throws !== false && sim.action === 'throw' ? sim.target() : undefined;
    const minds = target?.what === 'crab' && (this.style.eager || Math.abs(target.x - h.x) <= NEAR);
    if (target && (minds || target.what === 'gull' || (this.style.eager && target.what === 'coco' && !target.coco?.popped))) {
      input.action = true;
      return input;
    }

    if (lost) {
      const t = sim.timeToGround(lost);
      if (load > 0 && this.style.throws !== false && sim.action === 'throw' && sim.target()?.coco === lost) {
        input.action = true;
        return input;
      }
      if (load === 0 && this.style.dives !== false && t < 0.22) {
        const ahead = (lost.landX - h.x) * h.facing;
        if (ahead > 0 && ahead < HERO.diveReach + HERO.diveSpeed * 0.2) {
          input.action = true;
          return input;
        }
      }
    }

    let goal: number | undefined = next?.landX;
    const unloadAt = this.style.unloadAt ?? 4;
    const toCrate = (FIELD.right - h.x) / speed;
    if (load > 0 && (load >= TUNING.carry || h.unloading || (load >= unloadAt && soonest > toCrate + 0.5) || (!next && sim.cocos.length === 0 && !this.style.rests))) goal = FIELD.right + 4;
    if (goal === undefined && lost && load === 0 && this.style.dives !== false) goal = lost.landX - 14 * (lost.landX > h.x ? 1 : -1);
    // With nothing to throw at the crab he dives at it when it is near, and keeps out of its way when he cannot.
    const claws = crab ?? heap;
    if (claws && h.hurtT <= 0) {
      const side = h.x < claws.x ? -1 : 1;
      const gap = Math.abs(claws.x - h.x);
      if (crab && load === 0 && this.style.dives !== false && gap <= DIVE) {
        // Facing it first: a dive goes the way he looks.
        if (h.facing === -side) input.action = true;
        else if (side < 0) input.right = true;
        else input.left = true;
        return input;
      }
      const through = goal !== undefined && (goal - claws.x) * side < SAFE;
      if (gap < SAFE || (through && gap < SAFE + 8)) goal = gap < SAFE ? h.x + side * 20 : undefined;
    }
    if (goal === undefined) return input;
    if (goal > h.x + 2) input.right = true;
    else if (goal < h.x - 2) input.left = true;
    return input;
  }
}
