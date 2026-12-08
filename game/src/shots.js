import { GOAL, PITCH } from './constants.js';
import { CLUBS, createCupTournament } from './formations.js';
import {
  addPassArc,
  createEffectsState,
  freezeGoalReplayClip,
  recordReplaySnapshot,
  spawnDustPuff,
  spawnRainSplash,
  triggerCameraFlashes,
} from './effects.js';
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

function setClubSides(state, homeId, awayId) {
  state.clubs = { home: CLUBS[homeId], away: CLUBS[awayId] };
  state.players.forEach((p) => {
    const roster = state.clubs[p.team].roster;
    const slot = roster[p.index];
    if (slot) {
      p.id = `${p.team}-${slot.num}`;
      p.num = slot.num;
      p.name = slot.name;
      p.skin = slot.skin;
      p.hair = slot.hair;
    }
  });
}

function seedMomentum(state, bars) {
  state.momentumHistory = bars.slice(-24);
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
    state.atmosphere = 'twilight';
    state.effects = createEffectsState(7, state.clubs.home, state.clubs.away, 'twilight');
    state.clock = 47;
    state.score = { home: 2, away: 1 };
    state.formations.home = 'diamond';
    state.stance = 'high_press';
    state.crowdEnergy = 0.88;
    state.controlledId = 'home-10';
    state.ownerId = null;
    state.lastShotPower = 0.82;
    state.camera = { x: 24, zoom: 1.02 };
    state.ticker = 'GOLD-ZONE CURLER! Y. Mizuno bends it toward the top corner (112 km/h)!';
    seedMomentum(state, [-0.2, 0.1, 0.3, 0.5, 0.2, -0.4, -0.6, -0.3, 0.1, 0.4, 0.6, 0.8, 0.5, 0.3, -0.2, -0.4, 0.1, 0.4, 0.7, 0.85, 0.9, 0.75, 0.88, 0.95]);

    placePlayer(state, 'home-1', PITCH.left + 38, PITCH.cy + 4, 15, 0, 1, 0, 96);
    placePlayer(state, 'home-4', PITCH.cx - 86, PITCH.cy + 24, 70, -10, 0.98, -0.14, 84);
    placePlayer(state, 'home-8', PITCH.cx + 95, PITCH.cy - 108, 165, 25, 0.94, 0.34, 76);
    placePlayer(state, 'home-10', PITCH.right - 252, PITCH.cy + 24, 175, -35, 0.95, -0.31, 74);
    placePlayer(state, 'home-11', PITCH.right - 165, PITCH.cy + 132, 185, -45, 0.88, -0.45, 68);

    const gk = placePlayer(state, 'away-1', PITCH.right - 28, PITCH.cy - 18, 0, -215, -0.92, -0.4, 92);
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
    addPassArc(state.effects, PITCH.cx + 95, PITCH.cy - 108, PITCH.right - 252, PITCH.cy + 24, false, '#38bdf8');
    spawnDustPuff(state.effects, state.rng, PITCH.right - 244, PITCH.cy + 26, 6);

    state.ball.x = PITCH.right - 92;
    state.ball.y = GOAL.top + 48;
    state.ball.z = 38;
    state.ball.vx = 680;
    state.ball.vy = -120;
    state.ball.isGoldShot = true;

    const ribbonPts = [
      { x: PITCH.right - 238, y: PITCH.cy + 16, z: 2 },
      { x: PITCH.right - 208, y: PITCH.cy + 2, z: 12 },
      { x: PITCH.right - 176, y: PITCH.cy - 12, z: 22 },
      { x: PITCH.right - 146, y: GOAL.top + 66, z: 29 },
      { x: PITCH.right - 118, y: GOAL.top + 56, z: 34 },
      { x: PITCH.right - 92, y: GOAL.top + 48, z: 38 },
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
    spawnTurfBurst(state, PITCH.right - 242, PITCH.cy + 18, '#fbbf24', 8, 70);
    return true;
  }

  if (shotName === 'gameplay') {
    // Monsoon Night Rain Striker Cup Semi-Final mid-play lobbed through-ball
    state.phase = 'playing';
    state.atmosphere = 'rain';
    setClubSides(state, 'sakura', 'amber');
    state.tournament = createCupTournament('sakura', 'amber', state.rng);
    state.tournament.roundIndex = 1;
    state.tournament.history = [{ round: 'QF', opponent: 'OBS', homeScore: 2, awayScore: 0, won: true }];
    state.effects = createEffectsState(19, state.clubs.home, state.clubs.away, 'rain');
    state.clock = 78;
    state.score = { home: 1, away: 0 };
    state.formations.home = 'blitz';
    state.stance = 'balanced';
    state.crowdEnergy = 0.65;
    state.controlledId = 'home-11';
    state.ownerId = null;
    state.camera = { x: 14, zoom: 1.01 };
    state.ticker = 'Through-ball splits the diamond! H. Sato floats it for T. Aoki in the monsoon!';
    seedMomentum(state, [0.2, 0.4, 0.3, -0.2, -0.3, 0.1, 0.5, 0.7, 0.6, 0.2, -0.1, -0.3, 0.2, 0.5, 0.4, 0.6, 0.8, 0.5, 0.3, 0.4, 0.65, 0.72, 0.6, 0.8]);

    placePlayer(state, 'home-1', PITCH.left + 38, PITCH.cy, 10, 0, 1, 0, 95);
    placePlayer(state, 'home-4', PITCH.cx - 110, PITCH.cy + 10, 60, -10, 1, 0, 86);
    placePlayer(state, 'home-8', PITCH.cx - 18, PITCH.cy - 45, 95, 20, 0.9, 0.4, 78);
    placePlayer(state, 'home-10', PITCH.cx + 150, PITCH.cy - 92, 160, 10, 0.96, 0.2, 74);
    placePlayer(state, 'home-11', PITCH.cx + 215, PITCH.cy + 78, 195, -25, 0.95, -0.2, 82);

    placePlayer(state, 'away-1', PITCH.right - 34, PITCH.cy + 8, 0, 10, -1, 0, 96);
    placePlayer(state, 'away-3', PITCH.cx + 145, PITCH.cy + 36, 95, 25, 0.8, 0.5, 76);
    placePlayer(state, 'away-8', PITCH.cx + 42, PITCH.cy + 84, 80, -35, 0.7, -0.7, 71);
    placePlayer(state, 'away-9', PITCH.cx - 48, PITCH.cy - 20, -40, 0, -1, 0, 84);
    placePlayer(state, 'away-17', PITCH.cx + 68, PITCH.cy - 132, -65, 20, -0.9, 0.3, 79);

    addPassArc(state.effects, PITCH.cx - 18, PITCH.cy - 45, PITCH.cx + 215, PITCH.cy + 78, true, '#fbbf24');
    spawnRainSplash(state.effects, state.rng, PITCH.cx + 145, PITCH.cy + 36, 8);

    state.ball.x = PITCH.cx + 122;
    state.ball.y = PITCH.cy + 28;
    state.ball.z = 32;
    state.ball.vx = 410;
    state.ball.vy = 180;
    state.ball.trail = [
      { x: PITCH.cx + 52, y: PITCH.cy - 12, z: 22 },
      { x: PITCH.cx + 86, y: PITCH.cy + 8, z: 29 },
      { x: PITCH.cx + 122, y: PITCH.cy + 28, z: 32 },
    ];
    state.stats.home = { possessionTicks: 1520, shots: 6, onTarget: 4, passes: 19, tackles: 6, saves: 2, fouls: 0, cards: 0, xg: 1.12 };
    state.stats.away = { possessionTicks: 1180, shots: 4, onTarget: 2, passes: 14, tackles: 4, saves: 3, fouls: 1, cards: 0, xg: 0.64 };
    return true;
  }

  if (shotName === 'setpiece' || shotName === 'goal') {
    // Golden Sunset Cup Final decisive Penalty Shootout goal-mouth celebration
    state.phase = 'goal';
    state.atmosphere = 'sunset';
    state.tournament = createCupTournament('sakura', 'cobalt', state.rng);
    state.tournament.roundIndex = 2;
    state.tournament.history = [
      { round: 'QF', opponent: 'AMB', homeScore: 2, awayScore: 1, won: true },
      { round: 'SF', opponent: 'VER', homeScore: 3, awayScore: 2, won: true },
    ];
    state.effects = createEffectsState(29, state.clubs.home, state.clubs.away, 'sunset');
    state.phaseTimer = 1.9;
    state.clock = 0;
    state.inStoppage = true;
    state.score = { home: 2, away: 1 };
    state.crowdEnergy = 1.0;
    state.controlledId = 'home-10';
    state.ownerId = null;
    state.camera = { x: 28, zoom: 1.03 };
    state.lastGoal = {
      team: 'home',
      scorerName: 'Y. Mizuno',
      scorerNum: 10,
      minute: "90+2'",
      tag: 'CUP FINAL WINNER • 114 KM/H',
    };
    state.ticker = 'STOPPAGE-TIME WINNER! Y. MIZUNO SENDS SAKURA STADIUM INTO ECSTASY!';
    state.netRipple = { side: 'right', y: GOAL.top + 38, z: 24, intensity: 1.0 };
    seedMomentum(state, [-0.3, -0.5, -0.2, 0.3, 0.6, 0.4, -0.1, 0.2, 0.5, 0.8, 0.4, -0.3, -0.4, 0.1, 0.4, 0.7, 0.8, 0.6, 0.4, 0.7, 0.85, 0.9, 0.95, 1.0]);

    placePlayer(state, 'home-1', PITCH.left + 40, PITCH.cy, 0, 0, 1, 0, 95);
    placePlayer(state, 'home-4', PITCH.cx + 10, PITCH.cy + 22, 65, -10, 1, 0, 80);
    placePlayer(state, 'home-8', PITCH.right - 210, PITCH.cy - 65, 140, 20, 0.95, 0.25, 72);
    placePlayer(state, 'home-10', PITCH.right - 132, PITCH.cy - 18, 130, -25, 0.9, -0.3, 68);
    placePlayer(state, 'home-11', PITCH.right - 150, PITCH.cy + 82, 120, -45, 0.85, -0.5, 71);

    const gk = placePlayer(state, 'away-1', PITCH.right - 34, GOAL.bottom - 26, 0, 180, -0.8, 0.6, 86);
    if (gk) {
      gk.diveTimer = 0.24;
      gk.diveDirY = -1;
    }
    const def = placePlayer(state, 'away-5', PITCH.right - 95, PITCH.cy + 28, -20, 10, -1, 0, 69);
    if (def) def.yellowCards = 1;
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
    triggerCameraFlashes(state.effects, state.rng, 22);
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
    state.atmosphere = 'sunset';
    state.tournament = createCupTournament('sakura', 'cobalt', state.rng);
    state.tournament.roundIndex = 2;
    state.tournament.champion = true;
    state.tournament.history = [
      { round: 'QF', opponent: 'AMB', homeScore: 2, awayScore: 0, won: true },
      { round: 'SF', opponent: 'VER', homeScore: 2, awayScore: 1, won: true },
      { round: 'FINAL', opponent: 'COB', homeScore: 3, awayScore: 1, won: true },
    ];
    state.effects = createEffectsState(7, state.clubs.home, state.clubs.away, 'sunset');
    state.clock = 0;
    state.score = { home: 3, away: 1 };
    state.crowdEnergy = 0.8;
    state.ticker = 'STRIKER CUP CHAMPIONS! SAKURA UNITED LIFT THE TROPHY!';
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
