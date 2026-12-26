import { describe, expect, it } from 'vitest';
import { type NoteEvent, PITCHED, type Song, noteToFreq, parseMelody } from '../src/audio/notes';
import { BAIAO, BOSSA, BY_HOUR, CIRANDA, COCO, FREVO, THEME, XOTE, quickening, songOf } from '../src/audio/songs';
import { arrange, voice } from '../src/audio/songs/band';
import { drum, lay } from '../src/audio/songs/kit';
import { TIMES } from '../src/game/levels';
import { MUSIC } from '../src/tuning';

describe('notes', () => {
  it('turns note names into frequencies', () => {
    expect(noteToFreq('A4')).toBeCloseTo(440);
    expect(noteToFreq('A3')).toBeCloseTo(220);
    expect(noteToFreq('C4')).toBeCloseTo(261.63, 1);
    expect(noteToFreq('F#4')).toBeCloseTo(noteToFreq('Gb4'));
    expect(() => noteToFreq('H2')).toThrow();
  });

  it('reads holds and rests in a melody', () => {
    const { events, steps } = parseMelody('E4 - - . | G4 G4 . -', 'lead');
    expect(steps).toBe(8);
    expect(events.map((e) => [e.step, e.len])).toEqual([[0, 3], [4, 1], [5, 1]]);
  });
});

describe('a bar of rhythm', () => {
  it('puts each character of a pattern on its sixteenth', () => {
    const events: NoteEvent[] = [];
    lay(events, 2, 'k... s.ss k.k. B...', { k: drum('kick'), s: drum('snare', 0.5), B: [drum('kick'), drum('crash')] });
    expect(events.filter((e) => e.voice === 'kick').map((e) => e.step)).toEqual([32, 40, 42, 44]);
    expect(events.filter((e) => e.voice === 'snare').map((e) => [e.step, e.vel])).toEqual([[36, 0.5], [38, 0.5], [39, 0.5]]);
    expect(events.filter((e) => e.step === 44).map((e) => e.voice)).toEqual(['kick', 'crash']);
  });

  it('refuses a bar of the wrong length or a hit it does not know', () => {
    expect(() => lay([], 0, 'k...', { k: drum('kick') })).toThrow();
    expect(() => lay([], 0, 'k... s... k... s...', { k: drum('kick') })).toThrow();
  });
});

describe('the band', () => {
  it('finds the notes of a chord: the bass low, three notes for the strum above it', () => {
    const c = voice('C');
    expect(c.root).toBeCloseTo(noteToFreq('C3'));
    expect(c.lean).toBeCloseTo(noteToFreq('G2'));
    expect(c.strum.map((f) => Math.round(f))).toEqual(['C4', 'E4', 'G4'].map((n) => Math.round(noteToFreq(n))));
    // Under a slash chord the bass takes the note it is given and leans back on the root.
    expect(voice('C/G').root).toBeCloseTo(noteToFreq('G2'));
    expect(voice('C/G').lean).toBeCloseTo(noteToFreq('C3'));
    // A seventh chord strums its third, fifth and seventh, and leaves the root to the bass.
    expect(voice('A7').strum.map((f) => Math.round(f))).toEqual(['A3', 'C#4', 'E4', 'G4'].slice(1).map((n) => Math.round(noteToFreq(n))));
    expect(voice('D', 2).root).toBeCloseTo(voice('E').root);
    expect(() => voice('Hm')).toThrow();
  });

  it('plays a tune from its melody, its chords and its groove', () => {
    const song = arrange({
      name: 'test',
      bpm: 120,
      lead: 'C5 - - -  E5 - - -  G5 - - -  . . . .',
      chart: 'C G7+C',
      kit: { k: drum('kick') },
      groove: () => ({ bass: 'S... G..n', strum: 'x... ....', drums: ['k... k...'] }),
    });
    expect(song.steps).toBe(16);
    const bass = song.events.filter((e) => e.voice === 'bass').map((e) => [e.step, Math.round(e.freq!)]);
    // Root and fifth of C, then a half step under G; G, then C for the second beat it shares, and back.
    expect(bass).toEqual([
      [0, Math.round(noteToFreq('C3'))],
      [4, Math.round(noteToFreq('G2'))],
      [7, Math.round(noteToFreq('F#2'))],
      [8, Math.round(noteToFreq('G2'))],
      [12, Math.round(noteToFreq('G2'))],
      [15, Math.round(noteToFreq('G2'))],
    ]);
    expect(song.events.filter((e) => e.voice === 'kick').map((e) => e.step)).toEqual([0, 4, 8, 12]);
    expect(song.events.filter((e) => e.voice === 'chord')).toHaveLength(6);
  });
});

const HOURS: Array<[string, Song]> = TIMES.map((time) => [time, BY_HOUR[time]]);
const ALL: Array<[string, Song]> = [['title', THEME], ...HOURS];

describe.each(ALL)('the song of the %s', (_name, song) => {
  it('is made of full bars', () => {
    expect(song.steps % 16).toBe(0);
  });

  it('keeps every note inside the loop and in a sane range', () => {
    for (const e of song.events) {
      expect(e.step).toBeGreaterThanOrEqual(0);
      expect(e.step).toBeLessThan(song.steps);
      expect(e.freq !== undefined).toBe(PITCHED.has(e.voice));
      if (e.freq !== undefined) {
        expect(e.freq).toBeGreaterThan(60);
        // The tune may touch the A two octaves over the middle one, at the top of a phrase, and nothing goes higher.
        expect(e.freq).toBeLessThan(1800);
      }
      if (e.vel !== undefined) {
        expect(e.vel).toBeGreaterThan(0);
        expect(e.vel).toBeLessThanOrEqual(2);
      }
    }
    const lead = song.events.filter((e) => e.voice === 'lead');
    expect(Math.max(...lead.map((e) => e.step + e.len))).toBeLessThanOrEqual(song.steps);
    expect(lead.filter((e) => e.freq! > 1400).length / lead.length).toBeLessThan(0.05);
  });

  it('has the bass on the first beat of every bar, and is never long without its tune', () => {
    for (let bar = 0; bar < song.steps / 16; bar++) expect(song.events.some((e) => e.step === bar * 16 && e.voice === 'bass'), `bar ${bar}`).toBe(true);
    const sung = new Set(song.events.filter((e) => e.voice === 'lead').map((e) => Math.floor(e.step / 32)));
    for (let pair = 0; pair < song.steps / 32; pair++) expect(sung.has(pair), `bars ${pair * 2} and ${pair * 2 + 1}`).toBe(true);
  });
});

describe('the music of the day', () => {
  it('has a tune for each of the six hours, each under a name of its own', () => {
    expect(TIMES.map((time) => BY_HOUR[time])).toEqual([COCO, XOTE, BOSSA, CIRANDA, BAIAO, FREVO]);
    // The player tells songs apart by name: two with the same one would never change over.
    expect(new Set(ALL.map(([, song]) => song.name)).size).toBe(7);
  });

  it.each(HOURS)('the %s plays forty-eight bars, a minute and a half or so, before it comes round', (_time, song) => {
    expect(song.steps).toBe(48 * 16);
    const seconds = (song.steps / 4 / song.bpm) * 60;
    expect(seconds).toBeGreaterThan(75);
    expect(seconds).toBeLessThan(120);
  });

  it('does not say the same eight bars more than three times in a loop', () => {
    for (const [time, song] of HOURS) {
      const parts = new Map<string, number>();
      for (let part = 0; part < 6; part++) {
        const said = song.events.filter((e) => e.voice === 'lead' && Math.floor(e.step / 128) === part).map((e) => `${e.step % 128}:${Math.round(e.freq!)}:${e.len}`).join(' ');
        parts.set(said, (parts.get(said) ?? 0) + 1);
      }
      expect(Math.max(...parts.values()), time).toBeLessThanOrEqual(3);
      expect(parts.size, time).toBeGreaterThanOrEqual(3);
    }
  });

  it('is the hour\'s own tune the first day, and the same notes faster each day the hour comes back', () => {
    for (const time of TIMES) {
      expect(songOf(time, 0)).toBe(BY_HOUR[time]);
      const second = songOf(time, 1);
      const third = songOf(time, 2);
      expect(second.events).toBe(BY_HOUR[time].events);
      expect(second.bpm).toBeGreaterThan(BY_HOUR[time].bpm);
      expect(third.bpm).toBeGreaterThan(second.bpm);
      expect(new Set([BY_HOUR[time].name, second.name, third.name]).size).toBe(3);
      // The same day asks for the same song, so the player goes on with it and does not begin it again.
      expect(songOf(time, 1)).toBe(second);
    }
  });

  it('stops getting faster before it stops being music', () => {
    expect(quickening(0)).toBe(1);
    expect(quickening(1)).toBeCloseTo(1 + MUSIC.faster);
    expect(quickening(100)).toBe(MUSIC.most);
    expect(songOf('morning', 100)).toBe(songOf('morning', 500));
    expect(songOf('morning', 100).bpm).toBeLessThan(210);
  });

  it('brings the instruments of each rhythm', () => {
    const voices = (song: Song) => new Set(song.events.map((e) => e.voice));
    for (const v of ['ganza', 'tamborim', 'agogo'] as const) expect(voices(COCO).has(v)).toBe(true);
    for (const song of [XOTE, BAIAO]) expect(voices(song).has('triangle')).toBe(true);
    for (const v of ['snare', 'tom', 'crash'] as const) expect(voices(BOSSA).has(v), v).toBe(false);
    for (const v of ['tom', 'ganza'] as const) expect(voices(CIRANDA).has(v)).toBe(true);
    for (const v of ['snare', 'crash'] as const) expect(voices(FREVO).has(v)).toBe(true);
    for (const v of ['tamborim', 'agogo'] as const) expect(voices(THEME).has(v)).toBe(true);
  });

  it('plays the night slowest and the morning fastest', () => {
    const bpm = HOURS.map(([, song]) => song.bpm);
    expect(Math.min(...bpm)).toBe(CIRANDA.bpm);
    expect(Math.max(...bpm)).toBe(FREVO.bpm);
  });
});
