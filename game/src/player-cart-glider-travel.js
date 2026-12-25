// Five ways to travel the canopy realm:
//   1. on foot (Shift to sprint)          4. canopy lift platforms (E)
//   2. root-cart — fast on paths and      5. the branch-bridges you grow
//      grown bridges, slow in forest
//   3. leaf-glider — leap from high landmarks and bridges, steer the fall
// Movement has weight: velocity eases toward intent, the cart carries
// momentum, and the glider trades height for distance.

import { clamp, dist } from './seeded-random-and-noise.js';
import { T, tileAt, isBlocked, nearestOf } from './worldgen-giant-trees-landmarks.js';

export function makePlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, faceX: 1, faceY: 0, walkPhase: 0,
    mode: 'foot',           // foot | cart | glide | lift
    glideH: 0, liftT: 0, liftFrom: null, liftTo: null,
    cartX: x + 1.6, cartY: y + 0.4, cartAngle: 0,
  };
}

function tryMove(world, p, nx, ny, flying) {
  if (flying) { p.x = clamp(nx, 1, 179); p.y = clamp(ny, 1, 99); return; }
  if (!isBlocked(world, nx, p.y)) p.x = nx;
  if (!isBlocked(world, p.x, ny)) p.y = ny;
  p.x = clamp(p.x, 1, 179); p.y = clamp(p.y, 1, 99);
}

export function updateTravel(state, input, dt, audio) {
  const p = state.player, world = state.world;
  const ax = input.axisX, ay = input.axisY;
  const moving = ax !== 0 || ay !== 0;
  if (moving) { const m = Math.hypot(ax, ay); p.faceX = ax / m; p.faceY = ay / m; }

  if (p.mode === 'lift') {
    p.liftT += dt / 3.2;
    const t = Math.min(1, p.liftT);
    const arc = Math.sin(t * Math.PI);
    p.x = p.liftFrom.x + (p.liftTo.x - p.liftFrom.x) * t;
    p.y = p.liftFrom.y + (p.liftTo.y - p.liftFrom.y) * t;
    p.glideH = arc * 6;
    if (t >= 1) { p.mode = 'foot'; p.glideH = 0; state.toast = `Canopy lift → ${p.liftTo.name}`; state.toastUntil = state.time + 3; }
    return;
  }

  if (p.mode === 'glide') {
    p.glideH -= dt * 1.15;
    const speed = 9.5;
    p.vx += ((moving ? ax * speed : p.faceX * speed * 0.7) - p.vx) * Math.min(1, dt * 2.2);
    p.vy += ((moving ? ay * speed : p.faceY * speed * 0.7) - p.vy) * Math.min(1, dt * 2.2);
    tryMove(world, p, p.x + p.vx * dt, p.y + p.vy * dt, true);
    state.distanceKm += Math.hypot(p.vx, p.vy) * dt * 0.4;
    if (p.glideH <= 0) {
      p.glideH = 0;
      if (isBlocked(world, p.x, p.y)) { // splash / scramble back to the bank you left
        p.x = p.glideFromX; p.y = p.glideFromY;
        state.toast = 'The glider folds over open water — back to the bank.';
        state.toastUntil = state.time + 3;
      }
      p.mode = 'foot';
      audio.land();
    }
    return;
  }

  const tile = tileAt(world, p.x, p.y);
  const onBridge = world.bridgeTiles.has(Math.floor(p.y) * 180 + Math.floor(p.x));
  let speed;
  if (p.mode === 'cart') {
    speed = (tile === T.PATH || onBridge || tile === T.VILLAGE) ? 11.5 : tile === T.FOREST ? 3.4 : 6.5;
  } else {
    speed = input.sprint ? 7.6 : 4.6;
    if (tile === T.FOREST) speed *= 0.82;
    if (tile === T.PATH || onBridge) speed *= 1.12;
  }
  const ease = p.mode === 'cart' ? 2.4 : 9;
  p.vx += ((moving ? ax * speed : 0) - p.vx) * Math.min(1, dt * ease);
  p.vy += ((moving ? ay * speed : 0) - p.vy) * Math.min(1, dt * ease);
  const ox = p.x, oy = p.y;
  tryMove(world, p, p.x + p.vx * dt, p.y + p.vy * dt, false);
  const moved = dist(ox, oy, p.x, p.y);
  state.distanceKm += moved * 0.4;
  p.walkPhase += moved * (p.mode === 'cart' ? 0.9 : 2.6);
  if (p.mode === 'cart') {
    p.cartX = p.x; p.cartY = p.y;
    if (moved > 0.001) p.cartAngle = Math.atan2(p.vy, p.vx);
  }
}

// E-key travel actions, in priority order. Returns a toast string or null.
export function travelInteract(state, audio) {
  const p = state.player, world = state.world;
  if (p.mode === 'cart') {
    p.mode = 'foot';
    p.cartX = p.x; p.cartY = p.y;
    p.x += -p.faceY * 0.9; p.y += p.faceX * 0.9;
    if (isBlocked(world, p.x, p.y)) { p.x = p.cartX; p.y = p.cartY - 0.9; }
    return 'Off the root-cart. It waits where you leave it.';
  }
  const lift = nearestOf(world.lifts, p.x, p.y, 2.0);
  if (lift) {
    p.mode = 'lift'; p.liftT = 0;
    p.liftFrom = { x: lift.x, y: lift.y };
    p.liftTo = { x: lift.to.x + 3.4, y: lift.to.y - 2.6, name: lift.to.name };
    audio.lift();
    return `Riding the canopy lift to ${lift.to.name}…`;
  }
  if (dist(p.x, p.y, p.cartX, p.cartY) < 2.0) {
    p.mode = 'cart'; p.x = p.cartX; p.y = p.cartY;
    audio.cart();
    return 'Root-cart: fast on paths and your bridges, slow in deep forest.';
  }
  const npc = nearestNpc(world, p.x, p.y, 2.0);
  if (npc) return `${npc.name}: “${npc.line}”`;
  return null;
}

function nearestNpc(world, x, y, maxD) {
  let best = null, bd = maxD;
  for (const s of world.settlements) for (const n of s.npcs) {
    const d = dist(n.x, n.y, x, y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

// G: leap into a leaf-glide from height — a landmark, a bridge, a lift, rock.
export function tryGlide(state, audio) {
  const p = state.player, world = state.world;
  if (p.mode !== 'foot') return null;
  const onBridge = world.bridgeTiles.has(Math.floor(p.y) * 180 + Math.floor(p.x));
  const lm = nearestOf(world.landmarks, p.x, p.y, 3.2);
  const tile = tileAt(world, p.x, p.y);
  if (!onBridge && !lm && tile !== T.ROCK) {
    return 'Glide needs height: stand on a bridge, landmark or rock, then press G.';
  }
  p.mode = 'glide';
  p.glideH = onBridge ? 5 : 7;
  p.glideFromX = p.x; p.glideFromY = p.y;
  p.vx = p.faceX * 8; p.vy = p.faceY * 8;
  audio.glide();
  return 'Leaf-glider away — steer with WASD, height is distance.';
}
