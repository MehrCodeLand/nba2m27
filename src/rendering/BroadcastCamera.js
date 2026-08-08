import { Projector } from './Projector.js';

const PRESETS = {
  broadcast: {
    distance: 46,
    height: 27,
    pitch: 0.3,
    nearAnchor: 0.94,
    farAnchor: 0.39,
    follow: 2.6,
    lead: 0.16,
    sway: 3.5
  },
  wide: {
    distance: 58,
    height: 34,
    pitch: 0.33,
    nearAnchor: 0.9,
    farAnchor: 0.48,
    follow: 1.9,
    lead: 0.1,
    sway: 2
  },
  low: {
    distance: 30,
    height: 11,
    pitch: 0.1,
    nearAnchor: 0.96,
    farAnchor: 0.38,
    follow: 3.4,
    lead: 0.2,
    sway: 5
  }
};

const NEAR_EDGE = -3;
const FAR_EDGE = 5;

export class BroadcastCamera {
  constructor(court, viewWidth, viewHeight, mode = 'broadcast') {
    this.court = court;
    this.projector = new Projector(viewWidth, viewHeight);
    this.targetX = court.centerX;
    this.currentX = court.centerX;
    this.shake = 0;
    this.setMode(mode);
  }

  setMode(mode) {
    this.preset = PRESETS[mode] ?? PRESETS.broadcast;
    this.projector.setPitch(this.preset.pitch);
    this.projector.setCamera(this.currentX, -this.preset.distance, this.preset.height);
    this.projector.calibrate({
      nearY: NEAR_EDGE,
      farY: this.court.width + FAR_EDGE,
      nearAnchor: this.preset.nearAnchor,
      farAnchor: this.preset.farAnchor
    });
    return this;
  }

  resize(width, height) {
    this.projector.setViewport(width, height);
    this.projector.calibrate({
      nearY: NEAR_EDGE,
      farY: this.court.width + FAR_EDGE,
      nearAnchor: this.preset.nearAnchor,
      farAnchor: this.preset.farAnchor
    });
  }

  follow(focusX, focusVelocityX, dt) {
    const lead = focusVelocityX * this.preset.lead;
    const desired = Math.min(
      this.court.length - 16,
      Math.max(16, this.court.centerX + (focusX + lead - this.court.centerX) * 0.82)
    );
    this.targetX = desired;
    const blend = Math.min(1, this.preset.follow * dt);
    this.currentX += (this.targetX - this.currentX) * blend;
    this.shake = Math.max(0, this.shake - dt * 3);
    const offset = this.shake > 0 ? Math.sin(this.shake * 40) * this.shake * this.preset.sway * 0.1 : 0;
    this.projector.setCamera(this.currentX + offset, -this.preset.distance, this.preset.height);
  }

  punch(amount = 0.5) {
    this.shake = Math.min(1, this.shake + amount);
  }

  get x() {
    return this.currentX;
  }
}
