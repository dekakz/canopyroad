// Grove tasks and discovery: 144 task posts (deliver a seed-pod to a named
// settlement, or light a lantern-ring), 480 route lanterns that light as
// you pass, 72 landmarks discovered by reaching them. Tasks pay seeds —
// the currency that grows bridges — so work and route-building feed each
// other. Deliver 8 before dusk to win the day.

import { dist, clamp } from './seeded-random-and-noise.js';
import { nearestOf } from './worldgen-giant-trees-landmarks.js';

export const TASK_GOAL = 8;

export function currentObjective(state) {
  const p = state.player;
  if (state.carrying) {
    return { x: state.carrying.dest.x, y: state.carrying.dest.y, text: `Deliver the seed-pod to ${state.carrying.dest.name}` };
  }
  const post = nearestOf(state.world.tasks.filter((t) => !t.done), p.x, p.y, 1e9);
  if (post) return { x: post.x, y: post.y, text: post.label, post };
  return { x: p.x, y: p.y, text: 'Every grove task is done — the canopy is yours' };
}

// E near a task post: pick up a pod, or light the ring on the spot.
export function interactTask(state, audio) {
  const p = state.player;
  if (state.carrying) return null;
  const post = nearestOf(state.world.tasks.filter((t) => !t.done), p.x, p.y, 1.9);
  if (!post) return null;
  if (post.kind === 'light') {
    post.done = true;
    state.tasksDone++;
    state.seeds += 2;
    let lit = 0;
    for (const l of state.world.lanterns) if (dist(l.x, l.y, post.x, post.y) < 7 && !l.lit) { l.lit = true; lit++; }
    state.lanternsLit += lit;
    audio.chime();
    return `Lantern-ring lit (${lit} lanterns) · +2 seeds · task ${state.tasksDone}/${TASK_GOAL}`;
  }
  state.carrying = post;
  audio.pickup();
  return `Seed-pod taken — carry it to ${post.dest.name}. Grow a bridge if the way is cut.`;
}

// Arriving at the destination settlement with a pod completes the delivery.
export function checkDelivery(state, audio) {
  if (!state.carrying) return null;
  const d = state.carrying.dest;
  if (dist(state.player.x, state.player.y, d.x, d.y) > 3.4) return null;
  state.carrying.done = true;
  state.carrying = null;
  state.tasksDone++;
  state.seeds += 3;
  audio.chime();
  return `Delivered to ${d.name} · +3 seeds · task ${state.tasksDone}/${TASK_GOAL}`;
}

// Lanterns light as you pass; landmarks are discovered by reaching them.
export function updateDiscovery(state, audio) {
  const p = state.player;
  for (const l of state.world.lanterns) {
    if (!l.lit && Math.abs(l.x - p.x) < 2.6 && Math.abs(l.y - p.y) < 2.6 && dist(l.x, l.y, p.x, p.y) < 2.6) {
      l.lit = true; state.lanternsLit++;
    }
  }
  for (const lm of state.world.landmarks) {
    if (!lm.found && dist(lm.x, lm.y, p.x, p.y) < 4.2) {
      lm.found = true;
      state.landmarksFound++;
      state.seeds += 1;
      audio.discover();
      state.toast = `Discovered ${lm.name} · +1 seed (${state.landmarksFound}/72 landmarks)`;
      state.toastUntil = state.time + 4;
    }
  }
}

export function gradeFor(state) {
  const score = state.tasksDone * 100 + state.landmarksFound * 25 + state.lanternsLit * 2
    + state.world.bridges.length * 60 + Math.round(state.distanceKm * 4);
  const grade = score >= 1600 ? 'S — Canopy Legend' : score >= 1150 ? 'A — Roadgrower'
    : score >= 800 ? 'B — Grove Runner' : score >= 450 ? 'C — Pathwalker' : 'D — Seedling';
  return { score, grade, won: state.tasksDone >= TASK_GOAL };
}

export function duskFraction(state) {
  return clamp(state.time / state.dayLength, 0, 1);
}
