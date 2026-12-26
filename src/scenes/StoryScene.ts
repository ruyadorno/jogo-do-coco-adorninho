import Phaser from 'phaser';
import { audio } from '../audio/engine';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { THEME } from '../audio/songs';
import { VIEW } from '../config';
import { intents } from '../input/intents';
import { storage } from '../storage';
import { STR } from '../strings';
import { fitCamera } from '../view';
import { INK, Layer } from '../views/ui';
import { newGame } from './GameScene';

const LETTERS_PER_SECOND = 34;

/** A tale is a run of still pictures with a line each. */
const TALES = {
  /** The opening story. Shown before the first game, and from the title after that. */
  intro: { pictures: STR.story.captions.map((_, i) => `story-${i + 1}`), captions: STR.story.captions as readonly string[] },
  /** The end of a game: the last coconut on the sand, and Seu Zé. */
  over: { pictures: STR.over.captions.map(() => 'story-over'), captions: STR.over.captions as readonly string[] },
} as const;

export type Tale = keyof typeof TALES;

/** Every picture a tale can show, for the loader. */
export const STORY_PICTURES: readonly string[] = [...new Set(Object.values(TALES).flatMap((t) => t.pictures))];

export interface StorySceneData {
  tale?: Tale;
  /** Where the opening story leads. */
  next?: 'Game' | 'Title';
  /** The score the ended game takes to the board, the level it ended in and the coconuts it put in crates. */
  score?: number;
  level?: number;
  coconuts?: number;
  /** True when the game that ended has a score to keep. */
  counts?: boolean;
}

/**
 * Still pictures with a line each. Action, Right or a tap moves on; Left skips the opening story.
 */
export class StoryScene extends Phaser.Scene {
  private next: 'Game' | 'Title' = 'Game';
  private tale: Tale = 'intro';
  private score = 0;
  private level = 1;
  private coconuts = 0;
  private counts = false;
  private index = 0;
  private picture!: Phaser.GameObjects.Image;
  private caption!: Phaser.GameObjects.BitmapText;
  private shade!: Phaser.GameObjects.Rectangle;
  private typed = 0;
  private fade = 0;

  constructor() {
    super('Story');
  }

  create(data: StorySceneData): void {
    this.next = data.next ?? 'Game';
    this.tale = data.tale ?? 'intro';
    this.score = data.score ?? 0;
    this.level = data.level ?? 1;
    this.coconuts = data.coconuts ?? 0;
    this.counts = data.counts === true;
    this.index = 0;
    fitCamera(this).setBackgroundColor('#0a0618');
    this.picture = this.add.image(0, 6, TALES[this.tale].pictures[0]!).setOrigin(0, 0);
    this.add.rectangle(0, 6, VIEW, 176).setOrigin(0, 0).setStrokeStyle(1, 0x8a7ad8);
    this.caption = this.add.bitmapText(VIEW / 2, 190, 'arcade', '').setOrigin(0.5, 0).setCenterAlign().setLineSpacing(5).setTint(INK.white);
    this.shade = this.add.rectangle(0, 0, VIEW, VIEW, 0x0a0618).setOrigin(0, 0).setDepth(40);
    const ui = new Layer(this);
    if (this.tale === 'intro') {
      ui.legend([
        { intents: ['left'], text: STR.story.skip },
        { intents: ['action', 'right'], text: STR.story.next },
      ]);
    } else {
      ui.legend([{ intents: ['action'], text: STR.over.next }]);
    }
    this.show(0);
    audio.setDucked(true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => audio.setDucked(false));
    intents.flush();
  }

  /** The points that leaving now would lose: those of a game that has ended and has yet to be signed. */
  get atStake(): number {
    return this.counts && this.tale === 'over' ? this.score : 0;
  }

  private show(index: number): void {
    this.index = index;
    this.picture.setTexture(TALES[this.tale].pictures[index]!);
    this.caption.setText('');
    this.typed = 0;
    this.fade = 1;
  }

  override update(_time: number, deltaMs: number): void {
    music.play(THEME);
    const dt = deltaMs / 1000;
    this.fade = Math.max(0, this.fade - dt * 3.5);
    this.shade.setAlpha(this.fade);

    const tale = TALES[this.tale];
    const line = tale.captions[this.index]!;
    const before = Math.floor(this.typed);
    this.typed = Math.min(line.length, this.typed + dt * LETTERS_PER_SECOND);
    if (Math.floor(this.typed) !== before) {
      this.caption.setText(line.slice(0, Math.floor(this.typed)));
      if (Math.floor(this.typed) % 3 === 0) sfx('tick');
    }

    // Only the opening story can be skipped: the end of a game is seen to its end.
    const left = intents.takePress('left');
    if (this.tale === 'intro' && left) return this.finish();
    const tapped = intents.takeTap();
    const action = intents.takePress('action');
    const right = intents.takePress('right');
    if (!tapped && !action && !right) return;
    if (this.typed < line.length) {
      this.typed = line.length;
      this.caption.setText(line);
    } else if (this.index + 1 < tale.captions.length) {
      sfx('blip');
      this.show(this.index + 1);
    } else {
      this.finish();
    }
  }

  private finish(): void {
    sfx('confirm');
    if (this.tale === 'over') {
      // A game begun by a shortcut has no score to sign: only the board to look at.
      if (!this.counts || this.score <= 0) this.scene.start('Scores', {});
      else this.scene.start('Initials', { score: this.score, level: this.level, coconuts: this.coconuts });
      return;
    }
    storage.saveSeenStory();
    if (this.next === 'Game') this.scene.start('Game', newGame());
    else this.scene.start('Title');
  }
}
