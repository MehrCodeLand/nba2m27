import { Theme } from './Theme.js';
import { hexToNumber, readableTextColor } from '../rendering/ColorUtils.js';

export class TeamPanel {
  constructor(scene, x, y, config) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = config.width ?? 420;
    this.height = config.height ?? 390;
    this.rosterSize = config.rosterSize ?? 5;

    this.frame = scene.add
      .rectangle(x, y, this.width, this.height, Theme.colors.panel, 0.94)
      .setStrokeStyle(3, Theme.colors.panelEdge, 1);

    this.header = scene.add.rectangle(x, y - this.height / 2 + 46, this.width - 8, 84, 0x000000, 1);
    this.stripe = scene.add.rectangle(x, y - this.height / 2 + 90, this.width - 8, 6, 0xffffff, 1);

    this.abbrText = scene.add
      .text(x, y - this.height / 2 + 40, '', Theme.title(46))
      .setOrigin(0.5, 0.5);

    this.nameText = scene.add
      .text(x, y - this.height / 2 + 118, '', Theme.strong(22))
      .setOrigin(0.5, 0.5);

    this.metaText = scene.add
      .text(x, y - this.height / 2 + 146, '', Theme.body(14, Theme.text.muted))
      .setOrigin(0.5, 0.5);

    this.roleText = scene.add
      .text(x, y + this.height / 2 - 26, '', Theme.strong(18, Theme.text.accent))
      .setOrigin(0.5, 0.5);

    this.rosterRows = [];
    for (let index = 0; index < this.rosterSize; index += 1) {
      const rowY = y - this.height / 2 + 186 + index * 30;
      const number = scene.add
        .text(x - this.width / 2 + 28, rowY, '', Theme.strong(17, Theme.text.accent))
        .setOrigin(0, 0.5);
      const name = scene.add
        .text(x - this.width / 2 + 74, rowY, '', Theme.body(17))
        .setOrigin(0, 0.5);
      const position = scene.add
        .text(x + this.width / 2 - 66, rowY, '', Theme.body(15, Theme.text.muted))
        .setOrigin(1, 0.5);
      const overall = scene.add
        .text(x + this.width / 2 - 24, rowY, '', Theme.strong(16, Theme.text.primary))
        .setOrigin(1, 0.5);
      this.rosterRows.push({ number, name, position, overall });
    }
  }

  setTeam(team) {
    const primary = hexToNumber(team.colors.primary);
    const secondary = hexToNumber(team.colors.secondary);
    this.header.setFillStyle(primary, 1);
    this.stripe.setFillStyle(secondary, 1);
    this.abbrText.setText(team.abbr);
    this.abbrText.setColor(readableTextColor(team.colors.primary));
    this.nameText.setText(team.fullName.toUpperCase());
    this.metaText.setText(`${team.conference}  ·  ${team.arena}  ·  OVR ${team.overall}`);

    const starters = team.starters(this.rosterSize);
    this.rosterRows.forEach((row, index) => {
      const player = starters[index];
      if (!player) {
        row.number.setText('');
        row.name.setText('');
        row.position.setText('');
        row.overall.setText('');
        return;
      }
      row.number.setText(`#${player.number}`);
      row.name.setText(player.name);
      row.position.setText(player.position);
      row.overall.setText(String(player.overall));
    });
    return this;
  }

  setRole(text) {
    this.roleText.setText(text);
    return this;
  }

  setFocused(focused) {
    this.frame.setStrokeStyle(3, focused ? Theme.colors.highlight : Theme.colors.panelEdge, 1);
    this.frame.setScale(focused ? 1.02 : 1);
    return this;
  }
}
