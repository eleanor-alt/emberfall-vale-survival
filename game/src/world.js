// Emberfall Vale — the world. One seeded pass paints the terrain grid,
// scatters trees, rocks and berry bushes, and digs the pond. Structures
// the player builds (campfires, spike traps, torches) live here too.
import { TILE, WORLD_COLS, WORLD_ROWS } from './config.js';
import { mulberry32, range, rangeInt } from './random.js';

export const GROUND = { GRASS: 0, WATER: 1, SAND: 2, FOREST: 3 };

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const grid = new Uint8Array(WORLD_COLS * WORLD_ROWS);
  const resources = [];
  const structures = [];

  // Base grass, with a soft forest tint in patches.
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      const n = Math.sin(x * 0.35) * Math.cos(y * 0.28) + Math.sin((x + y) * 0.11);
      grid[y * WORLD_COLS + x] = n > 0.9 ? GROUND.FOREST : GROUND.GRASS;
    }
  }

  // The pond: an ellipse of water ringed by sand, south-west of centre.
  const pondX = WORLD_COLS * 0.3;
  const pondY = WORLD_ROWS * 0.68;
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      const dx = (x - pondX) / 9;
      const dy = (y - pondY) / 6;
      const d = dx * dx + dy * dy;
      if (d < 1) grid[y * WORLD_COLS + x] = GROUND.WATER;
      else if (d < 1.45) grid[y * WORLD_COLS + x] = GROUND.SAND;
    }
  }

  function tileAt(px, py) {
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return GROUND.WATER;
    return grid[ty * WORLD_COLS + tx];
  }

  function isLand(px, py) {
    const t = tileAt(px, py);
    return t !== GROUND.WATER;
  }

  function randomLandSpot(margin) {
    for (let tries = 0; tries < 60; tries++) {
      const x = range(rng, margin, WORLD_COLS * TILE - margin);
      const y = range(rng, margin, WORLD_ROWS * TILE - margin);
      if (isLand(x, y)) return { x, y };
    }
    return { x: WORLD_COLS * TILE / 2, y: WORLD_ROWS * TILE / 2 };
  }

  function scatter(kind, count, minGap) {
    const placed = [];
    for (let i = 0; i < count; i++) {
      const spot = randomLandSpot(70);
      if (placed.some((p) => Math.hypot(p.x - spot.x, p.y - spot.y) < minGap)) continue;
      const node = { kind, x: spot.x, y: spot.y, hp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : 1, maxHp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : 1, wobble: rng() * Math.PI * 2, sway: range(rng, 0.6, 1.4) };
      resources.push(node);
      placed.push(node);
    }
  }

  scatter('tree', 150, 46);
  scatter('rock', 70, 60);
  scatter('bush', 46, 70);
  // A few flower meadows for colour.
  for (let i = 0; i < 90; i++) {
    const spot = randomLandSpot(60);
    resources.push({ kind: 'flower', x: spot.x, y: spot.y, hp: 1, maxHp: 1, wobble: rng() * Math.PI * 2, sway: 1 });
  }

  const spawn = { x: WORLD_COLS * TILE / 2, y: WORLD_ROWS * TILE / 2 - 120 };

  return {
    seed, grid, resources, structures, spawn,
    tileAt, isLand, randomLandSpot,
    addStructure(struct) { structures.push(struct); },
    removeResource(node) {
      const i = resources.indexOf(node);
      if (i >= 0) resources.splice(i, 1);
    },
  };
}

// The nearest gatherable node within reach of a point, if any.
export function nearestNode(world, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const node of world.resources) {
    if (node.kind === 'flower') continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) { best = node; bestD = d; }
  }
  return best;
}
