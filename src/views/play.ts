import type Phaser from 'phaser';
import type { TimeOfDay } from '../game/levels';
import type { Coco, CocoKind, Sim, SimEvent } from '../game/sim';
import { FIELD, HERO, LEVELS } from '../tuning';
import { BeachView, CRATE, hex } from './beach';
import { HERO_FEET, HeroView } from './hero';
import { INK } from './ui';

/**
 * The game as it is seen: the beach of the hour, Adorninho, every coconut and where it will come
 * down, the crate filling up, whoever came to make trouble, and the small things that say what
 * just happened. It reads the rules (src/game/sim.ts) and changes nothing in them, so the tips
 * can show a small game of their own with it.
 */
const FLOOR = FIELD.ground - FIELD.radius;
const PEOPLE_FEET = HERO_FEET;

/** The empty rows over the crab in its picture: turned on its back, it is drawn that much lower to lie on the sand. */
const CRAB_HEAD = 10;

/** Seu Zé and the crate, in the seconds after it is full: he comes, swaps it, and goes. */
export const SWAP = { comes: 0.5, there: 1.8, swapped: 2.3, gone: 4.4, stop: 146, away: -110 } as const;

interface Fx {
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.BitmapText;
  age: number;
  life: number;
  vx: number;
  vy: number;
  frames?: readonly string[];
  /** Seconds before it shows. */
  wait?: number;
}

interface CrateBox {
  box: Phaser.GameObjects.Container;
  cocos: Phaser.GameObjects.Image[];
  parts: Phaser.GameObjects.Image[];
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * Math.max(0, Math.min(1, k));

export class PlayView {
  beach: BeachView;
  readonly hero: HeroView;
  private tint = 0xffffff;
  private readonly cocos = new Map<number, { image: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse }>();
  private readonly crate: CrateBox;
  private readonly spare: CrateBox;
  /** The crate's shadow on the sand, thrown the way the palms' are at this hour. */
  private readonly shade: Phaser.GameObjects.Image;
  private readonly target: Phaser.GameObjects.Image;
  private readonly gull: Phaser.GameObjects.Image;
  private readonly crab: Phaser.GameObjects.Image;
  /** What the crab took from his arms, when it is not a green one: it is drawn over the green one of the crab's own picture. */
  private readonly loot: Phaser.GameObjects.Image;
  private readonly boy: Phaser.GameObjects.Sprite;
  private readonly basket: Phaser.GameObjects.Image;
  private readonly dog: Phaser.GameObjects.Image;
  private readonly ze: Phaser.GameObjects.Sprite;
  private readonly trolley: Phaser.GameObjects.Image;
  private readonly water: Phaser.GameObjects.Graphics;
  private readonly gust: Phaser.GameObjects.Image;
  private readonly dusk: Phaser.GameObjects.Rectangle;
  private readonly tinted: Array<{ setTint(t: number): unknown }> = [];
  private fx: Fx[] = [];
  private t = 0;
  private gustT = 0;
  private splashT = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    hour: TimeOfDay,
  ) {
    this.beach = new BeachView(scene, hour);
    this.hero = new HeroView(scene, 12);
    const thing = (frame: string, depth: number, ox = 0.5, oy = 1): Phaser.GameObjects.Image => {
      const image = scene.add.image(0, 0, 'things', frame).setOrigin(ox, oy).setDepth(depth).setVisible(false);
      this.tinted.push(image);
      return image;
    };
    this.crate = this.makeCrate();
    this.spare = this.makeCrate();
    this.spare.box.setVisible(false);
    // Over the sand and under the tide. It is painted in the hour's own shade: no tint.
    this.shade = scene.add.image(0, 0, 'things', `crate-shadow-${hour}-0`).setOrigin(0, 0).setDepth(4.5);
    this.target = scene.add.image(0, 0, 'things', 'target').setDepth(17).setVisible(false);
    this.gull = thing('gull-0', 14.5, 0.5, 0.5);
    this.crab = thing('crab-0', 8.5);
    this.loot = thing('coco-gold-0', 8.6, 0.5, 0.5);
    this.dog = thing('dog-sit-0', 11);
    this.basket = thing('basket-0', 11.2);
    this.trolley = thing('trolley-0', 13.4, 0, 1);
    this.boy = scene.add.sprite(0, FIELD.ground, 'people', '10').setOrigin(0.5, PEOPLE_FEET).setDepth(11.1).setVisible(false);
    this.ze = scene.add.sprite(0, FIELD.ground + 5, 'people', '0').setOrigin(0.5, PEOPLE_FEET).setDepth(13.6).setVisible(false);
    this.tinted.push(this.boy, this.ze);
    this.water = scene.add.graphics().setDepth(5);
    this.gust = scene.add.image(0, 0, 'things', 'gust').setDepth(16).setVisible(false);
    this.dusk = scene.add.rectangle(0, 0, 240, 240, 0x0a0618, 1).setOrigin(0, 0).setDepth(40).setAlpha(0);
    this.applyTint();
  }

  get hour(): TimeOfDay {
    return this.beach.hour;
  }

  /** Another hour of the day: its own beach, and its own light on everything. */
  setHour(hour: TimeOfDay): void {
    if (hour === this.beach.hour) return;
    this.beach.destroy();
    this.beach = new BeachView(this.scene, hour);
    this.applyTint();
  }

  private applyTint(): void {
    this.tint = this.beach.tint;
    this.hero.setTint(this.tint);
    for (const o of this.tinted) o.setTint(this.tint);
    for (const c of this.cocos.values()) c.image.setTint(this.tint);
  }

  private makeCrate(): CrateBox {
    const s = this.scene;
    const box = s.add.container(FIELD.crateX, FIELD.crateY).setDepth(9);
    const back = s.add.image(0, 0, 'things', 'crate-back').setOrigin(0, 0);
    const cocos = CRATE.slots.map(([x, y]) => s.add.image(x, y, 'things', 'coco-green-0').setVisible(false));
    const front = s.add.image(0, 0, 'things', 'crate-front').setOrigin(0, 0);
    box.add([back, ...cocos, front]);
    this.tinted.push(back, front, ...cocos);
    return { box, cocos, parts: [back, front] };
  }

  private fill(crate: CrateBox, kinds: readonly CocoKind[]): void {
    crate.cocos.forEach((image, i) => {
      const kind = kinds[i];
      image.setVisible(kind !== undefined);
      // Each lies turned its own way, so that a full crate is not a pattern.
      if (kind) image.setFrame(`coco-${kind}-${(i * 3) % 8}`);
    });
  }

  // ---------------------------------------------------------------- what just happened

  private add(obj: Fx['obj'], life: number, more: Partial<Fx> = {}): void {
    if (more.wait) obj.setVisible(false);
    this.fx.push({ obj, age: 0, life, vx: 0, vy: 0, ...more });
  }

  private burst(frames: readonly string[], x: number, y: number, life: number, more: Partial<Fx> = {}, oy = 0.5): void {
    this.add(this.scene.add.image(x, y, 'things', frames[0]).setOrigin(0.5, oy).setDepth(16), life, { frames, ...more });
  }

  /** A number that rises from where it was earned. */
  popup(x: number, y: number, text: string, tint: number = INK.white): void {
    const label = this.scene.add.bitmapText(Math.max(16, Math.min(224, x)), y, 'tiny', text).setOrigin(0.5, 1).setTint(tint).setDepth(18);
    this.add(label, 0.85, { vy: -20 });
  }

  private sparkle(x: number, y: number, n = 1, r = 7, wait = 0.04): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + x;
      this.burst(['sparkle-0', 'sparkle-1', 'sparkle-2'], x + (n > 1 ? Math.cos(a) * r : 0), y + (n > 1 ? Math.sin(a) * r : 0), 0.3, { wait: i * wait });
    }
  }

  /** Shows what one thing that happened in the rules looks like. */
  on(e: SimEvent, sim: Sim): void {
    const crateTop = FIELD.crateY - 8 - Math.min(5, Math.floor(sim.crate.length / 5)) * 6;
    switch (e.type) {
      case 'catch':
        this.sparkle(e.x, e.y);
        break;
      case 'ice':
        this.sparkle(e.x, e.y, 5);
        if (e.life) this.add(this.scene.add.image(e.x, e.y - 6, 'things', 'heart').setDepth(18), 0.9, { vy: -24 });
        else this.popup(e.x, e.y - 6, `+${e.points}`, 0x9ae8ff);
        break;
      case 'bonk':
        this.burst(['bonk'], e.x, e.y, 0.2);
        this.burst(['stars-0', 'stars-1', 'stars-2'], sim.hero.x, sim.topY - 6, 0.6);
        break;
      case 'wobble':
        this.burst(['stars-0', 'stars-1', 'stars-2'], sim.hero.x, sim.topY - 6, 0.5);
        break;
      case 'crack':
        this.burst(['crack-0', 'crack-1', 'crack-2', 'crack-2', 'crack-2'], e.x, FIELD.ground + 3, 0.9, {}, 1);
        this.add(this.scene.add.image(e.x, FIELD.ground - 14, 'things', 'heart-off').setDepth(18), 0.9, { vy: -22 });
        this.hero.flinch();
        break;
      case 'melt':
        this.burst(['splash-0', 'splash-1', 'splash-2'], e.x, FIELD.ground + 2, 0.4, {}, 1);
        break;
      case 'hit':
        this.sparkle(e.x, e.y, 5);
        this.burst(['bonk'], e.x, e.y, 0.16);
        this.popup(e.x, e.y - 8, `+${e.points}`, e.foe ? INK.pink : INK.yellow);
        break;
      case 'unload':
        this.hero.tipped(sim.load);
        this.popup(FIELD.crateX + 12 + ((e.armful * 13) % 34), crateTop - ((e.armful - 1) % 3) * 7, `+${e.points}`, e.kind === 'gold' ? INK.yellow : INK.white);
        break;
      case 'dogDeliver':
        this.popup(FIELD.crateX + 10, crateTop, `+${e.points}`, 0xffc070);
        break;
      case 'pinch':
        this.burst(['bonk'], (e.x + sim.hero.x) / 2, FIELD.ground - 10, 0.2);
        this.burst(['stars-0', 'stars-1', 'stars-2'], sim.hero.x, sim.topY - 6, 0.6);
        this.add(this.scene.add.image(sim.hero.x, sim.topY - 12, 'things', 'heart-off').setDepth(18), 0.9, { vy: -22 });
        this.hero.flinch();
        break;
      case 'crabHide':
        this.burst(['splash-0', 'splash-1', 'splash-2'], sim.crab?.x ?? 0, FIELD.ground + 4, 0.35, {}, 1);
        break;
      case 'spark':
        // It goes off where it was: a glint, a ring of them, and a wider ring after it.
        this.sparkle(e.x, e.y);
        this.sparkle(e.x, e.y, 6, 7, 0.015);
        this.sparkle(e.x + 0.5, e.y, 7, 14, 0.02);
        this.popup(e.x, e.y - 8, `+${e.points}`, e.kind === 'gold' ? INK.yellow : e.kind === 'ice' ? 0x9ae8ff : INK.white);
        break;
      case 'boyCatch':
        this.sparkle(e.x, FIELD.ground - 26, 3);
        break;
      case 'dogCatch':
        this.sparkle(e.x, FIELD.ground - 14, 3);
        break;
      case 'dive':
        if (sim.hero.wading) this.burst(['splash-0', 'splash-1', 'splash-2'], sim.hero.x, FIELD.ground + 2, 0.35, {}, 1);
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------- every frame

  draw(sim: Sim, dt: number): void {
    this.t += dt;
    const t = this.t;
    const light = this.beach.art.shadow;
    this.beach.update(dt, t, sim.wind);
    this.hero.draw(sim.hero, dt, light);
    this.drawCocos(sim, light);
    this.drawCrate(sim);
    this.drawVisitors(sim);
    this.drawDog(sim);
    this.drawWater(sim);
    this.drawWind(sim, dt);

    const aim = sim.action === 'throw' ? sim.target() : undefined;
    // Not while it is still up in the fronds, where nobody can see what is meant.
    this.target.setVisible(aim !== undefined && aim.y > 74);
    if (aim) this.target.setPosition(Math.round(aim.x), Math.round(aim.y)).setScale(1 + 0.12 * Math.sin(t * 14));

    // He wades: the water breaks round his legs.
    this.splashT -= dt;
    if (sim.hero.wading && Math.abs(sim.hero.vx) > 20 && this.splashT <= 0) {
      this.splashT = 0.22;
      this.burst(['splash-0', 'splash-1', 'splash-2'], sim.hero.x, FIELD.ground + 2, 0.3, {}, 1);
    }

    // The light goes out and comes back as one hour gives way to the next.
    const out = sim.phase === 'clear' ? (sim.phaseT - (LEVELS.clear - 0.45)) / 0.4 : sim.phase === 'intro' ? 1 - sim.phaseT / 0.45 : 0;
    this.dusk.setAlpha(Math.max(0, Math.min(1, out)));

    for (const f of this.fx.slice()) {
      if (f.wait && f.wait > 0) {
        f.wait -= dt;
        if (f.wait <= 0) f.obj.setVisible(true);
        continue;
      }
      f.age += dt;
      if (f.age >= f.life) {
        f.obj.destroy();
        this.fx.splice(this.fx.indexOf(f), 1);
        continue;
      }
      f.obj.x += f.vx * dt;
      f.obj.y += f.vy * dt;
      if (f.frames && 'setFrame' in f.obj) f.obj.setFrame(f.frames[Math.min(f.frames.length - 1, Math.floor((f.age / f.life) * f.frames.length))]!);
      f.obj.setAlpha(Math.min(1, (f.life - f.age) / 0.25));
    }
  }

  private drawCocos(sim: Sim, light: { kx: number; ky: number; alpha: number; colour: string }): void {
    const t = this.t;
    const live = new Set<number>();
    for (const c of sim.cocos) {
      live.add(c.id);
      let view = this.cocos.get(c.id);
      if (!view) {
        const image = this.scene.add.image(c.x, c.y, 'things', `coco-${c.kind}-0`).setTint(this.tint);
        const shadow = this.scene.add.ellipse(0, 0, 12, 4, hex(light.colour), 0.9).setDepth(6).setVisible(false);
        view = { image, shadow };
        this.cocos.set(c.id, view);
      }
      const { image, shadow } = view;
      const aloft = c.state === 'aloft';
      const spin = c.state === 'thrown' ? 22 : c.state === 'fall' ? 9 : aloft ? 5 : 0;
      const turn = (Math.floor(c.t * spin) + c.id * 3) % 8;
      let x = c.x;
      const y = c.y;
      // One about to let go trembles in the bunch.
      if (c.state === 'hang') x += Math.sin(t * 38 + c.id) * 0.7;
      // A green one in the gull's feet is part of the gull's own picture.
      const held = c.state === 'gull' && c.kind === 'green';
      image
        .setFrame(`coco-${c.kind}-${turn}`)
        .setPosition(Math.round(x), Math.round(y))
        .setDepth(c.state === 'hang' ? 15.5 : 14)
        // One left in the air by a full crate swells as its turn to go off comes.
        .setScale(aloft ? 1 + 0.35 * Math.max(0, 1 - ((c.fuse ?? 0) - c.t) / LEVELS.aloftEach) : 1)
        .setVisible(!held);
      // Where it will come down: a shadow that grows and darkens as it nears the sand.
      const shown = c.state === 'fall';
      shadow.setVisible(shown);
      if (shown) {
        const near = Math.max(0, Math.min(1, 1 - (FLOOR - c.y) / 150));
        const up = (FLOOR - c.y) * 0.08;
        shadow
          .setPosition(Math.round(c.landX + light.kx * up), FIELD.ground + 1 + light.ky * up)
          .setSize(6 + 8 * near + Math.abs(light.kx) * 6, 2.5 + 2 * near + light.ky * 5)
          .setFillStyle(hex(light.colour), 0.45 + 0.5 * near);
      }
    }
    for (const [id, view] of this.cocos) {
      if (live.has(id)) continue;
      view.image.destroy();
      view.shadow.destroy();
      this.cocos.delete(id);
    }
  }

  /** The shadow of a crate standing in its place with this many coconuts in it: it grows a row of the heap at a time. */
  private shadeOf(coconuts: number, alpha = 1): void {
    const at = this.beach.art.crateShadow;
    const rows = CRATE.rows.filter((whole) => coconuts >= whole).length;
    this.shade.setFrame(`crate-shadow-${this.beach.hour}-${rows}`).setPosition(FIELD.crateX + at.x, FIELD.crateY + at.y).setAlpha(alpha);
  }

  private drawCrate(sim: Sim): void {
    const t = this.t;
    const p = sim.phase === 'clear' ? sim.phaseT : -1;
    const home = { x: FIELD.crateX, y: FIELD.crateY };
    const ze = this.ze;
    if (p < SWAP.comes || p >= SWAP.gone) {
      // An ordinary moment: the crate where it stands, with what is in it.
      const held = p >= SWAP.gone ? [] : sim.crate;
      this.fill(this.crate, held);
      this.shadeOf(held.length);
      this.crate.box.setPosition(home.x, home.y).setRotation(0).setDepth(9);
      this.spare.box.setVisible(false);
      ze.setVisible(false);
      this.trolley.setVisible(false);
      return;
    }
    // Seu Zé comes from the left with an empty crate on his trolley, swaps them, and goes with the full one.
    const going = p >= SWAP.swapped;
    const zx = p < SWAP.there ? lerp(-40, SWAP.stop, (p - SWAP.comes) / (SWAP.there - SWAP.comes)) : going ? lerp(SWAP.stop, SWAP.away, ((p - SWAP.swapped) / (SWAP.gone - SWAP.swapped)) ** 1.3) : SWAP.stop;
    const moving = p < SWAP.there || going;
    ze.setVisible(true)
      .setPosition(Math.round(zx), FIELD.ground + 5)
      .setFlipX(going)
      .setFrame(String(moving ? Math.floor(t * 11) % 8 : 8 + (Math.floor(t * 3) % 2)));
    // He pushes it ahead of him on the way in, and pulls it behind him on the way out.
    const tx = Math.round(zx) + 8;
    this.trolley.setVisible(true).setPosition(tx, FIELD.ground + 7).setFlipX(true).setFrame(`trolley-${moving ? Math.floor(t * 9) % 2 : 0}`);
    const ride = { x: tx + 4, y: FIELD.ground - CRATE.h };
    const k = Math.max(0, Math.min(1, (p - SWAP.there) / (SWAP.swapped - SWAP.there)));
    const hop = Math.sin(k * Math.PI);
    // The full one's shadow goes as it leaves the sand, and the empty one's comes as it lands.
    this.shadeOf(k < 0.5 ? sim.crate.length : 0, 1 - hop);
    // The full one hops onto the trolley as the empty one hops down to its place.
    this.fill(this.crate, sim.crate);
    this.crate.box.setPosition(lerp(home.x, ride.x, k), lerp(home.y, ride.y, k) - hop * 26).setRotation(-0.1 * k).setDepth(k > 0 ? 13.5 : 9);
    this.fill(this.spare, []);
    this.spare.box.setVisible(true).setPosition(lerp(ride.x, home.x, k), lerp(ride.y, home.y, k) - hop * 10).setRotation(-0.1 * (1 - k)).setDepth(k < 1 ? 13.3 : 9);
  }

  private drawVisitors(sim: Sim): void {
    const t = this.t;
    const g = sim.gull;
    this.gull.setVisible(g !== undefined);
    if (g) {
      const carries = g.coco?.kind === 'green';
      this.gull.setFrame(`gull-${carries ? 'carry-' : ''}${Math.floor(t * 7) % 2}`).setPosition(Math.round(g.x), Math.round(g.y) + (carries ? 6 : 0)).setFlipX(g.dir > 0);
    }
    const k = sim.crab;
    this.crab.setVisible(k !== undefined);
    this.loot.setVisible(false);
    if (k) {
      const beat = Math.floor(t * 8) % 2;
      const dug = k.state === 'mound' || k.state === 'hide';
      const x = Math.round(k.x);
      let y = FIELD.ground + 4;
      // Hit, it goes over on its back with a hop, and lies there kicking.
      const hit = k.state === 'hit';
      if (hit) y -= Math.round(Math.sin(Math.min(1, k.t / 0.35) * Math.PI) * 12);
      // With what it pinched from him it stands there a moment, claws up, and shows it.
      const holds = k.state === 'pinch' && k.took !== undefined;
      if (k.state === 'pinch') y -= beat * 2;
      this.crab
        .setFrame(dug ? `mound-${Math.floor(t * 5) % 2}` : `crab-${holds ? 'carry-' : ''}${hit ? Math.floor(t * 16) % 2 : beat}`)
        .setFlipY(hit)
        .setPosition(x, hit ? y + CRAB_HEAD : y);
      if (holds && k.took !== 'green') this.loot.setVisible(true).setFrame(`coco-${k.took}-2`).setPosition(x, y - 16 - beat);
    }
    const b = sim.boy;
    this.boy.setVisible(b !== undefined);
    this.basket.setVisible(b !== undefined);
    if (b) {
      this.boy.setFrame(String(b.moving ? 10 + (Math.floor(t * 12) % 8) : 10)).setPosition(Math.round(b.x), FIELD.ground).setFlipX(b.facing < 0);
      this.basket.setFrame(`basket-${Math.min(3, b.got)}`).setPosition(Math.round(b.x) + b.facing * 11, FIELD.ground - 9);
    }
  }

  private drawDog(sim: Sim): void {
    const d = sim.dog;
    this.dog.setVisible(d !== undefined);
    if (!d) return;
    const sits = d.state === 'sit';
    this.dog.setFrame(sits ? `dog-sit-${Math.floor(this.t * 2) % 2}` : `dog-trot-${Math.floor(this.t * (d.state === 'run' ? 16 : 10)) % 4}`).setPosition(Math.round(d.x), FIELD.ground + 2).setFlipX(d.facing > 0);
  }

  /** The tide: the sea comes over the sand from the far side, further at the back than at the front. */
  private drawWater(sim: Sim): void {
    const g = this.water;
    g.clear();
    const tide = sim.tide;
    if (tide.state === 'out') return;
    const t = this.t;
    const sea = this.beach.art.sea.colours;
    const edge = tide.state === 'warn' ? -18 + 14 * Math.abs(Math.sin(t * 7)) : tide.edge;
    const top = this.beach.art.sandTop;
    const line: Array<[number, number]> = [];
    for (let y = top; y <= 240; y += 4) line.push([edge + (FIELD.ground - y) * 0.8 + Math.sin(y * 0.33 + t * 3.2) * 2.5, y]);
    g.fillStyle(hex(sea.wash), 0.55);
    g.beginPath();
    g.moveTo(0, top);
    for (const [x, y] of line) g.lineTo(Math.max(0, x), y);
    g.lineTo(0, 240);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, hex(sea.foam), 0.9);
    g.beginPath();
    line.forEach(([x, y], i) => (i === 0 ? g.moveTo(Math.max(0, x), y) : g.lineTo(Math.max(0, x), y)));
    g.strokePath();
  }

  private drawWind(sim: Sim, dt: number): void {
    const w = sim.wind;
    const t = this.t;
    // It is coming: a gust blinks at the side it will blow from.
    const warn = w.state === 'warn';
    this.gust.setVisible(warn && Math.floor(t * 8) % 2 === 0);
    if (warn) this.gust.setPosition(w.dir > 0 ? 30 : 210, 118).setFlipX(w.dir < 0);
    if (w.state !== 'blow') return;
    this.gustT -= dt;
    if (this.gustT > 0) return;
    this.gustT = 0.16;
    const n = Math.floor(t * 1000);
    const y = 70 + ((n * 37) % 120);
    this.add(this.scene.add.image(w.dir > 0 ? -24 : 264, y, 'things', 'gust').setFlipX(w.dir < 0).setDepth(16).setAlpha(0.8), 1.1, { vx: w.dir * 300 });
    if (n % 2 === 0) {
      const palm = n % 4 === 0 ? FIELD.palms.left : FIELD.palms.right;
      this.add(this.scene.add.image(palm.x, palm.y - 8, 'things', `leaf-${n % 2}`).setDepth(16).setTint(this.tint), 1.4, { vx: w.dir * (90 + (n % 50)), vy: 40 + (n % 30), frames: ['leaf-0', 'leaf-1', 'leaf-0', 'leaf-1', 'leaf-0', 'leaf-1'] });
    }
  }

  /** Where the top of what he carries is, for whatever is drawn over him. */
  topOf(sim: Sim): number {
    return FIELD.ground - HERO.arms - HERO.stackStep * sim.load;
  }

  /** A coconut as it is drawn, for the tips. */
  cocoAt(c: Coco): { x: number; y: number } {
    return { x: c.x, y: c.y };
  }

  destroy(): void {
    this.beach.destroy();
    this.hero.destroy();
    for (const v of this.cocos.values()) {
      v.image.destroy();
      v.shadow.destroy();
    }
    this.cocos.clear();
    for (const f of this.fx) f.obj.destroy();
    this.fx = [];
    for (const o of [this.crate.box, this.spare.box, this.shade, this.target, this.gull, this.crab, this.loot, this.boy, this.basket, this.dog, this.ze, this.trolley, this.water, this.gust, this.dusk]) o.destroy();
  }
}
