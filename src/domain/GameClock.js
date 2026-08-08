export class GameClock {
  constructor(periodCount, periodSeconds) {
    this.periodCount = periodCount;
    this.regulationPeriods = periodCount;
    this.periodSeconds = periodSeconds;
    this.period = 1;
    this.remaining = periodSeconds;
    this.running = false;
  }

  start() {
    this.running = true;
  }

  stop() {
    this.running = false;
  }

  tick(delta) {
    if (!this.running) {
      return false;
    }
    this.remaining = Math.max(0, this.remaining - delta);
    if (this.remaining <= 0) {
      this.running = false;
      return true;
    }
    return false;
  }

  get isFinalPeriod() {
    return this.period >= this.periodCount;
  }

  get expired() {
    return this.remaining <= 0;
  }

  advancePeriod() {
    if (this.isFinalPeriod) {
      return false;
    }
    this.period += 1;
    this.remaining = this.periodSeconds;
    this.running = false;
    return true;
  }

  startOvertime(seconds) {
    this.period += 1;
    this.periodCount = this.period;
    this.remaining = seconds;
    this.running = false;
  }

  get periodLabel() {
    return GameClock.labelFor(this.period, this.regulationPeriods);
  }

  static labelFor(period, regulationPeriods) {
    if (period <= regulationPeriods) {
      return `Q${period}`;
    }
    const overtimeIndex = period - regulationPeriods;
    return overtimeIndex === 1 ? 'OT' : `${overtimeIndex}OT`;
  }

  format() {
    const totalTenths = Math.ceil(this.remaining * 10);
    const minutes = Math.floor(totalTenths / 600);
    const seconds = Math.floor((totalTenths % 600) / 10);
    const tenths = totalTenths % 10;
    if (this.remaining < 60) {
      return `${seconds}.${tenths}`;
    }
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }
}
