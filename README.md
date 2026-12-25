# CANOPYROAD — every branch-bridge you grow stays forever and rewires the map: 2,880 km², 72 named landmarks, 480 route lanterns, 144 grove tasks, 24 settlements, 5 ways to travel

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/dekakz/canopyroad/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/dekakz/canopyroad/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A complete open world in a giant-tree canopy realm. Paths stop at every river and chasm — the only crossings are the living branch-bridges **you** grow with earned seeds. Grown bridges stay forever, appear on the minimap and full map, carry your root-cart, and rewire which routes are short. Choosing which crossings to grow is the game.

## World (exact counts, generated from `?seed=`)

- **2,880 km²** — 180×100 tiles at 0.4 km each (72×40 km), seeded procedural terrain: meadow, deep forest, rock heights, 3 rivers, 3 chasms
- **72 named landmarks** — mother-trees, falls, stone rings, sky-spires and ruins (e.g. Elder Mother-Tree), discovered by reaching them
- **480 route lanterns** along the path network, lighting as you pass
- **144 grove task posts** — deliver a seed-pod to a named settlement, or light a lantern-ring
- **24 settlements** with round canopy huts, named NPCs who give route advice, goats, deer and foxes
- Day/dusk cycle with a dusk deadline, pollen drift and rain weather, birds, WebAudio birdsong / creaking wood / chimes — no external assets, plain canvas 2D

## Systems

- **Grow branch-bridges (E at a river/chasm edge, 1 seed):** the bridge grows across, persists all run, shows on both maps, and is cart-crossable. Seeds are limited and earned from tasks (+3 delivery, +2 lantern-ring, +1 landmark), so route-planning matters.
- **5 ways to travel:** on foot (Shift sprint), root-cart (fast on paths and your bridges, slow in deep forest), leaf-glider (G from a bridge, landmark or rock — height is distance), canopy lift platforms between settlements, and your grown bridges.
- **Goal:** complete 8 grove tasks before dusk; scored end screen (tasks, bridges grown, landmarks, lanterns, distance, grade S–D).
- **Maps that match the world:** minimap plus a full map (M) drawn tile-for-tile from the same world data, with grown bridges in gold, dotted route, settlement and landmark names.

## Controls

WASD / arrows / click-to-walk · Shift sprint · **E** grow bridge / board cart / ride lift / talk / take task · **G** leaf-glide · **M** full map · **R** restart · Enter start. `?seed=N` regrows the realm; `?shot=cover|map|bridge|end&seed=1` stages deterministic screenshot scenes.

## Run

```sh
node serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in bundle + dossier.json
```

Static `game/` folder, no network, no build step.

## Structure (`game/src/`, one job per file)

| File | Job |
|---|---|
| `seeded-random-and-noise.js` | Seeded RNG, tile hashes, value noise |
| `worldgen-giant-trees-landmarks.js` | 180×100 world, rivers/chasms, paths, 72 landmarks, 480 lanterns, 144 tasks, 24 settlements |
| `grow-branch-bridge-system.js` | The mechanic: find a crossing, grow a permanent bridge |
| `route-lanterns-and-grove-tasks.js` | Tasks, deliveries, lantern/landmark discovery, scoring |
| `player-cart-glider-travel.js` | Foot / cart / glider / lift movement with weight |
| `render-canopy-horizon-terrain.js` | Horizon, terrain, bridges, lanterns, scenery, labels, route |
| `render-character-cart-npcs.js` | Roadgrower, root-cart, NPCs, animals, birds |
| `hud-minimap-task-banner.js` | Task banner, seed pouch, dusk clock, minimap |
| `full-map-screen.js` | Tile-true full map, title and scored end screens |
| `audio-synth-birdsong-wood.js` | WebAudio birdsong, creaking wood, chimes |
| `input-keyboard-mouse.js` | Keyboard + click-to-walk |
| `main-loop-screens.js` | Game state, loop, E-action priority, screenshot staging |
