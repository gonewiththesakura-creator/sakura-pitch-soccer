import { GOAL, PITCH } from './constants.js';
import { spawnCelebrationConfetti, spawnTurfBurst } from './engine.js';

function placePlayer(state, id, x, y, vx = 0, vy = 0, facingX = 1, facingY = 0, stamina = 88) {
  const p = state.players.find((item) => item.id === id);
  if (!p) return null;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.facingX = facingX;
  p.facingY = facingY;
  p.stamina = stamina;
  return p;
}

/**
 * Configures deterministic match snapshots when `?shot=...` is supplied in the URL.
 */
export function applyDeterministicShot(state, input, shotName) {
  if (!shotName) return false;

  if (shotName === 'title') {
    state.phase = 'title';
    state.clock = 120;
    state.score = { home: 0, away: 0 };
    state.crowdEnergy = 0.25;
    state.ticker = 'SAKURA STADIUM • FLOODLIT 5V5 STRIKER LEAGUE';
    return true;
  }

  if (shotName === 'cover') {
    state.phase = 'playing';
    state.clock = 54;
    state.score = { home: 2, away: 1 };
    state.crowdEnergy = 0.72;
    state.controlledId = 'home-10';
    state.ownerId = 'home-10';
    state.passTargetId = 'home-11';
    state.charging = true;
    state.shotCharge = 0.78;
    state.ticker = 'Y. MIZUNO WINDS UP AT THE EDGE OF THE BOX!';
    state.tickerTimer = 4.0;

    // Sakura United pushing an exciting wing-to-center attack
    placePlayer(state, 'home-1', PITCH.left + 38, PITCH.cy + 4, 15, 0, 1, 0, 96);
    placePlayer(state, 'home-4', PITCH.cx - 125, PITCH.cy + 32, 70, -10, 0.98, -0.14, 84);
    placePlayer(state, 'home-8', PITCH.cx + 105, PITCH.cy - 118, 165, 25, 0.96, 0.2, 76);
    placePlayer(state, 'home-10', PITCH.right - 252, PITCH.cy + 22, 175, -30, 0.96, -0.26, 74);
    placePlayer(state, 'home-11', PITCH.right - 160, PITCH.cy + 132, 185, -45, 0.88, -0.45, 68);

    // Cobalt Athletic compact defense & GK tracking the shot angle
    placePlayer(state, 'away-1', PITCH.right - 26, PITCH.cy + 8, 0, -40, -1, 0.1, 95);
    const def = placePlayer(state, 'away-5', PITCH.right - 162, PITCH.cy + 14, -140, 12, -0.98, 0.08, 72);
    if (def) def.tackleTimer = 0.12;
    placePlayer(state, 'away-6', PITCH.right - 295, PITCH.cy - 58, 110, 65, 0.65, 0.75, 64);
    placePlayer(state, 'away-9', PITCH.cx - 28, PITCH.cy - 22, -60, 12, -0.95, 0.2, 81);
    placePlayer(state, 'away-7', PITCH.cx + 180, PITCH.cy + 142, -135, -35, -0.9, -0.3, 66);

    state.skidMarks.push({ x1: PITCH.right - 135, y1: PITCH.cy + 8, x2: PITCH.right - 165, y2: PITCH.cy + 15, life: 3.5 });
    state.ball.x = PITCH.right - 222;
    state.ball.y = PITCH.cy + 14;
    state.ball.z = 5;
    state.ball.trail = [
      { x: PITCH.right - 286, y: PITCH.cy + 34, z: 2 },
      { x: PITCH.right - 264, y: PITCH.cy + 27, z: 3 },
      { x: PITCH.right - 242, y: PITCH.cy + 20, z: 4 },
    ];
    input.aimWorldX = PITCH.right - 4;
    input.aimWorldY = GOAL.top + 26;
    input.hasPointerAim = true;

    state.stats.home = { possessionTicks: 1840, shots: 8, onTarget: 5, passes: 21, tackles: 7, saves: 3 };
    state.stats.away = { possessionTicks: 1410, shots: 5, onTarget: 3, passes: 16, tackles: 5, saves: 4 };
    spawnTurfBurst(state, state.ball.x - 10, state.ball.y + 4, '#86efac', 7, 65);
    return true;
  }

  if (shotName === 'goal') {
    state.phase = 'goal';
    state.phaseTimer = 1.9;
    state.clock = 42;
    state.score = { home: 2, away: 1 };
    state.crowdEnergy = 1.0;
    state.controlledId = 'home-10';
    state.ownerId = null;
    state.lastGoal = {
      team: 'home',
      scorerName: 'Y. Mizuno',
      scorerNum: 10,
      minute: "39'",
    };
    state.ticker = 'GOAL! Y. MIZUNO (#10) BURIES IT IN THE TOP CORNER!';
    state.tickerTimer = 4.0;
    state.netRipple = { side: 'right', y: GOAL.top + 38, z: 24, intensity: 0.95 };

    placePlayer(state, 'home-1', PITCH.left + 40, PITCH.cy, 0, 0, 1, 0, 95);
    placePlayer(state, 'home-4', PITCH.cx + 10, PITCH.cy + 22, 65, -10, 1, 0, 80);
    placePlayer(state, 'home-8', PITCH.right - 210, PITCH.cy - 65, 140, 20, 0.95, 0.25, 72);
    placePlayer(state, 'home-10', PITCH.right - 125, PITCH.cy - 18, 130, -25, 0.9, -0.3, 68);
    placePlayer(state, 'home-11', PITCH.right - 145, PITCH.cy + 82, 120, -45, 0.85, -0.5, 71);

    placePlayer(state, 'away-1', PITCH.right - 34, GOAL.bottom - 24, 0, 180, -0.8, 0.6, 86);
    const gk = state.players.find((p) => p.id === 'away-1');
    if (gk) {
      gk.diveTimer = 0.22;
      gk.diveDirY = -1;
    }
    placePlayer(state, 'away-5', PITCH.right - 95, PITCH.cy + 28, -20, 10, -1, 0, 69);
    placePlayer(state, 'away-6', PITCH.right - 190, PITCH.cy - 34, 0, 15, -1, 0, 74);
    placePlayer(state, 'away-9', PITCH.cx + 45, PITCH.cy - 8, -30, 0, -1, 0, 77);
    placePlayer(state, 'away-7', PITCH.cx + 150, PITCH.cy + 95, -45, -15, -1, 0, 68);

    state.ball.x = PITCH.right + 22;
    state.ball.y = GOAL.top + 38;
    state.ball.z = 16;
    state.ball.trail = [
      { x: PITCH.right - 72, y: GOAL.top + 62, z: 22 },
      { x: PITCH.right - 40, y: GOAL.top + 52, z: 20 },
      { x: PITCH.right - 10, y: GOAL.top + 44, z: 18 },
    ];
    spawnCelebrationConfetti(state, 'home');
    // Advance confetti burst outward so the celebration spray reads mid-air
    for (const pt of state.particles) {
      const flight = 0.28 + state.rng() * 0.18;
      pt.x += pt.vx * flight;
      pt.y += pt.vy * flight;
      pt.z = Math.max(4, pt.z + pt.vz * flight - 170 * flight * flight);
    }
    return true;
  }

  if (shotName === 'fulltime') {
    state.phase = 'fulltime';
    state.clock = 0;
    state.score = { home: 3, away: 1 };
    state.crowdEnergy = 0.65;
    state.ticker = 'FULL TIME — SAKURA UNITED CLAIM VICTORY 3 - 1!';
    state.goalEvents = [
      { team: 'home', scorerName: 'H. Sato', scorerNum: 8, minute: "14'" },
      { team: 'away', scorerName: 'S. Ortega', scorerNum: 9, minute: "27'" },
      { team: 'home', scorerName: 'Y. Mizuno', scorerNum: 10, minute: "39'" },
      { team: 'home', scorerName: 'T. Aoki', scorerNum: 11, minute: "56'" },
    ];
    state.stats.home = { possessionTicks: 2980, shots: 12, onTarget: 8, passes: 34, tackles: 11, saves: 4 };
    state.stats.away = { possessionTicks: 2140, shots: 7, onTarget: 4, passes: 24, tackles: 8, saves: 5 };
    return true;
  }

  return false;
}
