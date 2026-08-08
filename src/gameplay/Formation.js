const OFFENSE_SPOTS = [
  { depth: 26, lane: 0 },
  { depth: 18, lane: 16 },
  { depth: 18, lane: -16 },
  { depth: 13, lane: 10 },
  { depth: 8, lane: -7 }
];

const BACKCOURT_SPOTS = [
  { depth: 62, lane: 0 },
  { depth: 56, lane: 14 },
  { depth: 56, lane: -14 },
  { depth: 48, lane: 8 },
  { depth: 44, lane: -6 }
];

export class Formation {
  constructor(court) {
    this.court = court;
  }

  offensiveSpot(lineupIndex, basketIndex, spread = 1) {
    const spot = OFFENSE_SPOTS[lineupIndex % OFFENSE_SPOTS.length];
    return this.toWorld(spot, basketIndex, spread);
  }

  transitionSpot(lineupIndex, basketIndex) {
    const spot = BACKCOURT_SPOTS[lineupIndex % BACKCOURT_SPOTS.length];
    return this.toWorld(spot, basketIndex, 1);
  }

  inboundSpot(lineupIndex, basketIndex) {
    const spot = OFFENSE_SPOTS[lineupIndex % OFFENSE_SPOTS.length];
    return this.toWorld({ depth: spot.depth * 0.85 + 6, lane: spot.lane }, basketIndex, 1);
  }

  defensiveSpot(target, basketIndex, tightness = 3.4) {
    const hoop = this.court.hoop(basketIndex);
    const dx = hoop.x - target.x;
    const dy = hoop.y - target.y;
    const distance = Math.hypot(dx, dy) || 1;
    return {
      x: target.x + (dx / distance) * tightness,
      y: target.y + (dy / distance) * tightness
    };
  }

  reboundSpot(lineupIndex, basketIndex) {
    const hoop = this.court.hoop(basketIndex);
    const sign = this.court.attackSign(basketIndex);
    const lanes = [-7, 7, -3.5, 3.5, 0];
    const depths = [7, 7, 11, 11, 14];
    return {
      x: hoop.x - sign * depths[lineupIndex % depths.length],
      y: hoop.y + lanes[lineupIndex % lanes.length]
    };
  }

  freeThrowSpot(lineupIndex, basketIndex, isShooting) {
    const hoop = this.court.hoop(basketIndex);
    const sign = this.court.attackSign(basketIndex);
    if (isShooting) {
      return { x: hoop.x - sign * (this.court.freeThrowLineX - this.court.rimInset), y: hoop.y };
    }
    const lanes = [-8, 8, -8, 8, 0];
    const depths = [8, 8, 12, 12, 20];
    return {
      x: hoop.x - sign * depths[lineupIndex % depths.length],
      y: hoop.y + lanes[lineupIndex % lanes.length]
    };
  }

  toWorld(spot, basketIndex, spread) {
    const hoop = this.court.hoop(basketIndex);
    const sign = this.court.attackSign(basketIndex);
    const x = hoop.x - sign * spot.depth;
    const y = hoop.y + spot.lane * spread;
    return {
      x: Math.min(this.court.length - 3, Math.max(3, x)),
      y: Math.min(this.court.width - 3, Math.max(3, y))
    };
  }
}
