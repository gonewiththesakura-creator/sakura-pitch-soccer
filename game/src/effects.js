import { CANVAS_H, CANVAS_W, GOAL, PITCH, createSeededRng } from './constants.js';

/**
 * Builds 4-sided stadium stands, crowd spectators, camera flashes, and replay buffers.
 */
export function createEffectsState(seed = 7, homeClub, awayClub) {
  const rng = createSeededRng(seed + 137);
  const spectators = [];

  const bands = [
    { x0: 115, x1: 1165, y0: 56, y1: 66, count: 66, side: 'top' },
    { x0: 115, x1: 1165, y0: 71, y1: 81, count: 68, side: 'top' },
    { x0: 472, x1: 1068, y0: 636, y1: 646, count: 36, side: 'bottom' },
    { x0: 472, x1: 1068, y0: 652, y1: 664, count: 36, side: 'bottom' },
    { x0: 26, x1: 42, y0: 118, y1: 600, count: 22, side: 'left' },
    { x0: 1236, x1: 1252, y0: 118, y1: 600, count: 22, side: 'right' },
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
        hasScarf: rng() < 0.34,
      });
    }
  }

  return {
    spectators,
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
      size: 2.5 + rng() * 3.5,
      color,
      life: 0.35 + rng() * 0.25,
      maxLife: 0.6,
    });
  }
}

export function updateEffects(state, dt) {
  const fx = state.effects;
  if (!fx) return;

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

  // Record lofted shot ribbon points when ball is fast or airborne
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

/**
 * Records a compact snapshot into the 2-second circular Goal Replay ring buffer.
 */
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

  // Concrete tiered stands on all 4 sides
  ctx.fillStyle = '#141c30';
  ctx.fillRect(68, 50, 1144, 42);      // North stand
  ctx.fillRect(458, 628, 624, 46);     // South stand
  ctx.fillRect(14, 102, 40, 514);      // West behind-goal stand
  ctx.fillRect(1226, 102, 40, 514);    // East behind-goal stand

  const energy = state.crowdEnergy;
  const amp = 1.1 + energy * 5.8;
  const freq = 4.2 + energy * 10.5;

  for (const fan of fx.spectators) {
    const wave = Math.sin(time * 2.4 + fan.x * 0.015) * (energy > 0.45 ? 2.8 : 0);
    const bob = Math.abs(Math.sin(time * freq + fan.phase)) * amp + Math.max(0, wave);

    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bob, 3.5, 0, Math.PI * 2);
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

  // Stadium camera flashes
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

export function drawFloodlightCones(ctx) {
  const towers = [
    { x: 48, y: 38, tx: 290, ty: 220 },
    { x: 1232, y: 38, tx: 990, ty: 220 },
    { x: 48, y: 682, tx: 290, ty: 500 },
    { x: 1232, y: 682, tx: 990, ty: 500 },
  ];
  for (const t of towers) {
    // Volumetric angled light beam onto pitch corner
    const beam = ctx.createLinearGradient(t.x, t.y, t.tx, t.ty);
    beam.addColorStop(0, 'rgba(224, 242, 254, 0.24)');
    beam.addColorStop(0.55, 'rgba(186, 230, 253, 0.08)');
    beam.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.tx - 95, t.ty + 115);
    ctx.lineTo(t.tx + 115, t.ty - 75);
    ctx.closePath();
    ctx.fill();

    // Tower lamp head
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPassArcsAndShotRibbon(ctx, state) {
  const fx = state.effects;
  if (!fx) return;

  // Travelling pass curved trajectories
  for (const arc of fx.passArcs) {
    const alpha = Math.max(0, arc.life / arc.maxLife);
    const midX = (arc.x0 + arc.x1) * 0.5;
    const midY = (arc.y0 + arc.y1) * 0.5 - (arc.isLob ? 44 : 16);

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = arc.color;
    ctx.globalAlpha = alpha * 0.72;
    ctx.lineWidth = arc.isLob ? 2.6 : 2.1;
    ctx.beginPath();
    ctx.moveTo(arc.x0, arc.y0);
    ctx.quadraticCurveTo(midX, midY, arc.x1, arc.y1);
    ctx.stroke();
    ctx.setLineDash([]);

    // Destination ring pulse
    ctx.beginPath();
    ctx.arc(arc.x1, arc.y1, 10 + (1 - alpha) * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Turf dust puffs
  for (const d of fx.dustPuffs) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, d.life / d.maxLife) * 0.55;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rising shot elevation ribbon + ground shadow line
  if (fx.shotRibbon.length >= 2) {
    ctx.save();
    // Ground trajectory shadow line so elevation z gap pops immediately
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.28)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < fx.shotRibbon.length; i++) {
      const pt = fx.shotRibbon[i];
      if (i === 0) ctx.moveTo(pt.x, pt.y + 4);
      else ctx.lineTo(pt.x, pt.y + 4);
    }
    ctx.stroke();

    // Glowing aerial ribbon
    for (let i = 1; i < fx.shotRibbon.length; i++) {
      const a = fx.shotRibbon[i - 1];
      const b = fx.shotRibbon[i];
      const frac = i / fx.shotRibbon.length;
      const alpha = Math.min(1, b.life / b.maxLife) * frac;
      ctx.strokeStyle = b.gold
        ? `rgba(251, 191, 36, ${alpha * 0.92})`
        : `rgba(251, 113, 133, ${alpha * 0.88})`;
      ctx.lineWidth = 2.5 + frac * 6.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - a.z * 0.72);
      ctx.lineTo(b.x, b.y - b.z * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawRipplingGoalBack(ctx, state) {
  for (const side of ['left', 'right']) {
    const isLeft = side === 'left';
    const lineX = isLeft ? PITCH.left : PITCH.right;
    const backX = isLeft ? lineX - GOAL.depth : lineX + GOAL.depth;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
    ctx.fillRect(Math.min(lineX, backX), GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);

    const ripple = state.netRipple.side === side ? state.netRipple : null;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    ctx.lineWidth = 1.1;

    const rows = 10;
    const cols = 5;
    for (let r = 0; r <= rows; r++) {
      const y = GOAL.top + (r / rows) * (GOAL.bottom - GOAL.top);
      let dispX = 0;
      if (ripple && ripple.intensity > 0) {
        const distY = Math.abs(y - ripple.y);
        dispX = Math.exp(-distY * 0.025) * ripple.intensity * 16 * (isLeft ? -1 : 1);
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
          dispX = Math.exp(-distY * 0.024) * ripple.intensity * 17 * t * (isLeft ? -1 : 1);
        }
        if (r === 0) ctx.moveTo(x + dispX, y);
        else ctx.lineTo(x + dispX, y);
      }
      ctx.stroke();
    }
  }
}

export function drawReplayPictureInPicture(ctx, state) {
  const fx = state.effects;
  if (!fx || state.phase !== 'goal' || !fx.replayFrames || fx.replayFrames.length < 4) return;

  const boxW = 212;
  const boxH = 114;
  const bx = 18;
  const by = 108;

  ctx.save();
  ctx.fillStyle = 'rgba(9, 14, 28, 0.92)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  // Header strip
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
  const py = by + 28;
  const pw = boxW - 16;
  const ph = boxH - 36;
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
    ctx.fillStyle = p.id.startsWith('home') ? '#fb7185' : '#60a5fa';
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
