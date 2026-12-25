// Characters: the roadgrower (large, foreground-readable), the root-cart
// with seed-pod cargo, settlement NPCs and animals, and birds crossing the
// canopy. The glider is a great leaf; the lift carries you in a hanging
// platform. Shadows ground everyone; glide height lifts the sprite and
// shrinks its shadow.

import { dist } from './seeded-random-and-noise.js';
import { toScreen, lanternGlow } from './render-canopy-horizon-terrain.js';

function shadow(ctx, x, y, rx, alpha = 0.38) {
  ctx.fillStyle = `rgba(16,40,24,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x + 4, y + 3, rx, rx * 0.3, 0, 0, 7); ctx.fill();
}

export function drawPlayer(ctx, state) {
  const p = state.player, t = state.time;
  const s = toScreen(state, p.x, p.y);
  const lift = p.glideH * 15;
  shadow(ctx, s.x, s.y, 24 - Math.min(12, p.glideH * 1.6), 0.38 - Math.min(0.2, p.glideH * 0.03));
  // Foreground scale: the roadgrower reads large against the world.
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(1.18, 1.18);
  ctx.translate(-s.x, -s.y);
  const bob = p.mode === 'foot' ? Math.abs(Math.sin(p.walkPhase * 3.2)) * 3.4 : Math.sin(t * 2.2) * 1.6;
  const y = s.y - lift - bob;
  const flip = p.faceX < -0.25 ? -1 : 1;

  if (p.mode === 'glide' || (p.mode === 'lift' && p.glideH > 0.4)) {
    // Great leaf wing above, body dangling from vine grips.
    const flap = Math.sin(t * 5.2) * 8;
    ctx.fillStyle = '#2f6e35';
    ctx.beginPath();
    ctx.moveTo(s.x - 80, y - 62 + flap);
    ctx.quadraticCurveTo(s.x, y - 108, s.x + 80, y - 62 - flap);
    ctx.quadraticCurveTo(s.x, y - 42, s.x - 80, y - 62 + flap);
    ctx.fill();
    ctx.fillStyle = '#63b45c';
    ctx.beginPath();
    ctx.moveTo(s.x - 80, y - 62 + flap);
    ctx.quadraticCurveTo(s.x, y - 102, s.x + 38, y - 72);
    ctx.quadraticCurveTo(s.x - 20, y - 56, s.x - 80, y - 62 + flap);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,80,40,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(s.x - 76, y - 61 + flap); ctx.quadraticCurveTo(s.x, y - 78, s.x + 76, y - 61 - flap); ctx.stroke();
    for (const vx of [-48, -24, 24, 48]) {
      ctx.beginPath(); ctx.moveTo(s.x, y - 74); ctx.lineTo(s.x + vx, y - 60 + (vx < 0 ? flap : -flap) * 0.7); ctx.stroke();
    }
    ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(s.x - 20, y - 60); ctx.lineTo(s.x - 10, y - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x + 20, y - 60); ctx.lineTo(s.x + 10, y - 30); ctx.stroke();
  }

  ctx.save();
  ctx.translate(s.x, y);
  ctx.scale(flip, 1);
  const stride = p.mode === 'foot' ? Math.sin(p.walkPhase * 3.2) * 9 : 3;
  // Legs and boots.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(-4 + stride, -3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -26); ctx.lineTo(5 - stride, -3); ctx.stroke();
  ctx.fillStyle = '#3d2c1c';
  ctx.beginPath(); ctx.ellipse(-2 + stride, -2, 7, 3.6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(7 - stride, -2, 7, 3.6, 0, 0, 7); ctx.fill();
  // Leaf-green travelling cloak with a warm lining.
  const cloak = ctx.createLinearGradient(0, -64, 0, -18);
  cloak.addColorStop(0, '#2f7d4f'); cloak.addColorStop(1, '#1e5c3a');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-13, -58);
  ctx.quadraticCurveTo(-19, -30, -14 - Math.abs(stride) * 0.5, -16);
  ctx.quadraticCurveTo(0, -21, 14, -16);
  ctx.quadraticCurveTo(18, -34, 12, -58);
  ctx.quadraticCurveTo(0, -66, -13, -58);
  ctx.fill();
  ctx.fillStyle = '#e8a04c';
  ctx.beginPath();
  ctx.moveTo(-4, -60); ctx.lineTo(5, -60); ctx.lineTo(2, -30); ctx.lineTo(-2, -30);
  ctx.closePath(); ctx.fill();
  // Belt with seed pouch — the bridge-growing seeds ride here.
  ctx.fillStyle = '#6e4a2f'; ctx.fillRect(-12, -36, 24, 6);
  ctx.fillStyle = '#b7e07a';
  ctx.beginPath(); ctx.ellipse(10, -28, 6, 7.4, 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#7cc46a';
  ctx.beginPath(); ctx.ellipse(12, -35, 4.6, 2.6, -0.7, 0, 7); ctx.fill();
  // Arms: one swinging, one holding the lantern staff.
  ctx.strokeStyle = '#2f7d4f'; ctx.lineWidth = 7.4;
  ctx.beginPath(); ctx.moveTo(-11, -54); ctx.lineTo(-17, -34 + stride * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, -54); ctx.lineTo(19, -38); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(-17, -33 + stride * 0.5, 4.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(19, -37, 4.4, 0, 7); ctx.fill();
  // Head, hair, leaf circlet.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -70, 11.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#6e3b22';
  ctx.beginPath(); ctx.arc(-1, -74, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-11, -64, 4.6, 9, 0.24, 0, 7); ctx.fill();
  ctx.fillStyle = '#3c2a1a';
  ctx.beginPath(); ctx.arc(4.4, -69, 1.7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b4653a'; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.arc(3.4, -64.6, 3.4, 0.25, 1.7); ctx.stroke();
  ctx.fillStyle = '#63b45c';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(-7 + i * 7, -81 + (i % 2) * 2.4, 5, 2.8, -0.5 + i * 0.45, 0, 7); ctx.fill();
  }
  ctx.restore();
  // Lantern staff in the forward hand, glowing.
  const hx = s.x + flip * 19, hy = y - 37;
  ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx, hy + 22); ctx.lineTo(hx + flip * 5, hy - 30); ctx.stroke();
  lanternGlow(ctx, hx + flip * 7, hy - 34, t, 1.3);
  // Carried seed-pod on the back.
  if (state.carrying) {
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath(); ctx.ellipse(s.x - flip * 15, y - 48, 8.4, 11, flip * 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd1dc';
    ctx.beginPath(); ctx.ellipse(s.x - flip * 17, y - 52, 3.6, 5.4, flip * 0.4, 0, 7); ctx.fill();
  }
  ctx.restore();
}

export function drawCart(ctx, state) {
  const p = state.player, t = state.time;
  const riding = p.mode === 'cart';
  const cx = riding ? p.x : p.cartX, cy = riding ? p.y : p.cartY;
  const s = toScreen(state, cx, cy);
  shadow(ctx, s.x, s.y + 4, 34);
  ctx.save();
  ctx.translate(s.x, s.y);
  const flip = Math.cos(p.cartAngle) < -0.2 ? -1 : 1;
  ctx.scale(flip, 1);
  const roll = riding ? p.walkPhase * 2.2 : 0;
  // Wheels with spokes.
  for (const wx of [-19, 19]) {
    ctx.fillStyle = '#4a3120';
    ctx.beginPath(); ctx.arc(wx, -9, 11.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6238';
    ctx.beginPath(); ctx.arc(wx, -9, 8.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const a = roll + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 8, -9 - Math.sin(a) * 8);
      ctx.lineTo(wx + Math.cos(a) * 8, -9 + Math.sin(a) * 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(wx, -9, 2.8, 0, 7); ctx.fill();
  }
  // Root-woven bed with a leaf canopy and seed-pod cargo.
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.roundRect(-30, -34, 60, 19, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(50,32,18,0.55)'; ctx.lineWidth = 2.2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 12, -34); ctx.quadraticCurveTo(i * 12 + 4, -25, i * 12, -15); ctx.stroke();
  }
  ctx.fillStyle = '#b7e07a';
  for (const [px, py] of [[-16, -38], [-3, -42], [10, -38], [20, -36]]) {
    ctx.beginPath(); ctx.ellipse(px, py, 8, 6.4, 0.4, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ff8fab';
  ctx.beginPath(); ctx.ellipse(2, -40, 6.4, 8, -0.3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5d3f27'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(-26, -32); ctx.quadraticCurveTo(-24, -58, -8, -62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(26, -32); ctx.quadraticCurveTo(24, -58, 8, -62); ctx.stroke();
  ctx.fillStyle = '#3c8440';
  ctx.beginPath(); ctx.ellipse(0, -62, 30, 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#63b45c';
  ctx.beginPath(); ctx.ellipse(-9, -66, 19, 7.4, -0.24, 0, 7); ctx.fill();
  // Shafts toward the driver.
  ctx.strokeStyle = '#6e4a2f'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(28, -22); ctx.lineTo(46, -16); ctx.stroke();
  ctx.restore();
  lanternGlow(ctx, s.x + flip * 31, s.y - 40 + Math.sin(t * 3.4) * 1.8, t, 4.2);
  if (!riding) {
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(16,38,28,0.72)';
    const label = 'root-cart · E';
    const w = ctx.measureText(label).width + 14;
    ctx.beginPath(); ctx.roundRect(s.x - w / 2, s.y - 92, w, 20, 10); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(label, s.x, s.y - 78);
    ctx.textAlign = 'left';
  }
}

export function collectCharacters(state) {
  const p = state.player, items = [];
  for (const s of state.world.settlements) {
    if (Math.abs(s.x - p.x) > 20 || Math.abs(s.y - p.y) > 15) continue;
    for (const n of s.npcs) items.push({ y: n.y + 0.6, draw: (ctx) => drawNpc(ctx, state, n) });
    for (const a of s.animals) items.push({ y: a.y + 0.6, draw: (ctx) => drawAnimal(ctx, state, a) });
  }
  items.push({ y: (p.mode === 'cart' ? p.y : p.cartY) + 0.55, draw: (ctx) => drawCart(ctx, state) });
  items.push({ y: p.y + 0.65 + p.glideH, draw: (ctx) => drawPlayer(ctx, state) });
  return items;
}

function drawNpc(ctx, state, n) {
  const t = state.time;
  const wander = Math.sin(t * 0.32 + n.phase) * 1.1;
  const s = toScreen(state, n.x + wander, n.y + Math.cos(t * 0.27 + n.phase) * 0.7);
  shadow(ctx, s.x, s.y, 13, 0.32);
  const cols = ['#b4653a', '#4a7a9e', '#8a5aa0', '#c9a227', '#a04a5e'];
  const col = cols[Math.floor(n.hue * cols.length) % cols.length];
  const bob = Math.abs(Math.sin(t * 2.6 + n.phase)) * 2;
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(s.x - 8, s.y - bob);
  ctx.quadraticCurveTo(s.x - 10, s.y - 30 - bob, s.x, s.y - 36 - bob);
  ctx.quadraticCurveTo(s.x + 10, s.y - 30 - bob, s.x + 8, s.y - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(s.x, s.y - 42 - bob, 7.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a3120';
  ctx.beginPath(); ctx.arc(s.x, s.y - 45 - bob, 7.8, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#63b45c';
  ctx.beginPath(); ctx.ellipse(s.x + 5, s.y - 50 - bob, 4.6, 2.4, -0.5, 0, 7); ctx.fill();
}

function drawAnimal(ctx, state, a) {
  const t = state.time;
  const s = toScreen(state, a.x + Math.sin(t * 0.22 + a.phase) * 1.4, a.y + Math.cos(t * 0.19 + a.phase) * 0.8);
  shadow(ctx, s.x, s.y, 14, 0.3);
  const graze = Math.sin(t * 0.9 + a.phase) > 0.35;
  const body = a.kind === 'fox' ? '#d97b3f' : a.kind === 'deer' ? '#a97a52' : '#e8e2d4';
  ctx.strokeStyle = body; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (const lx of [-8, -4, 6, 10]) {
    ctx.beginPath(); ctx.moveTo(s.x + lx, s.y - 11); ctx.lineTo(s.x + lx, s.y); ctx.stroke();
  }
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 16, 15, 8.6, 0, 0, 7); ctx.fill();
  const hx = s.x + 15, hy = s.y - (graze ? 8 : 24);
  ctx.strokeStyle = body; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(s.x + 11, s.y - 19); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(hx + 3, hy, 6.4, 4.6, 0.3, 0, 7); ctx.fill();
  if (a.kind === 'deer') {
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(hx, hy - 4); ctx.lineTo(hx - 4, hy - 15); ctx.moveTo(hx - 2, hy - 10); ctx.lineTo(hx - 8, hy - 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 4, hy - 4); ctx.lineTo(hx + 6, hy - 15); ctx.moveTo(hx + 5, hy - 10); ctx.lineTo(hx + 11, hy - 13); ctx.stroke();
  } else if (a.kind === 'goat') {
    ctx.strokeStyle = '#9a8f7a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(hx - 1, hy - 5, 4.6, Math.PI * 0.8, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.ellipse(s.x - 17, s.y - 18, 7, 4.4, -0.5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.arc(hx + 5, hy - 1, 1.4, 0, 7); ctx.fill();
}

// Birds crossing the horizon and circling the crowns.
export function drawBirds(ctx, state) {
  const t = state.time;
  ctx.strokeStyle = 'rgba(30,52,60,0.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const speed = 26 + i * 5;
    const x = ((i * 263 + t * speed) % 1500) - 110;
    const y = 34 + (i % 4) * 17 + Math.sin(t * 1.7 + i * 2) * 6;
    const flap = Math.sin(t * 9 + i * 1.9) * 5;
    const sc = 0.8 + (i % 3) * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - 11 * sc, y + flap * sc);
    ctx.quadraticCurveTo(x - 4 * sc, y - 4 * sc, x, y);
    ctx.quadraticCurveTo(x + 4 * sc, y - 4 * sc, x + 11 * sc, y + flap * sc);
    ctx.stroke();
  }
}

export function nearPlayer(state, x, y, d) {
  return dist(x, y, state.player.x, state.player.y) < d;
}
