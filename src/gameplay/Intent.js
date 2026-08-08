import { Vector2 } from '../domain/Vector2.js';

export class Intent {
  constructor() {
    this.move = new Vector2();
    this.sprint = false;
    this.shootHeld = false;
    this.shootReleased = false;
    this.passPressed = false;
    this.stealPressed = false;
    this.switchPressed = false;
  }

  reset() {
    this.move.set(0, 0);
    this.sprint = false;
    this.shootHeld = false;
    this.shootReleased = false;
    this.passPressed = false;
    this.stealPressed = false;
    this.switchPressed = false;
    return this;
  }

  seek(from, to, arriveRadius = 1.2) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance < arriveRadius) {
      this.move.set(0, 0);
      return this;
    }
    this.move.set(dx / distance, dy / distance);
    return this;
  }
}
