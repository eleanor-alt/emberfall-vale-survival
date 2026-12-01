// Emberfall Vale — the player. Movement, the axe swing, eating, and the
// crafting hotbar all live here; the render module draws what it returns.
import {
  AXE_RANGE, AXE_SWING_MS, BERRY_HUNGER_PER_EAT, CAMPFIRE_HEAL_PER_SEC,
  PLAYER_MAX_HEALTH, PLAYER_MAX_HUNGER, PLAYER_RADIUS, PLAYER_SPEED,
  RECIPES, SCORE_PER_GATHER, STARVE_DAMAGE_PER_SEC, HUNGER_DRAIN_PER_SEC,
  TILE, TREE_WOOD, ROCK_STONE, BUSH_BERRIES, WORLD_COLS, WORLD_ROWS,
} from './config.js';
import { clamp, distance } from './random.js';
import { nearestNode } from './world.js';

export function createPlayer(world) {
  return {
    x: world.spawn.x,
    y: world.spawn.y,
    vx: 0, vy: 0,
    facing: 1, // -1 left, 1 right; mouse aim sets the swing arc
    aimAngle: 0,
    health: PLAYER_MAX_HEALTH,
    hunger: PLAYER_MAX_HUNGER,
    swingTimer: 0,
    swingHitDone: false,
    hurtFlash: 0,
    walkPhase: 0,
    moving: false,
    inventory: { wood: 0, stone: 0, fiber: 0, berries: 2 },
    gathered: 0,
    wolvesSlain: 0,
    daysSurvived: 0,
    score: 0,
    nearFire: false,
  };
}

export function updatePlayer(player, input, world, enemies, audio, dt, camera) {
  // Movement (WASD / arrows), blocked by water and the world edge.
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len > 0) { mx /= len; my /= len; }
  const speed = PLAYER_SPEED * (player.hunger <= 0 ? 0.75 : 1);
  const nx = player.x + mx * speed * dt;
  const ny = player.y + my * speed * dt;
  if (world.isLand(nx, player.y)) player.x = nx;
  if (world.isLand(player.x, ny)) player.y = ny;
  player.x = clamp(player.x, 24, WORLD_COLS * TILE - 24);
  player.y = clamp(player.y, 24, WORLD_ROWS * TILE - 24);
  player.moving = len > 0;
  if (player.moving) player.walkPhase += dt * 11;
  if (mx !== 0) player.facing = mx > 0 ? 1 : -1;

  // Aim follows the mouse in screen space, converted through the camera.
  player.aimAngle = Math.atan2(
    input.mouseY - (player.y - camera.y),
    input.mouseX - (player.x - camera.x),
  );

  // Hunger drains; starving hurts. Standing by a lit campfire slowly heals.
  player.hunger = clamp(player.hunger - HUNGER_DRAIN_PER_SEC * dt, 0, PLAYER_MAX_HUNGER);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - STARVE_DAMAGE_PER_SEC * dt, 0, PLAYER_MAX_HEALTH);
  }
  player.nearFire = world.structures.some(
    (s) => s.kind === 'campfire' && distance(player.x, player.y, s.x, s.y) < 150,
  );
  if (player.nearFire && player.health < PLAYER_MAX_HEALTH) {
    player.health = clamp(player.health + CAMPFIRE_HEAL_PER_SEC * dt, 0, PLAYER_MAX_HEALTH);
  }
  if (player.hurtFlash > 0) player.hurtFlash -= dt;

  // Axe swing: one press, one swing; the hit lands mid-swing.
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (input.swingPressed && player.swingTimer <= 0) {
    player.swingTimer = AXE_SWING_MS / 1000;
    player.swingHitDone = false;
    audio.sfx.chop();
  }
  if (player.swingTimer > 0 && !player.swingHitDone
      && player.swingTimer < (AXE_SWING_MS / 1000) * 0.55) {
    player.swingHitDone = true;
    landAxeHit(player, world, enemies, audio);
  }

  // Eat a berry (Q or E when a bush is near picks first, else eats).
  if (input.pressed('KeyQ')) eatBerry(player, audio);
  if (input.pressed('KeyE')) {
    const node = nearestNode(world, player.x, player.y, AXE_RANGE + 14);
    if (node && node.kind === 'bush') gatherNode(player, node, world, audio);
    else eatBerry(player, audio);
  }

  // Crafting hotbar: 1 campfire, 2 spike trap, 3 torch.
  if (input.pressed('Digit1')) tryCraft(player, world, 'campfire', audio);
  if (input.pressed('Digit2')) tryCraft(player, world, 'spikes', audio);
  if (input.pressed('Digit3')) tryCraft(player, world, 'torch', audio);
}

function landAxeHit(player, world, enemies, audio) {
  const hx = player.x + Math.cos(player.aimAngle) * AXE_RANGE * 0.7;
  const hy = player.y + Math.sin(player.aimAngle) * AXE_RANGE * 0.7;
  // Wolves first — a swing that connects with a wolf hurts it.
  for (const wolf of enemies) {
    if (!wolf.alive) continue;
    if (distance(hx, hy, wolf.x, wolf.y) < 34) {
      wolf.hp -= 1;
      wolf.flash = 0.15;
      wolf.x += Math.cos(player.aimAngle) * 14;
      wolf.y += Math.sin(player.aimAngle) * 14;
      if (wolf.hp <= 0) {
        wolf.alive = false;
        player.wolvesSlain += 1;
        player.score += 50;
        audio.sfx.wolfDie();
      } else {
        audio.sfx.hurt();
      }
      return;
    }
  }
  const node = nearestNode(world, hx, hy, AXE_RANGE);
  if (node) gatherNode(player, node, world, audio);
}

function gatherNode(player, node, world, audio) {
  node.hp -= 1;
  audio.sfx.pickup();
  player.score += SCORE_PER_GATHER;
  player.gathered += 1;
  if (node.hp > 0) return;
  if (node.kind === 'tree') {
    player.inventory.wood += TREE_WOOD;
    player.inventory.fiber += 1;
  } else if (node.kind === 'rock') {
    player.inventory.stone += ROCK_STONE;
  } else if (node.kind === 'bush') {
    player.inventory.berries += BUSH_BERRIES;
  }
  world.removeResource(node);
}

function eatBerry(player, audio) {
  if (player.inventory.berries <= 0) return;
  if (player.hunger >= PLAYER_MAX_HUNGER) return;
  player.inventory.berries -= 1;
  player.hunger = clamp(player.hunger + BERRY_HUNGER_PER_EAT, 0, PLAYER_MAX_HUNGER);
  audio.sfx.eat();
}

function tryCraft(player, world, kind, audio) {
  const recipe = RECIPES[kind];
  const inv = player.inventory;
  if (inv.wood < recipe.wood || inv.stone < recipe.stone
      || inv.fiber < recipe.fiber || inv.berries < recipe.berries) {
    return false;
  }
  const angle = player.aimAngle;
  const px = player.x + Math.cos(angle) * 46;
  const py = player.y + Math.sin(angle) * 46;
  // Only pay the cost when the build spot is actually usable land.
  if (!world.isLand(px, py)) return false;
  inv.wood -= recipe.wood;
  inv.stone -= recipe.stone;
  inv.fiber -= recipe.fiber;
  inv.berries -= recipe.berries;
  world.addStructure({ kind, x: px, y: py, lit: true, born: Date.now() });
  audio.sfx.craft();
  return true;
}

export function playerIsDead(player) {
  return player.health <= 0;
}
