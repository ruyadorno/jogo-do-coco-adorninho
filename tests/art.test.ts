import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LANGS } from '../src/game/lang';
import { TIMES } from '../src/game/levels';
import { STICKERS, STICKER_COLUMNS, STICKER_SIDE } from '../src/game/stickers';
import { STR } from '../src/strings';
import { FIELD, TUNING } from '../src/tuning';
import SCENE from '../src/views/scene.json';
import STACK from '../src/views/stack.json';

const ASSETS = 'public/assets';
const json = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
/** The size of a picture, from the first lines of its file. */
function size(path: string): [number, number] {
  const png = readFileSync(`${ASSETS}/${path}`);
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}
/** Every name written between quotes in the code that draws the game. */
function named(prefix: RegExp): string[] {
  const files = ['src/views', 'src/scenes'].flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => `${dir}/${f}`));
  const words = files.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/'([a-z][a-z0-9-]*)'/g)].map((m) => m[1]!));
  return [...new Set(words.filter((w) => prefix.test(w)))];
}

const THINGS = json<{ frames: Record<string, unknown> }>(`${ASSETS}/sprites/things.json`).frames;
const HERO = json<{ frames: unknown[]; meta: { frameTags: Array<{ name: string; from: number; to: number }> } }>(`${ASSETS}/sprites/adorninho.json`);
const PEOPLE = json<{ meta: { frameTags: Array<{ name: string }> } }>(`${ASSETS}/sprites/people.json`);

describe('the beach at each hour', () => {
  it.each(TIMES)('%s has its own sky, clouds, sea, sand and palms', (hour) => {
    for (const part of ['sky', 'sea', 'sand', 'palms']) expect(size(`scenery/${hour}-${part}.png`)[0], part).toBe(240);
    // The clouds are two views wide: they drift, and come round.
    expect(size(`scenery/${hour}-clouds.png`)[0]).toBe(480);
    for (const side of ['left', 'right']) expect(THINGS[`crown-${hour}-${side}`], side).toBeDefined();
    expect(size(`share/photo-${hour}.png`)).toEqual([240, 176]);
  });

  it('has a sea that fits the one canvas all six are painted on', () => {
    const beach = readFileSync('src/views/beach.ts', 'utf8');
    const [, w, h] = /SEA_CANVAS = \{ key: 'sea', w: (\d+), h: (\d+) \}/.exec(beach)!;
    for (const hour of TIMES) {
      const [width, height] = size(`scenery/${hour}-sea.png`);
      expect(width, hour).toBe(Number(w));
      expect(height, hour).toBeLessThanOrEqual(Number(h));
    }
    // The canvas is never thrown away: on a phone the sea of the second level went missing when it was.
    expect(beach).not.toMatch(/textures\.remove\(/);
  });

  it('is not the same picture twice', () => {
    for (const part of ['sky', 'sea', 'sand', 'palms']) {
      const pictures = TIMES.map((hour) => readFileSync(`${ASSETS}/scenery/${hour}-${part}.png`).toString('base64'));
      expect(new Set(pictures).size, part).toBe(TIMES.length);
    }
  });

  it('has a shadow of its own at each hour: short at midday, long and to the front at sunset', () => {
    const shadows = TIMES.map((hour) => SCENE.hours[hour].shadow);
    expect(new Set(shadows.map((s) => `${s.kx} ${s.ky}`)).size).toBe(TIMES.length);
    const { midday, afternoon, sunset, morning } = SCENE.hours;
    expect(Math.min(...shadows.map((s) => Math.hypot(s.kx, s.ky)))).toBe(Math.hypot(midday.shadow.kx, midday.shadow.ky));
    expect(Math.max(...shadows.map((s) => s.ky))).toBe(sunset.shadow.ky);
    expect(Math.abs(sunset.shadow.kx)).toBeLessThan(0.05);
    // The sun crosses the sky: shadows lean one way in the morning and the other in the afternoon.
    expect(Math.sign(morning.shadow.kx)).toBe(-Math.sign(afternoon.shadow.kx));
  });

  it('tints what walks on it with the light of the hour, and midday with none', () => {
    expect(SCENE.hours.midday.tint).toBe('#ffffff');
    expect(new Set(TIMES.map((hour) => SCENE.hours[hour].tint)).size).toBe(TIMES.length);
    for (const hour of TIMES) expect(SCENE.hours[hour].tint).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('never has more than two things out on the water', () => {
    const beach = readFileSync('src/views/beach.ts', 'utf8');
    expect(beach).toMatch(/export const MOST_AFLOAT = 2;/);
    expect(beach).toMatch(/this\.floaters\.length < MOST_AFLOAT/);
    // A fishing boat, a sail boat, a surfer and swimmers, as asked, and a paddler and somebody waiting for a wave.
    for (const kind of ['sea-traineira', 'sea-sail', 'sea-ride', 'sea-swim', 'sea-sup', 'sea-sit']) expect(beach.includes(`'${kind}-`), kind).toBe(true);
  });
});

describe('the pictures of things', () => {
  it('has every frame the game asks for by name', () => {
    const asked = named(/^(coco|crate|crab|gull|dog|sea|crown|mound|trolley|basket|splash|crack|sparkle|stars|leaf|heart|gust)-[a-z0-9-]+$/).filter((n) => !n.endsWith('-'));
    expect(asked.length).toBeGreaterThan(20);
    expect(asked.filter((n) => !(n in THINGS))).toEqual([]);
    for (const one of ['target', 'bonk', 'gust', 'heart', 'heart-off']) expect(THINGS[one], one).toBeDefined();
  });

  it('has each kind of coconut turning in eight frames', () => {
    for (const kind of ['green', 'gold', 'dry', 'ice']) for (let i = 0; i < 8; i++) expect(THINGS[`coco-${kind}-${i}`], `${kind} ${i}`).toBeDefined();
  });

  it('has a place in the crate for each coconut it takes', () => {
    expect(SCENE.crate.slots).toHaveLength(21);
    for (const [x, y] of SCENE.crate.slots) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(SCENE.crate.w);
      expect(y).toBeLessThan(SCENE.crate.h);
    }
  });

  it('has a shadow for the crate at each hour, for each row of coconuts heaped in it', () => {
    expect(SCENE.crate.rows.at(-1)).toBe(SCENE.crate.slots.length);
    for (const hour of TIMES) {
      for (let rows = 0; rows <= SCENE.crate.rows.length; rows++) expect(THINGS[`crate-shadow-${hour}-${rows}`], `${hour} ${rows}`).toBeDefined();
      // It lies on the sand in front of the crate, and never behind it: the palms' shadows all come to the front.
      const { x, y } = SCENE.hours[hour].crateShadow;
      expect(Math.abs(x), hour).toBeLessThan(SCENE.crate.w / 2);
      expect(y, hour).toBeGreaterThan(SCENE.crate.h / 2);
    }
    // It leans with the sun, as the palms' do: to the left in the afternoon, when the sun is on the right.
    expect(SCENE.hours.afternoon.crateShadow.x).toBeLessThan(SCENE.hours.morning.crateShadow.x);
  });

  it('stands the crate three pixels into the sand, however tall it is painted', () => {
    expect(FIELD.crateY + SCENE.crate.h).toBe(FIELD.ground + 3);
  });
});

describe('the pictures of Adorninho', () => {
  const tags = new Map(HERO.meta.frameTags.map((t) => [t.name, t]));

  it('has every pose with every height of tower', () => {
    for (let n = 0; n <= TUNING.carry; n++) {
      for (const pose of ['stand', 'walk', 'turn', 'brake', 'push']) expect(tags.has(`${pose}-${n}`), `${pose}-${n}`).toBe(true);
      if (n > 0) for (const pose of ['plop', 'throw', 'tip']) expect(tags.has(`${pose}-${n}`), `${pose}-${n}`).toBe(true);
    }
    for (const pose of ['reach', 'full', 'dive', 'bump', 'cheer', 'sunk']) expect(tags.has(pose), pose).toBe(true);
    // A walk worth watching: eight frames of it at least, whatever he carries.
    for (let n = 0; n <= TUNING.carry; n++) expect(tags.get(`walk-${n}`)!.to - tags.get(`walk-${n}`)!.from + 1).toBeGreaterThanOrEqual(8);
  });

  it('knows where each coconut of the tower is in every frame, to paint a golden one over it', () => {
    const places = STACK as unknown as Record<string, number[][]>;
    expect(Object.keys(places)).toHaveLength(HERO.frames.length);
    for (let n = 0; n <= TUNING.carry; n++) {
      const { from, to } = tags.get(`stand-${n}`)!;
      expect(places[String(from)], `stand-${n}`).toHaveLength(n);
      const { from: w0, to: w1 } = tags.get(`walk-${n}`)!;
      for (let f = w0; f <= w1; f++) expect(places[String(f)], `walk-${n} frame ${f}`).toHaveLength(n);
      expect(to).toBeGreaterThanOrEqual(from);
    }
  });

  it('has Seu Zé and the boy', () => {
    expect(new Set(PEOPLE.meta.frameTags.map((t) => t.name))).toEqual(new Set(['boy-run', 'ze-push', 'ze-stand']));
  });
});

describe('the pictures around the game', () => {
  it('has a sheet with a square for each sticker, in the album\'s order', () => {
    const rows = Math.ceil(STICKERS.length / STICKER_COLUMNS);
    expect(size('sprites/stickers.png')).toEqual([STICKER_COLUMNS * STICKER_SIDE, rows * STICKER_SIDE]);
  });

  it('has a title in each language, and the pictures of the story', () => {
    for (const lang of LANGS) {
      const [w, h] = size(`scenery/title-logo${lang === 'en' ? '' : `-${lang}`}.png`);
      expect(w, lang).toBeLessThanOrEqual(232);
      expect(h, lang).toBeLessThanOrEqual(80);
    }
    // A picture to a line of the story, and one for the end of a game.
    const pictures = [...STR.story.captions.map((_, i) => `story-${i + 1}`), 'story-over'];
    for (const picture of pictures) expect(size(`scenery/${picture}.png`), picture).toEqual([240, 176]);
  });

  it('has a picture to share for the game and for each sticker, in each language, the size a link preview wants', () => {
    for (const lang of LANGS) {
      const tail = lang === 'en' ? '' : `-${lang}`;
      expect(size(`share/key-art${tail}.png`)).toEqual([1200, 630]);
      for (const s of STICKERS) expect(size(`share/sticker-${s.id}${tail}.png`), s.id).toEqual([1200, 630]);
    }
    expect(existsSync(`${ASSETS}/share/coconut.png`)).toBe(true);
  });
});
