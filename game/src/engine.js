import { GOAL, GOLD_ZONE, MATCH_SECONDS, PITCH, PHYSICS, createSeededRng } from './constants.js';
import { ATMOSPHERES, CLUBS, STANCES, cycleStance, getFormationCoords } from './formations.js';
import {
  addPassArc,
  createEffectsState,
  freezeGoalReplayClip,
  recordReplaySnapshot,
  spawnDustPuff,
  spawnRainSplash,
  triggerCameraFlashes,
  updateEffects,
} from './effects.js';
import {
  evaluateSlideTackleFoul,
  handleOutOfBounds,
  initPenaltyShootout,
  maybeAwardStoppageTime,
  stepPenaltyShootout,
} from './setpieces.js';
import { findPassTarget, updateTactics } from './tactics.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function makePlayer(teamId, slot, index, formationId) {
  const spawn = getFormationCoords(formationId, teamId)[slot.role];
  return {
    id: `${teamId}-${slot.num}`,
    team: teamId,
    index,
    num: slot.num,
    name: slot.name,
    role: slot.role,
    skin: slot.skin,
    hair: slot.hair,
    speedMul: slot.speedMul,
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    facingX: teamId === 'home' ? 1 : -1,
    facingY: 0,
    stamina: 100,
    sprinting: false,
    stridePhase: index * 1.1,
    tackleTimer: 0,
    recoveryTimer: 0,
    diveTimer: 0,
    diveDirY: 0,
    kickCooldown: 0,
    yellowCards: 0,
    matchStats: { goals: 0, passes: 0, tackles: 0, saves: 0, shots: 0 },
    aiDecisionTimer: 0.2 + index * 0.08,
  };
}

export function createMatchState(seedOrOpts = 7) {
  const opts = typeof seedOrOpts === 'number' ? { seed: seedOrOpts } : (seedOrOpts ?? {});
  const seed = opts.seed ?? 7;
  const homeClub = CLUBS[opts.homeClubId] ?? CLUBS.sakura;
  const awayClub = CLUBS[opts.awayClubId] ?? CLUBS.cobalt;
  const homeFormation = opts.formationId ?? 'diamond';
  const awayFormation = opts.awayFormationId ?? 'counter';
  const durationSec = opts.durationSec ?? MATCH_SECONDS;
  const difficulty = opts.difficulty ?? 'pro';
  const atmosphere = ATMOSPHERES[opts.atmosphere] ? opts.atmosphere : 'twilight';
  const tournament = opts.tournament ?? null;

  const rng = createSeededRng(seed);
  const players = [
    ...homeClub.roster.map((slot, i) => makePlayer('home', slot, i, homeFormation)),
    ...awayClub.roster.map((slot, i) => makePlayer('away', slot, i, awayFormation)),
  ];

  const petals = [];
  for (let i = 0; i < 26; i++) {
    petals.push({
      x: rng() * 1280,
      y: rng() * 720,
      vx: 18 + rng() * 24,
      vy: 14 + rng() * 18,
      size: 3 + rng() * 3.5,
      angle: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 3,
      alpha: 0.35 + rng() * 0.45,
    });
  }

  return {
    seed,
    rng,
    clubs: { home: homeClub, away: awayClub },
    formations: { home: homeFormation, away: awayFormation },
    stance: 'balanced',
    difficulty,
    atmosphere,
    tournament,
    durationSec,
    phase: 'title',
    prevPhase: 'playing',
    clock: durationSec,
    elapsed: 0,
    phaseTimer: 0,
    stoppageAdded: false,
    inStoppage: false,
    score: { home: 0, away: 0 },
    shootout: null,
    shootoutWinner: null,
    controlledId: `home-${homeClub.roster[3].num}`,
    ownerId: null,
    passTargetId: null,
    shotCharge: 0,
    lastShotPower: 0,
    lastShotPowerTimer: 0,
    charging: false,
    ticker: `${homeClub.name} VS ${awayClub.name} • PRESS KICK OFF`,
    tickerTimer: 0,
    lastGoal: null,
    goalEvents: [],
    momentumHistory: new Array(24).fill(0),
    momentumAccum: 0,
    momentumTimer: 0,
    camera: { x: 0, y: 0, zoom: 1 },
    stats: {
      home: { possessionTicks: 0, shots: 0, onTarget: 0, passes: 0, tackles: 0, saves: 0, fouls: 0, cards: 0, xg: 0 },
      away: { possessionTicks: 0, shots: 0, onTarget: 0, passes: 0, tackles: 0, saves: 0, fouls: 0, cards: 0, xg: 0 },
    },
    ball: {
      x: PITCH.cx,
      y: PITCH.cy,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      rotation: 0,
      isGoldShot: false,
      lastTouchTeam: null,
      lastTouchId: null,
      trail: [],
    },
    netRipple: { side: null, y: PITCH.cy, z: 20, intensity: 0 },
    cameraShake: 0,
    crowdEnergy: 0.18,
    players,
    particles: [],
    skidMarks: [],
    petals,
    effects: createEffectsState(seed, homeClub, awayClub, atmosphere),
    restartInfo: null,
    events: [],
  };
}

export function resetPositionsForKickoff(state, kickoffTeam = 'home') {
  const homeCoords = getFormationCoords(state.formations.home, 'home');
  const awayCoords = getFormationCoords(state.formations.away, 'away');
  for (const p of state.players) {
    const pos = p.team === 'home' ? homeCoords[p.role] : awayCoords[p.role];
    p.x = pos.x;
    p.y = pos.y;
    p.vx = 0;
    p.vy = 0;
    p.facingX = p.team === 'home' ? 1 : -1;
    p.facingY = 0;
    p.tackleTimer = 0;
    p.recoveryTimer = 0;
    p.diveTimer = 0;
    p.kickCooldown = 0;
    p.stamina = Math.max(p.stamina, 84);
  }
  const striker = state.players.find((p) => p.team === kickoffTeam && p.role === 'FWD');
  if (striker) {
    striker.x = PITCH.cx + (kickoffTeam === 'home' ? -24 : 24);
    striker.y = PITCH.cy;
  }
  state.ball.x = PITCH.cx;
  state.ball.y = PITCH.cy;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.spin = 0;
  state.ball.isGoldShot = false;
  state.ball.trail = [];
  state.ownerId = null;
  const homeFwd = state.players.find((p) => p.team === 'home' && p.role === 'FWD');
  if (homeFwd) state.controlledId = homeFwd.id;
  state.shotCharge = 0;
  state.charging = false;
}

export function spawnTurfBurst(state, x, y, color, count = 8, speed = 95) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2;
    const s = (0.35 + state.rng() * 0.85) * speed;
    state.particles.push({
      x,
      y,
      z: 2 + state.rng() * 8,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      vz: 45 + state.rng() * 95,
      size: 2 + state.rng() * 2.5,
      color,
      life: 0.45 + state.rng() * 0.45,
      maxLife: 0.9,
    });
  }
}

export function spawnCelebrationConfetti(state, teamId) {
  const club = state.clubs[teamId];
  const colors = [club.primary, club.secondary, club.trim, '#ffffff'];
  for (let i = 0; i < 68; i++) {
    const x = teamId === 'home' ? PITCH.right - 16 : PITCH.left + 16;
    const y = GOAL.top + state.rng() * (GOAL.bottom - GOAL.top);
    const a = state.rng() * Math.PI * 2;
    const s = 75 + state.rng() * 240;
    state.particles.push({
      x,
      y,
      z: 18 + state.rng() * 34,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      vz: 110 + state.rng() * 190,
      size: 3.5 + state.rng() * 3.5,
      color: colors[i % colors.length],
      life: 1.3 + state.rng() * 1.1,
      maxLife: 2.4,
    });
  }
}

function setTicker(state, text, duration = 3.2) {
  state.ticker = text;
  state.tickerTimer = duration;
}

function pushMomentum(state, teamId, weight) {
  const sign = teamId === 'home' ? 1 : -1;
  state.momentumAccum = clamp(state.momentumAccum + sign * weight, -1, 1);
}

function computeShotXg(shooter) {
  const goalX = shooter.team === 'home' ? PITCH.right : PITCH.left;
  const d = Math.hypot(goalX - shooter.x, PITCH.cy - shooter.y);
  const anglePenalty = Math.abs(shooter.y - PITCH.cy) / 240;
  return Number(clamp(0.56 - d / 680 - anglePenalty * 0.18, 0.04, 0.65).toFixed(2));
}

export function computeManOfTheMatch(state) {
  let best = state.players[0];
  let bestScore = -Infinity;
  for (const p of state.players) {
    const s = p.matchStats;
    const winBonus = (p.team === 'home' && state.score.home > state.score.away) || (p.team === 'away' && state.score.away > state.score.home) ? 0.6 : 0;
    const val = 6.2 + s.goals * 1.35 + s.saves * 0.55 + s.tackles * 0.25 + s.passes * 0.06 + s.shots * 0.14 + winBonus - p.yellowCards * 0.4;
    if (val > bestScore) {
      bestScore = val;
      best = p;
    }
  }
  return {
    player: best,
    club: state.clubs[best.team],
    rating: clamp(bestScore, 6.4, 9.9).toFixed(1),
  };
}

export function performPass(state, passer, target, isLob = false) {
  if (!target || state.ownerId !== passer.id) return false;
  const leadX = target.x + target.vx * (isLob ? 0.42 : 0.25);
  const leadY = target.y + target.vy * (isLob ? 0.42 : 0.25);
  const dx = leadX - state.ball.x;
  const dy = leadY - state.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = clamp(d * (isLob ? 1.45 : 1.75), PHYSICS.passMinSpeed, PHYSICS.passMaxSpeed);

  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.vz = isLob ? clamp(195 + d * 0.24, 198, 295) : 30;
  state.ball.spin = clamp(((dx / d) * passer.vy - (dy / d) * passer.vx) * 0.002, -0.6, 0.6);
  state.ball.isGoldShot = false;
  state.ball.lastTouchTeam = passer.team;
  state.ball.lastTouchId = passer.id;

  state.ownerId = null;
  passer.kickCooldown = 0.26;
  passer.facingX = dx / d;
  passer.facingY = dy / d;
  state.stats[passer.team].passes += 1;
  passer.matchStats.passes += 1;
  pushMomentum(state, passer.team, 0.18);

  addPassArc(state.effects, state.ball.x, state.ball.y, leadX, leadY, isLob, isLob ? '#fbbf24' : '#38bdf8');
  spawnDustPuff(state.effects, state.rng, state.ball.x, state.ball.y, 3);
  if (state.atmosphere === 'rain') spawnRainSplash(state.effects, state.rng, state.ball.x, state.ball.y, 6);

  if (passer.team === 'home' && target.role !== 'GK') {
    state.controlledId = target.id;
  }

  spawnTurfBurst(state, state.ball.x, state.ball.y, '#a7f3d0', 5, 60);
  state.events.push({ type: isLob ? 'lob' : 'pass', team: passer.team });
  setTicker(
    state,
    isLob
      ? `Through-ball splits the diamond! ${passer.name} finds ${target.name} in space!`
      : `${passer.name} threads a sharp pass into ${target.name}'s stride`,
    2.4,
  );
  return true;
}

export function performShot(state, shooter, dirX, dirY, charge) {
  if (state.ownerId !== shooter.id) return false;
  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  const clampedCharge = clamp(charge, 0.12, 1);
  const isGold = clampedCharge >= GOLD_ZONE.min && clampedCharge <= GOLD_ZONE.max;

  const speed = (PHYSICS.shotMinSpeed + clampedCharge * (PHYSICS.shotMaxSpeed - PHYSICS.shotMinSpeed)) * (isGold ? 1.12 : 1.0);
  const loft = (PHYSICS.shotMinLoft + clampedCharge * (PHYSICS.shotMaxLoft - PHYSICS.shotMinLoft)) * (isGold ? 1.1 : 1.0);

  state.ball.vx = nx * speed;
  state.ball.vy = ny * speed;
  state.ball.vz = loft;
  state.ball.spin = clamp((nx * shooter.vy - ny * shooter.vx) * 0.004, -1.2, 1.2);
  state.ball.isGoldShot = isGold;
  state.ball.lastTouchTeam = shooter.team;
  state.ball.lastTouchId = shooter.id;

  state.ownerId = null;
  state.lastShotPower = clampedCharge;
  state.lastShotPowerTimer = 1.1;
  state.shotCharge = 0;
  state.charging = false;
  shooter.kickCooldown = 0.34;
  shooter.facingX = nx;
  shooter.facingY = ny;

  const xg = computeShotXg(shooter);
  state.stats[shooter.team].shots += 1;
  state.stats[shooter.team].xg = Number((state.stats[shooter.team].xg + xg).toFixed(2));
  shooter.matchStats.shots += 1;
  pushMomentum(state, shooter.team, 0.42 + xg * 0.4);

  const targetGoalX = shooter.team === 'home' ? PITCH.right : PITCH.left;
  if ((nx > 0 && targetGoalX === PITCH.right) || (nx < 0 && targetGoalX === PITCH.left)) {
    const t = (targetGoalX - state.ball.x) / (state.ball.vx || 1);
    const projectedY = state.ball.y + state.ball.vy * t;
    if (t > 0 && projectedY >= GOAL.top - 10 && projectedY <= GOAL.bottom + 10) {
      state.stats[shooter.team].onTarget += 1;
    }
  }

  state.cameraShake = Math.max(state.cameraShake, isGold ? 0.42 : 0.16 + clampedCharge * 0.25);
  spawnTurfBurst(state, state.ball.x, state.ball.y, isGold ? '#fbbf24' : '#fef08a', isGold ? 12 : 9, 115);
  if (state.atmosphere === 'rain') spawnRainSplash(state.effects, state.rng, state.ball.x, state.ball.y, 10);
  state.events.push({ type: 'shot', team: shooter.team, power: clampedCharge, gold: isGold });
  const kmh = Math.round(speed * 0.125);
  setTicker(
    state,
    isGold
      ? `GOLD-ZONE CURLER! ${shooter.name} bends it toward the top corner (${kmh} km/h)!`
      : `${shooter.name} drills a rising effort from distance (${kmh} km/h)!`,
    2.6,
  );
  return true;
}

export function performTackle(state, player) {
  if (player.tackleTimer > 0 || player.recoveryTimer > 0 || state.ownerId === player.id) return false;
  const dx = state.ball.x - player.x;
  const dy = state.ball.y - player.y;
  const d = Math.hypot(dx, dy);
  const nx = d > 4 && d < 90 ? dx / d : player.facingX;
  const ny = d > 4 && d < 90 ? dy / d : player.facingY;

  player.facingX = nx;
  player.facingY = ny;
  player.vx = nx * 365;
  player.vy = ny * 365;
  player.tackleTimer = 0.24;
  player.recoveryTimer = 0.48;
  player.stamina = Math.max(0, player.stamina - 10);
  state.skidMarks.push({ x1: player.x, y1: player.y, x2: player.x + nx * 36, y2: player.y + ny * 36, life: 4.5 });
  spawnDustPuff(state.effects, state.rng, player.x, player.y, 6);
  if (state.atmosphere === 'rain') spawnRainSplash(state.effects, state.rng, player.x, player.y, 8);
  spawnTurfBurst(state, player.x, player.y, '#4ade80', 7, 85);
  state.events.push({ type: 'tackle', team: player.team });
  return true;
}

export function switchControlledPlayer(state, preferForward = false) {
  const candidates = state.players.filter((p) => p.team === 'home' && p.role !== 'GK');
  if (candidates.length === 0) return;
  candidates.sort((a, b) => {
    const da = Math.hypot(a.x - state.ball.x, a.y - state.ball.y) - (preferForward ? a.x * 0.12 : 0);
    const db = Math.hypot(b.x - state.ball.x, b.y - state.ball.y) - (preferForward ? b.x * 0.12 : 0);
    return da - db;
  });
  const next = candidates.find((c) => c.id !== state.controlledId) ?? candidates[0];
  state.controlledId = next.id;
  state.shotCharge = 0;
  state.charging = false;
}

function handleGoalScored(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  state.phase = 'goal';
  state.phaseTimer = 2.6;
  state.crowdEnergy = 1.0;
  state.cameraShake = 0.58;
  state.ownerId = null;
  pushMomentum(state, scoringTeam, 0.9);

  const scorer =
    state.players.find((p) => p.id === state.ball.lastTouchId && p.team === scoringTeam) ??
    state.players.find((p) => p.team === scoringTeam && p.role === 'FWD');

  if (scorer) scorer.matchStats.goals += 1;

  const elapsedSec = Math.round(Math.max(1, state.durationSec - state.clock));
  const speedKmh = Math.max(68, Math.round(Math.hypot(state.ball.vx, state.ball.vy) * 0.125));
  const isVolley = state.ball.z > 10 || state.ball.isGoldShot;
  const equalizer = state.inStoppage && state.score.home === state.score.away;

  state.lastGoal = {
    team: scoringTeam,
    scorerName: scorer?.name ?? 'Striker',
    scorerNum: scorer?.num ?? 10,
    minute: `${Math.max(1, Math.ceil((elapsedSec / state.durationSec) * 90))}'`,
    tag: `${isVolley ? 'TOP-CORNER VOLLEY' : 'CLINICAL FINISH'} • ${speedKmh} KM/H`,
  };
  state.goalEvents.push(state.lastGoal);
  state.netRipple = {
    side: scoringTeam === 'home' ? 'right' : 'left',
    y: clamp(state.ball.y, GOAL.top + 8, GOAL.bottom - 8),
    z: clamp(state.ball.z, 6, GOAL.height - 6),
    intensity: 1.0,
  };

  freezeGoalReplayClip(state);
  triggerCameraFlashes(state.effects, state.rng, 18);
  spawnCelebrationConfetti(state, scoringTeam);
  state.events.push({ type: 'goal', team: scoringTeam });
  const teamLabel = state.clubs[scoringTeam].name;
  setTicker(
    state,
    equalizer
      ? `STOPPAGE-TIME EQUALIZER! ${state.lastGoal.scorerName} (#${state.lastGoal.scorerNum}) STUNS THE STADIUM!`
      : `GOAL! ${state.lastGoal.scorerName} (#${state.lastGoal.scorerNum}) BURIES IT FOR ${teamLabel}!`,
    3.8,
  );
}

function updateBallPhysics(state, dt) {
  const b = state.ball;
  const owner = state.players.find((p) => p.id === state.ownerId) ?? null;

  if (owner) {
    const targetX = owner.x + owner.facingX * PHYSICS.dribbleOffset;
    const targetY = owner.y + owner.facingY * PHYSICS.dribbleOffset;
    b.x += (targetX - b.x) * Math.min(1, dt * 24);
    b.y += (targetY - b.y) * Math.min(1, dt * 24);
    b.z = 0;
    b.vx = owner.vx;
    b.vy = owner.vy;
    b.vz = 0;
    b.rotation += Math.hypot(owner.vx, owner.vy) * dt * 0.09;
    b.trail = [];
    return;
  }

  if (b.z > 2 && Math.abs(b.spin) > 0.001) {
    const curve = b.spin * PHYSICS.magnusFactor * dt * 60;
    const nvx = b.vx - b.vy * curve;
    const nvy = b.vy + b.vx * curve;
    b.vx = nvx;
    b.vy = nvy;
  }

  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  b.vz -= PHYSICS.gravity * dt;

  if (b.z <= 0) {
    b.z = 0;
    if (b.vz < -58) {
      b.vz = -b.vz * PHYSICS.bounceRestitution;
      spawnTurfBurst(state, b.x, b.y, '#86efac', 3, 45);
      if (state.atmosphere === 'rain') spawnRainSplash(state.effects, state.rng, b.x, b.y, 7);
    } else {
      b.vz = 0;
    }
    const friction = state.atmosphere === 'rain' ? PHYSICS.wetGroundFriction : PHYSICS.groundFriction;
    const groundDamp = Math.pow(friction, dt * 60);
    b.vx *= groundDamp;
    b.vy *= groundDamp;
  } else {
    const airDamp = Math.pow(PHYSICS.airDrag, dt * 60);
    b.vx *= airDamp;
    b.vy *= airDamp;
  }

  const speed = Math.hypot(b.vx, b.vy);
  b.rotation += speed * dt * 0.08;
  if (speed > 330 || b.z > 12) {
    b.trail.push({ x: b.x, y: b.y, z: b.z, alpha: 0.72 });
    if (b.trail.length > 14) b.trail.shift();
  } else if (b.trail.length > 0) {
    b.trail.shift();
  }

  const posts = [
    { x: PITCH.left, y: GOAL.top },
    { x: PITCH.left, y: GOAL.bottom },
    { x: PITCH.right, y: GOAL.top },
    { x: PITCH.right, y: GOAL.bottom },
  ];
  for (const post of posts) {
    if (b.z <= GOAL.height + PHYSICS.ballRadius) {
      const dx = b.x - post.x;
      const dy = b.y - post.y;
      const d = Math.hypot(dx, dy);
      const minD = GOAL.postRadius + PHYSICS.ballRadius;
      if (d < minD && d > 0.001) {
        const nx = dx / d;
        const ny = dy / d;
        b.x = post.x + nx * minD;
        b.y = post.y + ny * minD;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= 1.75 * vn * nx;
          b.vy -= 1.75 * vn * ny;
          state.cameraShake = Math.max(state.cameraShake, 0.3);
          state.events.push({ type: 'post' });
          setTicker(state, 'CLANG! OFF THE POST — INCHES AWAY!', 2.4);
        }
      }
    }
  }

  if (b.y > GOAL.top && b.y < GOAL.bottom) {
    for (const goalLineX of [PITCH.left, PITCH.right]) {
      const dx = b.x - goalLineX;
      const dz = b.z - GOAL.height;
      const d = Math.hypot(dx, dz);
      const minD = GOAL.postRadius + PHYSICS.ballRadius * 0.85;
      if (d < minD && d > 0.001) {
        const nx = dx / d;
        const nz = dz / d;
        b.x = goalLineX + nx * minD;
        b.z = GOAL.height + nz * minD;
        const vn = b.vx * nx + b.vz * nz;
        if (vn < 0) {
          b.vx -= 1.7 * vn * nx;
          b.vz -= 1.7 * vn * nz;
          state.cameraShake = Math.max(state.cameraShake, 0.28);
          state.events.push({ type: 'post' });
          setTicker(state, 'OFF THE CROSSBAR! THE WOODWORK SHUDDERS!', 2.4);
        }
      }
    }
  }

  const inGoalMouthY = b.y > GOAL.top + 5 && b.y < GOAL.bottom - 5;
  const underCrossbar = b.z < GOAL.height - 2;
  if (inGoalMouthY && underCrossbar) {
    if (b.x < PITCH.left - PHYSICS.ballRadius * 0.5) {
      handleGoalScored(state, 'away');
      return;
    }
    if (b.x > PITCH.right + PHYSICS.ballRadius * 0.5) {
      handleGoalScored(state, 'home');
      return;
    }
  }

  handleOutOfBounds(state);
}

function resolvePlayerCollisionsAndControl(state) {
  const b = state.ball;
  const players = state.players;

  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const c = players[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = PHYSICS.playerRadius * 2;
      if (d < minD && d > 0.001) {
        const push = (minD - d) * 0.5;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        c.x += nx * push;
        c.y += ny * push;
      }
    }
  }

  const currentOwner = players.find((p) => p.id === state.ownerId) ?? null;

  for (const p of players) {
    if (p.kickCooldown > 0) continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);

    if (p.role === 'GK' && b.z < GOAL.height + 6 && d < PHYSICS.controlRadius + (p.diveTimer > 0 ? 11 : 3)) {
      const speed = Math.hypot(b.vx, b.vy);
      if (!currentOwner && speed > 360 && b.lastTouchTeam && b.lastTouchTeam !== p.team) {
        state.stats[p.team].saves += 1;
        p.matchStats.saves += 1;
        pushMomentum(state, p.team, 0.35);
        state.ownerId = p.id;
        b.lastTouchTeam = p.team;
        b.lastTouchId = p.id;
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
        b.z = 0;
        b.isGoldShot = false;
        p.aiDecisionTimer = 0.45;
        state.crowdEnergy = Math.max(state.crowdEnergy, 0.65);
        triggerCameraFlashes(state.effects, state.rng, 6);
        state.events.push({ type: 'save', team: p.team });
        setTicker(state, `FINGERTIP PARRY BY ${p.name.toUpperCase()}!`, 2.6);
        return;
      }
    }

    if (b.z > PHYSICS.controlMaxZ) continue;

    if (currentOwner && currentOwner.team !== p.team && p.tackleTimer > 0) {
      if (evaluateSlideTackleFoul(state, p, currentOwner)) return;
      if (d < PHYSICS.tackleReach) {
        state.ownerId = p.id;
        currentOwner.recoveryTimer = 0.55;
        currentOwner.kickCooldown = 0.45;
        b.lastTouchTeam = p.team;
        b.lastTouchId = p.id;
        state.stats[p.team].tackles += 1;
        p.matchStats.tackles += 1;
        pushMomentum(state, p.team, 0.25);
        if (p.team === 'home') state.controlledId = p.id;
        spawnTurfBurst(state, b.x, b.y, '#bbf7d0', 8, 95);
        state.events.push({ type: 'steal', team: p.team });
        setTicker(state, `Timed dispossession by ${p.name}!`, 2.0);
        return;
      }
    }

    if (!currentOwner && d < PHYSICS.controlRadius) {
      state.ownerId = p.id;
      b.lastTouchTeam = p.team;
      b.lastTouchId = p.id;
      b.isGoldShot = false;
      p.aiDecisionTimer = 0.24;
      if (p.team === 'home' && p.role !== 'GK') {
        state.controlledId = p.id;
      }
      return;
    }
  }
}

export function stepMatch(state, input, dt) {
  state.events = [];
  const clampedDt = Math.min(dt, 0.033);

  for (const petal of state.petals) {
    petal.x += petal.vx * clampedDt;
    petal.y += petal.vy * clampedDt;
    petal.angle += petal.spin * clampedDt;
    if (petal.x > 1300) petal.x = -20;
    if (petal.y > 740) petal.y = -20;
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * clampedDt;
    pt.y += pt.vy * clampedDt;
    pt.z = Math.max(0, pt.z + pt.vz * clampedDt);
    pt.vz -= 340 * clampedDt;
    pt.life -= clampedDt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.skidMarks.length - 1; i >= 0; i--) {
    state.skidMarks[i].life -= clampedDt;
    if (state.skidMarks[i].life <= 0) state.skidMarks.splice(i, 1);
  }

  updateEffects(state, clampedDt);
  state.cameraShake = Math.max(0, state.cameraShake - clampedDt * 1.8);
  state.netRipple.intensity = Math.max(0, state.netRipple.intensity - clampedDt * 1.15);
  state.crowdEnergy = Math.max(0.16, state.crowdEnergy - clampedDt * 0.26);
  if (state.tickerTimer > 0) state.tickerTimer = Math.max(0, state.tickerTimer - clampedDt);
  if (state.lastShotPowerTimer > 0) {
    state.lastShotPowerTimer = Math.max(0, state.lastShotPowerTimer - clampedDt);
    if (state.lastShotPowerTimer === 0) state.lastShotPower = 0;
  }

  // Smooth broadcast camera tracking & gentle attacking-box zoom
  const targetCamX = state.phase === 'title' ? 0 : clamp((state.ball.x - PITCH.cx) * 0.085, -34, 34);
  const boxDepth = Math.max(0, (Math.abs(state.ball.x - PITCH.cx) - 240) / 280);
  const targetZoom = state.phase === 'title' ? 1.0 : 1.0 + clamp(boxDepth, 0, 1) * 0.04;
  state.camera.x += (targetCamX - state.camera.x) * Math.min(1, clampedDt * 4.5);
  state.camera.zoom += (targetZoom - state.camera.zoom) * Math.min(1, clampedDt * 4.0);

  if (state.phase === 'title' || state.phase === 'paused' || state.phase === 'fulltime') {
    return;
  }

  if (state.phase === 'shootout') {
    stepPenaltyShootout(state, input, clampedDt);
    return;
  }

  if (state.phase === 'kickoff') {
    state.phaseTimer -= clampedDt;
    if (state.phaseTimer <= 0) {
      state.phase = 'playing';
      state.events.push({ type: 'whistle' });
      setTicker(state, 'MATCH UNDERWAY UNDER THE FLOODLIGHTS!', 2.2);
    }
    return;
  }

  if (state.phase === 'goal') {
    state.ball.x = clamp(state.ball.x + state.ball.vx * clampedDt * 0.22, PITCH.left - GOAL.depth + 8, PITCH.right + GOAL.depth - 8);
    state.ball.y = clamp(state.ball.y + state.ball.vy * clampedDt * 0.22, GOAL.top + 8, GOAL.bottom - 8);
    state.ball.vx *= 0.86;
    state.ball.vy *= 0.86;
    if (state.effects) state.effects.replayCursor += clampedDt * 42;
    state.phaseTimer -= clampedDt;
    if (state.phaseTimer <= 0) {
      const concededTeam = state.lastGoal?.team === 'home' ? 'away' : 'home';
      resetPositionsForKickoff(state, concededTeam);
      state.phase = 'playing';
      state.events.push({ type: 'whistle' });
      setTicker(state, `${state.clubs[concededTeam].short} restarts from the center spot`, 2.4);
    }
    return;
  }

  if (state.phase === 'restart') {
    state.phaseTimer -= clampedDt;
    if (state.phaseTimer <= 0) {
      state.phase = 'playing';
      if (state.restartInfo) {
        state.ownerId = state.restartInfo.takerId;
        state.ball.lastTouchTeam = state.restartInfo.teamId;
        state.ball.lastTouchId = state.restartInfo.takerId;
      }
      state.restartInfo = null;
    }
    return;
  }

  if (input.stancePressed) {
    state.stance = cycleStance(state.stance);
    setTicker(state, `TACTICAL STANCE: ${STANCES[state.stance].label}`, 2.0);
  }

  state.elapsed += clampedDt;
  state.clock = Math.max(0, state.clock - clampedDt);
  state.momentumTimer += clampedDt;
  if (state.momentumTimer >= 1.5) {
    state.momentumTimer = 0;
    const zoneTilt = clamp((state.ball.x - PITCH.cx) / (PITCH.width * 0.5), -1, 1) * 0.35;
    state.momentumHistory.push(clamp(state.momentumAccum * 0.7 + zoneTilt, -1, 1));
    if (state.momentumHistory.length > 24) state.momentumHistory.shift();
    state.momentumAccum *= 0.35;
  }

  if (state.clock <= 0) {
    if (maybeAwardStoppageTime(state)) return;
    if (state.score.home === state.score.away) {
      initPenaltyShootout(state);
      return;
    }
    state.phase = 'fulltime';
    state.events.push({ type: 'fulltime' });
    setTicker(state, 'FULL TIME! WHAT A CLASH AT SAKURA STADIUM!', 4.0);
    return;
  }

  const active = state.players.find((p) => p.id === state.controlledId);
  const stanceCfg = STANCES[state.stance] ?? STANCES.balanced;
  if (active) {
    const moveLen = Math.hypot(input.moveX, input.moveY);
    if (active.tackleTimer <= 0 && active.recoveryTimer <= 0) {
      if (moveLen > 0.05) {
        const nx = input.moveX / moveLen;
        const ny = input.moveY / moveLen;
        const canSprint = input.sprint && active.stamina > 6;
        const topSpeed = (canSprint ? PHYSICS.sprintSpeed : active.stamina < 18 ? PHYSICS.lowStaminaSpeed : PHYSICS.baseSpeed) * active.speedMul;
        active.vx += (nx * topSpeed - active.vx) * Math.min(1, clampedDt * 14);
        active.vy += (ny * topSpeed - active.vy) * Math.min(1, clampedDt * 14);
        active.sprinting = canSprint;
        active.facingX = nx;
        active.facingY = ny;
        if (canSprint && state.rng() < 0.16) spawnDustPuff(state.effects, state.rng, active.x, active.y + 7, 1);
      } else {
        active.vx *= Math.pow(0.8, clampedDt * 60);
        active.vy *= Math.pow(0.8, clampedDt * 60);
        active.sprinting = false;
      }
    }

    const aimDx = input.aimWorldX - active.x;
    const aimDy = input.aimWorldY - active.y;
    const aimDist = Math.hypot(aimDx, aimDy);
    const aimX = input.hasPointerAim && aimDist > 8 ? aimDx / aimDist : active.facingX;
    const aimY = input.hasPointerAim && aimDist > 8 ? aimDy / aimDist : active.facingY;

    if (state.ownerId === active.id) {
      state.passTargetId = findPassTarget(state, active, aimX, aimY)?.id ?? null;
      if (input.shootHeld) {
        state.charging = true;
        state.shotCharge = clamp(state.shotCharge + clampedDt * 1.45, 0.1, 1.0);
      } else if (state.charging) {
        performShot(state, active, aimX, aimY, state.shotCharge);
      }

      if (input.passPressed) {
        const target = state.players.find((p) => p.id === state.passTargetId) ?? findPassTarget(state, active, aimX, aimY);
        if (target) performPass(state, active, target, false);
      } else if (input.lobPressed) {
        const target = findPassTarget(state, active, aimX, aimY);
        if (target) performPass(state, active, target, true);
      }
    } else {
      state.passTargetId = null;
      state.charging = false;
      state.shotCharge = 0;

      if (input.switchPressed || input.passPressed) {
        switchControlledPlayer(state, false);
      } else if (input.shootJustPressed || input.tacklePressed) {
        performTackle(state, active);
      }
    }
  }

  const actions = {
    pass: (passer, target, isLob) => performPass(state, passer, target, isLob),
    shoot: (shooter, dx, dy, charge) => performShot(state, shooter, dx, dy, charge),
    tackle: (player) => performTackle(state, player),
  };
  updateTactics(state, actions, clampedDt);

  for (const p of state.players) {
    if (p.tackleTimer > 0) p.tackleTimer = Math.max(0, p.tackleTimer - clampedDt);
    if (p.recoveryTimer > 0) {
      p.recoveryTimer = Math.max(0, p.recoveryTimer - clampedDt);
      p.vx *= Math.pow(0.88, clampedDt * 60);
      p.vy *= Math.pow(0.88, clampedDt * 60);
    }
    if (p.kickCooldown > 0) p.kickCooldown = Math.max(0, p.kickCooldown - clampedDt);

    p.x = clamp(p.x + p.vx * clampedDt, PITCH.left - 18, PITCH.right + 18);
    p.y = clamp(p.y + p.vy * clampedDt, PITCH.top - 14, PITCH.bottom + 14);

    const spd = Math.hypot(p.vx, p.vy);
    if (spd > 15) p.stridePhase += spd * clampedDt * 0.065;

    const burnMul = p.team === 'home' ? stanceCfg.staminaBurnMul : 1.0;
    if (p.sprinting && spd > 90) {
      p.stamina = clamp(p.stamina - PHYSICS.staminaDrain * burnMul * clampedDt, 0, 100);
    } else if (spd > 20) {
      p.stamina = clamp(p.stamina + PHYSICS.staminaRegenMove * clampedDt, 0, 100);
    } else {
      p.stamina = clamp(p.stamina + PHYSICS.staminaRegenIdle * clampedDt, 0, 100);
    }
  }

  updateBallPhysics(state, clampedDt);
  if (state.phase === 'playing') {
    resolvePlayerCollisionsAndControl(state);
    recordReplaySnapshot(state);
    const holder = state.players.find((p) => p.id === state.ownerId);
    const possTeam = holder?.team ?? state.ball.lastTouchTeam;
    if (possTeam === 'home' || possTeam === 'away') {
      state.stats[possTeam].possessionTicks += 1;
    }
  }
}
