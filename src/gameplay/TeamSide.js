import { PlayerActor } from './PlayerActor.js';
import { Vector2 } from '../domain/Vector2.js';

export const SideId = Object.freeze({
  HOME: 'home',
  AWAY: 'away'
});

export class TeamSide {
  constructor({ id, team, basketIndex, controlType, lineupSize }) {
    this.id = id;
    this.team = team;
    this.basketIndex = basketIndex;
    this.controlType = controlType;
    this.actors = team
      .starters(lineupSize)
      .map((player, index) => new PlayerActor(player, id, index));
    this.controlledActor = this.actors[0] ?? null;
    this.autoSwitch = true;
  }

  get isHuman() {
    return this.controlType === 'human';
  }

  get defendingBasket() {
    return this.basketIndex === 0 ? 1 : 0;
  }

  swapBaskets() {
    this.basketIndex = this.defendingBasket;
  }

  ballHandler() {
    return this.actors.find((actor) => actor.hasBall) ?? null;
  }

  nearestTo(point, filter = null) {
    let nearest = null;
    let best = Infinity;
    for (const actor of this.actors) {
      if (filter && !filter(actor)) {
        continue;
      }
      const distance = Vector2.distance(actor.position, point);
      if (distance < best) {
        best = distance;
        nearest = actor;
      }
    }
    return nearest;
  }

  setControlled(actor) {
    if (!actor || actor.side !== this.id) {
      return this.controlledActor;
    }
    for (const candidate of this.actors) {
      candidate.controlled = candidate === actor;
    }
    this.controlledActor = actor;
    return actor;
  }

  cycleControlled(point) {
    const ordered = [...this.actors].sort(
      (a, b) => Vector2.distance(a.position, point) - Vector2.distance(b.position, point)
    );
    const currentIndex = ordered.indexOf(this.controlledActor);
    const next = ordered[(currentIndex + 1) % ordered.length];
    return this.setControlled(next);
  }

  resetFatigue() {
    for (const actor of this.actors) {
      actor.fatigue = Math.min(1, actor.fatigue + 0.35);
    }
  }
}
