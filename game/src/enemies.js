// Emberfall Vale — the threat. Ember wolves den beyond the treeline and
// hunt at night; a few bold ones prowl the dusk. Spikes and the axe answer.
import {
  SPIKE_DAMAGE, WOLF_BITE_COOLDOWN_MS, WOLF_BITE_DAMAGE, WOLF_HEALTH,
  WOLF_NIGHT_SPEED, WOLF_RADIUS, WOLF_SPEED, WOLVES_PER_NIGHT,
} from './config.js';
import { clamp, distance, range } from './random.js';

export function createWolfPack() {
  return { wolves: [], spawnedTonight: 0, spawnTimer: 0 };
}

export function spawnNightWolves(pack, world, rng, nightIndex) {
  const count = WOLVES_PER_NIGHT + Math.min(3, Math.floor(nightIndex / 2));
  for (let i = 0; i < count; i++) {
    // Wolves arrive from the edge, away from the player.
    const edge = world.randomLandSpot(60);
    pack.wolves.push({
      x: edge.x, y: edge.y,
      hp: WOLF_HEALTH, alive: true,
      biteTimer: 0, flash: 0, howl: range(rng, 0, 2),
      phase: range(rng, 0, Math.PI * 2),
      speed: WOLF_NIGHT_SPEED * range(rng, 0.9, 1.1),
    });
  }
  pack.spawnedTonight += count;
}

export function updateWolves(pack, player, world, audio, dt, isNight) {
  for (const wolf of pack.wolves) {
    if (!wolf.alive) continue;
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
    wolf.phase += dt * 6;

    const d = distance(wolf.x, wolf.y, player.x, player.y);
    // Firelight keeps wolves at bay: they circle a lit campfire, never cross it.
    const fireNear = world.structures.some(
      (s) => s.kind === 'campfire' && distance(wolf.x, wolf.y, s.x, s.y) < 120,
    );
    const speed = isNight ? wolf.speed : WOLF_SPEED;
    let tx = player.x;
    let ty = player.y;
    if (fireNear && d < 170) {
      // Circle the fire instead of charging through it.
      const a = Math.atan2(wolf.y - player.y, wolf.x - player.x) + dt * 1.2;
      tx = player.x + Math.cos(a) * 170;
      ty = player.y + Math.sin(a) * 170;
    }
    const dx = tx - wolf.x;
    const dy = ty - wolf.y;
    const len = Math.hypot(dx, dy) || 1;
    const stepX = (dx / len) * speed * dt;
    const stepY = (dy / len) * speed * dt;
    if (world.isLand(wolf.x + stepX, wolf.y)) wolf.x += stepX;
    if (world.isLand(wolf.x, wolf.y + stepY)) wolf.y += stepY;

    // Spike traps bite back.
    for (const s of world.structures) {
      if (s.kind !== 'spikes') continue;
      if (distance(wolf.x, wolf.y, s.x, s.y) < 30) {
        wolf.hp -= SPIKE_DAMAGE;
        wolf.flash = 0.2;
        wolf.x -= (dx / len) * 26;
        wolf.y -= (dy / len) * 26;
        if (wolf.hp <= 0) {
          wolf.alive = false;
          player.wolvesSlain += 1;
          player.score += 50;
          audio.sfx.wolfDie();
        }
      }
    }

    // The bite.
    if (d < WOLF_RADIUS + 18 && wolf.biteTimer <= 0) {
      wolf.biteTimer = WOLF_BITE_COOLDOWN_MS / 1000;
      player.health = clamp(player.health - WOLF_BITE_DAMAGE, 0, 100);
      player.hurtFlash = 0.35;
      audio.sfx.hurt();
    }
  }
  pack.wolves = pack.wolves.filter((w) => w.alive);
}

export function wolvesRemaining(pack) {
  return pack.wolves.length;
}
