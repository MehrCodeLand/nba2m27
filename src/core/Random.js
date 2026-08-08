export class Random {
  constructor(seed = Date.now()) {
    this.state = seed >>> 0 || 1;
  }

  next() {
    this.state ^= this.state << 13;
    this.state >>>= 0;
    this.state ^= this.state >>> 17;
    this.state ^= this.state << 5;
    this.state >>>= 0;
    return this.state / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  chance(probability) {
    return this.next() < probability;
  }

  pick(items) {
    return items[Math.floor(this.next() * items.length)];
  }

  weighted(items, weightOf) {
    let total = 0;
    for (const item of items) {
      total += Math.max(0, weightOf(item));
    }
    if (total <= 0) {
      return this.pick(items);
    }
    let roll = this.next() * total;
    for (const item of items) {
      roll -= Math.max(0, weightOf(item));
      if (roll <= 0) {
        return item;
      }
    }
    return items[items.length - 1];
  }
}

export const random = new Random();
