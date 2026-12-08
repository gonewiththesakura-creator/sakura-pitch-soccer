# Sakura Pitch: Striker League

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gonewiththesakura-creator/sakura-pitch-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gonewiththesakura-creator/sakura-pitch-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Sakura Pitch: Striker League** is an original offline desktop browser 5v5 arcade-tactical soccer game built with pure static HTML5 Canvas, CSS, ES modules, and Web Audio synthesis — zero external assets, zero build tools, and zero network requests.

Play inside a TV-broadcast 2.5D perspective stadium featuring 3D goal cages with dynamic rippling nets, sideline dugouts with animated bench silhouettes, 4-sided cheering stands, and 3 match atmospheres (**Twilight Floodlights**, **Monsoon Night Rain**, **Golden Sunset Final**). Choose from 6 original clubs, pick 1 of 4 formations (`1-2-1 Diamond`, `1-1-2 Blitz`, `2-1-1 Counter`, `1-3-0 High Press`), enter a **Quick Match** or **3-Round Striker Cup (QF → SF → Final)**, and settle ties in a playable 5-kick **Penalty Shootout**.

## Controls

| Action | Input |
| --- | --- |
| Move | `WASD` or `Arrow Keys` |
| Aim | Mouse Cursor (perspective-mapped) |
| Shoot (release in Gold Zone for rising top-corner curler) | `Left Click` or `Space` |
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

- `game/index.html` & `game/styles.css` — Broadcast scoreboard with attacking momentum sparkbar, Cup/Atmosphere setup screen, gold-zone shot meter, live commentary ticker, and Full-Time Cup bracket + MOTM summary.
- `game/src/constants.js` — Pitch geometry, wet/dry turf physics, difficulty presets, and seeded RNG.
- `game/src/formations.js` — 6 original clubs with custom SVG crests, 4 formations, pressing stances, atmosphere palettes, and 3-round Cup tournament builder.
- `game/src/setpieces.js` — Throw-ins, corners, goal kicks, reckless-tackle yellow cards + free kicks, stoppage time, and 5-kick penalty shootout tiebreaker.
- `game/src/effects.js` — 2.5D TV perspective projection/unprojection, 4-sided stands & dugouts, rain streaks & turf splashes, floodlight cones, 3D goal net ripple, curved `passArc` & rising `shotRibbon` trails, and Instant Replay buffer.
- `game/src/engine.js` — Core 3D ball physics (`x, y, z`, curl, bounce, post collisions), gold-zone shots, momentum tracking, `xG` & Man of the Match scoring, and broadcast camera follow.
- `game/src/tactics.js` — Formation- and stance-aware AI movement, pressing traps, and diving goalkeeper AI.
- `game/src/renderer.js` — Perspective mowed grass, touchline LED ribbons, 3D goal cages, articulated 2.5D players, diving goalkeeper gloves, altitude-separated ball shadows, and tactical radar minimap.
- `game/src/audio.js` — Web Audio procedural sound effects (whistles, kicks, post clangs, crowd roars).
- `game/src/input.js` — Perspective-unprojected mouse aim, keyboard movement, and tactical hotkey controller.
- `game/src/shots.js` — Deterministic `?shot=...` match scene snapshots for verification.
- `game/src/app.js` — Main loop, Cup progression state, and broadcast HUD synchronization.

Built for [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600).
