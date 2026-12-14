// Isometric 2:1 diorama layout, hydraulic combat balance, four biome palettes & PRNG.
export const ISO_LAYOUT={tileW:86,tileH:43,elevPx:16,slabDepth:28};
export const COMBAT_RULES={
 minHit:10,maxHit:100,hgHit:15,hgDmg:2,hgRng:1,sexHit:25,sexDmg:3,uphill:15,cover:35,reed:20,
 steam:35,stmHit:15,stmHeal:2,rngPen:8,flkHit:20,flkDmg:2,skiffFlk:1,tethHit:25,tethDmg:3,
 expDmg:2,surgeDmg:3,chainDmg:4,drySplash:2,busDmg:2,crash:2,whirl:6,floodDmg:2,floodDist:2,
 hhDmg:2,hhDist:1,shockDmg:4,pinPen:2,counter:2,shred:2,kinMove:2,
};
const BK='name,skyTop,skyMid,skyBottom,ambientGlow,stoneTop,stoneAlt,stoneLeft,stoneRight,bastionTop,bastionLeft,bastionRight,towerTop,towerLeft,towerRight,dryTop,dryLeft,dryRight,waterTop,waterMid,waterDeep,waterFoam,caustic,brass,brassDark,lanternGlow'.split(',');
const mkB=s=>Object.fromEntries(s.split('|').map((v,i)=>[BK[i],v.includes(',')?`rgba(${v})`:i?`#${v}`:v]));
export const BIOMES={
 grand_sluice:mkB('Grand Sluice|164663|236988|0b2638|255,241,198,.22|f3ede0|e9e1d0|d5cbb6|968d7a|fbf7ee|dfd6c2|a29884|fffdf7|e7dec9|958c79|c9c1ad|a69e8a|787161|1fa2b0|127c8d|094456|232,253,255,.85|182,250,255,.28|dfa32c|7a520d|255,224,128,.45'),
 copper_aqueduct:mkB('Copper Aqueduct|59332c|94533b|2b1b22|255,186,112,.26|efe0cb|e4d1b8|d2b695|8c6e58|f8ecda|dfc3a0|96765d|fff6e8|e9cfb0|8c6d56|c4ab92|9f866e|6d5747|1c9684|116e66|09403f|255,240,214,.78|255,214,152,.26|e29432|75410e|255,196,102,.55'),
 tidal_drydock:mkB('Tidal Drydock|172338|253954|0c1524|255,148,72,.18|c8cfd6|bcc4cd|96a2b0|5a6675|d9dfe6|a8b4c2|667485|e8edf2|b9c4d1|687687|969ca6|767d87|4b525c|1f7a96|13556e|0a2f42|216,244,255,.72|130,224,255,.24|e6912e|78400b|255,146,56,.68'),
 turbine_citadel:mkB('Turbine Citadel|101d3b|1c3563|081024|84,226,255,.2|dfe7f2|d1dce9|abb9ce|667691|edf2fa|becbe0|7485a3|f8fbff|ced9eb|7889a8|a4b0c4|818ea6|525f75|1c96cf|12699e|093961|198,248,255,.85|104,244,255,.35|f0b83a|825a0e|92,238,255,.65'),
};
export const FACTION_PALETTE={
 ally:{primary:'#1b5fa8',deep:'#113c6e',bright:'#56a6f5',ivory:'#faf6eb',brass:'#e5ad34',cyan:'#4be8ff',outline:'#0c1926'},
 enemy:{primary:'#bd3426',deep:'#781d15',bright:'#f0674f',iron:'#2b282c',brass:'#d48232',ember:'#ff9638',outline:'#160b0d'},
};
export function createRng(seed=7){
 let s=(seed>>>0)||7;
 return{
  next(){s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;},
  rollPercent(){return Math.floor(this.next()*100)+1;},
 };
}
