# NBA 2M27

A lightweight arcade basketball game for the browser. Broadcast-style camera, 8 teams,
local multiplayer and CPU opponents — built to load fast and to be extended.

![gameplay](docs/screenshot-game.png)

## Quick start

### Docker (recommended)

```bash
docker compose up game          # dev server with hot reload -> http://localhost:5173
docker compose --profile prod up game-prod   # production build on nginx -> http://localhost:8080
```

### Local Node

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production bundle in dist/
npm run preview   # serve the production bundle
```

Requires Node 22+.

## Controls

| Action          | Player 1 | Player 2    |
| --------------- | -------- | ----------- |
| Move            | W A S D  | Arrow keys  |
| Shoot (hold)    | F        | .           |
| Pass            | G        | ,           |
| Sprint / Steal  | V        | /           |
| Switch player   | C        | M           |
| Pause           | Esc      | Esc         |

Menus are keyboard driven: arrows to navigate, Enter to confirm, Esc to go back.

**Shooting is timed.** Hold the shoot key to fill the meter and release inside the green
window for the best chance. Releasing too early or too late costs accuracy, and so does
shooting while moving or contested.

## Game modes

- **Player vs CPU** — you take the home team.
- **Player vs Player** — two players share one keyboard, home vs away.
- **CPU vs CPU** — watch a match play itself.

Pick the mode and both teams on the team-select screen, then tip off.

## Rules implemented

- 2-point and 3-point scoring with a proper NBA arc (23.75 ft, 22 ft corners)
- 24-second shot clock, reset to 14 on offensive rebounds
- 8-second backcourt timer and backcourt violations
- Out-of-bounds turnovers
- Shooting fouls with 2 or 3 free throws, and-1 on made shots
- Reach-in fouls, team fouls and the bonus (5 team fouls per period)
- Steals, interceptions, blocks, contested-shot penalties
- Rebounding weighted by rating, position and box-out
- Quarters, halftime side switching, and overtime when tied
- Full box score: points, FG, 3P, FT, rebounds, assists, steals, blocks, turnovers, fouls

## Settings

Everything on the settings screen is live-tunable and persists to `localStorage`:
quarter count, quarter length, shot clock, backcourt timer, players per side (1v1 up to 5v5),
difficulty, game speed, camera mode, player names, and sound.

Defaults ship in `public/data/settings.json` — four 1-minute quarters, 24-second shot clock.

## Project structure

```
public/data/        JSON game data (teams, rosters, rules, default settings)
src/
  audio/            WebAudio sound effects, generated at runtime
  config/           Control schemes, match setup
  core/             Data sources, repositories, settings store, event bus, RNG
  domain/           Pure model: Team, Player, Court, clocks, scoreboard, box score, rules
  gameplay/         Simulation: MatchEngine, ball, actors, AI director, shot resolution
    controllers/    Human and CPU team controllers
  input/            Keyboard input manager
  rendering/        Perspective projection, broadcast camera, court/player/ball views
  scenes/           Phaser scenes: boot, menu, team select, settings, match, result
  ui/               HUD, menus, team panels, theme
tools/simulate.mjs  Headless match simulator for balancing
```

### Design notes

- **The simulation has no rendering dependency.** `MatchEngine` and everything under
  `domain/` and `gameplay/` are plain JavaScript — that is what makes `tools/simulate.mjs`
  possible, and it keeps the rules testable without a browser.
- **The camera is a real perspective projection**, not a scaled top-down view.
  `Projector` maps world feet to screen pixels through a pinhole camera; `BroadcastCamera`
  auto-calibrates focal length so the court always frames correctly at any viewport size.
- **All art is generated at runtime.** `TextureFactory` draws players, the ball, shadows and
  the crowd into canvas textures on boot, so there are no image assets to download.

## Data and the future database

All game data is loaded through `DataSource` (`src/core/DataSource.js`). Today
`JsonDataSource` fetches `public/data/*.json` at runtime — edit a team's colors or a
player's ratings and reload, no rebuild needed.

To move to a database later, implement the same four methods against your API and pass it
to `createContext()` in `src/main.js`:

```js
class ApiDataSource extends DataSource {
  async fetchTeams() { /* GET /api/teams */ }
  async fetchRules() { /* GET /api/rules */ }
  async fetchSettings() { /* GET /api/settings */ }
  async persistSettings(settings) { /* PUT /api/settings */ }
}
```

Nothing else in the game touches storage.

## Balancing tool

```bash
node tools/simulate.mjs                    # one CPU vs CPU game, full box score and event log
node tools/simulate.mjs --games=20         # averages across 20 games
node tools/simulate.mjs --quarterSeconds=120 --difficulty=allstar
```

Any setting key can be passed as a flag. Use this to check the effect of rule changes in
`public/data/rules.json` without playing them out by hand.

## Roadmap

- Online play for friends (the engine is already deterministic per-input, so a lockstep or
  host-authoritative model both fit)
- Player substitutions and fatigue-driven rotation
- Season mode with standings, backed by the database
- More animations: dunks, layups, blocks, celebrations
- Gamepad support (`InputManager` is already scheme-based)
