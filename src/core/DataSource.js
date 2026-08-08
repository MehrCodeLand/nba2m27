export class DataSource {
  async fetchTeams() {
    throw new Error('fetchTeams not implemented');
  }

  async fetchRules() {
    throw new Error('fetchRules not implemented');
  }

  async fetchSettings() {
    throw new Error('fetchSettings not implemented');
  }

  async persistSettings() {
    throw new Error('persistSettings not implemented');
  }
}

export class JsonDataSource extends DataSource {
  constructor(basePath = '/data') {
    super();
    this.basePath = basePath;
    this.cache = new Map();
  }

  async readFile(fileName) {
    if (this.cache.has(fileName)) {
      return this.cache.get(fileName);
    }
    const response = await fetch(`${this.basePath}/${fileName}`, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Unable to load ${fileName}: ${response.status}`);
    }
    const payload = await response.json();
    this.cache.set(fileName, payload);
    return payload;
  }

  async fetchTeams() {
    const payload = await this.readFile('teams.json');
    return payload.teams;
  }

  async fetchRules() {
    return this.readFile('rules.json');
  }

  async fetchSettings() {
    return this.readFile('settings.json');
  }

  async persistSettings(settings) {
    window.localStorage.setItem('nba2m27:settings', JSON.stringify(settings));
    return settings;
  }

  readPersistedSettings() {
    const raw = window.localStorage.getItem('nba2m27:settings');
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }
}
