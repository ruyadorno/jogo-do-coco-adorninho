import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { THEME } from '../audio/songs';
import { GAME_URL, SHOWN_ADDRESS, VIEW } from '../config';
import { type SavedRun, startOf } from '../game/saved';
import { fill, gameText, points } from '../game/share';
import { STICKERS, countStickers } from '../game/stickers';
import { intents } from '../input/intents';
import { storage } from '../storage';
import { STR } from '../strings';
import { TUNING } from '../tuning';
import { hud } from '../ui/hud';
import { paintKeyArt } from '../ui/postcard';
import { shareSheet } from '../ui/share';
import { fitCamera } from '../view';
import { Backdrop } from '../views/backdrop';
import { INK, Layer } from '../views/ui';
import { newGame } from './GameScene';

const ITEMS = ['play', 'story', 'tips', 'scores', 'album', 'share'] as const;
type Item = (typeof ITEMS)[number] | 'resume';
/**
 * Where the menu's first line is, and its panel. With a game to go on with there is one line more
 * in the same room: the lines then stand a little closer (`CLOSE`).
 */
const TOP = 96;
const LINE = 13;
const CLOSE = 11;
const PANEL = { x: 54, y: 88, w: 132, h: 105 };

/** The title: the logo over the beach, and the menu. Left and Right go up and down it, Action chooses. */
export class TitleScene extends Phaser.Scene {
  private backdrop!: Backdrop;
  private logo!: Phaser.GameObjects.Image;
  private labels: Phaser.GameObjects.BitmapText[] = [];
  private cursor!: Phaser.GameObjects.BitmapText;
  private selected = 0;
  private items: readonly Item[] = ITEMS;
  /** From one line of the menu to the next. */
  private line = LINE;
  /** The game kept from before, if there is one: RESUME goes on with it (src/game/saved.ts). */
  private run?: SavedRun;

  constructor() {
    super('Title');
  }

  create(): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.backdrop = new Backdrop(this);
    this.selected = 0;
    // A game that is not over comes first, and is what a press chooses: beginning another takes a move down.
    this.run = storage.run();
    this.items = this.run ? ['resume', ...ITEMS] : ITEMS;
    this.line = this.run ? CLOSE : LINE;

    const ui = new Layer(this);
    ui.shade(0.36);
    this.logo = ui.add(this.add.image(VIEW / 2, 46, 'title-logo'));
    ui.panel(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const album = `${STR.title.album} ${countStickers(storage.album())}/${STICKERS.length}`;
    const word = (key: Item): string => (key === 'album' ? album : key === 'play' && this.run ? STR.title.newGame : STR.title[key]);
    this.labels = this.items.map((key, i) => ui.text(76, TOP + i * this.line, word(key), INK.white, 'arcade', 0));
    this.cursor = ui.text(64, TOP, '>', INK.yellow, 'arcade', 0);
    // A friend's dare, when a shared link brought one, stands where the address otherwise does.
    const dare = storage.dare();
    if (dare) ui.text(VIEW / 2, 180, fill(STR.dare.open, { name: dare.name, score: points(dare.score) }), INK.pink, 'tiny');
    else ui.text(VIEW / 2, 180, SHOWN_ADDRESS, INK.dim, 'tiny');
    ui.legend([
      { intents: ['left', 'right'], text: STR.title.choose },
      { intents: ['action'], text: STR.title.ok },
    ]);
    this.paint();
    intents.flush();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => shareSheet.close());
  }

  override update(time: number, deltaMs: number): void {
    music.play(THEME);
    this.backdrop.update(deltaMs / 1000);
    this.logo.y = 46 + Math.sin(time / 500) * 2;
    this.cursor.alpha = Math.floor(time / 240) % 2 === 0 ? 1 : 0.5;

    if (shareSheet.isOpen) return;
    // Right goes down the list and Left goes back up it.
    const step = (intents.takePress('right') ? 1 : 0) - (intents.takePress('left') ? 1 : 0);
    if (step !== 0) {
      this.selected = (this.selected + step + this.items.length) % this.items.length;
      sfx('blip');
      this.paint();
    }
    const tapped = intents.takeTap();
    if (intents.takePress('action') || tapped) this.choose();
  }

  private paint(): void {
    this.labels.forEach((l, i) => l.setTint(i === this.selected ? INK.yellow : INK.white));
    this.cursor.y = TOP + this.selected * this.line;
    // The frame shows what RESUME would go on with: where he is, and what he has.
    const run = this.items[this.selected] === 'resume' ? this.run : undefined;
    hud.set(run ? { score: run.score, lives: run.lives, level: run.level, carry: run.stack.length } : { score: 0, lives: TUNING.startLives, level: 1, carry: 0 });
  }

  private choose(): void {
    sfx('confirm');
    const item = this.items[this.selected];
    if (item === 'resume' && this.run) this.scene.start('Game', startOf(this.run));
    else if (item === 'share') shareSheet.open({ what: 'game', picture: paintKeyArt, text: gameText(GAME_URL), fileName: 'adorninhos-coconut-game' });
    else if (item === 'album') this.scene.start('Album');
    else if (item === 'tips') this.scene.start('Tips');
    else if (item === 'scores') this.scene.start('Scores', {});
    else if (item === 'story') this.scene.start('Story', { next: 'Title' });
    else if (!storage.seenStory()) this.scene.start('Story', { next: 'Game' });
    else this.scene.start('Game', newGame());
  }
}
