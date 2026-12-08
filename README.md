# Sakura Pitch: Striker League

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gonewiththesakura-creator/sakura-pitch-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gonewiththesakura-creator/sakura-pitch-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Sakura Pitch: Striker League** is an original offline desktop browser 5v5 arcade-tactical soccer game built with pure static HTML5 Canvas, CSS, ES modules, and Web Audio synthesis — zero external assets, zero build tools, and zero network requests.

Take control of **Sakura United** (crimson & pearl) against **Cobalt Athletic** (navy & gold) beneath twilight stadium floodlights and drifting sakura petals. Shape passing triangles, thread lobbed through-balls into space, press with timed slide tackles, manage player stamina, and bend rising strikes past diving goalkeepers.

## Controls

| Action | Input |
| --- | --- |
| Move | `WASD` or `Arrow Keys` |
| Aim | Mouse Cursor |
| Shoot (hold to charge power & loft) | `Left Click` or `Space` |
| Ground Pass / Switch Player (off-ball) | `Right Click` or `E` |
| Lobbed Through-Ball | `F` or `Middle Click` |
| Sprint | `Shift` |
| Cycle Active Defender | `Q` |
| Pause / Rematch | `P` / `R` |

## Run Locally

Serve `game/` with Node.js 22+:

```bash
node serve.ts
```

Then open `http://localhost:8080` in a desktop browser.

## Build Dossier

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Architecture

- `game/index.html` & `game/styles.css` — Broadcast HUD, tactical radar, overlays, and responsive canvas frame.
- `game/src/constants.js` — Pitch geometry, physics tuning, kit palettes, and original squad rosters.
- `game/src/engine.js` — Full 3D ball physics (`x, y, z`, curl, bounce, post collisions), stamina, tackling, and match state machine.
- `game/src/tactics.js` — Role-based formations, attacking runs, defensive pressing, and diving goalkeeper AI.
- `game/src/renderer.js` — Twilight stadium stands, animated cheering crowd, mowed turf stripes, 3D-perspective goals with rippling nets, dynamic ball shadows, and tactical minimap.
- `game/src/audio.js` — Web Audio procedural sound effects (whistles, kicks, post clangs, crowd roars).
- `game/src/input.js` — Keyboard and mouse aim/charge/pass input controller.
- `game/src/shots.js` — Deterministic `?shot=...` match scene snapshots for verification.
- `game/src/app.js` — Main loop, broadcast scoreboard synchronization, and overlay flow.

Built for [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600).
