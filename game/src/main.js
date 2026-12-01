// Emberfall Vale — the entry point. Owns the game state machine (title,
// playing, paused, game over), the fixed-step loop, the day/night clock,
// the camera, and the wiring between input, world, player, wolves and sound.
import { DAY_MS, SCORE_PER_DAY, TILE, VIEW_H, VIEW_W, WORLD_COLS, WORLD_ROWS } from './config.js';
import { createAudio } from './audio.js';
import { spawnNightWolves, updateWolves } from './enemies.js';
import { createInput } from './input.js';
import { mulberry32 } from './random.js';
import { createRenderer, drawGame, drawGameOver, drawPaused, drawTitle, isNight } from './render.js';
import { createPlayer, playerIsDead, updatePlayer } from './player.js';
import { applyShotPreset, shotPreset } from './shots.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const rng = mulberry32(20261130);

const world = createWorld(20261130);
const player = createPlayer(world);
const pack = { wolves: [], spawnedTonight: 0, spawnTimer: 0 };

const state = {
  phase: 'title', // title | playing | paused | over
  world, player, pack,
  camera: { x: 0, y: 0 },
  clockMs: 0, // milliseconds into the current day
  dayCount: 1,
  time: 0, // wall-clock seconds since load, for animation
  wasNight: false,
  nightIndex: 0,
};

function resetGame() {
  const fresh = createWorld(20261130 + state.dayCount * 7 + Math.floor(Math.random() * 1000));
  world.grid.set(fresh.grid);
  world.resources.length = 0;
  world.resources.push(...fresh.resources);
  world.structures.length = 0;
  const p = createPlayer(world);
  Object.assign(player, p);
  pack.wolves.length = 0;
  pack.spawnedTonight = 0;
  state.clockMs = 0;
  state.dayCount = 1;
  state.nightIndex = 0;
  state.wasNight = false;
  state.phase = 'playing';
}

function centreCamera() {
  const { camera } = state;
  camera.x = player.x - VIEW_W / 2;
  camera.y = player.y - VIEW_H / 2;
  camera.x = Math.max(0, Math.min(camera.x, WORLD_COLS * TILE - VIEW_W));
  camera.y = Math.max(0, Math.min(camera.y, WORLD_ROWS * TILE - VIEW_H));
}

function advanceClock(dt) {
  const before = state.clockMs;
  state.clockMs += dt * 1000;
  if (state.clockMs >= DAY_MS) {
    state.clockMs -= DAY_MS;
    state.dayCount += 1;
    player.daysSurvived += 1;
    player.score += SCORE_PER_DAY;
    state.nightIndex = 0;
    pack.spawnedTonight = 0;
    audio.sfx.dawn();
  }
  const nightNow = isNight(state.clockMs);
  if (nightNow && !state.wasNight) {
    state.nightIndex += 1;
    spawnNightWolves(pack, world, rng, state.nightIndex);
    audio.sfx.night();
  }
  if (!nightNow && state.wasNight) audio.sfx.dawn();
  state.wasNight = nightNow;
  return before;
}

function tick(dt) {
  state.time += dt;
  if (state.phase === 'title') {
    if (input.pressed('Enter') || input.mousePressed) {
      audio.unlock();
      audio.startMusic(() => isNight(state.clockMs));
      audio.sfx.click();
      state.phase = 'playing';
    }
    centreCamera();
    drawTitle(renderer.ctx, state);
    input.consumeEdges();
    return;
  }
  if (state.phase === 'paused') {
    if (input.pressed('KeyP') || input.pressed('Escape')) state.phase = 'playing';
    drawGame(renderer, state);
    drawPaused(renderer.ctx, state);
    input.consumeEdges();
    return;
  }
  if (state.phase === 'over') {
    if (input.pressed('KeyR')) resetGame();
    drawGameOver(renderer.ctx, state);
    input.consumeEdges();
    return;
  }

  // Playing.
  if (input.pressed('KeyP') || input.pressed('Escape')) {
    state.phase = 'paused';
    input.consumeEdges();
    return;
  }
  if (input.pressed('KeyM')) audio.toggleMute();
  advanceClock(dt);
  updatePlayer(player, input, world, pack.wolves, audio, dt, state.camera);
  updateWolves(pack, player, world, audio, dt, isNight(state.clockMs));
  centreCamera();
  drawGame(renderer, state);
  if (playerIsDead(player)) {
    state.phase = 'over';
    audio.sfx.gameOver();
  }
  statusLine.textContent = `Day ${state.dayCount}, ${isNight(state.clockMs) ? 'night' : 'day'}: health ${Math.ceil(player.health)}, hunger ${Math.ceil(player.hunger)}, score ${player.score}, wolves nearby ${pack.wolves.length}.`;
  input.consumeEdges();
}

// Fixed-step loop with a frame cap so a slow frame never jumps the clock.
let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    tick(STEP);
    accumulator -= STEP;
  }
  requestAnimationFrame(frame);
}

// A screenshot preset jumps straight into its scene; otherwise the title waits.
const shot = shotPreset();
if (shot) {
  applyShotPreset(state, shot);
  if (state.phase === 'playing') audio.unlock();
} else {
  state.phase = 'title';
}
centreCamera();
requestAnimationFrame(frame);
