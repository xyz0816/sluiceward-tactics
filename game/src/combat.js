// Combat math, clean hit/damage forecast, explicit miss-reason attribution, and combos.
import { COMBAT_RULES } from './config.js';
import { computeConductiveChain, resolveSafeLanding, traceSweepDestination } from './hydraulics.js';
import { getDirectionalCover, getTile, hasSteamAt, isAdjacent, isTileConductive, manhattan } from './terrain.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function isFlankingTarget(state, pos, def, faction) {
  if (state.units.some((u) => u.alive && u.faction === faction && !(u.x === pos.x && u.y === pos.y) && manhattan(u.x, u.y, def.x, def.y) <= 2)) return true;
  const dx = pos.x - def.x;
  return (def.facing > 0 && dx < 0) || (def.facing < 0 && dx > 0);
}

export function getEffectiveArmor(state, unit) {
  const tile = getTile(state.grid, unit.x, unit.y);
  if (unit.archetype === 'boiler_captain') return isTileConductive(tile) ? 0 : unit.armor + 1;
  return unit.armor;
}

export function previewAttack(state, attacker, target, ability, attackerPos = attacker) {
  const atkTile = getTile(state.grid, attackerPos.x, attackerPos.y);
  const defTile = getTile(state.grid, target.x, target.y);
  const dist = manhattan(attackerPos.x, attackerPos.y, target.x, target.y);
  const hitFactors = [{ label: 'Base Aim', delta: attacker.baseAcc, kind: 'base' }];
  const dmgFactors = [{ label: ability.name, delta: ability.damage, kind: 'base' }];
  const negativeHitFactors = [];
  let hit = attacker.baseAcc;

  if (ability.accMod) { hit += ability.accMod; hitFactors.push({ label: 'Skill Precision', delta: ability.accMod, kind: ability.accMod > 0 ? 'pos' : 'neg' }); }

  const elevDiff = (atkTile?.elevation ?? 1) - (defTile?.elevation ?? 1);
  const highGround = elevDiff > 0;
  if (highGround) { hit += COMBAT_RULES.highGroundHitBonus; hitFactors.push({ label: 'High Ground', delta: COMBAT_RULES.highGroundHitBonus, kind: 'pos' }); }
  else if (elevDiff < 0 && ability.maxRange > 1) {
    hit -= COMBAT_RULES.uphillHitPenalty;
    const f = { label: 'Uphill Shot', delta: -COMBAT_RULES.uphillHitPenalty, kind: 'neg', code: 'UPHILL' };
    hitFactors.push(f); negativeHitFactors.push(f);
  }

  if (ability.optimalRange && dist > ability.optimalRange) {
    const pen = (dist - ability.optimalRange) * COMBAT_RULES.longRangePenaltyPerTile;
    hit -= pen;
    const f = { label: `Long Range (${dist}t)`, delta: -pen, kind: 'neg', code: 'RANGE' };
    hitFactors.push(f); negativeHitFactors.push(f);
  }

  const cover = ability.ignoresCover ? { protected: false, source: null } : getDirectionalCover(state, attackerPos, target);
  if (cover.protected) {
    hit -= COMBAT_RULES.coverHitPenalty;
    const f = { label: `${cover.source} Cover`, delta: -COMBAT_RULES.coverHitPenalty, kind: 'neg', code: 'COVER' };
    hitFactors.push(f); negativeHitFactors.push(f);
  }
  if (hasSteamAt(state, target.x, target.y)) {
    hit -= COMBAT_RULES.steamEvadePenalty;
    const f = { label: 'Steam Cloud', delta: -COMBAT_RULES.steamEvadePenalty, kind: 'neg', code: 'STEAM' };
    hitFactors.push(f); negativeHitFactors.push(f);
  }
  if (defTile?.evadeBonus > 0) {
    hit -= defTile.evadeBonus;
    const f = { label: defTile.name, delta: -defTile.evadeBonus, kind: 'neg', code: 'REEDS' };
    hitFactors.push(f); negativeHitFactors.push(f);
  }
  if (target.evade > 0) {
    hit -= target.evade;
    const f = { label: `${target.className} Evade`, delta: -target.evade, kind: 'neg', code: 'EVADE' };
    hitFactors.push(f); negativeHitFactors.push(f);
  }

  const flanked = dist === 1 && isFlankingTarget(state, attackerPos, target, attacker.faction);
  if (flanked) { hit += COMBAT_RULES.flankHitBonus; hitFactors.push({ label: 'Flank Angle', delta: COMBAT_RULES.flankHitBonus, kind: 'pos' }); }
  const tethered = target.statuses.tethered > 0;
  if (tethered) { hit += COMBAT_RULES.tetheredHitBonus; hitFactors.push({ label: 'Tethered Primer', delta: COMBAT_RULES.tetheredHitBonus, kind: 'combo' }); }

  const finalHit = clamp(Math.round(hit), COMBAT_RULES.minHit, COMBAT_RULES.maxHit);
  let dmg = ability.damage;
  if (highGround) { dmg += COMBAT_RULES.highGroundDmgBonus; dmgFactors.push({ label: 'High Ground', delta: COMBAT_RULES.highGroundDmgBonus, kind: 'pos' }); }
  if (flanked) {
    const fb = COMBAT_RULES.flankDmgBonus + (attacker.archetype === 'skiff_runner' ? COMBAT_RULES.skiffFlankExtraDmg : 0);
    dmg += fb; dmgFactors.push({ label: 'Flank Strike', delta: fb, kind: 'combo' });
  }
  if (tethered) { dmg += COMBAT_RULES.tetheredComboDmg; dmgFactors.push({ label: 'Tether Combo', delta: COMBAT_RULES.tetheredComboDmg, kind: 'combo' }); }
  if (target.statuses.exposed > 0) { dmg += COMBAT_RULES.exposedDmgBonus; dmgFactors.push({ label: 'Exposed', delta: COMBAT_RULES.exposedDmgBonus, kind: 'combo' }); }

  let conductive = { active: false, waterTiles: [], chainedUnits: [] };
  if (ability.conductiveChain && isTileConductive(defTile)) {
    conductive = computeConductiveChain(state, target.x, target.y, attacker.faction);
    dmg += COMBAT_RULES.waterSurgeBonusDmg;
    dmgFactors.push({ label: 'Conductive Water', delta: COMBAT_RULES.waterSurgeBonusDmg, kind: 'volt' });
  }

  const effArmor = getEffectiveArmor(state, target);
  if (!ability.pierceArmor && effArmor > 0) {
    dmg = Math.max(1, dmg - effArmor);
    dmgFactors.push({ label: target.archetype === 'boiler_captain' ? 'Furnace Armor' : 'Iron Armor', delta: -effArmor, kind: 'neg' });
  } else if (target.archetype === 'boiler_captain' && isTileConductive(defTile)) {
    dmgFactors.push({ label: 'Furnace Doused (Wet)', delta: 0, kind: 'volt' });
  }

  let displacement = null;
  if (ability.displacement) {
    const primX = Math.abs(target.x - attackerPos.x) >= Math.abs(target.y - attackerPos.y);
    const sign = ability.displacement > 0 ? 1 : -1;
    const dx = (primX ? Math.sign(target.x - attackerPos.x) : 0) * sign;
    const dy = (primX ? 0 : Math.sign(target.y - attackerPos.y)) * sign;
    if (dx || dy) {
      const sim = traceSweepDestination(state, target, dx, dy, Math.abs(ability.displacement), attacker.id);
      displacement = { mode: ability.displacement > 0 ? 'push' : 'pull', dx, dy, steps: Math.abs(ability.displacement), ...sim };
      if (sim.extraDamage > 0) dmgFactors.push({ label: sim.outcome === 'whirlpool' ? 'Whirlpool Plunge' : 'Wall Crash', delta: sim.extraDamage, kind: 'combo' });
    }
  }

  const totalDamage = dmg + (displacement?.extraDamage ?? 0);
  return { ability, attackerId: attacker.id, targetId: target.id, hitChance: finalHit, baseDamage: dmg, totalDamage, lethal: totalDamage >= target.hp + target.shield, highGround, flanked, tethered, cover, conductive, displacement, hitFactors, dmgFactors, negativeHitFactors };
}

export function explainMissReason(preview, roll) {
  const primary = [...preview.negativeHitFactors].sort((a, b) => a.delta - b.delta)[0];
  if (primary) {
    return { shortBanner: `MISS · ${primary.label.toUpperCase()} (${primary.delta}%)`, logDetail: `missed (roll ${roll} > ${preview.hitChance}%): ${primary.label} (${primary.delta}%)`, causeCode: primary.code };
  }
  return { shortBanner: `MISS · WIDE SHOT (${preview.hitChance}%)`, logDetail: `missed (roll ${roll} > ${preview.hitChance}%): Glancing shot`, causeCode: 'WIDE' };
}

function dealDamage(unit, amount) {
  let rem = amount;
  if (unit.shield > 0) { const abs = Math.min(unit.shield, rem); unit.shield -= abs; rem -= abs; }
  unit.hp = Math.max(0, unit.hp - rem);
  unit.flashTimer = 0.42;
  const killed = unit.hp <= 0;
  if (killed) unit.alive = false;
  return { killed };
}

export function resolveAttack(state, attacker, target, ability, forcedRoll = null, immediateRender = false) {
  const preview = previewAttack(state, attacker, target, ability);
  const roll = forcedRoll ?? state.rng.rollPercent();
  attacker.facing = target.x >= attacker.x ? 1 : -1;

  if (roll > preview.hitChance) {
    const missInfo = explainMissReason(preview, roll);
    if (target.faction === 'ally') state.stats.enemyShotsMissed += 1;
    return { hit: false, roll, preview, missInfo, chainHits: [], killed: false, totalDamage: 0 };
  }

  let { killed } = dealDamage(target, preview.baseDamage);
  let totalDealt = preview.baseDamage;
  if (preview.tethered) { target.statuses.tethered = 0; if (attacker.faction === 'ally') state.stats.combosTriggered += 1; }
  if (target.statuses.exposed > 0) target.statuses.exposed = 0;
  if (preview.highGround && attacker.faction === 'ally') state.stats.highGroundHits += 1;
  if (preview.flanked && attacker.faction === 'ally') state.stats.flankHits += 1;
  if (target.alive && ability.appliesStatus) target.statuses[ability.appliesStatus] = 2;

  let displacementOutcome = null;
  if (target.alive && preview.displacement) {
    const dp = preview.displacement;
    const fromX = target.x, fromY = target.y;
    const landed = dp.outcome === 'whirlpool' ? resolveSafeLanding(state, target, dp.toX, dp.toY, dp.dx, dp.dy, fromX, fromY) : { x: dp.toX, y: dp.toY };
    target.x = landed.x; target.y = landed.y;
    if (immediateRender) { target.renderX = landed.x; target.renderY = landed.y; }
    if (dp.extraDamage > 0) {
      killed = dealDamage(target, dp.extraDamage).killed || killed;
      totalDealt += dp.extraDamage;
      if (attacker.faction === 'ally') state.stats.combosTriggered += 1;
    }
    if (dp.collidedUnitId) {
      const col = state.units.find((u) => u.id === dp.collidedUnitId && u.alive);
      if (col) {
        const cr = dealDamage(col, COMBAT_RULES.wallCrashDmg);
        totalDealt += COMBAT_RULES.wallCrashDmg;
        if (cr.killed && attacker.faction === 'ally') state.stats.kills += 1;
      }
    }
    displacementOutcome = { ...dp, fromX, fromY, landedX: landed.x, landedY: landed.y };
  }

  const chainHits = [];
  if (ability.conductiveChain) {
    const targets = preview.conductive.active
      ? preview.conductive.chainedUnits
      : state.units.filter((u) => u.alive && u.faction !== attacker.faction && u.id !== target.id && isAdjacent(u, target));
    for (const foe of targets) {
      if (!foe.alive) continue;
      const dmg = preview.conductive.active ? 4 : 2;
      const cr = dealDamage(foe, dmg);
      totalDealt += dmg;
      chainHits.push({ unitId: foe.id, unitName: foe.name, x: foe.x, y: foe.y, damage: dmg, killed: cr.killed });
      if (attacker.faction === 'ally') {
        state.stats.waterChains += 1; state.stats.combosTriggered += 1;
        if (cr.killed) state.stats.kills += 1;
      }
    }
  }

  if (attacker.faction === 'ally') { state.stats.damageDealt += totalDealt; if (killed) state.stats.kills += 1; }
  return { hit: true, roll, preview, missInfo: null, displacementOutcome, chainHits, killed, totalDamage: totalDealt };
}
