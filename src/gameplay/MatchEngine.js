import { GameClock } from '../domain/GameClock.js';
import { ShotClock } from '../domain/ShotClock.js';
import { Scoreboard } from '../domain/Scoreboard.js';
import { BoxScore } from '../domain/BoxScore.js';
import { Vector2 } from '../domain/Vector2.js';
import { LEFT_BASKET, RIGHT_BASKET } from '../domain/Court.js';
import { Random } from '../core/Random.js';
import { GameEvents } from '../core/GameEvents.js';
import { Ball, BallMode } from './Ball.js';
import { TeamSide, SideId } from './TeamSide.js';
import { Formation } from './Formation.js';
import { AiDirector } from './AiDirector.js';
import { ShotResolver } from './ShotResolver.js';
import { MatchPhase } from './MatchPhase.js';
import { HumanTeamController } from './controllers/HumanTeamController.js';
import { CpuTeamController } from './controllers/CpuTeamController.js';

const PLAYER_RADIUS = 1.15;
const PICKUP_RADIUS = 1.7;
const FAVORITE_PICKUP_RADIUS = 2.6;
const FRONTCOURT_MARGIN = 3;
const INTERCEPT_RADIUS = 1.7;

export class MatchEngine {
  constructor({ rules, settings, bus, setup, input }) {
    this.rules = rules;
    this.court = rules.court;
    this.settings = settings;
    this.bus = bus;
    this.setup = setup;
    this.input = input;
    this.rng = new Random();

    this.motion = { ...rules.physics, maxCharge: rules.shooting.maxChargeSeconds };
    this.formation = new Formation(this.court);
    this.ai = new AiDirector(rules, this.formation, this.rng);
    this.shotResolver = new ShotResolver(rules, this.rng);

    const lineupSize = settings.get('playersPerSide');
    this.sides = {
      [SideId.HOME]: new TeamSide({
        id: SideId.HOME,
        team: setup.homeTeam,
        basketIndex: RIGHT_BASKET,
        controlType: setup.homeControl,
        lineupSize
      }),
      [SideId.AWAY]: new TeamSide({
        id: SideId.AWAY,
        team: setup.awayTeam,
        basketIndex: LEFT_BASKET,
        controlType: setup.awayControl,
        lineupSize
      })
    };
    this.sideList = [this.sides[SideId.HOME], this.sides[SideId.AWAY]];

    this.clock = new GameClock(settings.get('quarterCount'), settings.get('quarterSeconds'));
    this.shotClock = new ShotClock(settings.get('shotClockSeconds'));
    this.scoreboard = new Scoreboard([SideId.HOME, SideId.AWAY]);
    this.boxScore = new BoxScore();
    this.ball = new Ball();

    this.difficulty = settings.difficultyProfile();
    this.gameSpeed = settings.get('gameSpeed');
    this.backcourtLimit = settings.get('backcourtSeconds');

    this.phase = MatchPhase.TIPOFF;
    this.phaseTimer = 2.4;
    this.offenseId = SideId.AWAY;
    this.possessionArrow = SideId.HOME;
    this.frontcourtEstablished = false;
    this.backcourtRemaining = this.backcourtLimit;
    this.shotBasketIndex = RIGHT_BASKET;
    this.lastPass = null;
    this.pendingPassTargets = new Map();
    this.reboundFavorite = null;
    this.freeThrow = null;
    this.pendingPeriodEnd = false;
    this.controllers = [];
    this.world = null;

    this.registerBoxScore();
    this.createControllers();
    this.createWorld();
  }

  registerBoxScore() {
    for (const side of this.sideList) {
      for (const actor of side.actors) {
        this.boxScore.register(actor.id, {
          name: actor.name,
          number: actor.number,
          position: actor.player.position,
          side: side.id
        });
      }
    }
  }

  createControllers() {
    this.controllers = this.sideList.map((side) => {
      if (side.isHuman) {
        const schemeId = side.id === SideId.HOME ? this.setup.homeScheme : this.setup.awayScheme;
        return new HumanTeamController(side, this.ai, this.input, schemeId);
      }
      return new CpuTeamController(side, this.ai);
    });
  }

  createWorld() {
    const engine = this;
    this.world = {
      dt: 0,
      phase: this.phase,
      ball: this.ball,
      court: this.court,
      offense: this.sides[this.offenseId],
      defense: this.defenseSide(),
      shotClockRemaining: this.shotClock.remaining,
      backcourtRemaining: this.backcourtRemaining,
      shotBasketIndex: this.shotBasketIndex,
      aggression: this.difficulty.cpuAggression,
      accuracy: this.difficulty.cpuAccuracy,
      reaction: this.difficulty.cpuReaction,
      requestPassTarget(actor, target) {
        engine.pendingPassTargets.set(actor.id, target);
      },
      notifyControlSwitch(side, actor) {
        engine.bus.emit(GameEvents.CONTROL_SWITCHED, { side: side.id, actor });
      },
      freeThrowSpotFor(actor) {
        return engine.freeThrowSpotFor(actor);
      },
      inboundSpotFor(actor) {
        return engine.inboundSpotFor(actor);
      }
    };
  }

  syncWorld(dt) {
    const world = this.world;
    world.dt = dt;
    world.phase = this.phase;
    world.offense = this.sides[this.offenseId];
    world.defense = this.defenseSide();
    world.shotClockRemaining = this.shotClock.remaining;
    world.backcourtRemaining = this.backcourtRemaining;
    world.shotBasketIndex = this.shotBasketIndex;
    return world;
  }

  defenseSide() {
    return this.offenseId === SideId.HOME ? this.sides[SideId.AWAY] : this.sides[SideId.HOME];
  }

  offenseSide() {
    return this.sides[this.offenseId];
  }

  opponentOf(sideId) {
    return sideId === SideId.HOME ? SideId.AWAY : SideId.HOME;
  }

  sideOf(actor) {
    return this.sides[actor.side];
  }

  start() {
    this.resetPositions('tipoff');
    this.ball.setDead(this.court.center());
    this.phase = MatchPhase.TIPOFF;
    this.phaseTimer = 2.4;
    this.bus.emit(GameEvents.MATCH_STARTED, {
      home: this.sides[SideId.HOME].team,
      away: this.sides[SideId.AWAY].team
    });
    this.announce(`${this.sides[SideId.AWAY].team.abbr} @ ${this.sides[SideId.HOME].team.abbr}`, 2);
  }

  get isFinished() {
    return this.phase === MatchPhase.FINAL;
  }

  update(rawDelta) {
    if (this.phase === MatchPhase.FINAL) {
      return;
    }
    const dt = Math.min(rawDelta, 1 / 20) * this.gameSpeed;

    if (this.lastPass) {
      this.lastPass.timer += dt;
    }

    switch (this.phase) {
      case MatchPhase.TIPOFF:
        this.updateTipoff(dt);
        break;
      case MatchPhase.LIVE:
        this.updateLive(dt);
        break;
      case MatchPhase.DEAD_BALL:
        this.updateDeadBall(dt);
        break;
      case MatchPhase.FREE_THROW:
        this.updateFreeThrow(dt);
        break;
      case MatchPhase.PERIOD_BREAK:
        this.updatePeriodBreak(dt);
        break;
      default:
        break;
    }
  }

  updateTipoff(dt) {
    this.runControllers(dt);
    this.integrate(dt);
    this.phaseTimer -= dt;
    if (this.phaseTimer <= 0) {
      const winner = this.resolveTipoff();
      const receiver = this.sides[winner].nearestTo(this.court.center());
      this.ball.attachTo(receiver);
      this.sides[winner].setControlled(receiver);
      this.announce(`${this.sides[winner].team.abbr} wins the tip`, 1.6);
      this.possessionArrow = this.opponentOf(winner);
      this.beginPossession(winner, { live: true, resetClock: true });
      this.clock.start();
    }
  }

  resolveTipoff() {
    const homeCenter = this.tallestOf(this.sides[SideId.HOME]);
    const awayCenter = this.tallestOf(this.sides[SideId.AWAY]);
    const homeScore = homeCenter.player.rating('rebound') + homeCenter.player.height + this.rng.range(0, 22);
    const awayScore = awayCenter.player.rating('rebound') + awayCenter.player.height + this.rng.range(0, 22);
    return homeScore >= awayScore ? SideId.HOME : SideId.AWAY;
  }

  tallestOf(side) {
    return side.actors.reduce((tallest, actor) =>
      actor.player.height > tallest.player.height ? actor : tallest
    );
  }

  updateLive(dt) {
    this.runControllers(dt);
    this.executeActions(dt);
    this.integrate(dt);
    this.ball.update(dt);
    this.resolveBallContacts(dt);
    this.tickClocks(dt);
    this.checkViolations();
    this.flushPendingPeriodEnd();
  }

  flushPendingPeriodEnd() {
    if (!this.pendingPeriodEnd) {
      return;
    }
    if (this.ball.mode === BallMode.SHOT || this.phase === MatchPhase.FREE_THROW) {
      return;
    }
    this.pendingPeriodEnd = false;
    this.endPeriod();
  }

  updateDeadBall(dt) {
    this.runControllers(dt);
    this.integrate(dt);
    this.ball.update(dt);
    this.phaseTimer -= dt;
    if (this.phaseTimer <= 0) {
      this.phase = MatchPhase.LIVE;
      this.clock.start();
      this.shotClock.start();
    }
  }

  updatePeriodBreak(dt) {
    this.runControllers(dt);
    this.integrate(dt);
    this.phaseTimer -= dt;
    if (this.phaseTimer <= 0) {
      this.beginNextPeriod();
    }
  }

  runControllers(dt) {
    const world = this.syncWorld(dt);
    for (const controller of this.controllers) {
      controller.update(world);
    }
  }

  integrate(dt) {
    for (const side of this.sideList) {
      for (const actor of side.actors) {
        actor.update(dt, this.motion);
        this.court.clamp(actor.position, 1);
      }
    }
    this.separateActors();
  }

  separateActors() {
    const actors = [];
    for (const side of this.sideList) {
      actors.push(...side.actors);
    }

    for (let i = 0; i < actors.length; i += 1) {
      for (let j = i + 1; j < actors.length; j += 1) {
        const a = actors[i];
        const b = actors[j];
        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const distance = Math.hypot(dx, dy);
        const minimum = PLAYER_RADIUS * 2;
        if (distance >= minimum || distance === 0) {
          continue;
        }
        const overlap = (minimum - distance) / 2;
        const nx = dx / distance;
        const ny = dy / distance;
        a.position.x -= nx * overlap;
        a.position.y -= ny * overlap;
        b.position.x += nx * overlap;
        b.position.y += ny * overlap;
      }
    }
  }

  executeActions(dt) {
    for (const side of this.sideList) {
      for (const actor of side.actors) {
        const intent = actor.intent;
        if (actor.hasBall) {
          if (intent.shootHeld && !actor.charging) {
            actor.beginCharge();
          }
          if (actor.charging) {
            const forced = actor.shotCharge >= this.rules.shooting.maxChargeSeconds;
            if (intent.shootReleased || forced) {
              this.releaseShot(actor);
              continue;
            }
          }
          if (intent.passPressed && actor.passCooldown <= 0 && !actor.charging) {
            this.executePass(actor);
          }
          continue;
        }

        if (actor.charging) {
          actor.cancelCharge();
        }
        if (intent.stealPressed && actor.stealCooldown <= 0) {
          this.attemptSteal(actor);
        }
      }
    }
  }

  releaseShot(shooter) {
    const charge = shooter.releaseCharge();
    const side = this.sideOf(shooter);
    const basketIndex = side.basketIndex;
    const defenders = this.defenseOf(side).actors;
    const accuracyScale = side.isHuman ? 1 : this.difficulty.cpuAccuracy;

    const result = this.shotResolver.evaluate({
      shooter,
      defenders,
      basketIndex,
      charge,
      accuracyScale
    });

    shooter.shootCooldown = 0.7;
    this.shotBasketIndex = basketIndex;

    if (result.blocked) {
      this.handleBlock(result);
      return;
    }

    const hoop = this.court.hoop(basketIndex);
    const distance = Vector2.distance(shooter.position, hoop);
    const offset = result.made ? 0 : this.rng.range(1.1, 2.6);
    const angle = this.rng.range(0, Math.PI * 2);
    const target = new Vector2(hoop.x + Math.cos(angle) * offset, hoop.y + Math.sin(angle) * offset);

    this.ball.launch({
      target,
      targetHeight: this.court.rimHeight,
      duration: 0.55 + distance * 0.026,
      apex: 5.5 + distance * 0.16,
      mode: BallMode.SHOT,
      onArrive: () => this.onShotArrived(result),
      meta: result
    });

    this.shotClock.stop();
    this.bus.emit(GameEvents.SHOT_RELEASED, result);
  }

  handleBlock(result) {
    const blocker = result.defender;
    this.boxScore.add(blocker.id, 'blocks');
    this.bus.emit(GameEvents.BLOCK, { blocker, shooter: result.shooter });
    this.announce(`Blocked by ${blocker.player.lastName}!`, 1.4);
    this.boxScore.recordShot(result.shooter.id, false, result.value);
    const away = Vector2.direction(result.shooter.position, blocker.position);
    this.ball.setLoose(result.shooter.position, 6, {
      x: away.x * 9 + this.rng.range(-3, 3),
      y: away.y * 9 + this.rng.range(-3, 3),
      z: 6
    });
    this.reboundFavorite = blocker;
    this.shotClock.stop();
  }

  onShotArrived(result) {
    const shooter = result.shooter;
    const side = this.sideOf(shooter);
    this.boxScore.recordShot(shooter.id, result.made, result.value);

    if (result.made) {
      this.scoreboard.addPoints(side.id, result.value, this.clock.period);
      this.creditAssist(shooter, side);
      this.bus.emit(GameEvents.SHOT_MADE, result);
      this.announce(
        `${shooter.player.lastName} ${result.isThree ? 'from downtown!' : 'scores!'}`,
        1.5
      );

      if (result.fouled) {
        this.commitFoul(result.defender, shooter, 'shooting', 1);
        return;
      }
      this.afterMadeBasket(side.id);
      return;
    }

    this.bus.emit(GameEvents.SHOT_MISSED, result);

    if (result.fouled) {
      this.commitFoul(result.defender, shooter, 'shooting', result.value);
      return;
    }

    this.startRebound(side);
  }

  creditAssist(shooter, side) {
    if (!this.lastPass) {
      return;
    }
    const { passer, timer } = this.lastPass;
    if (timer <= 3.6 && passer !== shooter && passer.side === side.id) {
      this.boxScore.add(passer.id, 'assists');
    }
    this.lastPass = null;
  }

  startRebound(shootingSide) {
    const hoop = this.court.hoop(shootingSide.basketIndex);
    const angle = this.rng.range(0, Math.PI * 2);
    const spread = this.rng.range(2.5, 7.5);
    const carom = new Vector2(hoop.x + Math.cos(angle) * spread, hoop.y + Math.sin(angle) * spread);
    this.court.clamp(carom, 2);

    this.ball.setLoose(new Vector2(hoop.x, hoop.y), 9.4, {
      x: (carom.x - hoop.x) * 1.5,
      y: (carom.y - hoop.y) * 1.5,
      z: 1.5
    });

    this.reboundFavorite = this.pickReboundFavorite(hoop, shootingSide);
    this.shotClock.stop();
  }

  pickReboundFavorite(hoop, shootingSide) {
    const candidates = [];
    for (const side of this.sideList) {
      for (const actor of side.actors) {
        candidates.push(actor);
      }
    }
    return this.rng.weighted(candidates, (actor) => {
      const distance = Vector2.distance(actor.position, hoop);
      const proximity = Math.max(0.2, 22 - distance);
      const positioning = actor.side === shootingSide.id ? 0.72 : 1;
      return proximity * (0.45 + actor.player.normalized('rebound')) * positioning;
    });
  }

  executePass(passer) {
    const requested = this.pendingPassTargets.get(passer.id) ?? null;
    this.pendingPassTargets.delete(passer.id);
    const target = requested ?? this.choosePassTarget(passer);
    if (!target || target === passer) {
      return;
    }

    passer.passCooldown = 0.42;
    const lead = 0.16;
    const point = new Vector2(
      target.position.x + target.velocity.x * lead,
      target.position.y + target.velocity.y * lead
    );
    const distance = Vector2.distance(passer.position, point);

    this.ball.launch({
      target: point,
      targetHeight: 4.4,
      duration: Math.max(0.16, distance / this.rules.physics.passSpeed),
      apex: 1.1,
      mode: BallMode.PASS,
      onArrive: () => this.completePass(target)
    });

    this.lastPass = { passer, timer: 0 };
    this.bus.emit(GameEvents.PASS_STARTED, { passer, target });
  }

  completePass(target) {
    if (target.side !== this.offenseId) {
      this.ball.setLoose(this.ball.position, 3, { x: 0, y: 0, z: 0 });
      return;
    }
    if (Vector2.distance(this.ball.position, target.position) > 6) {
      this.ball.setLoose(this.ball.position, 3, { x: 0, y: 0, z: 2 });
      this.reboundFavorite = target;
      return;
    }
    this.ball.attachTo(target);
    this.ai.notifyCatch(target);
    this.bus.emit(GameEvents.PASS_COMPLETED, { target });
  }

  choosePassTarget(passer) {
    const side = this.sideOf(passer);
    const defenders = this.defenseOf(side).actors;
    const direction = passer.intent.move.length() > 0.1 ? passer.intent.move : null;

    let best = null;
    let bestScore = -Infinity;
    for (const mate of side.actors) {
      if (mate === passer) {
        continue;
      }
      const toMate = Vector2.direction(passer.position, mate.position);
      const alignment = direction ? toMate.x * direction.x + toMate.y * direction.y : 0;
      const openness = this.ai.nearestDefender(mate, defenders).distance;
      const laneBonus = this.ai.passLaneClear(passer, mate, defenders) ? 4 : -4;
      const score = openness * 0.5 + alignment * 12 + laneBonus;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  attemptSteal(defender) {
    defender.stealCooldown = 1.7;
    const side = this.sideOf(defender);
    const offense = this.offenseSide();
    if (side.id === offense.id) {
      return;
    }

    const handler = offense.ballHandler();
    if (!handler) {
      return;
    }

    const distance = Vector2.distance(defender.position, handler.position);
    if (distance > this.rules.physics.stealRange) {
      return;
    }

    const chance =
      0.06 +
      defender.player.normalized('steal') * 0.2 -
      handler.player.normalized('pass') * 0.14 -
      (distance / this.rules.physics.stealRange) * 0.1;

    if (this.rng.chance(Math.max(0.02, chance))) {
      this.boxScore.add(defender.id, 'steals');
      this.boxScore.add(handler.id, 'turnovers');
      this.ball.attachTo(defender);
      this.bus.emit(GameEvents.STEAL, { defender, handler });
      this.announce(`Stolen by ${defender.player.lastName}!`, 1.4);
      this.beginPossession(side.id, { live: true, resetClock: true });
      return;
    }

    if (this.rng.chance(this.rules.fouls.stealFoulChance)) {
      this.commitFoul(defender, handler, 'reach-in', 0);
    }
  }

  commitFoul(offender, victim, kind, freeThrowCount) {
    if (!offender || !victim) {
      return;
    }
    offender.fouls += 1;
    this.boxScore.add(offender.id, 'fouls');
    const teamFouls = this.scoreboard.addFoul(offender.side);
    this.bus.emit(GameEvents.FOUL, { offender, victim, kind, teamFouls });

    const victimSide = this.sideOf(victim);
    const shooting = kind === 'shooting';
    const bonus = this.rules.isInBonus(teamFouls);

    if (shooting && freeThrowCount > 0) {
      this.announce(`Foul on ${offender.player.lastName} — ${freeThrowCount} shot${freeThrowCount > 1 ? 's' : ''}`, 1.8);
      this.startFreeThrows(victim, freeThrowCount);
      return;
    }

    if (bonus) {
      this.announce(`Foul on ${offender.player.lastName} — bonus`, 1.8);
      this.startFreeThrows(victim, 2);
      return;
    }

    this.announce(`Foul on ${offender.player.lastName}`, 1.6);
    this.beginPossession(victimSide.id, { live: false, resetClock: true });
  }

  startFreeThrows(shooter, count) {
    this.phase = MatchPhase.FREE_THROW;
    this.clock.stop();
    this.shotClock.stop();
    this.freeThrow = { shooter, remaining: count, total: count, timer: 1.25, state: 'set' };
    this.positionForFreeThrow(shooter);
    this.ball.attachTo(shooter);
    this.bus.emit(GameEvents.FREE_THROW_STARTED, { shooter, count });
  }

  positionForFreeThrow(shooter) {
    const shootingSide = this.sideOf(shooter);
    const basketIndex = shootingSide.basketIndex;
    for (const side of this.sideList) {
      for (const actor of side.actors) {
        const spot = this.formation.freeThrowSpot(
          actor.lineupIndex + (side.id === shootingSide.id ? 0 : 1),
          basketIndex,
          actor === shooter
        );
        actor.placeAt(spot.x, spot.y);
        actor.cancelCharge();
      }
    }
  }

  freeThrowSpotFor(actor) {
    const shooter = this.freeThrow?.shooter;
    if (!shooter) {
      return actor.position;
    }
    const shootingSide = this.sideOf(shooter);
    return this.formation.freeThrowSpot(
      actor.lineupIndex + (actor.side === shootingSide.id ? 0 : 1),
      shootingSide.basketIndex,
      actor === shooter
    );
  }

  updateFreeThrow(dt) {
    this.runControllers(dt);
    this.integrate(dt);
    this.ball.update(dt);

    const attempt = this.freeThrow;
    if (!attempt) {
      return;
    }

    if (attempt.state === 'set') {
      attempt.timer -= dt;
      if (attempt.timer <= 0) {
        attempt.state = 'flight';
        this.launchFreeThrow(attempt);
      }
    }
  }

  launchFreeThrow(attempt) {
    const shooter = attempt.shooter;
    const side = this.sideOf(shooter);
    const hoop = this.court.hoop(side.basketIndex);
    const accuracyScale = side.isHuman ? 1 : this.difficulty.cpuAccuracy;
    const made = this.shotResolver.freeThrowMake(shooter, accuracyScale);
    const offset = made ? 0 : this.rng.range(0.9, 2);
    const angle = this.rng.range(0, Math.PI * 2);

    this.ball.launch({
      target: new Vector2(hoop.x + Math.cos(angle) * offset, hoop.y + Math.sin(angle) * offset),
      targetHeight: this.court.rimHeight,
      duration: 0.85,
      apex: 7,
      mode: BallMode.SHOT,
      onArrive: () => this.resolveFreeThrow(attempt, made)
    });
  }

  resolveFreeThrow(attempt, made) {
    const shooter = attempt.shooter;
    const side = this.sideOf(shooter);
    this.boxScore.recordFreeThrow(shooter.id, made);
    if (made) {
      this.scoreboard.addPoints(side.id, this.rules.scoring.freeThrow, this.clock.period);
    }
    this.bus.emit(GameEvents.FREE_THROW_RESULT, { shooter, made });

    attempt.remaining -= 1;
    if (attempt.remaining > 0) {
      attempt.state = 'set';
      attempt.timer = 1.05;
      this.ball.attachTo(shooter);
      return;
    }

    this.freeThrow = null;

    if (this.pendingPeriodEnd) {
      this.pendingPeriodEnd = false;
      this.endPeriod();
      return;
    }

    if (made) {
      this.afterMadeBasket(side.id);
      return;
    }

    this.phase = MatchPhase.LIVE;
    this.clock.start();
    this.startRebound(side);
  }

  afterMadeBasket(scoringSideId) {
    const nextOffense = this.opponentOf(scoringSideId);
    this.beginPossession(nextOffense, { live: false, resetClock: true });
  }

  beginPossession(sideId, { live, resetClock, seconds }) {
    this.offenseId = sideId;
    this.pendingPassTargets.clear();
    this.reboundFavorite = null;

    const side = this.sides[sideId];
    if (resetClock) {
      this.shotClock.reset(seconds ?? this.shotClock.duration);
    }

    if (live) {
      this.frontcourtEstablished = this.court.isFrontcourt(this.ball.position, side.basketIndex);
      this.backcourtRemaining = this.backcourtLimit;
      this.shotClock.start();
      this.phase = MatchPhase.LIVE;
      this.bus.emit(GameEvents.POSSESSION_CHANGED, { sideId, live: true });
      return;
    }

    this.resetPositions('inbound', sideId);
    this.frontcourtEstablished = false;
    this.backcourtRemaining = this.backcourtLimit;
    this.phase = MatchPhase.DEAD_BALL;
    this.phaseTimer = 1.05;
    this.clock.stop();
    this.shotClock.stop();
    this.bus.emit(GameEvents.INBOUND, { sideId });
    this.bus.emit(GameEvents.POSSESSION_CHANGED, { sideId, live: false });
  }

  resetPositions(kind, offenseId = this.offenseId) {
    for (const side of this.sideList) {
      const isOffense = side.id === offenseId;
      for (const actor of side.actors) {
        actor.cancelCharge();
        let spot;
        if (kind === 'tipoff') {
          spot = this.formation.transitionSpot(actor.lineupIndex, side.basketIndex);
        } else if (isOffense) {
          spot = this.formation.inboundSpot(actor.lineupIndex, side.defendingBasket);
        } else {
          spot = this.formation.transitionSpot(actor.lineupIndex, side.defendingBasket);
        }
        actor.placeAt(spot.x, spot.y);
      }
    }

    if (kind === 'inbound') {
      const inbounder = this.sides[offenseId].actors[0];
      this.ball.attachTo(inbounder);
      this.sides[offenseId].setControlled(inbounder);
    }
  }

  inboundSpotFor(actor) {
    const side = this.sides[actor.side];
    if (side.id === this.offenseId) {
      return this.formation.inboundSpot(actor.lineupIndex, side.defendingBasket);
    }
    return this.formation.transitionSpot(actor.lineupIndex, side.defendingBasket);
  }

  resolveBallContacts(dt) {
    if (this.ball.mode === BallMode.PASS) {
      this.checkInterception();
      return;
    }
    if (this.ball.mode === BallMode.LOOSE) {
      this.checkLooseBall(dt);
    }
  }

  checkInterception() {
    const defense = this.defenseSide();
    for (const actor of defense.actors) {
      const distance = Vector2.distance(actor.position, this.ball.position);
      if (distance >= INTERCEPT_RADIUS || this.ball.height > 8 || this.ball.height < 1.5) {
        continue;
      }
      if (this.rng.chance(0.16 + actor.player.normalized('steal') * 0.24)) {
        this.boxScore.add(actor.id, 'steals');
        const passer = this.lastPass?.passer;
        if (passer) {
          this.boxScore.add(passer.id, 'turnovers');
        }
        this.ball.attachTo(actor);
        this.bus.emit(GameEvents.STEAL, { defender: actor, handler: passer ?? null });
        this.announce(`Intercepted by ${actor.player.lastName}!`, 1.4);
        this.beginPossession(defense.id, { live: true, resetClock: true });
        return;
      }
    }
  }

  checkLooseBall(dt) {
    if (!this.court.isInBounds(this.ball.position, 0)) {
      const lastSide = this.ball.lastHolder ? this.ball.lastHolder.side : this.offenseId;
      this.announce('Out of bounds', 1.4);
      this.bus.emit(GameEvents.VIOLATION, { kind: 'outOfBounds', sideId: lastSide });
      this.beginPossession(this.opponentOf(lastSide), { live: false, resetClock: true });
      return;
    }

    if (this.ball.looseAge < 0.2 || this.ball.height > 8.5) {
      return;
    }

    let claimer = null;
    let best = Infinity;
    for (const side of this.sideList) {
      for (const actor of side.actors) {
        const radius = actor === this.reboundFavorite ? FAVORITE_PICKUP_RADIUS : PICKUP_RADIUS;
        const distance = Vector2.distance(actor.position, this.ball.position);
        if (distance <= radius && distance < best) {
          best = distance;
          claimer = actor;
        }
      }
    }

    if (!claimer) {
      return;
    }

    const previousOffense = this.offenseId;
    this.ball.attachTo(claimer);
    this.boxScore.add(claimer.id, 'rebounds');
    this.bus.emit(GameEvents.REBOUND, { actor: claimer, offensive: claimer.side === previousOffense });

    if (claimer.side === previousOffense) {
      this.announce(`Offensive board — ${claimer.player.lastName}`, 1.2);
      this.shotClock.resetOffensiveRebound();
      this.shotClock.start();
      this.phase = MatchPhase.LIVE;
      return;
    }

    this.beginPossession(claimer.side, { live: true, resetClock: true });
  }

  tickClocks(dt) {
    this.shotClock.tick(dt);
    if (!this.clock.tick(dt)) {
      return;
    }
    if (this.ball.mode === BallMode.SHOT) {
      this.pendingPeriodEnd = true;
      return;
    }
    this.endPeriod();
  }

  checkViolations() {
    if (this.phase !== MatchPhase.LIVE) {
      return;
    }

    if (this.shotClock.remaining <= 0 && this.ball.mode === BallMode.HELD) {
      this.callViolation('shotClock', 'Shot clock violation');
      return;
    }

    if (!this.rules.violations.backcourt) {
      return;
    }

    const offense = this.offenseSide();
    const handler = offense.ballHandler();
    if (!handler) {
      return;
    }

    if (!this.frontcourtEstablished) {
      this.backcourtRemaining -= this.world.dt;
      if (this.court.isFrontcourt(handler.position, offense.basketIndex, FRONTCOURT_MARGIN)) {
        this.frontcourtEstablished = true;
        return;
      }
      if (this.backcourtRemaining <= 0) {
        this.callViolation('backcourtTimer', 'Eight second violation');
      }
      return;
    }

    if (!this.court.isFrontcourt(handler.position, offense.basketIndex, -FRONTCOURT_MARGIN)) {
      this.callViolation('backcourt', 'Backcourt violation');
    }
  }

  callViolation(kind, message) {
    const offending = this.offenseId;
    const handler = this.offenseSide().ballHandler();
    if (handler) {
      this.boxScore.add(handler.id, 'turnovers');
    }
    this.bus.emit(GameEvents.VIOLATION, { kind, sideId: offending });
    this.announce(message, 1.8);
    this.beginPossession(this.opponentOf(offending), { live: false, resetClock: true });
  }

  endPeriod() {
    this.clock.stop();
    this.shotClock.stop();
    this.phase = MatchPhase.PERIOD_BREAK;
    this.phaseTimer = 2.6;
    this.ball.setDead(this.ball.position);
    this.bus.emit(GameEvents.PERIOD_ENDED, { period: this.clock.period });
    this.announce(`End of ${this.clock.periodLabel}`, 2.4);
  }

  beginNextPeriod() {
    const tied = this.scoreboard.isTied([SideId.HOME, SideId.AWAY]);

    if (this.clock.isFinalPeriod) {
      if (!tied) {
        this.finishMatch();
        return;
      }
      const overtimeSeconds = Math.max(30, Math.round(this.clock.periodSeconds / 2));
      this.clock.startOvertime(overtimeSeconds);
      this.announce('Overtime!', 2.2);
    } else {
      this.clock.advancePeriod();
      if (this.clock.period === 3) {
        this.swapBaskets();
      }
    }

    this.scoreboard.resetPeriodFouls();
    for (const side of this.sideList) {
      side.resetFatigue();
    }
    this.ai.reset();

    const nextOffense = this.possessionArrow;
    this.possessionArrow = this.opponentOf(nextOffense);
    this.beginPossession(nextOffense, { live: false, resetClock: true });
    this.phaseTimer = 1.6;
    this.bus.emit(GameEvents.PERIOD_STARTED, { period: this.clock.period });
    this.announce(`${this.clock.periodLabel} start`, 1.6);
  }

  swapBaskets() {
    for (const side of this.sideList) {
      side.swapBaskets();
    }
  }

  finishMatch() {
    this.phase = MatchPhase.FINAL;
    this.clock.stop();
    this.shotClock.stop();
    this.ball.setDead(this.ball.position);
    const summary = this.summary();
    this.bus.emit(GameEvents.MATCH_ENDED, summary);
  }

  announce(text, duration = 1.6) {
    this.bus.emit(GameEvents.ANNOUNCE, { text, duration });
  }

  defenseOf(side) {
    return side.id === SideId.HOME ? this.sides[SideId.AWAY] : this.sides[SideId.HOME];
  }

  summary() {
    const periodCount = Math.max(this.clock.periodCount, this.clock.period);
    return {
      home: {
        team: this.sides[SideId.HOME].team,
        score: this.scoreboard.score(SideId.HOME),
        line: this.scoreboard.lineFor(SideId.HOME, periodCount),
        players: this.boxScore.forSide(SideId.HOME),
        isHuman: this.sides[SideId.HOME].isHuman
      },
      away: {
        team: this.sides[SideId.AWAY].team,
        score: this.scoreboard.score(SideId.AWAY),
        line: this.scoreboard.lineFor(SideId.AWAY, periodCount),
        players: this.boxScore.forSide(SideId.AWAY),
        isHuman: this.sides[SideId.AWAY].isHuman
      },
      periodCount,
      periodLabels: this.periodLabels(periodCount)
    };
  }

  periodLabels(periodCount) {
    const labels = [];
    for (let index = 1; index <= periodCount; index += 1) {
      labels.push(GameClock.labelFor(index, this.clock.regulationPeriods));
    }
    return labels;
  }
}
