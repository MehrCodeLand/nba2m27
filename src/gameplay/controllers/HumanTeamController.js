import { TeamController } from './TeamController.js';
import { MatchPhase } from '../MatchPhase.js';

export class HumanTeamController extends TeamController {
  constructor(side, aiDirector, input, schemeId) {
    super(side, aiDirector);
    this.input = input;
    this.schemeId = schemeId;
  }

  update(world) {
    this.syncControlledActor(world);

    if (world.phase !== MatchPhase.LIVE) {
      this.ai.updateTeam(this.side, world);
      return;
    }

    const controlled = this.side.controlledActor;
    if (controlled) {
      controlled.intent.reset();
      this.input.applyTo(controlled.intent, this.schemeId);
      if (controlled.intent.switchPressed && !controlled.hasBall) {
        const next = this.side.cycleControlled(world.ball.position);
        next.intent.reset();
        world.notifyControlSwitch(this.side, next);
      }
    }

    this.ai.updateTeam(this.side, world, controlled);
  }

  syncControlledActor(world) {
    if (world.phase !== MatchPhase.LIVE) {
      return;
    }

    const handler = this.side.ballHandler();
    if (handler && this.side.controlledActor !== handler) {
      this.side.setControlled(handler);
      return;
    }

    if (!handler && this.side.autoSwitch) {
      const nearest = this.side.nearestTo(world.ball.position);
      if (nearest && this.side.controlledActor !== nearest) {
        this.side.setControlled(nearest);
      }
    }
  }
}
