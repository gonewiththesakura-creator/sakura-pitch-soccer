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
  depth: 40,
  height: 46,
  postRadius: 6,
};

export const PHYSICS = {
  ballRadius: 8.5,
  playerRadius: 14,
  gravity: 560,
  bounceRestitution: 0.62,
  groundFriction: 0.986,
  airDrag: 0.996,
  magnusFactor: 0.032,
  dribbleOffset: 18,
  controlRadius: 21,
  controlMaxZ: 25,
  tackleReach: 27,
  baseSpeed: 196,
  sprintSpeed: 268,
  lowStaminaSpeed: 162,
  gkSpeed: 188,
  staminaDrain: 27,
  staminaRegenMove: 14,
  staminaRegenIdle: 24,
  passMinSpeed: 410,
  passMaxSpeed: 620,
  shotMinSpeed: 540,
  shotMaxSpeed: 930,
  shotMinLoft: 80,
  shotMaxLoft: 300,
};

export const MATCH_SECONDS = 120;

export const TEAMS = {
  home: {
    id: 'home',
    name: 'SAKURA UNITED',
    short: 'SAK',
    primary: '#e11d48',
    secondary: '#fff1f2',
    trim: '#fbbf24',
    gkPrimary: '#0f766e',
    gkSecondary: '#5eead4',
    attackDir: 1,
    roster: [
      { num: 1, name: 'R. Takahashi', role: 'GK', skin: '#f3c6a5', hair: '#1e1b2e', speedMul: 0.96 },
      { num: 4, name: 'K. Hayashi', role: 'DEF', skin: '#eab692', hair: '#27272a', speedMul: 0.98 },
      { num: 8, name: 'H. Sato', role: 'MID', skin: '#f5cfa8', hair: '#18181b', speedMul: 1.02 },
      { num: 10, name: 'Y. Mizuno', role: 'FWD', skin: '#f1c29b', hair: '#3b1d2a', speedMul: 1.05 },
      { num: 11, name: 'T. Aoki', role: 'WNG', skin: '#e8b38c', hair: '#292524', speedMul: 1.06 },
    ],
  },
  away: {
    id: 'away',
    name: 'COBALT ATHLETIC',
    short: 'COB',
    primary: '#1d4ed8',
    secondary: '#eff6ff',
    trim: '#facc15',
    gkPrimary: '#b45309',
    gkSecondary: '#fde68a',
    attackDir: -1,
    roster: [
      { num: 1, name: 'M. Vance', role: 'GK', skin: '#e5b28a', hair: '#451a03', speedMul: 0.96 },
      { num: 5, name: 'D. Kovacs', role: 'DEF', skin: '#f2c8a7', hair: '#78350f', speedMul: 0.98 },
      { num: 6, name: 'L. Moreau', role: 'MID', skin: '#d89b72', hair: '#1c1917', speedMul: 1.01 },
      { num: 9, name: 'S. Ortega', role: 'FWD', skin: '#c9885b', hair: '#09090b', speedMul: 1.04 },
      { num: 7, name: 'E. Sterling', role: 'WNG', skin: '#8d5524', hair: '#18181b', speedMul: 1.05 },
    ],
  },
};

export const FORMATIONS = {
  home: {
    GK: { x: PITCH.left + 32, y: PITCH.cy },
    DEF: { x: PITCH.left + 230, y: PITCH.cy + 14 },
    MID: { x: PITCH.cx - 125, y: PITCH.cy - 102 },
    WNG: { x: PITCH.cx - 48, y: PITCH.cy + 132 },
    FWD: { x: PITCH.cx - 56, y: PITCH.cy - 12 },
  },
  away: {
    GK: { x: PITCH.right - 32, y: PITCH.cy },
    DEF: { x: PITCH.right - 230, y: PITCH.cy - 14 },
    MID: { x: PITCH.cx + 125, y: PITCH.cy + 102 },
    WNG: { x: PITCH.cx + 48, y: PITCH.cy - 132 },
    FWD: { x: PITCH.cx + 56, y: PITCH.cy + 12 },
  },
};

export function createSeededRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
