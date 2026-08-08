export class InputManager {
  constructor(schemes) {
    this.schemes = schemes;
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.enabled = true;
    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onBlur = this.handleBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    return this;
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.down.clear();
    this.pressed.clear();
    this.released.clear();
  }

  handleKeyDown(event) {
    if (!this.enabled) {
      return;
    }
    if (event.repeat) {
      return;
    }
    this.down.add(event.code);
    this.pressed.add(event.code);
    if (this.shouldPreventDefault(event.code)) {
      event.preventDefault();
    }
  }

  handleKeyUp(event) {
    this.down.delete(event.code);
    this.released.add(event.code);
    if (this.shouldPreventDefault(event.code)) {
      event.preventDefault();
    }
  }

  handleBlur() {
    for (const code of this.down) {
      this.released.add(code);
    }
    this.down.clear();
  }

  shouldPreventDefault(code) {
    return code.startsWith('Arrow') || code === 'Space' || code === 'Slash' || code === 'Backspace';
  }

  isDown(code) {
    return this.down.has(code);
  }

  justPressed(code) {
    return this.pressed.has(code);
  }

  justReleased(code) {
    return this.released.has(code);
  }

  anyPressed(codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  applyTo(intent, schemeId) {
    const scheme = this.schemes[schemeId];
    if (!scheme) {
      return intent;
    }

    let x = 0;
    let y = 0;
    if (this.isDown(scheme.left)) {
      x -= 1;
    }
    if (this.isDown(scheme.right)) {
      x += 1;
    }
    if (this.isDown(scheme.up)) {
      y += 1;
    }
    if (this.isDown(scheme.down)) {
      y -= 1;
    }

    intent.move.set(x, y);
    if (intent.move.length() > 0) {
      intent.move.normalize();
    }

    intent.sprint = this.isDown(scheme.sprint);
    intent.shootHeld = this.isDown(scheme.shoot);
    intent.shootReleased = this.justReleased(scheme.shoot);
    intent.passPressed = this.justPressed(scheme.pass);
    intent.stealPressed = this.justPressed(scheme.sprint);
    intent.switchPressed = this.justPressed(scheme.switch);
    return intent;
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
  }
}
