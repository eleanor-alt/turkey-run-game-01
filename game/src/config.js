// Gobble Run — tuning constants and the three stages of the escape.
// One job: every number the game balances on lives here, so tuning never
// means hunting through the draw or physics code.

export const VIEW = { width: 960, height: 540, groundY: 470 };

export const TURKEY = {
  x: 200,
  width: 56,
  height: 48,
  gravity: 2400,
  jumpVelocity: -860,
  maxFall: 1200,
};

export const RUN = {
  baseSpeed: 260,
  maxSpeed: 430,
  speedPerMetre: 0.12,
  escapeDistance: 1000,
  startLives: 3,
  invulnerableSeconds: 1.6,
  stumbleFarmerGain: 70,
  hideBonus: 25,
  cornScore: 10,
};

// The farmer's gap behind the turkey, in pixels. He starts this far back;
// every stumble lets him close in, a good hiding spot sends him back.
export const FARMER = {
  startGap: 150,
  maxGap: 200,
  recoverPerSecond: 9,
  searchSeconds: 2.6,
  cornerEveryMetres: 150,
};

// Stages: the escape runs farmyard -> barn -> kitchen, harder as it goes.
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    to: 300,
    skyTop: '#ffb347',
    skyBottom: '#ffe3a3',
    hill: '#c98a3d',
    ground: '#a06a2c',
    grass: '#7fae4e',
    spawnGap: [400, 560],
    hazards: ['fence', 'crate', 'haystack', 'corn'],
  },
  {
    name: 'BARN',
    from: 300,
    to: 650,
    skyTop: '#e07840',
    skyBottom: '#f7c873',
    hill: '#8a5a30',
    ground: '#6e4a26',
    grass: '#8a8a3f',
    spawnGap: [360, 500],
    hazards: ['fence', 'crate', 'haystack', 'corn', 'pitchfork'],
  },
  {
    name: 'KITCHEN',
    from: 650,
    to: 1000,
    skyTop: '#c94f38',
    skyBottom: '#f2a35e',
    hill: '#5d3a2e',
    ground: '#4a2c22',
    grass: '#b0703a',
    spawnGap: [340, 480],
    hazards: ['oven', 'knifeSwing', 'knifeFall', 'haystack', 'corn', 'crate'],
  },
];

// How far through the whole escape the turkey is, 0..1, for the progress bar.
export function escapeProgress(distance) {
  return Math.max(0, Math.min(1, distance / RUN.escapeDistance));
}
export function stageFor(distance) {
  for (const stage of STAGES) if (distance < stage.to) return stage;
  return STAGES[STAGES.length - 1];
}
