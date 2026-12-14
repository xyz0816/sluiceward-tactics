// Canal terrain catalog, elevation rules, dynamic flooding/draining, and directional cover checks.
export const TERRAIN_CATALOG = {
  '.': { code: '.', name: 'Limestone Quay', elevation: 1, moveCost: 1, passable: true, summary: 'Sunlit canal pavement.' },
  'H': { code: 'H', name: 'High Embankment', elevation: 2, moveCost: 1, passable: true, summary: '+15% Hit, +2 Dmg, +1 Ranged Reach firing down.' },
  'T': { code: 'T', name: 'Lighthouse Spire', elevation: 3, moveCost: 1, passable: true, summary: 'Commanding spire (+15% Hit, +2 Dmg, +1 Reach).' },
  'C': { code: 'C', name: 'Sluice Wall', elevation: 1, moveCost: 99, providesCover: true, summary: '-35% incoming hit to adjacent defenders; +2 Crash.' },
  'P': { code: 'P', name: 'Lock Pylon', elevation: 3, moveCost: 99, blocksLos: true, providesCover: true, summary: 'Blocks line of sight; +2 Crash on knockback.' },
  'R': { code: 'R', name: 'Reed Shallows', elevation: 1, moveCost: 2, passable: true, evadeBonus: 20, wet: true, summary: '2 Move, +20% Evade, conducts Volt lightning.' },
  'D': { code: 'D', name: 'Dry Spillway', elevation: 0, moveCost: 1, passable: true, hazard: 'spillway', summary: 'Opening its brass sluice floods & sweeps units 2 tiles!' },
  'W': { code: 'W', name: 'Flooded Canal', elevation: 0, moveCost: 2, passable: true, wet: true, hazard: 'conductive', summary: '2 Move. Chains Voltcaster lightning across all connected water (+3).' },
  '~': { code: '~', name: 'Deep Lock Basin', elevation: 0, moveCost: 99, wet: true, hazard: 'whirlpool', summary: 'Impassable outfall; dragging or flooding foes in deals +6 Whirlpool.' },
  'B': { code: 'B', name: 'Drawbridge', elevation: 1, moveCost: 1, passable: true, summary: 'Span over canal water; prime Overwatch choke.' },
  'G': { code: 'G', name: 'Brass Sluice Gate', elevation: 2, moveCost: 99, providesCover: true, hazard: 'gate', summary: 'Crank Valve, Piston Ram, or Sluice Pulse floods/drains linked channel.' },
};

export function createTileFromCode(code, x, y, gateId = null) {
  const d = TERRAIN_CATALOG[code] ?? TERRAIN_CATALOG['.'];
  return {
    x, y, code: d.code, name: d.name, elevation: d.elevation, moveCost: d.moveCost,
    passable: Boolean(d.passable), blocksLos: Boolean(d.blocksLos), providesCover: Boolean(d.providesCover),
    evadeBonus: d.evadeBonus ?? 0, wet: Boolean(d.wet), hazard: d.hazard ?? null, summary: d.summary, gateId, flowDx: 0, flowDy: 0,
  };
}

export function parseCanalGrid(rows, gates = []) {
  const gl = new Map(gates.map((g) => [`${g.x},${g.y}`, g.id]));
  return rows.map((row, y) => [...row].map((ch, x) => createTileFromCode(ch, x, y, gl.get(`${x},${y}`) ?? null)));
}

export function mutateTileTerrain(grid, x, y, newCode) {
  if (!inBounds(grid, x, y)) return;
  const ex = grid[y][x], u = createTileFromCode(newCode, x, y, ex.gateId);
  u.flowDx = ex.flowDx; u.flowDy = ex.flowDy;
  grid[y][x] = u;
}

export const inBounds = (grid, x, y) => y >= 0 && y < grid.length && x >= 0 && x < grid[0].length;
export const getTile = (grid, x, y) => (inBounds(grid, x, y) ? grid[y][x] : null);
export const manhattan = (x1, y1, x2, y2) => Math.abs(x1 - x2) + Math.abs(y1 - y2);
export const isAdjacent = (a, b) => manhattan(a.x, a.y, b.x, b.y) === 1;
export const hasSteamAt = (state, x, y) => state.steamClouds.some((c) => c.x === x && c.y === y && c.turns > 0);
export const isTileConductive = (tile) => Boolean(tile && (tile.code === 'W' || tile.code === '~' || tile.code === 'R' || tile.wet));

export function getDirectionalCover(state, attackerPos, defender) {
  const dx = attackerPos.x - defender.x, dy = attackerPos.y - defender.y, dirs = [];
  if (dx) dirs.push([Math.sign(dx), 0]);
  if (dy) dirs.push([0, Math.sign(dy)]);
  for (const [cx, cy] of dirs) {
    const t = getTile(state.grid, defender.x + cx, defender.y + cy);
    if (t?.providesCover) return { protected: true, source: t.code === 'P' ? 'Lock Pylon' : t.code === 'G' ? 'Sluice Gate' : 'Sluice Wall' };
  }
  for (const a of state.units) {
    if (a.alive && a.id !== defender.id && a.faction === defender.faction && a.statuses.braced > 0 && isAdjacent(a, defender)) {
      return { protected: true, source: 'Valve Buckler' };
    }
  }
  return { protected: false, source: null };
}
