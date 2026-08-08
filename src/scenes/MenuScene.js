import Phaser from 'phaser';
import { Theme } from '../ui/Theme.js';
import { MenuList } from '../ui/MenuList.js';
import { MenuInput } from '../ui/MenuInput.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  create() {
    this.context = this.registry.get('context');
    const width = this.scale.width;
    const height = this.scale.height;

    this.add.rectangle(width / 2, height / 2, width, height, Theme.colors.background);
    this.buildBackdrop(width, height);

    this.add
      .text(width / 2, 150, 'NBA 2M27', Theme.title(88))
      .setOrigin(0.5, 0.5)
      .setStroke('#0a0e18', 8);
    this.add
      .text(width / 2, 214, 'ARCADE BASKETBALL PROTOTYPE', Theme.body(18, Theme.text.accent))
      .setOrigin(0.5, 0.5);

    this.menu = new MenuList(this, width / 2, 330, {
      width: 460,
      items: [
        { label: 'Play Exhibition', onSelect: () => this.startFlow('teamSelect') },
        { label: 'Settings', onSelect: () => this.startFlow('settings') },
        { label: 'Controls', onSelect: () => this.startFlow('controls') }
      ]
    });

    this.add
      .text(
        width / 2,
        height - 56,
        '↑↓ Navigate      ENTER Select',
        Theme.body(16, Theme.text.dim)
      )
      .setOrigin(0.5, 0.5);

    new MenuInput(this, {
      up: () => this.moveFocus(-1),
      down: () => this.moveFocus(1),
      confirm: () => this.confirm()
    });
  }

  buildBackdrop(width, height) {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x0d1424, 1);
    graphics.fillRect(0, height * 0.62, width, height * 0.38);
    graphics.lineStyle(2, 0x1d2942, 1);
    for (let index = 0; index < 14; index += 1) {
      const y = height * 0.62 + index * 22;
      graphics.lineBetween(0, y, width, y);
    }

    const ball = this.add.image(width * 0.82, height * 0.34, 'ball').setScale(1.6).setAlpha(0.9);
    this.tweens.add({
      targets: ball,
      y: height * 0.3,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    this.tweens.add({
      targets: ball,
      angle: 360,
      duration: 6000,
      repeat: -1
    });
  }

  moveFocus(delta) {
    this.menu.moveFocus(delta);
    this.context.audio.select();
  }

  confirm() {
    this.context.audio.resume();
    this.context.audio.confirm();
    this.menu.select();
  }

  startFlow(sceneKey) {
    this.scene.start(sceneKey);
  }
}
