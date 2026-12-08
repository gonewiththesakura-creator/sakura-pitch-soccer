import { GOAL, PITCH, PHYSICS } from './constants.js';
import { getFormationCoords } from './formations.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Triggers a quick restart (throw-in, corner kick, goal kick, or free kick).
 */
export function triggerSetPiece(state, teamId, x, y, label, isCardedFoul = false, offPlayer = null) {
  state.phase = 'restart';
  state.phaseTimer = isCardedFoul ? 0.92 : 0.62;
  state.ownerId = null;
  state.ball.x = x;
  state.ball.y = y;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.trail = [];

  const preferGK = label === 'GOAL KICK';
  const taker = state.players
    .filter((p) => p.team === teamId && (preferGK ? p.role === 'GK' : p.role !== 'GK'))
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];

  if (taker) {
    taker.x = clamp(x + (teamId === 'home' ? -12 : 12), PITCH.left + 16, PITCH.right - 16);
    taker.y = clamp(y, PITCH.top + 16, PITCH.bottom - 16);
    taker.vx = 0;
    taker.vy = 0;
    taker.kickCooldown = 0;
    if (teamId === 'home' && taker.role !== 'GK') {
      state.controlledId = taker.id;
    }
    state.restartInfo = {
      teamId,
      takerId: taker.id,
      label,
      yellowCardFor: offPlayer ? offPlayer.name : null,
    };
  }

  state.events.push({ type: 'whistle' });
  const shortName = state.clubs[teamId].short;
  if (isCardedFoul && offPlayer) {
    state.ticker = `YELLOW CARD FOR ${offPlayer.name.toUpperCase()} — ${label} TO ${shortName}!`;
  } else if (label === 'CORNER KICK') {
    state.ticker = `CORNER KICK TO ${shortName} — ATTACKERS CROWD THE BOX!`;
  } else if (label === 'GOAL KICK') {
    state.ticker = `GOAL KICK — ${shortName} RESETTING FROM THE SIX-YARD BOX`;
  } else {
    state.ticker = `QUICK THROW-IN TO ${shortName} ON THE TOUCHLINE`;
  }
  state.tickerTimer = 2.6;
}

/**
 * Evaluates whether a late slide tackle clips the carrier before reaching the ball.
 */
export function evaluateSlideTackleFoul(state, tackler, carrier) {
  if (!tackler || !carrier || tackler.team === carrier.team) return false;
  if (tackler.tackleTimer <= 0) return false;

  const distBody = Math.hypot(carrier.x - tackler.x, carrier.y - tackler.y);
  const distBall = Math.hypot(state.ball.x - tackler.x, state.ball.y - tackler.y);
  if (distBody >= PHYSICS.playerRadius * 2.05) return false;

  // Foul if tackler collides with carrier from behind/side while still far from the ball
  const toCarrierX = carrier.x - tackler.x;
  const toCarrierY = carrier.y - tackler.y;
  const fromBehind = toCarrierX * carrier.facingX + toCarrierY * carrier.facingY > 2;
  if (distBall > distBody + 5 && (fromBehind || state.rng() < 0.38)) {
    tackler.yellowCards = (tackler.yellowCards || 0) + 1;
    tackler.recoveryTimer = 0.72;
    tackler.tackleTimer = 0;
    state.stats[tackler.team].fouls += 1;
    state.stats[tackler.team].cards += 1;

    const spotX = clamp(carrier.x, PITCH.left + 40, PITCH.right - 40);
    const spotY = clamp(carrier.y, PITCH.top + 32, PITCH.bottom - 32);
    triggerSetPiece(state, carrier.team, spotX, spotY, 'FREE KICK', true, tackler);
    return true;
  }
  return false;
}

/**
 * Checks touchline and endline boundaries for throw-in, corner kick, or goal kick.
 */
export function handleOutOfBounds(state) {
  const b = state.ball;
  if (b.y < PITCH.top - PHYSICS.ballRadius || b.y > PITCH.bottom + PHYSICS.ballRadius) {
    const throwTeam = b.lastTouchTeam === 'home' ? 'away' : 'home';
    const restartX = clamp(b.x, PITCH.left + 44, PITCH.right - 44);
    const restartY = b.y < PITCH.top ? PITCH.top + 8 : PITCH.bottom - 8;
    triggerSetPiece(state, throwTeam, restartX, restartY, 'THROW-IN');
    return true;
  }

  if (b.x < PITCH.left - PHYSICS.ballRadius || b.x > PITCH.right + PHYSICS.ballRadius) {
    const leftSide = b.x < PITCH.left;
    const defendingTeam = leftSide ? 'home' : 'away';
    const attackingTeam = leftSide ? 'away' : 'home';
    if (b.lastTouchTeam === defendingTeam) {
      const cornerX = leftSide ? PITCH.left + 12 : PITCH.right - 12;
      const cornerY = b.y < PITCH.cy ? PITCH.top + 14 : PITCH.bottom - 14;
      triggerSetPiece(state, attackingTeam, cornerX, cornerY, 'CORNER KICK');
    } else {
      const gkX = leftSide ? PITCH.left + 46 : PITCH.right - 46;
      triggerSetPiece(state, defendingTeam, gkX, PITCH.cy, 'GOAL KICK');
    }
    return true;
  }
  return false;
}

/**
 * Adds brief stoppage time once when regulation ends in a close match.
 */
export function maybeAwardStoppageTime(state) {
  if (state.stoppageAdded) return false;
  const closeGame = Math.abs(state.score.home - state.score.away) <= 1;
  if (!closeGame) return false;

  state.stoppageAdded = true;
  state.inStoppage = true;
  state.clock = 15;
  state.ticker = '+0:15 STOPPAGE TIME — EVERYTHING ON THE LINE!';
  state.tickerTimer = 3.6;
  state.events.push({ type: 'whistle' });
  return true;
}

/**
 * Initializes the 5-kick penalty shootout tiebreaker when full time ends level.
 */
export function initPenaltyShootout(state) {
  state.phase = 'shootout';
  state.ownerId = null;
  state.charging = false;
  state.shotCharge = 0;
  state.shootout = {
    round: 1,
    turn: 'home', // 'home' kicks right, 'away' kicks right too for clear camera framing
    kicks: { home: [], away: [] },
    score: { home: 0, away: 0 },
    subPhase: 'ready', // 'ready' | 'flight' | 'result'
    timer: 0,
    shooterId: 'home-10',
    keeperId: 'away-1',
    banner: 'PENALTY SHOOTOUT — ROUND 1',
  };
  setupShootoutKick(state);
}

function setupShootoutKick(state) {
  const so = state.shootout;
  const kickingHome = so.turn === 'home';
  const kickTeam = kickingHome ? 'home' : 'away';
  const defTeam = kickingHome ? 'away' : 'home';

  const homeCoords = getFormationCoords(state.formations.home, 'home');
  const awayCoords = getFormationCoords(state.formations.away, 'away');
  for (const p of state.players) {
    const base = p.team === 'home' ? homeCoords[p.role] : awayCoords[p.role];
    p.x = base.x * 0.45 + PITCH.cx * 0.55 - 120;
    p.y = base.y;
    p.vx = 0;
    p.vy = 0;
    p.diveTimer = 0;
    p.recoveryTimer = 0;
  }

  const takerPool = state.players.filter((p) => p.team === kickTeam && p.role !== 'GK');
  const shooter = takerPool[(so.round - 1) % takerPool.length];
  const keeper = state.players.find((p) => p.team === defTeam && p.role === 'GK');

  const spotX = PITCH.right - PITCH.penaltySpotOffset;
  if (shooter) {
    shooter.x = spotX - 24;
    shooter.y = PITCH.cy;
    shooter.facingX = 1;
    shooter.facingY = 0;
    so.shooterId = shooter.id;
  }
  if (keeper) {
    keeper.x = PITCH.right - 14;
    keeper.y = PITCH.cy;
    keeper.facingX = -1;
    keeper.facingY = 0;
    so.keeperId = keeper.id;
  }

  state.controlledId = kickingHome ? shooter.id : keeper.id;
  state.ball.x = spotX;
  state.ball.y = PITCH.cy;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.trail = [];
  so.subPhase = 'ready';
  so.timer = kickingHome ? 0 : 0.85;
  so.banner = kickingHome
    ? `PENALTY SHOOTOUT R${so.round} — YOUR KICK (AIM + CLICK/SPACE)`
    : `PENALTY SHOOTOUT R${so.round} — SAVE WITH W/S + SPACE`;
  state.ticker = so.banner;
}

function isShootoutDecided(so) {
  const hPlayed = so.kicks.home.length;
  const aPlayed = so.kicks.away.length;
  if (hPlayed < 5 || aPlayed < 5) {
    const hRem = Math.max(0, 5 - hPlayed);
    const aRem = Math.max(0, 5 - aPlayed);
    if (so.score.home > so.score.away + aRem) return 'home';
    if (so.score.away > so.score.home + hRem) return 'away';
    return null;
  }
  if (hPlayed === aPlayed && so.score.home !== so.score.away) {
    return so.score.home > so.score.away ? 'home' : 'away';
  }
  return null;
}

export function stepPenaltyShootout(state, input, dt) {
  const so = state.shootout;
  if (!so) return;

  const shooter = state.players.find((p) => p.id === so.shooterId);
  const keeper = state.players.find((p) => p.id === so.keeperId);
  const b = state.ball;

  if (so.subPhase === 'ready') {
    if (so.turn === 'home') {
      if (input.shootHeld) {
        state.charging = true;
        state.shotCharge = clamp(state.shotCharge + dt * 1.5, 0.12, 1.0);
      } else if (state.charging) {
        state.charging = false;
        const aimDx = Math.max(40, input.aimWorldX - b.x);
        const aimDy = clamp(input.aimWorldY - b.y, -92, 92);
        const len = Math.hypot(aimDx, aimDy) || 1;
        const spd = 620 + state.shotCharge * 290;
        b.vx = (aimDx / len) * spd;
        b.vy = (aimDy / len) * spd;
        b.vz = 95 + state.shotCharge * 195;
        state.shotCharge = 0;

        // AI keeper picks a corner dive
        const diveDir = state.rng() < 0.5 ? -1 : 1;
        keeper.diveTimer = 0.42;
        keeper.diveDirY = diveDir;
        keeper.vy = diveDir * (205 + state.rng() * 55);
        so.subPhase = 'flight';
        state.events.push({ type: 'shot', power: 0.85 });
      }
    } else {
      // User controls Sakura keeper before AI shoots
      keeper.y = clamp(keeper.y + input.moveY * 190 * dt, GOAL.top + 14, GOAL.bottom - 14);
      if (input.shootJustPressed && keeper.diveTimer <= 0) {
        keeper.diveTimer = 0.42;
        keeper.diveDirY = input.moveY !== 0 ? Math.sign(input.moveY) : (state.rng() < 0.5 ? -1 : 1);
        keeper.vy = keeper.diveDirY * 240;
      }
      so.timer -= dt;
      if (so.timer <= 0) {
        const targetY = PITCH.cy + (state.rng() - 0.5) * 124;
        const dx = PITCH.right - b.x;
        const dy = targetY - b.y;
        const len = Math.hypot(dx, dy) || 1;
        const spd = 680 + state.rng() * 190;
        b.vx = (dx / len) * spd;
        b.vy = (dy / len) * spd;
        b.vz = 110 + state.rng() * 140;
        so.subPhase = 'flight';
        state.events.push({ type: 'shot', power: 0.8 });
      }
    }
    return;
  }

  if (so.subPhase === 'flight') {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z = Math.max(0, b.z + b.vz * dt);
    b.vz -= PHYSICS.gravity * dt;
    b.trail.push({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > 14) b.trail.shift();

    if (so.turn === 'away') {
      keeper.y = clamp(keeper.y + input.moveY * 190 * dt, GOAL.top + 14, GOAL.bottom - 14);
      if (input.shootJustPressed && keeper.diveTimer <= 0) {
        keeper.diveTimer = 0.42;
        keeper.diveDirY = input.moveY !== 0 ? Math.sign(input.moveY) : (b.y < keeper.y ? -1 : 1);
        keeper.vy = keeper.diveDirY * 255;
      }
    }
    if (keeper.diveTimer > 0) {
      keeper.diveTimer = Math.max(0, keeper.diveTimer - dt);
      keeper.y = clamp(keeper.y + keeper.vy * dt, GOAL.top + 12, GOAL.bottom - 12);
    }

    const keeperSaved =
      Math.hypot(b.x - keeper.x, b.y - keeper.y) < 26 &&
      b.z < GOAL.height + 4 &&
      b.x >= keeper.x - 16;

    if (keeperSaved) {
      so.kicks[so.turn].push('miss');
      so.subPhase = 'result';
      so.timer = 1.2;
      b.vx = -b.vx * 0.35;
      b.vy *= 0.4;
      state.crowdEnergy = 0.72;
      so.banner = `SAVED BY ${keeper.name.toUpperCase()}!`;
      state.ticker = so.banner;
      state.events.push({ type: 'save' });
      return;
    }

    if (b.x > PITCH.right + 6) {
      const scored = b.y > GOAL.top + 4 && b.y < GOAL.bottom - 4 && b.z < GOAL.height;
      so.kicks[so.turn].push(scored ? 'goal' : 'miss');
      if (scored) {
        so.score[so.turn] += 1;
        state.crowdEnergy = 1.0;
        state.netRipple = { side: 'right', y: b.y, z: b.z, intensity: 1.0 };
        so.banner = `PENALTY SCORED BY ${shooter.name.toUpperCase()}!`;
        state.events.push({ type: 'goal' });
      } else {
        so.banner = 'OFF TARGET!';
        state.events.push({ type: 'post' });
      }
      state.ticker = so.banner;
      so.subPhase = 'result';
      so.timer = 1.25;
      return;
    }
  }

  if (so.subPhase === 'result') {
    so.timer -= dt;
    if (so.timer <= 0) {
      const winner = isShootoutDecided(so);
      if (winner) {
        state.shootoutWinner = winner;
        state.phase = 'fulltime';
        state.events.push({ type: 'fulltime' });
        state.ticker = `${state.clubs[winner].name} WIN ON PENALTIES (${so.score.home}-${so.score.away})!`;
        return;
      }
      if (so.turn === 'home') {
        so.turn = 'away';
      } else {
        so.turn = 'home';
        so.round += 1;
      }
      setupShootoutKick(state);
    }
  }
}
