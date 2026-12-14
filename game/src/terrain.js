// Canal terrain catalog, elevation stair annotation, dynamic wet splash & directional cover.
const T=[
 '.|Limestone Quay|1|1|Sunlit canal stone.|p',
 'H|High Embankment|2|1|+15% Hit, +2 Dmg, +1 Rng.|p',
 'T|Lighthouse Spire|3|1|Top spire (+15% Hit, +2 Dmg, +1 Rng).|p',
 'C|Sluice Wall|1|99|-35% hit to adjacent; +2 Crash.|c',
 'P|Lock Pylon|3|99|Blocks LOS; +2 Crash.|bc',
 'R|Reed Shallows|1|2|2 Move, +20% Evade, conducts volt.|pw|20',
 'D|Dry Spillway|0|1|Sluice floods & sweeps 2t!|p||spillway',
 'W|Flooded Canal|0|2|2 Move. Chains Volt (+3).|pw||conductive',
 '~|Deep Lock Basin|0|99|Whirlpool outfall (+6 Dmg).|w||whirlpool',
 'B|Drawbridge|1|1|Canal span choke.|p',
 'G|Brass Sluice Gate|2|99|Crank / Ram / Pulse floods canal.|c||gate',
];
export const TERRAIN_CATALOG=Object.fromEntries(T.map(r=>{
 const[code,name,el,mc,summary,fl='',ev=0,hz=null]=r.split('|');
 return[code,{code,name,elevation:+el,moveCost:+mc,summary,passable:fl.includes('p'),blocksLos:fl.includes('b'),providesCover:fl.includes('c'),wet:fl.includes('w'),evadeBonus:+ev,hazard:hz||null}];
}));
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
export const inBounds=(g,x,y)=>y>=0&&y<g.length&&x>=0&&x<g[0].length;
export const getTile=(g,x,y)=>(inBounds(g,x,y)?g[y][x]:null);
export const manhattan=(x1,y1,x2,y2)=>Math.abs(x1-x2)+Math.abs(y1-y2);
export const isAdjacent=(a,b)=>manhattan(a.x,a.y,b.x,b.y)===1;
export const hasSteamAt=(s,x,y)=>s.steamClouds.some(c=>c.x===x&&c.y===y&&c.turns>0);
export const isTileConductive=t=>Boolean(t&&(t.code==='W'||t.code==='~'||t.code==='R'||t.wet));

export function createTileFromCode(code,x,y,gateId=null){
 const d=TERRAIN_CATALOG[code]??TERRAIN_CATALOG['.'];
 return{x,y,...d,gateId,flowDx:0,flowDy:0,isStair:false,stairDirs:[]};
}

export function annotateElevationStairs(g){
 for(let y=0;y<g.length;y++)for(let x=0;x<g[0].length;x++){
  const t=g[y][x],dirs=[];
  if(t.passable&&t.elevation>=1)for(const[dx,dy]of DIRS){const n=getTile(g,x+dx,y+dy);if(n?.passable&&n.elevation===t.elevation-1)dirs.push([dx,dy]);}
  t.stairDirs=dirs;t.isStair=dirs.length>0;
 }
}

export function parseCanalGrid(rows,gates=[]){
 const gl=new Map(gates.map(g=>[`${g.x},${g.y}`,g.id]));
 const g=rows.map((r,y)=>[...r].map((c,x)=>createTileFromCode(c,x,y,gl.get(`${x},${y}`)??null)));
 annotateElevationStairs(g);return g;
}

export function mutateTileTerrain(g,x,y,code){
 if(!inBounds(g,x,y))return;
 const ex=g[y][x],u=createTileFromCode(code,x,y,ex.gateId);
 u.flowDx=ex.flowDx;u.flowDy=ex.flowDy;g[y][x]=u;annotateElevationStairs(g);
}

export function splashWetTiles(g,cx,cy){
 const out=[];
 for(const[dx,dy]of[[0,0],...DIRS]){const t=getTile(g,cx+dx,cy+dy);if(t&&(t.passable||t.code==='W')&&!t.wet){t.wet=true;out.push({x:t.x,y:t.y});}}
 return out;
}

export function getDirectionalCover(s,pos,def){
 const dx=pos.x-def.x,dy=pos.y-def.y,dirs=[];
 if(dx)dirs.push([Math.sign(dx),0]);
 if(dy)dirs.push([0,Math.sign(dy)]);
 for(const[cx,cy]of dirs){const t=getTile(s.grid,def.x+cx,def.y+cy);if(t?.providesCover)return{protected:true,source:t.code==='P'?'Lock Pylon':t.code==='G'?'Sluice Gate':'Sluice Wall'};}
 for(const a of s.units)if(a.alive&&a.id!==def.id&&a.faction===def.faction&&a.statuses.braced>0&&isAdjacent(a,def))return{protected:true,source:a.faction==='ally'?'Valve Buckler':'Pike Wall'};
 return{protected:false,source:null};
}
