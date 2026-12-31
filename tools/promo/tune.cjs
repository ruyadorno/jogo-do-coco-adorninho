/**
 * Renders the game's tune to a sound file, for the promo videos: the game only ever plays it
 * in a browser, so a browser plays it here too, into a file instead of a speaker.
 *
 *     npm run dev                                   # in another terminal
 *     node tools/promo/tune.cjs                     # the title tune, into .cache/tune.wav
 *     node tools/promo/tune.cjs out=/tmp/coco.wav song=COCO bars=8
 *
 * `song` is a name src/audio/songs/index.ts exports (THEME, COCO, XOTE, BOSSA, CIRANDA, BAIAO,
 * FREVO), `bars` how many bars of it are played (one more second lets the last note ring), and
 * `bar` how many frames of the video a bar lasts. The videos are cut on the bars, so the tune
 * is played at the speed that makes a bar a whole number of frames: the title tune is written
 * at 124 beats a minute, where a bar is 58.06 frames, and it is played here at 58 (124.1).
 *
 * Needs Playwright, which is not one of the project's dependencies (`npm i -g playwright`).
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.includes('=')).map((a) => a.split(/=(.*)/s).slice(0, 2)));
const BASE = opt.base ?? 'http://localhost:5173/';
const OUT = path.resolve(opt.out ?? path.join(__dirname, '.cache', 'tune.wav'));
const FPS = 30;
const RATE = 48000;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(`page error: ${e.message}`));
  await page.goto(`${BASE}?debug=quiet&title`);
  const made = await page.evaluate(async ([name, bars, frames, fps, rate]) => {
    const [songs, { Voices }, { whiteNoise }] = await Promise.all([import('/src/audio/songs/index.ts'), import('/src/audio/voices.ts'), import('/src/audio/engine.ts')]);
    const song = songs[name];
    if (!song) return { error: `No song called ${name}` };
    // Sixteen steps to a bar, as the player counts them (src/audio/music.ts).
    const written = (60 / song.bpm / 4) * 16 * fps;
    const bar = frames || Math.round(written);
    const stepDur = bar / fps / 16;
    const steps = bars * 16;
    const ctx = new OfflineAudioContext(2, Math.ceil((steps * stepDur + 1) * rate), rate);
    // The game's own balance: the music bus under the master (src/audio/engine.ts).
    const bus = ctx.createGain();
    bus.gain.value = 0.32 * 0.9;
    bus.connect(ctx.destination);
    const voices = new Voices(ctx, bus, whiteNoise(ctx));
    const byStep = Array.from({ length: song.steps }, () => []);
    for (const e of song.events) byStep[e.step % song.steps].push(e);
    for (let s = 0; s < steps; s++) for (const e of byStep[s % song.steps]) voices.play(e, 0.02 + s * stepDur, stepDur);
    const sound = await ctx.startRendering();
    // A WAV file of 16 bits, by hand: there is nothing in a browser that writes one.
    const n = sound.length;
    const wav = new DataView(new ArrayBuffer(44 + n * 4));
    const word = (at, s) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
    word(0, 'RIFF');
    wav.setUint32(4, 36 + n * 4, true);
    word(8, 'WAVEfmt ');
    wav.setUint32(16, 16, true);
    wav.setUint16(20, 1, true);
    wav.setUint16(22, 2, true);
    wav.setUint32(24, rate, true);
    wav.setUint32(28, rate * 4, true);
    wav.setUint16(32, 4, true);
    wav.setUint16(34, 16, true);
    word(36, 'data');
    wav.setUint32(40, n * 4, true);
    const [l, r] = [sound.getChannelData(0), sound.getChannelData(1)];
    let peak = 0;
    for (let i = 0; i < n; i++) {
      peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
      wav.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true);
      wav.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true);
    }
    let text = '';
    const bytes = new Uint8Array(wav.buffer);
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { wav: btoa(text), name: song.name, bpm: song.bpm, written, bar, bars: song.steps / 16, peak, seconds: n / rate };
  }, [opt.song ?? 'THEME', Number(opt.bars ?? 32), Number(opt.bar ?? 0), FPS, RATE]);
  await browser.close();
  if (made.error) throw new Error(made.error);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, Buffer.from(made.wav, 'base64'));
  console.log(`${OUT}: "${made.name}", ${made.seconds.toFixed(1)} s, written at ${made.bpm} beats a minute (a bar is ${made.written.toFixed(2)} frames, ${made.bars} bars a round), played at ${made.bar} frames a bar, peak ${made.peak.toFixed(2)}`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
