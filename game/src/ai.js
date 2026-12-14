// Iron Dredge AI: dual-skill tactical scoring, Master aggression, Boss Overpressure & intents.
import {getAbility as abBy,isAbilityReady as abOk} from './abilities.js';
import {previewAttack as prevAtk} from './combat.js';
import {previewGateToggle as prevGate} from './hydraulics.js';
import {computeAbilityTargets as abTgts,computeReachableTiles as reach} from './pathfinding.js';
import {getDirectionalCover as cov,getTile as gT,hasSteamAt as stm,isTileConductive as cond,manhattan as man} from './terrain.js';

const inShut=(s,x,y)=>s.gates.some(g=>!g.open&&g.channel.some(([cx,cy])=>cx===x&&cy===y));

function scorePos(s,e,x,y,al){
 const t=gT(s.grid,x,y);let sc=(t?.elevation??1)*4.5,nr=null,bd=Infinity;
 for(const a of al){const d=man(x,y,a.x,a.y);if(d<bd){bd=d;nr=a;}}
 if(nr){
  if(cov(s,nr,{id:e.id,x,y,faction:e.faction}).protected)sc+=7.5;
  sc-=(e.archetype==='rivet_marksman'||e.archetype==='boiler_captain')?Math.abs(bd-4)*2.3:bd*3.1;
 }
 return sc+(t?.code==='R'?3:0)+(stm(s,x,y)?4:0)-(inShut(s,x,y)?5:0)-(e.archetype==='boiler_captain'&&cond(t)?(e.isBoss?18:11):0);
}

export function chooseEnemyAction(s,e){
 const al=s.units.filter(u=>u.alive&&u.faction==='ally');if(!al.length)return{type:'wait'};
 const agg=s.difficulty==='master'?1.25:1,{reachable,cameFrom}=reach(s,e);
 let best=null,bs=-Infinity;
 const pick=(v,p)=>{if(v>bs){bs=v;best=p;}};

 for(const p of[{x:e.x,y:e.y,cost:0},...reachable.values()]){
  const ps=scorePos(s,e,p.x,p.y,al);
  pick(ps,{type:'move_only',destX:p.x,destY:p.y,cameFrom});
  for(const g of s.gates){
   if(man(p.x,p.y,g.x,g.y)!==1||g.open)continue;
   const gp=prevGate(s,g.id,'enemy'),ah=gp.sweeps.filter(x=>x.faction==='ally').length,fh=gp.sweeps.filter(x=>x.faction==='enemy').length;
   if(ah>fh)pick(ps+(26*ah-14*fh)*agg,{type:'toggle_gate',destX:p.x,destY:p.y,cameFrom,gateId:g.id});
  }
  for(const id of e.abilities){
   if(!abOk(e,id))continue;
   const ab=abBy(id);
   if(ab.kind==='self_brace'){
    const adj=al.some(a=>man(p.x,p.y,a.x,a.y)<=2),low=e.hp<=Math.ceil(e.maxHp*.65),ch=gT(s.grid,p.x,p.y)?.code==='B'||inShut(s,p.x,p.y);
    if(adj||low||ch)pick(ps+(low?16:9)+(ch?8:0)+(adj?6:0),{type:'brace',destX:p.x,destY:p.y,cameFrom,abilityId:id});
    continue;
   }
   const{validTargets}=abTgts(s,e,ab,p);
   if(ab.kind==='mortar')for(const k of validTargets){
    const[tx,ty]=k.split(',').map(Number),h=al.filter(a=>man(a.x,a.y,tx,ty)<=ab.radius).length;
    if(h)pick(ps+(18+(id==='superheated_mortar'?12:0)+h*15)*agg,{type:'mortar',destX:p.x,destY:p.y,cameFrom,abilityId:id,targetX:tx,targetY:ty});
   }else for(const k of validTargets){
    const[tx,ty]=k.split(',').map(Number),t=al.find(a=>a.x===tx&&a.y===ty);if(!t)continue;
    const pv=prevAtk(s,e,t,ab,p);
    let b=(pv.lethal?24:0)+(pv.highGround?4:0);
    if(id==='pinning_rivet'&&!pv.lethal&&t.statuses.pinned<=0)b+=t.archetype==='skiff_runner'||t.archetype==='lockwright'?9:4;
    if(id==='anchor_heave'&&pv.displacement)b+=pv.displacement.extraDamage>0?11:(t.statuses.exposed<=0?4:0);
    pick(ps+((pv.hitChance/100)*pv.totalDamage*5.2+b)*agg,{type:'attack',destX:p.x,destY:p.y,cameFrom,abilityId:id,targetId:t.id,preview:pv});
   }
  }
 }
 return best??{type:'wait'};
}

export function refreshEnemyIntents(s){
 const al=s.units.filter(u=>u.alive&&u.faction==='ally');
 for(const u of s.units){
  if(!u.alive||u.faction!=='enemy'||!al.length){u.intent=null;continue;}
  const pl=chooseEnemyAction(s,u);
  if(pl.type==='attack'){
   const t=al.find(a=>a.id===pl.targetId),tag=pl.abilityId==='pinning_rivet'?'Pin ':pl.abilityId==='anchor_heave'?'Heave ':'';
   u.intent=t?{kind:'attack',abilityId:pl.abilityId,abilityName:abBy(pl.abilityId)?.name,targetId:t.id,targetName:t.name,hitChance:pl.preview.hitChance,damage:pl.preview.totalDamage,label:`${tag}${pl.preview.totalDamage} Dmg (${pl.preview.hitChance}%) → ${t.name}`}:null;
  }else if(pl.type==='mortar')u.intent={kind:'mortar',abilityId:pl.abilityId,targetX:pl.targetX,targetY:pl.targetY,label:`${pl.abilityId==='superheated_mortar'?'Overpressure Salvo':'Mortar'} (${pl.targetX},${pl.targetY})`};
  else if(pl.type==='brace')u.intent={kind:'brace',abilityId:pl.abilityId,label:'Pike Brace (+2 Shd · Counter)'};
  else if(pl.type==='toggle_gate')u.intent={kind:'gate',gateId:pl.gateId,label:'Trigger Sluice Gate!'};
  else u.intent={kind:'advance',label:'Advancing for cover'};
 }
}
