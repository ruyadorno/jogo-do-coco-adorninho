import { SHOWN_ADDRESS } from '../config';
import { THIN_SPACE, splitAccents } from '../game/accents';
import type { TimeOfDay } from '../game/levels';
import { fill, points } from '../game/share';
import { STICKER_COLUMNS, STICKER_SIDE } from '../game/stickers';
import { LANG, STR } from '../strings';

/**
 * The pictures that get shared, painted on a plain canvas so that they can leave the page as a
 * file: the postcard of a run, the card of one sticker, and the key art for the game itself.
 * Pixel art is enlarged by whole numbers; the lettering is the frame's own fonts.
 */
const SIDE = 1080;
const PX = 4; // screen pixels of the card per game pixel
const PAPER = '#f7f1e3';
const INK = '#2a2340';
const FADED = '#8a7f6a';
const RED = '#cf3340';
/** One colour an hour, for the row of crates filled. */
const HOUR: Readonly<Record<TimeOfDay, string>> = { midday: '#2f9fe0', afternoon: '#f0b428', sunset: '#e2386a', night: '#4a3a98', sunrise: '#ff9a3c', morning: '#3fae5a' };
const HOURS = Object.keys(HOUR) as TimeOfDay[];
/** No more crates in the row than this: three days of them. */
const MOST_CRATES = 18;

const images = new Map<string, Promise<HTMLImageElement>>();

function load(path: string): Promise<HTMLImageElement> {
  let wait = images.get(path);
  if (!wait) {
    wait = new Promise((resolve, reject) => {
      const im = new Image();
      im.addEventListener('load', () => resolve(im), { once: true });
      im.addEventListener('error', () => reject(new Error(`no picture at ${path}`)), { once: true });
      im.src = import.meta.env.BASE_URL + path;
    });
    images.set(path, wait);
  }
  return wait;
}

/** The fonts are the frame's and may not have been used yet, so a canvas has to ask for them. */
async function fonts(): Promise<void> {
  try {
    await Promise.all([document.fonts.load('80px Lobster'), document.fonts.load('24px "Press Start 2P"')]);
  } catch {
    // the browser's own letters will do
  }
}

function sheet(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, SIDE, SIDE);
  ctx.strokeStyle = '#e4dac3';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, SIDE - 44, SIDE - 44);
  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx };
}

function script(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.font = `${size}px Lobster, cursive`;
}

function pixel(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.font = `${size}px "Press Start 2P", monospace`;
}

/** How wide `letters` writes a text in the pixel font: a narrow space is half a letter. */
function lettersWidth(ctx: CanvasRenderingContext2D, text: string): number {
  const parts = splitAccents(text).plain.split(THIN_SPACE);
  return parts.reduce((sum, part) => sum + ctx.measureText(part).width, 0) + ((parts.length - 1) * parseFloat(ctx.font)) / 2;
}

/**
 * Writes in the pixel font where `fillText` would, for words that may have an accented capital
 * or a narrow space, neither of which the font draws well (src/game/accents.ts): the capital is
 * written plain and its accent painted above it, in squares the size of the font's own pixels.
 */
function letters(ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void {
  const align = ctx.textAlign;
  const unit = parseFloat(ctx.font) / 8;
  const { plain, accents } = splitAccents(text);
  let at = align === 'center' ? x - lettersWidth(ctx, text) / 2 : align === 'right' ? x - lettersWidth(ctx, text) : x;
  ctx.textAlign = 'left';
  let done = 0;
  for (const part of plain.split(THIN_SPACE)) {
    ctx.fillText(part, at, y);
    for (const accent of accents) {
      if (accent.at < done || accent.at >= done + part.length) continue;
      const ink = ctx.measureText(accent.capital);
      const from = Math.round(-ink.actualBoundingBoxLeft / unit);
      const to = Math.round(ink.actualBoundingBoxRight / unit);
      const left = at + ctx.measureText(part.slice(0, accent.at - done)).width + (from + Math.floor((to - from - accent.rows[0]!.length + 1) / 2)) * unit;
      // A capital is seven of the font's pixels tall, and the accent leaves one of them clear above it.
      const top = y - (8 + accent.rows.length) * unit;
      accent.rows.forEach((row, r) => [...row].forEach((c, i) => c === '#' && ctx.fillRect(Math.round(left + i * unit), Math.round(top + r * unit), Math.ceil(unit), Math.ceil(unit))));
    }
    at += ctx.measureText(part).width + 4 * unit;
    done += part.length + 1;
  }
  ctx.textAlign = align;
}

/** The game's name and its address along the bottom edge of every card. */
function footer(ctx: CanvasRenderingContext2D): void {
  pixel(ctx, 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  letters(ctx, STR.name.toUpperCase(), 60, 1040);
  ctx.textAlign = 'right';
  ctx.fillStyle = FADED;
  ctx.fillText(SHOWN_ADDRESS, SIDE - 60, 1040);
  ctx.textAlign = 'left';
}

/** A postage stamp with teeth all round, and whatever `inside` paints on it. */
function stamp(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, inside: () => void): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = PAPER;
  const tooth = 8;
  for (let i = tooth; i < w; i += tooth * 2) {
    ctx.beginPath();
    ctx.arc(x + i, y, tooth / 2, 0, Math.PI * 2);
    ctx.arc(x + i, y + h, tooth / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = tooth; i < h; i += tooth * 2) {
    ctx.beginPath();
    ctx.arc(x, y + i, tooth / 2, 0, Math.PI * 2);
    ctx.arc(x + w, y + i, tooth / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe3a0';
  ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
  ctx.strokeStyle = '#e0a53a';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
  inside();
}

export interface PostcardRun {
  /** The hour of the level the game ended in: the picture on the card. */
  hour: TimeOfDay;
  name: string;
  score: number;
  /** The level it ended in, and the coconuts it put in crates. */
  level: number;
  coconuts: number;
}

/** The postcard of a run: the hour he got to, who played, the score, and the crates filled on the way. */
export async function paintPostcard(run: PostcardRun): Promise<HTMLCanvasElement> {
  const [photo, coconut] = await Promise.all([load(`assets/share/photo-${run.hour}.png`), load('assets/share/coconut.png'), fonts()]);
  const { canvas, ctx } = sheet();

  const left = 60;
  const top = 60;
  ctx.fillStyle = INK;
  ctx.fillRect(left - 4, top - 4, photo.width * PX + 8, photo.height * PX + 8);
  ctx.drawImage(photo, left, top, photo.width * PX, photo.height * PX);

  script(ctx, 80);
  ctx.fillStyle = RED;
  ctx.fillText(STR.postcard[run.hour], left, 858);

  pixel(ctx, 22);
  ctx.fillStyle = INK;
  letters(ctx, fill(STR.share.card, { level: run.level }), left, 902);
  pixel(ctx, 44);
  letters(ctx, `${run.name} ${points(run.score)}`, left, 958);

  // The crates filled, a day of six hours at a time, each in the colour of its hour.
  const square = 26;
  const filled = Math.max(0, run.level - 1);
  const shown = Math.min(MOST_CRATES, Math.max(HOURS.length, Math.ceil((filled + 1) / HOURS.length) * HOURS.length));
  let x = left;
  for (let i = 0; i < shown; i++) {
    if (i < filled) {
      ctx.fillStyle = HOUR[HOURS[i % HOURS.length]!];
      ctx.fillRect(x, 974, square, square);
    } else {
      ctx.strokeStyle = '#c9bea4';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, 975.5, square - 3, square - 3);
    }
    x += square + ((i + 1) % HOURS.length === 0 ? 22 : 8);
  }
  if (filled > shown) {
    pixel(ctx, 22);
    ctx.fillStyle = INK;
    letters(ctx, `+${filled - shown}`, x, 998);
  }

  stamp(ctx, 836, 790, 184, 216, () => {
    const s = 8;
    ctx.drawImage(coconut, 836 + (184 - coconut.width * s) / 2, 822, coconut.width * s, coconut.height * s);
    pixel(ctx, 24);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(String(run.coconuts), 836 + 92, 974);
    ctx.textAlign = 'left';
  });

  footer(ctx);
  return canvas;
}

/** Breaks a line at spaces so that none is wider than `width`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && lettersWidth(ctx, longer) > width) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export interface StickerCard {
  /** Where the sticker is on the sheet of stickers, counted from 0. */
  index: number;
  name: string;
  how: string;
  count: number;
  total: number;
}

/** One sticker, large, on a page of the album. */
export async function paintStickerCard(card: StickerCard): Promise<HTMLCanvasElement> {
  const [stickers] = await Promise.all([load('assets/sprites/stickers.png'), fonts()]);
  const { canvas, ctx } = sheet();

  // The page of an album: a grid of faint dots.
  ctx.fillStyle = '#e6dcc6';
  for (let y = 60; y < SIDE - 40; y += 40) for (let x = 60; x < SIDE - 40; x += 40) ctx.fillRect(x, y, 4, 4);

  script(ctx, 60);
  ctx.fillStyle = RED;
  ctx.textAlign = 'center';
  ctx.fillText(STR.album.cover, SIDE / 2, 122);

  const s = 16;
  const side = STICKER_SIDE * s;
  const sx = (card.index % STICKER_COLUMNS) * STICKER_SIDE;
  const sy = Math.floor(card.index / STICKER_COLUMNS) * STICKER_SIDE;
  ctx.save();
  ctx.translate(SIDE / 2, 168 + side / 2);
  ctx.rotate(-0.04);
  ctx.fillStyle = 'rgba(42, 35, 64, 0.18)';
  ctx.fillRect(-side / 2 + 10, -side / 2 + 14, side, side);
  ctx.drawImage(stickers, sx, sy, STICKER_SIDE, STICKER_SIDE, -side / 2, -side / 2, side, side);
  ctx.restore();

  script(ctx, 72);
  ctx.fillStyle = INK;
  ctx.fillText(card.name, SIDE / 2, 872);
  pixel(ctx, 20);
  ctx.fillStyle = FADED;
  wrap(ctx, card.how.toUpperCase(), SIDE - 160).forEach((line, i) => letters(ctx, line, SIDE / 2, 920 + i * 32));
  pixel(ctx, 20);
  ctx.fillStyle = RED;
  ctx.fillText(`${card.count}/${card.total}`, SIDE / 2, 996);
  ctx.textAlign = 'left';

  footer(ctx);
  return canvas;
}

/** The whole album on one card: the stickers earned in their places, and a numbered place for each of the rest. */
export async function paintAlbumCard(earned: readonly boolean[]): Promise<HTMLCanvasElement> {
  const [stickers] = await Promise.all([load('assets/sprites/stickers.png'), fonts()]);
  const { canvas, ctx } = sheet();
  script(ctx, 72);
  ctx.fillStyle = RED;
  ctx.textAlign = 'center';
  ctx.fillText(STR.album.cover, SIDE / 2, 124);

  const s = 5;
  const side = STICKER_SIDE * s;
  const gap = 10;
  const left = (SIDE - STICKER_COLUMNS * side - (STICKER_COLUMNS - 1) * gap) / 2;
  earned.forEach((has, i) => {
    const x = left + (i % STICKER_COLUMNS) * (side + gap);
    const y = 166 + Math.floor(i / STICKER_COLUMNS) * (side + gap);
    if (has) {
      ctx.drawImage(stickers, (i % STICKER_COLUMNS) * STICKER_SIDE, Math.floor(i / STICKER_COLUMNS) * STICKER_SIDE, STICKER_SIDE, STICKER_SIDE, x, y, side, side);
      return;
    }
    ctx.strokeStyle = '#cfc4a8';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(x + 8, y + 8, side - 16, side - 16);
    ctx.setLineDash([]);
    pixel(ctx, 30);
    ctx.fillStyle = '#cfc4a8';
    ctx.fillText(String(i + 1), x + side / 2, y + side / 2 + 14);
  });

  pixel(ctx, 30);
  ctx.fillStyle = INK;
  ctx.fillText(`${earned.filter(Boolean).length}/${earned.length}`, SIDE / 2, 1000);
  ctx.textAlign = 'left';
  footer(ctx);
  return canvas;
}

/** The key art, for sharing the game itself. */
export async function paintKeyArt(): Promise<HTMLCanvasElement> {
  const art = await load(LANG === 'en' ? 'assets/share/key-art.png' : `assets/share/key-art-${LANG}.png`);
  const canvas = document.createElement('canvas');
  canvas.width = art.width;
  canvas.height = art.height;
  canvas.getContext('2d')!.drawImage(art, 0, 0);
  return canvas;
}
