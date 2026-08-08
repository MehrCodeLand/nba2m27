import { Vector2 } from '../domain/Vector2.js';
import { Intent } from './Intent.js';

export class PlayerActor {
  constructor(player, side, lineupIndex) {
    this.player = player;
    this.side = side;
    this.lineupIndex = lineupIndex;
    this.position = new Vector2();
    this.velocity = new Vector2();
    this.spawn = new Vector2();
    this.intent = new Intent();
    this.facing = 1;
    this.hasBall = false;
    this.controlled = false;
    this.fouls = 0;
    this.fatigue = 1;
    this.shotCharge = 0;
    this.charging = false;
    this.stealCooldown = 0;
    this.passCooldown = 0;
    this.shootCooldown = 0;
    this.animationPhase = 0;
    this.armRaise = 0;
    this.assignment = null;
  }

  get id() {
    return this.player.id;
  }

  get name() {
    return this.player.name;
  }

  get number() {
    return this.player.number;
  }

  get heightFeet() {
    return this.player.height / 12;
  }

  placeAt(x, y) {
    this.position.set(x, y);
    this.spawn.set(x, y);
    this.velocity.set(0, 0);
    return this;
  }

  maxSpeed(physics) {
    const speedFactor = 0.78 + this.player.normalized('speed') * 0.32;
    const sprintFactor = this.intent.sprint ? physics.sprintMultiplier : 1;
    const ballFactor = this.hasBall ? physics.ballHandlerPenalty : 1;
    const fatigueFactor = 0.82 + this.fatigue * 0.18;
    return physics.baseSpeed * speedFactor * sprintFactor * ballFactor * fatigueFactor;
  }

  update(dt, physics) {
    const target = this.maxSpeed(physics);
    const desiredX = this.intent.move.x * target;
    const desiredY = this.intent.move.y * target;
    const acceleration = this.intent.move.length() > 0 ? 9.5 : 13;

    this.velocity.x += (desiredX - this.velocity.x) * Math.min(1, acceleration * dt);
    this.velocity.y += (desiredY - this.velocity.y) * Math.min(1, acceleration * dt);

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;

    if (Math.abs(this.velocity.x) > 0.6) {
      this.facing = this.velocity.x > 0 ? 1 : -1;
    }

    this.animationPhase += this.velocity.length() * dt * 1.4;
    this.updateStamina(dt);
    this.updateCooldowns(dt);
    this.updateCharge(dt, physics);
  }

  updateStamina(dt) {
    const exertion = this.velocity.length() / 20;
    const drain = this.intent.sprint ? 0.055 : 0.02;
    const recovery = 0.045 * (0.5 + this.player.normalized('stamina'));
    this.fatigue += (recovery * (1 - exertion) - drain * exertion) * dt;
    this.fatigue = Math.min(1, Math.max(0.35, this.fatigue));
  }

  updateCooldowns(dt) {
    this.stealCooldown = Math.max(0, this.stealCooldown - dt);
    this.passCooldown = Math.max(0, this.passCooldown - dt);
    this.shootCooldown = Math.max(0, this.shootCooldown - dt);
  }

  updateCharge(dt, physics) {
    if (this.charging) {
      this.shotCharge = Math.min(physics.maxCharge, this.shotCharge + dt);
      this.armRaise = Math.min(1, this.armRaise + dt * 5);
    } else {
      this.armRaise = Math.max(0, this.armRaise - dt * 4);
    }
  }

  beginCharge() {
    if (this.shootCooldown > 0) {
      return false;
    }
    this.charging = true;
    this.shotCharge = 0;
    return true;
  }

  releaseCharge() {
    const charge = this.shotCharge;
    this.charging = false;
    this.shotCharge = 0;
    return charge;
  }

  cancelCharge() {
    this.charging = false;
    this.shotCharge = 0;
    this.armRaise = 0;
  }

  isMoving() {
    return this.velocity.length() > 1.5;
  }
}
