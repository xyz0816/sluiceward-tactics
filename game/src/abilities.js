// Specialist abilities, hydraulic gate triggers, displacement combos, and enemy skills.

export const ABILITIES = {
  wrench_strike: {
    id: 'wrench_strike', name: 'Wrench Strike', hotkey: '1', kind: 'attack', targetType: 'enemy',
    minRange: 1, maxRange: 2, optimalRange: 2, damage: 5, accMod: 5, pierceArmor: true, requiresLos: true,
    shortDesc: 'Rng 1-2 · 5 Dmg · Pierce', tag: 'Reach Melee',
  },
  piston_ram: {
    id: 'piston_ram', name: 'Piston Ram', hotkey: '2', kind: 'attack_or_gate', targetType: 'enemy_or_gate',
    minRange: 1, maxRange: 1, optimalRange: 1, damage: 4, accMod: 10, ignoresCover: true, cooldown: 1, displacement: 2, canToggleGate: true,
    shortDesc: 'Push 2 (+2/+6) or Slam Gate', tag: 'Push / Sluice',
  },
  crank_valve: {
    id: 'crank_valve', name: 'Crank Valve', hotkey: '3', kind: 'gate_or_self', targetType: 'gate_or_self',
    minRange: 0, maxRange: 2, damage: 0, cooldown: 1, shieldGain: 3, canToggleGate: true,
    shortDesc: 'Toggle Gate · +3 Shield', tag: 'Hydraulic Valve',
  },

  harpoon_shot: {
    id: 'harpoon_shot', name: 'Harpoon Shot', hotkey: '1', kind: 'attack', targetType: 'enemy',
    minRange: 2, maxRange: 5, optimalRange: 4, damage: 5, accMod: 4, requiresLos: true,
    shortDesc: 'Rng 2-5 · 5 Dmg · +2 High', tag: 'Marksman',
  },
  winch_drag: {
    id: 'winch_drag', name: 'Winch Drag', hotkey: '2', kind: 'attack', targetType: 'enemy',
    minRange: 2, maxRange: 5, optimalRange: 4, damage: 3, accMod: 10, requiresLos: true, cooldown: 2, displacement: -2, appliesStatus: 'tethered',
    shortDesc: 'Pull 2 into Canal · Tether', tag: 'Pull + Primer',
  },
  canal_overwatch: {
    id: 'canal_overwatch', name: 'Overwatch', hotkey: '3', kind: 'self', targetType: 'self',
    minRange: 0, maxRange: 0, damage: 0, cooldown: 2,
    shortDesc: 'Reaction shot (5 tiles)', tag: 'Reaction Shot',
  },

  copper_arc: {
    id: 'copper_arc', name: 'Copper Arc', hotkey: '1', kind: 'attack', targetType: 'enemy',
    minRange: 1, maxRange: 4, optimalRange: 3, damage: 4, accMod: 6, pierceArmor: true, ignoresCover: true,
    shortDesc: 'Rng 1-4 · Ignores Cover', tag: 'Indirect Arc',
  },
  conductive_surge: {
    id: 'conductive_surge', name: 'Conductive Surge', hotkey: '2', kind: 'attack', targetType: 'enemy',
    minRange: 1, maxRange: 4, optimalRange: 4, damage: 4, accMod: 10, pierceArmor: true, ignoresCover: true, cooldown: 2, conductiveChain: true,
    shortDesc: 'Chains all Flooded foes (+3)', tag: 'Water Chain',
  },
  sluice_pulse: {
    id: 'sluice_pulse', name: 'Sluice Pulse', hotkey: '3', kind: 'attack_or_gate', targetType: 'enemy_or_gate',
    minRange: 1, maxRange: 4, optimalRange: 3, damage: 3, accMod: 10, pierceArmor: true, ignoresCover: true, cooldown: 2, displacement: 1, canToggleGate: true,
    shortDesc: 'Remote Gate Toggle / Push 1', tag: 'Remote Valve',
  },

  twin_hook: {
    id: 'twin_hook', name: 'Twin Hook', hotkey: '1', kind: 'attack', targetType: 'enemy',
    minRange: 1, maxRange: 1, optimalRange: 1, damage: 5, accMod: 8, ignoresCover: true,
    shortDesc: 'Rng 1 · +3 Flank · +20% Hit', tag: 'Flank Strike',
  },
  cable_vault: {
    id: 'cable_vault', name: 'Cable Vault', hotkey: '2', kind: 'vault_attack', targetType: 'enemy',
    minRange: 2, maxRange: 3, optimalRange: 3, damage: 4, accMod: 10, pierceArmor: true, ignoresCover: true, cooldown: 2, appliesStatus: 'exposed',
    shortDesc: 'Leap 3 over Canal · Expose', tag: 'Canal Leap',
  },
  steam_cloud: {
    id: 'steam_cloud', name: 'Steam Cloud', hotkey: '3', kind: 'ground', targetType: 'tile',
    minRange: 0, maxRange: 3, damage: 0, cooldown: 2, radius: 1,
    shortDesc: '2-turn Steam (-35% foe hit)', tag: 'Cover Cloud',
  },

  dredge_thrust: { id: 'dredge_thrust', name: 'Dredge Pike', hotkey: '1', kind: 'attack', targetType: 'enemy', minRange: 1, maxRange: 1, optimalRange: 1, damage: 4, shortDesc: 'Melee pike thrust', tag: 'Melee' },
  rivet_shot: { id: 'rivet_shot', name: 'Rivet Arquebus', hotkey: '1', kind: 'attack', targetType: 'enemy', minRange: 2, maxRange: 5, optimalRange: 4, damage: 4, requiresLos: true, shortDesc: 'Ranged rivet volley', tag: 'Ranged' },
  anchor_cleave: { id: 'anchor_cleave', name: 'Anchor Cleave', hotkey: '1', kind: 'attack', targetType: 'enemy', minRange: 1, maxRange: 1, optimalRange: 1, damage: 6, accMod: -2, ignoresCover: true, displacement: 1, shortDesc: 'Heavy iron swing (Push 1)', tag: 'Heavy Melee' },
  pressure_mortar: { id: 'pressure_mortar', name: 'Pressure Mortar', hotkey: '2', kind: 'mortar', targetType: 'tile', minRange: 2, maxRange: 6, damage: 5, cooldown: 2, radius: 1, shortDesc: 'Delayed 2x2 boiler blast', tag: 'Delayed AoE' },
};

export function getAbility(id) {
  return ABILITIES[id];
}

export function isAbilityReady(unit, abilityId) {
  return (unit.cooldowns[abilityId] ?? 0) <= 0;
}
