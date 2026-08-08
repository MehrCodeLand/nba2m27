import Phaser from 'phaser';
import { Theme } from '../ui/Theme.js';
import { MenuList } from '../ui/MenuList.js';
import { MenuInput } from '../ui/MenuInput.js';

function formatClock(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('settings');
  }

  create() {
    this.context = this.registry.get('context');
    const settings = this.context.settings;
    const width = this.scale.width;
    const height = this.scale.height;

    this.add.rectangle(width / 2, height / 2, width, height, Theme.colors.background);
    this.add.text(width / 2, 66, 'SETTINGS', Theme.title(44)).setOrigin(0.5, 0.5);

    this.add
      .rectangle(width / 2, 400, 720, 560, Theme.colors.panel, 0.9)
      .setStrokeStyle(2, Theme.colors.panelEdge, 1);

    this.menu = new MenuList(this, width / 2, 172, {
      width: 640,
      rowHeight: 44,
      items: [
        {
          label: 'Quarters',
          value: () => String(settings.get('quarterCount')),
          onLeft: () => settings.step('quarterCount', -1),
          onRight: () => settings.step('quarterCount', 1)
        },
        {
          label: 'Quarter Length',
          value: () => formatClock(settings.get('quarterSeconds')),
          onLeft: () => settings.step('quarterSeconds', -1),
          onRight: () => settings.step('quarterSeconds', 1)
        },
        {
          label: 'Shot Clock',
          value: () => `${settings.get('shotClockSeconds')}s`,
          onLeft: () => settings.step('shotClockSeconds', -1),
          onRight: () => settings.step('shotClockSeconds', 1)
        },
        {
          label: 'Backcourt Timer',
          value: () => `${settings.get('backcourtSeconds')}s`,
          onLeft: () => settings.step('backcourtSeconds', -1),
          onRight: () => settings.step('backcourtSeconds', 1)
        },
        {
          label: 'Players Per Side',
          value: () => `${settings.get('playersPerSide')} v ${settings.get('playersPerSide')}`,
          onLeft: () => settings.step('playersPerSide', -1),
          onRight: () => settings.step('playersPerSide', 1)
        },
        {
          label: 'Difficulty',
          value: () => settings.difficultyLabel(),
          onLeft: () => settings.cycle('difficulty', settings.difficulties),
          onRight: () => settings.cycle('difficulty', settings.difficulties)
        },
        {
          label: 'Game Speed',
          value: () => `${settings.get('gameSpeed').toFixed(1)}x`,
          onLeft: () => settings.step('gameSpeed', -1),
          onRight: () => settings.step('gameSpeed', 1)
        },
        {
          label: 'Camera',
          value: () => settings.cameraModeLabel(),
          onLeft: () => settings.cycle('cameraMode', settings.cameraModes),
          onRight: () => settings.cycle('cameraMode', settings.cameraModes)
        },
        {
          label: 'Player Names',
          value: () => (settings.get('showPlayerNames') ? 'On' : 'Off'),
          onLeft: () => settings.toggle('showPlayerNames'),
          onRight: () => settings.toggle('showPlayerNames')
        },
        {
          label: 'Sound Effects',
          value: () => (settings.get('sfxEnabled') ? 'On' : 'Off'),
          onLeft: () => this.toggleSound(),
          onRight: () => this.toggleSound()
        },
        {
          label: 'Restore Defaults',
          value: () => 'ENTER',
          onSelect: () => this.restoreDefaults()
        },
        {
          label: 'Back',
          value: () => 'ESC',
          onSelect: () => this.scene.start('menu')
        }
      ]
    });

    this.add
      .text(
        width / 2,
        height - 40,
        '↑↓ Navigate      ←→ Adjust      ENTER Select      ESC Back',
        Theme.body(15, Theme.text.dim)
      )
      .setOrigin(0.5, 0.5);

    new MenuInput(this, {
      up: () => this.move(-1),
      down: () => this.move(1),
      left: () => this.adjust(-1),
      right: () => this.adjust(1),
      confirm: () => this.menu.select(),
      back: () => this.scene.start('menu')
    });
  }

  move(delta) {
    this.menu.moveFocus(delta);
    this.context.audio.select();
  }

  adjust(direction) {
    this.menu.adjust(direction);
    this.context.audio.select();
  }

  toggleSound() {
    const enabled = this.context.settings.toggle('sfxEnabled');
    this.context.audio.setEnabled(enabled);
    if (enabled) {
      this.context.audio.confirm();
    }
  }

  restoreDefaults() {
    this.context.settings.reset();
    this.context.audio.setEnabled(this.context.settings.get('sfxEnabled'));
    this.menu.refresh();
  }
}
