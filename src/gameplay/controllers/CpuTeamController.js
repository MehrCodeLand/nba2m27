import { TeamController } from './TeamController.js';

export class CpuTeamController extends TeamController {
  update(world) {
    this.ai.updateTeam(this.side, world);
  }
}
