import { Vector2 } from '../domain/Vector2.js';

export class ShotResolver {
  constructor(ruleBook, rng) {
    this.rules = ruleBook;
    this.rng = rng;
  }

  zoneFor(distance, isThree) {
    if (isThree) {
      return 'three';
    }
    return distance <= 9 ? 'inside' : 'midrange';
  }

  baseFor(zone) {
    const shooting = this.rules.shooting;
    if (zone === 'inside') {
      return shooting.baseMakeInside;
    }
    if (zone === 'midrange') {
      return shooting.baseMakeMid;
    }
    return shooting.baseMakeThree;
  }

  nearestDefender(shooter, defenders) {
    let nearest = null;
    let best = Infinity;
    for (const defender of defenders) {
      const distance = Vector2.distance(shooter.position, defender.position);
      if (distance < best) {
        best = distance;
        nearest = defender;
      }
    }
    return { defender: nearest, distance: best };
  }

  evaluate({ shooter, defenders, basketIndex, charge, accuracyScale = 1 }) {
    const court = this.rules.court;
    const shooting = this.rules.shooting;
    const distance = court.distanceToHoop(shooter.position, basketIndex);
    const isThree = court.isThreePointShot(shooter.position, basketIndex);
    const zone = this.zoneFor(distance, isThree);
    const value = isThree ? this.rules.scoring.outsideArc : this.rules.scoring.insideArc;

    const { defender, distance: defenderDistance } = this.nearestDefender(shooter, defenders);
    const contestFactor = Math.max(
      0,
      Math.min(1, 1 - defenderDistance / this.rules.physics.contestRange)
    );

    const ratingKey = zone === 'three' ? 'three' : zone === 'inside' ? 'inside' : 'midrange';
    const ratingBonus = (shooter.player.normalized(ratingKey) - 0.62) * 0.62;

    const idealCharge = shooting.maxChargeSeconds * 0.74;
    const timingError = Math.abs(charge - idealCharge);
    const timingQuality = Math.max(0, 1 - timingError / shooting.releaseWindow);
    const timingBonus = timingQuality * shooting.timingBonus - (charge < 0.12 ? 0.14 : 0);

    const movementPenalty = shooter.isMoving() ? shooting.movementPenalty : 0;
    const contestPenalty = contestFactor * shooting.contestPenalty;
    const heightPenalty = defender
      ? contestFactor * Math.max(0, defender.heightFeet - shooter.heightFeet) * 0.06
      : 0;
    const fatiguePenalty = (1 - shooter.fatigue) * 0.16;
    const rangePenalty = Math.max(0, distance - 26) * 0.022;

    const probability = Math.max(
      0.03,
      Math.min(
        0.97,
        (this.baseFor(zone) +
          ratingBonus +
          timingBonus -
          contestPenalty -
          heightPenalty -
          movementPenalty -
          fatiguePenalty -
          rangePenalty) *
          accuracyScale
      )
    );

    const made = this.rng.chance(probability);
    const blocked =
      !made &&
      defender !== null &&
      defenderDistance < 3.2 &&
      this.rng.chance(0.1 + defender.player.normalized('steal') * 0.1 + contestFactor * 0.08);

    const fouled =
      !blocked &&
      contestFactor > 0.45 &&
      this.rng.chance(this.rules.fouls.shootingFoulChance * (zone === 'inside' ? 1.6 : 0.7));

    return {
      shooter,
      defender,
      made,
      blocked,
      fouled,
      value,
      zone,
      distance,
      isThree,
      probability,
      timingQuality,
      contestFactor
    };
  }

  freeThrowMake(shooter, accuracyScale = 1) {
    const base = 0.42 + shooter.player.normalized('freeThrow') * 0.52;
    const fatiguePenalty = (1 - shooter.fatigue) * 0.08;
    return this.rng.chance(Math.max(0.15, Math.min(0.98, (base - fatiguePenalty) * accuracyScale)));
  }
}
