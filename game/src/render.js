// Emberfall Vale — everything the player sees. The world is drawn tile by
// tile around the camera, then entities, then a day/night light pass, then
// the HUD and the title / pause / game-over screens.
import { CAMPFIRE_LIGHT_RADIUS, DAY_MS, PLAYER_RADIUS, RECIPES, TILE, TORCH_LIGHT_RADIUS, VIEW_H, VIEW_W, WORLD_COLS, WORLD_ROWS } from './config.js';
import { clamp } from './random.js';
import { GROUND } from './world.js';

const GRASS_A = '#5d8a4a';
const GRASS_B = '#547e42';
const FOREST_A = '#4a7038';
const WATER_A = '#3f7d9e';
const WATER_B = '#35708f';
const SAND_A = '#c9b078';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  // The night overlay lives on its own canvas: its light holes are punched
  // out of the overlay only, never out of the world drawn beneath it.
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_W;
  lightCanvas.height = VIEW_H;
  return { ctx, canvas, lightCanvas, lightCtx: lightCanvas.getContext('2d') };
}

export function daylightFactor(clockMs) {
  // 1.0 at noon, 0.0 in the deep night; smooth at the edges.
  const t = clockMs / DAY_MS;
  if (t < 0.55) return 1;
  if (t < 0.62) return 1 - (t - 0.55) / 0.07;
  if (t < 0.92) return 0;
  if (t < 1) return (t - 0.92) / 0.08;
  return 1;
}

export function isNight(clockMs) {
  return daylightFactor(clockMs) < 0.5;
}

export function drawGame(renderer, state) {
  const { ctx } = renderer;
  const { world, player, pack, camera, clockMs, time } = state;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawTerrain(ctx, world, camera, time);
  drawStructures(ctx, world, camera, time);
  drawResources(ctx, world, camera, time);
  drawWolves(ctx, pack, camera, time);
  drawPlayer(ctx, player, camera, time);
  drawLighting(ctx, state, renderer);
  drawHud(ctx, state);
}

function drawTerrain(ctx, world, camera, time) {
  const x0 = Math.max(0, Math.floor(camera.x / TILE));
  const y0 = Math.max(0, Math.floor(camera.y / TILE));
  const x1 = Math.min(WORLD_COLS - 1, Math.ceil((camera.x + VIEW_W) / TILE));
  const y1 = Math.min(WORLD_ROWS - 1, Math.ceil((camera.y + VIEW_H) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = world.grid[ty * WORLD_COLS + tx];
      const sx = tx * TILE - camera.x;
      const sy = ty * TILE - camera.y;
      if (t === GROUND.WATER) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? WATER_A : WATER_B;
        ctx.fillRect(sx, sy, TILE, TILE);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        const wob = Math.sin(time * 1.4 + tx * 1.7 + ty) * 3;
        ctx.fillRect(sx + 6, sy + 12 + wob, 16, 2);
        ctx.fillRect(sx + 18, sy + 26 - wob, 12, 2);
      } else if (t === GROUND.SAND) {
        ctx.fillStyle = SAND_A;
        ctx.fillRect(sx, sy, TILE, TILE);
      } else {
        ctx.fillStyle = t === GROUND.FOREST ? FOREST_A : ((tx * 7 + ty * 13) % 3 === 0 ? GRASS_B : GRASS_A);
        ctx.fillRect(sx, sy, TILE, TILE);
        if ((tx * 5 + ty * 11) % 7 === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(sx + 8, sy + 10, 3, 3);
          ctx.fillRect(sx + 26, sy + 28, 3, 3);
        }
      }
    }
  }
}

function drawResources(ctx, world, camera, time) {
  for (const node of world.resources) {
    const sx = node.x - camera.x;
    const sy = node.y - camera.y;
    if (sx < -60 || sy < -80 || sx > VIEW_W + 60 || sy > VIEW_H + 80) continue;
    const sway = Math.sin(time * 1.2 + node.wobble) * 2 * node.sway;
    if (node.kind === 'tree') {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(sx - 4, sy - 6, 8, 22);
      ctx.fillStyle = '#2f6b2a';
      ctx.beginPath();
      ctx.moveTo(sx + sway, sy - 52);
      ctx.lineTo(sx - 20 + sway, sy - 8);
      ctx.lineTo(sx + 20 + sway, sy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a7d33';
      ctx.beginPath();
      ctx.moveTo(sx + sway, sy - 66);
      ctx.lineTo(sx - 14 + sway, sy - 30);
      ctx.lineTo(sx + 14 + sway, sy - 30);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'rock') {
      ctx.fillStyle = '#8d8d94';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 18, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a9a9b0';
      ctx.beginPath();
      ctx.ellipse(sx - 4, sy - 4, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'bush') {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(sx - 8, sy, 10, 0, Math.PI * 2);
      ctx.arc(sx + 8, sy, 10, 0, Math.PI * 2);
      ctx.arc(sx, sy - 7, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d6455b';
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 4, 3, 0, Math.PI * 2);
      ctx.arc(sx + 7, sy - 8, 3, 0, Math.PI * 2);
      ctx.arc(sx + 2, sy + 1, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'flower') {
      ctx.strokeStyle = '#3f7a34';
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 8);
      ctx.stroke();
      ctx.fillStyle = ['#f2d15c', '#e88bb0', '#ffffff'][Math.abs(Math.floor(node.wobble)) % 3];
      ctx.beginPath();
      ctx.arc(sx, sy - 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (node.hp < node.maxHp && node.kind !== 'flower') {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(sx - 12, sy - 74, 24, 4);
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(sx - 12, sy - 74, 24 * (node.hp / node.maxHp), 4);
    }
  }
}

function drawStructures(ctx, world, camera, time) {
  for (const s of world.structures) {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    if (sx < -80 || sy < -80 || sx > VIEW_W + 80 || sy > VIEW_H + 80) continue;
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#7a7a80';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 6, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(sx - 14, sy + 2, 28, 4);
      ctx.fillRect(sx - 14, sy + 2, 28, 4);
      drawFlame(ctx, sx, sy - 4, 16 + Math.sin(time * 9) * 3, time);
    } else if (s.kind === 'spikes') {
      ctx.fillStyle = '#8a6b42';
      ctx.fillRect(sx - 16, sy - 4, 32, 8);
      ctx.fillStyle = '#d8d8de';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + i * 11 - 4, sy - 2);
        ctx.lineTo(sx + i * 11, sy - 18);
        ctx.lineTo(sx + i * 11 + 4, sy - 2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (s.kind === 'torch') {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(sx - 3, sy - 6, 6, 20);
      drawFlame(ctx, sx, sy - 10, 9 + Math.sin(time * 11) * 2, time);
    }
  }
}

function drawFlame(ctx, x, y, size, time) {
  const flick = Math.sin(time * 13 + x) * 2;
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.55 + flick, y - size * 0.3, x, y + size * 0.35);
  ctx.quadraticCurveTo(x - size * 0.55 + flick, y - size * 0.3, x, y - size);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.55);
  ctx.quadraticCurveTo(x + size * 0.3, y - size * 0.1, x, y + size * 0.25);
  ctx.quadraticCurveTo(x - size * 0.3, y - size * 0.1, x, y - size * 0.55);
  ctx.fill();
}

function drawWolves(ctx, pack, camera, time) {
  for (const wolf of pack.wolves) {
    const sx = wolf.x - camera.x;
    const sy = wolf.y - camera.y;
    if (sx < -60 || sy < -60 || sx > VIEW_W + 60 || sy > VIEW_H + 60) continue;
    const bob = Math.sin(wolf.phase) * 2;
    const body = wolf.flash > 0 ? '#e8e8e8' : '#4a4a55';
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(sx, sy + bob, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, ears, tail.
    ctx.beginPath();
    ctx.arc(sx + 20, sy - 4 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx + 14, sy - 12 + bob); ctx.lineTo(sx + 17, sy - 22 + bob); ctx.lineTo(sx + 21, sy - 12 + bob);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + bob); ctx.lineTo(sx - 32, sy - 6 + bob); ctx.lineTo(sx - 30, sy + 4 + bob);
    ctx.closePath(); ctx.fill();
    // Glowing ember eyes.
    ctx.fillStyle = '#ff5a2a';
    ctx.beginPath();
    ctx.arc(sx + 22, sy - 6 + bob, 2.2, 0, Math.PI * 2);
    ctx.arc(sx + 26, sy - 3 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (wolf.hp < 3) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(sx - 14, sy - 32, 28, 4);
      ctx.fillStyle = '#ff5a4d';
      ctx.fillRect(sx - 14, sy - 32, 28 * (wolf.hp / 3), 4);
    }
  }
}

function drawPlayer(ctx, player, camera, time) {
  const sx = player.x - camera.x;
  const sy = player.y - camera.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
  ctx.save();
  if (player.hurtFlash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 30);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green tunic, head, straw hat.
  ctx.fillStyle = '#3f7d3a';
  ctx.beginPath();
  ctx.arc(sx, sy + 2 + bob, PLAYER_RADIUS - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(sx, sy - 12 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 16 + bob, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(sx - 6, sy - 26 + bob, 12, 8);
  // The axe, swung in the aim direction.
  const swing = player.swingTimer > 0
    ? (1 - player.swingTimer / 0.32) * Math.PI * 1.2 - 0.6
    : -0.3;
  const ang = player.aimAngle + swing;
  const ax = sx + Math.cos(ang) * 22;
  const ay = sy + Math.sin(ang) * 22 + bob;
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx, sy + bob); ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath();
  ctx.arc(ax, ay, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLighting(ctx, state, renderer) {
  const { world, player, clockMs } = state;
  const light = daylightFactor(clockMs);
  if (light >= 0.98 && world.structures.length === 0) return;
  const lctx = renderer.lightCtx;
  const lcanvas = renderer.lightCanvas;
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const darkness = 1 - light;
  lctx.fillStyle = `rgba(8, 10, 38, ${(darkness * 0.72).toFixed(3)})`;
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (darkness > 0.05) {
    lctx.globalCompositeOperation = 'destination-out';
    const fires = world.structures.filter((s) => s.kind === 'campfire' || s.kind === 'torch');
    for (const s of fires) {
      const r = s.kind === 'campfire' ? CAMPFIRE_LIGHT_RADIUS : TORCH_LIGHT_RADIUS;
      const fx = s.x - state.camera.x;
      const fy = s.y - state.camera.y;
      const g = lctx.createRadialGradient(fx, fy, 10, fx, fy, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(fx, fy, r, 0, Math.PI * 2);
      lctx.fill();
    }
    // A small ring of sight around the player.
    const px = player.x - state.camera.x;
    const py = player.y - state.camera.y;
    const g = lctx.createRadialGradient(px, py, 8, px, py, 110);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(px, py, 110, 0, Math.PI * 2);
    lctx.fill();
    lctx.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(lcanvas, 0, 0);
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

export function drawHud(ctx, state) {
  const { player, clockMs, pack } = state;
  const day = Math.floor(clockMs / DAY_MS) + 1;
  const inDay = clockMs % DAY_MS;
  const night = isNight(clockMs);

  ctx.textBaseline = 'alphabetic';
  // Top-left: health and hunger.
  bar(ctx, 16, 16, 220, 18, player.health / 100, '#e5484d', `❤ ${Math.ceil(player.health)}`);
  bar(ctx, 16, 42, 220, 18, player.hunger / 100, '#f2a541', `🍖 ${Math.ceil(player.hunger)}`);

  // Top-centre: day and the sun/moon dial.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W / 2 - 130, 12, 260, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${day} — ${night ? 'Night 🌙' : 'Day ☀️'}`, VIEW_W / 2, 34);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  const phase = inDay / DAY_MS;
  const label = night
    ? `Wolves out: ${pack.wolves.length} — stay by the fire!`
    : phase < 0.55 ? 'Gather wood, stone and berries before dark' : 'Dusk — finish up, night is coming';
  ctx.fillText(label, VIEW_W / 2, 54);

  // Top-right: score.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W - 196, 12, 180, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${player.score}`, VIEW_W - 28, 34);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(`🐺 ${player.wolvesSlain} slain · 🌲 ${player.gathered} gathered`, VIEW_W - 28, 54);

  // Bottom-left: inventory.
  const inv = player.inventory;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(16, VIEW_H - 64, 300, 48);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`🪵 ${inv.wood}   🪨 ${inv.stone}   🧵 ${inv.fiber}   🫐 ${inv.berries}`, 28, VIEW_H - 34);

  // Bottom-right: crafting hotbar.
  const recipes = [RECIPES.campfire, RECIPES.spikes, RECIPES.torch];
  recipes.forEach((r, i) => {
    const x = VIEW_W - 320 + i * 104;
    const y = VIEW_H - 64;
    const afford = inv.wood >= r.wood && inv.stone >= r.stone && inv.fiber >= r.fiber;
    ctx.fillStyle = afford ? 'rgba(20,60,30,0.75)' : 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, 96, 48);
    ctx.strokeStyle = afford ? '#7dd87d' : '#666';
    ctx.strokeRect(x + 0.5, y + 0.5, 96, 48);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[${r.key}] ${r.label}`, x + 48, y + 20);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#cfe3ff';
    const cost = [];
    if (r.wood) cost.push(`${r.wood}🪵`);
    if (r.stone) cost.push(`${r.stone}🪨`);
    if (r.fiber) cost.push(`${r.fiber}🧵`);
    ctx.fillText(cost.join(' '), x + 48, y + 38);
  });

  // Bottom-centre hint.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(VIEW_W / 2 - 190, VIEW_H - 34, 380, 22);
  ctx.fillStyle = '#e8e8e8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · Click / Space chop & fight · E pick / eat (Q eat) · 1/2/3 craft · P pause', VIEW_W / 2, VIEW_H - 19);
}

export function drawTitle(ctx, state) {
  const { clockMs } = state;
  drawGameBackground(ctx, state);
  ctx.fillStyle = 'rgba(10, 14, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Emberfall Vale', VIEW_W / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('A tiny survival game — gather by day, outlast the ember wolves by night.', VIEW_W / 2, 292);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Chop trees, mine stone, pick berries. Build a campfire — its light keeps the wolves back.', VIEW_W / 2, 330);
  ctx.fillText('Eat berries (Q) when hunger bites. Survive as many days as you can.', VIEW_W / 2, 356);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const blink = Math.sin(clockMs / 300) > -0.2;
  if (blink) ctx.fillText('Press ENTER or click to begin', VIEW_W / 2, 440);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#9fb3d1';
  ctx.fillText('WASD move · mouse aims the axe · E gather / eat · 1 campfire · 2 spike trap · 3 torch', VIEW_W / 2, 500);
  ctx.fillText('An original game made for make.fun — no borrowed art, names or music.', VIEW_W / 2, 528);
}

export function drawGameOver(ctx, state) {
  drawGameBackground(ctx, state);
  ctx.fillStyle = 'rgba(20, 4, 6, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const { player } = state;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('The vale claims another', VIEW_W / 2, 260);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`You survived ${player.daysSurvived} day${player.daysSurvived === 1 ? '' : 's'} · Score ${player.score}`, VIEW_W / 2, 320);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(`🐺 ${player.wolvesSlain} wolves slain · 🌲 ${player.gathered} things gathered · 🪵 ${player.inventory.wood} wood left`, VIEW_W / 2, 356);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW_W / 2, 430);
}

export function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Press P to keep surviving · M to mute', VIEW_W / 2, VIEW_H / 2 + 28);
}

// The world behind the title and game-over screens, dimmed.
function drawGameBackground(ctx, state) {
  const { world, player, pack, camera, clockMs, time } = state;
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawTerrain(ctx, world, camera, time);
  drawStructures(ctx, world, camera, time);
  drawResources(ctx, world, camera, time);
  drawWolves(ctx, pack, camera, time);
  drawPlayer(ctx, player, camera, time);
  ctx.restore();
}
