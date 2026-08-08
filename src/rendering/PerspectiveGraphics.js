export class PerspectiveGraphics {
  constructor(scene, projector, depth = 1) {
    this.scene = scene;
    this.projector = projector;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(depth);
    this.scratch = { x: 0, y: 0, scale: 1, depth: 1, visible: true };
  }

  point(x, y, z = 0) {
    const projected = this.projector.project(x, y, z, this.scratch);
    return { x: projected.x, y: projected.y, scale: projected.scale };
  }

  polygon(points) {
    return points.map((entry) => this.point(entry[0], entry[1], entry[2] ?? 0));
  }

  fillShape(points, color, alpha = 1) {
    const projected = this.polygon(points);
    this.graphics.fillStyle(color, alpha);
    this.graphics.beginPath();
    this.graphics.moveTo(projected[0].x, projected[0].y);
    for (let index = 1; index < projected.length; index += 1) {
      this.graphics.lineTo(projected[index].x, projected[index].y);
    }
    this.graphics.closePath();
    this.graphics.fillPath();
  }

  strokeShape(points, widthFeet, color, alpha = 1, close = false) {
    const projected = this.polygon(points);
    let totalScale = 0;
    for (const entry of projected) {
      totalScale += entry.scale;
    }
    const averageScale = totalScale / projected.length;
    this.graphics.lineStyle(Math.max(1, averageScale * widthFeet), color, alpha);
    this.graphics.beginPath();
    this.graphics.moveTo(projected[0].x, projected[0].y);
    for (let index = 1; index < projected.length; index += 1) {
      this.graphics.lineTo(projected[index].x, projected[index].y);
    }
    if (close) {
      this.graphics.closePath();
    }
    this.graphics.strokePath();
  }

  arcPoints(centerX, centerY, radius, startAngle, endAngle, segments = 30, height = 0) {
    const points = [];
    for (let index = 0; index <= segments; index += 1) {
      const angle = startAngle + ((endAngle - startAngle) * index) / segments;
      points.push([centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius, height]);
    }
    return points;
  }

  clear() {
    this.graphics.clear();
  }

  setDepth(depth) {
    this.graphics.setDepth(depth);
  }

  destroy() {
    this.graphics.destroy();
  }
}
