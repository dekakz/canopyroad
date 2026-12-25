// Rendering the world: a fixed horizon of mountains and mother-tree
// silhouettes above an oblique canopy realm — shaded meadow and forest,
// sandy paths, teal rivers, misty chasms, and the living branch-bridges
// the player has grown, drawn as planked, lantern-lit boughs. Landmarks
// and settlements carry clean labels that never overlap (nearest wins).

import { hash2, clamp, dist } from './seeded-random-and-noise.js';
import { T, W, H, idx } from './worldgen-giant-trees-landmarks.js';

export const TILE = 46, SQUASH = 0.78, HORIZON = 104;
export const VIEW_W = 1280, VIEW_H = 720;

export function toScreen(state, x, y) {
  return {
    x: (x - state.camX) * TILE,
    y: HORIZON + (y - state.camY) * TILE * SQUASH,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawHorizon(ctx, state) {
  const dusk = state.dusk;
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  sky.addColorStop(0, dusk > 0.7 ? '#3a3f6e' : '#8fd0e8');
  sky.addColorStop(0.6, dusk > 0.7 ? '#b4656f' : '#cfe8c9');
  sky.addColorStop(1, '#f7e3ae');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, HORIZON + 26);
  // Sun low over the canopy.
  const sunX = 322 - (state.camX % 30) * 1.2, sunY = 40 + dusk * 42;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, 7); ctx.fill();
  // Mountain ridges, two parallax layers.
  for (const [par, base, amp, col] of [[2.2, 96, 46, 'rgba(90,120,140,0.55)'], [4.5, 112, 34, 'rgba(52,96,84,0.75)']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, HORIZON + 26);
    for (let sx = 0; sx <= VIEW_W; sx += 32) {
      const n = hash2(Math.floor((sx + state.camX * par) / 32), par * 10 | 0, state.world.seed);
      ctx.lineTo(sx, base - n * amp);
    }
    ctx.lineTo(VIEW_W, HORIZON + 26); ctx.closePath(); ctx.fill();
  }
  // Mother-tree silhouettes on the ridge line.
  ctx.fillStyle = 'rgba(30,70,52,0.9)';
  for (let i = 0; i < 9; i++) {
    const sx = ((i * 173 + 60 - state.camX * 6) % (VIEW_W + 240) + VIEW_W + 240) % (VIEW_W + 240) - 120;
    const hgt = 52 + hash2(i, 7, state.world.seed) * 40;
    ctx.fillRect(sx - 3, HORIZON + 18 - hgt, 6, hgt);
    ctx.beginPath(); ctx.ellipse(sx, HORIZON + 14 - hgt, 34 + hgt * 0.3, 17 + hgt * 0.16, 0, 0, 7); ctx.fill();
  }
}

const TILE_COLS = {
  [T.MEADOW]: ['#79b657', '#6cab4e', '#86c162'],
  [T.FOREST]: ['#4d8a4a', '#437f43', '#579653'],
  [T.PATH]: ['#d9bd85', '#cdb078', '#e4c892'],
  [T.VILLAGE]: ['#a8c46a', '#9cba5f', '#b4cd76'],
  [T.ROCK]: ['#8d9484', '#7f8778', '#9aa18f'],
};

export function drawTerrain(ctx, state) {
  const world = state.world, t = state.time;
  const x0 = Math.max(0, Math.floor(state.camX) - 1), x1 = Math.min(W - 1, Math.ceil(state.camX + VIEW_W / TILE) + 1);
  const y0 = Math.max(0, Math.floor(state.camY) - 1), y1 = Math.min(H - 1, Math.ceil(state.camY + (VIEW_H - HORIZON) / (TILE * SQUASH)) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const tile = world.tiles[idx(x, y)];
    const s = toScreen(state, x, y);
    const w = TILE + 1, h = TILE * SQUASH + 1;
    const v = hash2(x, y, world.seed);
    if (tile === T.RIVER) {
      const g = ctx.createLinearGradient(s.x, s.y, s.x, s.y + h);
      g.addColorStop(0, '#3fa8b8'); g.addColorStop(1, '#247d96');
      ctx.fillStyle = g; ctx.fillRect(s.x, s.y, w, h);
      ctx.strokeStyle = 'rgba(220,250,255,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath();
      const off = ((t * 26 + v * 40) % 46);
      ctx.moveTo(s.x + off - 20, s.y + h * (0.3 + v * 0.4));
      ctx.lineTo(s.x + off - 4, s.y + h * (0.3 + v * 0.4));
      ctx.stroke();
      // Sandy banks where river meets land.
      ctx.fillStyle = 'rgba(230,205,150,0.85)';
      if (y > 0 && world.tiles[idx(x, y - 1)] !== T.RIVER) ctx.fillRect(s.x, s.y, w, 5);
      if (y < H - 1 && world.tiles[idx(x, y + 1)] !== T.RIVER) ctx.fillRect(s.x, s.y + h - 5, w, 5);
    } else if (tile === T.CHASM) {
      const g = ctx.createLinearGradient(s.x, s.y, s.x, s.y + h);
      g.addColorStop(0, '#4a3a52'); g.addColorStop(0.4, '#2c2138'); g.addColorStop(1, '#171021');
      ctx.fillStyle = g; ctx.fillRect(s.x, s.y, w, h);
      ctx.fillStyle = 'rgba(200,180,230,0.10)';
      ctx.beginPath(); ctx.ellipse(s.x + w * v, s.y + h * 0.7, 20, 5, 0, 0, 7); ctx.fill();
      // Lit cliff lip on the north edge, shadowed south wall.
      if (y > 0 && world.tiles[idx(x, y - 1)] !== T.CHASM) {
        ctx.fillStyle = '#c9a86a'; ctx.fillRect(s.x, s.y, w, 6);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(s.x, s.y + 6, w, 8);
      }
      if (y < H - 1 && world.tiles[idx(x, y + 1)] !== T.CHASM) {
        ctx.fillStyle = '#6b5570'; ctx.fillRect(s.x, s.y + h - 7, w, 7);
      }
    } else {
      const cols = TILE_COLS[tile] || TILE_COLS[T.MEADOW];
      ctx.fillStyle = cols[Math.floor(v * 3) % 3];
      ctx.fillRect(s.x, s.y, w, h);
      const e = world.elev[idx(x, y)];
      if (e > 0.62) { ctx.fillStyle = `rgba(255,244,190,${(e - 0.62) * 0.35})`; ctx.fillRect(s.x, s.y, w, h); }
      if (tile === T.PATH) {
        ctx.fillStyle = 'rgba(150,115,70,0.35)';
        ctx.beginPath(); ctx.ellipse(s.x + w * v, s.y + h * (1 - v), 7, 3.4, 0, 0, 7); ctx.fill();
      }
      // Grass tufts and flowers, hashed per tile.
      if (tile === T.MEADOW || tile === T.VILLAGE) {
        ctx.strokeStyle = 'rgba(46,110,52,0.7)'; ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          const gx = s.x + hash2(x * 3 + i, y, world.seed) * w;
          const gy = s.y + 8 + hash2(x, y * 3 + i, world.seed) * (h - 10);
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6); ctx.moveTo(gx, gy); ctx.lineTo(gx + 2.4, gy - 7); ctx.stroke();
        }
        if (v > 0.72) {
          ctx.fillStyle = ['#ffd166', '#ff8fab', '#f4f1de'][Math.floor(v * 30) % 3];
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(s.x + hash2(x + i * 7, y, world.seed) * w, s.y + 6 + hash2(x, y + i * 7, world.seed) * (h - 8), 2.4, 0, 7);
            ctx.fill();
          }
        }
      }
      if (tile === T.ROCK) {
        ctx.fillStyle = 'rgba(70,76,66,0.55)';
        ctx.beginPath(); ctx.ellipse(s.x + w / 2, s.y + h * 0.62, 13 + v * 8, 7 + v * 4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(210,216,198,0.7)';
        ctx.beginPath(); ctx.ellipse(s.x + w / 2 - 4, s.y + h * 0.52, 8 + v * 5, 4, 0, 0, 7); ctx.fill();
      }
    }
  }
  drawBridges(ctx, state);
  drawLanternsAndPosts(ctx, state);
}

function drawBridges(ctx, state) {
  const t = state.time;
  for (const b of state.world.bridges) {
    const a = toScreen(state, b.x1, b.y1), c = toScreen(state, b.x2, b.y2);
    if (Math.max(a.x, c.x) < -80 || Math.min(a.x, c.x) > VIEW_W + 80 || Math.max(a.y, c.y) < HORIZON - 40 || Math.min(a.y, c.y) > VIEW_H + 40) continue;
    const grow = clamp((t - b.born) / 1.6, 0, 1);
    const ex = a.x + (c.x - a.x) * grow, ey = a.y + (c.y - a.y) * grow;
    const mx = (a.x + ex) / 2, my = (a.y + ey) / 2 + 7; // gentle sag
    // Shadow far below on chasm mist / water.
    ctx.strokeStyle = 'rgba(10,6,20,0.4)'; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y + 26); ctx.quadraticCurveTo(mx, my + 26, ex, ey + 26); ctx.stroke();
    // The living bough.
    ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 27;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 19;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 2); ctx.quadraticCurveTo(mx, my - 2, ex, ey - 2); ctx.stroke();
    // Planks across the bough.
    const len = Math.hypot(c.x - a.x, c.y - a.y);
    const n = Math.max(3, Math.floor(len / 17));
    ctx.strokeStyle = '#a87c4a'; ctx.lineWidth = 5;
    for (let i = 0; i <= n * grow; i++) {
      const u = i / n;
      const px = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * c.x;
      const py = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * c.y;
      const dx = c.x - a.x, dy = c.y - a.y, m = Math.hypot(dx, dy) || 1;
      ctx.beginPath();
      ctx.moveTo(px - (-dy / m) * 15, py - (dx / m) * 15);
      ctx.lineTo(px + (-dy / m) * 15, py + (dx / m) * 15);
      ctx.stroke();
    }
    // Vine rails with leaves, and route lanterns glowing along the span.
    for (const side of [-1, 1]) {
      ctx.strokeStyle = 'rgba(62,120,58,0.95)'; ctx.lineWidth = 3.4;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const u = (i / 16) * grow;
        const px = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * c.x;
        const py = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * c.y;
        const dx = c.x - a.x, dy = c.y - a.y, m = Math.hypot(dx, dy) || 1;
        const ox = (-dy / m) * 16 * side, oy = (dx / m) * 16 * side - 9;
        if (i === 0) ctx.moveTo(px + ox, py + oy); else ctx.lineTo(px + ox, py + oy);
      }
      ctx.stroke();
    }
    const nL = Math.max(2, Math.floor(b.span / 2));
    for (let i = 0; i <= nL; i++) {
      const u = (i / nL) * grow;
      const px = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * c.x;
      const py = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * c.y - 16;
      lanternGlow(ctx, px, py, t, i * 1.7);
    }
    // Leaf clusters at both rooted ends.
    for (const [lx, ly] of [[a.x, a.y], [ex, ey]]) {
      ctx.fillStyle = '#3e7d3a';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(lx + (hash2(i, lx | 0, 5) - 0.5) * 40, ly - 12 - hash2(i, ly | 0, 6) * 16, 13, 8, i, 0, 7);
        ctx.fill();
      }
    }
  }
}

export function lanternGlow(ctx, x, y, t, phase) {
  const flick = 0.85 + Math.sin(t * 5 + phase) * 0.15;
  const g = ctx.createRadialGradient(x, y, 1, x, y, 26 * flick);
  g.addColorStop(0, 'rgba(255,214,120,0.85)');
  g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 26 * flick, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4028'; ctx.fillRect(x - 1.5, y - 2, 3, 9);
  ctx.fillStyle = '#ffd98a'; rr(ctx, x - 4.5, y - 9, 9, 11, 3); ctx.fill();
  ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 1.4; rr(ctx, x - 4.5, y - 9, 9, 11, 3); ctx.stroke();
}

function drawLanternsAndPosts(ctx, state) {
  const t = state.time, p = state.player;
  for (const l of state.world.lanterns) {
    if (Math.abs(l.x - p.x) > 17 || Math.abs(l.y - p.y) > 13) continue;
    const s = toScreen(state, l.x, l.y);
    ctx.fillStyle = '#5a4028'; ctx.fillRect(s.x - 1.6, s.y - 15, 3.2, 15);
    if (l.lit || state.dusk > 0.55) lanternGlow(ctx, s.x, s.y - 18, t, l.phase);
    else {
      ctx.fillStyle = '#e8dcc0'; rr(ctx, s.x - 4, s.y - 24, 8, 10, 3); ctx.fill();
      ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 1.2; rr(ctx, s.x - 4, s.y - 24, 8, 10, 3); ctx.stroke();
    }
  }
  for (const task of state.world.tasks) {
    if (task.done || Math.abs(task.x - p.x) > 17 || Math.abs(task.y - p.y) > 13) continue;
    const s = toScreen(state, task.x, task.y);
    ctx.fillStyle = '#6e4a2f'; ctx.fillRect(s.x - 2.4, s.y - 26, 4.8, 26);
    ctx.fillStyle = task.kind === 'light' ? '#ffd166' : '#ff8fab';
    ctx.beginPath();
    ctx.moveTo(s.x + 2, s.y - 26); ctx.lineTo(s.x + 19, s.y - 21); ctx.lineTo(s.x + 2, s.y - 16);
    ctx.closePath(); ctx.fill();
    // Seed-pod basket at the post.
    ctx.fillStyle = '#8a6238';
    ctx.beginPath(); ctx.ellipse(s.x + 7, s.y - 3, 7, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b7e07a';
    ctx.beginPath(); ctx.arc(s.x + 5, s.y - 8, 3.4, 0, 7); ctx.arc(s.x + 10, s.y - 8, 3.4, 0, 7); ctx.fill();
  }
}

// Trees, houses, landmarks, lifts — collected and drawn back-to-front by y
// together with characters (main merges the two lists).
export function collectScenery(state) {
  const world = state.world, p = state.player, items = [];
  const x0 = Math.max(0, Math.floor(state.camX) - 2), x1 = Math.min(W - 1, Math.ceil(state.camX + VIEW_W / TILE) + 2);
  const y0 = Math.max(0, Math.floor(state.camY) - 2), y1 = Math.min(H - 1, Math.ceil(state.camY + (VIEW_H - HORIZON) / (TILE * SQUASH)) + 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const tile = world.tiles[idx(x, y)];
    const v = hash2(x, y, world.seed + 77);
    // Keep clearings around the player, cart and every grown bridge so the
    // actors and the mechanic are never buried under canopy.
    const nearActor = dist(x + 0.5, y + 0.5, p.x, p.y) < 2.4
      || dist(x + 0.5, y + 0.5, p.cartX, p.cartY) < 2.4
      || world.landmarks.some((lm) => Math.abs(lm.x - x) <= 2 && Math.abs(lm.y - y) <= 2)
      || world.bridgeTiles.has(idx(x, y))
      || world.bridges.some((b) => b.tiles.some(([bx, by]) => Math.abs(bx - x) <= 1 && Math.abs(by - y) <= 1));
    if (!nearActor && ((tile === T.FOREST && v < 0.58) || (tile === T.MEADOW && v < 0.06))) {
      items.push({ y: y + 0.8, draw: (ctx) => drawTree(ctx, state, x + 0.5 + (v - 0.5) * 0.5, y + 0.85, 0.62 + v * 0.55, v) });
    } else if (tile === T.MEADOW && v > 0.93) {
      items.push({ y: y + 0.8, draw: (ctx) => {
        const s = toScreen(state, x + 0.5, y + 0.8);
        ctx.fillStyle = 'rgba(90,96,84,0.9)';
        ctx.beginPath(); ctx.ellipse(s.x, s.y - 5, 11, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(200,208,188,0.9)';
        ctx.beginPath(); ctx.ellipse(s.x - 3, s.y - 9, 7, 5, 0, 0, 7); ctx.fill();
      } });
    }
  }
  for (const s of world.settlements) {
    if (Math.abs(s.x - p.x) > 22 || Math.abs(s.y - p.y) > 16) continue;
    for (const hse of s.houses) items.push({ y: hse.y + 0.7, draw: (ctx) => drawHouse(ctx, state, hse) });
    const lift = world.lifts[world.settlements.indexOf(s)];
    items.push({ y: lift.y + 0.7, draw: (ctx) => drawLift(ctx, state, lift) });
  }
  for (const lm of world.landmarks) {
    if (Math.abs(lm.x - p.x) > 20 || Math.abs(lm.y - p.y) > 15) continue;
    items.push({ y: lm.y + 0.9, draw: (ctx) => drawLandmark(ctx, state, lm) });
  }
  return items;
}

export function drawTree(ctx, state, x, y, scale, v) {
  const s = toScreen(state, x, y);
  const hgt = 52 * scale;
  ctx.fillStyle = 'rgba(20,50,26,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x + 6, s.y + 2, 20 * scale, 6 * scale, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#5d3f27';
  ctx.beginPath();
  ctx.moveTo(s.x - 4.4 * scale, s.y);
  ctx.quadraticCurveTo(s.x - 2 * scale, s.y - hgt * 0.55, s.x - 1.6 * scale, s.y - hgt * 0.72);
  ctx.lineTo(s.x + 1.6 * scale, s.y - hgt * 0.72);
  ctx.quadraticCurveTo(s.x + 2.6 * scale, s.y - hgt * 0.5, s.x + 4.4 * scale, s.y);
  ctx.closePath(); ctx.fill();
  const greens = ['#2f6e35', '#3c8440', '#4c9a4c', '#63b45c'];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + v * 3;
    const cx = s.x + Math.cos(a) * 15 * scale, cy = s.y - hgt * 0.78 + Math.sin(a) * 8 * scale;
    ctx.fillStyle = greens[i % 4];
    ctx.beginPath(); ctx.ellipse(cx, cy, 19 * scale, 13 * scale, a * 0.3, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(190,235,150,0.55)';
  ctx.beginPath(); ctx.ellipse(s.x - 8 * scale, s.y - hgt * 0.92, 13 * scale, 7 * scale, -0.4, 0, 7); ctx.fill();
}

function drawHouse(ctx, state, hse) {
  const s = toScreen(state, hse.x, hse.y);
  const sc = hse.big ? 1.25 : 0.95;
  ctx.fillStyle = 'rgba(20,50,26,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + 3, 24 * sc, 7 * sc, 0, 0, 7); ctx.fill();
  // Round trunk-wall hut with a leaf-cone roof and warm windows.
  ctx.fillStyle = '#8a6238';
  rr(ctx, s.x - 17 * sc, s.y - 26 * sc, 34 * sc, 27 * sc, 6); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let i = -1; i <= 1; i++) ctx.fillRect(s.x + i * 10 * sc - 1, s.y - 26 * sc, 2, 27 * sc);
  const roof = ['#3c8440', '#b4653a', '#4c9a4c', '#8a5aa0'][Math.floor(hse.hue * 4) % 4];
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(s.x - 24 * sc, s.y - 24 * sc);
  ctx.quadraticCurveTo(s.x, s.y - 58 * sc, s.x + 24 * sc, s.y - 24 * sc);
  ctx.quadraticCurveTo(s.x, s.y - 16 * sc, s.x - 24 * sc, s.y - 24 * sc);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(s.x - 14 * sc, s.y - 27 * sc);
  ctx.quadraticCurveTo(s.x - 2 * sc, s.y - 50 * sc, s.x + 6 * sc, s.y - 30 * sc);
  ctx.quadraticCurveTo(s.x - 4 * sc, s.y - 24 * sc, s.x - 14 * sc, s.y - 27 * sc);
  ctx.fill();
  ctx.fillStyle = '#4a3120';
  rr(ctx, s.x - 5 * sc, s.y - 17 * sc, 10 * sc, 18 * sc, 4); ctx.fill();
  ctx.fillStyle = state.dusk > 0.4 ? '#ffd98a' : '#cfe8f2';
  rr(ctx, s.x - 14 * sc, s.y - 19 * sc, 7 * sc, 8 * sc, 2); ctx.fill();
  rr(ctx, s.x + 8 * sc, s.y - 19 * sc, 7 * sc, 8 * sc, 2); ctx.fill();
}

function drawLift(ctx, state, lift) {
  const s = toScreen(state, lift.x, lift.y);
  const t = state.time;
  ctx.fillStyle = 'rgba(20,50,26,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 3, 20, 6, 0, 0, 7); ctx.fill();
  // Two posts, a hanging platform, and a rope vanishing into the canopy.
  ctx.strokeStyle = '#5d3f27'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(s.x - 15, s.y); ctx.lineTo(s.x - 11, s.y - 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.x + 15, s.y); ctx.lineTo(s.x + 11, s.y - 62); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(s.x - 13, s.y - 60); ctx.lineTo(s.x + 13, s.y - 60); ctx.stroke();
  const bob = Math.sin(t * 1.4 + lift.x) * 2.4;
  ctx.strokeStyle = 'rgba(90,64,40,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(s.x, s.y - 60); ctx.lineTo(s.x, s.y - 120); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.x - 12, s.y - 60); ctx.lineTo(s.x - 12, s.y - 34 + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.x + 12, s.y - 60); ctx.lineTo(s.x + 12, s.y - 34 + bob); ctx.stroke();
  ctx.fillStyle = '#a87c4a';
  rr(ctx, s.x - 16, s.y - 36 + bob, 32, 7, 3); ctx.fill();
  ctx.fillStyle = '#3c8440';
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 40 + bob, 17, 6, 0, 0, 7); ctx.fill();
  lanternGlow(ctx, s.x + 13, s.y - 52, t, lift.x);
}

function drawLandmark(ctx, state, lm) {
  const s = toScreen(state, lm.x + 0.5, lm.y + 0.9);
  const sc = lm.scale, t = state.time;
  ctx.fillStyle = 'rgba(20,50,26,0.4)';
  ctx.beginPath(); ctx.ellipse(s.x + 8, s.y + 3, 34 * sc, 9 * sc, 0, 0, 7); ctx.fill();
  if (lm.kind === 'giant-tree') {
    ctx.fillStyle = '#4e3421';
    ctx.beginPath();
    ctx.moveTo(s.x - 13 * sc, s.y);
    ctx.quadraticCurveTo(s.x - 6 * sc, s.y - 90 * sc, s.x - 4 * sc, s.y - 128 * sc);
    ctx.lineTo(s.x + 5 * sc, s.y - 128 * sc);
    ctx.quadraticCurveTo(s.x + 8 * sc, s.y - 80 * sc, s.x + 14 * sc, s.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2.4;
    for (const off of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(s.x + off * sc, s.y - 4);
      ctx.quadraticCurveTo(s.x + off * 0.6 * sc, s.y - 70 * sc, s.x + off * 0.4 * sc, s.y - 120 * sc); ctx.stroke();
    }
    // Root flare and a door of light at the base.
    ctx.fillStyle = '#ffd98a';
    rr(ctx, s.x - 5 * sc, s.y - 20 * sc, 10 * sc, 20 * sc, 5); ctx.fill();
    const greens = ['#2f6e35', '#3c8440', '#4c9a4c', '#63b45c', '#7cc46a'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + lm.hue * 4;
      ctx.fillStyle = greens[i % 5];
      ctx.beginPath();
      ctx.ellipse(s.x + Math.cos(a) * 34 * sc, s.y - 138 * sc + Math.sin(a) * 17 * sc, 34 * sc, 21 * sc, a * 0.25, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(205,245,165,0.6)';
    ctx.beginPath(); ctx.ellipse(s.x - 18 * sc, s.y - 156 * sc, 26 * sc, 13 * sc, -0.4, 0, 7); ctx.fill();
    // Hanging lanterns in the crown.
    for (let i = 0; i < 3; i++) lanternGlow(ctx, s.x + (i - 1) * 30 * sc, s.y - 104 * sc + Math.sin(t * 2 + i) * 2, t, i * 2.1 + lm.x);
  } else if (lm.kind === 'falls') {
    ctx.fillStyle = '#6b7263';
    ctx.beginPath();
    ctx.moveTo(s.x - 30 * sc, s.y); ctx.lineTo(s.x - 22 * sc, s.y - 74 * sc);
    ctx.lineTo(s.x + 22 * sc, s.y - 74 * sc); ctx.lineTo(s.x + 30 * sc, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7f8778';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 74 * sc, 24 * sc, 8 * sc, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(0, s.y - 72 * sc, 0, s.y);
    g.addColorStop(0, 'rgba(190,240,250,0.95)'); g.addColorStop(1, 'rgba(80,180,205,0.85)');
    ctx.fillStyle = g;
    rr(ctx, s.x - 11 * sc, s.y - 72 * sc, 22 * sc, 72 * sc, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const fx = s.x + (i - 1) * 7 * sc;
      const off = ((t * 90 + i * 23) % 60) * sc;
      ctx.beginPath(); ctx.moveTo(fx, s.y - 66 * sc + off); ctx.lineTo(fx, s.y - 50 * sc + off); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230,250,255,0.8)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 1, 20 * sc, 6 * sc, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3c8440';
    ctx.beginPath(); ctx.ellipse(s.x - 26 * sc, s.y - 70 * sc, 15 * sc, 9 * sc, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x + 26 * sc, s.y - 70 * sc, 15 * sc, 9 * sc, 0, 0, 7); ctx.fill();
  } else if (lm.kind === 'stone-ring') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const sx = s.x + Math.cos(a) * 30 * sc, sy = s.y - 4 + Math.sin(a) * 11 * sc;
      const hh = (30 + (i % 3) * 9) * sc;
      ctx.fillStyle = i % 2 ? '#8d9484' : '#7a8272';
      rr(ctx, sx - 6 * sc, sy - hh, 12 * sc, hh, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      rr(ctx, sx - 6 * sc, sy - hh, 5 * sc, hh, 3); ctx.fill();
      ctx.fillStyle = '#4c9a4c';
      ctx.beginPath(); ctx.ellipse(sx, sy - hh, 8 * sc, 4.4 * sc, 0, 0, 7); ctx.fill();
    }
    lanternGlow(ctx, s.x, s.y - 26 * sc, t, lm.y);
  } else if (lm.kind === 'sky-spire') {
    ctx.fillStyle = '#7a6a8a';
    ctx.beginPath();
    ctx.moveTo(s.x - 17 * sc, s.y);
    ctx.quadraticCurveTo(s.x - 8 * sc, s.y - 80 * sc, s.x, s.y - 150 * sc);
    ctx.quadraticCurveTo(s.x + 9 * sc, s.y - 80 * sc, s.x + 17 * sc, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(s.x - 8 * sc, s.y - 6);
    ctx.quadraticCurveTo(s.x - 4 * sc, s.y - 80 * sc, s.x, s.y - 146 * sc);
    ctx.quadraticCurveTo(s.x + 2 * sc, s.y - 80 * sc, s.x - 1 * sc, s.y - 6);
    ctx.closePath(); ctx.fill();
    // Spiral stair of glowing steps — glide from the top.
    for (let i = 0; i < 7; i++) {
      const u = i / 7;
      lanternGlow(ctx, s.x + Math.sin(u * 9 + lm.hue * 6) * 13 * sc * (1 - u * 0.6), s.y - 14 * sc - u * 122 * sc, t, i * 1.3);
    }
    ctx.fillStyle = '#3c8440';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 150 * sc, 15 * sc, 8 * sc, 0, 0, 7); ctx.fill();
  } else { // ruin
    ctx.fillStyle = '#a89a7d';
    for (const off of [-26, -9, 9, 26]) {
      const hh = (off === -9 ? 62 : off === 26 ? 34 : 50) * sc;
      rr(ctx, s.x + off * sc - 5 * sc, s.y - hh, 10 * sc, hh, 3); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = 12; y < hh; y += 14) ctx.fillRect(s.x + off * sc - 5 * sc, s.y - y * sc, 10 * sc, 2);
      ctx.fillStyle = '#a89a7d';
    }
    ctx.fillStyle = '#b8a888';
    rr(ctx, s.x - 34 * sc, s.y - 70 * sc, 52 * sc, 9 * sc, 3); ctx.fill();
    ctx.fillStyle = '#3c8440';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(s.x - 26 * sc + i * 13 * sc, s.y - 72 * sc - (i % 2) * 5 * sc, 11 * sc, 6 * sc, 0.3, 0, 7);
      ctx.fill();
    }
    lanternGlow(ctx, s.x, s.y - 24 * sc, t, lm.x + lm.y);
  }
}

// Clean labels for nearby landmarks and settlements: nearest first, any
// label that would overlap an already-placed one is skipped.
export function drawLabels(ctx, state) {
  const p = state.player;
  const cands = [];
  for (const lm of state.world.landmarks) {
    const d = dist(lm.x, lm.y, p.x, p.y);
    if (d < 17) cands.push({ x: lm.x + 0.5, y: lm.y - 2.6, text: lm.name, d, col: '#fff7dd' });
  }
  for (const s of state.world.settlements) {
    const d = dist(s.x, s.y, p.x, p.y);
    if (d < 19) cands.push({ x: s.x, y: s.y - 3.4, text: s.name, d: d - 2, col: '#ffe9a8', town: true });
  }
  cands.sort((a, b) => a.d - b.d);
  const placed = [];
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const c of cands.slice(0, 9)) {
    const s = toScreen(state, c.x, c.y);
    if (s.x < 70 || s.x > VIEW_W - 70 || s.y < HORIZON + 26 || s.y > VIEW_H - 90) continue;
    const w = ctx.measureText(c.text).width + 18, h = 23;
    const rect = { x: s.x - w / 2, y: s.y - h / 2, w, h };
    if (placed.some((r) => rect.x < r.x + r.w + 6 && rect.x + rect.w + 6 > r.x && rect.y < r.y + r.h + 6 && rect.y + rect.h + 6 > r.y)) continue;
    placed.push(rect);
    ctx.fillStyle = 'rgba(16,38,28,0.72)';
    rr(ctx, rect.x, rect.y, w, h, 11); ctx.fill();
    ctx.strokeStyle = c.town ? 'rgba(255,209,102,0.8)' : 'rgba(190,235,170,0.55)';
    ctx.lineWidth = 1.2; rr(ctx, rect.x, rect.y, w, h, 11); ctx.stroke();
    ctx.fillStyle = c.col;
    ctx.fillText(c.text, s.x, s.y + 5);
  }
  ctx.textAlign = 'left';
}

// Dotted route to the current objective, ending in a glowing task marker.
export function drawRoute(ctx, state, objective) {
  const p = state.player;
  const a = toScreen(state, p.x, p.y - 0.4);
  const b = toScreen(state, objective.x, objective.y);
  const d = dist(p.x, p.y, objective.x, objective.y);
  if (d < 1.6) return;
  const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.16, my = (a.y + b.y) / 2 - Math.min(90, d * 4);
  const steps = Math.min(46, Math.max(8, Math.floor(d * 2.2)));
  for (let i = 2; i < steps; i++) {
    const u = i / steps;
    if (Math.sin(state.time * 4 - u * 14) < -0.45) continue; // travelling pulse
    const px = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
    const py = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * b.y;
    if (px < -10 || px > VIEW_W + 10 || py < HORIZON - 6 || py > VIEW_H + 10) continue;
    ctx.fillStyle = 'rgba(74,52,16,0.85)';
    ctx.beginPath(); ctx.arc(px, py + 1.6, 4.1, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(px, py, 3.7, 0, 7); ctx.fill();
  }
  if (b.x > -30 && b.x < VIEW_W + 30 && b.y > HORIZON && b.y < VIEW_H + 30) {
    const bob = Math.sin(state.time * 3.2) * 5;
    const g = ctx.createRadialGradient(b.x, b.y - 34 + bob, 2, b.x, b.y - 34 + bob, 42);
    g.addColorStop(0, 'rgba(255,209,102,0.85)'); g.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y - 34 + bob, 42, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - 12 + bob); ctx.lineTo(b.x - 11, b.y - 38 + bob);
    ctx.lineTo(b.x + 11, b.y - 38 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a4028';
    ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', b.x, b.y - 24 + bob);
    ctx.textAlign = 'left';
  }
}

export function drawWeatherAndDusk(ctx, state) {
  if (state.dusk > 0.35) {
    ctx.fillStyle = `rgba(38,32,84,${(state.dusk - 0.35) * 0.42})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = `rgba(255,140,80,${Math.max(0, 0.22 - Math.abs(state.dusk - 0.78) * 0.5)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const t = state.time;
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,230,250,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (hash2(i, 3, 9) * (VIEW_W + 200) + t * 190) % (VIEW_W + 200) - 100;
      const y = (hash2(i, 5, 9) * VIEW_H + t * 620) % VIEW_H;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  } else {
    // Drifting pollen motes in the light.
    ctx.fillStyle = 'rgba(255,244,190,0.75)';
    for (let i = 0; i < 70; i++) {
      const x = (hash2(i, 11, 9) * VIEW_W + Math.sin(t * 0.6 + i) * 26 + t * 14) % VIEW_W;
      const y = HORIZON + hash2(i, 13, 9) * (VIEW_H - HORIZON) + Math.cos(t * 0.8 + i * 1.7) * 12;
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
    }
  }
}
