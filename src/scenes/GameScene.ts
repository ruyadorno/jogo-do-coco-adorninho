import Phaser from 'phaser';
import { DEBUG, app } from '../app';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { songOf } from '../audio/songs';
import { VIEW } from '../config';
import { counter } from '../counter';
import { Bot } from '../game/bot';
import { isoDay } from '../game/leaderboard';
import { type SavedRun, runAfterLoss, runAt } from '../game/saved';
import { fill, points } from '../game/share';
import { Sim, type SimEvent, type SimStart } from '../game/sim';
import { forEvent } from '../game/stickers';
import { intents } from '../input/intents';
import { storage } from '../storage';
import { STR } from '../strings';
import { FIELD, LEVELS, TUNING } from '../tuning';
import { hud } from '../ui/hud';
import { fitCamera } from '../view';
import { PlayView } from '../views/play';
import { StickerToast } from '../views/stickerToast';
import { CHIP, INK, Layer } from '../views/ui';

export interface GameSceneData extends SimStart {
  /** False for a game begun by a shortcut: it keeps no score and saves nothing. */
  counts?: boolean;
}

type Hint = keyof typeof STR.game.hints;

const freshSeed = (): number => Math.floor(Math.random() * 0x7fffffff) + 1;
/** `?debug&bot` lets the bot of the tips play, to watch a level without playing it. */
const BOT = DEBUG && new URLSearchParams(location.search).has('bot') ? new Bot({ unloadAt: 5 }) : undefined;

/** A game from its beginning. */
export function newGame(): GameSceneData {
  return { seed: freshSeed(), level: 1, counts: true };
}

/** The game itself: the rules stepped at their own pace, shown, heard, and kept. */
export class GameScene extends Phaser.Scene {
  private sim!: Sim;
  private view!: PlayView;
  private ui!: Layer;
  private toast!: StickerToast;
  private counts = true;
  private run?: SavedRun;
  private acc = 0;
  private pressed = false;
  private overT = -1;
  private bannerT = 0;
  private sparkT = 0;
  private plate!: Phaser.GameObjects.Rectangle;
  private banner!: Phaser.GameObjects.BitmapText;
  private under!: Phaser.GameObjects.BitmapText;
  private third!: Phaser.GameObjects.BitmapText;
  private hintPlate!: Phaser.GameObjects.Rectangle;
  private hintText!: Phaser.GameObjects.BitmapText;
  private hints: Hint[] = [];
  private hintT = 0;
  private crateText!: Phaser.GameObjects.BitmapText;
  private cratePlate!: Phaser.GameObjects.Rectangle;
  private chip!: Phaser.GameObjects.Rectangle;
  private actionText!: Phaser.GameObjects.BitmapText;
  private shade!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('Game');
  }

  create(data: GameSceneData = {}): void {
    fitCamera(this).setBackgroundColor('#0a0618');
    // A game the bot plays never counts: no score signed, no sticker, nothing kept.
    this.counts = data.counts !== false && !BOT;
    this.sim = new Sim({ ...data, seed: data.seed ?? freshSeed() });
    this.view = new PlayView(this, this.sim.plan.time);
    this.acc = 0;
    this.pressed = false;
    this.overT = -1;
    this.bannerT = 0;
    this.sparkT = 0;
    this.hints = [];
    this.hintT = 0;
    this.run = undefined;

    this.ui = new Layer(this, 30);
    this.plate = this.ui.add(this.add.rectangle(0, 58, VIEW, 50, 0x0a0618, 0.62).setOrigin(0, 0), 29.5);
    this.banner = this.ui.text(VIEW / 2, 65, '', INK.yellow);
    this.under = this.ui.text(VIEW / 2, 80, '', INK.white);
    this.third = this.ui.text(VIEW / 2, 95, '', INK.pink, 'tiny');
    this.hintPlate = this.ui.add(this.add.rectangle(0, 112, VIEW, 13, 0x0a0618, 0.62).setOrigin(0, 0), 29.5);
    this.hintText = this.ui.text(VIEW / 2, 115, '', INK.white, 'tiny');
    this.cratePlate = this.ui.add(this.add.rectangle(FIELD.crateX + 28, 215, 30, 9, 0x0a0618, 0.5), 29.5);
    this.crateText = this.ui.text(FIELD.crateX + 28, 211, '', INK.white, 'tiny');
    // What Action does now, in the button's own colour.
    this.chip = this.ui.add(this.add.rectangle(0, 229, 6, 6, CHIP.action).setOrigin(0, 0).setStrokeStyle(1, 0xffffff, 0.5));
    this.actionText = this.ui.text(0, 228, '', INK.white, 'tiny', 0);
    this.shade = this.ui.add(this.add.rectangle(0, 0, VIEW, VIEW, 0x0a0618, 0).setOrigin(0, 0), 29);
    this.toast = new StickerToast(this);
    this.showBanner(false);
    this.hintPlate.setVisible(false);
    this.hintText.setVisible(false);

    if (this.counts) counter.event('play');
    intents.flush();
    if (DEBUG) (window as unknown as { sim?: Sim }).sim = this.sim;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.view.destroy());
  }

  /** The points that leaving now would lose. */
  get atStake(): number {
    return this.counts ? Math.floor(this.sim.score) : 0;
  }

  /** True while there is a game to pause. */
  get playing(): boolean {
    return this.sim.phase !== 'over';
  }

  private showBanner(on: boolean, top = '', under = '', third = ''): void {
    for (const o of [this.plate, this.banner, this.under, this.third]) o.setVisible(on);
    if (!on) return;
    this.banner.setText(top);
    this.under.setText(under);
    this.third.setText(third);
    this.plate.height = third ? 50 : 36;
  }

  override update(_time: number, deltaMs: number): void {
    if (app.paused) return;
    const sim = this.sim;
    const dt = Math.min(deltaMs / 1000, 0.1);
    music.play(songOf(sim.plan.time, sim.plan.day));
    if (intents.takePress('action')) this.pressed = true;
    intents.takeTap();

    this.acc += dt;
    while (this.acc >= TUNING.step) {
      this.acc -= TUNING.step;
      const events = sim.step(BOT ? BOT.decide(sim) : { left: intents.isDown('left'), right: intents.isDown('right'), action: this.pressed }, TUNING.step);
      this.pressed = false;
      for (const e of events) this.on(e);
    }
    this.view.draw(sim, dt);
    this.toast.update(dt, 0);
    hud.set({ score: sim.score, lives: sim.lives, level: sim.level, carry: sim.load, room: TUNING.carry });
    this.drawUi(dt);

    if (this.overT >= 0) {
      this.overT += dt;
      this.shade.setAlpha(Math.min(0.5, this.overT * 0.6));
      const asked = this.overT > 1 && (this.pressed || intents.takePress('left') || intents.takePress('right'));
      if (this.overT > 3.2 || asked) this.leave();
    }
  }

  private drawUi(dt: number): void {
    const sim = this.sim;
    this.sparkT = Math.max(0, this.sparkT - dt);
    // The level and its hour as it begins, and the bonus as its crate is taken away: not over
    // what is still going off in the air, though. The banner waits for the last of it.
    if (sim.phase === 'intro') this.showBanner(true, fill(STR.game.level, { n: sim.level }), STR.game.hours[sim.plan.time]);
    else if (sim.phase === 'clear' && sim.phaseT < 3.4 && this.sparkT <= 0 && !sim.cocos.some((c) => c.state === 'aloft')) this.showBanner(true, STR.game.clear, fill(STR.game.bonus, { points: points(sim.bonus) }), sim.clean ? STR.game.clean : '');
    else if (sim.phase === 'over') this.showBanner(true, STR.game.gameOver, points(sim.score));
    else if (this.bannerT > 0) this.bannerT -= dt;
    else this.showBanner(false);

    // A line of advice, the first time there is something new to say.
    if (this.hintT > 0) {
      this.hintT -= dt;
      if (this.hintT <= 0) {
        this.hintPlate.setVisible(false);
        this.hintText.setVisible(false);
      }
    } else if (this.hints.length > 0 && sim.phase === 'play') {
      const hint = this.hints.shift()!;
      storage.saveHint(hint);
      this.hintText.setText(STR.game.hints[hint]).setVisible(true);
      this.hintPlate.setVisible(true);
      this.hintT = 3.6;
    }

    const counted = sim.phase !== 'clear' || sim.phaseT < 0.5;
    this.crateText.setText(fill(STR.game.crate, { n: Math.min(sim.crate.length, sim.plan.crate), of: sim.plan.crate })).setVisible(counted);
    this.cratePlate.setVisible(counted);
    const does = sim.action;
    const word = does === 'dive' ? STR.game.action.dive : STR.game.action.throw;
    this.actionText.setText(word).setAlpha(does === 'none' ? 0.35 : 1);
    const width = 9 + this.actionText.width;
    this.chip.setPosition(Math.round((VIEW - width) / 2), 229).setAlpha(does === 'none' ? 0.35 : 1);
    this.actionText.x = this.chip.x + 9;
  }

  private hint(hint: Hint): void {
    if (this.hints.includes(hint) || storage.hints().includes(hint)) return;
    this.hints.push(hint);
  }

  /** One thing that happened in the rules: shown, heard, and counted. */
  private on(e: SimEvent): void {
    const sim = this.sim;
    this.view.on(e, sim);
    this.hear(e);
    if (this.counts) {
      const fresh = storage.pasteStickers(forEvent(e, { score: sim.score, lives: sim.lives, time: sim.plan.time, stats: sim.stats }), isoDay());
      if (fresh.length > 0) {
        this.toast.push(fresh);
        sfx('sticker');
      }
    }
    switch (e.type) {
      case 'level':
        this.view.setHour(e.time);
        // What the last level had to say and did not get to is not said in this one.
        this.hints = [];
        for (const c of sim.plan.challenges) if (c !== 'doubles') this.hint(c);
        if (sim.plan.dry > 0) this.hint('dry');
        // What is kept is the start of the level: a page opened again loses that much at most.
        if (this.counts) {
          this.run = runAt(sim.snapshot(), freshSeed());
          storage.saveRun(this.run);
        }
        break;
      case 'hang':
        if (e.coco.kind === 'ice') this.hint('ice');
        break;
      case 'dog':
        this.hint('dog');
        break;
      case 'bonk':
        this.hint('full');
        break;
      case 'crack':
      case 'pinch':
        // A life lost, to the sand or to the crab, is lost in what is kept too.
        this.cameras.main.shake(140, 0.006);
        if (this.counts && this.run) {
          this.run = runAfterLoss(this.run, e.lives);
          storage.saveRun(e.lives > 0 ? this.run : undefined);
        }
        break;
      case 'ice':
        if (e.life) {
          this.showBanner(true, STR.game.extraLife);
          this.bannerT = 1.2;
        }
        break;
      case 'spark':
        this.sparkT = 0.5;
        break;
      case 'over':
        this.overT = 0;
        if (this.counts) {
          storage.saveRun(undefined);
          counter.event('over');
        }
        break;
      default:
        break;
    }
  }

  private hear(e: SimEvent): void {
    switch (e.type) {
      case 'level':
        return sfx('level');
      case 'drop':
        return sfx('drop');
      case 'catch':
        return sfx(e.kind === 'gold' ? 'gold' : 'catch', e.load);
      case 'ice':
        return sfx(e.life ? 'extraLife' : 'ice');
      case 'bonk':
        return sfx('bonk');
      case 'wobble':
        return sfx('wobble');
      case 'crack':
        return sfx('crack');
      case 'melt':
        return sfx('melt');
      case 'throw':
        return sfx('throw');
      case 'nothing':
        return sfx('nothing');
      case 'hit':
        return sfx(e.foe === 'crab' ? 'crabHit' : 'hit', e.combo);
      case 'miss':
        return sfx('miss');
      case 'dive':
        return sfx('dive');
      case 'unload':
        return sfx('unload', e.armful);
      case 'clear':
        return sfx('clear');
      case 'spark':
        return sfx('spark', e.nth);
      case 'over':
        return sfx('over');
      case 'gust':
        return sfx(e.warn ? 'gustWarn' : 'gust');
      case 'tide':
        return sfx(e.warn ? 'tideWarn' : 'tide');
      case 'gull':
        return sfx('gull');
      case 'gullTake':
        return sfx('gullTake');
      case 'gullAway':
        return sfx('gullAway');
      case 'crab':
        return sfx('crab');
      case 'pinch':
        return sfx('pinch');
      case 'crabHide':
        return sfx('crabHide');
      case 'boy':
        return sfx('boy');
      case 'boyCatch':
        return sfx('boyCatch');
      case 'boyAway':
        return;
      case 'dog':
        return sfx('dog');
      case 'dogCatch':
        return sfx('dogCatch');
      case 'dogDeliver':
        return sfx('dogDeliver');
      default:
        return;
    }
  }

  /** The game is over: its last picture, then the board. */
  private leave(): void {
    const sim = this.sim;
    this.overT = -1;
    this.scene.start('Story', { tale: 'over', score: Math.floor(sim.score), level: sim.level, coconuts: sim.stats.delivered, counts: this.counts });
  }
}

/** How long the crate swap leaves the banner up, for whoever lays the view out. */
export const CLEAR_BANNER = Math.min(3.4, LEVELS.clear);
