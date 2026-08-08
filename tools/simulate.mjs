import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import { RuleBook } from '../src/domain/rules/RuleBook.js';
import { SettingsStore } from '../src/core/SettingsStore.js';
import { Team } from '../src/domain/Team.js';
import { EventBus } from '../src/core/EventBus.js';
import { GameEvents } from '../src/core/GameEvents.js';
import { MatchEngine } from '../src/gameplay/MatchEngine.js';
import { MatchSetup, MatchMode } from '../src/config/MatchSetup.js';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(here, '../public/data');

class FileDataSource {
  async read(name) {
    return JSON.parse(await readFile(resolve(dataDir, name), 'utf8'));
  }

  async fetchTeams() {
    return (await this.read('teams.json')).teams;
  }

  async fetchRules() {
    return this.read('rules.json');
  }

  async fetchSettings() {
    return this.read('settings.json');
  }

  readPersistedSettings() {
    return null;
  }

  persistSettings() {}
}

const idleInput = {
  applyTo: (intent) => intent,
  endFrame: () => {}
};

function parseOverrides(argv) {
  const overrides = {};
  for (const arg of argv) {
    const [key, value] = arg.replace(/^--/, '').split('=');
    if (key && value !== undefined) {
      overrides[key] = Number.isNaN(Number(value)) ? value : Number(value);
    }
  }
  return overrides;
}

async function main() {
  const overrides = parseOverrides(process.argv.slice(2));
  const games = overrides.games ?? 1;
  const source = new FileDataSource();

  const settings = new SettingsStore(source);
  await settings.load();
  for (const [key, value] of Object.entries(overrides)) {
    if (key !== 'games' && key in settings.values) {
      settings.values[key] = value;
    }
  }

  const rules = new RuleBook(await source.fetchRules());
  const teams = (await source.fetchTeams()).map((record) => Team.fromRecord(record));

  const totals = { home: 0, away: 0, events: {}, possessions: 0 };
  let lastSummary = null;
  let lastEvents = [];

  for (let index = 0; index < games; index += 1) {
    const bus = new EventBus();
    const counts = {};
    const trail = [];

    for (const name of Object.values(GameEvents)) {
      bus.on(name, (payload) => {
        counts[name] = (counts[name] ?? 0) + 1;
        if (trail.length < 4000) {
          trail.push({ name, detail: describe(name, payload) });
        }
      });
    }

    const setup = new MatchSetup({
      homeTeam: teams[index % teams.length],
      awayTeam: teams[(index + 1) % teams.length],
      mode: MatchMode.CPU_VS_CPU
    });

    const engine = new MatchEngine({ rules, settings, bus, setup, input: idleInput });
    engine.start();

    const step = 1 / 60;
    let guard = 0;
    while (!engine.isFinished && guard < 60 * 60 * 40) {
      engine.update(step);
      guard += 1;
    }

    const summary = engine.summary();
    totals.home += summary.home.score;
    totals.away += summary.away.score;
    for (const [name, value] of Object.entries(counts)) {
      totals.events[name] = (totals.events[name] ?? 0) + value;
    }
    lastSummary = summary;
    lastEvents = trail;

    if (games === 1) {
      report(summary, counts, trail);
    }
  }

  if (games > 1) {
    console.log(`Games simulated: ${games}`);
    console.log(`Average score: home ${(totals.home / games).toFixed(1)} — away ${(totals.away / games).toFixed(1)}`);
    console.log('Average events per game:');
    for (const [name, value] of Object.entries(totals.events).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${name.padEnd(26)} ${(value / games).toFixed(1)}`);
    }
    report(lastSummary, {}, lastEvents, true);
  }
}

function describe(name, payload) {
  if (!payload) {
    return '';
  }
  if (name === GameEvents.VIOLATION) {
    return `${payload.kind} on ${payload.sideId}`;
  }
  if (name === GameEvents.SHOT_MADE || name === GameEvents.SHOT_MISSED) {
    return `${payload.shooter.player.lastName} ${payload.value}pt ${payload.distance.toFixed(1)}ft p=${payload.probability.toFixed(2)}`;
  }
  if (name === GameEvents.FOUL) {
    return `${payload.offender.player.lastName} ${payload.kind}`;
  }
  if (name === GameEvents.POSSESSION_CHANGED) {
    return `${payload.sideId} live=${payload.live}`;
  }
  if (name === GameEvents.ANNOUNCE) {
    return payload.text;
  }
  return '';
}

function report(summary, counts, trail, skipCounts = false) {
  console.log(
    `\n${summary.away.team.abbr} ${summary.away.score} @ ${summary.home.team.abbr} ${summary.home.score}   (${summary.periodLabels.join('/')})`
  );
  console.log(`  ${summary.away.team.abbr}: ${summary.away.line.join('  ')}`);
  console.log(`  ${summary.home.team.abbr}: ${summary.home.line.join('  ')}`);

  if (!skipCounts) {
    console.log('\nEvents:');
    for (const [name, value] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${name.padEnd(26)} ${value}`);
    }
  }

  for (const entry of [summary.away, summary.home]) {
    console.log(`\n${entry.team.abbr} box score`);
    for (const line of entry.players) {
      console.log(
        `  #${String(line.number).padStart(2)} ${line.name.padEnd(20)} ${String(line.points).padStart(3)}pts  ` +
          `${line.fieldGoalsMade}/${line.fieldGoalsAttempted} FG  ${line.threesMade}/${line.threesAttempted} 3P  ` +
          `${line.freeThrowsMade}/${line.freeThrowsAttempted} FT  ${line.rebounds} reb  ${line.assists} ast  ` +
          `${line.steals} stl  ${line.blocks} blk  ${line.turnovers} to  ${line.fouls} pf`
      );
    }
  }

  const tail = trail.slice(-24);
  console.log('\nLast events:');
  for (const entry of tail) {
    console.log(`  ${entry.name.padEnd(24)} ${entry.detail}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
