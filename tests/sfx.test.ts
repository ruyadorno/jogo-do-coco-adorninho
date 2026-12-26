import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SFX_NAMES } from '../src/audio/sfx';

describe('the sound effects', () => {
  const scene = readFileSync('src/scenes/GameScene.ts', 'utf8');
  const hear = scene.slice(scene.indexOf('private hear('));

  it('have a sound for everything that happens on the beach', () => {
    const sim = readFileSync('src/game/sim.ts', 'utf8');
    const union = sim.slice(sim.indexOf('export type SimEvent ='), sim.indexOf('export interface Stats'));
    const events = [...union.matchAll(/type: '(\w+)'/g)].map((m) => m[1]!);
    expect(events.length).toBeGreaterThan(30);
    // What is seen and not heard: a coconut appearing in a palm, its puff when a level ends, and the tide's edge at rest.
    const silent = new Set(['hang', 'poof', 'tideOut', 'pickup']);
    for (const e of events) if (!silent.has(e)) expect(hear.includes(`case '${e}'`), e).toBe(true);
  });

  it('are asked for by names that exist', () => {
    const asked = [...readFileSync('src/scenes/GameScene.ts', 'utf8').matchAll(/sfx\('(\w+)'/g)].map((m) => m[1]!);
    expect(asked.length).toBeGreaterThan(25);
    for (const name of asked) expect(SFX_NAMES as readonly string[], name).toContain(name);
  });
});
