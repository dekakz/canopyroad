// THE mechanic: press E at a chasm or river edge and a living branch-bridge
// grows across it. Grown bridges stay forever — they persist for the whole
// run, appear on the minimap and full map, carry the root-cart, and rewire
// which routes are short. Seeds are limited and earned from grove tasks, so
// choosing WHICH crossings to grow is the route-planning game.

import { T, W, H, idx, inWorld, tileAt } from './worldgen-giant-trees-landmarks.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// Look from (x,y) along each direction for a span of river/chasm (1..9 tiles)
// with solid ground beyond. Prefer the facing direction, then shortest span.
export function findCrossing(world, x, y, faceX, faceY) {
  let best = null;
  for (const [dx, dy] of DIRS) {
    let span = 0, cx = Math.floor(x), cy = Math.floor(y);
    // Step to the edge first (the player may stand a tile back from it).
    for (let s = 0; s < 3; s++) {
      const t = tileAt(world, cx + dx + 0.5, cy + dy + 0.5);
      if (t === T.RIVER || t === T.CHASM) break;
      cx += dx; cy += dy;
    }
    const startX = cx, startY = cy;
    while (span < 10) {
      const nx = cx + dx, ny = cy + dy;
      if (!inWorld(nx, ny)) break;
      const t = world.tiles[idx(nx, ny)];
      if (t === T.RIVER || t === T.CHASM) {
        if (world.bridgeTiles.has(idx(nx, ny))) { span = 99; break; }
        span++; cx = nx; cy = ny;
      } else break;
    }
    if (span < 1 || span > 9) continue;
    const landX = cx + dx, landY = cy + dy;
    if (!inWorld(landX, landY)) continue;
    const facing = dx * faceX + dy * faceY;
    const score = span * 2 - facing * 3;
    if (!best || score < best.score) {
      best = { score, dx, dy, span, fromX: startX, fromY: startY, toX: landX, toY: landY };
    }
  }
  return best;
}

// Grow the bridge: mark every spanned tile (plus a one-tile root apron on
// each bank) as bridge, forever. Returns the bridge record.
export function growBridge(world, crossing, now) {
  const tiles = [];
  let x = crossing.fromX, y = crossing.fromY;
  const steps = crossing.span + 2;
  for (let i = 0; i <= steps; i++) {
    if (inWorld(x, y)) {
      world.bridgeTiles.add(idx(x, y));
      tiles.push([x, y]);
    }
    x += crossing.dx; y += crossing.dy;
  }
  const bridge = {
    x1: crossing.fromX + 0.5, y1: crossing.fromY + 0.5,
    x2: crossing.toX + 0.5, y2: crossing.toY + 0.5,
    tiles, born: now, span: crossing.span,
  };
  world.bridges.push(bridge);
  return bridge;
}

// Grow straight across a blocked tile (used to stage screenshot scenes and
// the opening grove): find the crossing through (x,y) and grow it.
export function growBridgeThrough(world, x, y, now) {
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    // Walk back to the near bank, then reuse findCrossing facing across.
    let bx = Math.floor(x), by = Math.floor(y), guard = 0;
    while (guard++ < 10) {
      const t = tileAt(world, bx - dx + 0.5, by - dy + 0.5);
      if (t !== T.RIVER && t !== T.CHASM) break;
      bx -= dx; by -= dy;
    }
    const c = findCrossing(world, bx + 0.5, by + 0.5, dx, dy);
    if (c && c.dx === dx && c.dy === dy) return growBridge(world, c, now);
  }
  return null;
}

export function bridgeCount(world) { return world.bridges.length; }
export { W, H };
