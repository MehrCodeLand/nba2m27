import Phaser from 'phaser';
import { TextureFactory } from '../rendering/TextureFactory.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create() {
    TextureFactory.buildBall(this);
    TextureFactory.buildShadow(this);
    TextureFactory.buildSelectionRing(this);
    TextureFactory.buildCrowd(this);

    const splash = document.getElementById('boot-splash');
    if (splash) {
      splash.classList.add('hidden');
      window.setTimeout(() => splash.remove(), 600);
    }

    this.scene.start('menu');
  }
}
