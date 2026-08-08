export class Scoreboard {
  constructor(sides) {
    this.scores = new Map();
    this.periodScores = new Map();
    this.teamFouls = new Map();

    for (const side of sides) {
      this.scores.set(side, 0);
      this.periodScores.set(side, []);
      this.teamFouls.set(side, 0);
    }
  }

  score(side) {
    return this.scores.get(side) ?? 0;
  }

  addPoints(side, points, period) {
    this.scores.set(side, this.score(side) + points);
    const line = this.periodScores.get(side);
    while (line.length < period) {
      line.push(0);
    }
    line[period - 1] += points;
  }

  fouls(side) {
    return this.teamFouls.get(side) ?? 0;
  }

  addFoul(side) {
    this.teamFouls.set(side, this.fouls(side) + 1);
    return this.fouls(side);
  }

  resetPeriodFouls() {
    for (const side of this.teamFouls.keys()) {
      this.teamFouls.set(side, 0);
    }
  }

  isTied(sides) {
    return this.score(sides[0]) === this.score(sides[1]);
  }

  lineFor(side, periodCount) {
    const line = [...(this.periodScores.get(side) ?? [])];
    while (line.length < periodCount) {
      line.push(0);
    }
    return line;
  }
}
