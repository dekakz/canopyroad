// World generation: a 180x100-tile giant-tree canopy realm. Each tile is
// 0.4 km, so the world is exactly 72 x 40 = 2,880 km². Rivers and chasms
// carve it into groves; paths stop at their edges, so the only crossings are
// the branch-bridges the player grows (plus glider and canopy lifts).
// Exact counts: 72 named landmarks, 480 route lanterns, 144 grove task
// posts, 24 settlements.

import { makeRng, makeNoise, hash2, clamp, dist } from './seeded-random-and-noise.js';

export const W = 180, H = 100, TILE_KM = 0.4;
export const T = { MEADOW: 0, FOREST: 1, PATH: 2, RIVER: 3, CHASM: 4, VILLAGE: 5, ROCK: 6 };
export const idx = (x, y) => y * W + x;
export const inWorld = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

const LM_FIRST = ['Elder', 'Amber', 'Hollow', 'Singing', 'Lantern', 'Moss', 'Ember', 'Velvet', 'Thorn', 'Gilded', 'Quiet', 'Storm', 'Honey', 'Fern', 'Cinder', 'Willow', 'Owl', 'Bramble', 'Saffron', 'Mist', 'Copper', 'Juniper', 'Rowan', 'Alder'];
const LM_KIND = [
  ['giant-tree', 'Mother-Tree'], ['falls', 'Falls'], ['stone-ring', 'Stone Ring'],
  ['sky-spire', 'Sky-Spire'], ['ruin', 'Ruin'], ['giant-tree', 'Canopy Crown'],
];
const TOWN_FIRST = ['Fern', 'Amber', 'Moss', 'Lantern', 'Honey', 'Willow', 'Owl', 'Bramble', 'Juniper', 'Rowan', 'Alder', 'Ember', 'Velvet', 'Thorn', 'Quiet', 'Saffron', 'Mist', 'Copper', 'Gilded', 'Hollow', 'Singing', 'Storm', 'Cinder', 'Elder'];
const TOWN_LAST = ['hollow', 'reach', 'grove', 'rest', 'ford', 'spire', 'shade', 'wick', 'mere', 'fall', 'haven', 'brook'];
const NPC_NAMES = ['Wren', 'Sorrel', 'Bram', 'Tansy', 'Odo', 'Linnet', 'Clover', 'Fen', 'Marigold', 'Ash', 'Briar', 'Pip'];
const NPC_LINES = [
  'Grow a bridge where the path gives up. The map remembers.',
  'Seeds are earned, bridges are forever. Spend wisely.',
  'The cart flies on paths and bridges, crawls in the deep forest.',
  'Glide from a sky-spire — the whole grove opens below you.',
  'Lanterns mark the old routes. Light them as you pass.',
  'Eight deliveries before dusk and the grove sings your name.',
];

export function generateWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const elevN = makeNoise(seed + 101, 16);
  const forestN = makeNoise(seed + 202, 9);
  const tiles = new Uint8Array(W * H);
  const elev = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = elevN(x, y) * 0.65 + elevN(x * 2.3, y * 2.3) * 0.35;
    elev[idx(x, y)] = e;
    const f = forestN(x, y);
    tiles[idx(x, y)] = e > 0.86 ? T.ROCK : f > 0.52 ? T.FOREST : T.MEADOW;
  }

  // Settlements first, on a jittered 6x4 lattice, so every grove has a home.
  const settlements = [];
  for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 6; gx++) {
    const x = Math.round(14 + gx * 30 + (rng() - 0.5) * 12);
    const y = Math.round(12 + gy * 25 + (rng() - 0.5) * 10);
    const name = TOWN_FIRST[settlements.length % 24] + TOWN_LAST[Math.floor(rng() * TOWN_LAST.length)];
    settlements.push({ x, y, name, houses: [], npcs: [], animals: [] });
  }
  for (const s of settlements) {
    const nH = 5 + Math.floor(rng() * 4);
    for (let i = 0; i < nH; i++) {
      const a = (i / nH) * Math.PI * 2 + rng() * 0.5, r = 2.2 + rng() * 1.8;
      s.houses.push({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r * 0.8, hue: rng(), big: rng() < 0.3 });
    }
    for (let i = 0; i < 3; i++) s.npcs.push({
      x: s.x + (rng() - 0.5) * 5, y: s.y + (rng() - 0.5) * 4,
      name: NPC_NAMES[Math.floor(rng() * NPC_NAMES.length)],
      line: NPC_LINES[Math.floor(rng() * NPC_LINES.length)], hue: rng(), phase: rng() * 9,
    });
    for (let i = 0; i < 3; i++) s.animals.push({
      x: s.x + (rng() - 0.5) * 7, y: s.y + (rng() - 0.5) * 5,
      kind: ['goat', 'deer', 'fox'][Math.floor(rng() * 3)], phase: rng() * 9,
    });
  }

  // Rivers: three meandering north-south waterways, 2 tiles wide.
  const carve = (kind, count, horizontal) => {
    for (let c = 0; c < count; c++) {
      let p = (c + 0.5) * ((horizontal ? H : W) / count) + (rng() - 0.5) * 14;
      const drift = makeNoise(seed + 300 + c * 17 + (horizontal ? 500 : 0), 22);
      const len = horizontal ? W : H;
      for (let i = 0; i < len; i++) {
        p += (drift(i, c * 40) - 0.5) * 1.15;
        p = clamp(p, 6, (horizontal ? H : W) - 7);
        for (let wdt = 0; wdt < 2; wdt++) {
          const x = horizontal ? i : Math.round(p) + wdt;
          const y = horizontal ? Math.round(p) + wdt : i;
          if (inWorld(x, y)) tiles[idx(x, y)] = kind;
        }
      }
    }
  };
  carve(T.RIVER, 3, false);
  carve(T.CHASM, 2, true);
  carve(T.CHASM, 1, false);

  // Clear settlement ground (a village never sits in a chasm).
  for (const s of settlements) {
    for (let y = s.y - 3; y <= s.y + 3; y++) for (let x = s.x - 4; x <= s.x + 4; x++) {
      if (!inWorld(x, y)) continue;
      if (dist(x, y, s.x, s.y) < 3.6) tiles[idx(x, y)] = T.VILLAGE;
      else if (tiles[idx(x, y)] === T.RIVER || tiles[idx(x, y)] === T.CHASM) tiles[idx(x, y)] = T.MEADOW;
    }
  }

  // Paths: chain settlements west-to-east per row, link rows, and spur to
  // landmarks later. A path never crosses river/chasm — it stops at the
  // edge and resumes beyond, marking exactly where a bridge belongs.
  const pathTiles = [];
  const layPath = (ax, ay, bx, by) => {
    let x = ax, y = ay, guard = 0;
    while ((x !== bx || y !== by) && guard++ < 600) {
      if (inWorld(x, y)) {
        const t = tiles[idx(x, y)];
        if (t !== T.RIVER && t !== T.CHASM && t !== T.VILLAGE) {
          if (t !== T.PATH) pathTiles.push([x, y]);
          tiles[idx(x, y)] = T.PATH;
        }
      }
      const dx = bx - x, dy = by - y;
      if (Math.abs(dx) > Math.abs(dy) || dy === 0) x += Math.sign(dx); else y += Math.sign(dy);
      if (rng() < 0.12 && Math.abs(dy) > 2) y += Math.sign(dy); // gentle wander
    }
  };
  const byRow = [0, 1, 2, 3].map((r) => settlements.slice(r * 6, r * 6 + 6).sort((a, b) => a.x - b.x));
  for (const row of byRow) for (let i = 0; i + 1 < row.length; i++) layPath(row[i].x, row[i].y, row[i + 1].x, row[i + 1].y);
  for (let c = 0; c < 6; c++) for (let r = 0; r + 1 < 4; r++) layPath(byRow[r][c].x, byRow[r][c].y, byRow[r + 1][c].x, byRow[r + 1][c].y);

  // 72 named landmarks, spaced across the realm, on solid ground.
  const landmarks = [];
  let guard = 0;
  while (landmarks.length < 72 && guard++ < 20000) {
    const x = 3 + Math.floor(rng() * (W - 6)), y = 3 + Math.floor(rng() * (H - 6));
    const t = tiles[idx(x, y)];
    if (t === T.RIVER || t === T.CHASM || t === T.VILLAGE) continue;
    if (landmarks.some((l) => dist(l.x, l.y, x, y) < 9)) continue;
    const [kind, suffix] = LM_KIND[landmarks.length % LM_KIND.length];
    // Qualifier by ring of 24 keeps all 72 landmark names unique.
    const qualifier = ['', 'Old ', 'High '][Math.floor(landmarks.length / 24)] || '';
    landmarks.push({
      x, y, kind, found: false,
      name: `${qualifier}${LM_FIRST[landmarks.length % 24]} ${suffix}`,
      scale: 0.9 + rng() * 0.7, hue: rng(),
    });
  }
  // Spur paths from each landmark to its nearest settlement.
  for (const l of landmarks) {
    let best = settlements[0], bd = 1e9;
    for (const s of settlements) { const d = dist(l.x, l.y, s.x, s.y); if (d < bd) { bd = d; best = s; } }
    layPath(l.x, l.y, best.x, best.y);
  }

  // 480 route lanterns, evenly sampled along every path tile.
  const lanterns = [];
  const seenPath = [...new Map(pathTiles.map(([x, y]) => [idx(x, y), [x, y]])).values()];
  for (let i = 0; i < 480; i++) {
    const [x, y] = seenPath[Math.floor((i / 480) * seenPath.length) % seenPath.length];
    lanterns.push({ x: x + 0.5 + (hash2(x, y, seed) - 0.5) * 0.5, y: y + 0.5 + (hash2(y, x, seed) - 0.5) * 0.5, lit: false, phase: hash2(x, y, seed + 9) * 9 });
  }

  // 144 grove task posts along paths: deliver a seed-pod, or light a lantern-ring.
  const tasks = [];
  for (let i = 0; i < 144; i++) {
    const [x, y] = seenPath[Math.floor(((i + 0.5) / 144) * seenPath.length) % seenPath.length];
    let home = settlements[0], bd = 1e9;
    for (const s of settlements) { const d = dist(x, y, s.x, s.y); if (d < bd) { bd = d; home = s; } }
    let dest = settlements[Math.floor(rng() * 24)];
    if (dest === home) dest = settlements[(settlements.indexOf(home) + 7) % 24];
    tasks.push({
      x: x + 0.5, y: y + 0.5, done: false,
      kind: i % 3 === 2 ? 'light' : 'deliver', dest,
      label: i % 3 === 2 ? 'Light the lantern-ring' : `Deliver seed-pod to ${dest.name}`,
    });
  }

  // Canopy lift platforms: one per settlement, riding to the next settlement.
  const lifts = settlements.map((s, i) => ({ x: s.x + 3.4, y: s.y - 2.6, from: s, to: settlements[(i + 1) % 24] }));

  return {
    seed, tiles, elev, settlements, landmarks, lanterns, tasks, lifts,
    bridges: [],           // {x1,y1,x2,y2,tiles:[[x,y]..],born}
    bridgeTiles: new Set(),
  };
}

export function tileAt(world, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (!inWorld(tx, ty)) return T.ROCK;
  return world.tiles[idx(tx, ty)];
}

export function isBlocked(world, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (!inWorld(tx, ty)) return true;
  if (world.bridgeTiles.has(idx(tx, ty))) return false;
  const t = world.tiles[idx(tx, ty)];
  return t === T.RIVER || t === T.CHASM;
}

export function nearestOf(list, x, y, maxD) {
  let best = null, bd = maxD;
  for (const o of list) { const d = dist(o.x, o.y, x, y); if (d < bd) { bd = d; best = o; } }
  return best;
}
