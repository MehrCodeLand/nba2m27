import { MenuKeys } from '../config/Controls.js';

export class MenuInput {
  constructor(scene, handlers) {
    this.scene = scene;
    this.handlers = handlers;
    this.listener = (event) => this.dispatch(event);
    scene.input.keyboard.on('keydown', this.listener);
    scene.events.once('shutdown', () => this.destroy());
  }

  dispatch(event) {
    for (const [action, codes] of Object.entries(MenuKeys)) {
      if (!codes.includes(event.code)) {
        continue;
      }
      const handler = this.handlers[action];
      if (handler) {
        event.preventDefault();
        handler(event);
        return;
      }
    }
  }

  destroy() {
    this.scene.input.keyboard.off('keydown', this.listener);
  }
}
