import { describe, expect, it } from 'vitest';
import { cleanRun, runAfterLoss, runAt, startOf } from '../src/game/saved';
import { NO_STATS, Sim } from '../src/game/sim';
import { TUNING } from '../src/tuning';

describe('a game kept for later', () => {
  it('is the start of a level: where he was, what he had, and what the game had done', () => {
    const sim = new Sim({ level: 3, score: 4200, lives: 4, stack: ['green', 'gold'], dog: true, stats: { ...NO_STATS, delivered: 35 } });
    const run = runAt(sim.snapshot(), 99);
    expect(run).toEqual({ v: 1, level: 3, score: 4200, lives: 4, stack: ['green', 'gold'], dog: true, seed: 99, stats: { ...NO_STATS, delivered: 35 } });
    const again = new Sim(startOf(run));
    expect([again.level, again.score, again.lives, again.hero.stack, again.dog !== undefined, again.stats.delivered]).toEqual([3, 4200, 4, ['green', 'gold'], true, 35]);
    expect(again.plan.time).toBe('sunset');
  });

  it('comes back out of storage as it went in', () => {
    const run = runAt(new Sim({ level: 8, score: 31000, lives: 2 }).snapshot(), 12345);
    expect(cleanRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
  });

  it('loses the lives lost since the level began, so that opening the page again is never a better move', () => {
    const run = runAt(new Sim({ level: 2, lives: 4 }).snapshot(), 1);
    expect(runAfterLoss(run, 3).lives).toBe(3);
    expect(runAfterLoss(run, 5).lives).toBe(4);
    expect(runAfterLoss(runAfterLoss(run, 3), 2).lives).toBe(2);
  });

  it('is nothing when what storage holds is not a game', () => {
    const good = runAt(new Sim({ level: 2 }).snapshot(), 1);
    for (const bad of [null, 'run', 7, {}, { ...good, v: 2 }, { ...good, level: 0 }, { ...good, level: 'two' }, { ...good, lives: 0 }, { ...good, lives: TUNING.maxLives + 1 }, { ...good, score: -1 }, { ...good, stack: 'green' }, { ...good, seed: undefined }]) {
      expect(cleanRun(bad), JSON.stringify(bad)).toBeUndefined();
    }
  });

  it('takes nothing on trust: no more in his arms than they hold, and no numbers that are not', () => {
    const good = runAt(new Sim({ level: 2 }).snapshot(), 1);
    const run = cleanRun({ ...good, stack: ['green', 'pineapple', 'ice', ...Array.from({ length: 12 }, () => 'gold')], dog: 'yes', stats: { delivered: 12.7, hits: -4, caught: 'many' } })!;
    expect(run.stack).toHaveLength(TUNING.carry);
    expect(run.stack.every((k) => k === 'green' || k === 'gold')).toBe(true);
    expect(run.dog).toBe(false);
    expect(run.stats).toEqual({ ...NO_STATS, delivered: 12 });
  });
});
