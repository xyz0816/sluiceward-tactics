// Dijkstra movement range (Pinned & Kinetic Valve aware), paths, Bresenham LOS & targeting.
import { COMBAT_RULES as R } from './config.js';
import { hasRelic } from './relics.js';
import { getTile as gT, manhattan as man } from './terrain.js';

const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const uAt=(s,x,y,skip=null)=>s.units.find(u=>u.alive&&u.id!==skip&&u.x===x&&u.y===y)??null;

export function computeReachableTiles(s,u){
 const bud=u.moveRemaining??u.move;
 if(bud<=0)return{reachable:new Map(),cameFrom:new Map()};
 const best=new Map([[`${u.x},${u.y}`,0]]),cameFrom=new Map(),q=[{x:u.x,y:u.y,cost:0}];
 const relax=(x,y,cost,from)=>{const k=`${x},${y}`;if(cost<=bud&&cost<(best.get(k)??Infinity)){best.set(k,cost);cameFrom.set(k,from);q.push({x,y,cost});}};
 while(q.length){
  q.sort((a,b)=>a.cost-b.cost);
  const c=q.shift();if(c.cost>(best.get(`${c.x},${c.y}`)??Infinity))continue;
  const ct=gT(s.grid,c.x,c.y);
  for(const[dx,dy]of DIRS){
   const nx=c.x+dx,ny=c.y+dy,nt=gT(s.grid,nx,ny);if(!nt)continue;
   if(nt.passable&&Math.abs(nt.elevation-ct.elevation)<=1){
    const blk=uAt(s,nx,ny,u.id);
    if(!blk||blk.faction===u.faction)relax(nx,ny,c.cost+(u.canVault&&nt.code==='W'?1:nt.moveCost),{x:c.x,y:c.y});
   }
   if(u.canVault&&(!nt.passable||nt.code==='W')&&nt.code!=='P'){
    const vx=c.x+dx*2,vy=c.y+dy*2,lt=gT(s.grid,vx,vy);
    if(lt?.passable&&Math.abs(lt.elevation-ct.elevation)<=1&&!uAt(s,vx,vy,u.id))relax(vx,vy,c.cost+2,{x:c.x,y:c.y});
   }
  }
 }
 const reachable=new Map();
 for(const[k,cost]of best){const[x,y]=k.split(',').map(Number);if((x!==u.x||y!==u.y)&&!uAt(s,x,y,u.id))reachable.set(k,{x,y,cost});}
 return{reachable,cameFrom};
}

export function findShortestPath(cameFrom,sx,sy,dx,dy){
 const p=[{x:dx,y:dy}];let k=`${dx},${dy}`,n=0;
 while(cameFrom.has(k)&&n<40){const c=cameFrom.get(k);p.push(c);if(c.x===sx&&c.y===sy)break;k=`${c.x},${c.y}`;n++;}
 return p.reverse();
}

export function checkLineOfSight(g,x0,y0,x1,y1){
 let cx=x0,cy=y0,dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx-dy;
 while(cx!==x1||cy!==y1){
  const e2=2*err;if(e2>-dy){err-=dy;cx+=sx;}if(e2<dx){err+=dx;cy+=sy;}
  if(cx===x1&&cy===y1)break;if(gT(g,cx,cy)?.blocksLos)return false;
 }
 return true;
}

export const getEffectiveMaxRange=(s,u,ab,pos=u)=>ab.maxRange+(ab.maxRange>=3&&(gT(s.grid,pos.x,pos.y)?.elevation??0)>=2?R.hgRng:0)+(ab.id==='winch_drag'&&u.faction==='ally'&&hasRelic(s,'winch_mk2')?1:0);

export function findVaultLandingTile(s,u,tgt){
 let best=null,bs=-Infinity;
 for(const[dx,dy]of DIRS){
  const lx=tgt.x+dx,ly=tgt.y+dy,t=gT(s.grid,lx,ly);
  if(!t?.passable||uAt(s,lx,ly,u.id))continue;
  const sc=man(u.x,u.y,lx,ly)*2+t.elevation;
  if(sc>bs){bs=sc;best={x:lx,y:ly};}
 }
 return best;
}

export function computeAbilityTargets(s,u,ab,pos=u){
 const rangeTiles=new Set(),validTargets=new Set();
 if(!ab)return{rangeTiles,validTargets};
 if(ab.targetType==='self'){const k=`${pos.x},${pos.y}`;rangeTiles.add(k);validTargets.add(k);return{rangeTiles,validTargets};}
 const maxR=getEffectiveMaxRange(s,u,ab,pos);
 for(let y=0;y<s.grid.length;y++)for(let x=0;x<s.grid[0].length;x++){
  const d=man(pos.x,pos.y,x,y);
  if(d<ab.minRange||d>maxR||(ab.requiresLos&&!checkLineOfSight(s.grid,pos.x,pos.y,x,y)))continue;
  const t=gT(s.grid,x,y),k=`${x},${y}`;rangeTiles.add(k);
  if(ab.targetType==='tile'){if(t.passable||t.code==='W')validTargets.add(k);}
  else if(ab.targetType==='gate_or_self'){if(t.gateId||(x===pos.x&&y===pos.y))validTargets.add(k);}
  else{
   const occ=uAt(s,x,y,u.id);
   if(occ&&occ.faction!==u.faction){if(ab.kind!=='vault_attack'||findVaultLandingTile(s,u,occ))validTargets.add(k);}
   else if(ab.targetType==='enemy_or_gate'&&t.gateId)validTargets.add(k);
  }
 }
 return{rangeTiles,validTargets};
}
