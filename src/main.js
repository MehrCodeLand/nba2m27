import Phaser from 'phaser';
import { createContext } from './core/GameContext.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { TeamSelectScene } from './scenes/TeamSelectScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { ControlsScene } from './scenes/ControlsScene.js';
import { MatchScene } from './scenes/MatchScene.js';
import { ResultScene } from './scenes/ResultScene.js';

const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;

function reportFailure(error) {
  const splash = document.getElementById('boot-splash');
  if (!splash) {
    return;
  }
  splash.innerHTML = `<span style="letter-spacing:2px">FAILED TO LOAD GAME DATA</span><span style="letter-spacing:0;font-size:12px;opacity:0.6">${error.message}</span>`;
}

async function bootstrap() {
  const context = createContext();

  try {
    await context.load();
  } catch (error) {
    reportFailure(error);
    return;
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: '#070a12',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance'
    },
    callbacks: {
      preBoot: (instance) => instance.registry.set('context', context)
    },
    scene: [
      BootScene,
      MenuScene,
      TeamSelectScene,
      SettingsScene,
      ControlsScene,
      MatchScene,
      ResultScene
    ]
  });

  window.addEventListener('pointerdown', () => context.audio.resume(), { once: true });

  if (import.meta.env.DEV) {
    window.__game = game;
    window.__context = context;
  }

  return game;
}

bootstrap();
