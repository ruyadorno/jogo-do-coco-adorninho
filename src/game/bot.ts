import { FIELD, HERO, TUNING } from '../tuning';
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

    // A thief with a coconut, or anything at all for a bot that likes to throw.
    const target = load > 0 && this.style.throws !== false && sim.action === 'throw' ? sim.target() : undefined;
    if (target && (target.state === 'gull' || target.state === 'crab' || (this.style.eager && !target.popped))) {
      input.action = true;
      return input;
    }

    if (lost) {
      const t = sim.timeToGround(lost);
      if (load > 0 && this.style.throws !== false && sim.action === 'throw' && sim.target() === lost) {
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
    // A crab out of its hole with nothing about to land: he walks at it.
    const crab = sim.crab;
    if (goal === undefined && crab && crab.state !== 'mound' && crab.state !== 'hide') goal = crab.x;
    if (goal === undefined) return input;
    if (goal > h.x + 2) input.right = true;
    else if (goal < h.x - 2) input.left = true;
    return input;
  }
}
