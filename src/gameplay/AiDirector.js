import { Vector2 } from '../domain/Vector2.js';
import { BallMode } from './Ball.js';
import { MatchPhase } from './MatchPhase.js';

const ADVANCE_MARGIN = 4;

export class AiDirector {
  constructor(rules, formation, rng) {
    this.rules = rules;
    this.formation = formation;
    this.rng = rng;
    this.memory = new Map();
  }

  stateOf(actor) {
    if (!this.memory.has(actor.id)) {
      this.memory.set(actor.id, {
        decisionTimer: 0,
        shooting: false,
        releaseAt: 0,
        driftX: 0,
        driftY: 0,
        driftTimer: 0,
        cutTimer: this.rng.range(2, 6)
      });
    }
    return this.memory.get(actor.id);
  }

  reset() {
    this.memory.clear();
  }

  notifyCatch(actor) {
    const state = this.stateOf(actor);
    state.decisionTimer = 0;
    state.shooting = false;
  }

  updateTeam(side, world, skipActor = null) {
    for (const actor of side.actors) {
      if (actor === skipActor) {
        continue;
      }
      actor.intent.reset();
      this.updateActor(actor, world);
    }
  }

  updateActor(actor, world) {
    const state = this.stateOf(actor);
    state.decisionTimer -= world.dt;
    state.driftTimer -= world.dt;
    state.cutTimer -= world.dt;

    if (state.driftTimer <= 0) {
      state.driftTimer = this.rng.range(1.4, 3.2);
      state.driftX = this.rng.range(-2.6, 2.6);
      state.driftY = this.rng.range(-3.4, 3.4);
    }

    if (world.phase === MatchPhase.FREE_THROW) {
      this.moveToSpot(actor, world.freeThrowSpotFor(actor));
      return;
    }

    if (world.phase === MatchPhase.DEAD_BALL || world.phase === MatchPhase.PERIOD_BREAK) {
      this.moveToSpot(actor, world.inboundSpotFor(actor));
      return;
    }

    if (world.ball.mode === BallMode.SHOT) {
      this.moveToSpot(actor, this.formation.reboundSpot(actor.lineupIndex, world.shotBasketIndex));
      return;
    }

    if (world.ball.mode === BallMode.LOOSE) {
      this.chaseLooseBall(actor, world);
      return;
    }

    if (actor.side === world.offense.id) {
      this.updateOffense(actor, world, state);
      return;
    }

    this.updateDefense(actor, world, state);
  }

  chaseLooseBall(actor, world) {
    const side = actor.side === world.offense.id ? world.offense : world.defense;
    const closest = side.nearestTo(world.ball.position);
    if (closest === actor || Vector2.distance(actor.position, world.ball.position) < 12) {
      actor.intent.seek(actor.position, world.ball.position, 0.3);
      actor.intent.sprint = true;
      return;
    }
    this.moveToSpot(actor, this.formation.offensiveSpot(actor.lineupIndex, world.offense.basketIndex));
  }

  updateOffense(actor, world, state) {
    if (actor.hasBall) {
      this.updateBallHandler(actor, world, state);
      return;
    }

    const basketIndex = world.offense.basketIndex;
    const inFrontcourt = world.court.isFrontcourt(world.ball.position, basketIndex);
    const base = inFrontcourt
      ? this.formation.offensiveSpot(actor.lineupIndex, basketIndex)
      : this.formation.transitionSpot(actor.lineupIndex, basketIndex);

    const spot = {
      x: base.x + state.driftX,
      y: base.y + state.driftY
    };

    if (state.cutTimer <= 0 && inFrontcourt) {
      state.cutTimer = this.rng.range(4, 9);
      const hoop = world.court.hoop(basketIndex);
      spot.x = (spot.x + hoop.x) / 2;
      spot.y = (spot.y + hoop.y) / 2;
    }

    this.moveToSpot(actor, spot, 1.4);
  }

  updateBallHandler(actor, world, state) {
    const basketIndex = world.offense.basketIndex;
    const court = world.court;
    const hoop = court.hoop(basketIndex);
    const defenders = world.defense.actors;

    if (state.shooting) {
      actor.intent.shootHeld = true;
      if (actor.shotCharge >= state.releaseAt) {
        actor.intent.shootReleased = true;
        state.shooting = false;
      }
      return;
    }

    if (!court.isFrontcourt(actor.position, basketIndex, ADVANCE_MARGIN)) {
      const entry = { x: hoop.x - court.attackSign(basketIndex) * 30, y: court.centerY };
      actor.intent.seek(actor.position, entry, 1.5);
      actor.intent.sprint = world.backcourtRemaining < 5;
      return;
    }

    const nearest = this.nearestDefender(actor, defenders);
    const distanceToHoop = Vector2.distance(actor.position, hoop);
    const openness = nearest.distance;
    const shotClockPressure = world.shotClockRemaining < 4.5;

    if (shotClockPressure && actor.shootCooldown <= 0) {
      this.commitShot(actor, world, state);
      return;
    }

    if (state.decisionTimer <= 0) {
      state.decisionTimer = this.rng.range(0.45, 1.1);
      const quality = this.shotQuality(actor, world, distanceToHoop, openness);

      if (actor.shootCooldown <= 0 && this.rng.chance(quality * world.aggression * 0.9)) {
        this.commitShot(actor, world, state);
        return;
      }

      const target = this.findPassTarget(actor, world);
      if (target && actor.passCooldown <= 0) {
        const urgency = world.shotClockRemaining < 12 ? 0.35 : 0.6;
        if (this.rng.chance(urgency)) {
          actor.intent.passPressed = true;
          world.requestPassTarget(actor, target);
          return;
        }
      }
    }

    const driveLane = {
      x: hoop.x - court.attackSign(basketIndex) * 3.5,
      y: hoop.y + state.driftY * 0.4
    };
    const shouldDrive =
      openness > 3.2 && distanceToHoop > 7 && actor.player.normalized('inside') > 0.58;
    const target = shouldDrive
      ? driveLane
      : {
          x: actor.position.x + state.driftX * 0.6,
          y: actor.position.y + state.driftY * 0.6
        };

    actor.intent.seek(actor.position, target, 1.1);
    actor.intent.sprint = shouldDrive && openness > 4.5;
    this.avoidPressure(actor, nearest.defender);
  }

  shotQuality(actor, world, distanceToHoop, openness) {
    const court = world.court;
    const isThree = court.isThreePointShot(actor.position, world.offense.basketIndex);
    const zoneRating = isThree
      ? actor.player.normalized('three')
      : distanceToHoop < 9
        ? actor.player.normalized('inside')
        : actor.player.normalized('midrange');

    const space = Math.min(1, openness / 7);
    const range = distanceToHoop > 28 ? 0 : distanceToHoop > 26 ? 0.7 : 1;
    const clockBias = world.shotClockRemaining < 10 ? 1.35 : 1;
    return Math.min(0.95, space * zoneRating * range * clockBias);
  }

  commitShot(actor, world, state) {
    state.shooting = true;
    const ideal = this.rules.shooting.maxChargeSeconds * 0.74;
    const noise = (1.15 - world.reaction) * 0.3;
    state.releaseAt = Math.max(0.14, ideal + this.rng.range(-noise, noise));
    actor.intent.shootHeld = true;
  }

  avoidPressure(actor, defender) {
    if (!defender) {
      return;
    }
    const distance = Vector2.distance(actor.position, defender.position);
    if (distance > 3) {
      return;
    }
    const away = Vector2.direction(defender.position, actor.position);
    actor.intent.move.x = actor.intent.move.x * 0.4 + away.x * 0.8;
    actor.intent.move.y = actor.intent.move.y * 0.4 + away.y * 0.8;
    actor.intent.move.normalize();
  }

  updateDefense(actor, world, state) {
    const offense = world.offense;
    const assignment = offense.actors[actor.lineupIndex] ?? offense.actors[0];
    actor.assignment = assignment?.id ?? null;
    if (!assignment) {
      return;
    }

    const handler = offense.ballHandler();
    const guardingBall = handler === assignment;
    const tightness = guardingBall ? 3.6 : 4.4;
    const spot = this.formation.defensiveSpot(
      assignment.position,
      world.defense.defendingBasket,
      tightness
    );

    if (!guardingBall && handler) {
      const helpBias = 0.22 * world.aggression;
      spot.x += (handler.position.x - spot.x) * helpBias;
      spot.y += (handler.position.y - spot.y) * helpBias;
    }

    actor.intent.seek(actor.position, spot, 0.7);
    actor.intent.sprint = Vector2.distance(actor.position, spot) > 9;

    if (guardingBall && handler && actor.stealCooldown <= 0) {
      const distance = Vector2.distance(actor.position, handler.position);
      if (distance < this.rules.physics.stealRange) {
        const desire =
          world.aggression * world.reaction * actor.player.normalized('steal') * world.dt * 0.3;
        if (this.rng.chance(desire)) {
          actor.intent.stealPressed = true;
        }
      }
    }
  }

  moveToSpot(actor, spot, arriveRadius = 0.9) {
    actor.intent.seek(actor.position, spot, arriveRadius);
  }

  nearestDefender(actor, defenders) {
    let nearest = null;
    let best = Infinity;
    for (const defender of defenders) {
      const distance = Vector2.distance(actor.position, defender.position);
      if (distance < best) {
        best = distance;
        nearest = defender;
      }
    }
    return { defender: nearest, distance: best };
  }

  findPassTarget(actor, world) {
    const offense = world.offense;
    const defenders = world.defense.actors;
    const hoop = world.court.hoop(offense.basketIndex);
    let best = null;
    let bestScore = 0.2;

    for (const mate of offense.actors) {
      if (mate === actor || !this.passLaneClear(actor, mate, defenders)) {
        continue;
      }
      const openness = this.nearestDefender(mate, defenders).distance;
      const advance =
        Vector2.distance(actor.position, hoop) - Vector2.distance(mate.position, hoop);
      const score = openness * 0.28 + advance * 0.16;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  passLaneClear(from, to, defenders) {
    const dx = to.position.x - from.position.x;
    const dy = to.position.y - from.position.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = dx / length;
    const ny = dy / length;

    for (const defender of defenders) {
      const rx = defender.position.x - from.position.x;
      const ry = defender.position.y - from.position.y;
      const projection = rx * nx + ry * ny;
      if (projection < 0.5 || projection > length) {
        continue;
      }
      const perpendicular = Math.abs(rx * -ny + ry * nx);
      if (perpendicular < 1.9) {
        return false;
      }
    }
    return true;
  }
}
