export class Vector2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }

  copyFrom(other) {
    this.x = other.x;
    this.y = other.y;
    return this;
  }

  add(other, scale = 1) {
    this.x += other.x * scale;
    this.y += other.y * scale;
    return this;
  }

  scale(factor) {
    this.x *= factor;
    this.y *= factor;
    return this;
  }

  length() {
    return Math.hypot(this.x, this.y);
  }

  normalize() {
    const length = this.length();
    if (length > 0.00001) {
      this.x /= length;
      this.y /= length;
    }
    return this;
  }

  static distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  static direction(from, to) {
    return new Vector2(to.x - from.x, to.y - from.y).normalize();
  }
}
