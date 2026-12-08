import { CANVAS_H, CANVAS_W, GOAL, GOLD_ZONE, PITCH, PHYSICS } from './constants.js';
import {
  drawFloodlightCones,
  drawFourSidedStands,
  drawPassArcsAndShotRibbon,
  drawReplayPictureInPicture,
  drawRipplingGoalBack,
} from './effects.js';

export class StadiumRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  render(state, input, dt) {
    this.time += dt;
    const ctx = this.ctx;
    ctx.save();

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
    drawRipplingGoalBack(ctx, state);
    drawPassArcsAndShotRibbon(ctx, state);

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

    this._drawGoalFramesAndFrontNet(ctx);
    this._drawParticles(ctx, state);
    this._drawSakuraPetals(ctx, state);
    drawFloodlightCones(ctx);
    drawReplayPictureInPicture(ctx, state);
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

    drawFourSidedStands(ctx, state, this.time);

    const boards = [
      { label: `${state.clubs.home.short} ARENA`, color: state.clubs.home.primary },
      { label: 'STRIKER LEAGUE', color: state.clubs.away.primary },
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
        ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
        ctx.fillText(boards[i].label, bx + boardW * 0.5, by + 5.5);
      }
    }
  }

  _drawPitchTurf(ctx) {
    ctx.fillStyle = '#14452b';
    ctx.fillRect(PITCH.left - 34, PITCH.top - 5, PITCH.width + 68, PITCH.height + 10);

    const stripes = 12;
    const stripeW = PITCH.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1b643b' : '#217345';
      ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 0.5, PITCH.height);
    }

    const sheen = ctx.createRadialGradient(PITCH.cx, PITCH.cy, 60, PITCH.cx, PITCH.cy, 580);
    sheen.addColorStop(0, 'rgba(134, 239, 172, 0.11)');
    sheen.addColorStop(1, 'rgba(2, 6, 23, 0.24)');
    ctx.fillStyle = sheen;
    ctx.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  }

  _drawPitchMarkings(ctx, state) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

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

    for (const side of [-1, 1]) {
      const lineX = side === -1 ? PITCH.left : PITCH.right;
      const dir = -side;
      const penX = side === -1 ? lineX : lineX - PITCH.penaltyDepth;
      ctx.strokeRect(penX, PITCH.cy - PITCH.penaltyHalfW, PITCH.penaltyDepth, PITCH.penaltyHalfW * 2);

      const gX = side === -1 ? lineX : lineX - PITCH.goalAreaDepth;
      ctx.strokeRect(gX, PITCH.cy - PITCH.goalAreaHalfW, PITCH.goalAreaDepth, PITCH.goalAreaHalfW * 2);

      const spotX = lineX + dir * PITCH.penaltySpotOffset;
      ctx.beginPath();
      ctx.arc(spotX, PITCH.cy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      if (side === -1) ctx.arc(spotX, PITCH.cy, 58, -0.76, 0.76);
      else ctx.arc(spotX, PITCH.cy, 58, Math.PI - 0.76, Math.PI + 0.76);
      ctx.stroke();
    }

    const corners = [
      { x: PITCH.left, y: PITCH.top, a0: 0, a1: Math.PI * 0.5, fx: 1 },
      { x: PITCH.right, y: PITCH.top, a0: Math.PI * 0.5, a1: Math.PI, fx: -1 },
      { x: PITCH.right, y: PITCH.bottom, a0: Math.PI, a1: Math.PI * 1.5, fx: -1 },
      { x: PITCH.left, y: PITCH.bottom, a0: Math.PI * 1.5, a1: Math.PI * 2, fx: 1 },
    ];
    for (const c of corners) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(c.x, c.y, PITCH.cornerRadius, c.a0, c.a1);
      ctx.stroke();

      const wave = Math.sin(this.time * 5 + c.x) * 2.5;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x, c.y - 16);
      ctx.stroke();

      ctx.fillStyle = c.x < PITCH.cx ? state.clubs.home.primary : state.clubs.away.primary;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y - 16);
      ctx.lineTo(c.x + 11 * c.fx, c.y - 13 + wave);
      ctx.lineTo(c.x, c.y - 9);
      ctx.closePath();
      ctx.fill();
    }

    if (state.phase === 'restart' && state.restartInfo) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      const bx = Math.max(PITCH.left + 68, Math.min(PITCH.right - 68, state.ball.x));
      const by = state.ball.y < PITCH.cy ? state.ball.y + 28 : state.ball.y - 28;
      ctx.beginPath();
      ctx.roundRect(bx - 52, by - 11, 104, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.restartInfo.label, bx, by);
      ctx.restore();
    }
  }

  _drawSkidMarks(ctx, state) {
    for (const skid of state.skidMarks) {
      ctx.strokeStyle = `rgba(14, 52, 28, ${Math.min(0.48, skid.life * 0.13)})`;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(skid.x1, skid.y1);
      ctx.lineTo(skid.x2, skid.y2);
      ctx.stroke();
    }
  }

  _drawGoalFramesAndFrontNet(ctx) {
    for (const side of ['left', 'right']) {
      const isLeft = side === 'left';
      const lineX = isLeft ? PITCH.left : PITCH.right;
      const backX = isLeft ? lineX - GOAL.depth : lineX + GOAL.depth;
      const roofOffset = -11;

      ctx.strokeStyle = 'rgba(241, 245, 249, 0.30)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const y = GOAL.top + (i / 8) * (GOAL.bottom - GOAL.top);
        ctx.beginPath();
        ctx.moveTo(lineX, y + roofOffset * 0.65);
        ctx.lineTo(backX, y);
        ctx.stroke();
      }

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

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lineX, GOAL.top);
      ctx.lineTo(lineX + (isLeft ? -3 : 3), GOAL.top + roofOffset);
      ctx.lineTo(lineX + (isLeft ? -3 : 3), GOAL.bottom + roofOffset);
      ctx.lineTo(lineX, GOAL.bottom);
      ctx.stroke();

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
    if (state.phase !== 'playing' && state.phase !== 'kickoff' && state.phase !== 'shootout') return;
    const active = state.players.find((p) => p.id === state.controlledId);
    if (!active) return;

    const aimDx = input.aimWorldX - active.x;
    const aimDy = input.aimWorldY - active.y;
    const aimDist = Math.hypot(aimDx, aimDy);
    const dirX = input.hasPointerAim && aimDist > 8 ? aimDx / aimDist : active.facingX;
    const dirY = input.hasPointerAim && aimDist > 8 ? aimDy / aimDist : active.facingY;
    const angle = Math.atan2(dirY, dirX);

    ctx.save();
    ctx.translate(active.x, active.y);
    ctx.rotate(angle);
    ctx.fillStyle = state.ownerId === active.id ? 'rgba(251, 191, 36, 0.94)' : 'rgba(248, 250, 252, 0.72)';
    ctx.beginPath();
    ctx.moveTo(29, 0);
    ctx.lineTo(20, -5.8);
    ctx.lineTo(22.5, 0);
    ctx.lineTo(20, 5.8);
    ctx.closePath();
    ctx.fill();

    // Shot charge arc with gold sweet-spot band
    if (state.charging && state.shotCharge > 0.04) {
      const maxSpan = Math.PI * 1.45;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, -maxSpan * 0.5, maxSpan * 0.5);
      ctx.stroke();

      // Gold sweet-spot zone marker
      const gStart = -maxSpan * 0.5 + GOLD_ZONE.min * maxSpan;
      const gEnd = -maxSpan * 0.5 + GOLD_ZONE.max * maxSpan;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, gStart, gEnd);
      ctx.stroke();

      const inGold = state.shotCharge >= GOLD_ZONE.min && state.shotCharge <= GOLD_ZONE.max;
      ctx.strokeStyle = inGold ? '#fbbf24' : state.shotCharge > GOLD_ZONE.max ? '#f43f5e' : '#34d399';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 24, -maxSpan * 0.5, -maxSpan * 0.5 + state.shotCharge * maxSpan);
      ctx.stroke();
    }
    ctx.restore();

    if (state.ownerId === active.id && state.passTargetId) {
      const mate = state.players.find((p) => p.id === state.passTargetId);
      if (mate) {
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(active.x, active.y);
        ctx.lineTo(mate.x, mate.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.90)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(mate.x, mate.y + 4, 18 + Math.sin(this.time * 8) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawPlayer(ctx, state, p) {
    const club = state.clubs[p.team];
    const isControlled = p.id === state.controlledId;
    const isGK = p.role === 'GK';
    const kitPrimary = isGK ? club.gkPrimary : club.primary;
    const kitSecondary = isGK ? club.gkSecondary : club.secondary;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (isControlled) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.94)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 5, 19, 13, 0, 0, Math.PI * 2);
      ctx.stroke();

      const stamRatio = Math.max(0, Math.min(1, p.stamina / 100));
      ctx.strokeStyle = stamRatio < 0.25 ? '#fb7185' : '#4ade80';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 17, 13, Math.PI * 0.2, Math.PI * (0.2 + 0.6 * stamRatio));
      ctx.stroke();
    }

    // Directional soft drop shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-2, 9, 13.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.diveTimer > 0) {
      ctx.rotate(p.diveDirY * 0.85);
    } else if (p.tackleTimer > 0) {
      ctx.rotate(Math.atan2(p.facingY, p.facingX) * 0.22);
    }

    const speed = Math.hypot(p.vx, p.vy);
    const stride = speed > 16 ? Math.sin(p.stridePhase) * 5.6 : 0;
    const perpX = -p.facingY;
    const perpY = p.facingX;

    // Animated running legs / cleats
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(perpX * 4.8 + p.facingX * stride, 6 + perpY * 3.2 + p.facingY * stride * 0.55, 3.7, 0, Math.PI * 2);
    ctx.arc(-perpX * 4.8 - p.facingX * stride, 6 - perpY * 3.2 - p.facingY * stride * 0.55, 3.7, 0, Math.PI * 2);
    ctx.fill();

    // Articulated angled shoulders & torso
    const faceAngle = Math.atan2(p.facingY, p.facingX);
    ctx.save();
    ctx.rotate(faceAngle * 0.22);
    ctx.fillStyle = kitPrimary;
    ctx.beginPath();
    ctx.roundRect(-12.5, -9, 25, 16, 7);
    ctx.fill();
    ctx.strokeStyle = kitSecondary;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Dual kit stripe accent
    ctx.fillStyle = kitSecondary;
    ctx.fillRect(-3.6, -8.5, 2.8, 15);
    ctx.fillRect(1.2, -8.5, 2.8, 15);

    // Outstretched goalkeeper arms & contrasting gloves
    if (isGK) {
      const reach = p.diveTimer > 0 ? 18 : 13;
      ctx.strokeStyle = kitPrimary;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(p.facingX * 7, -reach);
      ctx.moveTo(0, 7);
      ctx.lineTo(p.facingX * 7, reach);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.facingX * 7, -reach, 3.4, 0, Math.PI * 2);
      ctx.arc(p.facingX * 7, reach, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Head & Hair
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(0, -9, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.arc(-p.facingX * 1.4, -11 - p.facingY * 1.2, 5.4, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();

    // Legible squad number badge
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-8, -1.5, 16, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), 0, 4.3);

    // Yellow card icon beside booked player
    if (p.yellowCards > 0) {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.fillRect(11, -16, 6, 8);
      ctx.strokeRect(11, -16, 6, 8);
    }

    if (isControlled) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(-32, -28, 64, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(p.name.toUpperCase(), 0, -21);
    }

    ctx.restore();
  }

  _drawBall(ctx, ball) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const frac = (i + 1) / ball.trail.length;
      const r = PHYSICS.ballRadius * (0.45 + frac * 0.45);
      ctx.fillStyle = ball.isGoldShot
        ? `rgba(251, 191, 36, ${frac * 0.42})`
        : `rgba(254, 240, 138, ${frac * 0.28})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - t.z * 0.72, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distinct ground shadow separated from lofted ball altitude
    const shadowScale = Math.max(0.40, 1 - ball.z / 135);
    ctx.fillStyle = `rgba(2, 6, 23, ${0.46 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(ball.x + ball.z * 0.14, ball.y + 5, PHYSICS.ballRadius * 1.08 * shadowScale, PHYSICS.ballRadius * 0.64 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawY = ball.y - ball.z * 0.72;
    const r = PHYSICS.ballRadius * (1 + Math.min(0.5, ball.z * 0.005));

    // Subtle elevation connector when ball is high in flight
    if (ball.z > 14) {
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ball.x, drawY + r);
      ctx.lineTo(ball.x + ball.z * 0.12, ball.y + 4);
      ctx.stroke();
      ctx.restore();
    }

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

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.68)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34);
      ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
      ctx.stroke();
    }

    ctx.strokeStyle = ball.isGoldShot ? '#fbbf24' : '#0f172a';
    ctx.lineWidth = ball.isGoldShot ? 1.8 : 1.3;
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

  _drawMinimap(ctx, state) {
    const mw = 172;
    const mh = 82;
    const mx = CANVAS_W - mw - 16;
    const my = CANVAS_H - mh - 10;

    ctx.save();
    ctx.fillStyle = 'rgba(9, 14, 28, 0.90)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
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
      ctx.fillStyle = p.team === 'home' ? state.clubs.home.primary : state.clubs.away.primary;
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
