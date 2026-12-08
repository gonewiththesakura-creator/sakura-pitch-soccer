# Sakura Pitch: Striker League

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gonewiththesakura-creator/sakura-pitch-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gonewiththesakura-creator/sakura-pitch-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Sakura Pitch: Striker League** is an original offline desktop browser 5v5 arcade-tactical soccer game built with pure static HTML5 Canvas, CSS, ES modules, and Web Audio synthesis — zero external assets, zero build tools, and zero network requests.

Choose from 6 original clubs, pick your tactical formation (`1-2-1 Diamond`, `1-1-2 Blitz`, `2-1-1 Counter`, `1-3-0 High Press`), adjust match length and AI difficulty, and battle beneath twilight stadium floodlights and 4-sided cheering stands. Toggle live pressing stances (`T`), thread curved passes, time shots inside the gold sweet spot for rising top-corner volleys, navigate set pieces and stoppage time, and settle ties in a playable 5-kick penalty shootout.

## Controls

| Action | Input |
| --- | --- |
| Move | `WASD` or `Arrow Keys` |
| Aim | Mouse Cursor |
| Shoot (release in Gold Zone for top-corner loft) | `Left Click` or `Space` |
| Ground Pass / Switch Player (off-ball) | `Right Click` or `E` |
| Lobbed Through-Ball | `F` or `Middle Click` |
| Cycle Pressing Stance (`Balanced / High Press / Low Block`) | `T` |
| Slide Tackle (when defending) | `Space` or `Left Click` |
| Sprint / Cycle Defender | `Shift` / `Q` |
| Pause / Rematch / Mute | `P` / `R` / `M` |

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

- `game/index.html` & `game/styles.css` — Broadcast scoreboard, pre-match club/formation setup, gold-zone shot meter, penalty shootout HUD, and Full-Time MOTM + `xG` summary.
- `game/src/constants.js` — Pitch geometry, physics constants, difficulty presets, and seeded RNG.
- `game/src/formations.js` — 6 original clubs with custom SVG crests, 4 tactical formations, and pressing stance modifiers.
- `game/src/setpieces.js` — Throw-ins, corners, goal kicks, reckless-tackle yellow cards + free kicks, stoppage time, and 5-kick penalty shootout tiebreaker.
- `game/src/effects.js` — 4-sided stands & crowd wave/scarves/camera flashes, corner floodlight volumetric cones, rippling goal-net mesh, curved `passArc` & rising `shotRibbon` trails, and 2-second Instant Replay buffer.
- `game/src/engine.js` — Core 3D ball physics (`x, y, z`, curl, bounce, post collisions), gold-zone shots, `xG` & Man of the Match scoring, and match state loop.
- `game/src/tactics.js` — Formation- and stance-aware AI movement, pressing traps, and diving goalkeeper AI.
- `game/src/renderer.js` — Articulated 2.5D players, diving goalkeeper gloves, altitude-separated ball & shadow rendering, and tactical radar minimap.
- `game/src/audio.js` — Web Audio procedural sound effects (whistles, kicks, post clangs, crowd roars).
- `game/src/input.js` — Keyboard, mouse aim/charge, and tactical hotkey controller.
- `game/src/shots.js` — Deterministic `?shot=...` match scene snapshots for verification.
- `game/src/app.js` — Main loop, setup screen bindings, and broadcast HUD synchronization.

Built for [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600).
