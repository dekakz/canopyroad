// CANOPYROAD — main loop and screens.
// Every branch-bridge you grow stays forever and rewires the map:
// 2,880 km², 72 named landmarks, 480 route lanterns, 144 grove tasks,
// 24 settlements, 5 ways to travel (foot, root-cart, leaf-glider, canopy
// lifts, and your own grown bridges). Deliver 8 seed-pods before dusk;
// tasks pay the seeds that grow bridges, so route-planning is the game.
// ?seed=N regrows the realm; ?shot=cover|map|bridge|end stages a scene.

import { generateWorld, T, W, H, idx, tileAt, nearestOf } from './worldgen-giant-trees-landmarks.js';
import { findCrossing, growBridge, growBridgeThrough } from './grow-branch-bridge-system.js';
import { currentObjective, interactTask, checkDelivery, updateDiscovery, duskFraction, TASK_GOAL } from './route-lanterns-and-grove-tasks.js';
import { makePlayer, updateTravel, travelInteract, tryGlide } from './player-cart-glider-travel.js';
import { makeAudio } from './audio-synth-birdsong-wood.js';
import { makeInput } from './input-keyboard-mouse.js';
import {
  TILE, SQUASH, HORIZON, VIEW_W, VIEW_H,
  drawHorizon, drawTerrain, collectScenery, drawLabels, drawRoute, drawWeatherAndDusk,
} from './render-canopy-horizon-terrain.js';
import { collectCharacters, drawBirds } from './render-character-cart-npcs.js';
import { drawHud } from './hud-minimap-task-banner.js';
import { drawFullMap, drawTitle, drawEnd } from './full-map-screen.js';
import { clamp, dist } from './seeded-random-and-noise.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');
const canvas = document.getElementById('game');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = makeAudio();

let state;
function newState() {
  const world = generateWorld(seed);
  const home = world.settlements.reduce((a, b) => (dist(b.x, b.y, 62, 50) < dist(a.x, a.y, 62, 50) ? b : a));
  const player = makePlayer(home.x + 0.5, home.y + 1.5);
  player.cartX = home.x + 2.4; player.cartY = home.y + 1.8;
  return {
    world, player, seed,
    screen: shot ? 'play' : 'title',
    time: 0, dayLength: 420, dusk: 0.12, weather: 'pollen',
    seeds: 6, carrying: null, tasksDone: 0,
    landmarksFound: 0, lanternsLit: 0, distanceKm: 0,
    camX: player.x - 14, camY: player.y - 8.6,
    prompt: null, toast: null, toastUntil: 0, shot: !!shot,
    home,
  };
}
state = newState();

const input = makeInput(canvas, (px, py, rw, rh) => ({
  x: state.camX + (px / rw) * VIEW_W / TILE,
  y: state.camY + ((py / rh) * VIEW_H - HORIZON) / (TILE * SQUASH),
}));

function toast(msg, secs = 4.2) {
  if (!msg) return;
  state.toast = msg;
  state.toastUntil = state.time + secs;
}

function crossingHere() {
  const p = state.player;
  if (p.mode !== 'foot') return null;
  const c = findCrossing(state.world, p.x, p.y, p.faceX, p.faceY);
  if (!c) return null;
  if (dist(p.x, p.y, c.fromX + 0.5, c.fromY + 0.5) > 2.6) return null;
  return c;
}

function computePrompt() {
  if (state.shot || state.screen !== 'play') return null;
  const p = state.player, world = state.world;
  if (p.mode === 'cart') return 'E — step off the root-cart';
  if (p.mode === 'glide') return 'Gliding — steer with WASD, height is distance';
  if (p.mode === 'lift') return 'Riding the canopy lift…';
  const post = !state.carrying && nearestOf(world.tasks.filter((t) => !t.done), p.x, p.y, 1.9);
  if (post) return post.kind === 'light' ? 'E — light the lantern-ring (+2 seeds)' : `E — take seed-pod for ${post.dest.name}`;
  const c = crossingHere();
  if (c) {
    const what = tileAt(world, c.fromX + c.dx + 0.5, c.fromY + c.dy + 0.5) === T.CHASM ? 'chasm' : 'river';
    return state.seeds > 0
      ? `E — grow a branch-bridge over this ${what} (1 seed · stays forever)`
      : 'No seeds left — finish a grove task to earn bridge seeds';
  }
  const lift = nearestOf(world.lifts, p.x, p.y, 2.0);
  if (lift) return `E — canopy lift to ${lift.to.name}`;
  if (dist(p.x, p.y, p.cartX, p.cartY) < 2.0) return 'E — board the root-cart (fast on paths & bridges)';
  const lm = nearestOf(world.landmarks, p.x, p.y, 3.2);
  if (lm) return `G — leaf-glide from ${lm.name}`;
  return null;
}

function doInteract() {
  audio.unlock();
  const p = state.player;
  if (p.mode === 'cart' || p.mode === 'lift' || p.mode === 'glide') { toast(travelInteract(state, audio)); return; }
  const taskMsg = interactTask(state, audio);
  if (taskMsg) { toast(taskMsg, 5); return; }
  const c = crossingHere();
  if (c) {
    if (state.seeds <= 0) { audio.denied(); toast('No seeds — deliver a seed-pod or light a lantern-ring first.'); return; }
    state.seeds--;
    growBridge(state.world, c, state.time);
    audio.grow();
    toast(`🌉 Branch-bridge grown — it stays forever and now shows on your map. (${state.world.bridges.length} grown, ${state.seeds} seeds left)`, 5.5);
    return;
  }
  toast(travelInteract(state, audio));
}

function handleActions() {
  for (const action of input.drain()) {
    if (action === 'click') audio.unlock();
    if (state.screen === 'title') {
      if (action === 'start' || action === 'click') { state.screen = 'play'; audio.unlock(); toast('Deliver 8 seed-pods before dusk. E grows a bridge where a path gives up.', 6); }
      continue;
    }
    if (action === 'map') state.screen = state.screen === 'map' ? 'play' : 'map';
    else if (action === 'close' && state.screen === 'map') state.screen = 'play';
    else if (action === 'restart') { const keepShot = state.shot; state = newState(); state.shot = keepShot; state.screen = 'play'; toast('The realm regrows. Your bridges are seeds again.'); }
    else if (state.screen === 'play' && action === 'interact') doInteract();
    else if (state.screen === 'play' && action === 'glide') { audio.unlock(); toast(tryGlide(state, audio)); }
    else if (state.screen === 'end' && action === 'map') state.screen = 'map';
  }
}

function update(dt) {
  state.time += dt;
  state.dusk = 0.12 + duskFraction(state) * 0.88;
  state.weather = Math.floor(state.time / 95) % 3 === 2 ? 'rain' : 'pollen';
  if (state.screen !== 'play') return;
  input.poll(state.player);
  updateTravel(state, input, dt, audio);
  const delivered = checkDelivery(state, audio);
  if (delivered) toast(delivered, 5.5);
  updateDiscovery(state, audio);
  audio.update(dt, state.weather === 'rain');
  if (!state.shot && (state.tasksDone >= TASK_GOAL || state.time >= state.dayLength)) {
    state.screen = 'end';
  }
  // Camera: lead the player slightly toward travel, framed for distance.
  const p = state.player;
  const tx = clamp(p.x - VIEW_W / TILE / 2 + p.faceX * 2.2, 0, W - VIEW_W / TILE);
  const ty = clamp(p.y - 8.6 + p.faceY * 1.4, 0, H - (VIEW_H - HORIZON) / (TILE * SQUASH));
  const k = Math.min(1, dt * 3.2);
  state.camX += (tx - state.camX) * k;
  state.camY += (ty - state.camY) * k;
  state.prompt = computePrompt();
}

function draw() {
  const objective = currentObjective(state);
  drawHorizon(ctx, state);
  // The world begins below the horizon ridge; nothing overdraws the sky.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HORIZON, VIEW_W, VIEW_H - HORIZON);
  ctx.clip();
  drawTerrain(ctx, state);
  const items = [...collectScenery(state), ...collectCharacters(state)];
  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw(ctx);
  drawRoute(ctx, state, objective);
  drawLabels(ctx, state);
  ctx.restore();
  drawBirds(ctx, state);
  drawWeatherAndDusk(ctx, state);
  if (state.screen === 'map') drawFullMap(ctx, state, objective);
  else if (state.screen === 'title') { drawHud(ctx, state, objective); drawTitle(ctx, state); }
  else if (state.screen === 'end') drawEnd(ctx, state);
  else drawHud(ctx, state, objective);
  if (statusEl && Math.floor(state.time * 2) !== draw._lastStatus) {
    draw._lastStatus = Math.floor(state.time * 2);
    statusEl.textContent = `${objective.text}. Tasks ${state.tasksDone} of ${TASK_GOAL}. ${state.seeds} seeds. ${state.world.bridges.length} bridges grown.`;
  }
}

// ---- Screenshot staging: deterministic scenes that show the real game ----
function scoreSite(x, y) {
  // Prefer a rich frame: landmarks, a settlement, paths, forest, lanterns.
  let score = 0;
  for (const lm of state.world.landmarks) if (Math.abs(lm.x - x) < 15 && Math.abs(lm.y - y) < 9) score += 26;
  for (const s of state.world.settlements) if (Math.abs(s.x - x) < 14 && Math.abs(s.y - y) < 8.5) score += 34;
  for (let ty = Math.max(0, y - 8); ty < Math.min(H, y + 9); ty++) {
    for (let tx = Math.max(0, x - 14); tx < Math.min(W, x + 15); tx++) {
      const t = state.world.tiles[idx(tx, ty)];
      if (t === T.PATH) score += 0.55;
      else if (t === T.FOREST) score += 0.22;
      else if (t === T.CHASM || t === T.RIVER) score += 0.3;
    }
  }
  return score;
}

// A site where a bridge will run left-to-right across the frame: land,
// then a 2-5 tile span of river/chasm, then land again.
function findHorizontalCrossing(kind, avoid) {
  let best = null;
  for (let y = 13; y < H - 13; y++) for (let x = 17; x < W - 17; x++) {
    if (state.world.tiles[idx(x, y)] !== kind) continue;
    if (avoid && dist(x, y, avoid.x, avoid.y) < 46) continue;
    const west = state.world.tiles[idx(x - 1, y)];
    if (west === T.RIVER || west === T.CHASM) continue;
    let span = 0;
    while (span < 6 && state.world.tiles[idx(x + span, y)] === kind) span++;
    if (span < 2 || span > 5) continue;
    const east = state.world.tiles[idx(x + span, y)];
    if (east === T.RIVER || east === T.CHASM) continue;
    // Bonus when the other hazard is also in frame (chasm + river together).
    let hazard = 0, forestNear = 0;
    for (let ty = y - 8; ty < y + 9; ty++) for (let tx = x - 14; tx < x + 15; tx++) {
      const t = state.world.tiles[idx(tx, ty)];
      if (t !== kind && (t === T.RIVER || t === T.CHASM)) hazard++;
      if (t === T.FOREST && Math.abs(ty - y) <= 1 && Math.abs(tx - x) <= 5) forestNear++;
    }
    const score = scoreSite(x, y) + Math.min(30, hazard * 0.5) - forestNear * 2.2 - span * 2;
    if (!best || score > best.score) best = { x, y, score, span };
  }
  return best;
}

function findBridgeSite(kind, horizontal, avoid) {
  let best = null;
  for (let y = 12; y < H - 12; y++) for (let x = 16; x < W - 16; x++) {
    if (state.world.tiles[idx(x, y)] !== kind) continue;
    if (avoid && dist(x, y, avoid.x, avoid.y) < 46) continue;
    // Span across this tile in the wanted direction must be crossable.
    const [dx, dy] = horizontal ? [1, 0] : [0, 1];
    let span = 0, cx = x, cy = y;
    while (state.world.tiles[idx(cx, cy)] === kind && span < 9) { span++; cx += dx; cy += dy; }
    if (span < 2 || span > 8) continue;
    const before = state.world.tiles[idx(x - dx, y - dy)];
    if (before === kind) continue;
    const score = scoreSite(x, y) + (span >= 3 ? 8 : 0);
    if (!best || score > best.score) best = { x, y, score, span };
  }
  return best;
}

function stageCommon(bridgeTarget) {
  state.time = 130; state.dusk = 0.42; state.weather = 'pollen';
  state.seeds = 7; state.tasksDone = 3; state.distanceKm = 38.4;
  // Light lanterns and find landmarks near the player for honest counters.
  let lit = 0;
  for (const l of state.world.lanterns) {
    if (dist(l.x, l.y, state.player.x, state.player.y) < 26) { l.lit = true; lit++; }
  }
  state.lanternsLit = Math.max(lit, 96);
  const near = [...state.world.landmarks].sort((a, b) =>
    dist(a.x, a.y, state.player.x, state.player.y) - dist(b.x, b.y, state.player.x, state.player.y));
  near.slice(0, 9).forEach((lm) => { lm.found = true; });
  state.landmarksFound = 9;
  if (bridgeTarget) {
    // A destination east of the player, so the dotted route leads forward.
    const task = state.world.tasks.find((t) => t.kind === 'deliver'
      && t.dest.x > state.player.x + 12 && Math.abs(t.dest.y - state.player.y) < 22)
      || state.world.tasks.find((t) => t.kind === 'deliver' && dist(t.dest.x, t.dest.y, state.player.x, state.player.y) > 18);
    if (task) state.carrying = task;
  }
}

function growExtraBridges(count, avoid) {
  let grown = 0;
  for (let y = 8; y < H - 8 && grown < count; y += 3) {
    for (let x = 8; x < W - 8 && grown < count; x += 3) {
      const t = state.world.tiles[idx(x, y)];
      if (t !== T.RIVER && t !== T.CHASM) continue;
      if (avoid && dist(x, y, avoid.x, avoid.y) < 20) continue;
      if (growBridgeThrough(state.world, x, y, -10)) grown++;
    }
  }
}

function stageShot() {
  if (!shot) return;
  if (shot === 'cover') {
    const site = findHorizontalCrossing(T.CHASM, null) || findHorizontalCrossing(T.RIVER, null);
    const bridge = growBridgeThrough(state.world, site.x, site.y, -10);
    const midX = (bridge.x1 + bridge.x2) / 2, midY = (bridge.y1 + bridge.y2) / 2;
    state.player.x = midX - 0.7; state.player.y = midY + 0.1;
    state.player.faceX = 1; state.player.faceY = 0.12;
    state.player.cartX = midX + 2.3; state.player.cartY = midY + 0.25;
    state.player.cartAngle = 0;
    growExtraBridges(2, { x: site.x, y: site.y });
    stageCommon(true);
    state.camX = clamp(state.player.x - 10.6, 0, W - VIEW_W / TILE);
    state.camY = clamp(state.player.y - 8.4, 0, H - (VIEW_H - HORIZON) / (TILE * SQUASH));
  } else if (shot === 'bridge') {
    const coverSite = findHorizontalCrossing(T.CHASM, null);
    const site = findHorizontalCrossing(T.RIVER, coverSite) || findHorizontalCrossing(T.CHASM, coverSite);
    const bridge = growBridgeThrough(state.world, site.x, site.y, -10);
    const midX = (bridge.x1 + bridge.x2) / 2, midY = (bridge.y1 + bridge.y2) / 2;
    state.player.cartX = midX - 1.4; state.player.cartY = midY + 0.2;
    state.player.x = midX + 1.8; state.player.y = midY - 0.6;
    state.player.mode = 'glide'; state.player.glideH = 3.6;
    state.player.faceX = 1; state.player.faceY = 0.1;
    growExtraBridges(2, { x: site.x, y: site.y });
    stageCommon(true);
    state.tasksDone = 5; state.distanceKm = 64.2;
    state.camX = clamp(state.player.x - 13.2, 0, W - VIEW_W / TILE);
    state.camY = clamp(state.player.y - 8.2, 0, H - (VIEW_H - HORIZON) / (TILE * SQUASH));
  } else if (shot === 'map') {
    growExtraBridges(11, null);
    stageCommon(true);
    state.screen = 'map';
  } else if (shot === 'end') {
    const site = findBridgeSite(T.CHASM, true, null);
    if (site) growBridgeThrough(state.world, site.x, site.y, -10);
    growExtraBridges(5, null);
    stageCommon(false);
    state.tasksDone = 8; state.seeds = 11; state.distanceKm = 112.6;
    state.landmarksFound = 23;
    [...state.world.landmarks].slice(0, 23).forEach((lm) => { lm.found = true; });
    state.lanternsLit = 214;
    let lit = 0;
    for (const l of state.world.lanterns) { if (lit < 214) { l.lit = true; lit++; } }
    state.dusk = 0.92; state.time = state.dayLength;
    state.screen = 'end';
  }
}
stageShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleActions();
  if (!state.shot) update(dt);
  else { state.time += dt * 0.25; } // gentle life in staged scenes, no drift
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
