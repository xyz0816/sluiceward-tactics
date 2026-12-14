// Iron Dredge AI: tactical scoring, cover/high-ground seeking, mortar placement, sluice sabotage, and intent telegraphing.
import { getAbility, isAbilityReady } from './abilities.js';
import { previewAttack } from './combat.js';
import { previewGateToggle } from './hydraulics.js';
import { computeAbilityTargets, computeReachableTiles } from './pathfinding.js';
import { getDirectionalCover, getTile, hasSteamAt, isTileConductive, manhattan } from './terrain.js';

const inShutSpillway = (state, x, y) => state.gates.some((g) => !g.open && g.channel.some(([cx, cy]) => cx === x && cy === y));

function scoreTilePosition(state, enemy, x, y, allies) {
  const tile = getTile(state.grid, x, y);
  let score = (tile?.elevation ?? 1) * 4.5, nearest = null, bestD = Infinity;
  for (const a of allies) { const d = manhattan(x, y, a.x, a.y); if (d < bestD) { bestD = d; nearest = a; } }
  if (nearest) {
    if (getDirectionalCover(state, nearest, { id: enemy.id, x, y, faction: enemy.faction }).protected) score += 7.5;
    score -= (enemy.archetype === 'rivet_marksman' || enemy.archetype === 'boiler_captain') ? Math.abs(bestD - 4) * 2.2 : bestD * 3.1;
  }
  if (tile?.code === 'R') score += 3;
  if (hasSteamAt(state, x, y)) score += 4;
  if (inShutSpillway(state, x, y)) score -= 4;
  if (enemy.archetype === 'boiler_captain' && isTileConductive(tile)) score -= 9;
  return score;
}

export function chooseEnemyAction(state, enemy) {
  const allies = state.units.filter((u) => u.alive && u.faction === 'ally');
  if (!allies.length) return { type: 'wait' };
  const { reachable, cameFrom } = computeReachableTiles(state, enemy);
  const candidates = [{ x: enemy.x, y: enemy.y, cost: 0 }, ...reachable.values()];
  let bestPlan = null, bestScore = -Infinity;

  for (const pos of candidates) {
    const posScore = scoreTilePosition(state, enemy, pos.x, pos.y, allies);
    if (posScore > bestScore) { bestScore = posScore; bestPlan = { type: 'move_only', destX: pos.x, destY: pos.y, cameFrom }; }

    for (const g of state.gates) {
      if (manhattan(pos.x, pos.y, g.x, g.y) === 1 && !g.open) {
        const gp = previewGateToggle(state, g.id);
        const allyHits = gp.sweeps.filter((s) => s.faction === 'ally').length;
        const foeHits = gp.sweeps.filter((s) => s.faction === 'enemy').length;
        if (allyHits > foeHits) {
          const v = posScore + 26 * allyHits - 14 * foeHits;
          if (v > bestScore) { bestScore = v; bestPlan = { type: 'toggle_gate', destX: pos.x, destY: pos.y, cameFrom, gateId: g.id }; }
        }
      }
    }

    for (const abId of enemy.abilities) {
      if (!isAbilityReady(enemy, abId)) continue;
      const ab = getAbility(abId), { validTargets } = computeAbilityTargets(state, enemy, ab, pos);
      if (ab.kind === 'mortar') {
        for (const key of validTargets) {
          const [tx, ty] = key.split(',').map(Number);
          const hits = allies.filter((a) => manhattan(a.x, a.y, tx, ty) <= ab.radius).length;
          if (!hits) continue;
          const v = posScore + 18 + hits * 14;
          if (v > bestScore) { bestScore = v; bestPlan = { type: 'mortar', destX: pos.x, destY: pos.y, cameFrom, abilityId: abId, targetX: tx, targetY: ty }; }
        }
      } else {
        for (const key of validTargets) {
          const [tx, ty] = key.split(',').map(Number);
          const target = allies.find((a) => a.x === tx && a.y === ty);
          if (!target) continue;
          const prev = previewAttack(state, enemy, target, ab, pos);
          const v = posScore + (prev.hitChance / 100) * prev.totalDamage * 5.2 + (prev.lethal ? 22 : 0) + (prev.highGround ? 4 : 0);
          if (v > bestScore) { bestScore = v; bestPlan = { type: 'attack', destX: pos.x, destY: pos.y, cameFrom, abilityId: abId, targetId: target.id, preview: prev }; }
        }
      }
    }
  }
  return bestPlan ?? { type: 'wait' };
}

export function refreshEnemyIntents(state) {
  const allies = state.units.filter((u) => u.alive && u.faction === 'ally');
  for (const u of state.units) {
    if (!u.alive || u.faction !== 'enemy' || !allies.length) { u.intent = null; continue; }
    const plan = chooseEnemyAction(state, u);
    if (plan.type === 'attack') {
      const t = allies.find((a) => a.id === plan.targetId);
      u.intent = t ? { kind: 'attack', targetId: t.id, targetName: t.name, hitChance: plan.preview.hitChance, damage: plan.preview.totalDamage, label: `${plan.preview.totalDamage} Dmg (${plan.preview.hitChance}%) → ${t.name}` } : null;
    } else if (plan.type === 'mortar') {
      u.intent = { kind: 'mortar', targetX: plan.targetX, targetY: plan.targetY, label: `Mortar (${plan.targetX},${plan.targetY})` };
    } else if (plan.type === 'toggle_gate') {
      u.intent = { kind: 'gate', gateId: plan.gateId, label: 'Trigger Sluice Gate!' };
    } else {
      u.intent = { kind: 'advance', label: 'Advancing for cover' };
    }
  }
}
