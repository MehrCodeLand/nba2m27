export const MatchMode = Object.freeze({
  PLAYER_VS_CPU: 'playerVsCpu',
  PLAYER_VS_PLAYER: 'playerVsPlayer',
  CPU_VS_CPU: 'cpuVsCpu'
});

export const MATCH_MODES = [
  { id: MatchMode.PLAYER_VS_CPU, label: 'Player vs CPU', home: 'human', away: 'cpu' },
  { id: MatchMode.PLAYER_VS_PLAYER, label: 'Player vs Player', home: 'human', away: 'human' },
  { id: MatchMode.CPU_VS_CPU, label: 'CPU vs CPU', home: 'cpu', away: 'cpu' }
];

export class MatchSetup {
  constructor({ homeTeam, awayTeam, mode }) {
    this.homeTeam = homeTeam;
    this.awayTeam = awayTeam;
    this.mode = mode;
    const profile = MATCH_MODES.find((entry) => entry.id === mode) ?? MATCH_MODES[0];
    this.homeControl = profile.home;
    this.awayControl = profile.away;
    this.homeScheme = 'p1';
    this.awayScheme = 'p2';
  }
}
