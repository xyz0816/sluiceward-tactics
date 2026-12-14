// Specialist abilities, enemy dual skills & Stage 4 Boss Overpressure Salvo.
const A='attack',E='enemy',EG='enemy_or_gate',AG='attack_or_gate';
const rows=[
 ['wrench_strike','Wrench Strike','1',A,E,1,2,5,'5 Dmg · Pierces armor','Reach',{optimalRange:2,accMod:5,pierceArmor:true,requiresLos:true}],
 ['piston_ram','Piston Ram','2',AG,EG,1,1,4,'Push 2 tiles or toggle Gate','Push/Gate',{optimalRange:1,accMod:10,ignoresCover:true,cooldown:1,displacement:2,canToggleGate:true}],
 ['crank_valve','Crank Valve','3','gate_or_self','gate_or_self',0,2,0,'Toggle Gate or brace +3 Shd','Sluice',{cooldown:1,shieldGain:3,canToggleGate:true}],
 ['harpoon_shot','Harpoon Shot','1',A,E,2,5,5,'5 Dmg (+2 High Ground)','Marksman',{optimalRange:4,accMod:4,requiresLos:true}],
 ['winch_drag','Winch Drag','2',A,E,2,5,3,'Pull 2 tiles + Tether (+25%)','Pull',{optimalRange:4,accMod:10,requiresLos:true,cooldown:2,displacement:-2,appliesStatus:'tethered'}],
 ['canal_overwatch','Overwatch','3','self','self',0,0,0,'Reaction shot on moving foe','Watch',{cooldown:2}],
 ['copper_arc','Copper Arc','1',A,E,1,4,4,'4 Dmg · Ignores cover/armor','Volt',{optimalRange:3,accMod:6,pierceArmor:true,ignoresCover:true}],
 ['conductive_surge','Conductive Surge','2',A,E,1,4,4,'+3 wet & chains canal (+4)','Chain',{optimalRange:4,accMod:10,pierceArmor:true,ignoresCover:true,cooldown:2,conductiveChain:true}],
 ['sluice_pulse','Sluice Pulse','3',AG,EG,1,4,3,'Remote Gate toggle or push 1','Remote',{optimalRange:3,accMod:10,pierceArmor:true,ignoresCover:true,cooldown:2,displacement:1,canToggleGate:true}],
 ['twin_hook','Twin Hook','1',A,E,1,1,5,'5 Dmg (+3 Flank melee)','Flank',{optimalRange:1,accMod:8,ignoresCover:true}],
 ['cable_vault','Cable Vault','2','vault_attack',E,2,3,4,'Leap next to foe & Expose','Vault',{optimalRange:3,accMod:10,pierceArmor:true,ignoresCover:true,cooldown:2,appliesStatus:'exposed'}],
 ['steam_cloud','Steam Cloud','3','ground','tile',0,3,0,'2t Steam (-35% foe hit)','Cover',{cooldown:2,radius:1}],
 ['dredge_thrust','Dredge Pike','1',A,E,1,1,4,'4 Dmg melee pike thrust','Melee',{optimalRange:1}],
 ['pike_brace','Pike Brace','2','self_brace','self',0,0,0,'+2 Shd · Counter 2 · Anti-push','Guard',{cooldown:2,shieldGain:2}],
 ['rivet_shot','Rivet Arquebus','1',A,E,2,5,4,'4 Dmg ranged rivet shot','Ranged',{optimalRange:4,requiresLos:true}],
 ['pinning_rivet','Pinning Spike','2',A,E,2,5,3,'3 Dmg · Pin (-2 Move)','Pin',{optimalRange:4,accMod:8,cooldown:2,requiresLos:true,appliesStatus:'pinned'}],
 ['anchor_cleave','Anchor Cleave','1',A,E,1,1,6,'6 Dmg heavy anchor swing','Heavy',{optimalRange:1,accMod:-2,ignoresCover:true}],
 ['anchor_heave','Anchor Heave','2',A,E,1,1,5,'5 Dmg · Push 1 & Expose','Shove',{optimalRange:1,accMod:4,ignoresCover:true,cooldown:2,displacement:1,appliesStatus:'exposed'}],
 ['pressure_mortar','Pressure Mortar','2','mortar','tile',2,6,5,'Delayed 5 Dmg AoE','AoE',{cooldown:2,radius:1}],
 ['superheated_mortar','Overpressure Salvo','3','mortar','tile',2,6,7,'Phase 2 · 7 Dmg AoE','Boss',{cooldown:1,radius:1}],
];
export const ABILITIES=Object.fromEntries(rows.map(([id,name,hotkey,kind,targetType,minRange,maxRange,damage,shortDesc,tag,ex])=>[id,{id,name,hotkey,kind,targetType,minRange,maxRange,damage,shortDesc,tag,...ex}]));
export const getAbility=id=>ABILITIES[id];
export const isAbilityReady=(u,id)=>(u.cooldowns[id]??0)<=0;
