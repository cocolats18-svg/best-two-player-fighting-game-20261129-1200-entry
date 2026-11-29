// Lantern Clash — shared constants, fighter definitions and the move table.
// One file, one job: every number the combat, physics and rendering agree on lives here.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const ARENA_LEFT = 50;
export const ARENA_RIGHT = 1230;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const GRAVITY = 3000;

// A move: frames at 60 fps, reach in pixels from the fighter's front edge, damage on a
// clean hit, hitstun / blockstun in frames, and how far the victim is shoved.
export const MOVES = {
  punch: { startup: 4, active: 3, recovery: 9, reach: 150, damage: 5, hitstun: 11, blockstun: 7, knockback: 260, hitStop: 4, lunge: 110 },
  kick: { startup: 8, active: 4, recovery: 15, reach: 215, damage: 9, hitstun: 15, blockstun: 9, knockback: 480, hitStop: 6, lunge: 170 },
  special: { startup: 13, active: 5, recovery: 22, reach: 280, damage: 13, hitstun: 20, blockstun: 12, knockback: 780, hitStop: 8, lunge: 480 },
};

// Two original fighters. Kip the fox is quick with short reach; Bramble the badger is
// slow, hits harder and walks through more of a beating.
export const FIGHTERS = {
  kip: {
    id: 'kip',
    name: 'Kip',
    title: 'the Lantern Fox',
    body: '#e8802a',
    belly: '#ffd9a0',
    dark: '#8a3d12',
    accent: '#ffb347',
    speed: 380,
    jump: 1400,
    health: 100,
    punchDamage: 5,
    kickDamage: 9,
    specialDamage: 13,
    height: 210,
    width: 104,
    tail: 'fox',
  },
  bramble: {
    id: 'bramble',
    name: 'Bramble',
    title: 'the Root Badger',
    body: '#5d4a63',
    belly: '#e8e2d8',
    dark: '#2e2433',
    accent: '#c9b8ff',
    speed: 300,
    jump: 1280,
    health: 100,
    punchDamage: 6,
    kickDamage: 11,
    specialDamage: 15,
    height: 224,
    width: 128,
    tail: 'none',
  },
};

// Stage palette: a lantern-lit grove at dusk, drawn so the fighters stay readable.
export const STAGE = {
  skyTop: '#1c1440',
  skyMid: '#5b2a63',
  skyLow: '#c65f3c',
  moon: '#ffe9b8',
  hillFar: '#3a2350',
  hillNear: '#2a1a3d',
  ground: '#4a2f22',
  groundTop: '#6b4a2f',
  lanternGlow: '#ffb347',
  lanternPaper: '#ffd27a',
};
