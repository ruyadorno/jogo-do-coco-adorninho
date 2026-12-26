import { SevenSeg } from './sevenseg';

export interface HudValues {
  score: number;
  lives: number;
  level: number;
  /** Places taken in his arms, and how many there are. */
  carry: number;
  room: number;
}

/** Text for each display. Pure, so tests can check the formatting. */
export function formatHud(v: HudValues): { score: string; lives: string; level: string; carry: string } {
  const clamp = (n: number, max: number): number => Math.max(0, Math.min(max, Math.floor(n)));
  return {
    score: String(clamp(v.score, 999999)).padStart(6, '0'),
    lives: String(clamp(v.lives, 99)).padStart(2, '0'),
    level: String(clamp(v.level, 999)).padStart(2, '0'),
    carry: `${clamp(v.carry, 9)}-${clamp(v.room, 9)}`,
  };
}

/** The four displays on the frame. The game calls set() and never touches the DOM. */
export class Hud {
  private readonly values: HudValues = { score: 0, lives: 5, level: 1, carry: 0, room: 7 };
  private displays?: { score: SevenSeg; lives: SevenSeg; level: SevenSeg; carry: SevenSeg };

  attach(root: ParentNode): void {
    const seg = (id: string, n: number): SevenSeg => new SevenSeg(root.querySelector(`#${id} .seg`) as SVGSVGElement, n);
    this.displays = { score: seg('d-score', 6), lives: seg('d-lives', 2), level: seg('d-level', 3), carry: seg('d-carry', 3) };
    this.render();
  }

  set(patch: Partial<HudValues>): void {
    Object.assign(this.values, patch);
    this.render();
  }

  get(): Readonly<HudValues> {
    return this.values;
  }

  private render(): void {
    if (!this.displays) return;
    const t = formatHud(this.values);
    this.displays.score.set(t.score);
    this.displays.lives.set(t.lives);
    this.displays.level.set(t.level);
    this.displays.carry.set(t.carry);
  }
}

export const hud = new Hud();
