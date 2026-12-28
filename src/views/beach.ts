import type Phaser from 'phaser';
import { VIEW } from '../config';
import type { TimeOfDay } from '../game/levels';
import type { Wind } from '../game/sim';
import SCENE from './scene.json';
import { Sea, type SeaArt, hash01 } from './sea';

/**
 * The beach behind the game: the sky of the hour, clouds that drift, the sea painted as it moves,
 * the sand with the palms' shadows, and the two palms with crowns that sway. One of them is made
 * for each hour of the day (tools/art/build_scene.py paints the pictures and writes scene.json).
 *
 * Out on the water there are never more than two things at once: a sail, a fishing boat, somebody
 * paddling, a surfer, swimmers. The waves are the sea's own and do not count.
 */
export const HORIZON = 104;

export interface HourArt {
  shore: number;
  /** The row the sand begins at, and the row its picture goes at: higher, by what stands on the sand against the water. */
  sandTop: number;
  sandAt: number;
  sea: SeaArt;
  /** What every sprite on the sand is tinted with at this hour. */
  tint: string;
  /** Where a shadow falls for each pixel a thing stands above the sand, and how it looks. */
  shadow: { kx: number; ky: number; alpha: number; colour: string };
  /** Where the corner of the crate's shadow goes, from the crate's own corner. */
  crateShadow: { x: number; y: number };
  ink: string;
}

export const HOURS = SCENE.hours as Record<TimeOfDay, HourArt>;
/** `rows` is how many coconuts it holds when each row of the heap is whole, the lowest row first. */
export const CRATE = SCENE.crate as { w: number; h: number; slots: Array<[number, number]>; rows: number[] };
const CROWNS = SCENE.crowns as Record<'left' | 'right', { x: number; y: number; ox: number; oy: number; w: number; h: number }>;

export const hex = (colour: string): number => Number.parseInt(colour.slice(1), 16);

/** Every picture an hour needs, for the loader. */
export function sceneryKeys(hour: TimeOfDay): string[] {
  return ['sky', 'clouds', 'sea', 'sand', 'palms'].map((part) => `${hour}-${part}`);
}

/** What can be out on the water. `stay` is for what does not cross the view but comes and goes where it is. */
interface Afloat {
  looks: readonly (readonly string[])[];
  /** How far in from the horizon it floats, least and most, 0 to 1. */
  d: readonly [number, number];
  speed: readonly [number, number];
  stay?: boolean;
  /** Not out after dark. */
  day?: boolean;
}

const AFLOAT: readonly Afloat[] = [
  { looks: [['sea-sail-0'], ['sea-sail-1']], d: [0.1, 0.2], speed: [3, 5] },
  { looks: [['sea-traineira-0'], ['sea-traineira-2']], d: [0.24, 0.36], speed: [5, 8] },
  { looks: [['sea-sup-0']], d: [0.46, 0.56], speed: [6, 8], day: true },
  { looks: [['sea-sit-0'], ['sea-sit-1']], d: [0.52, 0.62], speed: [0.5, 1], stay: true, day: true },
  { looks: [['sea-ride-0'], ['sea-ride-1'], ['sea-ride-2'], ['sea-ride-3']], d: [0.6, 0.68], speed: [14, 20], day: true },
  { looks: [['sea-swim-0-0', 'sea-swim-0-1'], ['sea-swim-1-0', 'sea-swim-1-1'], ['sea-swim-3-0', 'sea-swim-3-1'], ['sea-swim-5-0', 'sea-swim-5-1']], d: [0.64, 0.72], speed: [0.5, 1.5], stay: true, day: true },
];
/** The one canvas the sea is painted on: as wide as the view and as tall as the tallest sea of the six hours, or taller. */
export const SEA_CANVAS = { key: 'sea', w: 240, h: 80 } as const;
/** Never more than this many things on the water at once. */
export const MOST_AFLOAT = 2;

interface Floater {
  sprite: Phaser.GameObjects.Image;
  kind: number;
  frames: readonly string[];
  x: number;
  d: number;
  speed: number;
  /** Seconds it has been out, and how long one that stays is out for. */
  age: number;
  life: number;
}

export class BeachView {
  readonly art: HourArt;
  /** The tint of everything that stands on the sand at this hour. */
  readonly tint: number;
  private readonly sea: Sea;
  private readonly seaTexture: Phaser.Textures.CanvasTexture;
  private readonly seaPixels: ImageData;
  private readonly clouds: Phaser.GameObjects.Image[];
  private readonly crowns: Array<{ image: Phaser.GameObjects.Image; side: number; bend: number }>;
  private readonly things: Phaser.GameObjects.GameObject[] = [];
  private floaters: Floater[] = [];
  private nextFloater = 2;
  /** Counts what has been put out. It begins anywhere, so that an hour does not always open with the same boat. */
  private made = Math.floor(Math.random() * 1000);
  private frame = 0;
  private t = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly hour: TimeOfDay,
  ) {
    this.art = HOURS[hour];
    this.tint = hex(this.art.tint);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.things.push(o);
      return o;
    };
    add(scene.add.image(0, 0, `${hour}-sky`).setOrigin(0, 0).setDepth(0));
    this.clouds = [0, 1].map(() => add(scene.add.image(0, 0, `${hour}-clouds`).setOrigin(0, 0).setDepth(1)));

    // The sea is a picture of its own, painted again as the waves come in. There is one canvas for it
    // as long as the page lives, whatever the hour: a canvas thrown away and made again in the middle
    // of a game is where the sea of the second level went missing on a phone.
    const source = scene.textures.get(`${hour}-sea`).getSourceImage() as HTMLImageElement;
    if (source.width !== SEA_CANVAS.w || source.height > SEA_CANVAS.h) throw new Error(`the sea of the ${hour} does not fit its canvas`);
    const kept = scene.textures.exists(SEA_CANVAS.key) ? scene.textures.get(SEA_CANVAS.key) : scene.textures.createCanvas(SEA_CANVAS.key, SEA_CANVAS.w, SEA_CANVAS.h)!;
    this.seaTexture = kept as Phaser.Textures.CanvasTexture;
    const ctx = this.seaTexture.context;
    ctx.clearRect(0, 0, SEA_CANVAS.w, SEA_CANVAS.h);
    ctx.drawImage(source, 0, 0);
    const still = ctx.getImageData(0, 0, source.width, source.height);
    this.sea = new Sea(new Uint8ClampedArray(still.data), source.width, HORIZON, this.art.shore, this.art.sea);
    this.seaPixels = still;
    this.seaTexture.refresh();
    add(scene.add.image(0, HORIZON, SEA_CANVAS.key).setOrigin(0, 0).setDepth(2));

    add(scene.add.image(0, this.art.sandAt, `${hour}-sand`).setOrigin(0, 0).setDepth(4));
    add(scene.add.image(0, 0, `${hour}-palms`).setOrigin(0, 0).setDepth(7));
    this.crowns = (['left', 'right'] as const).map((side, i) => {
      const c = CROWNS[side];
      const image = add(scene.add.image(c.x, c.y, 'things', `crown-${hour}-${side}`).setOrigin(c.ox / c.w, c.oy / c.h).setDepth(15));
      return { image, side: i, bend: 0 };
    });
    this.update(0, 0);
  }

  /** How many things are out on the water now. */
  get afloat(): number {
    return this.floaters.length;
  }

  /** Moves everything on. `wind` bends the crowns the way it blows, and shakes them while it is only coming. */
  update(dt: number, _time: number, wind?: Wind): void {
    this.t += dt;
    const t = this.t;
    const drift = (t * 2.2) % 480;
    this.clouds[0]!.x = -drift;
    this.clouds[1]!.x = 480 - drift;

    // The sea is painted every other frame: nothing in it moves fast enough to show the difference.
    if (this.frame++ % 2 === 0) {
      this.sea.paint(this.seaPixels.data, 0, t);
      this.seaTexture.context.putImageData(this.seaPixels, 0, 0);
      this.seaTexture.refresh();
    }

    for (const c of this.crowns) {
      let want = Math.sin(t * 0.9 + c.side * 1.7) * 0.022;
      if (wind && wind.state === 'warn') want += wind.dir * 0.04 + Math.sin(t * 26) * 0.012;
      else if (wind && wind.state === 'blow') want += wind.dir * 0.11 + Math.sin(t * 14 + c.side) * 0.02;
      c.bend += (want - c.bend) * Math.min(1, dt * 6);
      c.image.rotation = c.bend;
    }
    this.float(dt, t);
  }

  private float(dt: number, t: number): void {
    this.nextFloater -= dt;
    if (this.floaters.length < MOST_AFLOAT && this.nextFloater <= 0) {
      this.launch();
      this.nextFloater = 4 + hash01(this.made, 7) * 7;
    }
    for (const f of this.floaters.slice()) {
      f.age += dt;
      f.x += f.speed * dt;
      const frame = f.frames[Math.floor(f.age * 1.6) % f.frames.length]!;
      // Something that stays comes up and goes under where it is; the rest go from one side to the other.
      const gone = f.life > 0 ? f.age >= f.life : f.x < -24 || f.x > VIEW + 24;
      if (gone) {
        f.sprite.destroy();
        this.floaters.splice(this.floaters.indexOf(f), 1);
        continue;
      }
      const fade = f.life > 0 ? Math.min(1, f.age / 1.2, (f.life - f.age) / 1.2) : 1;
      f.sprite.setFrame(frame).setPosition(Math.round(f.x), Math.round(this.sea.floatY(f.d, t, f.x)) + 2).setAlpha(Math.max(0, fade));
    }
  }

  private launch(): void {
    const n = this.made++;
    const night = this.hour === 'night';
    const free = AFLOAT.map((a, i) => ({ a, i })).filter(({ a, i }) => !(night && a.day) && !this.floaters.some((f) => f.kind === i));
    const pick = free[Math.floor(hash01(n, 1) * free.length)];
    if (!pick) return;
    const { a, i } = pick;
    const frames = a.looks[Math.floor(hash01(n, 2) * a.looks.length)]!;
    const dir = hash01(n, 3) < 0.5 ? 1 : -1;
    const speed = (a.speed[0] + (a.speed[1] - a.speed[0]) * hash01(n, 4)) * dir;
    const d = a.d[0] + (a.d[1] - a.d[0]) * hash01(n, 5);
    const x = a.stay ? 30 + hash01(n, 6) * (VIEW - 60) : dir > 0 ? -22 : VIEW + 22;
    const sprite = this.scene.add.image(x, 0, 'things', frames[0]).setOrigin(0.5, 1).setDepth(3).setFlipX(dir < 0).setTint(this.tint);
    this.floaters.push({ sprite, kind: i, frames, x, d, speed, age: 0, life: a.stay ? 14 + hash01(n, 8) * 12 : 0 });
  }

  destroy(): void {
    for (const f of this.floaters) f.sprite.destroy();
    this.floaters = [];
    for (const o of this.things) o.destroy();
    this.things.length = 0;
    // The sea's canvas stays: the next beach paints its own sea on it.
  }
}
