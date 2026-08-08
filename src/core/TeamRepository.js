import { Team } from '../domain/Team.js';

export class TeamRepository {
  constructor(dataSource) {
    this.dataSource = dataSource;
    this.teams = [];
    this.byId = new Map();
  }

  async load() {
    const records = await this.dataSource.fetchTeams();
    this.teams = records.map((record) => Team.fromRecord(record));
    this.byId = new Map(this.teams.map((team) => [team.id, team]));
    return this.teams;
  }

  all() {
    return this.teams;
  }

  find(teamId) {
    return this.byId.get(teamId) ?? null;
  }

  findOrFirst(teamId) {
    return this.find(teamId) ?? this.teams[0] ?? null;
  }
}
