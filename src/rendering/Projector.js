export class Projector {
  constructor(viewWidth, viewHeight) {
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.camera = { x: 47, y: -46, z: 27 };
    this.pitch = 0.3;
    this.focal = 1200;
    this.horizon = viewHeight * 0.38;
    this.cosPitch = Math.cos(this.pitch);
    this.sinPitch = Math.sin(this.pitch);
    this.scratch = { x: 0, y: 0, scale: 1, depth: 1, visible: true };
  }

  setViewport(width, height) {
    this.viewWidth = width;
    this.viewHeight = height;
  }

  setPitch(pitch) {
    this.pitch = pitch;
    this.cosPitch = Math.cos(pitch);
    this.sinPitch = Math.sin(pitch);
  }

  setCamera(x, y, z) {
    this.camera.x = x;
    this.camera.y = y;
    this.camera.z = z;
  }

  calibrate({ nearY, farY, nearAnchor, farAnchor }) {
    const nearRatio = this.groundRatio(nearY);
    const farRatio = this.groundRatio(farY);
    const span = farRatio - nearRatio;
    if (Math.abs(span) < 0.0001) {
      return;
    }
    const band = (nearAnchor - farAnchor) * this.viewHeight;
    this.focal = band / span;
    this.horizon = nearAnchor * this.viewHeight + this.focal * nearRatio;
  }

  groundRatio(worldY) {
    const dy = worldY - this.camera.y;
    const dz = -this.camera.z;
    const forward = dy * this.cosPitch - dz * this.sinPitch;
    const up = dy * this.sinPitch + dz * this.cosPitch;
    return up / forward;
  }

  project(worldX, worldY, worldZ = 0, out = this.scratch) {
    const dx = worldX - this.camera.x;
    const dy = worldY - this.camera.y;
    const dz = worldZ - this.camera.z;

    const forward = dy * this.cosPitch - dz * this.sinPitch;
    const up = dy * this.sinPitch + dz * this.cosPitch;

    if (forward < 1) {
      out.visible = false;
      out.x = 0;
      out.y = 0;
      out.scale = 0;
      out.depth = 0;
      return out;
    }

    const scale = this.focal / forward;
    out.x = this.viewWidth / 2 + dx * scale;
    out.y = this.horizon - up * scale;
    out.scale = scale;
    out.depth = forward;
    out.visible = true;
    return out;
  }

  projectPoint(worldX, worldY, worldZ = 0) {
    const result = this.project(worldX, worldY, worldZ, { x: 0, y: 0, scale: 1, depth: 1, visible: true });
    return result;
  }

  depthToLayer(depth) {
    return 1000 - depth;
  }
}
