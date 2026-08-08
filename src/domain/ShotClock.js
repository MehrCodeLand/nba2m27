export class ShotClock {
  constructor(duration) {
    this.duration = duration;
    this.remaining = duration;
    this.running = false;
  }

  reset(seconds = this.duration) {
    this.remaining = Math.min(this.duration, seconds);
    return this.remaining;
  }

  resetOffensiveRebound() {
    this.remaining = Math.min(this.duration, Math.max(14, Math.floor(this.duration * 0.58)));
    return this.remaining;
  }

  start() {
    this.running = true;
  }

  stop() {
    this.running = false;
  }

  tick(delta) {
    if (!this.running) {
      return false;
    }
    this.remaining = Math.max(0, this.remaining - delta);
    if (this.remaining <= 0) {
      this.running = false;
      return true;
    }
    return false;
  }

  get isCritical() {
    return this.remaining <= 5;
  }

  format() {
    if (this.remaining >= 10) {
      return String(Math.ceil(this.remaining));
    }
    return this.remaining.toFixed(1);
  }
}
