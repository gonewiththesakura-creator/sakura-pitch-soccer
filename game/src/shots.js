import { GOAL, PITCH } from './constants.js';
import { addPassArc, freezeGoalReplayClip, recordReplaySnapshot, spawnDustPuff, triggerCameraFlashes } from './effects.js';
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
    state.clock = 47;
    state.score = { home: 2, away: 1 };
    state.formations.home = 'diamond';
    state.stance = 'high_press';
    state.crowdEnergy = 0.85;
    state.controlledId = 'home-10';
    state.ownerId = null;
    state.lastShotPower = 0.82;
    state.ticker = 'Y. MIZUNO LAUNCHES A GOLD-ZONE RISING STRIKE!';
    state.tickerTimer = 4.0;

    // Sakura United attacking move: H. Sato (#8) threaded pass to Y. Mizuno (#10) who struck top corner
    placePlayer(state, 'home-1', PITCH.left + 38, PITCH.cy + 4, 15, 0, 1, 0, 96);
    placePlayer(state, 'home-4', PITCH.cx - 90, PITCH.cy + 24, 70, -10, 0.98, -0.14, 84);
    placePlayer(state, 'home-8', PITCH.cx + 95, PITCH.cy - 105, 165, 25, 0.94, 0.34, 76);
    placePlayer(state, 'home-10', PITCH.right - 256, PITCH.cy + 24, 175, -35, 0.95, -0.31, 74);
    placePlayer(state, 'home-11', PITCH.right - 165, PITCH.cy + 128, 185, -45, 0.88, -0.45, 68);

    // Cobalt Athletic scrambling defense & GK diving mid-air toward top corner
    const gk = placePlayer(state, 'away-1', PITCH.right - 28, PITCH.cy - 16, 0, -215, -0.92, -0.4, 92);
    if (gk) {
      gk.diveTimer = 0.26;
      gk.diveDirY = -1;
    }
    const def = placePlayer(state, 'away-5', PITCH.right - 190, PITCH.cy + 14, -145, 12, -0.98, 0.08, 72);
    if (def) def.tackleTimer = 0.14;
    placePlayer(state, 'away-6', PITCH.right - 295, PITCH.cy - 54, 110, 65, 0.65, 0.75, 64);
    placePlayer(state, 'away-9', PITCH.cx - 24, PITCH.cy - 18, -60, 12, -0.95, 0.2, 81);
    placePlayer(state, 'away-7', PITCH.cx + 180, PITCH.cy + 138, -135, -35, -0.9, -0.3, 66);

    state.skidMarks.push({ x1: PITCH.right - 158, y1: PITCH.cy + 6, x2: PITCH.right - 194, y2: PITCH.cy + 15, life: 3.5 });

    // Travelling pass arc from #8 Sato into #10 Mizuno
    addPassArc(state.effects, PITCH.cx + 95, PITCH.cy - 105, PITCH.right - 256, PITCH.cy + 24, false, '#38bdf8');
    spawnDustPuff(state.effects, state.rng, PITCH.right - 248, PITCH.cy + 26, 6);

    // Ball rising high on a curled gold-zone strike toward top-right corner
    state.ball.x = PITCH.right - 96;
    state.ball.y = GOAL.top + 52;
    state.ball.z = 36;
    state.ball.vx = 680;
    state.ball.vy = -120;
    state.ball.isGoldShot = true;

    const ribbonPts = [
      { x: PITCH.right - 240, y: PITCH.cy + 16, z: 2 },
      { x: PITCH.right - 210, y: PITCH.cy + 2, z: 11 },
      { x: PITCH.right - 178, y: PITCH.cy - 12, z: 20 },
      { x: PITCH.right - 148, y: GOAL.top + 68, z: 27 },
      { x: PITCH.right - 120, y: GOAL.top + 59, z: 32 },
      { x: PITCH.right - 96, y: GOAL.top + 52, z: 36 },
    ];
    state.effects.shotRibbon = ribbonPts.map((pt, idx) => ({
      ...pt,
      gold: true,
      life: 0.25 + idx * 0.045,
      maxLife: 0.52,
    }));
    state.ball.trail = ribbonPts.slice(1);

    input.aimWorldX = PITCH.right - 4;
    input.aimWorldY = GOAL.top + 22;
    input.hasPointerAim = true;

    state.stats.home = { possessionTicks: 1920, shots: 9, onTarget: 6, passes: 24, tackles: 8, saves: 3, fouls: 1, cards: 0, xg: 1.94 };
    state.stats.away = { possessionTicks: 1410, shots: 5, onTarget: 3, passes: 16, tackles: 5, saves: 4, fouls: 2, cards: 1, xg: 0.92 };
    triggerCameraFlashes(state.effects, state.rng, 10);
    spawnTurfBurst(state, PITCH.right - 244, PITCH.cy + 18, '#fbbf24', 8, 70);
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
      tag: 'TOP-CORNER VOLLEY • 108 KM/H',
    };
    state.ticker = 'GOAL! Y. MIZUNO (#10) BURIES IT IN THE TOP CORNER!';
    state.tickerTimer = 4.0;
    state.netRipple = { side: 'right', y: GOAL.top + 38, z: 24, intensity: 1.0 };

    placePlayer(state, 'home-1', PITCH.left + 40, PITCH.cy, 0, 0, 1, 0, 95);
    placePlayer(state, 'home-4', PITCH.cx + 10, PITCH.cy + 22, 65, -10, 1, 0, 80);
    placePlayer(state, 'home-8', PITCH.right - 210, PITCH.cy - 65, 140, 20, 0.95, 0.25, 72);
    placePlayer(state, 'home-10', PITCH.right - 125, PITCH.cy - 18, 130, -25, 0.9, -0.3, 68);
    placePlayer(state, 'home-11', PITCH.right - 145, PITCH.cy + 82, 120, -45, 0.85, -0.5, 71);

    const gk = placePlayer(state, 'away-1', PITCH.right - 34, GOAL.bottom - 24, 0, 180, -0.8, 0.6, 86);
    if (gk) {
      gk.diveTimer = 0.24;
      gk.diveDirY = -1;
    }
    placePlayer(state, 'away-5', PITCH.right - 95, PITCH.cy + 28, -20, 10, -1, 0, 69);
    placePlayer(state, 'away-6', PITCH.right - 190, PITCH.cy - 34, 0, 15, -1, 0, 74);
    placePlayer(state, 'away-9', PITCH.cx + 45, PITCH.cy - 8, -30, 0, -1, 0, 77);
    placePlayer(state, 'away-7', PITCH.cx + 150, PITCH.cy + 95, -45, -15, -1, 0, 68);

    state.ball.x = PITCH.right + 22;
    state.ball.y = GOAL.top + 38;
    state.ball.z = 16;
    state.ball.isGoldShot = true;
    state.ball.trail = [
      { x: PITCH.right - 72, y: GOAL.top + 62, z: 22 },
      { x: PITCH.right - 40, y: GOAL.top + 52, z: 20 },
      { x: PITCH.right - 10, y: GOAL.top + 44, z: 18 },
    ];
    for (let i = 0; i < 6; i++) recordReplaySnapshot(state);
    freezeGoalReplayClip(state);
    triggerCameraFlashes(state.effects, state.rng, 20);
    spawnCelebrationConfetti(state, 'home');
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
    state.crowdEnergy = 0.7;
    state.ticker = 'FULL TIME — SAKURA UNITED CLAIM VICTORY 3 - 1!';
    const mizuno = state.players.find((p) => p.id === 'home-10');
    if (mizuno) mizuno.matchStats = { goals: 2, passes: 12, tackles: 3, saves: 0, shots: 5 };
    state.goalEvents = [
      { team: 'home', scorerName: 'H. Sato', scorerNum: 8, minute: "14'" },
      { team: 'away', scorerName: 'S. Ortega', scorerNum: 9, minute: "27'" },
      { team: 'home', scorerName: 'Y. Mizuno', scorerNum: 10, minute: "39'" },
      { team: 'home', scorerName: 'T. Aoki', scorerNum: 11, minute: "56'" },
    ];
    state.stats.home = { possessionTicks: 2980, shots: 12, onTarget: 8, passes: 34, tackles: 11, saves: 4, fouls: 1, cards: 0, xg: 2.45 };
    state.stats.away = { possessionTicks: 2140, shots: 7, onTarget: 4, passes: 24, tackles: 8, saves: 5, fouls: 3, cards: 1, xg: 1.18 };
    return true;
  }

  return false;
}
