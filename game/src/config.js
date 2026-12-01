// Emberfall Vale — tuning constants. One place holds every number the
// rest of the game balances against, so a tweak here retunes the whole game.
export const TILE = 40;
export const WORLD_COLS = 72;
export const WORLD_ROWS = 72;

export const VIEW_W = 1280;
export const VIEW_H = 800;

// A full day lasts 100 seconds: 60 s of daylight, 40 s of night.
export const DAY_MS = 100000;
export const DAYLIGHT_MS = 60000;

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 15;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_HUNGER = 100;
export const HUNGER_DRAIN_PER_SEC = 0.55;
export const STARVE_DAMAGE_PER_SEC = 2.5;
export const AXE_RANGE = 62;
export const AXE_DAMAGE = 1;
export const AXE_SWING_MS = 320;

export const WOLF_SPEED = 132;
export const WOLF_NIGHT_SPEED = 158;
export const WOLF_RADIUS = 16;
export const WOLF_HEALTH = 3;
export const WOLF_BITE_DAMAGE = 9;
export const WOLF_BITE_COOLDOWN_MS = 900;
export const WOLVES_PER_NIGHT = 4;

// Gathering yields.
export const TREE_WOOD = 3;
export const ROCK_STONE = 3;
export const BUSH_BERRIES = 2;
export const BERRY_FOOD = 26;
export const BERRY_HUNGER_PER_EAT = 26;

// Crafting recipes: [wood, stone, fiber, berries].
export const RECIPES = {
  campfire: { wood: 5, stone: 3, fiber: 0, berries: 0, label: 'Campfire', key: '1' },
  spikes: { wood: 4, stone: 0, fiber: 1, berries: 0, label: 'Spike Trap', key: '2' },
  torch: { wood: 2, stone: 0, fiber: 1, berries: 0, label: 'Torch', key: '3' },
};

export const CAMPFIRE_LIGHT_RADIUS = 210;
export const TORCH_LIGHT_RADIUS = 130;
export const CAMPFIRE_HEAL_PER_SEC = 1.2;
export const SPIKE_DAMAGE = 2;

export const SCORE_PER_WOLF = 50;
export const SCORE_PER_DAY = 100;
export const SCORE_PER_GATHER = 5;
