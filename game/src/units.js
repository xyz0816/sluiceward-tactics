export const UNIT_ARCHETYPES = buildUnitArchetypes();
export function createTacticalUnit(spec, index, difficulty = 'standard') { return buildUnit(spec, index, difficulty); }

export const applyUnitDamage=(u,amt)=>{let r=Math.max(0,amt);if(u.shield>0){const a=Math.min(u.shield,r);u.shield-=a;r-=a;}u.hp=Math.max(0,u.hp-r);u.flashTimer=.42;const killed=u.hp<=0;if(killed)u.alive=false;return{killed};};
export const checkBossOverpressure=(u,round=1)=>{
 if(!u?.isBoss||!u.alive||u.bossPhase>=2||(u.hp>Math.ceil(u.maxHp*.5)&&round<4))return false;
 u.bossPhase=2;if(u.statuses.thermalShock<=0)u.shield=Math.min(6,u.shield+4);
 u.abilities=u.abilities.map(a=>a==='pressure_mortar'?'superheated_mortar':a);u.cooldowns.superheated_mortar=0;return true;
};

function buildUnit(sp,i,diff){
 const d=UNIT_ARCHETYPES[sp.archetype],isBoss=!!sp.isBoss,m=diff==='master'&&d.faction==='enemy';
 const maxHp=(sp.maxHp??d.maxHp)+(m?(isBoss?6:2):0),baseAcc=d.baseAcc+(m&&(d.archetype==='rivet_marksman'||d.archetype==='boiler_captain')?5:0);
 return{
  ...d,id:sp.id??`${d.faction}_${d.archetype}_${i}`,name:sp.name??d.className,className:isBoss?'Overpressure Boss':d.className,
  x:sp.x,y:sp.y,renderX:sp.x,renderY:sp.y,facing:sp.facing??(d.faction==='ally'?1:-1),
  maxHp,hp:sp.hp??maxHp,shield:sp.shield??0,moveRemaining:d.move,speed:sp.speed??d.speed,baseAcc,armor:sp.armor??d.armor,
  isBoss,bossPhase:isBoss?1:0,abilities:[...(sp.abilities??d.abilities)],cooldowns:{},
  statuses:{tethered:0,exposed:0,overwatch:0,braced:0,pinned:0,counter:0,shredded:0,thermalShock:0},
  alive:true,actedThisRound:false,movedThisTurn:false,actionUsedThisTurn:false,intent:null,flashTimer:0,lungeX:0,lungeY:0,
 };
}
function buildUnitArchetypes(){
 return Object.fromEntries([
  'lockwright|Lockwright|Gate Crank|ally|L|14|4|6|88|5|1|wrench_strike,piston_ram,crank_valve',
  'harpoonist|Harpoonist|Winch Drag|ally|H|10|4|9|86|10|0|harpoon_shot,winch_drag,canal_overwatch',
  'voltcaster|Voltcaster|Volt Chain|ally|V|10|4|7|92|8|0|copper_arc,conductive_surge,sluice_pulse',
  'skiff_runner|Skiff-Runner|Vault & Steam|ally|S|11|5|10|90|15|0|twin_hook,cable_vault,steam_cloud|1',
  'dredge_pike|Dredge Pikeman|Canal Pike|enemy|P|10|4|5|82|5|1|dredge_thrust,pike_brace',
  'rivet_marksman|Rivet Marksman|Arquebus|enemy|R|8|4|8|80|8|0|rivet_shot,pinning_rivet',
  'ballast_bruiser|Ballast Bruiser|Cleaver|enemy|B|14|3|4|84|0|2|anchor_cleave,anchor_heave',
  'boiler_captain|Boiler Captain|Dreadnought|enemy|K|16|3|6|85|5|1|rivet_shot,pressure_mortar',
 ].map(r=>{const[archetype,className,role,faction,sigil,hp,mv,sp,acc,ev,arm,ab,v]=r.split('|');return[archetype,{archetype,className,role,faction,sigil,maxHp:+hp,move:+mv,speed:+sp,baseAcc:+acc,evade:+ev,armor:+arm,abilities:ab.split(','),canVault:!!v}];}));
}
