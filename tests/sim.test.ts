import { describe, expect, it } from 'vitest';
import { Bot } from '../src/game/bot';
import { TIMES, levelPlan } from '../src/game/levels';
import { type Input, type Script, Sim, type SimEvent, deliveryPoints, hitPoints, loadOf } from '../src/game/sim';
import { COCO, FIELD, HERO, LEVELS, SCORE, TUNING } from '../src/tuning';

const NONE: Input = { left: false, right: false, action: false };
const LEFT: Input = { ...NONE, left: true };
const RIGHT: Input = { ...NONE, right: true };
const ACT: Input = { ...NONE, action: true };

/** Plays until `until` says so, or for `seconds`. Returns everything that happened. */
function run(sim: Sim, seconds: number, input: Input | ((sim: Sim) => Input) = NONE, until?: (e: SimEvent) => boolean): SimEvent[] {
  const all: SimEvent[] = [];
  for (let t = 0; t < seconds; t += TUNING.step) {
    const events = sim.step(typeof input === 'function' ? input(sim) : input);
    all.push(...events);
    if (until && events.some(until)) break;
  }
  return all;
}

const one = (x: number, more: Partial<Script['drops'][number]> = {}): Script => ({ drops: [{ at: 0, palm: 'left', x, ...more }] });
const types = (events: SimEvent[]): string[] => events.map((e) => e.type);

describe('a coconut', () => {
  it('hangs a moment, falls for as long as the level says and lands where its shadow was', () => {
    const sim = new Sim({ script: one(100), heroX: 30 });
    const events = run(sim, 8, NONE, (e) => e.type === 'crack');
    const crack = events.find((e) => e.type === 'crack');
    expect(crack && crack.type === 'crack' && Math.round(crack.x)).toBe(100);
    expect(sim.time).toBeGreaterThan(COCO.hang + LEVELS.fall - 0.1);
    expect(sim.time).toBeLessThan(COCO.hang + LEVELS.fall + 0.1);
    expect(sim.lives).toBe(TUNING.startLives - 1);
  });

  it('is caught by standing under it, for 5 points', () => {
    const sim = new Sim({ script: one(84), heroX: 84 });
    const events = run(sim, 8, NONE, (e) => e.type === 'catch');
    expect(types(events)).toContain('catch');
    expect(sim.hero.stack).toEqual(['green']);
    expect(sim.score).toBe(SCORE.catch);
    expect(sim.lives).toBe(TUNING.startLives);
  });

  it('is caught as far aside as his reach, and no further', () => {
    // From the palm on the left, so that neither comes any nearer on its way down.
    const near = new Sim({ script: one(84 - HERO.reach), heroX: 84 });
    expect(types(run(near, 8, NONE, (e) => e.type === 'catch' || e.type === 'crack'))).toContain('catch');
    const far = new Sim({ script: one(84 - HERO.reach - 1), heroX: 84 });
    expect(types(run(far, 8, NONE, (e) => e.type === 'catch' || e.type === 'crack'))).toContain('crack');
  });

  it('is caught a little above his arms, before it gets to them', () => {
    const sim = new Sim({ script: one(84), heroX: 84 });
    const caught = run(sim, 8, NONE, (e) => e.type === 'catch').find((e) => e.type === 'catch');
    const arms = FIELD.ground - HERO.arms;
    expect(caught && caught.type === 'catch' && caught.y).toBeGreaterThanOrEqual(arms - HERO.catchAbove);
    expect(caught && caught.type === 'catch' && caught.y).toBeLessThan(arms - HERO.catchAbove + 3);
  });

  it('is still his on the step it touches the sand, if he is there by then', () => {
    const sim = new Sim({ script: one(120), heroX: 60 });
    const sand = FIELD.ground - FIELD.radius;
    const lands = (s: Sim): boolean => s.cocos.some((c) => c.state === 'fall' && c.y + (c.vy + c.g * TUNING.step) * TUNING.step >= sand);
    for (let i = 0; i < 600 && !lands(sim); i++) sim.step(NONE);
    sim.hero.x = 120;
    const events = sim.step(NONE);
    expect(types(events)).toContain('catch');
    expect(types(events)).not.toContain('crack');
    expect(sim.lives).toBe(TUNING.startLives);
  });

  it('bounces off a full tower and can be hit with a throw', () => {
    const sim = new Sim({ script: one(84), heroX: 84, stack: Array(7).fill('green') });
    const events = run(sim, 8, NONE, (e) => e.type === 'bonk');
    expect(types(events)).toContain('bonk');
    expect(sim.load).toBe(7);
    const after = run(sim, 3, (s) => (s.action === 'throw' ? ACT : NONE), (e) => e.type === 'hit');
    expect(types(after)).toContain('hit');
    expect(sim.load).toBe(6);
    expect(sim.cocos.filter((c) => c.state === 'fall')).toHaveLength(2);
  });

  it('that is dry takes two places, and a cold one gives a life back', () => {
    expect(loadOf(['green', 'dry', 'gold'])).toBe(4);
    const sim = new Sim({ script: one(84, { kind: 'ice' }), heroX: 84, lives: 3 });
    run(sim, 8, NONE, (e) => e.type === 'ice');
    expect(sim.lives).toBe(4);
    expect(sim.hero.stack).toEqual([]);
    const missed = new Sim({ script: one(120, { kind: 'ice' }), heroX: 30, lives: 3 });
    run(missed, 8, NONE, (e) => e.type === 'melt');
    expect(missed.lives).toBe(3);
  });
});

describe('the crate', () => {
  it('pays more for each coconut of the same armful', () => {
    expect(deliveryPoints(1, 'green')).toBe(100);
    expect([1, 2, 3, 4].reduce((sum, k) => sum + deliveryPoints(k, 'green'), 0)).toBe(700);
    expect([1, 2, 3, 4, 5, 6, 7].reduce((sum, k) => sum + deliveryPoints(k, 'green'), 0)).toBe(1750);
    expect(deliveryPoints(1, 'gold')).toBe(500);
  });

  it('takes the tower one at a time while he stands at it, and lets him walk away with the rest', () => {
    const sim = new Sim({ script: { drops: [] }, stack: Array(7).fill('green'), heroX: FIELD.right - 2 });
    run(sim, 3, RIGHT, (e) => e.type === 'unload' && e.crate === 3);
    run(sim, 0.5, LEFT);
    expect(sim.crate).toHaveLength(3);
    expect(sim.hero.stack).toHaveLength(4);
    expect(sim.score).toBe(100 + 150 + 200);
    // A new visit starts the armful again.
    run(sim, 3, RIGHT, (e) => e.type === 'unload');
    expect(sim.score).toBe(100 + 150 + 200 + 100);
  });

  it('ends the level when it is full, pays the bonus and brings the next hour', () => {
    const sim = new Sim({ script: { drops: [] }, stack: Array(7).fill('green'), heroX: FIELD.right, crate: Array(TUNING.firstCrate - 2).fill('green') });
    const events = run(sim, 3, RIGHT, (e) => e.type === 'clear');
    const clear = events.find((e) => e.type === 'clear');
    expect(clear && clear.type === 'clear' && clear.bonus).toBe(SCORE.clear * SCORE.clean);
    expect(sim.phase).toBe('clear');
    expect(sim.hero.stack).toHaveLength(5);
    const next = run(sim, LEVELS.clear + 1, NONE, (e) => e.type === 'level');
    expect(types(next)).toContain('level');
    expect(sim.level).toBe(2);
    expect(sim.plan.time).toBe('afternoon');
    expect(sim.crate).toHaveLength(0);
    // A level with no life lost brings Caramelo to the next one.
    expect(sim.dog).toBeDefined();
  });
});

describe('Action', () => {
  it('throws the top coconut at what he cannot reach, and both come down again', () => {
    const sim = new Sim({ script: one(40), heroX: 130, stack: ['green', 'gold'] });
    run(sim, 2.8, NONE);
    expect(sim.action).toBe('throw');
    const events = run(sim, 2, (s) => (s.hero.stack.length === 2 ? ACT : NONE), (e) => e.type === 'hit');
    const hit = events.find((e) => e.type === 'hit');
    expect(hit && hit.type === 'hit' && hit.points).toBe(SCORE.hit);
    expect(sim.hero.stack).toEqual(['green']);
    const falling = sim.cocos.filter((c) => c.state === 'fall');
    expect(new Set(falling.map((c) => c.kind))).toEqual(new Set(['gold', 'green']));
    expect(Math.abs(falling[0]!.landX - falling[1]!.landX)).toBeGreaterThanOrEqual(COCO.popApart - 1);
    for (const c of falling) expect(c.landX).toBeGreaterThanOrEqual(FIELD.landLeft - 1);
  });

  it('pays double for each hit before anything touches the sand', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(hitPoints)).toEqual([25, 50, 100, 200, 400, 400, 400]);
  });

  it('is a dive with empty hands, which catches what is about to land ahead of him', () => {
    const sim = new Sim({ script: one(110), heroX: 80 });
    const events = run(sim, 8, (s) => {
      const c = s.cocos.find((o) => o.state === 'fall');
      return c && s.timeToGround(c) < 0.2 && s.hero.state === 'walk' ? ACT : { ...NONE, right: s.hero.x < 66 };
    }, (e) => e.type === 'catch' || e.type === 'crack');
    const caught = events.find((e) => e.type === 'catch');
    expect(caught && caught.type === 'catch' && caught.dive).toBe(true);
    expect(sim.stats.diveCatches).toBe(1);
  });

  it('does nothing at the crate, and nothing with nothing to throw at', () => {
    const sim = new Sim({ script: { drops: [] }, stack: ['green'], heroX: 60 });
    expect(sim.action).toBe('none');
    expect(types(run(sim, 0.1, ACT))).toContain('nothing');
    expect(sim.hero.stack).toHaveLength(1);
  });
});

describe('the hours', () => {
  it('go round the clock, midday first, each with a challenge of its own', () => {
    expect(TIMES.map((_, i) => levelPlan(i + 1).time)).toEqual([...TIMES]);
    expect(TIMES.map((_, i) => levelPlan(i + 1).challenges[0])).toEqual(['gold', 'wind', 'gull', 'crab', 'tide', 'boy']);
    expect(new Set(TIMES.map((_, i) => levelPlan(i + 7).challenges.join())).size).toBe(6);
    expect(levelPlan(7).time).toBe('midday');
    expect(levelPlan(7).day).toBe(1);
  });

  it('get harder and never impossible', () => {
    expect(levelPlan(1).crate).toBe(TUNING.firstCrate);
    expect(levelPlan(2).crate).toBe(TUNING.crate);
    for (let n = 1; n < 60; n++) {
      const [a, b] = [levelPlan(n), levelPlan(n + 1)];
      expect(b.interval).toBeLessThanOrEqual(a.interval);
      expect(b.fall).toBeLessThanOrEqual(a.fall);
      expect(b.interval).toBeGreaterThanOrEqual(LEVELS.leastInterval);
      expect(b.fall).toBeGreaterThanOrEqual(LEVELS.leastFall);
    }
  });

  it('wind pushes what is in the air, and the shadow says where to', () => {
    const calm = new Sim({ script: one(60), heroX: 22 });
    const windy = new Sim({ script: { ...one(60), plan: { wind: 12 } }, heroX: 22 });
    windy.wind = { state: 'blow', dir: 1, t: -10 };
    const a = run(calm, 8, NONE, (e) => e.type === 'crack').find((e) => e.type === 'crack');
    let shadow = 0;
    const b = run(windy, 8, (s) => {
      shadow = s.cocos[0]?.landX ?? shadow;
      return NONE;
    }, (e) => e.type === 'crack').find((e) => e.type === 'crack');
    const [ax, bx] = [a && a.type === 'crack' ? a.x : 0, b && b.type === 'crack' ? b.x : 0];
    expect(bx).toBeGreaterThan(ax + 10);
    expect(Math.abs(shadow - bx)).toBeLessThan(3);
  });

  it('a gull takes a coconut from the air, and a throw makes it let go', () => {
    const script: Script = { drops: [{ at: 0, palm: 'left', x: 70 }, { at: 0.2, palm: 'right', x: 80 }], plan: { gull: 0.5 } };
    const sim = new Sim({ script, heroX: 130, stack: ['green'], seed: 3 });
    const events = run(sim, 9, NONE, (e) => e.type === 'gullTake' || e.type === 'crack');
    expect(types(events)).toContain('gullTake');
    expect(sim.target()?.state).toBe('gull');
    const after = run(sim, 3, (s) => (s.hero.stack.length ? ACT : NONE), (e) => e.type === 'hit' || e.type === 'gullAway');
    const hit = after.find((e) => e.type === 'hit');
    expect(hit && hit.type === 'hit' && hit.thief).toBe('gull');
    expect(sim.cocos.some((c) => c.state === 'gull')).toBe(false);
    expect(sim.lives).toBe(TUNING.startLives);
  });

  it('a crab takes a coconut out of the crate, and drops it when he walks at it', () => {
    const sim = new Sim({ script: { drops: [], plan: { crab: 0.2 } }, heroX: 22, crate: ['green', 'gold'] });
    const events = run(sim, 12, NONE, (e) => e.type === 'crabTake');
    expect(types(events)).toContain('crabTake');
    expect(sim.crate).toEqual(['green']);
    const after = run(sim, 6, (s) => ({ ...NONE, right: s.hero.x < (s.crab?.x ?? 0) - 4, left: s.hero.x > (s.crab?.x ?? 0) + 4 }), (e) => e.type === 'crabDrop');
    expect(types(after)).toContain('crabDrop');
    run(sim, 2, (s) => {
      const loose = s.cocos.find((c) => c.state === 'loose');
      return { ...NONE, right: !!loose && s.hero.x < loose.x - 2, left: !!loose && s.hero.x > loose.x + 2 };
    }, (e) => e.type === 'pickup');
    expect(sim.hero.stack).toEqual(['gold']);
  });

  it('the boy catches what he gets to first, and it costs no life', () => {
    const sim = new Sim({ script: { drops: [{ at: 1.5, palm: 'left', x: 40 }], plan: { boy: 0.1 } }, heroX: 140 });
    const events = run(sim, 9, NONE, (e) => e.type === 'boyCatch' || e.type === 'crack');
    expect(types(events)).toContain('boyCatch');
    expect(sim.lives).toBe(TUNING.startLives);
  });

  it('the tide slows him down while he is in it', () => {
    const sim = new Sim({ script: { drops: [], plan: { tide: true } }, heroX: 30 });
    const dry = sim.topSpeed;
    run(sim, 30, NONE, (e) => e.type === 'tide' && !e.warn);
    run(sim, 1.5);
    expect(sim.tide.edge).toBeGreaterThan(30);
    run(sim, 0.1);
    expect(sim.topSpeed).toBeLessThan(dry * 0.6);
  });

  it('Caramelo saves one that Adorninho cannot get to and takes it to the crate', () => {
    const sim = new Sim({ script: { drops: [{ at: 3, palm: 'left', x: 30 }] }, heroX: 140, dog: true, stack: [] });
    const events = run(sim, 14, NONE, (e) => e.type === 'dogDeliver' || e.type === 'crack');
    expect(types(events)).toContain('dogCatch');
    expect(types(events)).toContain('dogDeliver');
    expect(sim.crate).toEqual(['green']);
    expect(sim.lives).toBe(TUNING.startLives);
    expect(sim.dog?.saves).toBe(1);
  });
});

describe('a whole game', () => {
  it('ends when the lives run out', () => {
    const sim = new Sim({ seed: 5 });
    const events = run(sim, 120, LEFT, (e) => e.type === 'over');
    expect(types(events)).toContain('over');
    expect(sim.phase).toBe('over');
    expect(sim.lives).toBe(0);
    expect(sim.step(NONE)).toEqual([]);
  });

  it('is the same game for the same seed', () => {
    const play = (): number => {
      const sim = new Sim({ seed: 11 });
      const bot = new Bot();
      run(sim, 60, (s) => bot.decide(s));
      return sim.score * 31 + sim.hero.x;
    };
    expect(play()).toBe(play());
  });

  it('can be played: the bot clears the first levels of every hour', () => {
    for (const seed of [1, 2, 3]) {
      const sim = new Sim({ seed });
      const bot = new Bot();
      run(sim, 600, (s) => bot.decide(s), (e) => e.type === 'over' || (e.type === 'level' && e.level === 4));
      expect(sim.level).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps a clean game inside the six digits of the frame for a good while', () => {
    const sim = new Sim({ seed: 7 });
    const bot = new Bot({ unloadAt: 7 });
    run(sim, 900, (s) => bot.decide(s), (e) => e.type === 'over');
    expect(sim.score).toBeLessThan(999_999);
  });
});
