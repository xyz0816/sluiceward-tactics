export const TERRAIN_CATALOG = buildTerrainCatalog();
export function parseCanalGrid(rows, gates = []) { return buildCanalGrid(rows, gates); }

export const inBounds=(g,x,y)=>y>=0&&y<g.length&&x>=0&&x<g[0].length;
export const getTile=(g,x,y)=>inBounds(g,x,y)?g[y][x]:null;
export const manhattan=(x1,y1,x2,y2)=>Math.abs(x1-x2)+Math.abs(y1-y2);
export const isAdjacent=(a,b)=>manhattan(a.x,a.y,b.x,b.y)===1;
export const hasSteamAt=(s,x,y)=>s.steamClouds.some(c=>c.x===x&&c.y===y&&c.turns>0);
export const isTileConductive=t=>!!(t&&(t.code==='W'||t.code==='~'||t.code==='R'||t.wet));
export const createTileFromCode=(c,x,y,gateId=null)=>({x,y,...(TERRAIN_CATALOG[c]??TERRAIN_CATALOG['.']),gateId,flowDx:0,flowDy:0,isStair:false,stairDirs:[]});

export const annotateElevationStairs=g=>{
 for(let y=0;y<g.length;y++)for(let x=0;x<g[0].length;x++){
  const t=g[y][x],d=[];
  if(t.passable&&t.elevation>=1)for(const[dx,dy]of DIRS){const n=getTile(g,x+dx,y+dy);n?.passable&&n.elevation===t.elevation-1&&d.push([dx,dy]);}
  t.stairDirs=d;t.isStair=d.length>0;
 }
};
export const mutateTileTerrain=(g,x,y,c)=>{if(!inBounds(g,x,y))return;const p=g[y][x],u=createTileFromCode(c,x,y,p.gateId);u.flowDx=p.flowDx;u.flowDy=p.flowDy;g[y][x]=u;annotateElevationStairs(g);};
export const splashWetTiles=(g,cx,cy)=>{const o=[];for(const[dx,dy]of[[0,0],...DIRS]){const t=getTile(g,cx+dx,cy+dy);if(t&&(t.passable||t.code==='W')&&!t.wet){t.wet=true;o.push({x:t.x,y:t.y});}}return o;};
export const getDirectionalCover=(s,pos,def)=>{
 const d=[];pos.x!==def.x&&d.push([Math.sign(pos.x-def.x),0]);pos.y!==def.y&&d.push([0,Math.sign(pos.y-def.y)]);
 for(const[dx,dy]of d){const t=getTile(s.grid,def.x+dx,def.y+dy);if(t?.providesCover)return{protected:true,source:t.code==='P'?'Lock Pylon':t.code==='G'?'Sluice Gate':'Sluice Wall'};}
 for(const a of s.units)if(a.alive&&a.id!==def.id&&a.faction===def.faction&&a.statuses.braced>0&&isAdjacent(a,def))return{protected:true,source:a.faction==='ally'?'Valve Buckler':'Pike Wall'};
 return{protected:false,source:null};
};

const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
function buildCanalGrid(rows,gates){
 const m=new Map(gates.map(g=>[`${g.x},${g.y}`,g.id])),g=rows.map((r,y)=>[...r].map((c,x)=>createTileFromCode(c,x,y,m.get(`${x},${y}`)??null)));
 annotateElevationStairs(g);return g;
}
function buildTerrainCatalog(){
 return Object.fromEntries([
  '.|Limestone Quay|1|1|Stone quay.|p','H|High Embankment|2|1|+15% Hit/+2 Dmg/+1 Rng.|p','T|Lighthouse Spire|3|1|Spire (+15%/+2).|p',
  'C|Sluice Wall|1|99|-35% Hit; +2 Crash.|c','P|Lock Pylon|3|99|Blocks LOS; +2 Crash.|bc','R|Reed Shallows|1|2|2 Move,+20% Eva,wet.|pw|20',
  'D|Dry Spillway|0|1|Sluice floods & sweeps.|p||spillway','W|Flooded Canal|0|2|2 Move; chains Volt.|pw||conductive',
  '~|Deep Lock Basin|0|99|Whirlpool (+6 Dmg).|w||whirlpool','B|Drawbridge|1|1|Canal span.|p','G|Brass Sluice Gate|2|99|Toggle floods canal.|c||gate',
 ].map(r=>{const[code,name,el,mc,summary,fl='',ev=0,hz=null]=r.split('|');return[code,{code,name,elevation:+el,moveCost:+mc,summary,passable:fl.includes('p'),blocksLos:fl.includes('b'),providesCover:fl.includes('c'),wet:fl.includes('w'),evadeBonus:+ev,hazard:hz||null}];}));
}
