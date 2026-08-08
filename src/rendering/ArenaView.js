export class ArenaView {
  constructor(scene, court, projector, palette) {
    this.scene = scene;
    this.court = court;
    this.projector = projector;
    this.palette = palette;

    const width = scene.scale.width;
    const height = scene.scale.height;

    this.backdrop = scene.add
      .rectangle(width / 2, height / 2, width, height, 0x070a12)
      .setDepth(-2);

    this.crowd = scene.add
      .tileSprite(width / 2, 0, width, 10, 'crowd')
      .setOrigin(0.5, 0)
      .setDepth(-1);

    this.ledBoard = scene.add
      .rectangle(width / 2, 0, width, 8, palette.led)
      .setOrigin(0.5, 0)
      .setDepth(0);

    this.ledText = scene.add
      .text(width / 2, 0, palette.ledText, {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff'
      })
      .setOrigin(0.5, 0.5)
      .setDepth(0.1)
      .setAlpha(0.6);

    this.layout();
  }

  layout() {
    const height = this.scene.scale.height;
    const farEdge = this.projector.projectPoint(this.projector.camera.x, this.court.width + 6, 0);
    const boardTop = Math.max(0, farEdge.y - 20);

    this.crowd.setSize(this.scene.scale.width, Math.max(20, boardTop));
    this.crowd.setPosition(this.scene.scale.width / 2, 0);
    this.crowd.setTileScale(1.35, 1.35);

    this.ledBoard.setPosition(this.scene.scale.width / 2, boardTop);
    this.ledBoard.setSize(this.scene.scale.width, 20);
    this.ledText.setPosition(this.scene.scale.width / 2, boardTop + 10);

    this.backdrop.setPosition(this.scene.scale.width / 2, height / 2);
    this.backdrop.setSize(this.scene.scale.width, height);
  }

  update(cameraX) {
    this.crowd.tilePositionX = cameraX * 6.5;
  }

  destroy() {
    this.backdrop.destroy();
    this.crowd.destroy();
    this.ledBoard.destroy();
    this.ledText.destroy();
  }
}
