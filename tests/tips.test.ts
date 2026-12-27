import { describe, expect, it } from 'vitest';
import { Bot } from '../src/game/bot';
import { Sim, type SimEvent } from '../src/game/sim';
import { TIPS, type Tip } from '../src/game/tips';
import { STR } from '../src/strings';
import { TUNING } from '../src/tuning';

/** One showing of a tip, as the tips scene plays it: everything that happens in it. */
function show(tip: Tip): { sim: Sim; events: SimEvent[] } {
  const sim = new Sim({ seed: 7, ...tip.start });
  const bot = new Bot(tip.bot);
  const events: SimEvent[] = [];
  for (let t = 0; t < tip.seconds; t += TUNING.step) events.push(...sim.step(bot.decide(sim), TUNING.step));
  return { sim, events };
}

const has = (events: SimEvent[], type: SimEvent['type']): boolean => events.some((e) => e.type === type);

describe('the tips', () => {
  it('have a page for each of the words written for them, in that order', () => {
    expect(TIPS.map((t) => t.id)).toEqual(Object.keys(STR.tips.pages));
  });

  it.each(TIPS.map((t) => [t.id, t] as const))('%s: nobody loses a life while being shown how to play', (_id, tip) => {
    const { sim, events } = show(tip);
    expect(has(events, 'crack')).toBe(false);
    expect(sim.lives).toBeGreaterThanOrEqual(tip.start.lives ?? TUNING.startLives);
    expect(sim.phase).not.toBe('over');
  });

  const tip = (id: Tip['id']): Tip => TIPS.find((t) => t.id === id)!;

  it('shows each move being done', () => {
    expect(show(tip('catch')).events.filter((e) => e.type === 'catch')).toHaveLength(3);
    const crate = show(tip('crate')).events;
    expect(crate.filter((e) => e.type === 'unload')).toHaveLength(7);
    const armful = show(tip('armful')).events.filter((e) => e.type === 'unload');
    expect(armful.map((e) => (e.type === 'unload' ? e.points : 0))).toEqual([100, 150, 200, 250, 300, 350, 400]);
    const thrown = show(tip('throw')).events;
    expect(has(thrown, 'throw') && has(thrown, 'hit')).toBe(true);
    const dive = show(tip('dive')).events;
    expect(dive.some((e) => e.type === 'catch' && e.dive)).toBe(true);
  });

  it('shows what is special: a golden one, a cold one that gives a life back and a dry one that takes two places', () => {
    const { sim, events } = show(tip('special'));
    expect(events.some((e) => e.type === 'ice' && e.life)).toBe(true);
    expect(sim.lives).toBe(5);
    expect(events.filter((e) => e.type === 'catch').map((e) => (e.type === 'catch' ? e.kind : ''))).toEqual(['gold', 'dry']);
    expect(sim.load).toBe(3);
  });

  it('shows the gull made to let go and the crab knocked over, and Caramelo saving one', () => {
    const critters = show(tip('critters')).events;
    expect(critters.some((e) => e.type === 'hit' && e.foe === 'gull')).toBe(true);
    expect(critters.some((e) => e.type === 'hit' && e.foe === 'crab')).toBe(true);
    expect(has(critters, 'gullAway') || has(critters, 'pinch')).toBe(false);
    const dog = show(tip('caramelo')).events;
    expect(has(dog, 'dogCatch') && has(dog, 'dogDeliver')).toBe(true);
  });
});
