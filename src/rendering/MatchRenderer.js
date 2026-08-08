import { BroadcastCamera } from './BroadcastCamera.js';
import { ArenaView } from './ArenaView.js';
import { CourtView } from './CourtView.js';
import { HoopView } from './HoopView.js';
import { PlayerView } from './PlayerView.js';
import { BallView } from './BallView.js';
import { TextureFactory } from './TextureFactory.js';
import { hexToNumber, readableTextColor } from './ColorUtils.js';
import { GameEvents } from '../core/GameEvents.js';
import { SideId } from '../gameplay/TeamSide.js';

export class MatchRenderer {
  constructor(scene, engine, settings) {
    this.scene = scene;
    this.engine = engine;
    this.settings = settings;
    this.time = 0;
    this.popups = [];
    this.unsubscribers = [];

    const homeTeam = engine.sides[SideId.HOME].team;
    const awayTeam = engine.sides[SideId.AWAY].team;

    this.palette = {
      centerCircle: hexToNumber(homeTeam.colors.primary),
      paint: hexToNumber(homeTeam.colors.primary),
      led: hexToNumber(homeTeam.colors.secondary),
      ledText: `${awayTeam.fullName.toUpperCase()}   AT   ${homeTeam.fullName.toUpperCase()}`
    };

    this.camera = new BroadcastCamera(
      engine.court,
      scene.scale.width,
      scene.scale.height,
      settings.get('cameraMode')
    );
    this.projector = this.camera.projector;

    TextureFactory.buildBall(scene);
    TextureFactory.buildShadow(scene);
    TextureFactory.buildSelectionRing(scene);
    TextureFactory.buildCrowd(scene);
    TextureFactory.buildTeamTextures(scene, homeTeam);
    TextureFactory.buildTeamTextures(scene, awayTeam);

    this.arena = new ArenaView(scene, engine.court, this.projector, this.palette);
    this.courtView = new CourtView(scene, engine.court, this.projector, this.palette);
    this.hoops = [
      new HoopView(scene, engine.court, this.projector, 0),
      new HoopView(scene, engine.court, this.projector, 1)
    ];

    this.playerViews = [];
    for (const side of engine.sideList) {
      const accent = hexToNumber(side.team.colors.secondary);
      const numberColor = readableTextColor(side.team.colors.primary);
      for (const actor of side.actors) {
        this.playerViews.push(
          new PlayerView(scene, actor, this.projector, {
            teamId: side.team.id,
            accentColor: accent,
            numberColor,
            isHumanSide: side.isHuman
          })
        );
      }
    }

    this.ballView = new BallView(scene, engine.ball, this.projector);
    this.bindEvents();
  }

  bindEvents() {
    const bus = this.engine.bus;
    this.unsubscribers.push(
      bus.on(GameEvents.SHOT_MADE, (result) => this.onShotMade(result)),
      bus.on(GameEvents.FREE_THROW_RESULT, ({ shooter, made }) => {
        if (made) {
          this.onFreeThrowMade(shooter);
        }
      })
    );
  }

  onShotMade(result) {
    const side = this.engine.sides[result.shooter.side];
    const hoop = this.engine.court.hoop(side.basketIndex);
    this.hoops[side.basketIndex].splash(1);
    this.camera.punch(result.isThree ? 0.7 : 0.4);
    this.spawnPopup(hoop.x, hoop.y, 11.5, `+${result.value}`, side.team.colors.secondary);
  }

  onFreeThrowMade(shooter) {
    const side = this.engine.sides[shooter.side];
    const hoop = this.engine.court.hoop(side.basketIndex);
    this.hoops[side.basketIndex].splash(0.7);
    this.spawnPopup(hoop.x, hoop.y, 11.5, '+1', side.team.colors.secondary);
  }

  spawnPopup(worldX, worldY, worldZ, text, color) {
    const label = this.scene.add
      .text(0, 0, text, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color,
        stroke: '#000000',
        strokeThickness: 5
      })
      .setOrigin(0.5, 0.5)
      .setDepth(2000);
    this.popups.push({ label, worldX, worldY, worldZ, life: 1.2, age: 0 });
  }

  updatePopups(dt) {
    for (let index = this.popups.length - 1; index >= 0; index -= 1) {
      const popup = this.popups[index];
      popup.age += dt;
      if (popup.age >= popup.life) {
        popup.label.destroy();
        this.popups.splice(index, 1);
        continue;
      }
      const progress = popup.age / popup.life;
      const projected = this.projector.projectPoint(
        popup.worldX,
        popup.worldY,
        popup.worldZ + progress * 4
      );
      popup.label.setPosition(projected.x, projected.y);
      popup.label.setAlpha(1 - progress * progress);
      popup.label.setScale(Math.min(1.2, 0.6 + progress * 1.4));
    }
  }

  focusPoint() {
    const ball = this.engine.ball;
    const holder = ball.holder;
    return {
      x: ball.position.x,
      velocityX: holder ? holder.velocity.x : 0
    };
  }

  render(dt) {
    this.time += dt;
    const focus = this.focusPoint();
    this.camera.follow(focus.x, focus.velocityX, dt);

    this.arena.update(this.camera.x);
    this.courtView.draw();

    for (const hoop of this.hoops) {
      hoop.update(dt);
      hoop.draw();
    }

    const offenseId = this.engine.offenseId;
    const showNames = this.settings.get('showPlayerNames');
    const context = {
      time: this.time,
      showNames,
      showRing: true,
      isDefending: false
    };

    for (const view of this.playerViews) {
      context.isDefending = view.actor.side !== offenseId;
      view.update(context);
    }

    this.ballView.update();
    this.updatePopups(dt);
  }

  resize(width, height) {
    this.camera.resize(width, height);
    this.arena.layout();
  }

  destroy() {
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe();
    }
    this.unsubscribers = [];
    for (const popup of this.popups) {
      popup.label.destroy();
    }
    this.popups = [];
    for (const view of this.playerViews) {
      view.destroy();
    }
    this.playerViews = [];
    this.ballView.destroy();
    for (const hoop of this.hoops) {
      hoop.destroy();
    }
    this.courtView.destroy();
    this.arena.destroy();
  }
}
