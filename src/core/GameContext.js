import { JsonDataSource } from './DataSource.js';
import { TeamRepository } from './TeamRepository.js';
import { SettingsStore } from './SettingsStore.js';
import { RuleBook } from '../domain/rules/RuleBook.js';
import { EventBus } from './EventBus.js';
import { AudioManager } from '../audio/AudioManager.js';

export class GameContext {
  constructor(dataSource = new JsonDataSource()) {
    this.dataSource = dataSource;
    this.teams = new TeamRepository(dataSource);
    this.settings = new SettingsStore(dataSource);
    this.rules = null;
    this.bus = new EventBus();
    this.audio = new AudioManager();
    this.matchSetup = null;
    this.lastResult = null;
  }

  async load() {
    const [, , rulesPayload] = await Promise.all([
      this.teams.load(),
      this.settings.load(),
      this.dataSource.fetchRules()
    ]);
    this.rules = new RuleBook(rulesPayload);
    this.audio.setEnabled(this.settings.get('sfxEnabled'));
    return this;
  }

  setMatchSetup(setup) {
    this.matchSetup = setup;
    return setup;
  }

  setLastResult(result) {
    this.lastResult = result;
    return result;
  }
}

let activeContext = null;

export function createContext(dataSource) {
  activeContext = new GameContext(dataSource);
  return activeContext;
}

export function getContext() {
  if (!activeContext) {
    throw new Error('Game context has not been created');
  }
  return activeContext;
}
