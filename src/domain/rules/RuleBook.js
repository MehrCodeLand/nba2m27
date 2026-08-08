import { Court } from '../Court.js';

export class RuleBook {
  constructor(payload) {
    this.court = new Court(payload.court);
    this.scoring = { ...payload.scoring };
    this.fouls = { ...payload.fouls };
    this.violations = { ...payload.violations };
    this.physics = { ...payload.physics };
    this.shooting = { ...payload.shooting };
  }

  shotValue(point, basketIndex) {
    return this.court.isThreePointShot(point, basketIndex)
      ? this.scoring.outsideArc
      : this.scoring.insideArc;
  }

  isInBonus(teamFouls) {
    return teamFouls >= this.fouls.bonusThreshold;
  }

  hasFouledOut(personalFouls) {
    return personalFouls >= this.fouls.foulOutLimit;
  }
}
