import type Phaser from 'phaser';
import type { CocoKind, Hero } from '../game/sim';
import { loadOf, weightOf } from '../game/sim';
import { FIELD, HERO, TUNING } from '../tuning';
import STACK from './stack.json';

/**
 * Adorninho as he is drawn: which of his frames shows for what the rules say he is doing. The
 * sheet (tools/art/build_hero.py) has every pose once for each number of coconuts in his arms,
 * `walk-3` and so on, so the tower is part of him and moves as he does.
 *
 * The sheet draws every coconut green. A golden or a dry one is painted over its green one, at
 * the place tools/art/stack_slots.py found it in that frame.
 */
const SHEET = 'adorninho';
/** His frames are 64 by 80, and his feet are on this row. */
export const HERO_FEET = 77 / 80;
const SLOTS = STACK as unknown as Record<string, Array<[number, number]>>;
/** A step of the walk for every this many pixels gone. */
const STEP = 3.3;

interface Tag {
  name: string;
  from: number;
  to: number;
}

export class HeroView {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly tags = new Map<string, Tag>();
  private readonly over: Phaser.GameObjects.Image[] = [];
  private walked = 0;
  private wasFacing = 1;
  private turnT = 0;
  private turnFrom = 1;
  private tipT = 0;
  private tipN = 0;
  private flinchT = 0;
  private t = 0;
  /** Which frame of the sheet is up. */
  frame = 0;

  constructor(scene: Phaser.Scene, depth = 12) {
    const meta = scene.cache.json.get(SHEET) as { meta: { frameTags: Tag[] } };
    for (const t of meta.meta.frameTags) this.tags.set(t.name, t);
    this.shadow = scene.add.ellipse(0, 0, 24, 6, 0x000000, 0.25).setDepth(6);
    this.sprite = scene.add.sprite(0, FIELD.ground, SHEET, '0').setOrigin(0.5, HERO_FEET).setDepth(depth);
    for (let i = 0; i < TUNING.carry; i++) this.over.push(scene.add.image(0, 0, 'things', 'coco-gold-0').setDepth(depth + 0.1).setVisible(false).setScale(0.8));
  }

  setTint(tint: number): void {
    this.sprite.setTint(tint);
    for (const o of this.over) o.setTint(tint);
  }

  /** One went into the crate: he tips it in. `left` is what he still holds. */
  tipped(left: number): void {
    this.tipN = Math.min(TUNING.carry, left + 1);
    this.tipT = HERO.unload;
  }

  /** One cracked on the sand: with empty arms, he jumps. */
  flinch(): void {
    this.flinchT = 0.25;
  }

  private pick(name: string, index: number): number {
    const tag = this.tags.get(name) ?? this.tags.get('stand-0')!;
    return tag.from + Math.max(0, Math.min(tag.to - tag.from, Math.floor(index)));
  }

  private loop(name: string, index: number): number {
    const tag = this.tags.get(name) ?? this.tags.get('stand-0')!;
    const n = tag.to - tag.from + 1;
    return tag.from + (((Math.floor(index) % n) + n) % n);
  }

  draw(h: Hero, dt: number, shadow: { kx: number; ky: number; alpha: number }): void {
    this.t += dt;
    this.turnT = Math.max(0, this.turnT - dt);
    this.tipT = Math.max(0, this.tipT - dt);
    this.flinchT = Math.max(0, this.flinchT - dt);
    const n = Math.min(TUNING.carry, loadOf(h.stack));
    const speed = Math.abs(h.vx);
    if (h.facing !== this.wasFacing) {
      // He turns through the front: a few frames of it, drawn the way he was going.
      if (h.state === 'walk' && speed > 20) {
        this.turnT = 0.16;
        this.turnFrom = this.wasFacing;
      }
      this.wasFacing = h.facing;
    }
    this.walked += speed * dt;
    let flip: number = h.facing;
    let frame: number;
    let lift = 0;
    if (h.state === 'sunk') frame = this.pick('sunk', 0);
    else if (h.state === 'cheer') {
      // He steps aside first, with whatever he still holds, and then he cheers.
      frame = speed > 12 ? this.loop(`walk-${n}`, this.walked / STEP) : n > 0 ? this.loop(`stand-${n}`, this.t / 0.22) : this.loop('cheer', h.t / 0.095);
    } else if (h.state === 'dive') frame = this.pick('dive', h.t < HERO.dive * 0.3 ? 0 : 1);
    else if (h.state === 'rise') frame = this.pick('dive', h.t < HERO.rise * 0.6 ? (n > 0 ? 2 : 1) : 0);
    else if (h.bumpT > 0 && n >= 6) frame = this.loop('full', this.t / 0.09);
    else if (h.throwT > 0) frame = this.pick(`throw-${Math.min(TUNING.carry, n + 1)}`, (1 - h.throwT / HERO.throwTime) * 3);
    else if (this.tipT > 0) frame = this.pick(`tip-${this.tipN}`, (1 - this.tipT / HERO.unload) * 3);
    else if (h.unloading && n > 0) frame = this.pick(`tip-${n}`, 0);
    else if (this.flinchT > 0 && n === 0) {
      frame = this.pick('bump', this.flinchT > 0.12 ? 0 : 1);
    } else if (h.catchT > 0 && n === 1) frame = this.pick('reach', h.catchT > 0.1 ? 1 : 2);
    else if (h.catchT > 0 && n > 0) {
      frame = this.pick(`plop-${n}`, 0);
      lift = h.catchT > 0.1 ? 1 : 0;
    } else if (this.turnT > 0) {
      frame = this.pick(`turn-${n}`, (1 - this.turnT / 0.16) * 4);
      flip = this.turnFrom;
    } else if (speed > 12 && Math.sign(h.vx) !== h.facing) {
      // Still sliding the way he was going, with his heels dug in.
      frame = this.pick(`brake-${n}`, 0);
      flip = Math.sign(h.vx) || h.facing;
    } else if (speed > 12) frame = this.loop(`walk-${n}`, this.walked / STEP);
    else frame = this.loop(`stand-${n}`, this.t / 0.22);

    this.frame = frame;
    const x = Math.round(h.x);
    // Pinched, he blinks until it stops smarting.
    const shown = h.hurtT <= 0 || h.state === 'sunk' || Math.floor(h.hurtT * 14) % 2 === 0;
    this.sprite.setFrame(String(frame)).setFlipX(flip < 0).setPosition(x, FIELD.ground + lift).setAlpha(shown ? 1 : 0.35);
    const stretch = Math.abs(shadow.kx) + shadow.ky;
    this.shadow.setPosition(x + shadow.kx * 16, FIELD.ground + 1 + shadow.ky * 14).setSize(24 + stretch * 26, 5 + shadow.ky * 30).setFillStyle(0x000000, shadow.alpha * 0.8);
    this.shadow.setVisible(h.state !== 'sunk');
    this.paintOver(h.stack, frame, x, flip, lift);
  }

  /** The golden and the dry ones, over the green ones of the frame. */
  private paintOver(stack: readonly CocoKind[], frame: number, x: number, flip: number, lift: number): void {
    const n = Math.min(TUNING.carry, loadOf(stack));
    let slots = SLOTS[String(frame)] ?? [];
    if (slots.length !== n) slots = SLOTS[String(this.pick(`stand-${n}`, 0))] ?? [];
    let used = 0;
    let at = 0;
    for (const kind of stack) {
      for (let k = 0; k < weightOf(kind); k++, at++) {
        const slot = slots[at];
        if (kind === 'green' || !slot || used >= this.over.length) continue;
        this.over[used++]!
          .setFrame(`coco-${kind}-0`)
          .setPosition(x + (slot[0] - 31.5) * flip, FIELD.ground + lift - (77 - slot[1]))
          .setAlpha(this.sprite.alpha)
          .setVisible(true);
      }
    }
    for (let i = used; i < this.over.length; i++) this.over[i]!.setVisible(false);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    for (const o of this.over) o.destroy();
  }
}
