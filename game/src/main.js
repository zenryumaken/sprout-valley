// Sprout Valley — boot, the game loop and the day-end transition.
// The loop runs the world at a fixed 60 Hz step whatever the display's rate;
// in a screenshot scene (?shot=…) time is frozen, so the frame is the same
// every time it is taken.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { attachInput } from './input.js';
import { burst, render } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, gardenSummary } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Date.now() % 2147483647);
const shotName = params.get('shot');
const shotMode = shotName !== null;

const world = createWorld(seed);
const view = { time: 0, night: 0, pointer: { x: -100, y: -100, insideCanvas: false } };

let best = 0;
try { best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0; } catch { best = 0; }

function saveBest() {
  const earned = gardenSummary(world).earned;
  if (earned > best) {
    best = earned;
    try { window.localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
}

// The night falls for a breath after End Day, then lifts on the new morning.
let nightAnim = null;
function playNight() {
  nightAnim = { t: 0, dur: 1.1 };
}

const pointer = attachInput(canvas, world, {
  onAction() { saveBest(); },
  onEndDay() { saveBest(); playNight(); },
});

// Clicks that water or harvest leave a little burst where they land.
canvas.addEventListener('pointerdown', () => {
  const p = view.pointer;
  if (world.tool === 'water') burst(p.x + 30, p.y + 12, 'water');
  else if (world.tool === 'harvest') burst(p.x, p.y, 'sparkle');
});
view.pointer = pointer;

if (shotMode) {
  stageShot(shotName, world, pointer);
  view.time = 2.5;
  render(ctx, world, view, 0);
  document.title = `Sprout Valley — ${shotName}`;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      view.time += STEP;
      acc -= STEP;
    }
    if (nightAnim) {
      nightAnim.t += dt;
      const half = nightAnim.dur / 2;
      view.night = nightAnim.t < half
        ? nightAnim.t / half
        : 1 - (nightAnim.t - half) / half;
      if (nightAnim.t >= nightAnim.dur) { nightAnim = null; view.night = 0; }
    }
    render(ctx, world, view, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// A tiny handle for the play-tester: window.__garden exposes the world.
window.__garden = world;
