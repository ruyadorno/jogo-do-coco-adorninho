import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LANGS } from '../src/game/lang';
import { STICKERS } from '../src/game/stickers';
import { LANG, STR, WORDS } from '../src/strings';
import type { Words } from '../src/strings';

type Font = 'arcade' | 'tiny';

/** How wide each letter of a pixel font is, from the font's own file. */
function advances(font: Font): Map<string, number> {
  const xml = readFileSync(new URL(`../public/assets/fonts/${font}.xml`, import.meta.url), 'utf8');
  return new Map([...xml.matchAll(/<char id="(\d+)"[^>]*xadvance="(\d+)"/g)].map((m) => [String.fromCodePoint(Number(m[1])), Number(m[2])]));
}
const WIDTHS: Record<Font, Map<string, number>> = { arcade: advances('arcade'), tiny: advances('tiny') };

/** The widest line of a text, in game pixels. A letter the font does not have is as wide as the view. */
function width(text: string, font: Font): number {
  return Math.max(...text.split('\n').map((line) => [...line].reduce((sum, ch) => sum + (WIDTHS[font].get(ch) ?? 240), 0)));
}

/** Every string of a language, with the path of keys that leads to it. */
function leaves(words: unknown, path = ''): Array<[string, string]> {
  if (typeof words === 'string') return [[path, words]];
  return Object.entries(words as Record<string, unknown>).flatMap(([key, value]) => leaves(value, path ? `${path}.${key}` : key));
}

/** The blanks of a text, whatever order its language puts them in. */
const blanks = (s: string): Set<string> => new Set(s.match(/\{\w+\}/g));

/** What goes on the pixel fonts and how much room it has, in game pixels: the view is 240 wide. */
function fits(w: Words): Array<[what: string, text: string, font: Font, room: number]> {
  const centred = 232;
  const album = `${w.title.album} ${STICKERS.length}/${STICKERS.length}`;
  const legend = (...parts: string[]): string => parts.join('');
  const most = `9${w.thousands}999${w.thousands}999`;
  return [
    // The title's menu is a panel 132 wide with the words 22 in from its edge.
    ...[w.title.play, w.title.resume, w.title.newGame, w.title.story, w.title.tips, w.title.scores, album, w.title.share].map((t): [string, string, Font, number] => ['title menu', t, 'arcade', 106]),
    // A row of hints along the bottom: the chips and gaps take about 60 of the 240.
    ['legend', legend(w.title.choose, w.title.ok), 'tiny', 180],
    ['legend', legend(w.story.skip, w.story.next), 'tiny', 180],
    ['legend', w.over.next, 'tiny', 180],
    ['legend', legend(w.scores.share, w.scores.back), 'tiny', 180],
    ['legend', legend(w.album.choose, w.album.ok), 'tiny', 180],
    ['legend', legend(w.album.show, w.album.ok), 'tiny', 180],
    ['legend', legend(w.initials.letter, w.initials.ok), 'tiny', 180],
    // The tips have three hints in their row: the chips and gaps take about 55 of the 240.
    ['legend', legend(w.tips.next, w.tips.prev, w.tips.back), 'tiny', 175],
    // A tip's name stands in its panel with the number of its page before it.
    ...Object.values(w.tips.pages).map((t): [string, string, Font, number] => ['tip name', `8/8 ${t.name}`, 'arcade', 226]),
    ...Object.values(w.tips.pages).map((t): [string, string, Font, number] => ['tip', t.how, 'tiny', 226]),
    ...[...w.story.captions, ...w.over.captions].map((t): [string, string, Font, number] => ['caption', t, 'arcade', centred]),
    // What a level says as it begins and as it ends, one line under the other in the middle of the view.
    ...[w.game.level.replace('{n}', '999'), ...Object.values(w.game.hours), w.game.clear, w.game.bonus.replace('{points}', most), w.game.gameOver, w.game.extraLife].map((t): [string, string, Font, number] => ['banner', t, 'arcade', centred]),
    ['banner', w.game.clean, 'tiny', centred],
    ...Object.values(w.game.hints).map((t): [string, string, Font, number] => ['hint', t, 'tiny', centred]),
    // What Action does now, beside its chip at the foot of the view, left of the crate's count.
    ...Object.values(w.game.action).map((t): [string, string, Font, number] => ['action', t, 'tiny', 60]),
    ...[w.initials.title, `${w.initials.score} 000000`, w.scores.title, w.scores.empty].map((t): [string, string, Font, number] => ['heading', t, 'arcade', centred]),
    ['album', `${w.album.title} ${STICKERS.length}/${STICKERS.length}`, 'arcade', centred],
    // Under the album: SHARE on the left and BACK on the right of 216 pixels.
    ['album', w.title.share + w.album.back, 'arcade', 200],
    ['album', w.album.secretHow, 'tiny', 216],
    ['dare', w.dare.open.replace('{name}', 'WWW').replace('{score}', most), 'tiny', centred],
    ['dare', w.dare.beaten.replace('{name}', 'WWW'), 'tiny', centred],
    ...STICKERS.map((s): [string, string, Font, number] => [`sticker ${s.id}`, w.stickers[s.id].name.toUpperCase(), 'arcade', centred]),
    // How a sticker is earned is one line of the 216 there are: a second one would run into SHARE and BACK.
    ...STICKERS.map((s): [string, string, Font, number] => [`sticker ${s.id}`, w.stickers[s.id].how.toUpperCase(), 'tiny', 214]),
    // A new sticker's notice: the name beside its picture.
    ...STICKERS.map((s): [string, string, Font, number] => [`notice ${s.id}`, w.stickers[s.id].name.toUpperCase(), 'tiny', 190]),
    ['notice', w.album.got, 'tiny', 190],
  ];
}

describe('the words of the game', () => {
  it('are English away from a browser', () => {
    expect(LANG).toBe('en');
    expect(STR).toBe(WORDS.en);
  });

  it.each(LANGS)('%s has every text of the English, with the same blanks to fill in', (lang) => {
    const english = leaves(WORDS.en);
    const other = new Map(leaves(WORDS[lang]));
    expect([...other.keys()]).toEqual(english.map(([path]) => path));
    for (const [path, text] of english) {
      expect(other.get(path)!.length, path).toBeGreaterThan(0);
      expect(blanks(other.get(path)!), path).toEqual(blanks(text));
    }
    expect(WORDS[lang].months).toHaveLength(12);
  });

  it.each(LANGS)('%s uses only letters the pixel fonts have', (lang) => {
    for (const [path, text] of leaves(WORDS[lang])) {
      for (const ch of text.replace(/\n/g, '') + text.toUpperCase().replace(/\n/g, '')) {
        expect(WIDTHS.arcade.has(ch) && WIDTHS.tiny.has(ch), `"${ch}" in ${path}`).toBe(true);
      }
    }
  });

  it.each(LANGS)('%s fits where it is written', (lang) => {
    for (const [what, text, font, room] of fits(WORDS[lang])) expect(width(text, font), `${what}: "${text}"`).toBeLessThanOrEqual(room);
  });

  it.each(LANGS)('%s says a tip in three lines at most', (lang) => {
    for (const [id, tip] of Object.entries(WORDS[lang].tips.pages)) expect(tip.how.split('\n').length, id).toBeLessThanOrEqual(3);
  });

  it('keeps the print of the game\'s world in Portuguese, whatever the language', () => {
    for (const lang of LANGS) {
      expect(WORDS[lang].postcard).toEqual(WORDS.en.postcard);
      expect(WORDS[lang].album.cover).toBe(WORDS.en.album.cover);
      for (const id of ['moon', 'juggler', 'dive', 'gold', 'ice', 'caramelo', 'hundred', 'thread'] as const) expect(WORDS[lang].stickers[id].name).toBe(WORDS.en.stickers[id].name);
    }
  });

  it('says lives, and never chances', () => {
    for (const lang of LANGS) for (const [path, text] of leaves(WORDS[lang])) expect(text, path).not.toMatch(/\bchances?\b/i);
    expect(LANGS.map((l) => WORDS[l].hud.lives)).toEqual(['LIVES', 'VIDAS', 'VIES']);
  });

  it('has the name Ruy gave the game in each language', () => {
    expect(LANGS.map((l) => WORDS[l].name)).toEqual(["Adorninho's Coconut Game 2", 'Adorninho e o Jogo do Coco', 'Adorninho et le Jeu de la Noix de Coco']);
  });

  it('calls each language by its own name, and tells a page which one it is', () => {
    expect(LANGS.map((l) => WORDS[l].language)).toEqual(['ENGLISH', 'PORTUGUÊS', 'FRANÇAIS']);
    expect(LANGS.map((l) => WORDS[l].html)).toEqual(['en', 'pt-BR', 'fr']);
  });
});
