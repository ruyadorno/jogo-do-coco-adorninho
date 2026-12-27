import { Kept } from '../game/kept';
import { SOUND } from '../tuning';
import { audio } from './engine';
import { noteToFreq } from './notes';

/** Sound effects, all synthesized on the spot: square and triangle waves and a little noise. */
interface Tone {
  type?: OscillatorType;
  /** Hz at the start and, if it slides, at the end. */
  from: number;
  to?: number;
  /** Seconds after the effect starts. */
  at?: number;
  dur: number;
  gain?: number;
}

interface Hiss {
  at?: number;
  dur: number;
  gain?: number;
  /** Filter frequency at the start and end. */
  from: number;
  to?: number;
  kind?: BiquadFilterType;
}

function tone(t: Tone): void {
  const ctx = audio.ctx!;
  const start = ctx.currentTime + (t.at ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = t.type ?? 'square';
  osc.frequency.setValueAtTime(t.from, start);
  if (t.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, t.to), start + t.dur);
  const peak = t.gain ?? 0.3;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(peak, start + 0.005);
  g.gain.setValueAtTime(peak, start + t.dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, start + t.dur);
  osc.connect(g).connect(audio.sfxBus!);
  osc.start(start);
  osc.stop(start + t.dur + 0.02);
}

function hiss(h: Hiss): void {
  const ctx = audio.ctx!;
  const start = ctx.currentTime + (h.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = audio.noiseBuffer();
  const f = ctx.createBiquadFilter();
  f.type = h.kind ?? 'bandpass';
  f.frequency.setValueAtTime(h.from, start);
  if (h.to !== undefined) f.frequency.exponentialRampToValueAtTime(h.to, start + h.dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(h.gain ?? 0.3, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + h.dur);
  src.connect(f).connect(g).connect(audio.sfxBus!);
  src.start(start, Math.random() * 0.5, h.dur + 0.02);
}

/** A run of notes, one after another. */
function tune(notes: string[], each: number, opts: Partial<Tone> = {}): void {
  notes.forEach((n, i) => tone({ from: noteToFreq(n), dur: each * 1.6, gain: 0.22, ...opts, at: (opts.at ?? 0) + i * each }));
}

/** The notes a count climbs: five to the octave, so that any run of them is a tune. */
const CLIMB = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6'];
const climb = (n: number): number => noteToFreq(CLIMB[Math.max(0, Math.min(CLIMB.length - 1, Math.floor(n)))]!);

/** A bark: a short rough note that falls, with breath in it. */
function bark(at = 0, pitch = 1): void {
  tone({ type: 'sawtooth', from: 420 * pitch, to: 210 * pitch, dur: 0.08, gain: 0.2, at });
  hiss({ from: 1400, to: 600, dur: 0.07, gain: 0.2, at });
}

/** A gull's cry: a thin note that bends up and down again. */
function cry(at = 0, pitch = 1, gain = 0.12): void {
  tone({ type: 'sawtooth', from: 900 * pitch, to: 1500 * pitch, dur: 0.08, gain, at });
  tone({ type: 'sawtooth', from: 1500 * pitch, to: 800 * pitch, dur: 0.16, gain, at: at + 0.08 });
}

/** A crab's claws: dry clicks. */
function clicks(n: number, each = 0.06, from = 2200): void {
  for (let i = 0; i < n; i++) tone({ from: from - i * 120, dur: 0.02, gain: 0.12, at: i * each });
}

/** Every effect. `n` is a count some of them climb with: how many he holds, which of an armful, which hit in a row. */
const EFFECTS = {
  // A coconut lets go of the palm, and lands in his arms: higher the more he holds.
  drop: (_n = 0) => tone({ type: 'triangle', from: 880, to: 620, dur: 0.05, gain: 0.07 }),
  catch: (n = 0) => {
    tone({ type: 'triangle', from: climb(n - 1) * 0.5, to: climb(n - 1), dur: 0.07, gain: 0.22 });
    hiss({ from: 700, to: 200, dur: 0.05, gain: 0.16, kind: 'lowpass' });
  },
  gold: (n = 0) => {
    tone({ type: 'triangle', from: climb(n - 1) * 0.5, to: climb(n - 1), dur: 0.07, gain: 0.2 });
    tune(['E6', 'B6', 'E7'], 0.05, { type: 'triangle', gain: 0.16, at: 0.05 });
  },
  // One too many: it knocks on the top of the tower.
  bonk: (_n = 0) => {
    tone({ from: 260, to: 120, dur: 0.12, gain: 0.22 });
    hiss({ from: 900, to: 300, dur: 0.08, gain: 0.2, kind: 'lowpass' });
  },
  wobble: (_n = 0) => {
    tone({ type: 'triangle', from: 620, to: 380, dur: 0.1, gain: 0.18 });
    tone({ type: 'triangle', from: 560, to: 300, dur: 0.12, gain: 0.16, at: 0.1 });
  },
  // On the sand: the shell splits, and a life goes with it.
  crack: (_n = 0) => {
    hiss({ from: 3400, to: 500, dur: 0.14, gain: 0.4 });
    tone({ type: 'sawtooth', from: 200, to: 60, dur: 0.3, gain: 0.24 });
    tone({ type: 'triangle', from: 440, to: 220, dur: 0.24, gain: 0.16, at: 0.12 });
  },
  melt: (_n = 0) => {
    hiss({ from: 2600, to: 700, dur: 0.2, gain: 0.26, kind: 'lowpass' });
    tone({ type: 'sine', from: 700, to: 1200, dur: 0.07, gain: 0.1, at: 0.05 });
  },
  throw: (_n = 0) => {
    hiss({ from: 600, to: 2800, dur: 0.12, gain: 0.16 });
    tone({ from: 360, to: 780, dur: 0.1, gain: 0.14 });
  },
  // Action with nothing to do: a dull knock.
  nothing: (_n = 0) => tone({ type: 'triangle', from: 170, dur: 0.05, gain: 0.14 }),
  // Two coconuts meet in the air: a knock, and a note that climbs with every hit in a row.
  hit: (n = 1) => {
    hiss({ from: 2400, to: 700, dur: 0.07, gain: 0.3 });
    tone({ type: 'triangle', from: climb(n + 1), dur: 0.09, gain: 0.24 });
    tone({ type: 'triangle', from: climb(n + 3), dur: 0.14, gain: 0.22, at: 0.07 });
  },
  miss: (_n = 0) => tone({ type: 'triangle', from: 520, to: 260, dur: 0.12, gain: 0.12 }),
  dive: (_n = 0) => {
    hiss({ from: 2400, to: 500, dur: 0.24, gain: 0.22 });
    tone({ type: 'triangle', from: 520, to: 240, dur: 0.16, gain: 0.14 });
  },
  // Into the crate, one after another: each of an armful a step higher than the one before.
  unload: (n = 1) => {
    tone({ type: 'triangle', from: climb(n - 1), dur: 0.08, gain: 0.24 });
    tone({ from: climb(n - 1) * 2, dur: 0.04, gain: 0.06 });
    hiss({ from: 500, to: 160, dur: 0.05, gain: 0.2, kind: 'lowpass' });
  },
  level: (_n = 0) => tune(['G5', 'C6', 'E6'], 0.08, { type: 'triangle', gain: 0.22 }),
  clear: (_n = 0) => tune(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6', 'G6'], 0.1),
  // One left in the air as the crate fills goes off: a glint, a step higher than the one before it.
  spark: (n = 1) => {
    tone({ type: 'triangle', from: climb(n + 1), dur: 0.1, gain: 0.2 });
    tone({ type: 'sine', from: climb(n + 1) * 2, to: climb(n + 1) * 3, dur: 0.12, gain: 0.08, at: 0.03 });
    hiss({ from: 6000, to: 9000, dur: 0.06, gain: 0.05, kind: 'highpass' });
  },
  over: (_n = 0) => tune(['G4', 'E4', 'C4', 'G3'], 0.22, { type: 'triangle', gain: 0.3 }),
  extraLife: (_n = 0) => tune(['E5', 'G5', 'B5', 'E6', 'B5', 'E6'], 0.08),
  ice: (_n = 0) => tune(['B5', 'E6', 'B6'], 0.06, { type: 'sine', gain: 0.22 }),
  // The wind: first a breath in the fronds, then the gust itself.
  gustWarn: (_n = 0) => hiss({ from: 500, to: 1800, dur: 0.5, gain: 0.14 }),
  gust: (_n = 0) => {
    hiss({ from: 700, to: 3000, dur: 0.7, gain: 0.26 });
    hiss({ from: 2600, to: 900, dur: 1.2, gain: 0.2, at: 0.6 });
  },
  // The tide: the sea draws back, and then comes over the sand.
  tideWarn: (_n = 0) => hiss({ from: 1800, to: 400, dur: 0.8, gain: 0.2, kind: 'lowpass' }),
  tide: (_n = 0) => {
    hiss({ from: 400, to: 2600, dur: 1.0, gain: 0.34, kind: 'lowpass' });
    hiss({ from: 3200, to: 5200, dur: 0.9, gain: 0.14, at: 0.5 });
  },
  gull: (_n = 0) => {
    cry(0);
    cry(0.3, 0.94);
  },
  gullTake: (_n = 0) => cry(0, 1.2, 0.16),
  gullAway: (_n = 0) => {
    cry(0, 0.9, 0.1);
    cry(0.26, 0.8, 0.06);
  },
  crab: (_n = 0) => clicks(3),
  // It got him: the claws snap shut, and a life goes with it.
  pinch: (_n = 0) => {
    clicks(2, 0.04, 2600);
    tone({ type: 'sawtooth', from: 520, to: 140, dur: 0.26, gain: 0.24, at: 0.05 });
    tone({ type: 'triangle', from: 440, to: 220, dur: 0.24, gain: 0.16, at: 0.16 });
  },
  // A coconut on its shell: a knock, and its legs in the air.
  crabHit: (_n = 0) => {
    hiss({ from: 2400, to: 700, dur: 0.07, gain: 0.3 });
    tone({ type: 'triangle', from: 300, to: 620, dur: 0.1, gain: 0.2 });
    clicks(4, 0.07, 1900);
  },
  crabHide: (_n = 0) => hiss({ from: 900, to: 250, dur: 0.16, gain: 0.22, kind: 'lowpass' }),
  // The boy whistles as he comes, and laughs when he gets one.
  boy: (_n = 0) => tune(['E6', 'G6', 'E6'], 0.09, { type: 'sine', gain: 0.18 }),
  boyCatch: (_n = 0) => {
    hiss({ from: 700, to: 200, dur: 0.05, gain: 0.16, kind: 'lowpass' });
    tune(['A5', 'C6', 'A5', 'C6'], 0.05, { gain: 0.1, at: 0.04 });
  },
  dog: (_n = 0) => {
    bark(0);
    bark(0.16, 1.1);
  },
  dogCatch: (_n = 0) => bark(0, 1.2),
  dogDeliver: (_n = 0) => {
    bark(0, 1.1);
    tune(['G5', 'C6'], 0.07, { type: 'triangle', gain: 0.2, at: 0.1 });
  },
  sticker: (_n = 0) => tune(['A5', 'C#6', 'E6', 'A6'], 0.06, { type: 'triangle', gain: 0.28 }),
  blip: (_n = 0) => tone({ from: 660, dur: 0.05, gain: 0.14 }),
  confirm: (_n = 0) => tune(['B5', 'E6'], 0.06, { gain: 0.18 }),
  tick: (_n = 0) => tone({ from: 1320, dur: 0.03, gain: 0.1 }),
} as const;

export type SfxName = keyof typeof EFFECTS;

// The sound of the very first press is asked for before the browser has let the sound start, so
// it waits a moment for it.
const waiting = new Kept<SfxName>(SOUND.keep);
audio.onStart(() => {
  const name = waiting.take(performance.now());
  if (name) EFFECTS[name]();
});

/** Every effect there is, for the tests. */
export const SFX_NAMES = Object.keys(EFFECTS) as SfxName[];

/**
 * Plays an effect. `n` is the count some of them climb with. Silent until the first tap has
 * unlocked audio, but for the tap's own.
 */
export function sfx(name: SfxName, n?: number): void {
  if (!audio.ready) {
    waiting.keep(name, performance.now());
    return;
  }
  EFFECTS[name](n);
}
