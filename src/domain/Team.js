import { Player } from './Player.js';

const LINEUP_ORDER = ['PG', 'SG', 'SF', 'PF', 'C'];

export class Team {
  constructor({ id, city, name, abbr, conference, arena, colors, players }) {
    this.id = id;
    this.city = city;
    this.name = name;
    this.abbr = abbr;
    this.conference = conference;
    this.arena = arena;
    this.colors = { ...colors };
    this.players = players.map((record) => Player.fromRecord(record));
  }

  static fromRecord(record) {
    return new Team(record);
  }

  get fullName() {
    return `${this.city} ${this.name}`;
  }

  get overall() {
    const starters = this.starters(5);
    const total = starters.reduce((sum, player) => sum + player.overall, 0);
    return Math.round(total / Math.max(1, starters.length));
  }

  starters(count = 5) {
    const remaining = [...this.players];
    const lineup = [];

    for (const slot of LINEUP_ORDER) {
      const index = remaining.findIndex((player) => player.position === slot);
      if (index >= 0) {
        lineup.push(remaining.splice(index, 1)[0]);
      }
    }

    while (lineup.length < this.players.length && remaining.length > 0) {
      lineup.push(remaining.shift());
    }

    return lineup.slice(0, count);
  }
}
