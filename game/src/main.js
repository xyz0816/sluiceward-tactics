// Main loop, smooth movement/flood/knockback choreography, particles, AI turns, and bootstrap.
import { getAbility } from './abilities.js';
import { chooseEnemyAction, refreshEnemyIntents } from './ai.js';
import { sound } from './audio.js';
import { resolveAttack } from './combat.js';
import { spawnParticles } from './fx-renderer.js';
import { renderHud, showBannerToast } from './hud.js';
import { toggleSluiceGate } from './hydraulics.js';
import { attachInputHandlers } from './input.js';
import { MAPS } from './maps.js';
import { findShortestPath, findVaultLandingTile } from './pathfinding.js';
import { renderBattlefield } from './renderer.js';
import { stageShowcaseShot } from './shots.js';
import { addLog, advanceToNextReadyUnit, createBattleState, evaluateMatchOutcome, getActiveUnit, getUnitById, refreshActiveOverlays, saveUndoMove, switchReadyAlly, undoLastMove } from './state.js';
import { getTile, manhattan } from './terrain.js';

const canvas = document.getElementById('battlefield');
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot'), seedParam = Number(params.get('seed')) || 7;
let state = shotParam ? stageShowcaseShot(shotParam, seedParam) : createBattleState(0, seedParam);
if (!shotParam) state.showTitle = true;

let boardTransform = null, toastTimer = null, animClock = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pushFx = (fx) => state.effects.push({ ...fx, maxTtl: fx.ttl });
const callout = (x, y, text, bg, fg = '#fffdf7', ttl = 1.5) => pushFx({ kind: 'callout', x, y, text, bg, fg, ttl });
const shake = (mag = 5, dur = 0.22) => { state.shakeMag = mag; state.shakeTime = dur; };
const flashToast = (text, ms = 1600) => { showBannerToast(text); if (toastTimer) clearTimeout(toastTimer); toastTimer = setTimeout(() => showBannerToast(''), ms); };

async function animateSlide(u, fx, fy, tx, ty, steps = 9) {
  for (let i = 1; i <= steps; i += 1) {
    const t = 1 - Math.pow(1 - i / steps, 2);
    u.renderX = fx + (tx - fx) * t; u.renderY = fy + (ty - fy) * t;
    await sleep(16);
  }
  u.renderX = tx; u.renderY = ty;
}

async function animateLunge(a, tx, ty) {
  a.lungeX = Math.sign(tx - a.x) * 9; a.lungeY = Math.sign(ty - a.y) * 5;
  await sleep(80); a.lungeX = 0; a.lungeY = 0;
}

async function animateMovePath(u, path) {
  if (!path || path.length < 2) return;
  for (let i = 1; i < path.length; i += 1) {
    const p = path[i - 1], d = path[i];
    if (d.x !== p.x) u.facing = d.x > p.x ? 1 : -1;
    sound.playStep();
    await animateSlide(u, p.x, p.y, d.x, d.y, 7);
    u.x = d.x; u.y = d.y;
    await checkOverwatch(u);
    if (!u.alive) break;
  }
}

async function checkOverwatch(mover) {
  for (const w of state.units.filter((u) => u.alive && u.faction !== mover.faction && u.statuses.overwatch > 0 && manhattan(u.x, u.y, mover.x, mover.y) <= 5)) {
    if (!mover.alive) break;
    w.statuses.overwatch = 0;
    const res = resolveAttack(state, w, mover, getAbility(w.abilities[0]), null, true);
    if (res.hit) {
      sound.playComboHit(); shake(4, 0.18); spawnParticles(state, mover.x, mover.y, '#ffd257', 12);
      pushFx({ kind: 'tracer', fromX: w.x, fromY: w.y, toX: mover.x, toY: mover.y, color: '#ffd257', ttl: 0.7 });
      callout(mover.x, mover.y, `OVERWATCH -${res.totalDamage}`, '#18589c', '#fffdf7', 1.4);
      addLog(state, `${w.name} Overwatch hit ${mover.name} (-${res.totalDamage} HP)!`, res.killed ? 'kill' : 'combo');
    } else {
      sound.playMiss(res.missInfo.causeCode); spawnParticles(state, mover.x, mover.y, '#ffeb85', 8);
      pushFx({ kind: 'tracer', fromX: w.x, fromY: w.y, toX: mover.x, toY: mover.y, color: '#ffd257', missed: true, ttl: 0.75 });
      callout(mover.x, mover.y, res.missInfo.shortBanner, '#b8281c', '#fffdf7', 1.6);
      addLog(state, `${w.name} Overwatch ${res.missInfo.logDetail}`, 'miss');
    }
    syncUi(); await sleep(280);
  }
}

async function resolveMortars(ownerId) {
  const due = state.mortars.filter((m) => m.ownerId === ownerId);
  if (!due.length) return;
  state.mortars = state.mortars.filter((m) => m.ownerId !== ownerId);
  for (const m of due) {
    sound.playHit(); shake(6, 0.25); spawnParticles(state, m.x, m.y, '#ff8e38', 18, 55);
    for (const u of state.units) {
      if (!u.alive || manhattan(u.x, u.y, m.x, m.y) > m.radius) continue;
      let rem = m.damage;
      if (u.shield > 0) { const abs = Math.min(u.shield, rem); u.shield -= abs; rem -= abs; }
      u.hp = Math.max(0, u.hp - rem); u.flashTimer = 0.45; if (u.hp <= 0) u.alive = false;
      callout(u.x, u.y, `MORTAR -${m.damage}`, '#a82218', '#fffdf7', 1.4);
      addLog(state, `Pressure Mortar hit ${u.name} for ${m.damage} Dmg!`, 'miss');
    }
    syncUi(); await sleep(320);
  }
}

async function executeGateToggle(actor, gateId) {
  const res = toggleSluiceGate(state, gateId, actor.name, false);
  if (!res) return;
  sound.playSluiceFlood(); shake(5.5, 0.25);
  pushFx({ kind: 'flood_wave', tiles: res.affectedTiles, ttl: 0.95 });
  for (const c of res.affectedTiles.slice(0, 5)) spawnParticles(state, c.x, c.y, '#7bf5ff', 6, 36);
  callout(res.gate.x, res.gate.y, res.opened ? `${res.gate.name} OPENED!` : `${res.gate.name} SHUT`, '#0c5c68', '#e8fcff', 1.4);
  addLog(state, `${actor.name} ${res.opened ? 'opened' : 'shut'} ${res.gate.name} (${res.affectedTiles.length} tiles).`, 'water');
  for (const sw of res.sweepResults) {
    const unit = getUnitById(state, sw.unitId);
    if (unit) await animateSlide(unit, sw.fromX, sw.fromY, sw.landedX, sw.landedY, 10);
    spawnParticles(state, sw.toX, sw.toY, '#7bf5ff', 14, 48);
    const lbl = sw.outcome === 'whirlpool' ? `WHIRLPOOL -${sw.damage}!` : sw.outcome === 'wall_crash' ? `FLOOD CRASH -${sw.damage}!` : `SWEPT -${sw.damage}`;
    callout(sw.landedX, sw.landedY, lbl, '#0b5c69', '#fffdf7', 1.6);
    addLog(state, `Flood Surge swept ${sw.unitName} (-${sw.damage} HP${sw.killed ? ', KO' : ''})!`, sw.killed ? 'kill' : 'water');
  }
  syncUi(); await sleep(300);
}

async function executeAbility(actor, abilityId, tx, ty) {
  const ab = getAbility(abilityId); if (!ab) return;
  if (ab.kind === 'self') {
    actor.statuses.overwatch = 1; sound.playSelect();
    callout(actor.x, actor.y, 'OVERWATCH READY', '#18589c', '#fffdf7', 1.3);
    addLog(state, `${actor.name} locked Canal Overwatch.`, 'combo');
  } else if (ab.kind === 'gate_or_self') {
    actor.shield = Math.min(6, actor.shield + (ab.shieldGain ?? 0)); actor.statuses.braced = 1;
    const t = getTile(state.grid, tx, ty);
    if (t?.gateId) await executeGateToggle(actor, t.gateId);
    else { sound.playSelect(); callout(actor.x, actor.y, `+${ab.shieldGain} SHIELD`, '#0e7a82', '#fffdf7', 1.3); addLog(state, `${actor.name} braced Valve Buckler (+${ab.shieldGain} Shield).`, 'water'); }
  } else if (ab.kind === 'ground') {
    sound.playSteamCloud();
    for (const [cx, cy] of [[tx, ty], [tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]]) {
      if (getTile(state.grid, cx, cy)?.passable) {
        state.steamClouds = state.steamClouds.filter((c) => !(c.x === cx && c.y === cy));
        state.steamClouds.push({ x: cx, y: cy, turns: 2 }); spawnParticles(state, cx, cy, '#d9f8ff', 6, 26);
      }
    }
    callout(tx, ty, 'STEAM CLOUD (-35%)', '#13576b', '#e8fcff', 1.5);
    addLog(state, `${actor.name} deployed Steam Cloud (-35% foe hit).`, 'water');
  } else if (ab.kind === 'mortar') {
    state.mortars.push({ x: tx, y: ty, radius: ab.radius, damage: ab.damage, ownerId: actor.id });
    sound.playHit(); spawnParticles(state, tx, ty, '#ff8e38', 10, 32);
    callout(tx, ty, 'MORTAR LOCKED', '#a82218', '#fffdf7', 1.4);
    addLog(state, `${actor.name} targeted Pressure Mortar on (${tx},${ty})!`, 'miss');
  } else {
    const t = getTile(state.grid, tx, ty);
    if (t?.gateId && ab.canToggleGate) await executeGateToggle(actor, t.gateId);
    else {
      const target = state.units.find((u) => u.alive && u.faction !== actor.faction && u.x === tx && u.y === ty);
      if (!target) return;
      if (ab.kind === 'vault_attack') {
        const land = findVaultLandingTile(state, actor, target);
        if (land) { await animateSlide(actor, actor.x, actor.y, land.x, land.y, 9); actor.x = land.x; actor.y = land.y; }
      }
      await animateLunge(actor, target.x, target.y);
      const res = resolveAttack(state, actor, target, ab, null, false);
      if (!res.hit) {
        sound.playMiss(res.missInfo.causeCode); spawnParticles(state, target.x, target.y, '#ffeb85', 10, 38);
        pushFx({ kind: 'tracer', fromX: actor.x, fromY: actor.y, toX: target.x, toY: target.y, color: '#ff6e4a', missed: true, ttl: 0.85 });
        callout(target.x, target.y, res.missInfo.shortBanner, '#b8281c', '#fffdf7', 1.8);
        addLog(state, `${actor.name} ${ab.name} vs ${target.name}: ${res.missInfo.logDetail}`, 'miss');
      } else {
        const isChain = ab.conductiveChain && res.preview.conductive.active;
        const isCombo = res.preview.tethered || res.preview.flanked || (res.displacementOutcome?.extraDamage ?? 0) > 0;
        if (isChain) { sound.playVoltChain(); shake(5.5, 0.22); } else if (isCombo) { sound.playComboHit(); shake(4.5, 0.2); } else { sound.playHit(); shake(3, 0.14); }
        spawnParticles(state, target.x, target.y, isChain ? '#52f6ff' : '#ffd257', 14, 46);
        pushFx({ kind: 'tracer', fromX: actor.x, fromY: actor.y, toX: target.x, toY: target.y, style: isChain || ab.id === 'copper_arc' ? 'volt' : 'shot', color: actor.faction === 'ally' ? '#ffd257' : '#ff6e4a', ttl: 0.65 });
        if (res.displacementOutcome) await animateSlide(target, res.displacementOutcome.fromX, res.displacementOutcome.fromY, res.displacementOutcome.landedX, res.displacementOutcome.landedY, 9);
        callout(target.x, target.y, res.killed ? `-${res.totalDamage} KO!` : isCombo ? `COMBO -${res.totalDamage}` : `-${res.totalDamage} HP`, res.killed ? '#18589c' : '#b8281c', '#fffdf7', 1.5);
        for (const ch of res.chainHits) {
          spawnParticles(state, ch.x, ch.y, '#52f6ff', 10, 38);
          pushFx({ kind: 'tracer', fromX: target.x, fromY: target.y, toX: ch.x, toY: ch.y, style: 'volt', ttl: 0.85 });
          callout(ch.x, ch.y, `⚡ CHAIN -${ch.damage}`, '#0b5d76', '#e8fcff', 1.6);
        }
        const notes = [res.preview.highGround && 'High Ground', res.preview.flanked && 'Flank', res.preview.tethered && 'Tether', isChain && `Chain x${res.chainHits.length + 1}`, res.displacementOutcome?.extraDamage && res.displacementOutcome.outcome.replace('_', ' ')].filter(Boolean);
        addLog(state, `${actor.name} ${ab.name} → ${target.name} (-${res.totalDamage} HP${notes.length ? ` [${notes.join(', ')}]` : ''})${res.killed ? ' KO!' : ''}`, res.killed ? 'kill' : notes.length ? 'combo' : 'normal');
      }
      syncUi(); await sleep(300);
    }
  }
  actor.actionUsedThisTurn = true;
  if (ab.cooldown > 0) actor.cooldowns[ab.id] = ab.cooldown + 1;
}

async function finishTurn() {
  const a = getActiveUnit(state); if (a) a.actedThisRound = true;
  state.undoSnapshot = null;
  if (evaluateMatchOutcome(state)) { if (state.outcome === 'victory') sound.playVictory(); syncUi(); return; }
  const next = advanceToNextReadyUnit(state); syncUi();
  if (!next) return;
  if (next.faction === 'enemy') await runEnemyTurn(next);
  else { sound.playTurnChime(true); flashToast(`${next.name} (${next.className})`, 1300); }
}

async function runEnemyTurn(enemy) {
  state.busy = true; syncUi();
  await resolveMortars(enemy.id);
  if (evaluateMatchOutcome(state)) { state.busy = false; syncUi(); return; }
  if (!enemy.alive) { state.busy = false; await finishTurn(); return; }
  flashToast(`${enemy.name} Acting…`, 900); await sleep(220);
  const plan = chooseEnemyAction(state, enemy);
  if (plan.destX !== undefined && (plan.destX !== enemy.x || plan.destY !== enemy.y)) await animateMovePath(enemy, findShortestPath(plan.cameFrom, enemy.x, enemy.y, plan.destX, plan.destY));
  if (enemy.alive && !evaluateMatchOutcome(state)) {
    if (plan.type === 'toggle_gate') await executeGateToggle(enemy, plan.gateId);
    else if (plan.type === 'attack') { const t = getUnitById(state, plan.targetId); if (t?.alive) await executeAbility(enemy, plan.abilityId, t.x, t.y); }
    else if (plan.type === 'mortar') await executeAbility(enemy, plan.abilityId, plan.targetX, plan.targetY);
  }
  refreshEnemyIntents(state); state.busy = false; await finishTurn();
}

async function handleTileActivate(x, y) {
  const a = getActiveUnit(state); if (!a || a.faction !== 'ally' || state.busy || state.outcome) return;
  const key = `${x},${y}`, clicked = state.units.find((u) => u.alive && u.x === x && u.y === y);
  if (clicked?.faction === 'ally' && clicked.id !== a.id && !a.movedThisTurn && !a.actionUsedThisTurn && switchReadyAlly(state, clicked.id)) { sound.playSelect(); syncUi(); return; }
  if (!a.actionUsedThisTurn && state.validTargets.has(key)) {
    state.busy = true; await executeAbility(a, state.selectedAbilityId, x, y); state.busy = false;
    refreshActiveOverlays(state); refreshEnemyIntents(state);
    if (evaluateMatchOutcome(state)) { if (state.outcome === 'victory') sound.playVictory(); syncUi(); return; }
    if (a.movedThisTurn && a.actionUsedThisTurn) await finishTurn(); else syncUi();
    return;
  }
  if (!a.movedThisTurn && state.reachableMap.has(key)) {
    state.busy = true; saveUndoMove(state, a);
    await animateMovePath(a, findShortestPath(state.cameFromMap, a.x, a.y, x, y));
    a.movedThisTurn = true; state.busy = false; refreshActiveOverlays(state); refreshEnemyIntents(state);
    if (evaluateMatchOutcome(state)) { syncUi(); return; }
    if (a.actionUsedThisTurn) await finishTurn(); else syncUi();
  }
}

function loadMission(idx, showTitle = false) {
  state = createBattleState(idx, seedParam); state.showTitle = showTitle; syncUi();
  if (!showTitle) { const a = getActiveUnit(state); if (a) flashToast(`${state.mapName} — ${a.name}`, 1500); }
}

const hudHandlers = {
  onSelectUnitChip: (id) => { if (switchReadyAlly(state, id)) { sound.playSelect(); syncUi(); } },
  onSelectAbility: (id) => {
    const a = getActiveUnit(state); if (!a || a.faction !== 'ally' || state.busy) return;
    state.selectedAbilityId = id; sound.playSelect(); refreshActiveOverlays(state);
    if (getAbility(id)?.targetType === 'self' && !a.actionUsedThisTurn) { handleTileActivate(a.x, a.y); return; }
    syncUi();
  },
};

const syncUi = () => renderHud(state, hudHandlers);
const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, fn);
const toggleGuide = () => document.getElementById('guide-overlay').classList.toggle('hidden');
const toggleAudio = () => { document.getElementById('btn-audio').textContent = sound.toggle() ? 'Audio' : 'Muted'; };
const cycleAlly = () => { if (switchReadyAlly(state)) { sound.playSelect(); syncUi(); } };
const undoMove = () => { if (undoLastMove(state)) { sound.playSelect(); syncUi(); } };

on('stage-select', 'change', (e) => loadMission(Number(e.target.value), false));
on('btn-threat', 'click', () => { state.showThreat = !state.showThreat; syncUi(); });
on('btn-audio', 'click', toggleAudio);
on('btn-help', 'click', toggleGuide);
on('btn-close-guide', 'click', toggleGuide);
on('btn-restart', 'click', () => loadMission(state.stageIndex, false));
on('btn-undo', 'click', undoMove);
on('btn-cycle', 'click', cycleAlly);
on('btn-end-turn', 'click', () => { if (!state.busy && !state.outcome) finishTurn(); });
on('btn-start-campaign', 'click', () => { state.showTitle = false; sound.playTurnChime(true); syncUi(); flashToast(`${state.mapName} — Deployed`, 1400); });
on('btn-result-replay', 'click', () => loadMission(state.stageIndex, false));
on('btn-result-next', 'click', () => { if (state.stageIndex + 1 < MAPS.length) loadMission(state.stageIndex + 1, false); });

attachInputHandlers(canvas, () => state, () => boardTransform, {
  onHoverChanged: syncUi, onTileActivate: handleTileActivate, onSelectAbility: hudHandlers.onSelectAbility,
  onCycleAlly: cycleAlly, onUndoMove: undoMove, onToggleGuide: toggleGuide, onToggleAudio: toggleAudio,
  onToggleThreat: () => { state.showThreat = !state.showThreat; syncUi(); },
  onEndUnitTurn: () => { if (!state.busy && !state.outcome) finishTurn(); },
  onRestart: () => loadMission(state.stageIndex, false),
  onStartCampaign: () => { state.showTitle = false; syncUi(); },
  onCancelOrUndo: () => {
    const a = getActiveUnit(state);
    if (a && state.selectedAbilityId !== a.abilities[0]) { state.selectedAbilityId = a.abilities[0]; refreshActiveOverlays(state); syncUi(); }
    else undoMove();
  },
});

let lastTs = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now; animClock += dt;
  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  for (const u of state.units) if (u.flashTimer > 0) u.flashTimer = Math.max(0, u.flashTimer - dt);
  for (const fx of state.effects) if (!fx.sticky) fx.ttl -= dt;
  state.effects = state.effects.filter((fx) => fx.sticky || fx.ttl > 0);
  boardTransform = renderBattlefield(canvas, state, animClock, dt);
  requestAnimationFrame(tick);
}
syncUi();
requestAnimationFrame(tick);
