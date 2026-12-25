// HUD, kept slim so the world leads: one task banner across the top, a
// compact seed/task/dusk readout, controls bottom-left, and a minimap
// bottom-right that already shows every bridge you have grown.

import { T, W, H, idx } from './worldgen-giant-trees-landmarks.js';
import { TASK_GOAL, duskFraction } from './route-lanterns-and-grove-tasks.js';
import { fmt } from './seeded-random-and-noise.js';

function pill(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

export function drawHud(ctx, state, objective) {
  const p = state.player;
  // One slim task banner, top centre.
  ctx.font = '700 19px system-ui, sans-serif';
  const banner = `🌱 ${objective.text}   ·   tasks ${state.tasksDone}/${TASK_GOAL} before dusk`;
  const bw = Math.min(880, ctx.measureText(banner).width + 44);
  ctx.fillStyle = 'rgba(14,36,26,0.82)';
  pill(ctx, (1280 - bw) / 2, 14, bw, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)'; ctx.lineWidth = 1.6;
  pill(ctx, (1280 - bw) / 2, 14, bw, 40, 20); ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center';
  ctx.fillText(banner, 640, 41);
  ctx.textAlign = 'left';

  // Seed pouch + progress, top-left.
  ctx.fillStyle = 'rgba(14,36,26,0.78)';
  pill(ctx, 16, 14, 252, 76); ctx.fill();
  ctx.strokeStyle = 'rgba(190,235,170,0.5)'; ctx.lineWidth = 1.2;
  pill(ctx, 16, 14, 252, 76); ctx.stroke();
  ctx.font = '800 19px system-ui, sans-serif'; ctx.fillStyle = '#b7e07a';
  ctx.fillText(`🌱 ${state.seeds} bridge seeds`, 32, 42);
  ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#e6f2dc';
  ctx.fillText(`bridges grown ${state.world.bridges.length} · landmarks ${state.landmarksFound}/72`, 32, 64);
  ctx.fillText(`lanterns lit ${state.lanternsLit}/480 · ${state.distanceKm.toFixed(1)} km`, 32, 82);

  // Dusk clock, top-right: a sun sliding toward the ridge.
  ctx.fillStyle = 'rgba(14,36,26,0.78)';
  pill(ctx, 1280 - 218, 14, 202, 52); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; pill(ctx, 1280 - 218, 14, 202, 52); ctx.stroke();
  const dusk = duskFraction(state);
  const mins = Math.max(0, Math.round((1 - dusk) * state.dayLength / 60));
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(state.weather === 'rain' ? 'rain over the grove' : 'pollen drift · clear', 1280 - 202, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  pill(ctx, 1280 - 202, 46, 170, 8, 4); ctx.fill();
  ctx.fillStyle = dusk > 0.8 ? '#ff8c5a' : '#ffd166';
  pill(ctx, 1280 - 202, 46, Math.max(8, 170 * (1 - dusk)), 8, 4); ctx.fill();
  ctx.font = '600 12.5px system-ui, sans-serif'; ctx.fillStyle = '#e6f2dc';
  ctx.fillText(`${mins} min to dusk`, 1280 - 202, 64 - 0);

  // Context prompt above the controls, when an E action is available.
  if (state.prompt) {
    ctx.font = '800 17px system-ui, sans-serif';
    const w = ctx.measureText(state.prompt).width + 36;
    ctx.fillStyle = 'rgba(90,64,20,0.88)';
    pill(ctx, (1280 - w) / 2, 720 - 104, w, 38, 19); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6;
    pill(ctx, (1280 - w) / 2, 720 - 104, w, 38, 19); ctx.stroke();
    ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center';
    ctx.fillText(state.prompt, 640, 720 - 79);
    ctx.textAlign = 'left';
  }
  if (state.toast && state.time < state.toastUntil) {
    ctx.font = '700 16.5px system-ui, sans-serif';
    const w = Math.min(980, ctx.measureText(state.toast).width + 38);
    ctx.fillStyle = 'rgba(14,36,26,0.85)';
    pill(ctx, (1280 - w) / 2, 720 - 152, w, 36, 18); ctx.fill();
    ctx.fillStyle = '#eaffea'; ctx.textAlign = 'center';
    ctx.fillText(state.toast, 640, 720 - 129);
    ctx.textAlign = 'left';
  }

  // Controls, one small line bottom-left.
  ctx.font = '600 13.5px system-ui, sans-serif';
  const controls = 'WASD / click move · Shift sprint · E grow bridge / board / talk · G glide · M map · R restart';
  const cw = ctx.measureText(controls).width + 26;
  ctx.fillStyle = 'rgba(14,36,26,0.72)';
  pill(ctx, 16, 720 - 42, cw, 28, 14); ctx.fill();
  ctx.fillStyle = '#d9ecd2';
  ctx.fillText(controls, 29, 720 - 23);

  drawMinimap(ctx, state, objective);
}

const MINI_COLS = {
  [T.MEADOW]: '#79b657', [T.FOREST]: '#3f7d40', [T.PATH]: '#d9bd85',
  [T.RIVER]: '#2f8fa8', [T.CHASM]: '#2c2138', [T.VILLAGE]: '#c9d977', [T.ROCK]: '#8d9484',
};

export function drawMinimap(ctx, state, objective) {
  const mw = 216, mh = 120, mx = 1280 - mw - 16, my = 720 - mh - 16;
  const sx = mw / W, sy = mh / H;
  ctx.fillStyle = 'rgba(14,36,26,0.85)';
  pill(ctx, mx - 6, my - 26, mw + 12, mh + 34, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(190,235,170,0.55)'; ctx.lineWidth = 1.2;
  pill(ctx, mx - 6, my - 26, mw + 12, mh + 34, 12); ctx.stroke();
  ctx.font = '800 12px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('CANOPYROAD · 2,880 km² · M map', mx, my - 9);
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    ctx.fillStyle = MINI_COLS[state.world.tiles[idx(x, y)]] || '#79b657';
    ctx.fillRect(mx + x * sx, my + y * sy, sx * 2 + 0.6, sy * 2 + 0.6);
  }
  // Grown bridges, bright on the map they rewired.
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (const b of state.world.bridges) {
    ctx.beginPath();
    ctx.moveTo(mx + b.x1 * sx, my + b.y1 * sy);
    ctx.lineTo(mx + b.x2 * sx, my + b.y2 * sy);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff3d6';
  for (const s of state.world.settlements) {
    ctx.beginPath(); ctx.arc(mx + s.x * sx, my + s.y * sy, 2.1, 0, 7); ctx.fill();
  }
  // Objective and player.
  const pulse = 3.4 + Math.sin(state.time * 4) * 1.1;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(mx + objective.x * sx, my + objective.y * sy, pulse, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 1.4; ctx.stroke();
  const p = state.player;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, 3.6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1e5c3a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx + p.x * sx, my + p.y * sy);
  ctx.lineTo(mx + (p.x + p.faceX * 4) * sx, my + (p.y + p.faceY * 4) * sy);
  ctx.stroke();
}

export { fmt };
