const BALL_DIAMETER = 0.95;

export class BallView {
  constructor(scene, ball, projector) {
    this.scene = scene;
    this.ball = ball;
    this.projector = projector;
    this.sprite = scene.add.image(0, 0, 'ball').setOrigin(0.5, 0.5);
    this.shadow = scene.add.image(0, 0, 'shadow').setOrigin(0.5, 0.5).setDepth(4);
    this.scratch = { x: 0, y: 0, scale: 1, depth: 1, visible: true };
    this.groundScratch = { x: 0, y: 0, scale: 1, depth: 1, visible: true };
  }

  update() {
    const ball = this.ball;
    const projected = this.projector.project(ball.position.x, ball.position.y, ball.height, this.scratch);
    const ground = this.projector.project(ball.position.x, ball.position.y, 0, this.groundScratch);

    if (!projected.visible) {
      this.sprite.setVisible(false);
      this.shadow.setVisible(false);
      return;
    }

    this.sprite.setVisible(true);
    this.sprite.setPosition(projected.x, projected.y);
    this.sprite.setDisplaySize(projected.scale * BALL_DIAMETER, projected.scale * BALL_DIAMETER);
    this.sprite.setRotation(ball.spin);
    this.sprite.setDepth(this.projector.depthToLayer(projected.depth) + 0.3);

    this.shadow.setVisible(ground.visible);
    if (ground.visible) {
      const fade = Math.max(0.08, 0.45 - ball.height * 0.03);
      const spread = 1 + ball.height * 0.05;
      this.shadow.setPosition(ground.x, ground.y);
      this.shadow.setDisplaySize(ground.scale * 1.5 * spread, ground.scale * 0.7 * spread);
      this.shadow.setAlpha(fade);
    }
  }

  destroy() {
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
