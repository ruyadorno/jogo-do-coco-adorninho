import type Phaser from 'phaser';
import { type TimeOfDay } from '../game/levels';
import { Sim } from '../game/sim';
import { PlayView } from './play';

/**
 * What is behind the menus: the beach at the hour it is where the player is, with Adorninho
 * standing by a crate that is half full. Nothing falls and nobody comes.
 */
export function hourNow(now: Date = new Date()): TimeOfDay {
  const h = now.getHours();
  if (h >= 5 && h < 7) return 'sunrise';
  if (h >= 7 && h < 11) return 'morning';
  if (h >= 11 && h < 14) return 'midday';
  if (h >= 14 && h < 17) return 'afternoon';
  if (h >= 17 && h < 19) return 'sunset';
  return 'night';
}

const STILL = { left: false, right: false, action: false } as const;

export class Backdrop {
  private readonly sim: Sim;
  private readonly view: PlayView;

  constructor(scene: Phaser.Scene, hour: TimeOfDay = hourNow()) {
    this.sim = new Sim({ script: { drops: [], plan: { time: hour } }, heroX: 36, stack: ['green', 'green', 'green'], crate: Array.from({ length: 9 }, () => 'green' as const) });
    // Past the breath a level begins with, so that the light is up.
    for (let i = 0; i < 120; i++) this.sim.step(STILL, 1 / 60);
    this.view = new PlayView(scene, hour);
    scene.events.once('shutdown', () => this.view.destroy());
    this.update(0);
  }

  update(dt: number): void {
    this.sim.step(STILL, Math.min(dt, 0.1));
    this.view.draw(this.sim, dt);
  }
}
