// Isometric 2:1 diorama layout, hydraulic combat balance, four contrasting biome palettes, and PRNG.
export const ISO_LAYOUT = { tileW: 86, tileH: 43, elevPx: 16, slabDepth: 28 };

export const COMBAT_RULES = {
  minHit: 10, maxHit: 100, highGroundHitBonus: 15, highGroundDmgBonus: 2, highGroundRangeBonus: 1,
  uphillHitPenalty: 15, coverHitPenalty: 35, reedEvadePenalty: 20, steamEvadePenalty: 35,
  longRangePenaltyPerTile: 8, flankHitBonus: 20, flankDmgBonus: 2, skiffFlankExtraDmg: 1,
  tetheredHitBonus: 25, tetheredComboDmg: 3, exposedDmgBonus: 2, waterSurgeBonusDmg: 3,
  wallCrashDmg: 2, whirlpoolFallDmg: 6, floodSweepDmg: 2, floodSweepDistance: 2,
};

export const BIOMES = {
  grand_sluice: {
    name: 'Grand Sluice', skyTop: '#164663', skyMid: '#236988', skyBottom: '#0b2638', ambientGlow: 'rgba(255,241,198,.22)',
    stoneTop: '#f3ede0', stoneAlt: '#e9e1d0', stoneLeft: '#d5cbb6', stoneRight: '#968d7a',
    bastionTop: '#fbf7ee', bastionLeft: '#dfd6c2', bastionRight: '#a29884', towerTop: '#fffdf7', towerLeft: '#e7dec9', towerRight: '#958c79',
    dryTop: '#c9c1ad', dryLeft: '#a69e8a', dryRight: '#787161', waterTop: '#1fa2b0', waterMid: '#127c8d', waterDeep: '#094456',
    waterFoam: 'rgba(232,253,255,.85)', caustic: 'rgba(182,250,255,.28)', brass: '#dfa32c', brassDark: '#7a520d', lanternGlow: 'rgba(255,224,128,.45)',
  },
  copper_aqueduct: {
    name: 'Copper Aqueduct', skyTop: '#59332c', skyMid: '#94533b', skyBottom: '#2b1b22', ambientGlow: 'rgba(255,186,112,.26)',
    stoneTop: '#efe0cb', stoneAlt: '#e4d1b8', stoneLeft: '#d2b695', stoneRight: '#8c6e58',
    bastionTop: '#f8ecda', bastionLeft: '#dfc3a0', bastionRight: '#96765d', towerTop: '#fff6e8', towerLeft: '#e9cfb0', towerRight: '#8c6d56',
    dryTop: '#c4ab92', dryLeft: '#9f866e', dryRight: '#6d5747', waterTop: '#1c9684', waterMid: '#116e66', waterDeep: '#09403f',
    waterFoam: 'rgba(255,240,214,.78)', caustic: 'rgba(255,214,152,.26)', brass: '#e29432', brassDark: '#75410e', lanternGlow: 'rgba(255,196,102,.55)',
  },
  tidal_drydock: {
    name: 'Tidal Drydock', skyTop: '#172338', skyMid: '#253954', skyBottom: '#0c1524', ambientGlow: 'rgba(255,148,72,.18)',
    stoneTop: '#c8cfd6', stoneAlt: '#bcc4cd', stoneLeft: '#96a2b0', stoneRight: '#5a6675',
    bastionTop: '#d9dfe6', bastionLeft: '#a8b4c2', bastionRight: '#667485', towerTop: '#e8edf2', towerLeft: '#b9c4d1', towerRight: '#687687',
    dryTop: '#969ca6', dryLeft: '#767d87', dryRight: '#4b525c', waterTop: '#1f7a96', waterMid: '#13556e', waterDeep: '#0a2f42',
    waterFoam: 'rgba(216,244,255,.72)', caustic: 'rgba(130,224,255,.24)', brass: '#e6912e', brassDark: '#78400b', lanternGlow: 'rgba(255,146,56,.68)',
  },
  turbine_citadel: {
    name: 'Turbine Citadel', skyTop: '#101d3b', skyMid: '#1c3563', skyBottom: '#081024', ambientGlow: 'rgba(84,226,255,.2)',
    stoneTop: '#dfe7f2', stoneAlt: '#d1dce9', stoneLeft: '#abb9ce', stoneRight: '#667691',
    bastionTop: '#edf2fa', bastionLeft: '#becbe0', bastionRight: '#7485a3', towerTop: '#f8fbff', towerLeft: '#ced9eb', towerRight: '#7889a8',
    dryTop: '#a4b0c4', dryLeft: '#818ea6', dryRight: '#525f75', waterTop: '#1c96cf', waterMid: '#12699e', waterDeep: '#093961',
    waterFoam: 'rgba(198,248,255,.85)', caustic: 'rgba(104,244,255,.35)', brass: '#f0b83a', brassDark: '#825a0e', lanternGlow: 'rgba(92,238,255,.65)',
  },
};

export const FACTION_PALETTE = {
  ally: { primary: '#1b5fa8', deep: '#113c6e', bright: '#56a6f5', ivory: '#faf6eb', brass: '#e5ad34', cyan: '#4be8ff', outline: '#0c1926' },
  enemy: { primary: '#bd3426', deep: '#781d15', bright: '#f0674f', iron: '#2b282c', brass: '#d48232', ember: '#ff9638', outline: '#160b0d' },
};

export function createRng(seed = 7) {
  let state = (seed >>> 0) || 7;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    rollPercent() { return Math.floor(this.next() * 100) + 1; },
  };
}
