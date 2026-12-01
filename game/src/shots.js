// Emberfall Vale — screenshot presets. `?shot=start|play|night|end` puts the
// game into a fixed, seeded state so the maker's screenshots are real
// renders of the game's own code, taken in a browser.
import { DAY_MS } from './config.js';

export function shotPreset() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function applyShotPreset(state, shot) {
  const { player, world } = state;
  if (shot === 'play') {
    // Mid-day, well stocked, campfire already built, a wolf prowling at the edge.
    state.clockMs = DAY_MS * 0.28;
    player.inventory.wood = 14;
    player.inventory.stone = 9;
    player.inventory.fiber = 6;
    player.inventory.berries = 5;
    player.score = 145;
    player.gathered = 12;
    world.addStructure({ kind: 'campfire', x: player.x + 90, y: player.y + 40, lit: true, born: 0 });
    world.addStructure({ kind: 'spikes', x: player.x - 110, y: player.y + 60, lit: true, born: 0 });
    world.addStructure({ kind: 'torch', x: player.x + 40, y: player.y - 90, lit: true, born: 0 });
    state.pack.wolves.push({
      x: player.x + 320, y: player.y - 140, hp: 3, alive: true,
      biteTimer: 0, flash: 0, howl: 0, phase: 0.5, speed: 132,
    });
    state.pack.wolves.push({
      x: player.x - 280, y: player.y + 180, hp: 2, alive: true,
      biteTimer: 0, flash: 0.2, howl: 0, phase: 1.2, speed: 132,
    });
  } else if (shot === 'night') {
    // Deep night: the campfire's glow is the safe circle, wolves closing in.
    state.clockMs = DAY_MS * 0.78;
    // The scene is already night, so the loop must not fire the nightfall
    // transition (and its wolf spawn) again on the first frame.
    state.wasNight = true;
    state.nightIndex = 1;
    player.inventory.wood = 8;
    player.inventory.stone = 4;
    player.inventory.fiber = 3;
    player.inventory.berries = 3;
    player.health = 68;
    player.hunger = 41;
    player.score = 320;
    player.daysSurvived = 1;
    player.wolvesSlain = 3;
    player.gathered = 21;
    world.addStructure({ kind: 'campfire', x: player.x + 30, y: player.y + 26, lit: true, born: 0 });
    world.addStructure({ kind: 'spikes', x: player.x - 90, y: player.y - 40, lit: true, born: 0 });
    const spots = [[190, -60], [-210, 90], [120, 210], [-60, -230], [260, 140]];
    spots.forEach(([dx, dy], i) => {
      state.pack.wolves.push({
        x: player.x + dx, y: player.y + dy, hp: 3, alive: true,
        biteTimer: 0, flash: 0, howl: 0, phase: i * 1.1, speed: 158,
      });
    });
  } else if (shot === 'end') {
    // Game over after two days.
    state.clockMs = DAY_MS * 1.6;
    player.health = 0;
    player.score = 410;
    player.daysSurvived = 2;
    player.wolvesSlain = 5;
    player.gathered = 27;
    player.inventory.wood = 3;
    player.inventory.stone = 1;
    player.inventory.fiber = 0;
    player.inventory.berries = 0;
    world.addStructure({ kind: 'campfire', x: player.x + 60, y: player.y + 30, lit: true, born: 0 });
    state.pack.wolves.push({
      x: player.x + 200, y: player.y - 80, hp: 3, alive: true,
      biteTimer: 0, flash: 0, howl: 0, phase: 0.3, speed: 132,
    });
  }
  // 'start' needs no preset: the title screen draws over the fresh world.
  state.phase = shot === 'end' ? 'over' : shot === 'start' ? 'title' : 'playing';
}
