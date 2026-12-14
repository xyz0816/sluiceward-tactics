// Main loop, combat/flood/Boss/relic/Skirmish choreography, zero-silent-click UX & HUD bindings.
import * as A from './abilities.js';
import * as AI from './ai.js';
import {sound as sfx} from './audio.js';
import {resolveAttack as resAtk} from './combat.js';
import {spawnParticles as pt} from './fx-renderer.js';
import {renderHud,showBannerToast as showT} from './hud.js';
import {toggleSluiceGate as togGate} from './hydraulics.js';
import {attachInputHandlers as bindIn} from './input.js';
import {MAPS} from './maps.js';
import * as P from './pathfinding.js';
import {chooseRelic} from './relics.js';
import {renderBattlefield as render} from './renderer.js';
import {stageShowcaseShot as stageShot} from './shots.js';
import {generateSkirmishMap as genSk} from './skirmish.js';
import * as S from './state.js';
import * as T from './terrain.js';
import * as U from './units.js';

const C={r:'#b8281c',d:'#a82218',b:'#18589c',w:'#0b5d76',g:'#0c5c68',y:'#ffd257',v:'#52f6ff',c:'#7bf5ff',o:'#ff6e4a',f:'#fffdf7',e:'#e8fcff'};
const FIN='Finish turn or [Z] Undo.',G=id=>document.getElementById(id),on=(id,fn,ev='click')=>G(id)?.addEventListener(ev,fn);
const cv=G('battlefield'),q=new URLSearchParams(location.search),gp=k=>q.get(k);
const sh=gp('shot'),sd=+gp('seed')||7,sk=gp('skirmish'),df=gp('difficulty')==='master'?'master':'standard';
let st=sh?stageShot(sh,sd):sk?S.createBattleState(genSk(+sk||101,df),sd,{difficulty:df,isSkirmish:true,skirmishSeed:+sk||101}):S.createBattleState(0,sd,{difficulty:df});
if(!sh&&!sk)st.showTitle=true;

let tf=null,tT=null,clk=0;
const slp=ms=>new Promise(r=>setTimeout(r,ms));
const fx=o=>st.effects.push({...o,maxTtl:o.ttl});
const tr=(a,b,o)=>fx({kind:'tracer',fromX:a.x,fromY:a.y,toX:b.x,toY:b.y,...o});
const note=(x,y,text,bg,fg=C.f,ttl=1.5)=>fx({kind:'callout',x,y,text,bg,fg,ttl});
const log=(t,c='normal')=>S.addLog(st,t,c);
const cue=(k,m,d)=>{sfx[`play${k}`]();if(m){st.shakeMag=m;st.shakeTime=d;}};
const toast=(t,ms=1300)=>{showT(t);clearTimeout(tT);tT=setTimeout(()=>showT(''),ms);};
const uAt=(x,y)=>st.units.find(u=>u.alive&&u.x===x&&u.y===y);
const cur=()=>S.getActiveUnit(st),byId=id=>S.getUnitById(st,id),ui=()=>renderHud(st,UI),sel=()=>{sfx.playSelect();ui();};
const done=()=>S.evaluateMatchOutcome(st),ov=()=>S.refreshActiveOverlays(st),th=()=>S.refreshTutorialHint(st);
const pop=(x,y,txt,bg,msg,tone='normal',fg=C.f,ttl=1.5)=>{note(x,y,txt,bg,fg,ttl);log(msg,tone);};
const popU=(u,txt,bg,msg,tone,fg,ttl)=>pop(u.x,u.y,txt,bg,msg,tone,fg,ttl);
const pta=(u,col,n,sp)=>pt(st,u.x,u.y,col,n,sp);
const shd=(u,n)=>{u.shield=Math.min(6,u.shield+n);};
const kin=a=>{if(S.grantKineticValveMove(st,a))note(a.x,a.y,'+2 MOVE · KINETIC','#1b6e4a','#e8fff3',1.3);};

async function slide(u,x0,y0,tx,ty,n=9){
 for(let i=1;i<=n;i++){const t=1-(1-i/n)**2;u.renderX=x0+(tx-x0)*t;u.renderY=y0+(ty-y0)*t;await slp(16);}
 u.renderX=tx;u.renderY=ty;
}
function bossPhase(u){
 cue('BossOverpressure',7,.35);pta(u,'#ff6a28',22,62);
 popU(u,'PHASE 2 · OVERPRESSURE!',C.r,`${u.name}: OVERPRESSURE (+4 Shd)! Flood to Shock!`,'miss','#ffe7a0',2);
}
function missFx(a,t,lbl,r,color=C.o){
 const m=r.missInfo;sfx.playMiss(m.causeCode);pta(t,'#ffeb85',10,36);tr(a,t,{color,missed:true,ttl:.8});
 popU(t,m.shortBanner,C.r,`${a.name} ${lbl} vs ${t.name}: ${m.logDetail}`,'miss',C.f,1.7);
}

async function movePath(u,path){
 if(!path||path.length<2)return;
 for(let i=1,n=u.faction==='enemy'?9:7;i<path.length&&u.alive;i++){
  const p=path[i-1],d=path[i];if(d.x!==p.x)u.facing=d.x>p.x?1:-1;
  sfx.playStep();await slide(u,p.x,p.y,d.x,d.y,n);u.x=d.x;u.y=d.y;
  for(const w of st.units.filter(x=>x.alive&&x.faction!==u.faction&&x.statuses.overwatch>0&&T.manhattan(x.x,x.y,u.x,u.y)<=5)){
   if(!u.alive)break;
   w.statuses.overwatch=0;const r=resAtk(st,w,u,A.getAbility(w.abilities[0]),null,true);
   if(r.hit){cue('ComboHit',4,.18);pta(u,C.y,12);tr(w,u,{color:C.y,ttl:.7});popU(u,`OVERWATCH -${r.totalDamage}`,C.b,`${w.name} Overwatch → ${u.name} (-${r.totalDamage})!`,r.killed?'kill':'combo');if(r.bossPhased)bossPhase(u);}
   else missFx(w,u,'Overwatch',r,C.y);
   ui();await slp(170);
  }
 }
}

async function mortars(oid){
 const due=st.mortars.filter(m=>m.ownerId===oid);if(!due.length)return;
 st.mortars=st.mortars.filter(m=>m.ownerId!==oid);
 for(const m of due){
  cue('Hit',6,.25);pt(st,m.x,m.y,'#ff8e38',18,55);
  for(const u of st.units)if(u.alive&&T.manhattan(u.x,u.y,m.x,m.y)<=m.radius){
   U.applyUnitDamage(u,m.damage);popU(u,`MORTAR -${m.damage}`,C.d,`Mortar → ${u.name} (-${m.damage})!`,'miss');
   if(U.checkBossOverpressure(u,st.round))bossPhase(u);
  }
  ui();await slp(180);
 }
}

async function useGate(a,gid){
 const res=togGate(st,gid,a.name,false,a.faction);if(!res)return;
 if(a.faction==='ally')st.tutorialFlags.gate=true;
 cue('SluiceFlood',5.5,.25);fx({kind:'flood_wave',tiles:res.affectedTiles,ttl:.95});
 for(const p of res.affectedTiles.slice(0,6))pt(st,p.x,p.y,C.c,6,36);
 popU(res.gate,`${res.gate.name} ${res.opened?'OPENED!':'SHUT'}`,C.g,`${a.name} ${res.opened?'opened':'shut'} ${res.gate.name}.`,'water',C.e,1.4);
 for(const sw of res.sweepResults){
  const u=byId(sw.unitId),lx=sw.landedX,ly=sw.landedY;if(u)await slide(u,sw.fromX,sw.fromY,lx,ly,10);
  pt(st,sw.toX,sw.toY,sw.thermalShock?C.e:C.c,sw.thermalShock?20:14,52);
  if(sw.thermalShock){sfx.playThermalShock();pop(lx,ly,`THERMAL SHOCK -${sw.damage}!`,C.w,`THERMAL SHOCK → ${sw.unitName} (-${sw.damage})!`,'combo',C.e,1.9);}
  else{const k=sw.outcome==='whirlpool'?'WHIRLPOOL':sw.outcome==='wall_crash'?'CRASH':'SWEPT';pop(lx,ly,`${k} -${sw.damage}`,C.g,`Flood → ${sw.unitName} (-${sw.damage}${sw.killed?' KO':''})!`,sw.killed?'kill':'water',C.f,1.6);}
  if(sw.bossPhased&&u)bossPhase(u);
 }
 kin(a);th();ui();await slp(160);
}

async function useAb(a,abId,tx,ty){
 const ab=A.getAbility(abId);if(!ab)return;
 const end=()=>{a.actionUsedThisTurn=true;if(ab.cooldown>0)a.cooldowns[ab.id]=ab.cooldown+1;};
 const self=(txt,bg,msg,tone='water',fg)=>{sfx.playSelect();popU(a,txt,bg,msg,tone,fg);end();};
 if(ab.kind==='self'){a.statuses.overwatch=1;return self('OVERWATCH',C.b,`${a.name}: Overwatch.`,'combo');}
 if(ab.kind==='self_brace'){shd(a,ab.shieldGain??2);a.statuses.braced=2;a.statuses.counter=1;return self('PIKE BRACE +2','#8a3220',`${a.name}: Pike Brace.`,'normal','#fff7e6');}
 if(ab.kind==='gate_or_self'){shd(a,ab.shieldGain??0);a.statuses.braced=1;const t=T.getTile(st.grid,tx,ty);if(t?.gateId){await useGate(a,t.gateId);return end();}return self(`+${ab.shieldGain} SHIELD`,'#0e7a82',`${a.name} braced.`);}
 if(ab.kind==='ground'){
  sfx.playSteamCloud();
  for(const[dx,dy]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const cx=tx+dx,cy=ty+dy;if(T.getTile(st.grid,cx,cy)?.passable){st.steamClouds=st.steamClouds.filter(c=>c.x!==cx||c.y!==cy);st.steamClouds.push({x:cx,y:cy,turns:2});pt(st,cx,cy,'#d9f8ff',6,26);}}
  pop(tx,ty,'STEAM CLOUD (-35%)','#13576b',`${a.name}: Steam Cloud.`,'water',C.e);return end();
 }
 if(ab.kind==='mortar'){st.mortars.push({x:tx,y:ty,radius:ab.radius,damage:ab.damage,ownerId:a.id});sfx.playHit();pt(st,tx,ty,'#ff8e38',12,34);pop(tx,ty,ab.id==='superheated_mortar'?'OVERPRESSURE SALVO!':'MORTAR LOCKED',C.d,`${a.name}: ${ab.name} (${tx},${ty})!`,'miss');return end();}
 const t=T.getTile(st.grid,tx,ty);if(t?.gateId&&ab.canToggleGate){await useGate(a,t.gateId);return end();}
 const tgt=uAt(tx,ty);if(!tgt||tgt.faction===a.faction)return;
 if(a.faction==='ally')st.tutorialFlags.attacked=true;
 if(ab.kind==='vault_attack'){const l=P.findVaultLandingTile(st,a,tgt);if(l){await slide(a,a.x,a.y,l.x,l.y,9);a.x=l.x;a.y=l.y;}}
 a.lungeX=Math.sign(tgt.x-a.x)*9;a.lungeY=Math.sign(tgt.y-a.y)*5;await slp(70);a.lungeX=a.lungeY=0;

 const r=resAtk(st,a,tgt,ab,null,false);
 if(!r.hit)missFx(a,tgt,ab.name,r);
 else{
  const pv=r.preview,ch=ab.conductiveChain&&pv.conductive.active,dp=r.displacementOutcome,cb=pv.tethered||pv.flanked||r.thermalShocked||(dp?.extraDamage??0)>0;
  cue(...(r.thermalShocked?['ThermalShock',6,.25]:ch?['VoltChain',5.5,.22]:cb?['ComboHit',4.5,.2]:['Hit',3,.14]));
  pta(tgt,ch||r.thermalShocked?C.v:C.y,14,46);tr(a,tgt,{style:ab.conductiveChain||ab.id==='copper_arc'?'volt':'shot',color:a.faction==='ally'?C.y:C.o,ttl:.65});
  if(dp)await slide(tgt,dp.fromX,dp.fromY,dp.landedX,dp.landedY,9);
  note(tgt.x,tgt.y,r.thermalShocked?`THERMAL SHOCK -${r.totalDamage}!`:r.killed?`-${r.totalDamage} KO!`:cb?`COMBO -${r.totalDamage}`:`-${r.totalDamage} HP`,r.killed?C.b:r.thermalShocked?C.w:C.r,C.f,1.6);
  for(const c of r.chainHits){pta(c,C.v,10,38);tr(tgt,c,{style:'volt',ttl:.85});note(c.x,c.y,`⚡ CHAIN -${c.damage}`,C.w,C.e,1.6);if(c.bossPhased){const bu=byId(c.unitId);if(bu)bossPhase(bu);}}
  for(const w of r.wetSplashTiles)pta(w,C.c,5,24);
  if(r.counterDamage)popU(a,`COUNTER -${r.counterDamage}`,C.d,`${tgt.name} countered ${a.name} (-${r.counterDamage})!`,'miss');
  if(r.bossPhased)bossPhase(tgt);
  if(r.killed||r.chainHits.some(c=>c.killed))kin(a);
  const ns=[pv.highGround&&'High',pv.flanked&&'Flank',pv.tethered&&'Tether',r.thermalShocked&&'Shock',ch&&`Chain x${r.chainHits.length+1}`].filter(Boolean);
  log(`${a.name} ${ab.name} → ${tgt.name} (-${r.totalDamage}${ns.length?` [${ns.join(',')}]`:''})${r.killed?' KO!':''}`,r.killed?'kill':ns.length?'combo':'normal');
 }
 th();ui();await slp(160);end();
}

async function endTurn(){
 const a=cur();if(a)a.actedThisRound=true;st.undoSnapshot=null;
 if(done()){if(st.outcome==='victory')sfx.playVictory();ui();return;}
 const nx=S.advanceToNextReadyUnit(st);ui();if(!nx)return;
 if(nx.faction==='enemy')await aiTurn(nx);else{sfx.playTurnChime(true);toast(`${nx.name} (${nx.className})`,1000);}
}

async function aiTurn(e){
 st.busy=true;ui();await mortars(e.id);
 if(done()){st.busy=false;ui();return;}
 if(!e.alive){st.busy=false;return endTurn();}
 toast(`${e.name} Acting…`,600);await slp(120);
 const pl=AI.chooseEnemyAction(st,e),mv=pl.destX!==undefined&&(pl.destX!==e.x||pl.destY!==e.y);
 if(mv)await movePath(e,P.findShortestPath(pl.cameFrom,e.x,e.y,pl.destX,pl.destY));
 let sum=mv?`${e.name} moved (${e.x},${e.y}).`:`${e.name} held.`;
 if(e.alive&&!done()){
  if(pl.type==='toggle_gate'){await useGate(e,pl.gateId);sum=`${e.name} opened Sluice!`;}
  else if(pl.type==='brace'){await useAb(e,pl.abilityId,e.x,e.y);sum=`${e.name}: Pike Brace.`;}
  else if(pl.type==='attack'){const t=byId(pl.targetId);if(t?.alive){await useAb(e,pl.abilityId,t.x,t.y);sum=st.combatLog[0]?.text??sum;}}
  else if(pl.type==='mortar'){await useAb(e,pl.abilityId,pl.targetX,pl.targetY);sum=`${e.name} mortar (${pl.targetX},${pl.targetY})!`;}
  else if(mv)popU(e,'REPOSITION','#463338',sum,'normal','#f8d8c8',1.1);
 }
 st.lastTurnSummary=sum;AI.refreshEnemyIntents(st);st.busy=false;await endTurn();
}

function reject(a,x,y,u){
 const t=T.getTile(st.grid,x,y),ab=A.getAbility(st.selectedAbilityId);
 if(t?.gateId)return toast(a.abilities.some(i=>A.getAbility(i)?.canToggleGate)?(a.actionUsedThisTurn?'Acted.':'Move closer to Gate!'):'Maren/Vesper toggle Gates.');
 if(u?.faction==='enemy'&&ab){
  const cd=a.cooldowns[ab.id]??0,d=T.manhattan(a.x,a.y,x,y),mr=P.getEffectiveMaxRange(st,a,ab,a);
  return toast(a.actionUsedThisTurn?'Acted — [E] End.':cd>0?`${ab.name} CD (${cd}t).`:d<ab.minRange||d>mr?`Range ${d}/${ab.minRange}-${mr}t.`:ab.requiresLos&&!P.checkLineOfSight(st.grid,a.x,a.y,x,y)?'LOS blocked!':'No landing tile!');
 }
 if(u?.faction==='ally'&&u.id!==a.id)return toast(a.movedThisTurn||a.actionUsedThisTurn?FIN:`${u.name} acts after foe.`);
 toast(t&&!t.passable?`${t.name}: blocked.`:a.movedThisTurn?'Moved — skill [1-3] or [Z].':`Out of move (${a.moveRemaining??a.move}).`);
}

async function post(a,win){
 st.busy=false;ov();AI.refreshEnemyIntents(st);th();
 if(done()){if(win&&st.outcome==='victory')sfx.playVictory();ui();return;}
 if(a.movedThisTurn&&a.actionUsedThisTurn)await endTurn();else ui();
}

async function tap(x,y){
 const a=cur();if(!a||a.faction!=='ally'||st.busy||st.outcome)return;
 const k=`${x},${y}`,u=uAt(x,y),t=T.getTile(st.grid,x,y);
 if(u?.faction==='ally'&&u.id!==a.id&&S.switchReadyAlly(st,u.id))return sel();
 if(!a.actionUsedThisTurn&&t?.gateId&&!st.validTargets.has(k)){
  const id=a.abilities.find(i=>{const ab=A.getAbility(i);return ab?.canToggleGate&&A.isAbilityReady(a,i)&&P.computeAbilityTargets(st,a,ab,a).validTargets.has(k);});
  if(id){st.selectedAbilityId=id;ov();}
 }
 if(!a.actionUsedThisTurn&&st.validTargets.has(k)){st.busy=true;await useAb(a,st.selectedAbilityId,x,y);return post(a,true);}
 if(!a.movedThisTurn&&st.reachableMap.has(k)){
  st.busy=true;S.saveUndoMove(st,a);const cost=st.reachableMap.get(k)?.cost??0;
  await movePath(a,P.findShortestPath(st.cameFromMap,a.x,a.y,x,y));
  a.moveRemaining=Math.max(0,(a.moveRemaining??a.move)-cost);a.movedThisTurn=true;st.tutorialFlags.moved=true;return post(a,false);
 }
 reject(a,x,y,u);
}

const boot=(src,seed,opts,title=false)=>{st=S.createBattleState(src,seed,opts);st.showTitle=title;ui();if(!title)toast(`${st.mapName} — ${cur()?.name??''}`,1100);};
const stage=(i,t=false,keep=false)=>boot(i,sd,{relics:keep?[...st.relics]:[],difficulty:st.difficulty},t);
const skirm=(seed=null)=>{const ns=+seed||(st.skirmishSeed?st.skirmishSeed+17:101);boot(genSk(ns,st.difficulty),ns,{relics:[...st.relics],difficulty:st.difficulty,isSkirmish:true,skirmishSeed:ns});};

const UI={
 onHoverChanged:ui,onTileActivate:tap,
 onSelectUnitChip:id=>{
  if(S.switchReadyAlly(st,id))return sel();
  const u=byId(id),a=cur();if(!u?.alive)return;
  st.cursorTile=st.hoverTile={x:u.x,y:u.y};S.updateHoverGate(st);ui();
  toast(u.id===a?.id?`${u.name} active.`:u.faction==='enemy'?`${u.name}: ${u.intent?.label??'Ready'}`:a?.movedThisTurn||a?.actionUsedThisTurn?FIN:u.actedThisRound?`${u.name} acted.`:`${u.name} acts after foe.`);
 },
 onSelectAbility:id=>{const a=cur();if(!a||a.faction!=='ally'||st.busy)return;st.selectedAbilityId=id;sfx.playSelect();ov();if(A.getAbility(id)?.targetType==='self'&&!a.actionUsedThisTurn)return tap(a.x,a.y);ui();},
 onChooseRelic:id=>{const p=chooseRelic(st,id);if(!p)return;sfx.playRelicPick();log(`Relic: ${p.name}`,'combo');toast(`Relic: ${p.name}`,1200);ui();},
 onHoverGatePill:gid=>{const g=gid?st.gates.find(x=>x.id===gid):null;st.hoverTile=g?{x:g.x,y:g.y}:null;S.updateHoverGate(st);ui();},
 onToggleGuide:()=>G('guide-overlay')?.classList.toggle('hidden'),
 onToggleAudio:()=>{const el=G('btn-audio');if(el)el.textContent=sfx.toggle()?'Audio':'Muted';},
 onToggleThreat:()=>{st.showThreat=!st.showThreat;ui();},
 onCycleAlly:()=>{if(S.switchReadyAlly(st))sel();else toast(S.getContiguousReadyAllies(st).length<=1?'No contiguous ally ready.':FIN);},
 onUndoMove:()=>{if(S.undoLastMove(st))sel();},
 onRestart:()=>(st.isSkirmish?skirm(st.skirmishSeed):stage(st.stageIndex,false,st.stageIndex>0)),
 onEndUnitTurn:()=>{if(!st.busy&&!st.outcome)endTurn();},
 onStartCampaign:()=>{st.showTitle=false;sfx.playTurnChime(true);ui();toast(`${st.mapName} — Deployed`,1100);},
 onCancelOrUndo:()=>{const gd=G('guide-overlay');if(gd&&!gd.classList.contains('hidden'))return gd.classList.add('hidden');const a=cur();if(a&&st.selectedAbilityId!==a.abilities[0]){st.selectedAbilityId=a.abilities[0];ov();ui();}else UI.onUndoMove();},
};

for(const p of'threat:ToggleThreat,audio:ToggleAudio,help:ToggleGuide,close-guide:ToggleGuide,restart:Restart,undo:UndoMove,cycle:CycleAlly,end-turn:EndUnitTurn,start-campaign:StartCampaign,result-replay:Restart'.split(',')){const[id,k]=p.split(':');on(`btn-${id}`,UI[`on${k}`]);}
on('btn-dismiss-hint',()=>{S.dismissTutorialHint(st);ui();});
on('btn-start-skirmish',()=>skirm());
on('btn-difficulty',()=>{st.difficulty=st.difficulty==='standard'?'master':'standard';st.isSkirmish?skirm(st.skirmishSeed):stage(Math.max(0,st.stageIndex),st.showTitle,st.stageIndex>0);});
on('btn-result-next',()=>{if(st.relicDraft&&!st.relicDraft.chosenId&&st.relicDraft.options[0])chooseRelic(st,st.relicDraft.options[0].id);if(st.isSkirmish)skirm((st.skirmishSeed??101)+17);else if(st.stageIndex+1<MAPS.length)stage(st.stageIndex+1,false,true);});
on('stage-select',e=>(e.target.value==='skirmish'?skirm():stage(+e.target.value)),'change');
bindIn(cv,()=>st,()=>tf,UI);

let lt=performance.now();
(function tick(now){
 const dt=Math.min(.05,(now-lt)/1000);lt=now;clk+=dt;
 if(st.shakeTime>0)st.shakeTime=Math.max(0,st.shakeTime-dt);
 for(const u of st.units)if(u.flashTimer>0)u.flashTimer=Math.max(0,u.flashTimer-dt);
 st.effects=st.effects.filter(e=>e.sticky||(e.ttl-=dt)>0);
 tf=render(cv,st,clk,dt);requestAnimationFrame(tick);
})(lt);
ui();
