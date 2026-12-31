/**
 * The still layers the promo videos are put together from: the ground behind each scene, the
 * words that lie over it and the closing card, for a tall video (1080 by 1920, for Instagram's
 * Reels and Stories) and for a wide one (1920 by 1080, for YouTube).
 *
 *     sh tools/promo/fonts.sh              # once: the two open fonts, into .cache/fonts
 *     node tools/promo/kit.cjs <out dir>   # writes <out dir>/reel
 *     python3 tools/promo/reel.py <out dir> <music file>   # and then the videos
 *
 * Every picture is a small page drawn by Chromium (needs Playwright, `npm i -g playwright`),
 * with the game's own pictures enlarged a whole number of times so that their pixels stay
 * whole. The lettering is Shrikhand (the logo's face) and Fredoka, both open fonts.
 *
 * In a reel or a story Instagram covers the top 250 and the bottom 340 pixels with its own
 * buttons, so nothing that must be read stands there.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const CACHE = path.join(__dirname, '.cache');
const ASSETS = path.join(ROOT, 'public', 'assets');
const OUT = path.resolve(process.argv[2] ?? path.join(CACHE, 'out'));
const ONLY = process.argv.slice(3);

/**
 * The address the pictures show. Nobody can tap an address in a picture, so it is the short one
 * to type, Adorninho's own page (`SHOWN_ADDRESS` in src/config.ts), which leads to his games.
 */
const ADDRESS = 'adorninho.com';

const INK = '#181038';
const CREAM = '#fff8e6';

/** The promo's own words, and the cut of the video. */
const STR = require('./words.json');

const url = (file) => 'file://' + file;

const FONTS = `
@font-face{font-family:Shrikhand;src:url(${url(path.join(CACHE, 'fonts', 'Shrikhand.ttf'))})}
${[400, 500, 600, 700].map((w) => `@font-face{font-family:Fredoka;font-weight:${w};src:url(${url(path.join(CACHE, 'fonts', `Fredoka-${w}.ttf`))})}`).join('\n')}
`;

/** The grounds: a sunburst in the colours of each hour of the game's day. */
const GROUNDS = {
  midday: ['#4aa9f2', '#3c9aea', '#7cc4fa'],
  afternoon: ['#ffcb2e', '#fbbb14', '#ffe27a'],
  sunset: ['#f9744c', '#ee6440', '#ffb070'],
  night: ['#3a2a78', '#30226a', '#5a3f9c'],
  sunrise: ['#ff9cc0', '#f888b0', '#ffc4da'],
  morning: ['#35c2ae', '#28b3a0', '#86e4d2'],
};

const CSS = `
${FONTS}
*{box-sizing:border-box}
html,body{margin:0;background:transparent}
body{font-family:Fredoka,sans-serif;color:${INK};-webkit-font-smoothing:antialiased}
.page{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center}
${Object.entries(GROUNDS).map(([k, [a, b, c]]) => `.g-${k}{background:radial-gradient(circle at var(--sunx,50%) var(--sun,38%),${c}cc 0,${c}00 46%),repeating-conic-gradient(from 0deg at var(--sunx,50%) var(--sun,38%),${a} 0 7.5deg,${b} 7.5deg 15deg)}`).join('\n')}
.px{image-rendering:pixelated;display:block}
.shot{border:8px solid ${INK};border-radius:30px;box-shadow:0 12px 0 ${INK};overflow:hidden;background:${INK};flex:none}
.h{font-family:Shrikhand,serif;font-style:italic;font-weight:400;color:${CREAM};margin:0;text-align:center;line-height:1.08;paint-order:stroke fill;-webkit-text-stroke:14px ${INK};text-shadow:0 8px 0 ${INK};text-wrap:balance}
.t{margin:0;font-weight:600;text-align:center;text-wrap:balance;line-height:1.25}
.pill{display:inline-grid;place-items:center;border-radius:999px;border:6px solid ${INK};background:linear-gradient(#ffd950,#ffbe0d);box-shadow:inset 0 6px 0 rgba(255,255,255,.55),0 10px 0 ${INK};font-weight:700;letter-spacing:3px;color:${INK};text-align:center;white-space:nowrap;flex:none}
.tag{display:inline-block;border-radius:999px;background:rgba(24,16,56,.86);color:${CREAM};font-weight:600;white-space:nowrap}
`;

/** The title as the game letters it, `k` times its size, in the language of the video. */
function wordmark(k, lang) {
  const file = path.join(ASSETS, 'scenery', lang === 'en' ? 'title-logo.png' : `title-logo-${lang}.png`);
  const head = fs.readFileSync(file);
  return `<img class="px" src="${url(file)}" width="${head.readUInt32BE(16) * k}" height="${head.readUInt32BE(20) * k}">`;
}
function address(size) {
  return `<span class="tag" style="font-size:${size}px;padding:${Math.round(size * 0.3)}px ${Math.round(size * 0.75)}px">${ADDRESS}</span>`;
}
function pill(words, size) {
  return `<span class="pill" style="font-size:${size}px;padding:${Math.round(size * 0.55)}px ${Math.round(size * 1.1)}px">${words}</span>`;
}
function page(w, h, ground, body, style = '') {
  return `<div class="page g-${ground}" style="width:${w}px;height:${h}px;${style}">${body}</div>`;
}
/** Adorninho's own logo, the one on the console, `wide` pixels across. */
function logo(wide) {
  return `<img src="${url(path.join(ASSETS, 'frame', 'logo.png'))}" width="${wide}" height="${Math.round((wide * 344) / 1278)}" style="display:block">`;
}

/**
 * Where things stand in the tall video, in its 1080 by 1920 pixels. reel.py reads this. The play view is as wide as
 * the screen (four and a half screen pixels to each of the game's, which is how film.cjs films it), Adorninho's logo
 * stands over it and the address under it, and the words lie over its top, where the game has only sky and palms.
 * No buttons. Instagram covers the top 250 and the bottom 340 pixels with its own things, so all of it stands between
 * them. On the closing card the view is smaller, with the game's title over it and where to play under it.
 */
const REEL = {
  size: [1080, 1920],
  view: [0, 400, 1080, 1080],
  logo: [416, 232],
  caption: [0, 350, 1080, 290],
  foot: 1536,
  end: { view: [60, 650, 960, 640], radius: 22, top: 236, pill: [0, 1250, 1080] },
};

/**
 * The same video on a wide screen, 1920 by 1080, for YouTube: the play view in the middle, as tall as the screen,
 * the words large on one line across its top, the logo at the foot of the bar on its left and the address at the foot
 * of the one on its right. No buttons here either. The closing card has a smaller view, beside the title and where to
 * play.
 */
const WIDE = {
  size: [1920, 1080],
  view: [420, 0, 1080, 1080],
  bars: [[0, 412], [1508, 412]],
  caption: [0, 16, 1920, 250],
  foot: 968,
  end: { column: [60, 900], view: [1020, 260, 840, 560], radius: 22, top: 150, pill: [60, 520, 900] },
};

function hole([x, y, w, h]) {
  return `<div class="shot" style="position:absolute;left:${x - 8}px;top:${y - 8}px;width:${w + 16}px;height:${h + 16}px;background:#000"></div>`;
}
function reelGround(ground) {
  const [x, y, w, h] = REEL.view;
  const [wide, top] = REEL.logo;
  return page(1080, 1920, ground, `
    <div style="position:absolute;left:${(1080 - wide) / 2}px;top:${top}px">${logo(wide)}</div>
    <div style="position:absolute;left:${x}px;top:${y - 8}px;width:${w}px;height:${h + 16}px;background:#000;border:solid ${INK};border-width:8px 0"></div>
    <div style="position:absolute;left:0;width:1080px;top:${REEL.foot - 60}px;height:120px;display:grid;place-items:center">${address(46)}</div>
  `, `--sun:${((y + h / 2) / 1920) * 100}%`);
}
/** The words of a scene, on two lines at most. `fit` is how wide they may be: they are made smaller until they are. */
function reelCaption(words) {
  const [, , w, h] = REEL.caption;
  return `<div style="width:${w}px;height:${h}px;display:grid;place-items:center"><h1 class="h" data-fit="1000" style="font-size:98px;max-width:1000px;transform:rotate(-2deg)">${words}</h1></div>`;
}
function reelEnd(reel) {
  const [x, y, w, h] = REEL.end.view;
  return page(1080, 1920, 'midday', `
    <div style="height:${REEL.end.top}px;flex:none"></div>
    ${wordmark(5, reel.lang)}
    ${hole([x, y, w, h])}
    <div style="position:absolute;left:0;right:0;top:${y + h + 110}px;display:grid;justify-items:center;gap:24px">
      <p class="t" style="font-size:44px;color:${CREAM};text-shadow:0 3px 0 ${INK}">${reel.line}</p>
      ${address(58)}
    </div>
  `, `--sun:${((y + h / 2) / 1920) * 100}%`);
}

function wideColumn([left, width], top, body, gap = 0) {
  return `<div style="position:absolute;left:${left}px;width:${width}px;top:${top}px;display:grid;justify-items:center;gap:${gap}px">${body}</div>`;
}
/** The ground of a scene: the place of the play view, edge to edge between two lines of ink, and what stands at the foot of the bars. */
function wideGround(ground) {
  const [x, y, w, h] = WIDE.view;
  const foot = ([left, width], body) => `<div style="position:absolute;left:${left}px;width:${width}px;top:${WIDE.foot - 60}px;height:120px;display:grid;place-items:center">${body}</div>`;
  return page(1920, 1080, ground, `
    <div style="position:absolute;left:${x - 8}px;top:${y}px;width:${w + 16}px;height:${h}px;background:#000;border:solid ${INK};border-width:0 8px"></div>
    ${foot(WIDE.bars[0], logo(350))}
    ${foot(WIDE.bars[1], address(40))}
  `, '--sun:50%');
}
/** The words of a scene, on one line: they lie over the top of the play view and reach into the bars. */
function wideCaption(words) {
  const [, , w, h] = WIDE.caption;
  return `<div style="width:${w}px;height:${h}px;display:grid;place-items:center"><h1 class="h" data-fit="1780" style="font-size:100px;white-space:nowrap;-webkit-text-stroke-width:16px;text-shadow:0 9px 0 ${INK};transform:rotate(-1.5deg)">${words}</h1></div>`;
}
function wideEnd(reel) {
  const [x, y, w, h] = WIDE.end.view;
  return page(1920, 1080, 'midday', `
    ${wideColumn(WIDE.end.column, WIDE.end.top, wordmark(4, reel.lang))}
    ${hole(WIDE.end.view)}
    ${wideColumn(WIDE.end.column, WIDE.end.pill[1] + 170, `<p class="t" style="font-size:40px;color:${CREAM};text-shadow:0 3px 0 ${INK}">${reel.line}</p>${address(54)}`, 26)}
  `, `--sunx:${((x + w / 2) / 1920) * 100}%;--sun:${((y + h / 2) / 1080) * 100}%`);
}

// ---------------------------------------------------------------------------------------------

const JOBS = [];
const add = (file, html, size, clear = false) => JOBS.push({ file, html, size, clear });

// The grounds are every version's, the words are each one's own.
const grounds = new Set(STR.cut.filter((c) => !c.end).map((c) => c.ground));
for (const g of grounds) add(`reel/ground-${g}.png`, reelGround(g), REEL.size);
for (const g of grounds) add(`reel/wide/ground-${g}.png`, wideGround(g), WIDE.size);
for (const [name, reel] of Object.entries(STR.reels)) {
  add(`reel/${name}/end.png`, reelEnd(reel), REEL.size);
  add(`reel/${name}/pill.png`, `<div style="padding:0 0 14px">${pill(reel.pill, 48)}</div>`, null, true);
  for (const [key, words] of Object.entries(reel.captions)) add(`reel/${name}/caption-${key}.png`, reelCaption(words), [REEL.caption[2], REEL.caption[3]], true);
  add(`reel/wide/${name}/end.png`, wideEnd(reel), WIDE.size);
  add(`reel/wide/${name}/pill.png`, `<div style="padding:0 0 14px">${pill(reel.pill, 42)}</div>`, null, true);
  for (const [key, words] of Object.entries(reel.captions)) add(`reel/wide/${name}/caption-${key}.png`, wideCaption(words), [WIDE.caption[2], WIDE.caption[3]], true);
}

(async () => {
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: { width: 1920, height: 1920 }, deviceScaleFactor: 1 });
  let made = 0;
  const sheet = path.join(CACHE, 'page.html');
  for (const job of JOBS) {
    if (ONLY.length && !ONLY.some((o) => job.file.includes(o))) continue;
    const file = path.join(OUT, job.file);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // A page from a file, and not set from here, so that it may read the pictures and fonts on the disk.
    fs.writeFileSync(sheet, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body><div id="it" style="display:inline-block;vertical-align:top">${job.html}</div></body>`);
    await tab.goto(url(sheet), { waitUntil: 'load' });
    await tab.evaluate(() => document.fonts.ready);
    // Words too long for their place are lettered smaller, a step at a time, until they fit it.
    await tab.evaluate(() => {
      for (const el of document.querySelectorAll('[data-fit]')) {
        const most = Number(el.dataset.fit);
        const lines = () => Math.round(el.getBoundingClientRect().height / (parseFloat(getComputedStyle(el).fontSize) * 1.08));
        for (let size = parseFloat(el.style.fontSize); size > 40 && (el.scrollWidth > most || lines() > 2); size -= 2) el.style.fontSize = `${size}px`;
      }
    });
    await tab.locator('#it').screenshot({ path: file, omitBackground: job.clear });
    made++;
  }
  fs.mkdirSync(path.join(OUT, 'reel'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'reel', 'layout.json'), JSON.stringify({ ...REEL, wide: WIDE, cut: STR.cut, reels: Object.fromEntries(Object.entries(STR.reels).map(([name, r]) => [name, { file: r.file, wide: r.wide, lang: r.lang }])) }, null, 2));
  await browser.close();
  console.log(`${made} pictures in ${OUT}`);
})();
