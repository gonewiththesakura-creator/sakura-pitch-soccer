import { FORMATIONS, GOAL, PITCH, PHYSICS } from './constants.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/**
 * Selects the best teammate to receive a pass given an aim direction.
 */
export function findPassTarget(state, passer, aimX, aimY) {
  const mates = state.players.filter((p) => p.team === passer.team && p.id !== passer.id);
  const aimLen = Math.hypot(aimX, aimY);
  const dirX = aimLen > 0.01 ? aimX / aimLen : passer.facingX;
  const dirY = aimLen > 0.01 ? aimY / aimLen : passer.facingY;

  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 16) continue;
    const dot = (dx / d) * dirX + (dy / d) * dirY;
    const roleBonus = mate.role === 'GK' ? -0.38 : 0.12;
    const distScore = 1 - clamp(d / 680, 0, 1) * 0.45;
    const score = dot * 1.45 + distScore + roleBonus;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/**
 * Computes formation anchor and dynamic target position for an AI teammate or opponent.
 */
function computeOutfieldTarget(state, player, isAttacking, isPresser, ballOwner) {
  const dir = player.team === 'home' ? 1 : -1;
  const anchor = FORMATIONS[player.team][player.role];
  const ball = state.ball;
  const ballProgress = clamp((ball.x - PITCH.cx) / (PITCH.width * 0.5), -1, 1) * dir;

  if (isPresser && (!ballOwner || ballOwner.team !== player.team)) {
    // Angle slightly goal-side of the ball to cut passing lanes before lunging
    const goalX = dir === 1 ? PITCH.left + 20 : PITCH.right - 20;
    const toGoalX = goalX - ball.x;
    const toGoalY = PITCH.cy - ball.y;
    const gLen = Math.hypot(toGoalX, toGoalY) || 1;
    const interceptX = ball.x + ball.vx * 0.18 + (toGoalX / gLen) * 14;
    const interceptY = ball.y + ball.vy * 0.18 + (toGoalY / gLen) * 14;
    return {
      x: clamp(interceptX, PITCH.left + 24, PITCH.right - 24),
      y: clamp(interceptY, PITCH.top + 20, PITCH.bottom - 20),
      sprint: dist(player.x, player.y, ball.x, ball.y) > 48 && player.stamina > 28,
    };
  }

  let targetX = anchor.x + ballProgress * 185 * dir;
  let targetY = anchor.y + (ball.y - PITCH.cy) * 0.34;

  if (isAttacking) {
    if (player.role === 'FWD') {
      targetX += dir * 135;
      targetY = PITCH.cy + (ball.y > PITCH.cy ? -74 : 74);
    } else if (player.role === 'WNG') {
      targetX += dir * 115;
      targetY = anchor.y < PITCH.cy ? PITCH.top + 86 : PITCH.bottom - 86;
    } else if (player.role === 'MID') {
      targetX += dir * 70;
      targetY = clamp(ball.y + (ball.y > PITCH.cy ? -115 : 115), PITCH.top + 65, PITCH.bottom - 65);
    } else if (player.role === 'DEF') {
      targetX = clamp(ball.x - dir * 180, PITCH.left + 120, PITCH.right - 120);
      targetY = PITCH.cy + (ball.y - PITCH.cy) * 0.45;
    }
  } else {
    // Compact defensive block shifted toward own goal
    targetX -= dir * 72;
    if (player.role === 'DEF') {
      targetX = clamp(
        (dir === 1 ? PITCH.left + 135 : PITCH.right - 135) + (ball.x - PITCH.cx) * 0.28,
        PITCH.left + 90,
        PITCH.right - 90,
      );
      targetY = clamp(PITCH.cy + (ball.y - PITCH.cy) * 0.5, PITCH.top + 95, PITCH.bottom - 95);
    } else if (player.role === 'MID') {
      targetX = clamp(ball.x - dir * 110, PITCH.left + 130, PITCH.right - 130);
    }
  }

  return {
    x: clamp(targetX, PITCH.left + 30, PITCH.right - 30),
    y: clamp(targetY, PITCH.top + 28, PITCH.bottom - 28),
    sprint: isAttacking && player.role === 'FWD' && player.stamina > 55,
  };
}

/**
 * Goalkeeper positioning, angle narrowing, and diving reactions.
 */
function updateGoalkeeper(state, gk, dt) {
  const isHome = gk.team === 'home';
  const goalX = isHome ? PITCH.left + 20 : PITCH.right - 20;
  const ball = state.ball;
  const distToBall = dist(gk.x, gk.y, ball.x, ball.y);

  // Dive when an opposing shot speeds toward the goal mouth
  const shotIncoming =
    (isHome && ball.vx < -280 && ball.x < PITCH.left + 320) ||
    (!isHome && ball.vx > 280 && ball.x > PITCH.right - 320);

  if (shotIncoming && gk.diveTimer <= 0 && gk.recoveryTimer <= 0) {
    const timeToGoal = Math.abs((goalX - ball.x) / (ball.vx || 1));
    const projectedY = clamp(ball.y + ball.vy * timeToGoal, GOAL.top - 18, GOAL.bottom + 18);
    if (Math.abs(projectedY - gk.y) > 16) {
      gk.diveTimer = 0.34;
      gk.recoveryTimer = 0.72;
      gk.diveDirY = Math.sign(projectedY - gk.y);
      gk.vx = (isHome ? 1 : -1) * 32;
      gk.vy = gk.diveDirY * 265;
    }
  }

  if (gk.diveTimer > 0) {
    gk.diveTimer = Math.max(0, gk.diveTimer - dt);
    return;
  }

  // Sweeper rush if loose ball sits unchallenged inside the 6-yard box
  const inBoxDanger =
    ((isHome && ball.x < PITCH.left + 118) || (!isHome && ball.x > PITCH.right - 118)) &&
    Math.abs(ball.y - PITCH.cy) < 115 &&
    !state.players.some((p) => p.id !== gk.id && p.hasBall);

  let targetX = goalX + (isHome ? 12 : -12);
  let targetY = clamp(
    PITCH.cy + ((ball.y - PITCH.cy) * 0.42),
    GOAL.top + 14,
    GOAL.bottom - 14,
  );

  if (inBoxDanger && distToBall < 145) {
    targetX = ball.x;
    targetY = ball.y;
  }

  const dx = targetX - gk.x;
  const dy = targetY - gk.y;
  const d = Math.hypot(dx, dy);
  const maxSpd = PHYSICS.gkSpeed;
  if (d > 3) {
    const spd = Math.min(maxSpd, d * 6.5);
    gk.vx = (dx / d) * spd;
    gk.vy = (dy / d) * spd;
  } else {
    gk.vx *= 0.8;
    gk.vy *= 0.8;
  }

  gk.facingX = isHome ? 1 : -1;
  gk.facingY = clamp((ball.y - gk.y) / 140, -0.5, 0.5);
}

/**
 * Updates AI decision making for all non-human-controlled players on both teams.
 */
export function updateTactics(state, actions, dt) {
  const ball = state.ball;
  const ballOwner = state.players.find((p) => p.id === state.ownerId) ?? null;

  // Determine nearest presser per team (excluding GK unless ball is in box)
  const pressers = new Set();
  for (const teamId of ['home', 'away']) {
    let closest = null;
    let closestD = Infinity;
    for (const p of state.players) {
      if (p.team !== teamId || p.role === 'GK' || p.id === state.controlledId) continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < closestD) {
        closestD = d;
        closest = p;
      }
    }
    if (closest) pressers.add(closest.id);
  }

  for (const player of state.players) {
    if (player.id === state.controlledId) continue;

    if (player.role === 'GK') {
      updateGoalkeeper(state, player, dt);
      if (player.id === state.ownerId && player.aiDecisionTimer <= 0) {
        // Goalkeeper distributes ball quickly to open midfielder/winger
        const target = findPassTarget(state, player, player.team === 'home' ? 1 : -1, (state.rng() - 0.5) * 0.8);
        if (target) {
          actions.pass(player, target, false);
          player.aiDecisionTimer = 0.65;
        }
      }
      continue;
    }

    // AI player currently holding the ball
    if (player.id === state.ownerId) {
      const dir = player.team === 'home' ? 1 : -1;
      const goalX = dir === 1 ? PITCH.right : PITCH.left;
      const goalY = PITCH.cy + (player.y > PITCH.cy ? -32 : 32);
      const goalDist = dist(player.x, player.y, goalX, PITCH.cy);

      const nearestDef = state.players
        .filter((o) => o.team !== player.team)
        .reduce((best, o) => {
          const d = dist(player.x, player.y, o.x, o.y);
          return d < best.d ? { d, o } : best;
        }, { d: Infinity, o: null });

      player.aiDecisionTimer -= dt;

      if (goalDist < 265 && player.aiDecisionTimer <= 0) {
        const aimAngle = Math.atan2(goalY - player.y, goalX - player.x) + (state.rng() - 0.5) * 0.16;
        const charge = clamp(0.55 + state.rng() * 0.4, 0.4, 0.95);
        actions.shoot(player, Math.cos(aimAngle), Math.sin(aimAngle), charge);
        player.aiDecisionTimer = 0.7;
        continue;
      }

      if (nearestDef.d < 64 && player.aiDecisionTimer <= 0) {
        const aheadTarget = findPassTarget(state, player, dir, (goalY - player.y) * 0.004);
        if (aheadTarget && (aheadTarget.x - player.x) * dir > -35) {
          actions.pass(player, aheadTarget, dist(player.x, player.y, aheadTarget.x, aheadTarget.y) > 260);
          player.aiDecisionTimer = 0.6;
          continue;
        }
      }

      // Dribble toward open space & opponent goal
      let moveX = goalX - player.x;
      let moveY = goalY - player.y;
      if (nearestDef.o && nearestDef.d < 110) {
        moveX += (player.x - nearestDef.o.x) * 1.4;
        moveY += (player.y - nearestDef.o.y) * 1.4;
      }
      const len = Math.hypot(moveX, moveY) || 1;
      const speed = PHYSICS.baseSpeed * player.speedMul * (player.stamina > 35 ? 1.12 : 0.94);
      player.vx = (moveX / len) * speed;
      player.vy = (moveY / len) * speed;
      player.sprinting = player.stamina > 45;
      player.facingX = moveX / len;
      player.facingY = moveY / len;
      continue;
    }

    // Off-ball AI movement
    const teamHasBall = ballOwner?.team === player.team || (state.ball.lastTouchTeam === player.team && !ballOwner);
    const isPresser = pressers.has(player.id);
    const target = computeOutfieldTarget(state, player, teamHasBall, isPresser, ballOwner);

    // Trigger AI tackle when close to opposing ball carrier
    if (isPresser && ballOwner && ballOwner.team !== player.team) {
      const d = dist(player.x, player.y, ball.x, ball.y);
      if (d < 34 && player.tackleTimer <= 0 && player.recoveryTimer <= 0 && state.rng() < 0.08) {
        actions.tackle(player);
        continue;
      }
    }

    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      const topSpeed = (target.sprint ? PHYSICS.sprintSpeed : PHYSICS.baseSpeed) * player.speedMul;
      const desiredSpd = Math.min(topSpeed, d * 5.2);
      const tx = (dx / d) * desiredSpd;
      const ty = (dy / d) * desiredSpd;
      player.vx += (tx - player.vx) * Math.min(1, dt * 10);
      player.vy += (ty - player.vy) * Math.min(1, dt * 10);
      player.sprinting = target.sprint && desiredSpd > PHYSICS.baseSpeed;
      player.facingX = dx / d;
      player.facingY = dy / d;
    } else {
      player.vx *= 0.82;
      player.vy *= 0.82;
      player.sprinting = false;
      player.facingX = Math.sign(ball.x - player.x) || player.facingX;
    }
  }
}
