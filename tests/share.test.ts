import { describe, expect, it } from 'vitest';
import { GAME_URL } from '../src/config';
import { cratesFilled, dareUrl, gameText, parseDare, placeOf, points, progressRow, runText, stickerText } from '../src/game/share';

const run = (level: number) => ({ name: 'RUY', score: 48200, level, coconuts: 77 });

describe('a shared run', () => {
  it('counts the crates filled before the level it ended in', () => {
    expect(cratesFilled(run(1))).toBe(0);
    expect(cratesFilled(run(5))).toBe(4);
  });

  it('has the picture of the hour it ended in, whatever the day', () => {
    expect(placeOf(run(1))).toBe('midday');
    expect(placeOf(run(3))).toBe('sunset');
    expect(placeOf(run(4))).toBe('night');
    expect(placeOf(run(6))).toBe('morning');
    expect(placeOf(run(7))).toBe('midday');
    expect(placeOf(run(10))).toBe('night');
  });

  it('shows the crates as a row of coconuts that ends in the hour, and says the rest of a long one in numbers', () => {
    expect(progressRow(run(1))).toBe('☀️');
    expect(progressRow(run(4))).toBe('🥥🥥🥥🌕');
    expect(progressRow(run(15))).toBe(`${'🥥'.repeat(12)}+2🌇`);
  });

  it('writes points the same on every device', () => {
    expect(points(48200)).toBe('48,200');
    expect(points(999)).toBe('999');
    expect(points(1234567, '.')).toBe('1.234.567');
    expect(points(-5)).toBe('0');
  });

  it('says how far it got, and dares whoever reads it with a link to the game', () => {
    const text = runText(run(4), GAME_URL);
    expect(text).toContain('Level 4, full moon: 48,200 points, 77 🥥');
    expect(text).toContain(`Beat me: ${GAME_URL}?beat=48200&by=RUY`);
    expect(text.split('\n')[1]).toBe(progressRow(run(4)));
  });

  it('says so when it beat the friend whose link brought it', () => {
    expect(runText(run(4), GAME_URL, { name: 'ANA', score: 30000 })).toContain('I beat ANA! Your turn:');
  });

  it('shares the game itself and a sticker with a link each', () => {
    expect(gameText(GAME_URL)).toMatch(new RegExp(`${GAME_URL}$`));
    expect(stickerText('Peixinho', 3, 20, `${GAME_URL}s/dive/`)).toBe(`I got the "Peixinho" sticker in Adorninho's Coconut Game 2 (3 of 20). Play free: ${GAME_URL}s/dive/`);
  });
});

describe('a dare in a link', () => {
  it('goes into the address and comes back out of it', () => {
    const url = dareUrl(GAME_URL, { name: 'RUY', score: 48200 });
    expect(url).toBe(`${GAME_URL}?beat=48200&by=RUY`);
    expect(parseDare(new URL(url).search)).toEqual({ name: 'RUY', score: 48200 });
  });

  it('is nothing when the address was typed by somebody with ideas', () => {
    for (const search of ['', '?beat=10', '?by=RUY', '?beat=abc&by=RUY', '?beat=10&by=ruy', '?beat=10&by=RUYA', '?beat=0&by=RUY', '?beat=99999999&by=RUY', '?beat=-5&by=RUY', '?beat=10&by=<b>']) {
      expect(parseDare(search), search).toBeUndefined();
    }
  });
});
