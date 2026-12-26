import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNTER, GAME_URL } from '../src/config';
import { LANGS } from '../src/game/lang';
import { NO_STATS, type SimEvent, type Stats } from '../src/game/sim';
import { stickerPageHtml, stickerPageUrl, stickerPages } from '../src/game/stickerPage';
import { STICKERS, type Seen, cleanAlbum, countStickers, forEvent, isSecret, paste } from '../src/game/stickers';
import { STR, WORDS } from '../src/strings';
import { STICKER } from '../src/tuning';

/** A moment of a game about which nothing earns a sticker. */
const seen = (over: Partial<Seen> = {}, stats: Partial<Stats> = {}): Seen => ({ score: 1200, lives: 3, time: 'midday', ...over, stats: { ...NO_STATS, delivered: 5, ...stats } });
const clear = (level: number, clean = false): SimEvent => ({ type: 'clear', level, bonus: 1000 * level, clean });
const unload = (armful: number, kind: 'green' | 'gold' | 'dry' = 'green'): SimEvent => ({ type: 'unload', kind, points: 100, crate: 3, armful });

describe('the sticker album', () => {
  it('has twenty stickers, each with a name and a way to earn it', () => {
    expect(STICKERS).toHaveLength(20);
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(20);
    for (const s of STICKERS) {
      expect(STR.stickers[s.id].name.length).toBeGreaterThan(0);
      expect(STR.stickers[s.id].how.length).toBeGreaterThan(0);
    }
    expect(STICKERS.filter((s) => isSecret(s.id)).map((s) => s.id)).toEqual(['bonk', 'sunk', 'boy', 'thread']);
  });

  it('is in the same order as the sheet of pictures', () => {
    const tool = readFileSync('tools/art/build_extras.py', 'utf8');
    const order = /ORDER = \[([^\]]+)\]/.exec(tool)?.[1]?.match(/'([a-z]+)'/g)?.map((s) => s.slice(1, -1));
    expect(order).toEqual(STICKERS.map((s) => s.id));
  });

  it('gives the journey its stickers: the first crate, the full moon, a whole day and two', () => {
    expect(forEvent(clear(1), seen())).toEqual(['first']);
    expect(forEvent(clear(4), seen({ time: 'night' }))).toEqual(['first', 'moon']);
    expect(forEvent(clear(STICKER.day), seen({ time: 'morning' }))).toEqual(['first', 'day']);
    expect(forEvent(clear(STICKER.week), seen({ time: 'morning' }))).toEqual(['first', 'day', 'two']);
  });

  it('knows a crate filled with no life lost, and one filled on the last life', () => {
    expect(forEvent(clear(2, true), seen())).toEqual(['first', 'clean']);
    expect(forEvent(clear(2), seen({ lives: 1 }))).toEqual(['first', 'thread']);
  });

  it('knows the armful of seven, the golden one and the hundredth coconut', () => {
    expect(forEvent(unload(6), seen())).toEqual([]);
    expect(forEvent(unload(7), seen())).toEqual(['seven']);
    expect(forEvent(unload(1, 'gold'), seen())).toEqual(['gold']);
    expect(forEvent(unload(1), seen({}, { delivered: 100 }))).toEqual(['hundred']);
  });

  it('tells a hit in the air from a thief hit, and five in a row from one', () => {
    const hit = (combo: number, thief?: 'gull' | 'crab'): SimEvent => ({ type: 'hit', x: 0, y: 0, points: 25, combo, thief });
    expect(forEvent(hit(1), seen())).toEqual(['hit']);
    expect(forEvent(hit(STICKER.juggle), seen())).toEqual(['hit', 'juggler']);
    expect(forEvent(hit(0, 'gull'), seen())).toEqual(['gull']);
    expect(forEvent(hit(0, 'crab'), seen())).toEqual(['crab']);
    expect(forEvent({ type: 'crabDrop', scared: true, points: 50, x: 0 }, seen())).toEqual(['crab']);
    expect(forEvent({ type: 'crabDrop', scared: false, points: 0, x: 0 }, seen())).toEqual([]);
  });

  it('knows a catch with a dive, a cold coconut and what Caramelo saved', () => {
    const caught = (dive: boolean): SimEvent => ({ type: 'catch', kind: 'green', load: 1, dive, x: 0, y: 0 });
    expect(forEvent(caught(false), seen())).toEqual([]);
    expect(forEvent(caught(true), seen())).toEqual(['dive']);
    expect(forEvent({ type: 'ice', life: true, x: 0, y: 0, points: 0 }, seen())).toEqual(['ice']);
    expect(forEvent({ type: 'dogDeliver', points: 100, crate: 4 }, seen())).toEqual(['caramelo']);
  });

  it('knows the secrets', () => {
    expect(forEvent({ type: 'bonk', x: 0, y: 0 }, seen())).toEqual(['bonk']);
    expect(forEvent({ type: 'boyAway', got: 2 }, seen())).toEqual([]);
    expect(forEvent({ type: 'boyAway', got: 3 }, seen())).toEqual(['boy']);
    expect(forEvent({ type: 'over' }, seen())).toEqual([]);
    expect(forEvent({ type: 'over' }, seen({}, { delivered: 0 }))).toEqual(['sunk']);
  });

  it('gives six figures whatever happens once the score is there', () => {
    expect(forEvent({ type: 'throw', kind: 'green' }, seen({ score: STICKER.figures - 1 }))).toEqual([]);
    expect(forEvent({ type: 'throw', kind: 'green' }, seen({ score: STICKER.figures }))).toEqual(['figures']);
  });

  it('pastes a sticker once and keeps the day of the first time', () => {
    const one = paste({}, ['hit', 'first'], '2026-01-02');
    expect(one.fresh).toEqual(['first', 'hit']);
    const two = paste(one.album, ['hit', 'gold'], '2026-03-04');
    expect(two.fresh).toEqual(['gold']);
    expect(two.album).toEqual({ first: '2026-01-02', hit: '2026-01-02', gold: '2026-03-04' });
    expect(countStickers(two.album)).toBe(3);
    expect(paste(two.album, ['gold'], '2026-05-06').album).toBe(two.album);
  });

  it('reads whatever storage holds without trusting it', () => {
    expect(cleanAlbum(null)).toEqual({});
    expect(cleanAlbum('first')).toEqual({});
    expect(cleanAlbum({ first: '2026-01-02', nonsense: '2026-01-02', hit: 7 })).toEqual({ first: '2026-01-02' });
  });
});

describe('the page of a sticker', () => {
  it('shows its own picture to a link preview, from ruyadorno.com', () => {
    const html = stickerPageHtml('bonk');
    expect(stickerPageUrl('bonk')).toBe(`${GAME_URL}s/bonk/`);
    expect(html).toContain(`<meta property="og:image" content="${GAME_URL}assets/share/sticker-bonk.png" />`);
    expect(html).toContain(`<meta property="og:url" content="${GAME_URL}s/bonk/" />`);
    expect(html).toContain('href="../../"');
    const addresses = html.match(/https?:\/\/[^"'\s<]+/g) ?? [];
    // The one address that is not the game's own is the visit counter's.
    expect(addresses.filter((a) => !a.startsWith('https://ruyadorno.com/'))).toEqual(COUNTER ? [COUNTER] : []);
  });

  it('keeps a secret sticker secret, and tells how the others are earned', () => {
    expect(stickerPageHtml('bonk')).not.toContain(STR.stickers.bonk.how);
    expect(stickerPageHtml('clean')).toContain(STR.stickers.clean.how.replace(/&/g, '&amp;'));
  });

  it('counts its own opening only when there is a counter', () => {
    expect(stickerPageHtml('hit', '')).not.toContain('<script>');
    const counted = stickerPageHtml('hit', 'https://example.goatcounter.com/count');
    expect(counted).toContain('"https://example.goatcounter.com/count"');
    expect(counted).toContain('"ruyadorno.com"');
    expect(counted).toContain('encodeURIComponent(location.host + location.pathname)');
  });

  it('escapes what it writes into the page', () => {
    for (const s of STICKERS) expect(stickerPageHtml(s.id)).not.toMatch(/content="[^"]*<[^"]*"/);
  });

  it('has a page in Portuguese a folder further down, with its own picture', () => {
    const html = stickerPageHtml('clean', '', 'pt');
    expect(stickerPageUrl('clean', 'pt')).toBe(`${GAME_URL}s/clean/pt/`);
    expect(html).toContain('<html lang="pt-BR">');
    expect(html).toContain(`<meta property="og:image" content="${GAME_URL}assets/share/sticker-clean-pt.png" />`);
    expect(html).toContain(`<meta property="og:url" content="${GAME_URL}s/clean/pt/" />`);
    expect(html).toContain('href="../../../"');
    expect(html).toContain(WORDS.pt.stickers.clean.how);
    expect(html).not.toContain(WORDS.en.stickers.clean.how);
    // A secret stays one in every language.
    expect(stickerPageHtml('bonk', '', 'pt')).not.toContain(WORDS.pt.stickers.bonk.how);
    // Each page names the other, for whoever reads the other language.
    expect(stickerPageHtml('clean', '')).toContain(`hreflang="pt-BR" href="${GAME_URL}s/clean/pt/"`);
    const files = stickerPages().map((p) => p.file);
    expect(files).toHaveLength(STICKERS.length * LANGS.length);
    expect(files).toContain('s/clean/index.html');
    expect(files).toContain('s/clean/pt/index.html');
  });

  it('has a page in French the same way', () => {
    const html = stickerPageHtml('clean', '', 'fr');
    expect(stickerPageUrl('clean', 'fr')).toBe(`${GAME_URL}s/clean/fr/`);
    expect(html).toContain('<html lang="fr">');
    expect(html).toContain(`<meta property="og:image" content="${GAME_URL}assets/share/sticker-clean-fr.png" />`);
    expect(html).toContain(WORDS.fr.stickers.clean.how);
    expect(stickerPageHtml('bonk', '', 'fr')).not.toContain(WORDS.fr.stickers.bonk.how);
    expect(stickerPageHtml('clean', '', 'pt')).toContain(`hreflang="fr" href="${GAME_URL}s/clean/fr/"`);
    expect(stickerPages().map((p) => p.file)).toContain('s/clean/fr/index.html');
  });
});
