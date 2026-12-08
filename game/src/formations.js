import { PITCH } from './constants.js';

export const CLUBS = {
  sakura: {
    id: 'sakura',
    name: 'SAKURA UNITED',
    short: 'SAK',
    primary: '#e11d48',
    secondary: '#fff1f2',
    trim: '#fbbf24',
    gkPrimary: '#0f766e',
    gkSecondary: '#5eead4',
    crestType: 'blossom',
    styleTag: 'High-Tempo Possession',
    roster: [
      { num: 1, name: 'R. Takahashi', role: 'GK', skin: '#f3c6a5', hair: '#1e1b2e', speedMul: 0.96 },
      { num: 4, name: 'K. Hayashi', role: 'DEF', skin: '#eab692', hair: '#27272a', speedMul: 0.99 },
      { num: 8, name: 'H. Sato', role: 'MID', skin: '#f5cfa8', hair: '#18181b', speedMul: 1.03 },
      { num: 10, name: 'Y. Mizuno', role: 'FWD', skin: '#f1c29b', hair: '#3b1d2a', speedMul: 1.06 },
      { num: 11, name: 'T. Aoki', role: 'WNG', skin: '#e8b38c', hair: '#292524', speedMul: 1.07 },
    ],
  },
  cobalt: {
    id: 'cobalt',
    name: 'COBALT ATHLETIC',
    short: 'COB',
    primary: '#1d4ed8',
    secondary: '#eff6ff',
    trim: '#facc15',
    gkPrimary: '#b45309',
    gkSecondary: '#fde68a',
    crestType: 'shield',
    styleTag: 'Direct Counter',
    roster: [
      { num: 1, name: 'M. Vance', role: 'GK', skin: '#e5b28a', hair: '#451a03', speedMul: 0.96 },
      { num: 5, name: 'D. Kovacs', role: 'DEF', skin: '#f2c8a7', hair: '#78350f', speedMul: 0.98 },
      { num: 6, name: 'L. Moreau', role: 'MID', skin: '#d89b72', hair: '#1c1917', speedMul: 1.02 },
      { num: 9, name: 'S. Ortega', role: 'FWD', skin: '#c9885b', hair: '#09090b', speedMul: 1.05 },
      { num: 7, name: 'E. Sterling', role: 'WNG', skin: '#8d5524', hair: '#18181b', speedMul: 1.06 },
    ],
  },
  amber: {
    id: 'amber',
    name: 'AMBER HARBOR FC',
    short: 'AMB',
    primary: '#d97706',
    secondary: '#fffbeb',
    trim: '#14b8a6',
    gkPrimary: '#334155',
    gkSecondary: '#38bdf8',
    crestType: 'anchor',
    styleTag: 'Wing Overload',
    roster: [
      { num: 1, name: 'N. Lindholm', role: 'GK', skin: '#f2ccb0', hair: '#b45309', speedMul: 0.96 },
      { num: 3, name: 'B. Ferreira', role: 'DEF', skin: '#c8885e', hair: '#1c1917', speedMul: 0.99 },
      { num: 8, name: 'J. Gallagher', role: 'MID', skin: '#efc09b', hair: '#713f12', speedMul: 1.02 },
      { num: 9, name: 'R. Delgado', role: 'FWD', skin: '#d6996f', hair: '#09090b', speedMul: 1.05 },
      { num: 17, name: 'K. Mensah', role: 'WNG', skin: '#7c4722', hair: '#09090b', speedMul: 1.08 },
    ],
  },
  verdant: {
    id: 'verdant',
    name: 'VERDANT VALE',
    short: 'VER',
    primary: '#059669',
    secondary: '#ecfdf5',
    trim: '#fde047',
    gkPrimary: '#be185d',
    gkSecondary: '#fbcfe8',
    crestType: 'leaf',
    styleTag: 'Compact Mid-Block',
    roster: [
      { num: 1, name: 'C. Okafor', role: 'GK', skin: '#844d25', hair: '#18181b', speedMul: 0.97 },
      { num: 4, name: 'T. Brennan', role: 'DEF', skin: '#f0c4a0', hair: '#92400e', speedMul: 0.99 },
      { num: 14, name: 'S. Park', role: 'MID', skin: '#f3caa6', hair: '#18181b', speedMul: 1.03 },
      { num: 10, name: 'L. Conti', role: 'FWD', skin: '#e4ad82', hair: '#27272a', speedMul: 1.04 },
      { num: 19, name: 'A. Diallo', role: 'WNG', skin: '#78441e', hair: '#09090b', speedMul: 1.06 },
    ],
  },
  obsidian: {
    id: 'obsidian',
    name: 'OBSIDIAN METRO',
    short: 'OBS',
    primary: '#334155',
    secondary: '#f8fafc',
    trim: '#ec4899',
    gkPrimary: '#ca8a04',
    gkSecondary: '#fef08a',
    crestType: 'diamond',
    styleTag: 'Relentless Press',
    roster: [
      { num: 1, name: 'V. Petrov', role: 'GK', skin: '#f2c8a7', hair: '#27272a', speedMul: 0.96 },
      { num: 6, name: 'G. Alverez', role: 'DEF', skin: '#d6976c', hair: '#09090b', speedMul: 1.00 },
      { num: 8, name: 'Z. Kagawa', role: 'MID', skin: '#f3c6a5', hair: '#18181b', speedMul: 1.04 },
      { num: 11, name: 'M. Traore', role: 'FWD', skin: '#6f3d1a', hair: '#09090b', speedMul: 1.06 },
      { num: 7, name: 'D. Novak', role: 'WNG', skin: '#efc09b', hair: '#451a03', speedMul: 1.05 },
    ],
  },
  solstice: {
    id: 'solstice',
    name: 'SOLSTICE CITY',
    short: 'SOL',
    primary: '#7c3aed',
    secondary: '#fef3c7',
    trim: '#22d3ee',
    gkPrimary: '#0369a1',
    gkSecondary: '#bae6fd',
    crestType: 'sun',
    styleTag: 'Flair & Curl',
    roster: [
      { num: 1, name: 'E. Holm', role: 'GK', skin: '#f4ceb0', hair: '#a16207', speedMul: 0.96 },
      { num: 2, name: 'P. Costa', role: 'DEF', skin: '#d89b72', hair: '#1c1917', speedMul: 0.99 },
      { num: 10, name: 'Y. Benali', role: 'MID', skin: '#d09166', hair: '#09090b', speedMul: 1.04 },
      { num: 9, name: 'H. Taniguchi', role: 'FWD', skin: '#f3c6a5', hair: '#18181b', speedMul: 1.05 },
      { num: 21, name: 'F. Reyes', role: 'WNG', skin: '#c9885b', hair: '#18181b', speedMul: 1.07 },
    ],
  },
};

export const CLUB_LIST = Object.values(CLUBS);

export const FORMATIONS_MAP = {
  diamond: {
    id: 'diamond',
    label: '1-2-1 DIAMOND',
    summary: 'Balanced triangles & central control',
    offsets: {
      GK: { dx: 34, dy: 0 },
      DEF: { dx: 218, dy: 0 },
      MID: { dx: 392, dy: -116 },
      WNG: { dx: 392, dy: 116 },
      FWD: { dx: 488, dy: -10 },
    },
  },
  blitz: {
    id: 'blitz',
    label: '1-1-2 BLITZ',
    summary: 'Twin strikers attacking half-spaces',
    offsets: {
      GK: { dx: 34, dy: 0 },
      DEF: { dx: 185, dy: 0 },
      MID: { dx: 345, dy: 18 },
      WNG: { dx: 468, dy: 96 },
      FWD: { dx: 482, dy: -82 },
    },
  },
  counter: {
    id: 'counter',
    label: '2-1-1 COUNTER',
    summary: 'Twin-back shield & rapid breakouts',
    offsets: {
      GK: { dx: 32, dy: 0 },
      DEF: { dx: 195, dy: -84 },
      MID: { dx: 212, dy: 84 },
      WNG: { dx: 398, dy: -108 },
      FWD: { dx: 484, dy: 12 },
    },
  },
  highpress: {
    id: 'highpress',
    label: '1-3-0 HIGH PRESS',
    summary: 'Relentless 3-man midfield trap',
    offsets: {
      GK: { dx: 36, dy: 0 },
      DEF: { dx: 256, dy: 0 },
      MID: { dx: 428, dy: -132 },
      FWD: { dx: 448, dy: 0 },
      WNG: { dx: 428, dy: 132 },
    },
  },
};

export const FORMATION_LIST = Object.values(FORMATIONS_MAP);

export const STANCES = {
  balanced: {
    id: 'balanced',
    label: 'BALANCED',
    linePush: 0,
    pressRadius: 210,
    staminaBurnMul: 1.0,
  },
  high_press: {
    id: 'high_press',
    label: 'HIGH PRESS',
    linePush: 76,
    pressRadius: 340,
    staminaBurnMul: 1.24,
  },
  low_block: {
    id: 'low_block',
    label: 'LOW BLOCK',
    linePush: -72,
    pressRadius: 145,
    staminaBurnMul: 0.82,
  },
};

export const STANCE_ORDER = ['balanced', 'high_press', 'low_block'];

export function cycleStance(currentId) {
  const idx = STANCE_ORDER.indexOf(currentId);
  return STANCE_ORDER[(idx + 1) % STANCE_ORDER.length];
}

export function getFormationCoords(formationId, teamSide) {
  const form = FORMATIONS_MAP[formationId] ?? FORMATIONS_MAP.diamond;
  const out = {};
  for (const [role, off] of Object.entries(form.offsets)) {
    out[role] = {
      x: teamSide === 'home' ? PITCH.left + off.dx : PITCH.right - off.dx,
      y: PITCH.cy + (teamSide === 'home' ? off.dy : -off.dy),
    };
  }
  return out;
}

export function buildCrestSvg(club, size = 28) {
  const c = club ?? CLUBS.sakura;
  let emblem = '';
  if (c.crestType === 'blossom') {
    emblem = `<circle cx="16" cy="16" r="14" fill="${c.primary}" stroke="${c.secondary}" stroke-width="2"/><path d="M16 6 L18.5 13 L26 13 L20 17.5 L22.2 25 L16 20.5 L9.8 25 L12 17.5 L6 13 L13.5 13 Z" fill="${c.secondary}"/>`;
  } else if (c.crestType === 'shield') {
    emblem = `<path d="M16 3 L28 7.5 V16 C28 22.8 22.6 27.6 16 30 C9.4 27.6 4 22.8 4 16 V7.5 Z" fill="${c.primary}" stroke="${c.trim}" stroke-width="2"/><path d="M16 8 L20 16 L16 24 L12 16 Z" fill="${c.trim}"/>`;
  } else if (c.crestType === 'anchor') {
    emblem = `<circle cx="16" cy="16" r="14" fill="${c.primary}" stroke="${c.trim}" stroke-width="2"/><path d="M16 7 V24 M11 12 H21 M9 18 C9 23 23 23 23 18" fill="none" stroke="${c.secondary}" stroke-width="2.4" stroke-linecap="round"/>`;
  } else if (c.crestType === 'leaf') {
    emblem = `<path d="M16 3 L27 8 V17 C27 23.5 21.5 28 16 30 C10.5 28 5 23.5 5 17 V8 Z" fill="${c.primary}" stroke="${c.trim}" stroke-width="2"/><path d="M16 7 C21 11 21 19 16 24 C11 19 11 11 16 7 Z" fill="${c.secondary}"/>`;
  } else if (c.crestType === 'diamond') {
    emblem = `<polygon points="16,2 29,16 16,30 3,16" fill="${c.primary}" stroke="${c.trim}" stroke-width="2"/><polygon points="16,9 22,16 16,23 10,16" fill="${c.secondary}"/>`;
  } else {
    emblem = `<circle cx="16" cy="16" r="14" fill="${c.primary}" stroke="${c.trim}" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="${c.secondary}"/><path d="M16 5 V8 M16 24 V27 M5 16 H8 M24 16 H27" stroke="${c.trim}" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${emblem}</svg>`;
}

export const ATMOSPHERES = {
  twilight: {
    id: 'twilight',
    label: 'Twilight Floodlights',
    short: 'TWILIGHT',
    skyTop: '#060a16',
    skyMid: '#0f172a',
    skyBottom: '#070b15',
    turfA: '#1b643b',
    turfB: '#217445',
    apron: '#13442a',
    lightColor: 'rgba(224, 242, 254, 0.23)',
    rain: false,
  },
  rain: {
    id: 'rain',
    label: 'Monsoon Night Rain',
    short: 'MONSOON RAIN',
    skyTop: '#040812',
    skyMid: '#0b1526',
    skyBottom: '#060c18',
    turfA: '#144d31',
    turfB: '#185c3a',
    apron: '#0e3622',
    lightColor: 'rgba(186, 230, 253, 0.28)',
    rain: true,
  },
  sunset: {
    id: 'sunset',
    label: 'Golden Sunset Final',
    short: 'SUNSET FINAL',
    skyTop: '#1e1028',
    skyMid: '#3b1838',
    skyBottom: '#160d20',
    turfA: '#1f6b3c',
    turfB: '#277d47',
    apron: '#164d2b',
    lightColor: 'rgba(253, 224, 155, 0.25)',
    rain: false,
  },
};

export const ATMOSPHERE_LIST = Object.values(ATMOSPHERES);

export const CUP_ROUNDS = [
  { id: 'qf', label: 'QUARTER-FINAL', short: 'QF' },
  { id: 'sf', label: 'SEMI-FINAL', short: 'SF' },
  { id: 'final', label: 'CUP FINAL', short: 'FINAL' },
];

export function createCupTournament(homeClubId, firstOpponentId, rng) {
  const pool = Object.keys(CLUBS).filter((id) => id !== homeClubId && id !== firstOpponentId);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return {
    mode: 'cup',
    roundIndex: 0,
    opponents: [firstOpponentId, pool[0], pool[1]],
    history: [],
    champion: false,
    eliminated: false,
  };
}

