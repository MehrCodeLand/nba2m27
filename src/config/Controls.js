export const ControlSchemes = {
  p1: {
    label: 'Player 1',
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    shoot: 'KeyF',
    pass: 'KeyG',
    sprint: 'KeyV',
    switch: 'KeyC'
  },
  p2: {
    label: 'Player 2',
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    shoot: 'Period',
    pass: 'Comma',
    sprint: 'Slash',
    switch: 'KeyM'
  }
};

export const MenuKeys = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  confirm: ['Enter', 'Space'],
  back: ['Escape', 'Backspace'],
  pause: ['Escape', 'KeyP']
};

export const CONTROL_HINTS = [
  { action: 'Move', p1: 'W A S D', p2: 'Arrow Keys' },
  { action: 'Shoot (hold)', p1: 'F', p2: '.' },
  { action: 'Pass', p1: 'G', p2: ',' },
  { action: 'Sprint / Steal', p1: 'V', p2: '/' },
  { action: 'Switch Player', p1: 'C', p2: 'M' }
];
