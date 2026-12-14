// Original Sluiceward Guild specialists and Iron Dredge Syndicate enemy archetypes.
export const UNIT_ARCHETYPES = {
  lockwright: { archetype: 'lockwright', className: 'Lockwright', role: 'Gate Crank & Knockback', faction: 'ally', sigil: 'L', maxHp: 14, move: 4, speed: 6, baseAcc: 88, evade: 5, armor: 1, abilities: ['wrench_strike', 'piston_ram', 'crank_valve'] },
  harpoonist: { archetype: 'harpoonist', className: 'Harpoonist', role: 'Winch Drag & Overwatch', faction: 'ally', sigil: 'H', maxHp: 10, move: 4, speed: 9, baseAcc: 86, evade: 10, armor: 0, abilities: ['harpoon_shot', 'winch_drag', 'canal_overwatch'] },
  voltcaster: { archetype: 'voltcaster', className: 'Voltcaster', role: 'Conductive Canal Chain', faction: 'ally', sigil: 'V', maxHp: 10, move: 4, speed: 7, baseAcc: 92, evade: 8, armor: 0, abilities: ['copper_arc', 'conductive_surge', 'sluice_pulse'] },
  skiff_runner: { archetype: 'skiff_runner', className: 'Skiff-Runner', role: 'Canal Vault & Steam Veil', faction: 'ally', sigil: 'S', maxHp: 11, move: 5, speed: 10, baseAcc: 90, evade: 15, armor: 0, canVault: true, abilities: ['twin_hook', 'cable_vault', 'steam_cloud'] },
  dredge_pike: { archetype: 'dredge_pike', className: 'Dredge Pikeman', role: 'Canal Infantry', faction: 'enemy', sigil: 'P', maxHp: 10, move: 4, speed: 5, baseAcc: 82, evade: 5, armor: 1, abilities: ['dredge_thrust'] },
  rivet_marksman: { archetype: 'rivet_marksman', className: 'Rivet Marksman', role: 'High-Quay Arquebus', faction: 'enemy', sigil: 'R', maxHp: 8, move: 4, speed: 8, baseAcc: 80, evade: 8, armor: 0, abilities: ['rivet_shot'] },
  ballast_bruiser: { archetype: 'ballast_bruiser', className: 'Ballast Bruiser', role: 'Ironclad Cleaver', faction: 'enemy', sigil: 'B', maxHp: 14, move: 3, speed: 4, baseAcc: 84, evade: 0, armor: 2, abilities: ['anchor_cleave'] },
  boiler_captain: { archetype: 'boiler_captain', className: 'Boiler Captain', role: 'Mortar Commander', faction: 'enemy', sigil: 'K', maxHp: 16, move: 3, speed: 6, baseAcc: 85, evade: 5, armor: 1, abilities: ['rivet_shot', 'pressure_mortar'] },
};

export function createUnit(spec, index) {
  const def = UNIT_ARCHETYPES[spec.archetype], maxHp = spec.maxHp ?? def.maxHp;
  return {
    id: spec.id ?? `${def.faction}_${spec.archetype}_${index}`, name: spec.name ?? def.className, archetype: def.archetype,
    className: def.className, role: def.role, faction: def.faction, sigil: def.sigil, x: spec.x, y: spec.y, renderX: spec.x, renderY: spec.y,
    facing: spec.facing ?? (def.faction === 'ally' ? 1 : -1), maxHp, hp: spec.hp ?? maxHp, shield: spec.shield ?? 0,
    move: def.move, speed: spec.speed ?? def.speed, baseAcc: def.baseAcc, evade: def.evade, armor: def.armor,
    canVault: Boolean(def.canVault), abilities: [...def.abilities], cooldowns: {},
    statuses: { tethered: 0, exposed: 0, overwatch: 0, braced: 0 }, alive: true, actedThisRound: false, movedThisTurn: false,
    actionUsedThisTurn: false, intent: null, flashTimer: 0, lungeX: 0, lungeY: 0,
  };
}
