// Unified speed-initiative turn queue, contiguous ally switching, undo stack, and victory ranking.
import { getAbility } from './abilities.js';
import { refreshEnemyIntents } from './ai.js';
import { createRng } from './config.js';
import { initializeHydraulics } from './hydraulics.js';
import { getMapConfig } from './maps.js';
import { computeAbilityTargets, computeReachableTiles } from './pathfinding.js';
import { parseCanalGrid } from './terrain.js';
import { createUnit } from './units.js';

export const buildTurnOrder = (units) =>
  units.filter((u) => u.alive).sort((a, b) => (b.speed - a.speed) || (a.faction === b.faction ? a.id.localeCompare(b.id) : a.faction === 'ally' ? -1 : 1)).map((u) => u.id);

export function createBattleState(stageIndex = 0, seed = 7) {
  const map = getMapConfig(stageIndex);
  const gates = map.gates.map((g) => ({ ...g, channel: g.channel.map(([x, y]) => [x, y]) }));
  const allies = map.allies.map((a, i) => createUnit(a, i));
  const enemies = map.enemies.map((e, i) => createUnit(e, i));
  const units = [...allies, ...enemies];
  const state = {
    stageIndex: map.index, mapId: map.id, mapName: map.name, biomeKey: map.biome, subtitle: map.subtitle, parTurns: map.parTurns,
    rng: createRng(seed + stageIndex * 31), grid: parseCanalGrid(map.grid, gates), gates, units, turnOrder: buildTurnOrder(units),
    activeUnitId: null, round: 1, selectedAbilityId: null, hoverTile: null, cursorTile: { x: allies[0].x, y: allies[0].y },
    reachableMap: new Map(), cameFromMap: new Map(), rangeTiles: new Set(), validTargets: new Set(), undoSnapshot: null,
    steamClouds: [], mortars: [], combatLog: [], effects: [], particles: [], shakeTime: 0, shakeMag: 0, showThreat: false,
    outcome: null, busy: false, showTitle: false,
    stats: { damageDealt: 0, kills: 0, combosTriggered: 0, floodSweeps: 0, waterChains: 0, highGroundHits: 0, flankHits: 0, enemyShotsMissed: 0, gatesToggled: 0 },
  };
  initializeHydraulics(state);
  addLog(state, `${map.name}: ${map.subtitle}`, 'water');
  advanceToNextReadyUnit(state);
  refreshEnemyIntents(state);
  return state;
}

export const getUnitById = (state, id) => state.units.find((u) => u.id === id) ?? null;
export const getActiveUnit = (state) => getUnitById(state, state.activeUnitId);

export function addLog(state, text, tone = 'normal') {
  state.combatLog.unshift({ id: `${state.round}-${state.combatLog.length}`, round: state.round, text, tone });
  if (state.combatLog.length > 24) state.combatLog.length = 24;
}

export function refreshActiveOverlays(state) {
  const unit = getActiveUnit(state);
  if (!unit?.alive || unit.faction !== 'ally' || state.outcome) {
    state.reachableMap = new Map(); state.cameFromMap = new Map(); state.rangeTiles = new Set(); state.validTargets = new Set();
    return;
  }
  if (!unit.movedThisTurn) {
    const { reachable, cameFrom } = computeReachableTiles(state, unit);
    state.reachableMap = reachable; state.cameFromMap = cameFrom;
  } else { state.reachableMap = new Map(); state.cameFromMap = new Map(); }

  const abId = state.selectedAbilityId ?? unit.abilities[0];
  state.selectedAbilityId = abId;
  const ab = getAbility(abId);
  if (ab && !unit.actionUsedThisTurn && (unit.cooldowns[abId] ?? 0) <= 0) {
    const { rangeTiles, validTargets } = computeAbilityTargets(state, unit, ab, unit);
    state.rangeTiles = rangeTiles; state.validTargets = validTargets;
  } else { state.rangeTiles = new Set(); state.validTargets = new Set(); }
}

export function startUnitTurn(state, unit) {
  state.activeUnitId = unit.id;
  unit.movedThisTurn = false; unit.actionUsedThisTurn = false; unit.statuses.overwatch = 0; unit.statuses.braced = 0;
  state.undoSnapshot = null;
  for (const k of Object.keys(unit.cooldowns)) if (unit.cooldowns[k] > 0) unit.cooldowns[k] -= 1;
  state.selectedAbilityId = unit.abilities[0] ?? null;
  state.cursorTile = { x: unit.x, y: unit.y };
  refreshActiveOverlays(state);
}

export function evaluateMatchOutcome(state) {
  if (!state.units.some((u) => u.alive && u.faction === 'enemy')) { state.outcome = 'victory'; refreshActiveOverlays(state); return 'victory'; }
  if (!state.units.some((u) => u.alive && u.faction === 'ally')) { state.outcome = 'defeat'; refreshActiveOverlays(state); return 'defeat'; }
  return null;
}

function startNewRound(state) {
  state.round += 1;
  for (const u of state.units) {
    if (u.alive) u.actedThisRound = false;
    if (u.statuses.tethered > 0) u.statuses.tethered -= 1;
    if (u.statuses.exposed > 0) u.statuses.exposed -= 1;
  }
  for (const c of state.steamClouds) c.turns -= 1;
  state.steamClouds = state.steamClouds.filter((c) => c.turns > 0);
  state.turnOrder = buildTurnOrder(state.units);
  addLog(state, `Round ${state.round} begins — turn order refreshed.`, 'normal');
}

export function advanceToNextReadyUnit(state) {
  if (evaluateMatchOutcome(state)) return null;
  state.turnOrder = buildTurnOrder(state.units);
  let next = state.turnOrder.map((id) => getUnitById(state, id)).find((u) => u?.alive && !u.actedThisRound);
  if (!next) {
    startNewRound(state);
    next = state.turnOrder.map((id) => getUnitById(state, id)).find((u) => u?.alive && !u.actedThisRound);
  }
  if (next) startUnitTurn(state, next);
  refreshEnemyIntents(state);
  return next;
}

export function getContiguousReadyAllies(state) {
  const block = [];
  for (const id of state.turnOrder) {
    const u = getUnitById(state, id);
    if (!u?.alive || u.actedThisRound) continue;
    if (u.faction !== 'ally') break;
    block.push(u);
  }
  return block;
}

export function switchReadyAlly(state, targetId = null) {
  const active = getActiveUnit(state);
  if (!active || active.faction !== 'ally' || state.busy || state.outcome || active.movedThisTurn || active.actionUsedThisTurn) return false;
  const block = getContiguousReadyAllies(state);
  if (block.length <= 1) return false;
  const chosen = targetId ? block.find((u) => u.id === targetId) : block[(block.findIndex((u) => u.id === active.id) + 1) % block.length];
  if (!chosen || chosen.id === active.id) return false;
  startUnitTurn(state, chosen);
  return true;
}

export const saveUndoMove = (state, u) => { state.undoSnapshot = { unitId: u.id, x: u.x, y: u.y, facing: u.facing }; };

export function undoLastMove(state) {
  const u = getActiveUnit(state);
  if (!u || !state.undoSnapshot || state.undoSnapshot.unitId !== u.id || u.actionUsedThisTurn) return false;
  u.x = state.undoSnapshot.x; u.y = state.undoSnapshot.y; u.renderX = u.x; u.renderY = u.y; u.facing = state.undoSnapshot.facing;
  u.movedThisTurn = false; state.undoSnapshot = null;
  refreshActiveOverlays(state);
  return true;
}

export function computeMissionRank(state) {
  if (state.outcome !== 'victory') return 'F';
  const surv = state.units.filter((u) => u.faction === 'ally' && u.alive).length;
  const pts = surv * 25 + (state.round <= state.parTurns ? 25 : Math.max(0, 25 - (state.round - state.parTurns) * 8)) + state.stats.combosTriggered * 8 + state.stats.floodSweeps * 10 + state.stats.enemyShotsMissed * 5;
  return pts >= 120 ? 'S' : pts >= 90 ? 'A' : 'B';
}
