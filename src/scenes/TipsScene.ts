import Phaser from 'phaser';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { THEME } from '../audio/songs';
import { VIEW } from '../config';
import { Bot } from '../game/bot';
import { type Input, Sim } from '../game/sim';
import { TIPS, type Tip } from '../game/tips';
import { INTENTS, type Intent, intents } from '../input/intents';
import { STR } from '../strings';
import { TUNING } from '../tuning';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { PlayView } from '../views/play';
import { CHIP, INK, Layer } from '../views/ui';

export interface TipsSceneData {
  /** Which tip to show, by its place in the list. */
  page?: number;
}

/** Where the words go, at the top of the view: the panel's edges, the tip's name, its lines and the room under them. */
const PANEL = { side: 3, top: 3, name: 8, text: 20, line: 9, foot: 5 } as const;
/** The three small buttons under the play, in the frame's order. `dim` is how dark one is at rest. */
const BUTTONS = { y: 213, w: 64, h: 9, gap: 8, dim: 0.4 } as const;

/** A colour made darker, for a button that nobody is pressing. */
function dim(colour: number, by: number): number {
  const part = (shift: number): number => Math.round(((colour >> shift) & 0xff) * by) << shift;
  return part(16) | part(8) | part(0);
}

/**
 * TIPS, from the title: how the game is played, a move to a page. Each page is a few seconds of
 * the game itself (src/game/tips.ts) that Adorninho plays by himself, over and over, with the
 * rules and the pictures of the game. Under him the three buttons of the frame, small, light up
 * as each is pressed, and above him a line or two say what the move is. Right goes on to the
 * next tip, Left back to the one before, and Action back to the title.
 */
export class TipsScene extends Phaser.Scene {
  private page = 0;
  private tip!: Tip;
  private sim!: Sim;
  private bot!: Bot;
  private view!: PlayView;
  private lamps = new Map<Intent, { face: Phaser.GameObjects.Rectangle; glow: number }>();
  private acc = 0;
  /** Seconds since this showing of the tip began. */
  private shown = 0;

  constructor() {
    super('Tips');
  }

  create(data: TipsSceneData = {}): void {
    this.page = Phaser.Math.Wrap(data.page ?? 0, 0, TIPS.length);
    this.tip = TIPS[this.page]!;
    fitCamera(this).setBackgroundColor('#120e16');
    this.view = new PlayView(this, 'midday');
    this.begin();

    const ui = new Layer(this, 30);
    const words = STR.tips.pages[this.tip.id];
    const lines = words.how.split('\n').length;
    const P = PANEL;
    ui.panel(P.side, P.top, VIEW - P.side * 2, P.text + lines * P.line + P.foot - P.top);
    ui.text(VIEW / 2, P.name, `${this.page + 1}/${TIPS.length} ${words.name}`, INK.yellow);
    ui.text(VIEW / 2, P.text, words.how, INK.white, 'tiny').setCenterAlign().setLineSpacing(2);

    // The three buttons, small: each lights while the move being shown presses it.
    ui.add(this.add.rectangle(0, BUTTONS.y - 4, VIEW, VIEW - BUTTONS.y + 4, 0x0a0618, 0.7).setOrigin(0, 0), 29.5);
    const B = BUTTONS;
    const left = (VIEW - INTENTS.length * B.w - (INTENTS.length - 1) * B.gap) / 2;
    this.lamps.clear();
    INTENTS.forEach((intent, i) => {
      const face = ui.add(this.add.rectangle(left + i * (B.w + B.gap), B.y, B.w, B.h, dim(CHIP[intent], B.dim)).setOrigin(0, 0).setStrokeStyle(1, 0xffffff, 0.35));
      this.lamps.set(intent, { face, glow: 0 });
    });
    ui.legend([
      { intents: ['left'], text: STR.tips.prev },
      { intents: ['action'], text: STR.tips.back },
      { intents: ['right'], text: STR.tips.next },
    ]);
    hud.set({ score: 0, lives: TUNING.startLives, level: 1, carry: 0 });
    intents.flush();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.view.destroy());
  }

  /** The tip from its beginning: the same few seconds, as often as they are watched. */
  private begin(): void {
    this.sim = new Sim({ seed: 7, ...this.tip.start });
    this.bot = new Bot(this.tip.bot);
    this.acc = 0;
    this.shown = 0;
  }

  override update(_time: number, deltaMs: number): void {
    music.play(THEME);
    const dt = Math.min(deltaMs / 1000, 0.1);
    this.shown += dt;
    if (this.shown >= this.tip.seconds) this.begin();
    this.acc += dt;
    let held: Input = { left: false, right: false, action: false };
    while (this.acc >= TUNING.step) {
      this.acc -= TUNING.step;
      held = this.bot.decide(this.sim);
      for (const intent of INTENTS) if (held[intent]) this.lamps.get(intent)!.glow = intent === 'action' ? 0.25 : 0.06;
      for (const e of this.sim.step(held, TUNING.step)) this.view.on(e, this.sim);
    }
    this.view.draw(this.sim, dt);
    hud.set({ score: this.sim.score, lives: this.sim.lives, carry: this.sim.load });
    for (const [intent, lamp] of this.lamps) {
      lamp.glow = Math.max(0, lamp.glow - dt);
      lamp.face.setFillStyle(lamp.glow > 0 ? CHIP[intent] : dim(CHIP[intent], BUTTONS.dim));
    }

    const step = (intents.takePress('right') ? 1 : 0) - (intents.takePress('left') ? 1 : 0);
    if (step !== 0) {
      sfx('blip');
      this.scene.restart({ page: this.page + step });
      return;
    }
    const tapped = intents.takeTap();
    if (intents.takePress('action') || tapped) {
      sfx('confirm');
      this.scene.start('Title');
    }
  }
}
