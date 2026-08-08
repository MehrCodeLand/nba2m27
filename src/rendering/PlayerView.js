import { TextureFactory, PlayerPose } from './TextureFactory.js';

const TEXTURE_HEIGHT = 124;
const TEXTURE_BODY_RATIO = 1.15;
const CHEST_OFFSET = 74;
const RUN_POSES = TextureFactory.runPoses();

export class PlayerView {
  constructor(scene, actor, projector, options) {
    this.scene = scene;
    this.actor = actor;
    this.projector = projector;
    this.variant = actor.lineupIndex % 2;
    this.teamId = options.teamId;
    this.accentColor = options.accentColor;
    this.isHumanSide = options.isHumanSide;

    this.shadow = scene.add.image(0, 0, 'shadow').setOrigin(0.5, 0.5).setDepth(5);
    this.ring = scene.add
      .image(0, 0, 'selection-ring')
      .setOrigin(0.5, 0.5)
      .setDepth(6)
      .setTint(options.accentColor)
      .setVisible(false);

    this.currentPose = PlayerPose.IDLE;
    this.sprite = scene.add
      .sprite(0, 0, TextureFactory.playerKey(this.teamId, this.variant, this.currentPose))
      .setOrigin(0.5, 1);

    this.numberText = scene.add
      .text(0, 0, String(actor.number), {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: options.numberColor
      })
      .setOrigin(0.5, 0.5);

    this.nameTag = scene.add
      .text(0, 0, actor.player.lastName.toUpperCase(), {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '16px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4
      })
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.scratch = { x: 0, y: 0, scale: 1, depth: 1, visible: true };
  }

  poseFor(isDefending) {
    const actor = this.actor;
    if (actor.charging || actor.armRaise > 0.35) {
      return PlayerPose.SHOOT;
    }
    const speed = actor.velocity.length();
    if (speed > 2.2) {
      const index = Math.floor(actor.animationPhase * 0.6) % RUN_POSES.length;
      return RUN_POSES[index];
    }
    if (isDefending) {
      return PlayerPose.DEFEND;
    }
    return PlayerPose.IDLE;
  }

  update(context) {
    const actor = this.actor;
    const projected = this.projector.project(actor.position.x, actor.position.y, 0, this.scratch);

    if (!projected.visible) {
      this.setVisible(false);
      return;
    }
    this.setVisible(true);

    const pose = this.poseFor(context.isDefending);
    if (pose !== this.currentPose) {
      this.currentPose = pose;
      this.sprite.setTexture(TextureFactory.playerKey(this.teamId, this.variant, pose));
    }

    const spriteScale = (actor.heightFeet * TEXTURE_BODY_RATIO * projected.scale) / TEXTURE_HEIGHT;
    const layer = this.projector.depthToLayer(projected.depth);

    this.sprite.setPosition(projected.x, projected.y);
    this.sprite.setScale(spriteScale);
    this.sprite.setFlipX(actor.facing < 0);
    this.sprite.setDepth(layer);

    const chestY = projected.y - CHEST_OFFSET * spriteScale;
    this.numberText.setPosition(projected.x + actor.facing * 1.5 * spriteScale, chestY);
    this.numberText.setScale(spriteScale * 0.62);
    this.numberText.setDepth(layer + 0.1);

    this.shadow.setPosition(projected.x, projected.y);
    this.shadow.setDisplaySize(projected.scale * 3.6, projected.scale * 1.5);
    this.shadow.setAlpha(0.5);

    const isPlayerControlled = actor.controlled && this.isHumanSide;
    this.ring.setVisible(isPlayerControlled && context.showRing);
    if (this.ring.visible) {
      this.ring.setPosition(projected.x, projected.y);
      this.ring.setDisplaySize(projected.scale * 4.6, projected.scale * 2.1);
      this.ring.setAlpha(0.45 + Math.sin(context.time * 6) * 0.2);
    }

    const showName = context.showNames || isPlayerControlled;
    this.nameTag.setVisible(showName);
    if (showName) {
      const headY = projected.y - actor.heightFeet * TEXTURE_BODY_RATIO * projected.scale - 6;
      this.nameTag.setPosition(projected.x, headY);
      this.nameTag.setScale(Math.min(1, Math.max(0.5, projected.scale / 18)));
      this.nameTag.setDepth(layer + 0.2);
    }
  }

  setVisible(visible) {
    this.sprite.setVisible(visible);
    this.shadow.setVisible(visible);
    this.numberText.setVisible(visible);
    if (!visible) {
      this.ring.setVisible(false);
      this.nameTag.setVisible(false);
    }
  }

  destroy() {
    this.sprite.destroy();
    this.shadow.destroy();
    this.ring.destroy();
    this.numberText.destroy();
    this.nameTag.destroy();
  }
}
