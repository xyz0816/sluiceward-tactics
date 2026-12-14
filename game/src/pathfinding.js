// Dijkstra movement range, A* path reconstruction, Bresenham LOS, and ability targeting.
import { COMBAT_RULES } from './config.js';
import { getTile, inBounds, manhattan } from './terrain.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const unitAt = (state, x, y, skip = null) => state.units.find((u) => u.alive && u.id !== skip && u.x === x && u.y === y) ?? null;

export function computeReachableTiles(state, unit) {
  const best = new Map([[`${unit.x},${unit.y}`, 0]]), cameFrom = new Map();
  const q = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (q.length) {
    q.sort((a, b) => a.cost - b.cost);
    const cur = q.shift(), ck = `${cur.x},${cur.y}`;
    if (cur.cost > (best.get(ck) ?? Infinity)) continue;
    const ct = getTile(state.grid, cur.x, cur.y);
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(state.grid, nx, ny)) continue;
      const nt = getTile(state.grid, nx, ny);
      if (nt.passable && Math.abs(nt.elevation - ct.elevation) <= 1) {
        const blk = unitAt(state, nx, ny, unit.id);
        if (!blk || blk.faction === unit.faction) {
          const total = cur.cost + (unit.canVault && nt.code === 'W' ? 1 : nt.moveCost), nk = `${nx},${ny}`;
          if (total <= unit.move && total < (best.get(nk) ?? Infinity)) {
            best.set(nk, total); cameFrom.set(nk, { x: cur.x, y: cur.y }); q.push({ x: nx, y: ny, cost: total });
          }
        }
      }
      if (unit.canVault && (!nt.passable || nt.code === 'W') && nt.code !== 'P') {
        const vx = cur.x + dx * 2, vy = cur.y + dy * 2;
        if (inBounds(state.grid, vx, vy)) {
          const lt = getTile(state.grid, vx, vy);
          if (lt.passable && Math.abs(lt.elevation - ct.elevation) <= 1 && !unitAt(state, vx, vy, unit.id)) {
            const total = cur.cost + 2, vk = `${vx},${vy}`;
            if (total <= unit.move && total < (best.get(vk) ?? Infinity)) {
              best.set(vk, total); cameFrom.set(vk, { x: cur.x, y: cur.y }); q.push({ x: vx, y: vy, cost: total });
            }
          }
        }
      }
    }
  }
  const reachable = new Map();
  for (const [k, cost] of best.entries()) {
    const [x, y] = k.split(',').map(Number);
    if ((x !== unit.x || y !== unit.y) && !unitAt(state, x, y, unit.id)) reachable.set(k, { x, y, cost });
  }
  return { reachable, cameFrom };
}

export function findShortestPath(cameFrom, sx, sy, dx, dy) {
  const path = [{ x: dx, y: dy }];
  let key = `${dx},${dy}`, guard = 0;
  while (cameFrom.has(key) && guard < 40) {
    const prev = cameFrom.get(key);
    path.push(prev);
    if (prev.x === sx && prev.y === sy) break;
    key = `${prev.x},${prev.y}`; guard += 1;
  }
  return path.reverse();
}

export function checkLineOfSight(grid, x0, y0, x1, y1) {
  let cx = x0, cy = y0, dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
  while (cx !== x1 || cy !== y1) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; cx += sx; }
    if (e2 < dx) { err += dx; cy += sy; }
    if (cx === x1 && cy === y1) break;
    if (getTile(grid, cx, cy)?.blocksLos) return false;
  }
  return true;
}

export function getEffectiveMaxRange(state, unit, ab, fromPos = unit) {
  const tile = getTile(state.grid, fromPos.x, fromPos.y);
  return ab.maxRange + (ab.maxRange >= 3 && tile?.elevation >= 2 ? COMBAT_RULES.highGroundRangeBonus : 0);
}

export function findVaultLandingTile(state, unit, target) {
  let best = null, bestScore = -Infinity;
  for (const [dx, dy] of DIRS) {
    const lx = target.x + dx, ly = target.y + dy;
    const t = getTile(state.grid, lx, ly);
    if (!t?.passable || unitAt(state, lx, ly, unit.id)) continue;
    const sc = manhattan(unit.x, unit.y, lx, ly) * 2 + t.elevation;
    if (sc > bestScore) { bestScore = sc; best = { x: lx, y: ly }; }
  }
  return best;
}

export function computeAbilityTargets(state, unit, ab, fromPos = unit) {
  const rangeTiles = new Set(), validTargets = new Set();
  if (!ab) return { rangeTiles, validTargets };
  if (ab.targetType === 'self') { const k = `${fromPos.x},${fromPos.y}`; rangeTiles.add(k); validTargets.add(k); return { rangeTiles, validTargets }; }
  const maxR = getEffectiveMaxRange(state, unit, ab, fromPos);
  for (let y = 0; y < state.grid.length; y += 1) {
    for (let x = 0; x < state.grid[0].length; x += 1) {
      const dist = manhattan(fromPos.x, fromPos.y, x, y);
      if (dist < ab.minRange || dist > maxR) continue;
      if (ab.requiresLos && !checkLineOfSight(state.grid, fromPos.x, fromPos.y, x, y)) continue;
      const t = getTile(state.grid, x, y), k = `${x},${y}`;
      rangeTiles.add(k);
      if (ab.targetType === 'tile') { if (t.passable || t.code === 'W') validTargets.add(k); }
      else if (ab.targetType === 'gate_or_self') { if (t.gateId || (x === fromPos.x && y === fromPos.y)) validTargets.add(k); }
      else {
        const occ = unitAt(state, x, y, unit.id);
        if (occ && occ.faction !== unit.faction) { if (ab.kind !== 'vault_attack' || findVaultLandingTile(state, unit, occ)) validTargets.add(k); }
        else if (ab.targetType === 'enemy_or_gate' && t.gateId) validTargets.add(k);
      }
    }
  }
  return { rangeTiles, validTargets };
}
