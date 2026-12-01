// LAST HARVEST — entry point: canvas setup, game loop, screenshot mode.
// ?shot=cover|plant|harvest|fair&seed=N stages one frozen frame of the real
// game (same seed, same frame); without it the game plays live.
import { VIEW } from './config.js';
import { createWorld, tick } from './world.js';
import { drawGame } from './render.js';
import { attachMouse, attachKeyboard, announce } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

const world = createWorld(seed);
const sound = createSound();
const ui = {
  title: true,
  showUpgrades: false,
  muted: false,
  mouse: null,
  hoverPlot: -1,
};

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  canvas.style.width = `${VIEW.width}px`;
  canvas.style.height = `${VIEW.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

if (shotName) {
  // Screenshot mode: stage the scene, draw one frozen frame, stop.
  const staged = stageShot(shotName, world, ui);
  ui.title = staged.screen === 'title';
  drawGame(ctx, world, ui);
  document.title = `LAST HARVEST — ${shotName}`;
} else {
  attachMouse(canvas, world, ui, sound);
  attachKeyboard(world, ui, sound);
  let last = performance.now();
  let announceAt = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!ui.title) tick(world, dt);
    drawGame(ctx, world, ui);
    if (now - announceAt > 5000) {
      announceAt = now;
      announce(world);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
