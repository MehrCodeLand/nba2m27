import Phaser from 'phaser';
import { Theme } from '../ui/Theme.js';
import { MenuInput } from '../ui/MenuInput.js';
import { CONTROL_HINTS } from '../config/Controls.js';

export class ControlsScene extends Phaser.Scene {
  constructor() {
    super('controls');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;

    this.add.rectangle(width / 2, height / 2, width, height, Theme.colors.background);
    this.add.text(width / 2, 92, 'CONTROLS', Theme.title(52)).setOrigin(0.5, 0.5);

    const panel = this.add
      .rectangle(width / 2, height / 2 + 10, 780, 400, Theme.colors.panel, 0.92)
      .setStrokeStyle(2, Theme.colors.panelEdge, 1);

    const left = panel.x - 340;
    const headerY = panel.y - 150;

    this.add.text(left, headerY, 'ACTION', Theme.strong(18, Theme.text.accent)).setOrigin(0, 0.5);
    this.add
      .text(left + 340, headerY, 'PLAYER 1', Theme.strong(18, Theme.text.accent))
      .setOrigin(0.5, 0.5);
    this.add
      .text(left + 560, headerY, 'PLAYER 2', Theme.strong(18, Theme.text.accent))
      .setOrigin(0.5, 0.5);

    CONTROL_HINTS.forEach((hint, index) => {
      const y = headerY + 52 + index * 46;
      this.add.text(left, y, hint.action, Theme.body(20)).setOrigin(0, 0.5);
      this.add.text(left + 340, y, hint.p1, Theme.strong(20, Theme.text.accent)).setOrigin(0.5, 0.5);
      this.add.text(left + 560, y, hint.p2, Theme.strong(20, Theme.text.accent)).setOrigin(0.5, 0.5);
    });

    this.add
      .text(
        panel.x,
        panel.y + 152,
        'Hold Shoot to charge the meter and release inside the green window for the best chance.',
        Theme.body(15, Theme.text.muted)
      )
      .setOrigin(0.5, 0.5);

    this.add
      .text(width / 2, height - 56, 'ESC Back', Theme.body(16, Theme.text.dim))
      .setOrigin(0.5, 0.5);

    new MenuInput(this, {
      back: () => this.scene.start('menu'),
      confirm: () => this.scene.start('menu')
    });
  }
}
