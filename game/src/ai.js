import * as A from './abilities.js';
import { previewMoveAndAttack as prevAtk } from './combat.js';
import { previewGateToggle as prevGate } from './hydraulics.js';
import * as P from './pathfinding.js';
import { getDirectionalCover as gCov, getTile as gT, hasSteamAt as hStm, isTileConductive as isW, manhattan as md } from './terrain.js';

export function evaluateEnemyTacticalTurn(state, enemyUnit) { return selectPlan(state, enemyUnit); }
export function refreshEnemyIntents(state) { return updateIntents(state); }

const inShut=(s,x,y)=>s.gates.some(g=>!g.open&&g.channel.some(([a,b])=>a===x&&b===y));
const liveAl=s=>s.units.filter(u=>u.alive&&u.faction==='ally'),xy=k=>k.split(',').map(Number);

function scorePos(s,e,x,y,al){
 const t=gT(s.grid,x,y),ar=e.archetype;let sc=(t?.elevation??1)*4.5,nr=null,bd=99;
 for(const a of al){const d=md(x,y,a.x,a.y);if(d<bd){bd=d;nr=a;}}
 if(nr){gCov(s,nr,{id:e.id,x,y,faction:e.faction}).protected&&(sc+=7.5);sc-=ar==='rivet_marksman'||ar==='boiler_captain'?Math.abs(bd-4)*2.3:bd*3.1;}
 return sc+(t?.code==='R'?3:0)+(hStm(s,x,y)?4:0)-(inShut(s,x,y)?5:0)-(ar==='boiler_captain'&&isW(t)?(e.isBoss?18:11):0);
}
function selectPlan(s,e){
 const al=liveAl(s);if(!al.length)return{type:'wait'};
 const agg=s.difficulty==='master'?1.25:1,{reachable,cameFrom}=P.computeReachableTiles(s,e);
 let best=null,bs=-1e9;const pick=(v,o)=>{if(v>bs){bs=v;best=o;}};
 for(const p of[{x:e.x,y:e.y,cost:0},...reachable.values()]){
  const{x,y}=p,ps=scorePos(s,e,x,y,al),base={destX:x,destY:y,cameFrom};
  pick(ps,{type:'move_only',...base});
  for(const g of s.gates){
   if(g.open||md(x,y,g.x,g.y)!==1)continue;
   const sw=prevGate(s,g.id,'enemy').sweeps,ah=sw.filter(z=>z.faction==='ally').length,fh=sw.length-ah;
   ah>fh&&pick(ps+(26*ah-14*fh)*agg,{type:'toggle_gate',...base,gateId:g.id});
  }
  for(const id of e.abilities){
   if(!A.isAbilityReady(e,id))continue;const ab=A.getAbility(id);
   if(ab.kind==='self_brace'){
    const adj=al.some(a=>md(x,y,a.x,a.y)<=2),low=e.hp<=Math.ceil(e.maxHp*.65),ch=gT(s.grid,x,y)?.code==='B'||inShut(s,x,y);
    (adj||low||ch)&&pick(ps+(low?16:9)+(ch?8:0)+(adj?6:0),{type:'brace',...base,abilityId:id});continue;
   }
   const{validTargets:vt}=P.computeAbilityTargets(s,e,ab,p);
   if(ab.kind==='mortar')for(const k of vt){const[tx,ty]=xy(k),h=al.filter(a=>md(a.x,a.y,tx,ty)<=ab.radius).length;h&&pick(ps+(18+(id==='superheated_mortar'?12:0)+h*15)*agg,{type:'mortar',...base,abilityId:id,targetX:tx,targetY:ty});}
   else for(const k of vt){
    const[tx,ty]=xy(k),t=al.find(a=>a.x===tx&&a.y===ty);if(!t)continue;
    const pv=prevAtk(s,e,t,ab,p);let b=(pv.lethal?24:0)+(pv.highGround?4:0);
    if(id==='pinning_rivet'&&!pv.lethal&&t.statuses.pinned<=0)b+=t.archetype==='skiff_runner'||t.archetype==='lockwright'?9:4;
    if(id==='anchor_heave'&&pv.displacement)b+=pv.displacement.extraDamage>0?11:(t.statuses.exposed<=0?4:0);
    pick(ps+((pv.hitChance/100)*pv.totalDamage*5.2+b)*agg,{type:'attack',...base,abilityId:id,targetId:t.id,preview:pv});
   }
  }
 }
 return best??{type:'wait'};
}
function updateIntents(s){
 const al=liveAl(s);
 for(const u of s.units){
  if(!u.alive||u.faction!=='enemy'||!al.length){u.intent=null;continue;}
  const pl=selectPlan(s,u),{type:ty,abilityId:id}=pl;
  if(ty==='attack'){
   const t=al.find(a=>a.id===pl.targetId),pv=pl.preview,tag=id==='pinning_rivet'?'Pin ':id==='anchor_heave'?'Heave ':'';
   u.intent=t?{kind:'attack',abilityId:id,abilityName:A.getAbility(id)?.name,targetId:t.id,targetName:t.name,hitChance:pv.hitChance,damage:pv.totalDamage,label:`${tag}${pv.totalDamage} Dmg (${pv.hitChance}%) → ${t.name}`}:null;
  }else u.intent=ty==='mortar'?{kind:'mortar',abilityId:id,targetX:pl.targetX,targetY:pl.targetY,label:`${id==='superheated_mortar'?'Salvo':'Mortar'} (${pl.targetX},${pl.targetY})`}
   :ty==='brace'?{kind:'brace',abilityId:id,label:'Pike Brace (+2 Shd)'}
   :ty==='toggle_gate'?{kind:'gate',gateId:pl.gateId,label:'Trigger Sluice!'}
   :{kind:'advance',label:'Advancing'};
 }
}
