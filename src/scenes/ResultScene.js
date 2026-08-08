import Phaser from 'phaser';
import { Theme } from '../ui/Theme.js';
import { MenuList } from '../ui/MenuList.js';
import { MenuInput } from '../ui/MenuInput.js';
import { hexToNumber, readableTextColor } from '../rendering/ColorUtils.js';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('result');
  }

  create() {
    this.context = this.registry.get('context');
    const summary = this.context.lastResult;
    if (!summary) {
      this.scene.start('menu');
      return;
    }

    const width = this.scale.width;
    const height = this.scale.height;
    this.add.rectangle(width / 2, height / 2, width, height, Theme.colors.background);
    this.add.text(width / 2, 52, 'FINAL', Theme.title(40, Theme.text.accent)).setOrigin(0.5, 0.5);

    this.buildScoreline(summary, width);
    this.buildPeriodTable(summary, width);
    this.buildLeaders(summary.away, 330, 372);
    this.buildLeaders(summary.home, 950, 372);

    this.menu = new MenuList(this, width / 2, 570, {
      width: 380,
      rowHeight: 40,
      items: [
        { label: 'Rematch', onSelect: () => this.scene.start('match') },
        { label: 'Change Teams', onSelect: () => this.scene.start('teamSelect') },
        { label: 'Main Menu', onSelect: () => this.scene.start('menu') }
      ]
    });

    this.add
      .text(width / 2, height - 26, '↑↓ Navigate      ENTER Select', Theme.body(15, Theme.text.dim))
      .setOrigin(0.5, 0.5);

    new MenuInput(this, {
      up: () => this.move(-1),
      down: () => this.move(1),
      confirm: () => this.confirm(),
      back: () => this.scene.start('menu')
    });
  }

  buildScoreline(summary, width) {
    const winner = summary.home.score === summary.away.score
      ? null
      : summary.home.score > summary.away.score
        ? 'home'
        : 'away';

    this.buildTeamBadge(summary.away, width / 2 - 250, 138, winner === 'away');
    this.buildTeamBadge(summary.home, width / 2 + 250, 138, winner === 'home');

    this.add
      .text(width / 2 - 110, 138, String(summary.away.score), Theme.title(64))
      .setOrigin(0.5, 0.5);
    this.add
      .text(width / 2 + 110, 138, String(summary.home.score), Theme.title(64))
      .setOrigin(0.5, 0.5);
    this.add.text(width / 2, 138, '—', Theme.title(40, Theme.text.dim)).setOrigin(0.5, 0.5);
  }

  buildTeamBadge(entry, x, y, isWinner) {
    const team = entry.team;
    this.add
      .rectangle(x, y, 190, 76, hexToNumber(team.colors.primary), 1)
      .setStrokeStyle(3, hexToNumber(team.colors.secondary), 1);
    this.add
      .text(x, y - 10, team.abbr, Theme.title(34, readableTextColor(team.colors.primary)))
      .setOrigin(0.5, 0.5);
    this.add
      .text(x, y + 22, isWinner ? 'WINNER' : entry.isHuman ? 'PLAYER' : 'CPU', {
        ...Theme.body(13, readableTextColor(team.colors.primary))
      })
      .setOrigin(0.5, 0.5)
      .setAlpha(isWinner ? 1 : 0.7);
  }

  buildPeriodTable(summary, width) {
    const startX = width / 2 - 200;
    const y = 236;
    const columnWidth = 62;

    summary.periodLabels.forEach((label, index) => {
      this.add
        .text(startX + 120 + index * columnWidth, y, label, Theme.body(15, Theme.text.muted))
        .setOrigin(0.5, 0.5);
    });
    this.add
      .text(startX + 120 + summary.periodLabels.length * columnWidth, y, 'T', Theme.strong(15, Theme.text.accent))
      .setOrigin(0.5, 0.5);

    [summary.away, summary.home].forEach((entry, row) => {
      const rowY = y + 32 + row * 30;
      this.add.text(startX, rowY, entry.team.abbr, Theme.strong(18)).setOrigin(0, 0.5);
      entry.line.forEach((points, index) => {
        this.add
          .text(startX + 120 + index * columnWidth, rowY, String(points), Theme.body(17))
          .setOrigin(0.5, 0.5);
      });
      this.add
        .text(
          startX + 120 + summary.periodLabels.length * columnWidth,
          rowY,
          String(entry.score),
          Theme.strong(18, Theme.text.accent)
        )
        .setOrigin(0.5, 0.5);
    });
  }

  buildLeaders(entry, x, y) {
    this.add
      .rectangle(x, y + 62, 430, 190, Theme.colors.panel, 0.9)
      .setStrokeStyle(2, Theme.colors.panelEdge, 1);
    this.add
      .text(x, y - 12, `${entry.team.abbr} LEADERS`, Theme.strong(18, Theme.text.accent))
      .setOrigin(0.5, 0.5);

    const headers = ['PTS', 'REB', 'AST', 'STL'];
    headers.forEach((label, index) => {
      this.add
        .text(x + 44 + index * 44, y + 16, label, Theme.body(13, Theme.text.dim))
        .setOrigin(0.5, 0.5);
    });

    entry.players.slice(0, 4).forEach((player, index) => {
      const rowY = y + 44 + index * 30;
      this.add
        .text(x - 200, rowY, `#${player.number} ${player.name}`, Theme.body(16))
        .setOrigin(0, 0.5);
      const values = [player.points, player.rebounds, player.assists, player.steals];
      values.forEach((value, column) => {
        this.add
          .text(x + 44 + column * 44, rowY, String(value), Theme.body(16, Theme.text.muted))
          .setOrigin(0.5, 0.5);
      });
    });
  }

  move(delta) {
    this.menu.moveFocus(delta);
    this.context.audio.select();
  }

  confirm() {
    this.context.audio.confirm();
    this.menu.select();
  }
}
