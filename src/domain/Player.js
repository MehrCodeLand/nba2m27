export class Player {
  constructor({ id, number, name, position, height, ratings }) {
    this.id = id;
    this.number = number;
    this.name = name;
    this.position = position;
    this.height = height;
    this.ratings = { ...ratings };
  }

  static fromRecord(record) {
    return new Player(record);
  }

  rating(key) {
    return this.ratings[key] ?? 60;
  }

  normalized(key) {
    return this.rating(key) / 99;
  }

  get lastName() {
    const parts = this.name.split(' ');
    return parts[parts.length - 1];
  }

  get overall() {
    const keys = ['speed', 'inside', 'midrange', 'three', 'steal', 'rebound', 'pass'];
    const total = keys.reduce((sum, key) => sum + this.rating(key), 0);
    return Math.round(total / keys.length);
  }
}
