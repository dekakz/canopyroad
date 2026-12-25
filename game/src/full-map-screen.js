// The full map (M) matches the world tile-for-tile — same rivers, chasms,
// paths and settlements — with every grown branch-bridge drawn bright, the
// dotted route to the objective, and named landmarks. Also the title and
// scored end screens.

import { T, W, H, idx } from './worldgen-giant-trees-landmarks.js';
import { gradeFor, TASK_GOAL } from './route-lanterns-and-grove-tasks.js';
import { fmt } from './seeded-random-and-noise.js';

const MAP_COLS = {
  [T.MEADOW]: '#7ab85a', [T.FOREST]: '#407f42', [T.PATH]: '#dec08a',
  [T.RIVER]: '#2f8fa8', [T.CHASM]: '#33263f', [T.VILLAGE]: '#c9d977', [T.ROCK]: '#8d9484',
};

function panel(ctx, x, y, w, h, r = 18) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

export function drawFullMap(ctx, state, objective) {
  ctx.fillStyle = 'rgba(10,26,20,0.88)';
  ctx.fillRect(0, 0, 1280, 720);
  const mx = 90, my = 84, mw = 1100, mh = 556;
  const sx = mw / W, sy = mh / H;
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
  ctx.fillText('CANOPYROAD — the map your bridges rewired', mx, 52);
  ctx.font = '600 16px system-ui, sans-serif'; ctx.fillStyle = '#bfe3c8';
  ctx.fillText('2,880 km² · 72 landmarks · 480 route lanterns · 144 grove tasks · 24 settlements · gold lines are bridges you grew', mx, 76 - 4);
  // Tiles, exactly as generated.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    ctx.fillStyle = MAP_COLS[state.world.tiles[idx(x, y)]] || '#7ab85a';
    ctx.fillRect(mx + x * sx, my + y * sy, sx + 0.7, sy + 0.7);
  }
  ctx.strokeStyle = 'rgba(255,243,214,0.65)'; ctx.lineWidth = 2;
  ctx.strokeRect(mx, my, mw, mh);
  // Grown bridges: dark-edged gold, impossible to miss.
  ctx.lineCap = 'round';
  for (const [col, lw] of [['#5a4028', 7], ['#ffd166', 4.4]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    for (const b of state.world.bridges) {
      ctx.beginPath();
      ctx.moveTo(mx + b.x1 * sx, my + b.y1 * sy);
      ctx.lineTo(mx + b.x2 * sx, my + b.y2 * sy);
      ctx.stroke();
    }
  }
  // Route to objective.
  const p = state.player;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  const steps = 60;
  for (let i = 1; i < steps; i++) {
    const u = i / steps;
    const x = p.x + (objective.x - p.x) * u, y = p.y + (objective.y - p.y) * u;
    ctx.beginPath(); ctx.arc(mx + x * sx, my + y * sy, 2.2, 0, 7); ctx.fill();
  }
  // Landmarks: dots for all 72, labels for a spread of named ones.
  ctx.font = '700 12.5px system-ui, sans-serif';
  const labelled = [];
  state.world.landmarks.forEach((lm, i) => {
    const x = mx + lm.x * sx, y = my + lm.y * sy;
    ctx.fillStyle = lm.found ? '#ffd166' : 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(x, y, lm.found ? 3.4 : 2.4, 0, 7); ctx.fill();
    if (i % 4 === 0) labelled.push({ x, y, text: lm.name });
  });
  ctx.textAlign = 'center';
  const placed = [];
  for (const l of labelled) {
    const w = ctx.measureText(l.text).width + 10;
    const rect = { x: l.x - w / 2, y: l.y - 20, w, h: 16 };
    if (placed.some((r) => rect.x < r.x + r.w && rect.x + rect.w > r.x && rect.y < r.y + r.h && rect.y + rect.h > r.y)) continue;
    placed.push(rect);
    ctx.fillStyle = 'rgba(14,36,26,0.78)';
    panel(ctx, rect.x, rect.y, w, 16, 8); ctx.fill();
    ctx.fillStyle = '#eaffea';
    ctx.fillText(l.text, l.x, l.y - 8);
  }
  // Settlements with names.
  ctx.font = '800 13px system-ui, sans-serif';
  for (const s of state.world.settlements) {
    const x = mx + s.x * sx, y = my + s.y * sy;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 1.4; ctx.stroke();
    const w = ctx.measureText(s.name).width + 10;
    const rect = { x: x - w / 2, y: y + 6, w, h: 17 };
    if (placed.some((r) => rect.x < r.x + r.w && rect.x + rect.w > r.x && rect.y < r.y + r.h && rect.y + rect.h > r.y)) continue;
    placed.push(rect);
    ctx.fillStyle = 'rgba(90,64,20,0.82)';
    panel(ctx, rect.x, rect.y, w, 17, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(s.name, x, y + 18.5);
  }
  ctx.textAlign = 'left';
  // Objective + player markers.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(mx + objective.x * sx, my + objective.y * sy, 6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, 5.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1e5c3a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#e6f2dc';
  ctx.fillText('● you    ● objective    ● settlement    ● landmark (gold = found)    — bridge you grew        M / Esc to close', mx, my + mh + 34);
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,30,22,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(20,50,30,0.9)';
  ctx.fillText('CANOPYROAD', 643, 203);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('CANOPYROAD', 640, 198);
  ctx.font = '700 23px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Every branch-bridge you grow stays forever — and rewires the map.', 640, 242);
  ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#e6f2dc';
  ctx.fillText('2,880 km² of giant-tree canopy · 72 named landmarks · 480 route lanterns', 640, 282);
  ctx.fillText('144 grove tasks · 24 settlements · 5 ways to travel', 640, 308);
  ctx.fillText('Deliver 8 seed-pods before dusk. Earn seeds, grow bridges where paths give up.', 640, 344);
  ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = '#bfe3c8';
  ctx.fillText('WASD / click move · Shift sprint · E grow bridge / board cart / talk · G glide · M map', 640, 392);
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  panel(ctx, 640 - 150, 428, 300, 54, 27); ctx.fill();
  ctx.font = '900 23px system-ui, sans-serif'; ctx.fillStyle = '#4a3410';
  ctx.fillText('Press Enter to grow', 640, 463);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, state) {
  const { score, grade, won } = gradeFor(state);
  ctx.fillStyle = 'rgba(10,26,20,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 330, y = 92, w = 620, h = 536;
  ctx.fillStyle = 'rgba(16,42,30,0.94)';
  panel(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
  panel(ctx, x, y, w, h, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 40px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
  ctx.fillText(won ? '🌅 Dusk — the grove sings!' : '🌆 Dusk falls on CANOPYROAD', 640, y + 58);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(won ? `All ${TASK_GOAL} deliveries made. Your bridges remain on the map.` : `The lanterns take over. Your bridges remain on the map.`, 640, y + 90);
  const rows = [
    ['Grove tasks delivered', `${state.tasksDone} / ${TASK_GOAL}  (of 144 posts)`],
    ['Branch-bridges grown forever', `${state.world.bridges.length}`],
    ['Landmarks discovered', `${state.landmarksFound} / 72`],
    ['Route lanterns lit', `${state.lanternsLit} / 480`],
    ['Distance travelled', `${state.distanceKm.toFixed(1)} km of 2,880 km²`],
    ['Seeds in pouch', `${state.seeds}`],
  ];
  ctx.font = '600 19px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const ry = y + 140 + i * 42;
    ctx.textAlign = 'left'; ctx.fillStyle = '#bfe3c8';
    ctx.fillText(label, x + 56, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff3d6';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(value, x + w - 56, ry);
    ctx.font = '600 19px system-ui, sans-serif';
    if (i < rows.length - 1) {
      ctx.strokeStyle = 'rgba(190,235,170,0.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 56, ry + 14); ctx.lineTo(x + w - 56, ry + 14); ctx.stroke();
    }
  });
  ctx.textAlign = 'center';
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText(`Score ${fmt(score)} · Grade ${grade}`, 640, y + 140 + rows.length * 42 + 22);
  ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = '#e6f2dc';
  ctx.fillText('Press R to regrow the realm · M to admire your bridges', 640, y + h - 30);
  ctx.textAlign = 'left';
}
