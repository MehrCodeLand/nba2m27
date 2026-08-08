export class TeamController {
  constructor(side, aiDirector) {
    this.side = side;
    this.ai = aiDirector;
  }

  update() {
    throw new Error('update not implemented');
  }

  onPossessionChanged() {}
}
