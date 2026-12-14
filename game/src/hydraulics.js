import { COMBAT_RULES as R } from './config.js';
import { hasRelic } from './relics.js';
import { getTile as gT, inBounds, isTileConductive as cond, mutateTileTerrain as mutT } from './terrain.js';
import { applyUnitDamage as dmgU, checkBossOverpressure as chkBoss } from './units.js';

export function toggleSluiceGateAndFlood(state, gateId, actorName = 'Guild', immediate = false, faction = 'ally') { return executeFlood(state, gateId, actorName, immediate, faction); }
export function computeConductiveWaterChain(state, startX, startY, faction) { return traceWaterChain(state, startX, startY, faction); }

export const previewGateToggle=(s,gid,fac='ally')=>{
 const g=gById(s,gid);if(!g)return null;
 const op=!g.open,{flowDx,flowDy,channel:ch}=g,ts=ch.filter(([x,y])=>gT(s.grid,x,y)),sw=[],bs=[],{dmg,dist}=fCfg(s,fac);
 if(op)for(const[x,y]of ts){
  const u=uAt(s,x,y);if(!u)continue;
  const{sim,sh,damage}=evalSw(s,u,g,dmg,dist);sh&&bs.push(u.id);
  sw.push(swRec(u,u.x,u.y,sim,damage,sh,{lethal:damage>=u.hp+(sh?0:u.shield)}));
 }
 return{gateId:g.id,gateName:g.name,willOpen:op,flowDx,flowDy,floodDmg:dmg,sweepDist:dist,bossShockIds:bs,canTriggerNow:false,actionLabel:op?'OPEN SLUICE · FLOOD':'SHUT SLUICE · DRAIN',affectedTiles:ts.map(([x,y])=>({x,y})),sweeps:sw};
};
export const traceSweepDestination=(s,u,dx,dy,steps,skip=null)=>{
 const n=u.statuses?.counter>0?Math.max(0,steps-1):steps;let cx=u.x,cy=u.y,ed=0,oc=n?'swept':'braced',cu=null;
 for(let i=0;i<n;i++){
  const nx=cx+dx,ny=cy+dy,nt=gT(s.grid,nx,ny);
  if(!nt||!nt.passable){nt?.hazard==='whirlpool'?(cx=nx,cy=ny,ed+=R.wh,oc='whirlpool'):(ed+=R.cr,oc='wall_crash');break;}
  const b=uAt(s,nx,ny,u.id,skip);if(b){ed+=R.cr;oc='unit_crash';cu=b.id;break;}
  cx=nx;cy=ny;
 }
 return{toX:cx,toY:cy,extraDamage:ed,outcome:oc,collidedUnitId:cu};
};
export const resolveSafeLanding=(s,u,wx,wy,dx,dy,fx,fy)=>{for(let i=1;i<=4;i++){const sx=wx-dx*i,sy=wy-dy*i;if(gT(s.grid,sx,sy)?.passable&&!uAt(s,sx,sy,u.id))return{x:sx,y:sy};}return{x:fx,y:fy};};
export const initializeHydraulics=({grid,gates})=>{for(const{open,channel,flowDx,flowDy}of gates)if(open)for(const[x,y]of channel){gT(grid,x,y)?.code==='D'&&mutT(grid,x,y,'W');inBounds(grid,x,y)&&setFl(grid,x,y,flowDx,flowDy);}};

const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const gById=(s,id)=>s.gates.find(x=>x.id===id),hasC=(ch,x,y)=>ch.some(([a,b])=>a===x&&b===y);
const uAt=(s,x,y,a,b)=>s.units.find(o=>o.alive&&o.id!==a&&o.id!==b&&o.x===x&&o.y===y);
const setFl=(g,x,y,dx,dy)=>{g[y][x].flowDx=dx;g[y][x].flowDy=dy;};
const swRec=(u,fromX,fromY,sim,damage,thermalShock,ex)=>({unitId:u.id,unitName:u.name,faction:u.faction,fromX,fromY,toX:sim.toX,toY:sim.toY,damage,outcome:sim.outcome,thermalShock,...ex});
const fCfg=(s,f)=>{const b=f==='ally'&&hasRelic(s,'high_head');return{dmg:R.fl+(b?R.hhD:0),dist:R.flDist+(b?R.hhDist:0)};};
const evalSw=(s,u,g,bd,d)=>{const sim=traceSweepDestination(s,u,g.flowDx,g.flowDy,d),sh=u.archetype==='boiler_captain';return{sim,sh,damage:bd+sim.extraDamage+(sh?R.shk:0)};};

function executeFlood(s,gid,actorName,imm,fac){
 const g=gById(s,gid);if(!g)return null;
 const op=(g.open=!g.open),{flowDx:gx,flowDy:gy,channel:ch}=g,af=[],sw=[],{dmg:bd,dist}=fCfg(s,fac),{grid,stats:st,units}=s;
 for(const[x,y]of ch){
  const t=gT(grid,x,y);if(!t)continue;
  if(op&&t.code==='D'){mutT(grid,x,y,'W');setFl(grid,x,y,gx,gy);af.push({x,y});}
  else if(!op&&t.code==='W'&&!s.gates.some(o=>o.id!==g.id&&o.open&&hasC(o.channel,x,y))){mutT(grid,x,y,'D');setFl(grid,x,y,0,0);af.push({x,y});}
 }
 if(op)for(const u of units.filter(u=>u.alive&&hasC(ch,u.x,u.y)).sort((a,b)=>(b.x*gx+b.y*gy)-(a.x*gx+a.y*gy))){
  const{sim,sh,damage}=evalSw(s,u,g,bd,dist),{x:fx,y:fy}=u;
  sh&&(u.shield=0,u.statuses.thermalShock=2);
  const ld=sim.outcome==='whirlpool'?resolveSafeLanding(s,u,sim.toX,sim.toY,gx,gy,fx,fy):{x:sim.toX,y:sim.toY};
  u.x=ld.x;u.y=ld.y;imm&&(u.renderX=ld.x,u.renderY=ld.y);
  const{killed}=dmgU(u,damage),bossPhased=!killed&&chkBoss(u,s.round);
  if(sim.collidedUnitId){const o=units.find(x=>x.id===sim.collidedUnitId&&x.alive);o&&dmgU(o,R.cr).killed&&o.faction==='enemy'&&st.kills++;}
  if(u.faction==='enemy'){st.floodSweeps++;st.damageDealt+=damage;killed&&st.kills++;}
  sw.push(swRec(u,fx,fy,sim,damage,sh,{landedX:ld.x,landedY:ld.y,killed,bossPhased}));
 }
 st.gatesToggled++;return{gate:g,opened:op,actorName,affectedTiles:af,sweepResults:sw};
}
function traceWaterChain(s,sx,sy,fac){
 const cd=R.chD+(fac==='ally'&&hasRelic(s,'copper_bus')?R.bus:0),g=s.grid;
 if(!cond(gT(g,sx,sy)))return{active:false,waterTiles:[],chainedUnits:[],chainDmg:cd};
 const v=new Set([`${sx},${sy}`]),q=[{x:sx,y:sy}],wt=[{x:sx,y:sy}];
 while(q.length){const c=q.shift();for(const[dx,dy]of DIRS){const nx=c.x+dx,ny=c.y+dy,k=`${nx},${ny}`;if(!v.has(k)&&cond(gT(g,nx,ny))){v.add(k);q.push({x:nx,y:ny});wt.push({x:nx,y:ny});}}}
 return{active:true,waterTiles:wt,chainedUnits:s.units.filter(u=>u.alive&&u.faction!==fac&&(u.x!==sx||u.y!==sy)&&v.has(`${u.x},${u.y}`)),chainDmg:cd};
}
