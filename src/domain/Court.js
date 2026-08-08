import { Vector2 } from './Vector2.js';

export const LEFT_BASKET = 0;
export const RIGHT_BASKET = 1;

export class Court {
  constructor(spec) {
    this.length = spec.length;
    this.width = spec.width;
    this.rimInset = spec.rimInset;
    this.rimHeight = spec.rimHeight;
    this.rimRadius = spec.rimRadius;
    this.threePointRadius = spec.threePointRadius;
    this.threePointCornerY = spec.threePointCornerY;
    this.threePointCornerX = spec.threePointCornerX;
    this.freeThrowLineX = spec.freeThrowLineX;
    this.freeThrowCircleRadius = spec.freeThrowCircleRadius;
    this.paintHalfWidth = spec.paintHalfWidth;
    this.restrictedAreaRadius = spec.restrictedAreaRadius;
    this.centerCircleRadius = spec.centerCircleRadius;

    this.centerX = this.length / 2;
    this.centerY = this.width / 2;
    this.hoops = [
      new Vector2(this.rimInset, this.centerY),
      new Vector2(this.length - this.rimInset, this.centerY)
    ];
  }

  hoop(basketIndex) {
    return this.hoops[basketIndex];
  }

  center() {
    return new Vector2(this.centerX, this.centerY);
  }

  attackSign(basketIndex) {
    return basketIndex === RIGHT_BASKET ? 1 : -1;
  }

  distanceToHoop(point, basketIndex) {
    return Vector2.distance(point, this.hoops[basketIndex]);
  }

  isThreePointShot(point, basketIndex) {
    const hoop = this.hoops[basketIndex];
    const cornerBoundaryX =
      basketIndex === LEFT_BASKET ? this.threePointCornerX : this.length - this.threePointCornerX;
    const insideCornerZone =
      basketIndex === LEFT_BASKET ? point.x <= cornerBoundaryX : point.x >= cornerBoundaryX;

    if (insideCornerZone) {
      return Math.abs(point.y - this.centerY) >= this.centerY - this.threePointCornerY;
    }
    return Vector2.distance(point, hoop) >= this.threePointRadius;
  }

  isInsidePaint(point, basketIndex) {
    const withinWidth = Math.abs(point.y - this.centerY) <= this.paintHalfWidth;
    const withinLength =
      basketIndex === LEFT_BASKET ? point.x <= this.freeThrowLineX : point.x >= this.length - this.freeThrowLineX;
    return withinWidth && withinLength;
  }

  isInBounds(point, margin = 0) {
    return (
      point.x >= margin &&
      point.x <= this.length - margin &&
      point.y >= margin &&
      point.y <= this.width - margin
    );
  }

  clamp(point, margin = 0.6) {
    point.x = Math.min(this.length - margin, Math.max(margin, point.x));
    point.y = Math.min(this.width - margin, Math.max(margin, point.y));
    return point;
  }

  isFrontcourt(point, basketIndex, margin = 0) {
    return basketIndex === RIGHT_BASKET
      ? point.x > this.centerX + margin
      : point.x < this.centerX - margin;
  }

  freeThrowSpot(basketIndex) {
    const x = basketIndex === LEFT_BASKET ? this.freeThrowLineX : this.length - this.freeThrowLineX;
    return new Vector2(x, this.centerY);
  }
}
