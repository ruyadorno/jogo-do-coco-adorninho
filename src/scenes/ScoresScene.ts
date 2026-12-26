import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { THEME } from '../audio/songs';
import { GAME_URL, VIEW } from '../config';
import { BOARD_SHOWN, type ScoreEntry, shortDate } from '../game/leaderboard';
import { type Dare, type RunEnd, fill, placeOf, points, runText } from '../game/share';
import { intents } from '../input/intents';
import { storage } from '../storage';
import { STR } from '../strings';
import { paintPostcard } from '../ui/postcard';
import { shareSheet } from '../ui/share';
import { fitCamera } from '../view';
import { Backdrop } from '../views/backdrop';
import { INK, Layer } from '../views/ui';

export interface ScoresSceneData {
  rank?: number;
  entry?: ScoreEntry;
  /** Where the game that just ended got to, and the coconuts it put in crates, for its postcard. */
  level?: number;
  coconuts?: number;
}

/**
 * The board: the ten best runs on this device. A run outside the ten is shown below with its
 * rank. Straight after a game, the run can be shared from here as a postcard.
 */
export class ScoresScene extends Phaser.Scene {
  private mine: Phaser.GameObjects.BitmapText[] = [];
  private age = 0;
  /** The game that just ended, when the board is shown after one. */
  private run?: RunEnd;
  /** The friend's dare this run answered. */
  private beaten?: Dare;
  private backdrop!: Backdrop;

  constructor() {
    super('Scores');
  }

  create(data: ScoresSceneData): void {
    fitCamera(this).setBackgroundColor('#120e16');
    this.backdrop = new Backdrop(this);
    const ui = new Layer(this);
    ui.shade(0.78);
    ui.text(VIEW / 2, 12, STR.scores.title, INK.yellow);
    this.mine = [];
    this.age = 0;
    this.run = data.entry && data.level ? { name: data.entry.name, score: data.entry.score, level: data.level, coconuts: data.coconuts ?? 0 } : undefined;

    // A friend's dare stands over the board until a game beats it.
    const dare = storage.dare();
    this.beaten = dare && this.run && this.run.score > dare.score ? dare : undefined;
    if (this.beaten) storage.saveDare(undefined);
    if (dare) {
      const line = this.beaten ? fill(STR.dare.beaten, { name: dare.name }) : fill(STR.dare.open, { name: dare.name, score: points(dare.score) });
      ui.text(VIEW / 2, 25, line, this.beaten ? INK.yellow : INK.pink, 'tiny');
    }

    const row = (y: number, rank: number, e: ScoreEntry, highlight: boolean): void => {
      const tint = highlight ? INK.yellow : rank <= 3 ? INK.white : INK.dim;
      const cells = [
        ui.text(42, y, String(rank), tint, 'arcade', 1),
        ui.text(52, y, e.name, tint, 'arcade', 0),
        ui.text(88, y, String(e.score).padStart(6, '0'), tint, 'arcade', 0),
        ui.text(150, y, shortDate(e.date, STR.months), tint, 'arcade', 0),
      ];
      if (highlight) this.mine.push(...cells);
    };

    const board = storage.board();
    if (board.length === 0) ui.text(VIEW / 2, 100, STR.scores.empty, INK.dim);
    board.slice(0, BOARD_SHOWN).forEach((e, i) => row(38 + i * 15, i + 1, e, data.rank === i + 1));
    if (data.entry && data.rank !== undefined && data.rank > BOARD_SHOWN) {
      ui.text(VIEW / 2, 38 + BOARD_SHOWN * 15 - 2, '. . .', INK.dim, 'tiny');
      row(38 + BOARD_SHOWN * 15 + 8, data.rank, data.entry, true);
    }
    ui.legend(
      this.run
        ? [
            { intents: ['left'], text: STR.scores.share },
            { intents: ['action'], text: STR.scores.back },
          ]
        : [{ intents: ['action'], text: STR.scores.back }],
    );
    intents.flush();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => shareSheet.close());
  }

  override update(time: number, deltaMs: number): void {
    music.play(THEME);
    this.age += deltaMs / 1000;
    this.backdrop.update(deltaMs / 1000);
    for (const t of this.mine) t.alpha = Math.floor(time / 200) % 2 === 0 ? 1 : 0.55;
    if (shareSheet.isOpen) return;
    const tapped = intents.takeTap();
    const left = intents.takePress('left');
    const leave = [intents.takePress('action'), intents.takePress('right')].some(Boolean) || tapped || (left && !this.run);
    if (this.age <= 0.4) return;
    if (left && this.run) {
      sfx('confirm');
      this.share(this.run);
    } else if (leave) {
      sfx('confirm');
      this.scene.start('Title');
    }
  }

  /** The run as a postcard, with a line that dares whoever reads it. */
  private share(run: RunEnd): void {
    shareSheet.open({
      what: 'run',
      picture: () => paintPostcard({ hour: placeOf(run), name: run.name, score: run.score, level: run.level, coconuts: run.coconuts }),
      text: runText(run, GAME_URL, this.beaten),
      fileName: `adorninho-${run.name.toLowerCase()}-${run.score}`,
    });
  }
}
