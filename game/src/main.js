// Starlight Survey — entry point: canvas setup, the frame loop, and the
// ?shot= staging hook for screenshots. The game runs at a fixed 1280x720
// internal resolution and scales to the window.
import { VIEW_H, VIEW_W } from './config.js';
import { createInput, endFrame } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';
import { createWorld, updateWorld } from './world.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shot = params.get('shot') || '';

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(seed);
// The mouse steers in world space: main.js converts the canvas point through
// the camera each frame before the world reads it.
input.mouseWorldX = world.ship.x;
input.mouseWorldY = world.ship.y;

if (shot) applyShot(world, shot, seed);

// Exposed for play-testing: the shooter reads state and drives input here.
window.__game = { world, input, audio };

let last = performance.now();
let statusTimer = 0;

function cameraOrigin() {
  let cx = world.ship.x - VIEW_W / 2;
  let cy = world.ship.y - VIEW_H / 2;
  if (world.screen === 'title') {
    cx = 900 + Math.sin(world.time * 0.05) * 300;
    cy = 700 + Math.cos(world.time * 0.04) * 200;
  }
  cx = Math.max(0, Math.min(3600 - VIEW_W, cx));
  cy = Math.max(0, Math.min(2600 - VIEW_H, cy));
  return { x: cx, y: cy };
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const cam = cameraOrigin();
  input.mouseWorldX = cam.x + input.mouse.x;
  input.mouseWorldY = cam.y + input.mouse.y;
  updateWorld(world, input, dt, audio);
  render(ctx, world);
  statusTimer += dt;
  if (statusTimer > 1) {
    statusTimer = 0;
    statusEl.textContent = `Starlight Survey: screen ${world.screen}, score ${world.score}, ` +
      `sites ${world.surveyed.size} of 9, fuel ${Math.round(world.fuel)} percent.`;
  }
  endFrame(input);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
