import Phaser from 'phaser';
import { MatchEngine } from '../gameplay/MatchEngine.js';
import { MatchRenderer } from '../rendering/MatchRenderer.js';
import { Hud } from '../ui/Hud.js';
import { InputManager } from '../input/InputManager.js';
import { ControlSchemes } from '../config/Controls.js';
import { GameEvents } from '../core/GameEvents.js';
import { MenuInput } from '../ui/MenuInput.js';
import { MenuList } from '../ui/MenuList.js';
import { Theme } from '../ui/Theme.js';

export class MatchScene extends Phaser.Scene {
  constructor() {
    super('match');
  }

  create() {
    this.context = this.registry.get('context');
    const setup = this.context.matchSetup;
    if (!setup) {
      this.scene.start('menu');
      return;
    }

    this.paused = false;
    this.finished = false;
    this.unsubscribers = [];

    this.inputManager = new InputManager(ControlSchemes).attach();
    this.engine = new MatchEngine({
      rules: this.context.rules,
      settings: this.context.settings,
      bus: this.context.bus,
      setup,
      input: this.inputManager
    });

    this.renderer = new MatchRenderer(this, this.engine, this.context.settings);
    this.hud = new Hud(this, this.engine);
    this.buildPauseOverlay();
    this.bindEvents();

    this.context.audio.resume();
    this.engine.start();

    new MenuInput(this, {
      pause: () => this.togglePause(),
      up: () => this.pauseMove(-1),
      down: () => this.pauseMove(1),
      confirm: () => this.pauseConfirm()
    });

    this.events.once('shutdown', () => this.teardown());
  }

  bindEvents() {
    const bus = this.context.bus;
    const audio = this.context.audio;
    this.unsubscribers.push(
      bus.on(GameEvents.SHOT_MADE, (result) => {
        audio.swish();
        audio.cheer(result.isThree ? 1 : 0.7);
      }),
      bus.on(GameEvents.SHOT_MISSED, () => audio.clank()),
      bus.on(GameEvents.FREE_THROW_RESULT, ({ made }) => (made ? audio.swish() : audio.clank())),
      bus.on(GameEvents.FOUL, () => audio.whistle()),
      bus.on(GameEvents.VIOLATION, () => audio.whistle()),
      bus.on(GameEvents.STEAL, () => audio.pass()),
      bus.on(GameEvents.PASS_STARTED, () => audio.pass()),
      bus.on(GameEvents.BLOCK, () => audio.clank()),
      bus.on(GameEvents.PERIOD_ENDED, () => audio.buzzer()),
      bus.on(GameEvents.MATCH_ENDED, (summary) => this.onMatchEnded(summary))
    );
  }

  buildPauseOverlay() {
    const width = this.scale.width;
    const height = this.scale.height;

    this.pauseLayer = this.add.container(0, 0).setDepth(4000).setVisible(false);
    const shade = this.add.rectangle(width / 2, height / 2, width, height, 0x04070e, 0.82);
    const panel = this.add
      .rectangle(width / 2, height / 2, 420, 300, Theme.colors.panel, 0.96)
      .setStrokeStyle(2, Theme.colors.panelEdge, 1);
    const title = this.add
      .text(width / 2, height / 2 - 104, 'PAUSED', Theme.title(40))
      .setOrigin(0.5, 0.5);

    this.pauseLayer.add([shade, panel, title]);

    this.pauseMenu = new MenuList(this, width / 2, height / 2 - 20, {
      width: 320,
      rowHeight: 52,
      items: [
        { label: 'Resume', onSelect: () => this.togglePause() },
        { label: 'Restart Game', onSelect: () => this.restart() },
        { label: 'Quit to Menu', onSelect: () => this.quit() }
      ]
    });

    this.pauseLayer.add(this.pauseMenu.highlight);
    for (const row of this.pauseMenu.rows) {
      this.pauseLayer.add(row.label);
      this.pauseLayer.add(row.value);
    }
  }

  togglePause() {
    if (this.finished) {
      return;
    }
    this.paused = !this.paused;
    this.pauseLayer.setVisible(this.paused);
    this.inputManager.enabled = !this.paused;
    if (this.paused) {
      this.inputManager.handleBlur();
    }
    this.context.audio.select();
  }

  pauseMove(delta) {
    if (!this.paused) {
      return;
    }
    this.pauseMenu.moveFocus(delta);
    this.context.audio.select();
  }

  pauseConfirm() {
    if (!this.paused) {
      return;
    }
    this.context.audio.confirm();
    this.pauseMenu.select();
  }

  restart() {
    this.paused = false;
    this.scene.restart();
  }

  quit() {
    this.paused = false;
    this.scene.start('menu');
  }

  onMatchEnded(summary) {
    this.finished = true;
    this.context.setLastResult(summary);
    this.context.audio.buzzer();
    this.time.delayedCall(1600, () => this.scene.start('result'));
  }

  update(time, delta) {
    const dt = delta / 1000;
    if (!this.paused && !this.finished) {
      this.engine.update(dt);
    }
    this.renderer.render(this.paused ? 0 : dt);
    this.hud.update(dt);
    this.inputManager.endFrame();
  }

  teardown() {
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe();
    }
    this.unsubscribers = [];
    this.inputManager.detach();
    this.renderer.destroy();
    this.hud.destroy();
    this.pauseMenu.destroy();
  }
}
