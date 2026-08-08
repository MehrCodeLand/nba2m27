import Phaser from 'phaser';
import { Theme } from '../ui/Theme.js';
import { MenuInput } from '../ui/MenuInput.js';
import { TeamPanel } from '../ui/TeamPanel.js';
import { MATCH_MODES, MatchSetup } from '../config/MatchSetup.js';

const FOCUS_MODE = 0;
const FOCUS_AWAY = 1;
const FOCUS_HOME = 2;
const FOCUS_START = 3;

export class TeamSelectScene extends Phaser.Scene {
  constructor() {
    super('teamSelect');
  }

  create() {
    this.context = this.registry.get('context');
    this.teams = this.context.teams.all();
    this.focus = FOCUS_MODE;
    this.modeIndex = 0;
    this.awayIndex = 1;
    this.homeIndex = 0;

    const width = this.scale.width;
    const height = this.scale.height;

    this.add.rectangle(width / 2, height / 2, width, height, Theme.colors.background);
    this.add.text(width / 2, 58, 'EXHIBITION', Theme.title(44)).setOrigin(0.5, 0.5);

    this.modePill = this.add
      .rectangle(width / 2, 126, 340, 46, Theme.colors.panel, 0.95)
      .setStrokeStyle(3, Theme.colors.panelEdge, 1);
    this.modeText = this.add
      .text(width / 2, 126, '', Theme.strong(22, Theme.text.accent))
      .setOrigin(0.5, 0.5);

    this.awayPanel = new TeamPanel(this, 330, 400, { width: 430, height: 400 });
    this.homePanel = new TeamPanel(this, 950, 400, { width: 430, height: 400 });

    this.add.text(width / 2, 400, 'VS', Theme.title(56, Theme.text.dim)).setOrigin(0.5, 0.5);
    this.add.text(330, 178, 'AWAY', Theme.body(16, Theme.text.muted)).setOrigin(0.5, 0.5);
    this.add.text(950, 178, 'HOME', Theme.body(16, Theme.text.muted)).setOrigin(0.5, 0.5);

    this.startButton = this.add
      .rectangle(width / 2, 648, 300, 54, Theme.colors.panel, 0.95)
      .setStrokeStyle(3, Theme.colors.panelEdge, 1);
    this.startText = this.add
      .text(width / 2, 648, 'TIP OFF', Theme.strong(26))
      .setOrigin(0.5, 0.5);

    this.add
      .text(
        width / 2,
        height - 26,
        '↑↓ Move      ←→ Change      ENTER Confirm      ESC Back',
        Theme.body(15, Theme.text.dim)
      )
      .setOrigin(0.5, 0.5);

    new MenuInput(this, {
      up: () => this.moveFocus(-1),
      down: () => this.moveFocus(1),
      left: () => this.adjust(-1),
      right: () => this.adjust(1),
      confirm: () => this.confirm(),
      back: () => this.scene.start('menu')
    });

    this.refresh();
  }

  moveFocus(delta) {
    this.focus = Phaser.Math.Clamp(this.focus + delta, FOCUS_MODE, FOCUS_START);
    this.context.audio.select();
    this.refresh();
  }

  adjust(direction) {
    if (this.focus === FOCUS_MODE) {
      this.modeIndex = (this.modeIndex + direction + MATCH_MODES.length) % MATCH_MODES.length;
    } else if (this.focus === FOCUS_AWAY) {
      this.awayIndex = this.cycleTeam(this.awayIndex, direction, this.homeIndex);
    } else if (this.focus === FOCUS_HOME) {
      this.homeIndex = this.cycleTeam(this.homeIndex, direction, this.awayIndex);
    } else {
      return;
    }
    this.context.audio.select();
    this.refresh();
  }

  cycleTeam(current, direction, blockedIndex) {
    const count = this.teams.length;
    let next = current;
    for (let step = 0; step < count; step += 1) {
      next = (next + direction + count) % count;
      if (next !== blockedIndex) {
        return next;
      }
    }
    return current;
  }

  confirm() {
    if (this.focus !== FOCUS_START) {
      this.moveFocus(1);
      return;
    }
    this.context.audio.confirm();
    const setup = new MatchSetup({
      homeTeam: this.teams[this.homeIndex],
      awayTeam: this.teams[this.awayIndex],
      mode: MATCH_MODES[this.modeIndex].id
    });
    this.context.setMatchSetup(setup);
    this.scene.start('match');
  }

  refresh() {
    const mode = MATCH_MODES[this.modeIndex];
    this.modeText.setText(mode.label.toUpperCase());
    this.modePill.setStrokeStyle(3, this.focus === FOCUS_MODE ? Theme.colors.highlight : Theme.colors.panelEdge, 1);

    this.awayPanel.setTeam(this.teams[this.awayIndex]);
    this.homePanel.setTeam(this.teams[this.homeIndex]);
    this.awayPanel.setRole(mode.away === 'cpu' ? 'CPU' : 'PLAYER 2');
    this.homePanel.setRole(mode.home === 'cpu' ? 'CPU' : 'PLAYER 1');
    this.awayPanel.setFocused(this.focus === FOCUS_AWAY);
    this.homePanel.setFocused(this.focus === FOCUS_HOME);

    const startFocused = this.focus === FOCUS_START;
    this.startButton.setStrokeStyle(3, startFocused ? Theme.colors.highlight : Theme.colors.panelEdge, 1);
    this.startText.setColor(startFocused ? Theme.text.accent : Theme.text.muted);
  }
}
