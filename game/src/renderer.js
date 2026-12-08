import { CANVAS_H, CANVAS_W, GOAL, GOLD_ZONE, PITCH, PHYSICS } from './constants.js';
import { ATMOSPHERES } from './formations.js';
import {
  drawFloodlightCones,
  drawFourSidedStands,
  drawPassArcsAndShotRibbon,
  drawRainOverlay,
  drawReplayPictureInPicture,
  drawRipplingGoalBack,
  projectPoint,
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
    const atmo = ATMOSPHERES[state.atmosphere] ?? ATMOSPHERES.twilight;
    ctx.save();

    if (state.cameraShake > 0.005) {
      const mag = state.cameraShake * 7;
      ctx.translate(
        Math.sin(this.time * 57) * mag,
        Math.cos(this.time * 43) * mag,
      );
    }

    this._drawStadiumBackdrop(ctx, state, atmo);
    this._drawPitchTurf(ctx, state, atmo);
    this._drawTouchlineLedBoards(ctx, state, atmo, 'near');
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
        this._drawBall(ctx, state, item.data);
      }
    }

    this._drawGoalFramesAndFrontNet(ctx, state);
    this._drawParticles(ctx, state);
    drawRainOverlay(ctx, state);
    this._drawSakuraPetals(ctx, state);
    drawFloodlightCones(ctx, atmo);
    drawReplayPictureInPicture(ctx, state);
    this._drawMinimap(ctx, state);

    ctx.restore();
  }

  _drawStadiumBackdrop(ctx, state, atmo) {
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, atmo.skyTop);
    bg.addColorStop(0.5, atmo.skyMid);
    bg.addColorStop(1, atmo.skyBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    drawFourSidedStands(ctx, state, this.time);
    this._drawTouchlineLedBoards(ctx, state, atmo, 'far');
  }

  _drawTouchlineLedBoards(ctx, state, atmo, edge) {
    const cam = state.camera;
    const boards = [
      { label: `${state.clubs.home.short} ARENA`, color: state.clubs.home.primary },
      { label: 'STRIKER CUP', color: state.clubs.away.primary },
      { label: atmo.short, color: '#047857' },
      { label: 'NOCTURNE LIVE', color: '#b45309' },
    ];
    const segW = PITCH.width / boards.length;
    const wy = edge === 'far' ? PITCH.top - 10 : PITCH.bottom + 15;
    ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < boards.length; i++) {
      const wx0 = PITCH.left + i * segW + 4;
      const wx1 = PITCH.left + (i + 1) * segW - 4;
      const a = projectPoint(wx0, wy, 7, cam);
      const b = projectPoint(wx1, wy, 7, cam);
      const c = projectPoint(wx1, wy, 0, cam);
      const d = projectPoint(wx0, wy, 0, cam);

      ctx.fillStyle = '#090e1c';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = boards[i].color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
      ctx.fillText(boards[i].label, (a.x + c.x) * 0.5, (a.y + c.y) * 0.5 + 0.5);
    }
  }

  _drawPitchTurf(ctx, state, atmo) {
    const cam = state.camera;
    const apTL = projectPoint(PITCH.left - 34, PITCH.top - 6, 0, cam);
    const apTR = projectPoint(PITCH.right + 34, PITCH.top - 6, 0, cam);
    const apBR = projectPoint(PITCH.right + 34, PITCH.bottom + 6, 0, cam);
    const apBL = projectPoint(PITCH.left - 34, PITCH.bottom + 6, 0, cam);

    ctx.fillStyle = atmo.apron;
    ctx.beginPath();
    ctx.moveTo(apTL.x, apTL.y);
    ctx.lineTo(apTR.x, apTR.y);
    ctx.lineTo(apBR.x, apBR.y);
    ctx.lineTo(apBL.x, apBL.y);
    ctx.closePath();
    ctx.fill();

    // Converging perspective mowed grass stripes
    const stripes = 12;
    const stripeW = PITCH.width / stripes;
    for (let i = 0; i < stripes; i++) {
      const x0 = PITCH.left + i * stripeW;
      const x1 = x0 + stripeW + 0.6;
      const tl = projectPoint(x0, PITCH.top, 0, cam);
      const tr = projectPoint(x1, PITCH.top, 0, cam);
      const br = projectPoint(x1, PITCH.bottom, 0, cam);
      const bl = projectPoint(x0, PITCH.bottom, 0, cam);

      ctx.fillStyle = i % 2 === 0 ? atmo.turfA : atmo.turfB;
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y);
      ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(bl.x, bl.y);
      ctx.closePath();
      ctx.fill();
    }

    // Center pitch sheen (extra wet specular reflection in rain)
    const center = projectPoint(PITCH.cx, PITCH.cy, 0, cam);
    const sheen = ctx.createRadialGradient(center.x, center.y, 40, center.x, center.y, 540);
    sheen.addColorStop(0, atmo.rain ? 'rgba(186, 230, 253, 0.16)' : 'rgba(134, 239, 172, 0.11)');
    sheen.addColorStop(1, 'rgba(2, 6, 23, 0.25)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(apTL.x, apTL.y);
    ctx.lineTo(apTR.x, apTR.y);
    ctx.lineTo(apBR.x, apBR.y);
    ctx.lineTo(apBL.x, apBL.y);
    ctx.closePath();
    ctx.fill();
  }

  _strokeWorldPoly(ctx, pts, cam, close = false) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = projectPoint(pts[i].x, pts[i].y, pts[i].z ?? 0, cam);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    if (close) ctx.closePath();
    ctx.stroke();
  }

  _drawProjectedArc(ctx, cx, cy, r, a0, a1, cam, segments = 24) {
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const a = a0 + ((a1 - a0) * i) / segments;
      const p = projectPoint(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0, cam);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  _drawPitchMarkings(ctx, state) {
    const cam = state.camera;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 2.1;

    // Outer boundary
    this._strokeWorldPoly(
      ctx,
      [
        { x: PITCH.left, y: PITCH.top },
        { x: PITCH.right, y: PITCH.top },
        { x: PITCH.right, y: PITCH.bottom },
        { x: PITCH.left, y: PITCH.bottom },
      ],
      cam,
      true,
    );

    // Halfway line & perspective center circle
    this._strokeWorldPoly(ctx, [{ x: PITCH.cx, y: PITCH.top }, { x: PITCH.cx, y: PITCH.bottom }], cam);
    this._drawProjectedArc(ctx, PITCH.cx, PITCH.cy, PITCH.centerRadius, 0, Math.PI * 2, cam, 36);

    const cSpot = projectPoint(PITCH.cx, PITCH.cy, 0, cam);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cSpot.x, cSpot.y, 4 * cSpot.scale, 3.2 * cSpot.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      const lineX = side === -1 ? PITCH.left : PITCH.right;
      const dir = -side;

      const penInnerX = lineX + dir * PITCH.penaltyDepth;
      this._strokeWorldPoly(
        ctx,
        [
          { x: lineX, y: PITCH.cy - PITCH.penaltyHalfW },
          { x: penInnerX, y: PITCH.cy - PITCH.penaltyHalfW },
          { x: penInnerX, y: PITCH.cy + PITCH.penaltyHalfW },
          { x: lineX, y: PITCH.cy + PITCH.penaltyHalfW },
        ],
        cam,
      );

      const gInnerX = lineX + dir * PITCH.goalAreaDepth;
      this._strokeWorldPoly(
        ctx,
        [
          { x: lineX, y: PITCH.cy - PITCH.goalAreaHalfW },
          { x: gInnerX, y: PITCH.cy - PITCH.goalAreaHalfW },
          { x: gInnerX, y: PITCH.cy + PITCH.goalAreaHalfW },
          { x: lineX, y: PITCH.cy + PITCH.goalAreaHalfW },
        ],
        cam,
      );

      const spotX = lineX + dir * PITCH.penaltySpotOffset;
      const sp = projectPoint(spotX, PITCH.cy, 0, cam);
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 3.2 * sp.scale, 2.6 * sp.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (side === -1) this._drawProjectedArc(ctx, spotX, PITCH.cy, 58, -0.76, 0.76, cam, 18);
      else this._drawProjectedArc(ctx, spotX, PITCH.cy, 58, Math.PI - 0.76, Math.PI + 0.76, cam, 18);
    }

    // Corner arcs & waving 3D corner flags
    const corners = [
      { x: PITCH.left, y: PITCH.top, a0: 0, a1: Math.PI * 0.5, fx: 1 },
      { x: PITCH.right, y: PITCH.top, a0: Math.PI * 0.5, a1: Math.PI, fx: -1 },
      { x: PITCH.right, y: PITCH.bottom, a0: Math.PI, a1: Math.PI * 1.5, fx: -1 },
      { x: PITCH.left, y: PITCH.bottom, a0: Math.PI * 1.5, a1: Math.PI * 2, fx: 1 },
    ];
    for (const c of corners) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2;
      this._drawProjectedArc(ctx, c.x, c.y, PITCH.cornerRadius, c.a0, c.a1, cam, 10);

      const base = projectPoint(c.x, c.y, 0, cam);
      const top = projectPoint(c.x, c.y, 17, cam);
      const wave = Math.sin(this.time * 5.2 + c.x) * 2.6;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();

      ctx.fillStyle = c.x < PITCH.cx ? state.clubs.home.primary : state.clubs.away.primary;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(top.x + 11 * c.fx, top.y + 3 + wave);
      ctx.lineTo(top.x, top.y + 7);
      ctx.closePath();
      ctx.fill();
    }

    if (state.phase === 'restart' && state.restartInfo) {
      const bp = projectPoint(state.ball.x, state.ball.y, 0, cam);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      const bx = Math.max(90, Math.min(CANVAS_W - 90, bp.x));
      const by = state.ball.y < PITCH.cy ? bp.y + 28 : bp.y - 28;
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
    const cam = state.camera;
    for (const skid of state.skidMarks) {
      const p1 = projectPoint(skid.x1, skid.y1, 0, cam);
      const p2 = projectPoint(skid.x2, skid.y2, 0, cam);
      ctx.strokeStyle = `rgba(14, 52, 28, ${Math.min(0.48, skid.life * 0.13)})`;
      ctx.lineWidth = 4.8 * p1.scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
  }

  _drawGoalFramesAndFrontNet(ctx, state) {
    const cam = state.camera;
    for (const side of ['left', 'right']) {
      const isLeft = side === 'left';
      const lineX = isLeft ? PITCH.left : PITCH.right;
      const backX = isLeft ? lineX - GOAL.depth : lineX + GOAL.depth;

      const fTopBot = projectPoint(lineX, GOAL.top, 0, cam);
      const fTopTop = projectPoint(lineX, GOAL.top, GOAL.height, cam);
      const fBotBot = projectPoint(lineX, GOAL.bottom, 0, cam);
      const fBotTop = projectPoint(lineX, GOAL.bottom, GOAL.height, cam);
      const bTopBot = projectPoint(backX, GOAL.top, 0, cam);
      const bTopTop = projectPoint(backX, GOAL.top, GOAL.height * 0.78, cam);
      const bBotBot = projectPoint(backX, GOAL.bottom, 0, cam);
      const bBotTop = projectPoint(backX, GOAL.bottom, GOAL.height * 0.78, cam);

      // Angled 3D side-net mesh
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.30)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const f = i / 5;
        // Top roof net
        const y = GOAL.top + f * (GOAL.bottom - GOAL.top);
        const rA = projectPoint(lineX, y, GOAL.height, cam);
        const rB = projectPoint(backX, y, GOAL.height * 0.78, cam);
        ctx.beginPath();
        ctx.moveTo(rA.x, rA.y);
        ctx.lineTo(rB.x, rB.y);
        ctx.stroke();
      }

      // Back stanchions
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(bTopBot.x, bTopBot.y);
      ctx.lineTo(bTopTop.x, bTopTop.y);
      ctx.lineTo(bBotTop.x, bBotTop.y);
      ctx.lineTo(bBotBot.x, bBotBot.y);
      ctx.moveTo(fTopTop.x, fTopTop.y);
      ctx.lineTo(bTopTop.x, bTopTop.y);
      ctx.moveTo(fBotTop.x, fBotTop.y);
      ctx.lineTo(bBotTop.x, bBotTop.y);
      ctx.moveTo(fTopBot.x, fTopBot.y);
      ctx.lineTo(bTopBot.x, bTopBot.y);
      ctx.moveTo(fBotBot.x, fBotBot.y);
      ctx.lineTo(bBotBot.x, bBotBot.y);
      ctx.stroke();

      // Main 3D white posts & elevated crossbar
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(fTopBot.x, fTopBot.y);
      ctx.lineTo(fTopTop.x, fTopTop.y);
      ctx.lineTo(fBotTop.x, fBotTop.y);
      ctx.lineTo(fBotBot.x, fBotBot.y);
      ctx.stroke();

      for (const basePt of [fTopBot, fBotBot]) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(basePt.x, basePt.y, 4.5 * basePt.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawAimAndPassGuides(ctx, state, input) {
    if (state.phase !== 'playing' && state.phase !== 'kickoff' && state.phase !== 'shootout') return;
    const active = state.players.find((p) => p.id === state.controlledId);
    if (!active) return;

    const cam = state.camera;
    const ap = projectPoint(active.x, active.y, 0, cam);

    const aimDx = input.aimWorldX - active.x;
    const aimDy = input.aimWorldY - active.y;
    const aimDist = Math.hypot(aimDx, aimDy);
    const dirX = input.hasPointerAim && aimDist > 8 ? aimDx / aimDist : active.facingX;
    const dirY = input.hasPointerAim && aimDist > 8 ? aimDy / aimDist : active.facingY;
    const angle = Math.atan2(dirY, dirX);

    ctx.save();
    ctx.translate(ap.x, ap.y);
    ctx.scale(ap.scale, ap.scale);
    ctx.rotate(angle);
    ctx.fillStyle = state.ownerId === active.id ? 'rgba(251, 191, 36, 0.94)' : 'rgba(248, 250, 252, 0.72)';
    ctx.beginPath();
    ctx.moveTo(29, 0);
    ctx.lineTo(20, -5.8);
    ctx.lineTo(22.5, 0);
    ctx.lineTo(20, 5.8);
    ctx.closePath();
    ctx.fill();

    if (state.charging && state.shotCharge > 0.04) {
      const maxSpan = Math.PI * 1.45;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, -maxSpan * 0.5, maxSpan * 0.5);
      ctx.stroke();

      const gStart = -maxSpan * 0.5 + GOLD_ZONE.min * maxSpan;
      const gEnd = -maxSpan * 0.5 + GOLD_ZONE.max * maxSpan;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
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
        const mp = projectPoint(mate.x, mate.y, 0, cam);
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.44)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ap.x, ap.y);
        ctx.lineTo(mp.x, mp.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = 'rgba(34, 211, 238, 0.90)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(mp.x, mp.y + 4, (18 + Math.sin(this.time * 8) * 1.5) * mp.scale, 13 * mp.scale, 0, 0, Math.PI * 2);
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
    const sp = projectPoint(p.x, p.y, 0, state.camera);

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.scale(sp.scale, sp.scale);

    if (isControlled) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.94)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 5, 19, 12.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      const stamRatio = Math.max(0, Math.min(1, p.stamina / 100));
      ctx.strokeStyle = stamRatio < 0.25 ? '#fb7185' : '#4ade80';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 17, 13, Math.PI * 0.2, Math.PI * (0.2 + 0.6 * stamRatio));
      ctx.stroke();
    }

    // Directional stadium drop shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-2, 9, 13.5, 7.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.diveTimer > 0) {
      ctx.rotate(p.diveDirY * 0.9);
    } else if (p.tackleTimer > 0) {
      ctx.rotate(Math.atan2(p.facingY, p.facingX) * 0.24);
    }

    const speed = Math.hypot(p.vx, p.vy);
    const stride = speed > 16 ? Math.sin(p.stridePhase) * 5.6 : 0;
    const perpX = -p.facingY;
    const perpY = p.facingX;

    // Animated cleats
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(perpX * 4.8 + p.facingX * stride, 6 + perpY * 3.2 + p.facingY * stride * 0.55, 3.7, 0, Math.PI * 2);
    ctx.arc(-perpX * 4.8 - p.facingX * stride, 6 - perpY * 3.2 - p.facingY * stride * 0.55, 3.7, 0, Math.PI * 2);
    ctx.fill();

    // Articulated shoulders & kit torso with collar + stripes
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

    ctx.fillStyle = kitSecondary;
    ctx.fillRect(-3.6, -8.5, 2.8, 15);
    ctx.fillRect(1.2, -8.5, 2.8, 15);

    if (isGK) {
      const reach = p.diveTimer > 0 ? 19 : 13;
      ctx.strokeStyle = kitPrimary;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(p.facingX * 8, -reach);
      ctx.moveTo(0, 7);
      ctx.lineTo(p.facingX * 8, reach);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.facingX * 8, -reach, 3.5, 0, Math.PI * 2);
      ctx.arc(p.facingX * 8, reach, 3.5, 0, Math.PI * 2);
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

    // Crisp jersey number
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-8, -1.5, 16, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), 0, 4.3);

    if (p.yellowCards > 0) {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.fillRect(11, -16, 6, 8);
      ctx.strokeRect(11, -16, 6, 8);
    }

    if (isControlled) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.beginPath();
      ctx.roundRect(-32, -28, 64, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 8.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(p.name.toUpperCase(), 0, -21);
    }

    ctx.restore();
  }

  _drawBall(ctx, state, ball) {
    const cam = state.camera;
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const pt = projectPoint(t.x, t.y, t.z, cam);
      const frac = (i + 1) / ball.trail.length;
      const r = PHYSICS.ballRadius * (0.45 + frac * 0.45) * pt.scale;
      ctx.fillStyle = ball.isGoldShot
        ? `rgba(251, 191, 36, ${frac * 0.42})`
        : `rgba(254, 240, 138, ${frac * 0.28})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const ground = projectPoint(ball.x + ball.z * 0.14, ball.y + 4, 0, cam);
    const air = projectPoint(ball.x, ball.y, ball.z, cam);
    const shadowScale = Math.max(0.40, 1 - ball.z / 135);

    ctx.fillStyle = `rgba(2, 6, 23, ${0.46 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.y, PHYSICS.ballRadius * 1.08 * shadowScale * ground.scale, PHYSICS.ballRadius * 0.62 * shadowScale * ground.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const r = PHYSICS.ballRadius * (1 + Math.min(0.48, ball.z * 0.005)) * air.scale;
    if (ball.z > 12) {
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(air.x, air.y + r);
      ctx.lineTo(ground.x, ground.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(air.x, air.y);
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
    const cam = state.camera;
    for (const pt of state.particles) {
      const sp = projectPoint(pt.x, pt.y, pt.z, cam);
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pt.size * sp.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawSakuraPetals(ctx, state) {
    const color = state.atmosphere === 'sunset' ? '#fde68a' : '#fbcfe8';
    for (const petal of state.petals) {
      ctx.save();
      ctx.translate(petal.x, petal.y);
      ctx.rotate(petal.angle);
      ctx.globalAlpha = state.atmosphere === 'rain' ? petal.alpha * 0.25 : petal.alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, petal.size, petal.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawMinimap(ctx, state) {
    const mw = 172;
    const mh = 80;
    const mx = CANVAS_W - mw - 14;
    const my = CANVAS_H - mh - 8;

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
