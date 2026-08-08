const EMPTY_LINE = {
  points: 0,
  fieldGoalsMade: 0,
  fieldGoalsAttempted: 0,
  threesMade: 0,
  threesAttempted: 0,
  freeThrowsMade: 0,
  freeThrowsAttempted: 0,
  rebounds: 0,
  assists: 0,
  steals: 0,
  blocks: 0,
  turnovers: 0,
  fouls: 0
};

export class BoxScore {
  constructor() {
    this.lines = new Map();
    this.meta = new Map();
  }

  register(playerId, meta) {
    if (!this.lines.has(playerId)) {
      this.lines.set(playerId, { ...EMPTY_LINE });
      this.meta.set(playerId, meta);
    }
    return this.lines.get(playerId);
  }

  line(playerId) {
    return this.lines.get(playerId) ?? this.register(playerId, { name: 'Unknown', side: null });
  }

  add(playerId, key, amount = 1) {
    const line = this.line(playerId);
    line[key] += amount;
    return line[key];
  }

  recordShot(playerId, made, value) {
    const line = this.line(playerId);
    line.fieldGoalsAttempted += 1;
    if (value === 3) {
      line.threesAttempted += 1;
    }
    if (made) {
      line.fieldGoalsMade += 1;
      line.points += value;
      if (value === 3) {
        line.threesMade += 1;
      }
    }
  }

  recordFreeThrow(playerId, made) {
    const line = this.line(playerId);
    line.freeThrowsAttempted += 1;
    if (made) {
      line.freeThrowsMade += 1;
      line.points += 1;
    }
  }

  forSide(side) {
    const rows = [];
    for (const [playerId, line] of this.lines.entries()) {
      const meta = this.meta.get(playerId);
      if (meta?.side === side) {
        rows.push({ playerId, ...meta, ...line });
      }
    }
    return rows.sort((a, b) => b.points - a.points);
  }
}
