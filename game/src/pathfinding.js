import { COMBAT_RULES } from './config.js';
import { hasRelic } from './relics.js';
import { getTile as gT, manhattan as dist } from './terrain.js';

export function computeReachableTiles(state, unit) { return runDijkstra(state, unit); }
export function computeAbilityTargets(state, unit, ability, origin = unit) { return findTargets(state, unit, ability, origin); }

export const findShortestPath=(cf,sx,sy,dx,dy)=>{const p=[{x:dx,y:dy}];let k=`${dx},${dy}`,n=0;while(cf.has(k)&&n++<40){const c=cf.get(k);p.push(c);if(c.x===sx&&c.y===sy)break;k=`${c.x},${c.y}`;}return p.reverse();};
export const checkLineOfSight=(g,x0,y0,x1,y1)=>{
 let cx=x0,cy=y0,dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx-dy;
 while(cx!==x1||cy!==y1){const e2=2*err;e2>-dy&&(err-=dy,cx+=sx);e2<dx&&(err+=dx,cy+=sy);if(cx===x1&&cy===y1)break;if(gT(g,cx,cy)?.blocksLos)return false;}
 return true;
};
export const getEffectiveMaxRange=(s,u,ab,pos=u)=>ab.maxRange+(ab.maxRange>=3&&(gT(s.grid,pos.x,pos.y)?.elevation??0)>=2?COMBAT_RULES.hgR:0)+(ab.id==='winch_drag'&&u.faction==='ally'&&hasRelic(s,'winch_mk2')?1:0);
export const findVaultLandingTile=(s,u,tgt)=>{
 let best=null,bs=-99;
 for(const[dx,dy]of DIRS){const lx=tgt.x+dx,ly=tgt.y+dy,t=gT(s.grid,lx,ly);if(!t?.passable||uAt(s,lx,ly,u.id))continue;const sc=dist(u.x,u.y,lx,ly)*2+t.elevation;if(sc>bs){bs=sc;best={x:lx,y:ly};}}
 return best;
};

const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const uAt=(s,x,y,skip)=>s.units.find(u=>u.alive&&u.id!==skip&&u.x===x&&u.y===y);

function runDijkstra(s,u){
 const bud=u.moveRemaining??u.move,g=s.grid,{x:ux,y:uy,id:uid,canVault:cv,faction:fac}=u;
 if(bud<=0)return{reachable:new Map(),cameFrom:new Map()};
 const best=new Map([[`${ux},${uy}`,0]]),cameFrom=new Map(),q=[{x:ux,y:uy,cost:0}];
 const push=(x,y,cost,fr)=>{const k=`${x},${y}`;if(cost<=bud&&cost<(best.get(k)??99)){best.set(k,cost);cameFrom.set(k,fr);q.push({x,y,cost});}};
 while(q.length){
  q.sort((a,b)=>a.cost-b.cost);const c=q.shift();if(c.cost>(best.get(`${c.x},${c.y}`)??99))continue;
  const ce=g[c.y][c.x].elevation;
  for(const[dx,dy]of DIRS){
   const nx=c.x+dx,ny=c.y+dy,nt=gT(g,nx,ny);if(!nt)continue;
   if(nt.passable&&Math.abs(nt.elevation-ce)<=1){const b=uAt(s,nx,ny,uid);(!b||b.faction===fac)&&push(nx,ny,c.cost+(cv&&nt.code==='W'?1:nt.moveCost),{x:c.x,y:c.y});}
   if(cv&&(!nt.passable||nt.code==='W')&&nt.code!=='P'){const vx=c.x+dx*2,vy=c.y+dy*2,lt=gT(g,vx,vy);lt?.passable&&Math.abs(lt.elevation-ce)<=1&&!uAt(s,vx,vy,uid)&&push(vx,vy,c.cost+2,{x:c.x,y:c.y});}
  }
 }
 const reachable=new Map();
 for(const[k,cost]of best){const[x,y]=k.split(',').map(Number);(x!==ux||y!==uy)&&!uAt(s,x,y,uid)&&reachable.set(k,{x,y,cost});}
 return{reachable,cameFrom};
}
function findTargets(s,u,ab,pos){
 const rangeTiles=new Set(),validTargets=new Set(),g=s.grid;if(!ab)return{rangeTiles,validTargets};
 const tt=ab.targetType;
 if(tt==='self'){const k=`${pos.x},${pos.y}`;rangeTiles.add(k);validTargets.add(k);return{rangeTiles,validTargets};}
 const maxR=getEffectiveMaxRange(s,u,ab,pos);
 for(let y=0;y<g.length;y++)for(let x=0;x<g[0].length;x++){
  const d=dist(pos.x,pos.y,x,y);if(d<ab.minRange||d>maxR||(ab.requiresLos&&!checkLineOfSight(g,pos.x,pos.y,x,y)))continue;
  const t=g[y][x],k=`${x},${y}`;rangeTiles.add(k);
  if(tt==='tile')(t.passable||t.code==='W')&&validTargets.add(k);
  else if(tt==='gate_or_self')(t.gateId||(x===pos.x&&y===pos.y))&&validTargets.add(k);
  else{const o=uAt(s,x,y,u.id);if(o&&o.faction!==u.faction)(ab.kind!=='vault_attack'||findVaultLandingTile(s,u,o))&&validTargets.add(k);else if(tt==='enemy_or_gate'&&t.gateId)validTargets.add(k);}
 }
 return{rangeTiles,validTargets};
}
