/**
 * Films the game as its bot plays it, frame by frame, for the promo videos.
 *
 *     npm run dev                                   # in another terminal
 *     node tools/promo/film.cjs                     # every shot of shots.json, in every language, into .cache/film/<lang>/<name>
 *     node tools/promo/film.cjs gull crab lang=pt   # only these shots, only in Portuguese
 *     node tools/promo/film.cjs out=/tmp/try level=3 seed=7 from=0 to=60 scale=1 fps=2   # any stretch of any level
 *
 * Other things it takes: base=<the dev server's address>, scale=4.5 (screen pixels to a game
 * pixel: 4.5 makes the play view 1080 across), fps=30, type=png (in place of JPEG), jobs=3 (shots
 * filmed at once), and for a stretch of its own `fill` (the crate all but full), `dog` (Caramelo
 * comes), `unloadAt=7` and `eager` (how the bot plays, `BotStyle` in src/game/bot.ts).
 *
 * The page's clock is stepped by hand, a sixtieth of a second at a time, so the film is smooth
 * however slow the computer is: every frame is the game's own picture at that moment. A game is
 * its level and its seed, and the bot always plays the same game the same way, so a shot filmed
 * again, or in another language, shows the same moment. Until a shot starts the game is played
 * and not drawn. Writes frame-00000.jpg and so on (the play view, 240 game pixels square) and
 * events.json: what happened in the rules and at which second, which is how a moment is found.
 * To look for one, film a whole level small and slow (scale=1 fps=2) and read events.json.
 *
 * Needs Playwright, which is not one of the project's dependencies (`npm i -g playwright`).
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const names = process.argv.slice(2).filter((a) => !a.includes('='));
const flags = new Set(['fill', 'dog', 'eager']);
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.includes('=')).map((a) => a.split(/=(.*)/s).slice(0, 2)));
for (const f of flags) if (names.includes(f)) opt[f] = '1';
const BASE = opt.base ?? 'http://localhost:5173/';
const SCALE = Number(opt.scale ?? 4.5);
const FPS = Number(opt.fps ?? 30);
const TYPE = opt.type === 'png' ? 'png' : 'jpeg';
const LANGS = opt.lang ? opt.lang.split(',') : ['en', 'pt', 'fr'];
const TICK = 60;
const FILM = opt.dir ? path.resolve(opt.dir) : path.join(__dirname, '.cache', 'film');

/** Runs in the page before anything else: time only passes when `filmTick` is called, and chance is the same every time. */
function stepClock() {
  let now = 1000;
  let queue = [];
  let id = 0;
  let seed = 1;
  performance.now = () => now;
  Date.now = () => 1700000000000 + now;
  Math.random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  window.filmSeed = (n) => {
    seed = n;
  };
  window.requestAnimationFrame = (fn) => {
    queue.push([++id, fn]);
    return id;
  };
  window.cancelAnimationFrame = (n) => {
    queue = queue.filter(([i]) => i !== n);
  };
  window.filmTick = (ms) => {
    now += ms;
    const run = queue;
    queue = [];
    for (const [, fn] of run) fn(now);
  };
}

async function film(browser, shot, lang, out) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 270, height: 480 }, deviceScaleFactor: SCALE });
  await page.addInitScript(stepClock);
  page.on('pageerror', (e) => console.error(`${shot.name}: page error: ${e.message}`));
  await page.goto(`${BASE}?debug=quiet&bot&title&lang=${lang}`);
  await page.waitForSelector('#view canvas');
  const tickUntil = async (what, test) => {
    for (let i = 0; i < 600; i++) {
      if (await page.evaluate(([t]) => (window.filmTick(1000 / 60), new Function(`return ${t}`)()), [test])) return;
      await page.waitForTimeout(25);
    }
    throw new Error(`${shot.name}: ${what}. Is the dev server running at ${BASE}?`);
  };
  // Real time passes while the pictures load; the game's clock starts when its scene is running.
  await tickUntil('the title did not come up', "!!window.game && window.game.scene.isActive('Title')");
  // The game of this shot: its level, its seed, and a bot that plays for the camera. The lines of
  // advice a first game shows are taken as read, so that nothing lies across the picture.
  await page.evaluate(async (take) => {
    const [{ Bot }, { storage }, { STR }, { levelPlan }] = await Promise.all([import('/src/game/bot.ts'), import('/src/storage.ts'), import('/src/strings.ts'), import('/src/game/levels.ts')]);
    for (const hint of Object.keys(STR.game.hints)) storage.saveHint(hint);
    const decide = Bot.prototype.decide;
    Bot.prototype.decide = function (sim) {
      Object.assign(this.style, take.style ?? {});
      return decide.call(this, sim);
    };
    const crate = take.fill ? Array.from({ length: levelPlan(take.level).crate - 3 }, () => 'green') : [];
    const scenes = window.game.scene;
    for (const s of scenes.getScenes(true)) scenes.stop(s.scene.key);
    window.filmSeed(take.seed);
    scenes.start('Game', { level: take.level, seed: take.seed, counts: false, dog: !!take.dog, crate, stack: crate.slice(0, 3), ...take.start });
  }, shot);
  await tickUntil('the game did not start', "window.game.scene.isActive('Game') && !!window.game.scene.getScene('Game').sim");
  // What happens in the rules is written down with its second, to find a moment by.
  await page.evaluate((bare) => {
    const scene = window.game.scene.getScene('Game');
    // A shot with `"ui": false` has no banner and no numbers over it: only the beach.
    if (bare) for (const item of scene.ui.items) item.obj.setAlpha(0);
    const on = scene.on.bind(scene);
    window.filmEvents = [];
    window.filmAt = 0;
    scene.on = (e) => {
      const { coco, ...rest } = e;
      window.filmEvents.push({ t: Math.round((window.filmAt / 60) * 100) / 100, ...rest, ...(coco ? { kind: coco.kind } : {}) });
      return on(e);
    };
  }, shot.ui === false);
  const every = TICK / FPS;
  const first = Math.round(shot.from * TICK);
  let n = 0;
  for (let tick = 0; tick < Math.round(shot.to * TICK); tick++) {
    const take = tick >= first && (tick - first) % every === 0;
    const got = await page.evaluate(([taking, type, draw, at]) => {
      const scenes = window.game.scene;
      if (!draw && !scenes.keptRender) {
        scenes.keptRender = scenes.render;
        scenes.render = () => {};
      } else if (draw && scenes.keptRender) {
        scenes.render = scenes.keptRender;
        delete scenes.keptRender;
      }
      window.filmAt = at;
      window.filmTick(1000 / 60);
      if (!taking) return null;
      return document.querySelector('#view canvas').toDataURL(`image/${type}`, 0.95);
    }, [take, TYPE, take || (tick >= first - 4 && tick < first), tick]);
    if (!got) continue;
    fs.writeFileSync(path.join(out, `frame-${String(n++).padStart(5, '0')}.${TYPE === 'png' ? 'png' : 'jpg'}`), Buffer.from(got.split(',')[1], 'base64'));
  }
  fs.writeFileSync(path.join(out, 'events.json'), JSON.stringify(await page.evaluate(() => window.filmEvents), null, 1));
  await page.close();
  console.log(`${lang} ${shot.name}: level ${shot.level}, seed ${shot.seed}, from ${shot.from} s to ${shot.to} s, ${n} frames`);
}

(async () => {
  let shots;
  if (opt.level) {
    const style = {};
    if (opt.unloadAt) style.unloadAt = Number(opt.unloadAt);
    if (opt.eager) style.eager = true;
    const out = opt.out ?? path.join(FILM, 'shot');
    shots = [{ name: path.basename(out), level: Number(opt.level), seed: Number(opt.seed ?? 1), from: Number(opt.from ?? 0), to: Number(opt.to ?? 5), fill: !!opt.fill, dog: !!opt.dog, style, out, lang: LANGS[0] }];
  } else {
    // A shot with `levels` is filmed once at each of them, as `<name>-<level>`: the same game at other hours.
    const all = require(opt.shots ? path.resolve(opt.shots) : './shots.json').flatMap((s) => (s.levels ? s.levels.map((level) => ({ ...s, name: `${s.name}-${level}`, level, levels: undefined })) : [s]));
    const asked = names.filter((n) => !flags.has(n));
    const missing = asked.filter((n) => !all.some((s) => s.name === n || s.name.startsWith(`${n}-`)));
    if (missing.length) throw new Error(`No shot called ${missing.join(', ')} in shots.json`);
    shots = LANGS.flatMap((lang) => all.filter((s) => !asked.length || asked.includes(s.name) || asked.some((n) => s.name.startsWith(`${n}-`))).map((s) => ({ ...s, lang, out: path.join(FILM, lang, s.name) })));
  }
  const browser = await chromium.launch();
  const queue = [...shots];
  const worker = async () => {
    for (let shot = queue.shift(); shot; shot = queue.shift()) await film(browser, shot, shot.lang, shot.out);
  };
  await Promise.all(Array.from({ length: Math.min(Number(opt.jobs ?? 3), shots.length) }, worker));
  await browser.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
