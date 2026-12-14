export const ABILITIES = buildAbilityCatalog();
export const getAbility = (abilityId) => ABILITIES[abilityId] ?? null;
export const isAbilityReady = (unit, abilityId) => (unit.cooldowns[abilityId] ?? 0) <= 0;

function buildAbilityCatalog(){
 return Object.fromEntries([
  'wrench_strike|Wrench Strike|1|attack|enemy|1|2|5|5 Dmg · Pierces armor|pl|2|5',
  'piston_ram|Piston Ram|2|attack_or_gate|enemy_or_gate|1|1|4|Push 2 or toggle Gate|cg|1|10|1|2',
  'crank_valve|Crank Valve|3|gate_or_self|gate_or_self|0|2|0|Toggle Gate or +3 Shd|g|||1||3',
  'harpoon_shot|Harpoon Shot|1|attack|enemy|2|5|5|5 Dmg (+2 High Ground)|l|4|4',
  'winch_drag|Winch Drag|2|attack|enemy|2|5|3|Pull 2 + Tether (+25%)|l|4|10|2|-2|||tethered',
  'canal_overwatch|Overwatch|3|self|self|0|0|0|Reaction shot on mover||||2',
  'copper_arc|Copper Arc|1|attack|enemy|1|4|4|4 Dmg · Ignores cover|pc|3|6',
  'conductive_surge|Conductive Surge|2|attack|enemy|1|4|4|+3 wet & chains (+4)|pch|4|10|2',
  'sluice_pulse|Sluice Pulse|3|attack_or_gate|enemy_or_gate|1|4|3|Remote Gate or push 1|pcg|3|10|2|1',
  'twin_hook|Twin Hook|1|attack|enemy|1|1|5|5 Dmg (+3 Flank melee)|c|1|8',
  'cable_vault|Cable Vault|2|vault_attack|enemy|2|3|4|Leap to foe & Expose|pc|3|10|2||||exposed',
  'steam_cloud|Steam Cloud|3|ground|tile|0|3|0|2t Steam (-35% foe hit)||||2|||1',
  'dredge_thrust|Dredge Pike|1|attack|enemy|1|1|4|4 Dmg melee pike||1',
  'pike_brace|Pike Brace|2|self_brace|self|0|0|0|+2 Shd · Counter 2||||2||2',
  'rivet_shot|Rivet Arquebus|1|attack|enemy|2|5|4|4 Dmg ranged rivet|l|4',
  'pinning_rivet|Pinning Spike|2|attack|enemy|2|5|3|3 Dmg · Pin (-2 Move)|l|4|8|2||||pinned',
  'anchor_cleave|Anchor Cleave|1|attack|enemy|1|1|6|6 Dmg heavy cleave|c|1|-2',
  'anchor_heave|Anchor Heave|2|attack|enemy|1|1|5|5 Dmg · Push 1 & Expose|c|1|4|2|1|||exposed',
  'pressure_mortar|Pressure Mortar|2|mortar|tile|2|6|5|Delayed 5 Dmg AoE||||2|||1',
  'superheated_mortar|Overpressure Salvo|3|mortar|tile|2|6|7|Phase 2 · 7 Dmg AoE||||1|||1',
 ].map(r=>{
  const[id,name,hotkey,kind,targetType,mn,mx,dg,shortDesc,fl='',o,ac,cd,dp,sh,rd,st]=r.split('|');
  const it={id,name,hotkey,kind,targetType,minRange:+mn,maxRange:+mx,damage:+dg,shortDesc};
  if(+o)it.optimalRange=+o;if(+ac)it.accMod=+ac;if(+cd)it.cooldown=+cd;if(+dp)it.displacement=+dp;if(+sh)it.shieldGain=+sh;if(+rd)it.radius=+rd;
  if(fl.includes('p'))it.pierceArmor=true;if(fl.includes('c'))it.ignoresCover=true;if(fl.includes('l'))it.requiresLos=true;if(fl.includes('g'))it.canToggleGate=true;if(fl.includes('h'))it.conductiveChain=true;
  if(st)it.appliesStatus=st;return[id,it];
 }));
}
