import { GOAL, PITCH, createSeededRng } from './constants.js';
import { ATMOSPHERES } from './formations.js';

const SY_CENTER = 352;

/**
 * Projects flat pitch world coordinates (wx, wy, wz) into TV-broadcast 2.5D screen coordinates.
 */
export function projectPoint(wx, wy, wz = 0, cam = { x: 0, zoom: 1 }) {
  const t = (wy - PITCH.top) / PITCH.height;
  const depthScale = 0.87 + t * 0.19;
  const yScale = 0.81 + t * 0.12;
  const zoom = cam.zoom || 1;
  const sx = 640 + (wx - PITCH.cx - (cam.x || 0)) * depthScale * zoom;
  const sy = SY_CENTER + (wy - PITCH.cy) * yScale * zoom - wz * 0.96 * depthScale * zoom;
  return { x: sx, y: sy, scale: depthScale * zoom, t };
}

/**
 * Unprojects screen coordinates (sx, sy) back onto the z=0 pitch plane for accurate mouse aiming.
 */
export function unprojectScreen(sx, sy, cam = { x: 0, zoom: 1 }) {
  const zoom = cam.zoom || 1;
  let wy = PITCH.cy + (sy - SY_CENTER) / (0.87 * zoom);
  for (let i = 0; i < 4; i++) {
    const t = (wy - PITCH.top) / PITCH.height;
    wy = PITCH.cy + (sy - SY_CENTER) / ((0.81 + t * 0.12) * zoom);
  }
  const t = (wy - PITCH.top) / PITCH.height;
  const depthScale = 0.87 + t * 0.19;
  const wx = PITCH.cx + (cam.x || 0) + (sx - 640) / (depthScale * zoom);
  return { x: wx, y: wy };
}

/**
 * Builds 4-sided stadium stands, crowd spectators, procedural rain drops, and replay buffers.
 */
export function createEffectsState(seed = 7, homeClub, awayClub, atmosphereId = 'twilight') {
  const rng = createSeededRng(seed + 137);
  const spectators = [];

  const bands = [
    { x0: 145, x1: 1135, y0: 90, y1: 100, count: 62, side: 'top' },
    { x0: 135, x1: 1145, y0: 105, y1: 114, count: 64, side: 'top' },
    { x0: 445, x1: 1075, y0: 616, y1: 627, count: 36, side: 'bottom' },
    { x0: 26, x1: 42, y0: 146, y1: 576, count: 20, side: 'left' },
    { x0: 1236, x1: 1252, y0: 146, y1: 576, count: 20, side: 'right' },
  ];

  for (const band of bands) {
    const isVert = band.side === 'left' || band.side === 'right';
    for (let i = 0; i < band.count; i++) {
      const t = i / Math.max(1, band.count - 1);
      const x = isVert ? band.x0 + rng() * (band.x1 - band.x0) : band.x0 + t * (band.x1 - band.x0) + (rng() - 0.5) * 5;
      const y = isVert ? band.y0 + t * (band.y1 - band.y0) + (rng() - 0.5) * 5 : band.y0 + rng() * (band.y1 - band.y0);
      const isHomeFan =
        band.side === 'left' ? rng() < 0.88 :
        band.side === 'right' ? rng() < 0.14 :
        t < 0.5 ? rng() < 0.84 : rng() < 0.18;
      const club = isHomeFan ? homeClub : awayClub;
      spectators.push({
        x,
        y,
        color: rng() < 0.68 ? club.primary : club.trim,
        scarfColor: club.secondary,
        phase: rng() * Math.PI * 2,
        hasScarf: rng() < 0.36,
      });
    }
  }

  const rainDrops = [];
  if (ATMOSPHERES[atmosphereId]?.rain) {
    for (let i = 0; i < 165; i++) {
      rainDrops.push({
        x: rng() * 1360,
        y: rng() * 760,
        len: 12 + rng() * 14,
        speed: 620 + rng() * 240,
        alpha: 0.18 + rng() * 0.25,
      });
    }
  }

  return {
    spectators,
    rainDrops,
    flashes: [],
    passArcs: [],
    shotRibbon: [],
    dustPuffs: [],
    replayBuffer: [],
    replayFrames: [],
    replayCursor: 0,
  };
}

export function triggerCameraFlashes(effects, rng, count = 14) {
  for (let i = 0; i < count; i++) {
    const pick = effects.spectators[Math.floor(rng() * effects.spectators.length)];
    if (!pick) continue;
    effects.flashes.push({
      x: pick.x,
      y: pick.y,
      radius: 10 + rng() * 14,
      life: 0.25 + rng() * 0.45,
      maxLife: 0.7,
    });
  }
}

export function addPassArc(effects, fromX, fromY, toX, toY, isLob, color) {
  effects.passArcs.push({
    x0: fromX,
    y0: fromY,
    x1: toX,
    y1: toY,
    isLob,
    color,
    life: 0.95,
    maxLife: 0.95,
  });
}

export function spawnDustPuff(effects, rng, x, y, count = 4, color = 'rgba(226, 232, 240, 0.55)') {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const s = 18 + rng() * 44;
    effects.dustPuffs.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      size: 2.5 + rng() * 3.2,
      color,
      life: 0.35 + rng() * 0.25,
      maxLife: 0.6,
    });
  }
}

export function spawnRainSplash(effects, rng, x, y, count = 6) {
  spawnDustPuff(effects, rng, x, y, count, 'rgba(186, 230, 253, 0.72)');
}

export function updateEffects(state, dt) {
  const fx = state.effects;
  if (!fx) return;

  for (const drop of fx.rainDrops) {
    drop.x -= drop.speed * 0.24 * dt;
    drop.y += drop.speed * dt;
    if (drop.y > 750) {
      drop.y = -25;
      drop.x = state.rng() * 1360;
    }
    if (drop.x < -30) drop.x += 1360;
  }

  for (let i = fx.flashes.length - 1; i >= 0; i--) {
    fx.flashes[i].life -= dt;
    if (fx.flashes[i].life <= 0) fx.flashes.splice(i, 1);
  }
  for (let i = fx.passArcs.length - 1; i >= 0; i--) {
    fx.passArcs[i].life -= dt;
    if (fx.passArcs[i].life <= 0) fx.passArcs.splice(i, 1);
  }
  for (let i = fx.dustPuffs.length - 1; i >= 0; i--) {
    const d = fx.dustPuffs[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.size += dt * 7;
    d.life -= dt;
    if (d.life <= 0) fx.dustPuffs.splice(i, 1);
  }

  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if ((speed > 310 || b.z > 9) && !state.ownerId) {
    fx.shotRibbon.push({
      x: b.x,
      y: b.y,
      z: b.z,
      gold: Boolean(b.isGoldShot),
      life: 0.52,
      maxLife: 0.52,
    });
    if (fx.shotRibbon.length > 22) fx.shotRibbon.shift();
  }
  for (let i = fx.shotRibbon.length - 1; i >= 0; i--) {
    fx.shotRibbon[i].life -= dt;
    if (fx.shotRibbon[i].life <= 0) fx.shotRibbon.splice(i, 1);
  }
}

export function recordReplaySnapshot(state) {
  const fx = state.effects;
  if (!fx) return;
  fx.replayBuffer.push({
    ball: { x: state.ball.x, y: state.ball.y, z: state.ball.z },
    players: state.players.map((p) => ({ id: p.id, x: p.x, y: p.y, vx: p.vx, vy: p.vy })),
  });
  if (fx.replayBuffer.length > 110) fx.replayBuffer.shift();
}

export function freezeGoalReplayClip(state) {
  const fx = state.effects;
  if (!fx) return;
  fx.replayFrames = fx.replayBuffer.slice(-84);
  fx.replayCursor = 0;
}

export function drawFourSidedStands(ctx, state, time) {
  const fx = state.effects;
  if (!fx) return;

  // 4-sided stadium stands
  ctx.fillStyle = '#11182c';
  ctx.fillRect(104, 82, 1072, 38);     // Far north stand
  ctx.fillRect(435, 608, 650, 26);     // Near south stand
  ctx.fillRect(14, 134, 40, 456);      // West stand
  ctx.fillRect(1226, 134, 40, 456);    // East stand

  // Far sideline team dugouts with animated bench silhouettes
  for (const side of ['home', 'away']) {
    const club = state.clubs[side];
    const dx = side === 'home' ? 230 : 870;
    const dy = 118;
    ctx.fillStyle = '#0b1222';
    ctx.strokeStyle = club.primary;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(dx, dy, 178, 15, 4);
    ctx.fill();
    ctx.stroke();

    // Animated bench coaches & subs
    for (let s = 0; s < 5; s++) {
      const sx = dx + 18 + s * 34;
      const bounce = Math.sin(time * (3 + state.crowdEnergy * 6) + s * 1.4) * (0.8 + state.crowdEnergy * 2.5);
      ctx.fillStyle = s === 0 ? '#e2e8f0' : club.primary;
      ctx.beginPath();
      ctx.arc(sx, dy + 8 - Math.max(0, bounce), 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const energy = state.crowdEnergy;
  const amp = 1.1 + energy * 5.8;
  const freq = 4.2 + energy * 10.5;

  for (const fan of fx.spectators) {
    const wave = Math.sin(time * 2.4 + fan.x * 0.015) * (energy > 0.45 ? 2.8 : 0);
    const bob = Math.abs(Math.sin(time * freq + fan.phase)) * amp + Math.max(0, wave);

    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bob, 3.4, 0, Math.PI * 2);
    ctx.fill();

    if (fan.hasScarf && energy > 0.34) {
      ctx.strokeStyle = fan.scarfColor;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(fan.x, fan.y - bob - 2);
      ctx.lineTo(fan.x + Math.sin(time * 11 + fan.phase) * 5.5, fan.y - bob - 10);
      ctx.stroke();
    }
  }

  for (const fl of fx.flashes) {
    const a = Math.max(0, fl.life / fl.maxLife);
    const g = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, fl.radius);
    g.addColorStop(0, `rgba(255, 255, 255, ${a * 0.95})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, fl.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFloodlightCones(ctx, atmosphere) {
  const lightCol = atmosphere?.lightColor ?? 'rgba(224, 242, 254, 0.23)';
  const towers = [
    { x: 58, y: 82, tx: 310, ty: 245 },
    { x: 1222, y: 82, tx: 970, ty: 245 },
    { x: 42, y: 654, tx: 290, ty: 500 },
    { x: 1238, y: 654, tx: 990, ty: 500 },
  ];
  for (const t of towers) {
    const beam = ctx.createLinearGradient(t.x, t.y, t.tx, t.ty);
    beam.addColorStop(0, lightCol);
    beam.addColorStop(0.55, 'rgba(186, 230, 253, 0.06)');
    beam.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.tx - 95, t.ty + 115);
    ctx.lineTo(t.tx + 115, t.ty - 75);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRainOverlay(ctx, state) {
  const fx = state.effects;
  if (!fx || fx.rainDrops.length === 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const d of fx.rainDrops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * 0.24, d.y + d.len);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawPassArcsAndShotRibbon(ctx, state) {
  const fx = state.effects;
  if (!fx) return;
  const cam = state.camera;

  for (const arc of fx.passArcs) {
    const alpha = Math.max(0, arc.life / arc.maxLife);
    const p0 = projectPoint(arc.x0, arc.y0, 0, cam);
    const p1 = projectPoint(arc.x1, arc.y1, 0, cam);
    const mid = projectPoint((arc.x0 + arc.x1) * 0.5, (arc.y0 + arc.y1) * 0.5, arc.isLob ? 42 : 12, cam);

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = arc.color;
    ctx.globalAlpha = alpha * 0.78;
    ctx.lineWidth = arc.isLob ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(mid.x, mid.y, p1.x, p1.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(p1.x, p1.y, (10 + (1 - alpha) * 8) * p1.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const d of fx.dustPuffs) {
    const p = projectPoint(d.x, d.y, 2, cam);
    ctx.save();
    ctx.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.55;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, d.size * p.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (fx.shotRibbon.length >= 2) {
    ctx.save();
    // Ground trajectory shadow line on turf
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.30)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < fx.shotRibbon.length; i++) {
      const gp = projectPoint(fx.shotRibbon[i].x, fx.shotRibbon[i].y, 0, cam);
      if (i === 0) ctx.moveTo(gp.x, gp.y + 4);
      else ctx.lineTo(gp.x, gp.y + 4);
    }
    ctx.stroke();

    // Glowing aerial ribbon
    for (let i = 1; i < fx.shotRibbon.length; i++) {
      const a = projectPoint(fx.shotRibbon[i - 1].x, fx.shotRibbon[i - 1].y, fx.shotRibbon[i - 1].z, cam);
      const b = projectPoint(fx.shotRibbon[i].x, fx.shotRibbon[i].y, fx.shotRibbon[i].z, cam);
      const frac = i / fx.shotRibbon.length;
      const alpha = Math.min(1, fx.shotRibbon[i].life / fx.shotRibbon[i].maxLife) * frac;
      ctx.strokeStyle = fx.shotRibbon[i].gold
        ? `rgba(251, 191, 36, ${alpha * 0.94})`
        : `rgba(251, 113, 133, ${alpha * 0.90})`;
      ctx.lineWidth = 2.6 + frac * 6.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawRipplingGoalBack(ctx, state) {
  const cam = state.camera;
  for (const side of ['left', 'right']) {
    const isLeft = side === 'left';
    const lineX = isLeft ? PITCH.left : PITCH.right;
    const backX = isLeft ? lineX - GOAL.depth : lineX + GOAL.depth;
    const ripple = state.netRipple.side === side ? state.netRipple : null;

    // 3D goal floor shadow quad
    const fTop = projectPoint(lineX, GOAL.top, 0, cam);
    const fBot = projectPoint(lineX, GOAL.bottom, 0, cam);
    const bTop = projectPoint(backX, GOAL.top, 0, cam);
    const bBot = projectPoint(backX, GOAL.bottom, 0, cam);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
    ctx.beginPath();
    ctx.moveTo(fTop.x, fTop.y);
    ctx.lineTo(bTop.x, bTop.y);
    ctx.lineTo(bBot.x, bBot.y);
    ctx.lineTo(fBot.x, fBot.y);
    ctx.closePath();
    ctx.fill();

    // Rippling 3D back-net mesh across vertical & horizontal bands
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.1;
    const rows = 9;
    const cols = 4;

    for (let r = 0; r <= rows; r++) {
      const y = GOAL.top + (r / rows) * (GOAL.bottom - GOAL.top);
      let dispX = 0;
      if (ripple && ripple.intensity > 0) {
        const distY = Math.abs(y - ripple.y);
        dispX = Math.exp(-distY * 0.025) * ripple.intensity * 16 * (isLeft ? -1 : 1);
      }
      const pFront = projectPoint(lineX, y, GOAL.height * 0.72, cam);
      const pBackTop = projectPoint(backX + dispX, y, GOAL.height * 0.78, cam);
      const pBackBot = projectPoint(backX + dispX, y, 0, cam);
      ctx.beginPath();
      ctx.moveTo(pFront.x, pFront.y);
      ctx.lineTo(pBackTop.x, pBackTop.y);
      ctx.lineTo(pBackBot.x, pBackBot.y);
      ctx.stroke();
    }

    for (let c = 1; c <= cols; c++) {
      const frac = c / cols;
      const x = lineX + (backX - lineX) * frac;
      ctx.beginPath();
      for (let r = 0; r <= rows; r++) {
        const y = GOAL.top + (r / rows) * (GOAL.bottom - GOAL.top);
        let dispX = 0;
        if (ripple && ripple.intensity > 0) {
          const distY = Math.abs(y - ripple.y);
          dispX = Math.exp(-distY * 0.024) * ripple.intensity * 17 * frac * (isLeft ? -1 : 1);
        }
        const pt = projectPoint(x + dispX, y, GOAL.height * (0.76 - frac * 0.76), cam);
        if (r === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
  }
}

export function drawReplayPictureInPicture(ctx, state) {
  const fx = state.effects;
  if (!fx || state.phase !== 'goal' || !fx.replayFrames || fx.replayFrames.length < 4) return;

  const boxW = 204;
  const boxH = 108;
  const bx = 18;
  const by = 114;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 14, 28, 0.92)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.roundRect(bx + 8, by + 7, 108, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('INSTANT REPLAY', bx + 15, by + 15.5);

  const px = bx + 8;
  const py = by + 27;
  const pw = boxW - 16;
  const ph = boxH - 34;
  ctx.fillStyle = '#165a34';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);

  const idx = Math.floor(fx.replayCursor) % fx.replayFrames.length;
  const snap = fx.replayFrames[idx];
  const mapX = (x) => px + ((x - PITCH.left) / PITCH.width) * pw;
  const mapY = (y) => py + ((y - PITCH.top) / PITCH.height) * ph;

  for (const p of snap.players) {
    ctx.fillStyle = p.id.startsWith('home') ? state.clubs.home.primary : state.clubs.away.primary;
    ctx.beginPath();
    ctx.arc(mapX(p.x), mapY(p.y), 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(mapX(snap.ball.x), mapY(snap.ball.y) - snap.ball.z * 0.14, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
