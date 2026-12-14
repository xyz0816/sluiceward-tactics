// Dynamic hydraulic canal engine: sluice flood/drain, High-Head Weir, Thermal Shock & conductivity.
import {COMBAT_RULES as R} from './config.js';
import {hasRelic} from './relics.js';
import {getTile as gT,inBounds,isTileConductive as cond,mutateTileTerrain as mutT} from './terrain.js';
import {applyUnitDamage as dmgU,checkBossOverpressure as chkBoss} from './units.js';

const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
export const getGateChannelTiles=(s,g)=>g.channel.map(([x,y])=>({x,y,tile:gT(s.grid,x,y)})).filter(e=>e.tile);

export function resolveSafeLanding(s,u,x0,y0,dx,dy,fx,fy){
 for(let i=1;i<=4;i++){
  const sx=x0-dx*i,sy=y0-dy*i;
  if(gT(s.grid,sx,sy)?.passable&&!s.units.some(o=>o.alive&&o.id!==u.id&&o.x===sx&&o.y===sy))return{x:sx,y:sy};
 }
 return{x:fx,y:fy};
}

export function traceSweepDestination(s,u,dx,dy,steps,skip=null){
 const n=u.statuses?.counter>0?Math.max(0,steps-1):steps;
 let cx=u.x,cy=u.y,ed=0,oc=n?'swept':'braced',cu=null;
 for(let i=0;i<n;i++){
  const nx=cx+dx,ny=cy+dy,nt=gT(s.grid,nx,ny);
  if(!nt||!nt.passable){if(nt?.hazard==='whirlpool'){cx=nx;cy=ny;ed+=R.whirl;oc='whirlpool';}else{ed+=R.crash;oc='wall_crash';}break;}
  const b=s.units.find(o=>o.alive&&o.id!==u.id&&o.id!==skip&&o.x===nx&&o.y===ny);
  if(b){ed+=R.crash;oc='unit_crash';cu=b.id;break;}
  cx=nx;cy=ny;
 }
 return{toX:cx,toY:cy,extraDamage:ed,outcome:oc,collidedUnitId:cu};
}

const fCfg=(s,f)=>{const b=f==='ally'&&hasRelic(s,'high_head');return{dmg:R.floodDmg+(b?R.hhDmg:0),dist:R.floodDist+(b?R.hhDist:0)};};
const evalSw=(s,u,g,bd,d)=>{const sim=traceSweepDestination(s,u,g.flowDx,g.flowDy,d),sh=u.archetype==='boiler_captain';return{sim,sh,damage:bd+sim.extraDamage+(sh?R.shockDmg:0)};};

export function previewGateToggle(s,gid,fac='ally'){
 const g=s.gates.find(x=>x.id===gid);if(!g)return null;
 const open=!g.open,ts=getGateChannelTiles(s,g),sw=[],bs=[],{dmg,dist}=fCfg(s,fac);
 if(open)for(const{x,y}of ts){
  const u=s.units.find(o=>o.alive&&o.x===x&&o.y===y);if(!u)continue;
  const{sim,sh,damage}=evalSw(s,u,g,dmg,dist);if(sh)bs.push(u.id);
  sw.push({unitId:u.id,unitName:u.name,faction:u.faction,fromX:u.x,fromY:u.y,toX:sim.toX,toY:sim.toY,damage,outcome:sim.outcome,thermalShock:sh,lethal:damage>=u.hp+(sh?0:u.shield)});
 }
 return{gateId:g.id,gateName:g.name,willOpen:open,flowDx:g.flowDx,flowDy:g.flowDy,floodDmg:dmg,sweepDist:dist,bossShockIds:bs,canTriggerNow:false,actionLabel:open?'OPEN SLUICE · FLOOD SURGE':'SHUT SLUICE · DRAIN CANAL',affectedTiles:ts.map(t=>({x:t.x,y:t.y})),sweeps:sw};
}

export function toggleSluiceGate(s,gid,actorName='Guild',imm=false,fac='ally'){
 const g=s.gates.find(x=>x.id===gid);if(!g)return null;
 g.open=!g.open;const op=g.open,af=[],sw=[],{dmg:bd,dist}=fCfg(s,fac),st=s.stats;
 for(const[x,y]of g.channel){
  const t=gT(s.grid,x,y);if(!t)continue;
  if(op&&t.code==='D'){mutT(s.grid,x,y,'W');s.grid[y][x].flowDx=g.flowDx;s.grid[y][x].flowDy=g.flowDy;af.push({x,y});}
  else if(!op&&t.code==='W'&&!s.gates.some(o=>o.id!==g.id&&o.open&&o.channel.some(([ox,oy])=>ox===x&&oy===y))){mutT(s.grid,x,y,'D');s.grid[y][x].flowDx=s.grid[y][x].flowDy=0;af.push({x,y});}
 }
 if(op){
  for(const u of s.units.filter(u=>u.alive&&g.channel.some(([cx,cy])=>cx===u.x&&cy===u.y)).sort((a,b)=>(b.x*g.flowDx+b.y*g.flowDy)-(a.x*g.flowDx+a.y*g.flowDy))){
   const{sim,sh,damage}=evalSw(s,u,g,bd,dist),fx=u.x,fy=u.y;
   if(sh){u.shield=0;u.statuses.thermalShock=2;}
   const ld=sim.outcome==='whirlpool'?resolveSafeLanding(s,u,sim.toX,sim.toY,g.flowDx,g.flowDy,fx,fy):{x:sim.toX,y:sim.toY};
   u.x=ld.x;u.y=ld.y;if(imm){u.renderX=ld.x;u.renderY=ld.y;}
   const{killed}=dmgU(u,damage),bp=!killed&&chkBoss(u,s.round);
   if(sim.collidedUnitId){const o=s.units.find(x=>x.id===sim.collidedUnitId&&x.alive);if(o&&dmgU(o,R.crash).killed&&o.faction==='enemy')st.kills++;}
   if(u.faction==='enemy'){st.floodSweeps++;st.damageDealt+=damage;if(killed)st.kills++;}
   sw.push({unitId:u.id,unitName:u.name,faction:u.faction,fromX:fx,fromY:fy,toX:sim.toX,toY:sim.toY,landedX:ld.x,landedY:ld.y,damage,outcome:sim.outcome,killed,thermalShock:sh,bossPhased:bp});
  }
 }
 st.gatesToggled++;return{gate:g,opened:op,actorName,affectedTiles:af,sweepResults:sw};
}

export function computeConductiveChain(s,sx,sy,fac){
 const cd=R.chainDmg+(fac==='ally'&&hasRelic(s,'copper_bus')?R.busDmg:0);
 if(!cond(gT(s.grid,sx,sy)))return{active:false,waterTiles:[],chainedUnits:[],chainDmg:cd};
 const v=new Set([`${sx},${sy}`]),q=[{x:sx,y:sy}],wt=[{x:sx,y:sy}];
 while(q.length){
  const c=q.shift();
  for(const[dx,dy]of DIRS){const nx=c.x+dx,ny=c.y+dy,k=`${nx},${ny}`;if(!v.has(k)&&cond(gT(s.grid,nx,ny))){v.add(k);q.push({x:nx,y:ny});wt.push({x:nx,y:ny});}}
 }
 return{active:true,waterTiles:wt,chainedUnits:s.units.filter(u=>u.alive&&u.faction!==fac&&(u.x!==sx||u.y!==sy)&&v.has(`${u.x},${u.y}`)),chainDmg:cd};
}

export function initializeHydraulics(s){
 for(const g of s.gates)if(g.open)for(const[x,y]of g.channel){if(gT(s.grid,x,y)?.code==='D')mutT(s.grid,x,y,'W');if(inBounds(s.grid,x,y)){s.grid[y][x].flowDx=g.flowDx;s.grid[y][x].flowDy=g.flowDy;}}
}
