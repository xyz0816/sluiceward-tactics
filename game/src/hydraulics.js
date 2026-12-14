// Dynamic hydraulic canal engine: sluice gate flood/drain simulation, sweeps, and water conductivity.
import { COMBAT_RULES } from './config.js';
import { getTile, inBounds, isTileConductive, mutateTileTerrain } from './terrain.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const getGateChannelTiles = (state, gate) =>
  gate.channel.map(([x, y]) => ({ x, y, tile: getTile(state.grid, x, y) })).filter((e) => e.tile !== null);

export function resolveSafeLanding(state, unit, destX, destY, dx, dy, fallbackX, fallbackY) {
  let sx = destX - dx, sy = destY - dy;
  for (let i = 0; i < 4; i += 1) {
    if (inBounds(state.grid, sx, sy)) {
      const tile = getTile(state.grid, sx, sy);
      if (tile?.passable && !state.units.some((u) => u.alive && u.id !== unit.id && u.x === sx && u.y === sy)) return { x: sx, y: sy };
    }
    sx -= dx; sy -= dy;
  }
  return { x: fallbackX, y: fallbackY };
}

export function traceSweepDestination(state, unit, dx, dy, steps, ignoreUnitId = null) {
  let cx = unit.x, cy = unit.y, extraDamage = 0, outcome = 'swept', collidedUnitId = null;
  for (let s = 0; s < steps; s += 1) {
    const nx = cx + dx, ny = cy + dy;
    if (!inBounds(state.grid, nx, ny)) { extraDamage += COMBAT_RULES.wallCrashDmg; outcome = 'wall_crash'; break; }
    const next = getTile(state.grid, nx, ny);
    if (next.hazard === 'whirlpool') { cx = nx; cy = ny; extraDamage += COMBAT_RULES.whirlpoolFallDmg; outcome = 'whirlpool'; break; }
    if (!next.passable) { extraDamage += COMBAT_RULES.wallCrashDmg; outcome = 'wall_crash'; break; }
    const blocker = state.units.find((u) => u.alive && u.id !== unit.id && u.id !== ignoreUnitId && u.x === nx && u.y === ny);
    if (blocker) { extraDamage += COMBAT_RULES.wallCrashDmg; outcome = 'unit_crash'; collidedUnitId = blocker.id; break; }
    cx = nx; cy = ny;
  }
  return { toX: cx, toY: cy, extraDamage, outcome, collidedUnitId };
}

export function previewGateToggle(state, gateId) {
  const gate = state.gates.find((g) => g.id === gateId);
  if (!gate) return null;
  const willOpen = !gate.open;
  const tiles = getGateChannelTiles(state, gate);
  const sweeps = [];
  if (willOpen) {
    for (const { x, y } of tiles) {
      const unit = state.units.find((u) => u.alive && u.x === x && u.y === y);
      if (!unit) continue;
      const sim = traceSweepDestination(state, unit, gate.flowDx, gate.flowDy, COMBAT_RULES.floodSweepDistance);
      const damage = COMBAT_RULES.floodSweepDmg + sim.extraDamage;
      sweeps.push({ unitId: unit.id, unitName: unit.name, faction: unit.faction, fromX: unit.x, fromY: unit.y, toX: sim.toX, toY: sim.toY, damage, outcome: sim.outcome, lethal: damage >= unit.hp + unit.shield });
    }
  }
  return { gateId: gate.id, gateName: gate.name, willOpen, actionLabel: willOpen ? 'OPEN SLUICE · FLOOD SURGE' : 'SHUT SLUICE · DRAIN CANAL', flowDx: gate.flowDx, flowDy: gate.flowDy, affectedTiles: tiles.map((t) => ({ x: t.x, y: t.y })), sweeps };
}

export function toggleSluiceGate(state, gateId, actorName = 'Guild', immediateRender = false) {
  const gate = state.gates.find((g) => g.id === gateId);
  if (!gate) return null;
  gate.open = !gate.open;
  const opened = gate.open, affectedTiles = [], sweepResults = [];

  for (const [x, y] of gate.channel) {
    const tile = getTile(state.grid, x, y);
    if (!tile) continue;
    if (opened && tile.code === 'D') {
      mutateTileTerrain(state.grid, x, y, 'W');
      state.grid[y][x].flowDx = gate.flowDx; state.grid[y][x].flowDy = gate.flowDy;
      affectedTiles.push({ x, y });
    } else if (!opened && tile.code === 'W') {
      const otherOpen = state.gates.some((o) => o.id !== gate.id && o.open && o.channel.some(([ox, oy]) => ox === x && oy === y));
      if (!otherOpen) {
        mutateTileTerrain(state.grid, x, y, 'D');
        state.grid[y][x].flowDx = 0; state.grid[y][x].flowDy = 0;
        affectedTiles.push({ x, y });
      }
    }
  }

  if (opened) {
    const inChannel = state.units
      .filter((u) => u.alive && gate.channel.some(([cx, cy]) => cx === u.x && cy === u.y))
      .sort((a, b) => (b.x * gate.flowDx + b.y * gate.flowDy) - (a.x * gate.flowDx + a.y * gate.flowDy));
    for (const unit of inChannel) {
      const sim = traceSweepDestination(state, unit, gate.flowDx, gate.flowDy, COMBAT_RULES.floodSweepDistance);
      const totalDmg = COMBAT_RULES.floodSweepDmg + sim.extraDamage;
      const fromX = unit.x, fromY = unit.y;
      const landed = sim.outcome === 'whirlpool' ? resolveSafeLanding(state, unit, sim.toX, sim.toY, gate.flowDx, gate.flowDy, fromX, fromY) : { x: sim.toX, y: sim.toY };
      unit.x = landed.x; unit.y = landed.y;
      if (immediateRender) { unit.renderX = landed.x; unit.renderY = landed.y; }
      let rem = totalDmg;
      if (unit.shield > 0) { const abs = Math.min(unit.shield, rem); unit.shield -= abs; rem -= abs; }
      unit.hp = Math.max(0, unit.hp - rem); unit.flashTimer = 0.45;
      const killed = unit.hp <= 0;
      if (killed) unit.alive = false;
      if (sim.collidedUnitId) {
        const other = state.units.find((u) => u.id === sim.collidedUnitId && u.alive);
        if (other) { other.hp = Math.max(0, other.hp - COMBAT_RULES.wallCrashDmg); other.flashTimer = 0.35; if (other.hp <= 0) other.alive = false; }
      }
      if (unit.faction === 'enemy') { state.stats.floodSweeps += 1; state.stats.damageDealt += totalDmg; if (killed) state.stats.kills += 1; }
      sweepResults.push({ unitId: unit.id, unitName: unit.name, faction: unit.faction, fromX, fromY, toX: sim.toX, toY: sim.toY, landedX: landed.x, landedY: landed.y, damage: totalDmg, outcome: sim.outcome, killed });
    }
  }
  state.stats.gatesToggled += 1;
  return { gate, opened, actorName, affectedTiles, sweepResults };
}

export function computeConductiveChain(state, startX, startY, attackerFaction) {
  const startTile = getTile(state.grid, startX, startY);
  if (!startTile || !isTileConductive(startTile)) return { active: false, waterTiles: [], chainedUnits: [] };
  const visited = new Set([`${startX},${startY}`]);
  const queue = [{ x: startX, y: startY }], waterTiles = [{ x: startX, y: startY }];
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy, key = `${nx},${ny}`;
      if (visited.has(key) || !inBounds(state.grid, nx, ny)) continue;
      if (isTileConductive(getTile(state.grid, nx, ny))) {
        visited.add(key); queue.push({ x: nx, y: ny }); waterTiles.push({ x: nx, y: ny });
      }
    }
  }
  const chainedUnits = state.units.filter((u) => u.alive && u.faction !== attackerFaction && !(u.x === startX && u.y === startY) && visited.has(`${u.x},${u.y}`));
  return { active: true, waterTiles, chainedUnits };
}

export function initializeHydraulics(state) {
  for (const gate of state.gates) {
    if (!gate.open) continue;
    for (const [x, y] of gate.channel) {
      if (getTile(state.grid, x, y)?.code === 'D') mutateTileTerrain(state.grid, x, y, 'W');
      if (inBounds(state.grid, x, y)) { state.grid[y][x].flowDx = gate.flowDx; state.grid[y][x].flowDy = gate.flowDy; }
    }
  }
}
