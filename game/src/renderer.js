import { CANVAS_H, CANVAS_W, GOAL, PITCH, PHYSICS, TEAMS, createSeededRng } from './constants.js';

function buildCrowd(seed) {
  const rng = createSeededRng(seed + 91);
  const spectators = [];
  const rows = [
    { y: 64, startX: 120, endX: 1160, count: 68 },
    { y: 78, startX: 120, endX: 1160, count: 70 },
    { y: 642, startX: 470, endX: 1070, count: 36 },
    { y: 658, startX: 470, endX: 1070, count: 36 },
  ];
  for (const row of rows) {
    const step = (row.endX - row.startX) / row.count;
    for (let i = 0; i < row.count; i++) {
      const homeFan = i < row.count * 0.52 ? rng() < 0.85 : rng() < 0.18;
      spectators.push({
        x: row.startX + i * step + (rng() - 0.5) * 6,
        y: row.y + (rng() - 0.5) * 3,
        color: homeFan ? (rng() < 0.7 ? '#e11d48' : '#ffe4e6') : (rng() < 0.7 ? '#2563eb' : '#facc15'),
        phase: rng() * Math.PI * 2,
        hasScarf: rng() < 0.28,
      });
    }
  }
  return spectators;
}

export class StadiumRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.crowd = buildCrowd(7);
    this.time = 0;
  }

  render(state, input, dt) {
    this.time += dt;
    const ctx = this.ctx;
    ctx.save();

    // Camera micro-shake on hard shots, woodwork hits, or goals
    if (state.cameraShake > 0.005) {
      const mag = state.cameraShake * 7;
      ctx.translate(
        Math.sin(this.time * 57) * mag,
        Math.cos(this.time * 43) * mag,
      );
    }

    this._drawStadiumBackdrop(ctx, state);
    this._drawPitchTurf(ctx);
    this._drawPitchMarkings(ctx, state);
    this._drawSkidMarks(ctx, state);
    this._drawGoalBackLayers(ctx, state);

    // Draw players & ball sorted by vertical Y for natural 2.5D overlap
    const drawList = [];
    for (const p of state.players) {
      drawList.push({ sortY: p.y, kind: 'player', data: p });
    }
    drawList.push({ sortY: state.ball.y + 2, kind: 'ball', data: state.ball });
    drawList.sort((a, b) => a.sortY - b.sortY);

    this._drawAimAndPassGuides(ctx, state, input);
    for (const item of drawList) {
      if (item.kind === 'player') {
        this._drawPlayer(ctx, state, item.data);
      } else {
        this._drawBall(ctx, item.data);
      }
    }

    this._drawGoalFramesAndFrontNet(ctx, state);
    this._drawParticles(ctx, state);
    this._drawSakuraPetals(ctx, state);
    this._drawFloodlights(ctx);
    this._drawMinimap(ctx, state);

    ctx.restore();
  }

  _drawStadiumBackdrop(ctx, state) {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#070b16');
    bg.addColorStop(0.5, '#0f172a');
    bg.addColorStop(1, '#080c17');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Stand terraces
    ctx.fillStyle = '#151e32';
    ctx.fillRect(72, 52, 1136, 40);
    ctx.fillRect(458, 630, 622, 42);

    // Animated crowd spectators
    const jumpAmp = 1.2 + state.crowdEnergy * 5.2;
    const freq = 4 + state.crowdEnergy * 10;
    for (const fan of this.crowd) {
      const bob = Math.abs(Math.sin(this.time * freq + fan.phase)) * jumpAmp;
      ctx.fillStyle = fan.color;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - bob, 3.6, 0, Math.PI * 2);
      ctx.fill();

      if (fan.hasScarf && state.crowdEnergy > 0.35) {
        ctx.strokeStyle = fan.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(fan.x, fan.y - bob - 2);
        ctx.lineTo(fan.x + Math.sin(this.time * 12 + fan.phase) * 5, fan.y - bob - 9);
        ctx.stroke();
      }
    }

    // Perimeter LED ad boards
    const boards = [
      { label: 'SAKURA SPORTS', color: '#be123c' },
      { label: 'STRIKER LEAGUE', color: '#1d4ed8' },
      { label: 'KINETIC TURF', color: '#047857' },
      { label: 'NOCTURNE CUP', color: '#b45309' },
    ];
    const boardW = (PITCH.width - 20) / boards.length;
    ctx.font = '700 9px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < boards.length; i++) {
      const bx = PITCH.left + 10 + i * boardW;
      for (const by of [PITCH.top - 15, PITCH.bottom + 7]) {
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(bx + 2, by, boardW - 4, 10);
        ctx.fillStyle = boards[i].color;
        ctx.fillRect(bx + 2, by, 5, 10);
        ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
        ctx.fillText(boards[i].label, bx + boardW * 0.5, by + 5.5);
      }
    }
  }

  _drawPitchTurf(ctx) {
    // Grass surround apron
    ctx.fillStyle = '#14452b';
    ctx.fillRect(PITCH.left - 34, PITCH.top - 5, PITCH.width + 68, PITCH.height + 10);

    // Mowed vertical grass stripes
    const stripes = 12;
    const stripeW = PITCH.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1b643b' : '#217345';
      ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 0.5, PITCH.height);
    }

    // Subtle center pitch spotlight sheen
    const sheen = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 60, PITCH.cx, PITCH.cy, 580);
    sheen.addColorStop(0, 'rgba(134, 239, 172, 0.10)');
    sheen.addColorStop(1, 'rgba(2, 6, 23, 0.22)');
    ctx.fillStyle = sheen;
    ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  }

  _drawPitchMarkings(ctx, state) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 2.2;

    // Outer boundary
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

    // Halfway line & center circle
    ctx.beginPath();
    ctx.moveTo(PITCH.cx, PITCH.top);
    ctx.lineTo(PITCH.cx, PITCH.bottom);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(PITCH.cx, PITCH.cy, PITCH.centerRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2);
    ctx.fill();

    // Penalty & goal areas (left and right)
    for (const side of [-1, 1]) {
      const lineX = side === -1 ? PITCH.left : PITCH.right;
      const dir = -side;

      // Penalty box
      const penX = side === -1 ? lineX : lineX - PITCH.penaltyDepth;
      ctx.strokeRect(penX, PITCH.cy - PITCH.penaltyHalfW, PITCH.penaltyDepth, PITCH.penaltyHalfW * 2);

      // 6-yard goal area
      const gX = side === -1 ? lineX : lineX - PITCH.goalAreaDepth;
      ctx.strokeRect(gX, PITCH.cy - PITCH.goalAreaHalfW, PITCH.goalAreaDepth, PITCH.goalAreaHalfW * 2);

      // Penalty spot
      const spotX = lineX + dir * PITCH.penaltySpotOffset;
      ctx.beginPath();
      ctx.arc(spotX, PITCH.cy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Penalty arc outside box
      ctx.beginPath();
      if (side === -1) {
        ctx.arc(spotX, PITCH.cy, 58, -0.76, 0.76);
      } else {
        ctx.arc(spotX, PITCH.cy, 58, Math.PI - 0.76, Math.PI + 0.76);
      }
      ctx.stroke();
    }

    // Corner arcs & waving corner flags
    const corners = [
      { x: PITCH.left, y: PITCH.top, a0: 0, a1: Math.PI * 0.5, fx: 1, fy: 1 },
      { x: PITCH.right, y: PITCH.top, a0: Math.PI * 0.5, a1: Math.PI, fx: -1, fy: 1 },
      { x: PITCH.right, y: PITCH.bottom, a0: Math.PI, a1: Math.PI * 1.5, fx: -1, fy: -1 },
      { x: PITCH.left, y: PITCH.bottom, a0: Math.PI * 1.5, a1: Math.PI * 2, fx: 1, fy: -1 },
    ];
    for (const c of corners) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, PITCH.cornerRadius, c.a0, c.a1);
      ctx.stroke();

      // Corner flag
      const wave = Math.sin(this.time * 5 + c.x) * 2.5;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x, c.y - 16);
      ctx.stroke();

      ctx.fillStyle = c.x < PITCH.cx ? TEAMS.home.primary : TEAMS.away.primary;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 16);
      ctx.lineTo(c.x + 11 * c.fx, c.y - 13 + wave);
      ctx.lineTo(c.x, c.y - 9);
      ctx.closePath();
      ctx.fill();
    }

    // Restart spot badge (throw-in / corner / goal kick)
    if (state.phase === 'restart' && state.restartInfo) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      const bx = Math.max(PITCH.left + 60, Math.min(PITCH.right - 60, state.ball.x));
      const by = state.ball.y < PITCH.cy ? state.ball.y + 26 : state.ball.y - 26;
      ctx.beginPath();
      ctx.roundRect(bx - 48, by - 11, 96, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.restartInfo.label, bx, by);
      ctx.restore();
    }
  }

  _drawSkidMarks(ctx, state) {
    for (const skid of state.skidMarks) {
      ctx.strokeStyle = `rgba(14, 52, 28, ${Math.min(0.45, skid.life * 0.12)})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(skid.x1, skid.y1);
      ctx.lineTo(skid.x2, skid.y2);
      ctx.stroke();
    }
  }

  _drawGoalBackLayers(ctx, state) {
    for (const side of ['left', 'right']) {
      const isLeft = side === 'left';
      const lineX = isLeft ? PITCH.left : PITCH.right;
      const backX = isLeft ? lineX - GOAL.depth : lineX + GOAL.depth;

      // Dark net floor shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
      ctx.fillRect(Math.min(lineX, backX), GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);

      // Rippling back net mesh
      const ripple = state.netRipple.side === side ? state.netRipple : null;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
      ctx.lineWidth = 1;

      const rows = 9;
      const cols = 4;
      for (let r = 0; r <= rows; r++) {
        const y = GOAL.top + (r / rows) * (GOAL.bottom - GOAL.top);
        let dispX = 0;
        if (ripple && ripple.intensity > 0) {
          const distY = Math.abs(y - ripple.y);
          dispX = Math.exp(-distY * 0.028) * ripple.intensity * 13 * (isLeft ? -1 : 1);
        }
        ctx.beginPath();
        ctx.moveTo(lineX, y);
        ctx.lineTo(backX + dispX, y);
        ctx.stroke();
      }
      for (let c = 1; c <= cols; c++) {
        const t = c / cols;
        const x = lineX + (backX - lineX) * t;
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const y = GOAL.top + (r / rows) * (GOAL.bottom - GOAL.top);
          let dispX = 0;
          if (ripple && ripple.intensity > 0) {
            const distY = Math.abs(y - ripple.y);
            dispX = Math.exp(-distY * 0.025) * ripple.intensity * 14 * t * (isLeft ? -1 : 1);
          }
          if (r === 0) ctx.moveTo(x + dispX, y);
          else ctx.lineTo(x + dispX, y);
        }
        ctx.stroke();
      }
    }
  }

  _drawGoalFramesAndFrontNet(ctx, state) {
    for (const side of ['left', 'right']) {
      const isLeft = side === 'left';
      const lineX = isLeft ? PITCH.left : PITCH.right;
      const backX = isLeft ? lineX - GOAL.depth : lineX + GOAL.depth;
      const roofOffset = -11; // subtle 2.5D top perspective lift

      // Top roof net lines
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.30)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const y = GOAL.top + (i / 8) * (GOAL.bottom - GOAL.top);
        ctx.beginPath();
        ctx.moveTo(lineX, y + roofOffset * 0.65);
        ctx.lineTo(backX, y);
        ctx.stroke();
      }

      // Back support bars
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(backX, GOAL.top);
      ctx.lineTo(backX, GOAL.bottom);
      ctx.moveTo(lineX, GOAL.top);
      ctx.lineTo(backX, GOAL.top);
      ctx.moveTo(lineX, GOAL.bottom);
      ctx.lineTo(backX, GOAL.bottom);
      ctx.stroke();

      // Crossbar & goalposts
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lineX, GOAL.top);
      ctx.lineTo(lineX + (isLeft ? -3 : 3), GOAL.top + roofOffset);
      ctx.lineTo(lineX + (isLeft ? -3 : 3), GOAL.bottom + roofOffset);
      ctx.lineTo(lineX, GOAL.bottom);
      ctx.stroke();

      // Post caps
      for (const py of [GOAL.top, GOAL.bottom]) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(lineX, py, GOAL.postRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  }

  _drawAimAndPassGuides(ctx, state, input) {
    if (state.phase !== 'playing' && state.phase !== 'kickoff') return;
    const active = state.players.find((p) => p.id === state.controlledId);
    if (!active) return;

    const aimDx = input.aimWorldX - active.x;
    const aimDy = input.aimWorldY - active.y;
    const aimDist = Math.hypot(aimDx, aimDy);
    const dirX = input.hasPointerAim && aimDist > 8 ? aimDx / aimDist : active.facingX;
    const dirY = input.hasPointerAim && aimDist > 8 ? aimDy / aimDist : active.facingY;
    const angle = Math.atan2(dirY, dirX);

    // Subtle directional chevron outside active player's feet
    ctx.save();
    ctx.translate(active.x, active.y);
    ctx.rotate(angle);
    ctx.fillStyle = state.ownerId === active.id ? 'rgba(251, 191, 36, 0.92)' : 'rgba(248, 250, 252, 0.68)';
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.lineTo(19, -5.5);
    ctx.lineTo(21, 0);
    ctx.lineTo(19, 5.5);
    ctx.closePath();
    ctx.fill();

    // Shot charge arc when charging
    if (state.charging && state.shotCharge > 0.04) {
      const span = state.shotCharge * Math.PI * 1.45;
      ctx.strokeStyle = state.shotCharge > 0.76 ? '#f43f5e' : state.shotCharge > 0.45 ? '#fbbf24' : '#34d399';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 23, -span * 0.5, span * 0.5);
      ctx.stroke();
    }
    ctx.restore();

    // Pass target highlight ring & dotted sightline
    if (state.ownerId === active.id && state.passTargetId) {
      const mate = state.players.find((p) => p.id === state.passTargetId);
      if (mate) {
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(active.x, active.y);
        ctx.lineTo(mate.x, mate.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mate.x, mate.y + 4, 18 + Math.sin(this.time * 8) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawPlayer(ctx, state, p) {
    const team = TEAMS[p.team];
    const isControlled = p.id === state.controlledId;
    const isGK = p.role === 'GK';
    const kitPrimary = isGK ? team.gkPrimary : team.primary;
    const kitSecondary = isGK ? team.gkSecondary : team.secondary;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Controlled indicator halo & stamina ring
    if (isControlled) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 5, 19, 13, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Compact stamina arc at bottom of ring
      const stamRatio = Math.max(0, Math.min(1, p.stamina / 100));
      ctx.strokeStyle = stamRatio < 0.25 ? '#fb7185' : '#4ade80';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 17, 13, Math.PI * 0.2, Math.PI * (0.2 + 0.6 * stamRatio));
      ctx.stroke();
    }

    // Turf contact shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 12.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dive or slide tackle tilt
    if (p.diveTimer > 0) {
      ctx.rotate(p.diveDirY * 0.72);
    } else if (p.tackleTimer > 0) {
      ctx.rotate(Math.atan2(p.facingY, p.facingX) * 0.2);
    }

    // Animated cleats / legs
    const speed = Math.hypot(p.vx, p.vy);
    const stride = speed > 16 ? Math.sin(p.stridePhase) * 5.2 : 0;
    const perpX = -p.facingY;
    const perpY = p.facingX;

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(perpX * 4.5 + p.facingX * stride, 6 + perpY * 3 + p.facingY * stride * 0.5, 3.6, 0, Math.PI * 2);
    ctx.arc(-perpX * 4.5 - p.facingX * stride, 6 - perpY * 3 - p.facingY * stride * 0.5, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Torso / Kit Jersey
    ctx.fillStyle = kitPrimary;
    ctx.beginPath();
    ctx.ellipse(0, -1, 11.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = kitSecondary;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Center jersey sash / stripe
    ctx.fillStyle = kitSecondary;
    ctx.fillRect(-2.4, -9.5, 4.8, 17);

    // Head & Hair
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(0, -8.5, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(-p.facingX * 1.4, -10.5 - p.facingY * 1.2, 5.4, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();

    // Squad number badge
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-8, -1.5, 16, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 8.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), 0, 4.3);

    // Controlled player name tag above head
    if (isControlled) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(-30, -27, 60, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 8.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(p.name.toUpperCase(), 0, -20);
    }

    ctx.restore();
  }

  _drawBall(ctx, ball) {
    // High-speed shot comet trail
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const frac = (i + 1) / ball.trail.length;
      const r = PHYSICS.ballRadius * (0.45 + frac * 0.45);
      ctx.fillStyle = `rgba(254, 240, 138, ${frac * 0.28})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z * 0.65, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dynamic height-scaled turf shadow
    const shadowScale = Math.max(0.42, 1 - ball.z / 135);
    ctx.fillStyle = `rgba(2, 6, 23, ${0.42 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(ball.x + ball.z * 0.14, ball.y + 5, PHYSICS.ballRadius * 1.05 * shadowScale, PHYSICS.ballRadius * 0.62 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lofted ball position & perspective scale
    const drawY = ball.y - ball.z * 0.68;
    const r = PHYSICS.ballRadius * (1 + Math.min(0.45, ball.z * 0.0045));

    ctx.save();
    ctx.translate(ball.x, drawY);
    ctx.rotate(ball.rotation);

    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.75, '#e2e8f0');
    grad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Classic soccer pentagon seams
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const px = Math.cos(a) * r * 0.36;
      const py = Math.sin(a) * r * 0.36;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34);
      ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
      ctx.stroke();
    }

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawParticles(ctx, state) {
    for (const pt of state.particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y - pt.z * 0.6, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawSakuraPetals(ctx, state) {
    for (const petal of state.petals) {
      ctx.save();
      ctx.translate(petal.x, petal.y);
      ctx.rotate(petal.angle);
      ctx.globalAlpha = petal.alpha;
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(0, 0, petal.size, petal.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFloodlights(ctx) {
    const towers = [
      { x: 52, y: 42 },
      { x: 1228, y: 42 },
      { x: 52, y: 678 },
      { x: 1228, y: 678 },
    ];
    for (const t of towers) {
      const glow = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, 175);
      glow.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
      glow.addColorStop(0.4, 'rgba(186, 230, 253, 0.06)');
      glow.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 175, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawMinimap(ctx, state) {
    const mw = 172;
    const mh = 82;
    const mx = CANVAS_W - mw - 16;
    const my = CANVAS_H - mh - 10;

    ctx.save();
    ctx.fillStyle = 'rgba(9, 14, 28, 0.88)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 8);
    ctx.fill();
    ctx.stroke();

    const pad = 7;
    const ix = mx + pad;
    const iy = my + pad;
    const iw = mw - pad * 2;
    const ih = mh - pad * 2;

    ctx.fillStyle = '#14532d';
    ctx.fillRect(ix, iy, iw, ih);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ix, iy, iw, ih);
    ctx.beginPath();
    ctx.moveTo(ix + iw * 0.5, iy);
    ctx.lineTo(ix + iw * 0.5, iy + ih);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ix + iw * 0.5, iy + ih * 0.5, 9, 0, Math.PI * 2);
    ctx.stroke();

    for (const p of state.players) {
      const px = ix + ((p.x - PITCH.left) / PITCH.width) * iw;
      const py = iy + ((p.y - PITCH.top) / PITCH.height) * ih;
      ctx.fillStyle = p.team === 'home' ? '#fb7185' : '#60a5fa';
      ctx.beginPath();
      ctx.arc(px, py, p.id === state.controlledId ? 3.5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (p.id === state.controlledId) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    const bx = ix + ((state.ball.x - PITCH.left) / PITCH.width) * iw;
    const by = iy + ((state.ball.y - PITCH.top) / PITCH.height) * ih;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
