import Phaser from 'phaser';
import { DEBUG } from '../app';
import { TIMES, levelPlan } from '../game/levels';
import { STICKER_SIDE } from '../game/stickers';
import { LANG } from '../strings';
import { sceneryKeys } from '../views/beach';
import { STORY_PICTURES } from './StoryScene';

/** Loads what every other scene needs, then hands over. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.setPath('assets');
    this.load.bitmapFont('arcade', 'fonts/arcade.png', 'fonts/arcade.xml');
    this.load.bitmapFont('tiny', 'fonts/tiny.png', 'fonts/tiny.xml');
    this.load.aseprite('adorninho', 'sprites/adorninho.png', 'sprites/adorninho.json');
    this.load.aseprite('people', 'sprites/people.png', 'sprites/people.json');
    this.load.atlas('things', 'sprites/things.png', 'sprites/things.json');
    this.load.spritesheet('stickers', 'sprites/stickers.png', { frameWidth: STICKER_SIDE, frameHeight: STICKER_SIDE });
    for (const hour of TIMES) for (const key of sceneryKeys(hour)) this.load.image(key, `scenery/${key}.png`);
    // The title is lettered once for each language; English has the plain name.
    this.load.image('title-logo', LANG === 'en' ? 'scenery/title-logo.png' : `scenery/title-logo-${LANG}.png`);
    for (const key of STORY_PICTURES) this.load.image(key, `scenery/${key}.png`);
  }

  create(): void {
    // `?level=7` goes straight into that level, and `?debug` into the first: games that keep no score.
    const params = new URLSearchParams(location.search);
    const level = Number(params.get('level'));
    // `&fill` begins with the crate all but full, and `&dog` with Caramelo.
    const crate = params.has('fill') ? Array.from({ length: levelPlan(level).crate - 3 }, () => 'green' as const) : [];
    if (level >= 1) this.scene.start('Game', { level: Math.floor(level), counts: false, dog: params.has('dog'), crate, stack: crate.slice(0, 3) });
    else if (DEBUG && !params.has('title')) this.scene.start('Game', { counts: false });
    else this.scene.start('Title');
  }
}
