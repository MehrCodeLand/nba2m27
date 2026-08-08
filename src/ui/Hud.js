import { Theme } from './Theme.js';
import { hexToNumber, readableTextColor } from '../rendering/ColorUtils.js';
import { GameEvents } from '../core/GameEvents.js';
import { SideId } from '../gameplay/TeamSide.js';
import { MatchPhase } from '../gameplay/MatchPhase.js';

const BAR_WIDTH = 620;
const BAR_HEIGHT = 68;

export class Hud {
  constructor(scene, engine) {
    this.scene = scene;
    this.engine = engine;
    this.announcement = null;
    this.unsubscribers = [];

    const width = scene.scale.width;
    const height = scene.scale.height;
    const barY = height - 52;

    this.container = scene.add.container(0, 0).setDepth(3000);

    const backing = scene.add
      .rectangle(width / 2, barY, BAR_WIDTH, BAR_HEIGHT, 0x0a1020, 0.88)
      .setStrokeStyle(2, 0x2b3752, 0.9);
    this.container.add(backing);

    const away = engine.sides[SideId.AWAY].team;
    const home = engine.sides[SideId.HOME].team;

    this.buildTeamChip(width / 2 - BAR_WIDTH / 2 + 92, barY, away);
    this.buildTeamChip(width / 2 + BAR_WIDTH / 2 - 92, barY, home);

    this.awayScore = scene.add
      .text(width / 2 - 118, barY - 4, '0', Theme.strong(40))
      .setOrigin(0.5, 0.5);
    this.homeScore = scene.add
      .text(width / 2 + 118, barY - 4, '0', Theme.strong(40))
      .setOrigin(0.5, 0.5);

    this.clockText = scene.add
      .text(width / 2, barY - 12, '0:00', Theme.strong(30, Theme.text.accent))
      .setOrigin(0.5, 0.5);
    this.periodText = scene.add
      .text(width / 2, barY + 14, 'Q1', Theme.body(16, Theme.text.muted))
      .setOrigin(0.5, 0.5);

    this.shotClockBacking = scene.add
      .rectangle(width / 2, barY - BAR_HEIGHT / 2 - 18, 74, 30, 0x0a1020, 0.9)
      .setStrokeStyle(2, 0x2b3752, 0.9);
    this.shotClockText = scene.add
      .text(width / 2, barY - BAR_HEIGHT / 2 - 18, '24', Theme.strong(20, Theme.text.primary))
      .setOrigin(0.5, 0.5);

    const foulY = barY - BAR_HEIGHT / 2 - 12;
    this.awayFouls = scene.add
      .text(width / 2 - BAR_WIDTH / 2 + 6, foulY, '', Theme.body(13, Theme.text.dim))
      .setOrigin(0, 0.5);
    this.homeFouls = scene.add
      .text(width / 2 + BAR_WIDTH / 2 - 6, foulY, '', Theme.body(13, Theme.text.dim))
      .setOrigin(1, 0.5);

    this.container.add([
      this.awayScore,
      this.homeScore,
      this.clockText,
      this.periodText,
      this.shotClockBacking,
      this.shotClockText,
      this.awayFouls,
      this.homeFouls
    ]);

    this.banner = scene.add
      .text(width / 2, 104, '', Theme.strong(34, Theme.text.primary))
      .setOrigin(0.5, 0.5)
      .setDepth(3001)
      .setAlpha(0)
      .setStroke('#04070e', 6);

    this.meter = scene.add.graphics().setDepth(3002);
    this.controlLabels = new Map();
    this.buildControlLabels();
    this.bindEvents();
  }

  buildTeamChip(x, y, team) {
    const primary = hexToNumber(team.colors.primary);
    const chip = this.scene.add
      .rectangle(x, y, 96, 44, primary, 1)
      .setStrokeStyle(2, hexToNumber(team.colors.secondary), 1);
    const label = this.scene.add
      .text(x, y, team.abbr, Theme.strong(24, readableTextColor(team.colors.primary)))
      .setOrigin(0.5, 0.5);
    this.container.add([chip, label]);
    return { chip, label };
  }

  buildControlLabels() {
    const width = this.scene.scale.width;
    for (const side of this.engine.sideList) {
      if (!side.isHuman) {
        continue;
      }
      const isHome = side.id === SideId.HOME;
      const label = this.scene.add
        .text(isHome ? width - 24 : 24, 24, '', Theme.body(16, Theme.text.muted))
        .setOrigin(isHome ? 1 : 0, 0)
        .setDepth(3001);
      this.controlLabels.set(side.id, label);
    }
  }

  bindEvents() {
    this.unsubscribers.push(
      this.engine.bus.on(GameEvents.ANNOUNCE, ({ text, duration }) => {
        this.announcement = { text, duration, age: 0 };
        this.banner.setText(text);
      })
    );
  }

  update(dt) {
    const engine = this.engine;
    this.awayScore.setText(String(engine.scoreboard.score(SideId.AWAY)));
    this.homeScore.setText(String(engine.scoreboard.score(SideId.HOME)));
    this.clockText.setText(engine.clock.format());
    this.periodText.setText(engine.clock.periodLabel);

    const shotClockVisible = engine.phase === MatchPhase.LIVE || engine.phase === MatchPhase.DEAD_BALL;
    this.shotClockText.setText(engine.shotClock.format());
    this.shotClockText.setColor(engine.shotClock.isCritical ? '#ff5a5f' : Theme.text.primary);
    this.shotClockBacking.setVisible(shotClockVisible);
    this.shotClockText.setVisible(shotClockVisible);

    this.awayFouls.setText(this.foulLabel(SideId.AWAY));
    this.homeFouls.setText(this.foulLabel(SideId.HOME));

    this.updateBanner(dt);
    this.updateControlLabels();
    this.updateMeter();
  }

  foulLabel(sideId) {
    const fouls = this.engine.scoreboard.fouls(sideId);
    const bonus = this.engine.rules.isInBonus(fouls);
    return bonus ? `FOULS ${fouls}  BONUS` : `FOULS ${fouls}`;
  }

  updateBanner(dt) {
    if (!this.announcement) {
      this.banner.setAlpha(Math.max(0, this.banner.alpha - dt * 2));
      return;
    }
    this.announcement.age += dt;
    const { age, duration } = this.announcement;
    if (age >= duration) {
      this.announcement = null;
      return;
    }
    const fadeIn = Math.min(1, age * 6);
    const fadeOut = Math.min(1, (duration - age) * 3);
    this.banner.setAlpha(Math.min(fadeIn, fadeOut));
  }

  updateControlLabels() {
    for (const [sideId, label] of this.controlLabels.entries()) {
      const side = this.engine.sides[sideId];
      const actor = side.controlledActor;
      if (!actor) {
        label.setText('');
        continue;
      }
      label.setText(`${side.team.abbr}  #${actor.number} ${actor.player.lastName.toUpperCase()}`);
      label.setColor(actor.hasBall ? Theme.text.accent : Theme.text.muted);
    }
  }

  updateMeter() {
    this.meter.clear();
    const charging = this.findChargingActor();
    if (!charging) {
      return;
    }

    const width = this.scene.scale.width;
    const meterWidth = 240;
    const meterHeight = 12;
    const x = width / 2 - meterWidth / 2;
    const y = this.scene.scale.height - 112;
    const max = this.engine.rules.shooting.maxChargeSeconds;
    const ratio = Math.min(1, charging.shotCharge / max);
    const idealStart = 0.74 - this.engine.rules.shooting.releaseWindow / max / 2;
    const idealWidth = this.engine.rules.shooting.releaseWindow / max;

    this.meter.fillStyle(0x0a1020, 0.85);
    this.meter.fillRect(x - 3, y - 3, meterWidth + 6, meterHeight + 6);
    this.meter.fillStyle(0x2b3752, 1);
    this.meter.fillRect(x, y, meterWidth, meterHeight);
    this.meter.fillStyle(0x3ddc84, 0.85);
    this.meter.fillRect(x + meterWidth * idealStart, y, meterWidth * idealWidth, meterHeight);
    this.meter.fillStyle(0xffb020, 1);
    this.meter.fillRect(x, y, meterWidth * ratio, meterHeight);
  }

  findChargingActor() {
    for (const side of this.engine.sideList) {
      if (!side.isHuman) {
        continue;
      }
      for (const actor of side.actors) {
        if (actor.charging && actor.controlled) {
          return actor;
        }
      }
    }
    return null;
  }

  destroy() {
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe();
    }
    this.unsubscribers = [];
    this.container.destroy(true);
    this.banner.destroy();
    this.meter.destroy();
    for (const label of this.controlLabels.values()) {
      label.destroy();
    }
    this.controlLabels.clear();
  }
}
