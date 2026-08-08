import { Vector2 } from '../domain/Vector2.js';

export const BallMode = Object.freeze({
  HELD: 'held',
  PASS: 'pass',
  SHOT: 'shot',
  LOOSE: 'loose',
  DEAD: 'dead'
});

export class Ball {
  constructor() {
    this.position = new Vector2();
    this.height = 1.4;
    this.mode = BallMode.DEAD;
    this.holder = null;
    this.lastHolder = null;
    this.flight = null;
    this.dribblePhase = 0;
    this.spin = 0;
    this.looseVelocity = { x: 0, y: 0, z: 0 };
    this.looseAge = 0;
  }

  attachTo(actor) {
    if (this.holder && this.holder !== actor) {
      this.holder.hasBall = false;
    }
    this.holder = actor;
    this.lastHolder = actor;
    this.mode = BallMode.HELD;
    this.flight = null;
    actor.hasBall = true;
    this.position.copyFrom(actor.position);
    return this;
  }

  detach() {
    if (this.holder) {
      this.holder.hasBall = false;
      this.lastHolder = this.holder;
    }
    this.holder = null;
    return this;
  }

  launch({ target, targetHeight, duration, apex, mode, onArrive, meta }) {
    const start = { x: this.position.x, y: this.position.y, z: this.height };
    this.detach();
    this.mode = mode;
    this.flight = {
      start,
      target: { x: target.x, y: target.y, z: targetHeight },
      duration: Math.max(0.12, duration),
      elapsed: 0,
      apex,
      onArrive: onArrive ?? null,
      meta: meta ?? {}
    };
    return this;
  }

  update(dt) {
    if (this.mode === BallMode.HELD && this.holder) {
      this.followHolder(dt);
      return null;
    }

    if (this.mode === BallMode.LOOSE) {
      this.updateLoose(dt);
      return null;
    }

    if (!this.flight) {
      return null;
    }

    this.flight.elapsed += dt;
    const t = Math.min(1, this.flight.elapsed / this.flight.duration);
    const { start, target, apex } = this.flight;

    this.position.set(start.x + (target.x - start.x) * t, start.y + (target.y - start.y) * t);
    this.height = start.z + (target.z - start.z) * t + apex * 4 * t * (1 - t);
    this.spin += dt * 12;

    if (t >= 1) {
      const finished = this.flight;
      this.flight = null;
      if (finished.onArrive) {
        finished.onArrive(finished.meta);
      }
      return finished;
    }
    return null;
  }

  followHolder(dt) {
    const holder = this.holder;
    this.dribblePhase += dt * (6 + holder.velocity.length() * 0.35);
    const offset = 0.9 * holder.facing;
    this.position.set(holder.position.x + offset, holder.position.y + 0.4);
    if (holder.charging || holder.armRaise > 0.4) {
      this.height = 5.2 + holder.armRaise * 2.4;
    } else {
      this.height = 1.35 + Math.abs(Math.sin(this.dribblePhase)) * 1.9;
    }
  }

  updateLoose(dt) {
    this.looseAge += dt;
    this.looseVelocity.z -= 32 * dt;
    this.position.x += this.looseVelocity.x * dt;
    this.position.y += this.looseVelocity.y * dt;
    this.height += this.looseVelocity.z * dt;
    this.spin += dt * 6;

    if (this.height <= 0.4) {
      this.height = 0.4;
      this.looseVelocity.z = Math.abs(this.looseVelocity.z) * 0.52;
      this.looseVelocity.x *= 0.72;
      this.looseVelocity.y *= 0.72;
      if (this.looseVelocity.z < 1.6) {
        this.looseVelocity.z = 0;
        this.looseVelocity.x *= 0.9;
        this.looseVelocity.y *= 0.9;
      }
    }
  }

  setLoose(position, height = 2.4, velocity = null) {
    this.detach();
    this.mode = BallMode.LOOSE;
    this.position.copyFrom(position);
    this.height = height;
    this.flight = null;
    this.looseAge = 0;
    this.looseVelocity = velocity ?? { x: 0, y: 0, z: 0 };
    return this;
  }

  setDead(position) {
    this.detach();
    this.mode = BallMode.DEAD;
    this.position.copyFrom(position);
    this.height = 1.4;
    this.flight = null;
    return this;
  }
}
