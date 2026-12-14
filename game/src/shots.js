// Deterministic real-engine showcase scenes for ?shot=battle|combo|drydock|victory.
import { getAbility } from './abilities.js';
import { resolveAttack } from './combat.js';
import { toggleSluiceGate } from './hydraulics.js';
import { addLog, createBattleState, evaluateMatchOutcome, getUnitById, refreshActiveOverlays, startUnitTurn } from './state.js';

const place = (u, x, y) => { u.x = x; u.y = y; u.renderX = x; u.renderY = y; };

export function stageShowcaseShot(shotName, seed = 7) {
  if (shotName === 'combo') {
    const state = createBattleState(1, seed);
    state.showTitle = false; state.round = 2;
    const maren = getUnitById(state, 'ally_maren'), lin = getUnitById(state, 'ally_lin');
    const cassian = getUnitById(state, 'ally_cassian'), vesper = getUnitById(state, 'ally_vesper');
    const sniper = getUnitById(state, 'foe_marks_1'), guard1 = getUnitById(state, 'foe_pike_1');

    place(maren, 1, 4); place(cassian, 1, 1); place(lin, 4, 1); place(vesper, 4, 5);
    cassian.statuses.overwatch = 1;

    const surge = toggleSluiceGate(state, 'aqueduct_weir', maren.name, true);
    addLog(state, 'Maren opened Central Weir — Flood Surge slammed Weir Guards (-4 HP)!', 'water');
    state.effects.push({ kind: 'flood_wave', tiles: surge.affectedTiles, ttl: 1, maxTtl: 1, sticky: true });
    if (guard1?.alive) {
      place(guard1, 6, 3);
      state.effects.push({ kind: 'callout', x: 3, y: 3, ox: 0, oy: 42, text: 'FLOOD CRASH -4', bg: '#0b5d6c', fg: '#e8fcff', ttl: 1, maxTtl: 1, sticky: true, priority: 2 });
    }

    state.steamClouds.push({ x: 4, y: 1, turns: 2 }, { x: 5, y: 1, turns: 2 });
    addLog(state, 'Lin deployed Steam Cloud (-35% foe hit) on North Span.', 'water');

    const miss = resolveAttack(state, sniper, lin, getAbility('rivet_shot'), 91, true);
    addLog(state, `${sniper.name} ${miss.missInfo.logDetail}`, 'miss');
    state.effects.push({ kind: 'tracer', fromX: sniper.x, fromY: sniper.y, toX: lin.x, toY: lin.y, color: '#ff6e4a', missed: true, ttl: 1, maxTtl: 1, sticky: true });
    state.effects.push({ kind: 'callout', x: lin.x, y: lin.y, ox: -12, oy: 74, text: miss.missInfo.shortBanner, bg: '#b8281c', fg: '#fffdf7', ttl: 1, maxTtl: 1, sticky: true, priority: 4 });

    startUnitTurn(state, vesper);
    state.selectedAbilityId = 'conductive_surge';
    refreshActiveOverlays(state);
    if (guard1?.alive) { state.hoverTile = { x: guard1.x, y: guard1.y }; state.cursorTile = { x: guard1.x, y: guard1.y }; }
    return state;
  }

  if (shotName === 'drydock') {
    const state = createBattleState(2, seed);
    state.showTitle = false; state.round = 2;
    const cassian = getUnitById(state, 'ally_cassian'), maren = getUnitById(state, 'ally_maren');
    const vesper = getUnitById(state, 'ally_vesper'), lin = getUnitById(state, 'ally_lin');
    const bruiser = getUnitById(state, 'foe_bruiser_1'), guard = getUnitById(state, 'foe_pike_2'), captain = getUnitById(state, 'foe_captain');

    place(cassian, 4, 2); place(maren, 1, 3); place(vesper, 1, 5); place(lin, 3, 3);
    place(bruiser, 5, 1); place(guard, 7, 2);
    guard.hp = 9; maren.statuses.braced = 1; maren.shield = 3;

    // Wide-open flagstone (3,5) with zero foreground pylon obstruction!
    state.mortars.push({ x: 3, y: 5, radius: 1, damage: 5, ownerId: captain.id });
    addLog(state, 'Boiler Captain locked Pressure Mortar on (3,5) — detonates next turn!', 'miss');
    addLog(state, 'East Drydock Floodwater doused Channel Guard; Whirlpool open at (6,2)!', 'water');

    startUnitTurn(state, cassian);
    state.selectedAbilityId = 'winch_drag';
    refreshActiveOverlays(state);
    state.hoverTile = { x: guard.x, y: guard.y };
    state.cursorTile = { x: guard.x, y: guard.y };
    return state;
  }

  if (shotName === 'victory') {
    const state = createBattleState(0, seed);
    state.showTitle = false; state.round = 4;
    const maren = getUnitById(state, 'ally_maren'), cassian = getUnitById(state, 'ally_cassian');
    const vesper = getUnitById(state, 'ally_vesper'), lin = getUnitById(state, 'ally_lin');

    toggleSluiceGate(state, 'north_sluice', maren.name, true);
    place(cassian, 1, 2); place(maren, 1, 5); place(vesper, 8, 4); place(lin, 8, 1);
    maren.hp = 12; lin.hp = 9;
    for (const u of state.units) if (u.faction === 'enemy') { u.hp = 0; u.alive = false; }
    state.stats = { damageDealt: 62, kills: 5, combosTriggered: 5, floodSweeps: 2, waterChains: 3, highGroundHits: 4, flankHits: 2, enemyShotsMissed: 3, gatesToggled: 2 };
    addLog(state, 'Vesper chained Conductive Surge across North Sluice — victory!', 'kill');
    addLog(state, 'Grand Sluice cleared in 4 rounds. Guild Rank S awarded.', 'combo');
    evaluateMatchOutcome(state);
    return state;
  }

  const state = createBattleState(0, seed);
  state.showTitle = false; state.round = 2;
  const maren = getUnitById(state, 'ally_maren'), cassian = getUnitById(state, 'ally_cassian');
  const vesper = getUnitById(state, 'ally_vesper'), lin = getUnitById(state, 'ally_lin');
  const pike1 = getUnitById(state, 'foe_pike_1'), pike2 = getUnitById(state, 'foe_pike_2'), marks2 = getUnitById(state, 'foe_marks_2');

  toggleSluiceGate(state, 'north_sluice', maren.name, true);
  place(lin, 2, 1); place(cassian, 1, 2); place(maren, 2, 3); place(vesper, 3, 4);
  place(pike2, 4, 3); // 100% unobstructed center-canal hero target!
  place(marks2, 7, 2);
  if (pike1?.alive) { place(pike1, 7, 0); pike1.hp = 6; }
  pike2.hp = 8; pike2.statuses.tethered = 2; marks2.hp = 6;
  lin.actedThisRound = true; cassian.actedThisRound = true; maren.shield = 3; maren.statuses.braced = 1;

  addLog(state, 'Maren opened North Sluice — flooded L-canal & slammed Dredge Pike I (-4 HP)!', 'water');
  addLog(state, 'Spire Arquebus missed Maren (roll 84 > 45%): Sluice Wall Cover (-35%)', 'miss');
  addLog(state, 'Cassian Winch Dragged Canal Pike II into water (Tethered +25% Hit).', 'combo');

  startUnitTurn(state, vesper);
  state.selectedAbilityId = 'conductive_surge';
  refreshActiveOverlays(state);
  state.hoverTile = { x: pike2.x, y: pike2.y };
  state.cursorTile = { x: pike2.x, y: pike2.y };
  return state;
}
