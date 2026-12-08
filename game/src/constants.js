export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const PITCH = {
  left: 106,
  right: 1174,
  top: 104,
  bottom: 612,
  width: 1068,
  height: 508,
  cx: 640,
  cy: 358,
  centerRadius: 72,
  penaltyDepth: 146,
  penaltyHalfW: 136,
  goalAreaDepth: 58,
  goalAreaHalfW: 84,
  penaltySpotOffset: 104,
  cornerRadius: 18,
};

export const GOAL = {
  halfW: 72,
  top: PITCH.cy - 72,
  bottom: PITCH.cy + 72,
  depth: 42,
  height: 48,
  postRadius: 6,
};

export const PHYSICS = {
  ballRadius: 8.5,
  playerRadius: 14,
  gravity: 560,
  bounceRestitution: 0.62,
  groundFriction: 0.986,
  wetGroundFriction: 0.991,
  airDrag: 0.996,
  magnusFactor: 0.032,
  dribbleOffset: 18,
  controlRadius: 21,
  controlMaxZ: 25,
  tackleReach: 27,
  baseSpeed: 196,
  sprintSpeed: 268,
  lowStaminaSpeed: 162,
  gkSpeed: 192,
  staminaDrain: 27,
  staminaRegenMove: 14,
  staminaRegenIdle: 24,
  passMinSpeed: 410,
  passMaxSpeed: 620,
  shotMinSpeed: 540,
  shotMaxSpeed: 930,
  shotMinLoft: 85,
  shotMaxLoft: 305,
};

export const GOLD_ZONE = {
  min: 0.72,
  max: 0.90,
};

export const DIFFICULTY_LEVELS = {
  club: { id: 'club', label: 'Club', aiSpeedMul: 0.92, gkDiveMul: 0.88, shootDelay: 0.36 },
  pro: { id: 'pro', label: 'Pro', aiSpeedMul: 1.0, gkDiveMul: 1.0, shootDelay: 0.22 },
  legend: { id: 'legend', label: 'Legend', aiSpeedMul: 1.08, gkDiveMul: 1.14, shootDelay: 0.10 },
};

export const MATCH_DURATIONS = [120, 180, 300];
export const MATCH_SECONDS = 120;

export function createSeededRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
