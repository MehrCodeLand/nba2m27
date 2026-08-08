import { Theme } from './Theme.js';

export class MenuList {
  constructor(scene, x, y, config) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = config.width ?? 520;
    this.rowHeight = config.rowHeight ?? 46;
    this.items = config.items;
    this.focus = 0;
    this.rows = [];

    this.highlight = scene.add
      .rectangle(x, y, this.width, this.rowHeight - 6, Theme.colors.highlight, 0.16)
      .setOrigin(0.5, 0.5)
      .setStrokeStyle(2, Theme.colors.highlight, 0.75);

    this.items.forEach((item, index) => {
      const rowY = y + index * this.rowHeight;
      const label = scene.add
        .text(x - this.width / 2 + 22, rowY, item.label, Theme.strong(21))
        .setOrigin(0, 0.5);
      const value = scene.add
        .text(x + this.width / 2 - 22, rowY, item.value ? item.value() : '', Theme.body(20, Theme.text.accent))
        .setOrigin(1, 0.5);
      const hint = item.hint
        ? scene.add
            .text(x + this.width / 2 + 24, rowY, item.hint, Theme.body(14, Theme.text.dim))
            .setOrigin(0, 0.5)
        : null;
      this.rows.push({ label, value, hint, item });
    });

    this.refresh();
  }

  get activeItem() {
    return this.items[this.focus];
  }

  moveFocus(delta) {
    const count = this.items.length;
    this.focus = (this.focus + delta + count) % count;
    this.refresh();
    return this.activeItem;
  }

  adjust(direction) {
    const item = this.activeItem;
    if (direction < 0 && item.onLeft) {
      item.onLeft();
    }
    if (direction > 0 && item.onRight) {
      item.onRight();
    }
    this.refresh();
  }

  select() {
    const item = this.activeItem;
    if (item.onSelect) {
      item.onSelect();
    }
    this.refresh();
  }

  refresh() {
    this.rows.forEach((row, index) => {
      const active = index === this.focus;
      row.label.setColor(active ? Theme.text.primary : Theme.text.muted);
      if (row.item.value) {
        row.value.setText(row.item.value());
      }
      row.value.setColor(active ? Theme.text.accent : Theme.text.muted);
      if (row.hint) {
        row.hint.setVisible(active);
      }
    });
    this.highlight.setPosition(this.x, this.y + this.focus * this.rowHeight);
  }

  destroy() {
    this.highlight.destroy();
    for (const row of this.rows) {
      row.label.destroy();
      row.value.destroy();
      row.hint?.destroy();
    }
    this.rows = [];
  }
}
