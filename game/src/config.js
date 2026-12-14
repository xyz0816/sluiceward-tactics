export const WORLD_LAYOUT = { tileSize: 1, elevationStep: 0.42, waterLevel: 0.08, seaLevel: -0.14, gridCols: 10, gridRows: 8 };
export const COMBAT_RULES = buildCombatRules();

const cl=(v,m)=>Math.max(0,Math.min(m,Math.round(v)));
export const gridToWorld=(g,x,y,h=0)=>{
 const c=g?.[0]?.length??10,r=g?.length??8,t=g?.[cl(y,r-1)]?.[cl(x,c-1)];
 return{x:x-(c-1)/2,y:(t?.code==='~'?-.14:t?.code==='W'?.08:(t?.elevation??1)*.42)+h,z:y-(r-1)/2};
};
export const BIOMES = buildBiomes();
export const FACTION_PALETTE = {
 ally:{primary:'#1b5fa8',deep:'#113c6e',bright:'#56a6f5',ivory:'#faf6eb',brass:'#e5ad34',cyan:'#4be8ff',outline:'#0c1926'},
 enemy:{primary:'#bd3426',deep:'#781d15',bright:'#f0674f',iron:'#2b282c',brass:'#d48232',ember:'#ff9638',outline:'#160b0d'},
};
export const createRng=(seed=7)=>{
 let s=(seed>>>0)||7;
 return{next(){s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;},rollPercent(){return(this.next()*100|0)+1;}};
};
function buildCombatRules(){
 return{minHit:10,maxHit:100,hgH:15,hgD:2,hgR:1,sxH:25,sxD:3,up:15,cov:35,rd:20,stm:35,scH:15,scHeal:2,rPen:8,flH:20,flD:2,skF:1,teH:25,teD:3,exD:2,sgB:3,chD:4,drS:2,bus:2,cr:2,wh:6,fl:2,flDist:2,hhD:2,hhDist:1,shk:4,pin:2,cnt:2,shr:2,kin:2};
}
function buildBiomes(){
 const k='name,skyTop,skyMid,skyBottom,fogColor,sunColor,fillColor,stoneTop,stoneAlt,stoneSide,bastionTop,towerTop,dryTop,waterTop,waterDeep,brass,lanternGlow'.split(',');
 const p=r=>Object.fromEntries(r.split('|').map((v,i)=>[k[i],i?`#${v}`:v]));
 return{
  grand_sluice:p('Grand Sluice|154768|246d8f|0b2638|12364d|fff3d6|8fc9e8|ede5d4|e2d8c3|968c78|f7f1e3|fcf9f0|c6bda8|1ba8b8|0a4a5e|e0a32c|ffe080'),
  copper_aqueduct:p('Copper Aqueduct|5d342b|9c573c|2d1a22|56312a|ffd199|d4846a|ebd9c2|dfc8ac|8f7058|f5e6d2|fdf2e3|bf9f83|1c9684|0a4240|e49632|ffc266'),
  tidal_drydock:p('Tidal Drydock|121e33|1e3452|091220|102036|c7dbff|4f76a8|c4ccd6|b5bfcc|5b6778|d6dde6|e6ecf2|8f96a1|1c7694|092d40|e8912e|ff9638'),
  turbine_citadel:p('Turbine Citadel|0d1a36|1a3361|071022|0e2040|b5ecff|5c8fd6|dae3f0|cbd7e8|657591|ebf1fa|f7fbff|9eaac0|1b97d1|08385e|f0b83a|5ceeff'),
 };
}
