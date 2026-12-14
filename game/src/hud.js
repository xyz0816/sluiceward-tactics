// Maritime DOM HUD: all-units initiative ribbon, zero-clip forecast breakdown, inspector, log, and victory plaque.
import { getAbility, isAbilityReady } from './abilities.js';
import { getEffectiveArmor, previewAttack } from './combat.js';
import { previewGateToggle } from './hydraulics.js';
import { MAPS } from './maps.js';
import { computeMissionRank, getActiveUnit, getContiguousReadyAllies, getUnitById } from './state.js';
import { getTile, hasSteamAt } from './terrain.js';

const el = (id) => document.getElementById(id);
const SHORT = { lockwright: 'Mar', harpoonist: 'Cas', voltcaster: 'Ves', skiff_runner: 'Lin', dredge_pike: 'Pik', rivet_marksman: 'Arq', ballast_bruiser: 'Bru', boiler_captain: 'Cap' };

export function renderHud(state, handlers) {
  const left = state.units.filter((u) => u.alive && u.faction === 'enemy').length;
  el('stage-label').textContent = `${state.stageIndex + 1}/${MAPS.length} · ${state.mapName}`;
  el('objective-label').textContent = left > 0 ? `${left} Dredge Left` : 'Canal Secured';
  const sel = el('stage-select'); if (sel && Number(sel.value) !== state.stageIndex) sel.value = String(state.stageIndex);
  el('btn-threat')?.classList.toggle('active-toggle', Boolean(state.showThreat));
  renderTurnRibbon(state, handlers); renderGates(state); renderForecast(state); renderInspector(state); renderLog(state); renderDock(state, handlers); renderModals(state);
}

function renderTurnRibbon(state, handlers) {
  el('round-counter').textContent = `R${state.round}`;
  const isEnemy = getActiveUnit(state)?.faction === 'enemy';
  const ph = el('phase-indicator'); ph.textContent = isEnemy ? 'DREDGE' : 'GUILD'; ph.classList.toggle('enemy-phase', Boolean(isEnemy));
  const q = el('turn-queue'); q.innerHTML = '';
  let n = 1;
  for (const id of state.turnOrder) {
    const u = getUnitById(state, id); if (!u?.alive) continue;
    const chip = document.createElement('button'); chip.type = 'button';
    chip.title = `${u.name} (${u.className}) — ${u.hp}/${u.maxHp} HP`;
    chip.className = `turn-chip ${u.faction}${u.id === state.activeUnitId ? ' active' : ''}${u.actedThisRound ? ' acted' : ''}`;
    chip.innerHTML = `<div class="turn-chip-top"><span class="turn-idx">${n}</span><span class="turn-short">${SHORT[u.archetype] ?? u.sigil}</span></div><div class="turn-hp-track"><div class="turn-hp-fill" style="width:${Math.max(0, Math.round((u.hp / u.maxHp) * 100))}%"></div></div>`;
    chip.addEventListener('click', () => handlers.onSelectUnitChip(u.id));
    q.appendChild(chip); n += 1;
  }
}

function renderGates(state) {
  const strip = el('hydraulic-strip'); strip.innerHTML = '';
  for (const g of state.gates) {
    const p = document.createElement('div');
    p.className = `gate-pill ${g.open ? 'open' : 'shut'}`;
    p.innerHTML = `<span class="gate-lamp"></span><span>${g.name}: ${g.open ? 'OPEN · FLOODED' : 'SHUT · DRY'}</span>`;
    strip.appendChild(p);
  }
}

function renderForecast(state) {
  const title = el('forecast-title'), badge = el('forecast-badge'), body = el('forecast-body');
  const active = getActiveUnit(state), hover = state.hoverTile;
  badge.className = 'forecast-badge';
  if (!active || active.faction !== 'ally' || !hover) {
    title.textContent = 'Combat Forecast'; badge.textContent = 'Ready';
    body.innerHTML = '<p class="muted-note">Hover a Dredge enemy or brass sluice gate to inspect hit math, flood surge, or water chain.</p>';
    return;
  }
  const ab = getAbility(state.selectedAbilityId), key = `${hover.x},${hover.y}`, ht = getTile(state.grid, hover.x, hover.y);
  if (ab?.canToggleGate && ht?.gateId && state.validTargets.has(key)) {
    const gp = previewGateToggle(state, ht.gateId);
    if (gp) {
      title.textContent = gp.gateName; badge.textContent = gp.willOpen ? 'FLOOD SURGE' : 'DRAIN'; badge.classList.add('combo');
      const rows = gp.sweeps.length ? gp.sweeps.map((s) => `<div class="factor-row"><span>${s.unitName}</span><span class="factor-combo">-${s.damage} HP${s.lethal ? ' KO' : ''}</span></div>`).join('') : `<div class="factor-row"><span>Spillway</span><span class="factor-volt">${gp.willOpen ? 'Conductive Water' : 'Dry Stone'}</span></div>`;
      body.innerHTML = `<div class="forecast-headline"><div class="forecast-metric"><span class="metric-label">Flood Tiles</span><span class="metric-value hit-high">${gp.affectedTiles.length}</span></div><div class="forecast-metric"><span class="metric-label">Swept</span><span class="metric-value dmg-val">${gp.sweeps.length}</span></div></div><div class="factor-list">${rows}</div>`;
      return;
    }
  }
  const tgt = state.units.find((u) => u.alive && u.faction !== active.faction && u.x === hover.x && u.y === hover.y);
  if (ab && tgt && state.validTargets.has(key)) {
    const prev = previewAttack(state, active, tgt, ab);
    title.textContent = ab.name;
    if (prev.lethal) { badge.textContent = 'LETHAL'; badge.classList.add('lethal'); }
    else if (prev.conductive.active || prev.tethered || prev.flanked) { badge.textContent = 'COMBO'; badge.classList.add('combo'); }
    else badge.textContent = ab.tag;

    const rows = [{ label: 'Base Aim', val: `${prev.hitFactors.find((f) => f.kind === 'base')?.delta ?? 85}%`, cls: '' }];
    if (prev.highGround) rows.push({ label: 'High Ground', val: '+15% / +2 Dmg', cls: 'factor-pos' });
    if (prev.tethered) rows.push({ label: 'Tether Combo', val: '+25% / +3 Dmg', cls: 'factor-combo' });
    if (prev.conductive.active) rows.push({ label: 'Conductive Water', val: '+3 Dmg', cls: 'factor-volt' });
    if (prev.conductive.chainedUnits.length) rows.push({ label: `Water Chain (${prev.conductive.chainedUnits.length} wet)`, val: '+4 Dmg ea', cls: 'factor-volt' });
    if (prev.displacement?.extraDamage) rows.push({ label: prev.displacement.outcome === 'whirlpool' ? 'Whirlpool Plunge' : 'Wall Crash', val: `+${prev.displacement.extraDamage} Dmg`, cls: 'factor-combo' });
    if (prev.flanked) rows.push({ label: 'Flank Strike', val: '+20% / +3 Dmg', cls: 'factor-combo' });
    for (const f of prev.negativeHitFactors) if (rows.length < 6) rows.push({ label: f.label, val: `${f.delta}%`, cls: 'factor-neg' });
    for (const f of prev.dmgFactors) if (f.kind === 'neg' && rows.length < 6) rows.push({ label: f.label, val: `${f.delta} Dmg`, cls: 'factor-neg' });

    const hitCls = prev.hitChance >= 80 ? 'hit-high' : prev.hitChance >= 55 ? 'hit-mid' : 'hit-low';
    body.innerHTML = `<div class="forecast-target"><strong>→ ${tgt.name}</strong><span>${tgt.hp}/${tgt.maxHp} HP</span></div><div class="forecast-headline"><div class="forecast-metric"><span class="metric-label">Hit Chance</span><span class="metric-value ${hitCls}">${prev.hitChance}%</span></div><div class="forecast-metric"><span class="metric-label">Total Damage</span><span class="metric-value dmg-val">${prev.totalDamage}</span></div></div><div class="factor-list">${rows.slice(0, 6).map((r) => `<div class="factor-row"><span>${r.label}</span><span class="${r.cls}">${r.val}</span></div>`).join('')}</div>`;
    return;
  }
  title.textContent = 'Combat Forecast'; badge.textContent = ab ? ab.name : 'Ready';
  body.innerHTML = `<p class="muted-note">${ab ? ab.shortDesc : 'Select a move tile or enemy.'}</p>`;
}

function renderInspector(state) {
  const f = state.hoverTile ?? state.cursorTile ?? { x: 0, y: 0 }, tile = getTile(state.grid, f.x, f.y);
  el('inspector-coords').textContent = `${f.x}, ${f.y}`;
  const body = el('inspector-body');
  if (!tile) { body.innerHTML = ''; return; }
  const u = state.units.find((x) => x.alive && x.x === f.x && x.y === f.y);
  let html = `<div class="inspector-row"><strong>${tile.name}</strong><span>Elv ${tile.elevation} · Move ${tile.passable ? tile.moveCost : '×'}</span></div>`;
  if (hasSteamAt(state, f.x, f.y)) html += '<div class="inspector-row"><strong class="factor-volt">Steam Cloud</strong><span class="factor-neg">-35% Hit</span></div>';
  if (u) {
    const intent = u.intent ? `<div class="inspector-row"><span>Intent</span><strong class="factor-neg">${u.intent.label}</strong></div>` : '';
    html += `<div class="inspector-divider"></div><div class="inspector-row"><strong>${u.name}</strong><span>${u.hp}/${u.maxHp} HP${u.shield > 0 ? ` +${u.shield}` : ''}</span></div><div class="inspector-row"><span>${u.className}</span><span>Arm ${getEffectiveArmor(state, u)} · Eva ${u.evade}%</span></div>${intent}`;
  } else html += `<p class="muted-note">${tile.summary}</p>`;
  body.innerHTML = html;
}

function renderLog(state) {
  const list = el('combat-log'); list.innerHTML = '';
  for (const item of state.combatLog.slice(0, 6)) {
    const li = document.createElement('li'); li.className = `log-entry log-${item.tone}`;
    li.textContent = `[R${item.round}] ${item.text}`; list.appendChild(li);
  }
}

function renderDock(state, handlers) {
  const a = getActiveUnit(state); if (!a) return;
  el('active-unit-card').innerHTML = `<div class="unit-sigil ${a.faction}">${a.sigil}</div><div class="unit-summary"><div class="unit-title-line">${a.name} · ${a.className}</div><div class="unit-stats-line">HP ${a.hp}/${a.maxHp}${a.shield > 0 ? ` (+${a.shield})` : ''} · ${a.movedThisTurn ? 'Moved' : `Move ${a.move}`} · ${a.actionUsedThisTurn ? 'Acted' : 'Ready'}</div></div>`;
  const bar = el('ability-bar'); bar.innerHTML = '';
  const ply = a.faction === 'ally' && !state.busy && !state.outcome;
  for (const id of a.abilities) {
    const ab = getAbility(id), cd = a.cooldowns[id] ?? 0, btn = document.createElement('button');
    btn.type = 'button'; btn.className = `ability-btn${state.selectedAbilityId === id ? ' selected' : ''}`;
    btn.disabled = !(ply && !a.actionUsedThisTurn && isAbilityReady(a, id));
    btn.innerHTML = `<div class="ability-top"><span class="ability-name">[${ab.hotkey}] ${ab.name}</span><span class="ability-meta">${cd > 0 ? `CD ${cd}` : ab.tag}</span></div><div class="ability-desc">${ab.shortDesc}</div>`;
    btn.addEventListener('click', () => handlers.onSelectAbility(id));
    bar.appendChild(btn);
  }
  el('btn-undo').disabled = !(ply && state.undoSnapshot && !a.actionUsedThisTurn);
  el('btn-cycle').disabled = !(ply && !a.movedThisTurn && !a.actionUsedThisTurn && getContiguousReadyAllies(state).length > 1);
  el('btn-end-turn').disabled = !ply;
}

function renderModals(state) {
  el('title-overlay').classList.toggle('hidden', !state.showTitle);
  const ov = el('result-overlay');
  if (!state.outcome) { ov.classList.add('hidden'); return; }
  ov.classList.remove('hidden');
  const won = state.outcome === 'victory', rk = el('result-rank');
  rk.textContent = computeMissionRank(state); rk.classList.toggle('defeat', !won);
  el('result-heading').textContent = won ? (state.stageIndex === MAPS.length - 1 ? 'CITADEL LIBERATED' : 'CANAL SECURED') : 'SQUAD OVERRUN';
  el('result-sub').textContent = won ? `${state.mapName} cleared in ${state.round} rounds (Par ${state.parTurns}). Dredge Syndicate neutralized.` : `Iron Dredge held ${state.mapName}. Regroup and exploit the brass sluices.`;
  el('result-stats').innerHTML = `<div class="stat-tile"><span>Rounds</span><strong>${state.round} / ${state.parTurns}</strong></div><div class="stat-tile"><span>Damage</span><strong>${state.stats.damageDealt}</strong></div><div class="stat-tile"><span>Combos</span><strong>${state.stats.combosTriggered}</strong></div><div class="stat-tile"><span>Flood Sweeps</span><strong>${state.stats.floodSweeps}</strong></div><div class="stat-tile"><span>Water Chains</span><strong>${state.stats.waterChains}</strong></div><div class="stat-tile"><span>Shots Missed</span><strong>${state.stats.enemyShotsMissed}</strong></div>`;
  el('result-survivors').innerHTML = state.units.filter((u) => u.faction === 'ally').map((u) => `<div class="survivor-item${u.alive ? '' : ' fallen'}">${u.name} · ${u.hp}/${u.maxHp} HP</div>`).join('');
  el('btn-result-next').style.display = won && state.stageIndex < MAPS.length - 1 ? 'inline-flex' : 'none';
}

export function showBannerToast(text) {
  const t = el('banner-toast'); if (!t) return;
  if (!text) { t.classList.add('hidden'); return; }
  t.textContent = text; t.classList.remove('hidden');
}
