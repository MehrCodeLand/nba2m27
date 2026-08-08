export class SettingsStore {
  constructor(dataSource) {
    this.dataSource = dataSource;
    this.defaults = {};
    this.ranges = {};
    this.difficulties = [];
    this.cameraModes = [];
    this.values = {};
  }

  async load() {
    const payload = await this.dataSource.fetchSettings();
    this.defaults = { ...payload.defaults };
    this.ranges = payload.ranges ?? {};
    this.difficulties = payload.difficulties ?? [];
    this.cameraModes = payload.cameraModes ?? [];

    const persisted = this.dataSource.readPersistedSettings?.() ?? null;
    this.values = { ...this.defaults, ...(persisted ?? {}) };
    return this.values;
  }

  get(key) {
    return this.values[key];
  }

  all() {
    return { ...this.values };
  }

  set(key, value) {
    this.values[key] = value;
    this.persist();
    return value;
  }

  step(key, direction) {
    const range = this.ranges[key];
    if (!range) {
      return this.values[key];
    }
    const decimals = range.step < 1 ? 1 : 0;
    const raw = this.values[key] + range.step * direction;
    const clamped = Math.min(range.max, Math.max(range.min, raw));
    return this.set(key, Number(clamped.toFixed(decimals)));
  }

  cycle(key, options) {
    const ids = options.map((option) => option.id);
    const currentIndex = Math.max(0, ids.indexOf(this.values[key]));
    const nextIndex = (currentIndex + 1) % ids.length;
    return this.set(key, ids[nextIndex]);
  }

  toggle(key) {
    return this.set(key, !this.values[key]);
  }

  difficultyProfile() {
    const id = this.values.difficulty;
    return this.difficulties.find((entry) => entry.id === id) ?? this.difficulties[0];
  }

  cameraModeLabel() {
    const id = this.values.cameraMode;
    return this.cameraModes.find((entry) => entry.id === id)?.label ?? 'Broadcast';
  }

  difficultyLabel() {
    return this.difficultyProfile()?.label ?? 'Pro';
  }

  reset() {
    this.values = { ...this.defaults };
    this.persist();
    return this.values;
  }

  persist() {
    this.dataSource.persistSettings?.(this.values);
  }
}
