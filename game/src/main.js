import * as A from './abilities.js';
import * as AI from './ai.js';
import { sound as sfx } from './audio.js';
import { resolveAttack } from './combat.js';
import { renderHud, showBannerToast as showT } from './hud.js';
import { toggleSluiceGateAndFlood as togGate } from './hydraulics.js';
import { attachTacticalInputHandlers as bindIn } from './input.js';
import { MAPS } from './maps.js';
import * as P from './pathfinding.js';
import { draftHydraulicRelic as pickRelic } from './relics.js';
import { createSceneController } from './scene-3d.js';
import { stageShowcaseShot } from './shots.js';
import { generateHarborSkirmish as genSk } from './skirmish.js';
import * as S from './state.js';
import { renderTacticalOverlay } from './tactical-overlay.js';
import * as T from './terrain.js';
import * as U from './units.js';
import { spawnParticles as pt } from './water-fx-3d.js';

export function startSluicewardApp() { return bootstrapSluiceward3D(); }
export async function executeUnitMoveAndAction(tileX, tileY) { return handleTile(tileX, tileY); }

let st,sc,tT,UI,clk=0;
const C={w:'#fffdf7',i:'#e8fcff',r:'#b8281c',m:'#a82218',s:'#0c5c68',b:'#18589c',y:'#ffd257',a:'#7bf5ff',e:'#52f6ff',p:'#ff6e4a'};
const $=id=>document.getElementById(id),on=(id,fn,ev='click')=>$(id)?.addEventListener(ev,fn),slp=ms=>new Promise(r=>setTimeout(r,ms));
const uAt=(x,y)=>st.units.find(u=>u.alive&&u.x===x&&u.y===y),cur=()=>S.getActiveUnit(st),byId=id=>S.getUnitById(st,id),isE=u=>u.faction==='enemy',gAb=A.getAbility;
const ui=()=>renderHud(st,UI),sel=()=>{sfx.playSelect();ui();},done=()=>S.evaluateMatchOutcome(st),ov=()=>S.refreshActiveOverlays(st),th=()=>S.refreshTutorialHint(st);
const fx=o=>st.effects.push({...o,maxTtl:o.ttl}),tr=(a,b,o)=>fx({kind:'tracer',fromX:a.x,fromY:a.y,toX:b.x,toY:b.y,...o});
const note=(x,y,text,bg,fg=C.w,ttl=1.5)=>fx({kind:'callout',x,y,text,bg,fg,ttl}),ptU=(u,c,n,s)=>pt(st,u.x,u.y,c,n,s);
const cue=(k,m,d)=>{sfx[`play${k}`]();m&&(st.shakeMag=m,st.shakeTime=d);};
const toast=(t,ms=1200)=>{showT(t);clearTimeout(tT);tT=setTimeout(()=>showT(''),ms);};
const pop=(x,y,t,bg,m=t,tn='normal',fg=C.w,ttl=1.5)=>{note(x,y,t,bg,fg,ttl);S.addLog(st,m,tn);};
const tagU=(u,t,bg,tn='normal',fg=C.w,ttl=1.5)=>pop(u.x,u.y,t,bg,`${u.name}: ${t}`,tn,fg,ttl);
const kin=a=>S.grantKineticValveMove(st,a)&&note(a.x,a.y,'+2 MOVE','#1b6e4a','#e8fff3',1.3);
const D5=[[0,0],[1,0],[-1,0],[0,1],[0,-1]],FIN='End turn or [Z] Undo.';

function bootstrapSluiceward3D(){
 const cv=$('battlefield-3d'),ovCv=$('tactical-overlay'),q=new URLSearchParams(location.search);
 const sh=q.get('shot'),sd=+q.get('seed')||7,sk=q.get('skirmish'),df=q.get('difficulty')==='master'?'master':'standard';
 st=sh?stageShowcaseShot(sh,sd):sk?S.createBattleState(genSk(+sk||101,df),sd,{difficulty:df,isSkirmish:true,skirmishSeed:+sk||101}):S.createBattleState(0,sd,{difficulty:df});
 st.showTitle=!sh&&!sk;sc=createSceneController(cv,st);bindControls(cv,sd);addEventListener('resize',()=>sc.resize());
 let lt=performance.now();
 (function tick(now){
  const dt=Math.min(.05,(now-lt)/1e3);lt=now;clk+=dt;st.shakeTime=Math.max(0,st.shakeTime-dt);
  for(const u of st.units)u.flashTimer>0&&(u.flashTimer=Math.max(0,u.flashTimer-dt));
  st.effects=st.effects.filter(e=>e.sticky||(e.ttl-=dt)>0);
  sc.renderFrame(st,clk,dt);ovCv&&renderTacticalOverlay(ovCv,st,sc,clk);requestAnimationFrame(tick);
 })(lt);
 ui();
}

async function slide(u,x0,y0,tx,ty,n=9){for(let i=1;i<=n;i++){const t=1-(1-i/n)**2;u.renderX=x0+(tx-x0)*t;u.renderY=y0+(ty-y0)*t;await slp(16);}u.renderX=tx;u.renderY=ty;}
const bossP=u=>{cue('BossOverpressure',7,.35);ptU(u,'#ff6a28',22,62);tagU(u,'OVERPRESSURE!',C.r,'miss','#ffe7a0',2);};
const missFx=(a,t,l,r,col=C.p)=>{const m=r.missInfo;sfx.playMiss(m.causeCode);ptU(t,'#ffeb85',10,36);tr(a,t,{color:col,missed:true,ttl:.9});pop(t.x,t.y,m.shortBanner,C.r,`${a.name} ${l} → ${t.name}: ${m.logDetail}`,'miss',C.w,1.8);};

async function movePath(u,path){
 if(!path||path.length<2)return;
 for(let i=1,n=isE(u)?9:7;i<path.length&&u.alive;i++){
  const p=path[i-1],d=path[i];d.x!==p.x&&(u.facing=d.x>p.x?1:-1);
  sfx.playStep();await slide(u,p.x,p.y,d.x,d.y,n);u.x=d.x;u.y=d.y;
  for(const w of st.units)if(w.alive&&w.faction!==u.faction&&w.statuses.overwatch>0&&T.manhattan(w.x,w.y,u.x,u.y)<=5){
   if(!u.alive)break;w.statuses.overwatch=0;const r=resolveAttack(st,w,u,gAb(w.abilities[0]),null,true);
   if(r.hit){cue('ComboHit',4,.18);ptU(u,C.y,12,42);tr(w,u,{color:C.y,ttl:.7});tagU(u,`OVERWATCH -${r.totalDamage}`,C.b,r.killed?'kill':'combo');r.bossPhased&&bossP(u);}
   else missFx(w,u,'Overwatch',r,C.y);ui();await slp(160);
  }
 }
}
async function mortars(oid){
 const due=st.mortars.filter(m=>m.ownerId===oid);if(!due.length)return;
 st.mortars=st.mortars.filter(m=>m.ownerId!==oid);
 for(const m of due){
  cue('Hit',6,.25);ptU(m,'#ff8e38',18,55);
  for(const u of st.units)if(u.alive&&T.manhattan(u.x,u.y,m.x,m.y)<=m.radius){U.applyUnitDamage(u,m.damage);tagU(u,`MORTAR -${m.damage}`,C.m,'miss');U.checkBossOverpressure(u,st.round)&&bossP(u);}
  ui();await slp(170);
 }
}
async function useGate(a,gid){
 const res=togGate(st,gid,a.name,false,a.faction);if(!res)return;
 const{gate:g,opened:op,affectedTiles:af,sweepResults:sws}=res;
 !isE(a)&&(st.tutorialFlags.gate=true);
 cue('SluiceFlood',5.5,.25);fx({kind:'flood_wave',tiles:af,ttl:.95});
 for(const c of af.slice(0,6))ptU(c,C.a,6,36);
 pop(g.x,g.y,`${g.name} ${op?'OPENED!':'SHUT'}`,C.s,`${a.name} ${op?'opened':'shut'} ${g.name}`,'water',C.i,1.4);
 for(const w of sws){
  const u=byId(w.unitId),{fromX,fromY,toX,toY,landedX:lx,landedY:ly,damage:d,outcome:oc,killed:ko,thermalShock:ts,unitName:un}=w;
  u&&await slide(u,fromX,fromY,lx,ly,10);pt(st,toX,toY,ts?C.i:C.a,ts?20:14,52);
  ts?(sfx.playThermalShock(),pop(lx,ly,`THERMAL SHOCK -${d}!`,C.s,`SHOCK → ${un} -${d}`,'combo',C.i,1.9)):pop(lx,ly,`${oc==='whirlpool'?'WHIRLPOOL':oc==='wall_crash'?'CRASH':'SWEPT'} -${d}`,C.s,`Flood → ${un} -${d}${ko?' KO':''}`,ko?'kill':'water',C.w,1.6);
  w.bossPhased&&u&&bossP(u);
 }
 kin(a);th();ui();await slp(150);
}
async function useAb(a,abId,tx,ty){
 const ab=gAb(abId);if(!ab)return;
 const{kind,id,name:abN,shieldGain:sh=0}=ab,t=T.getTile(st.grid,tx,ty),al=!isE(a);
 const fin=()=>{a.actionUsedThisTurn=true;ab.cooldown>0&&(a.cooldowns[id]=ab.cooldown+1);};
 const self=(x,bg,tn='water',fg)=>{sfx.playSelect();tagU(a,x,bg,tn,fg);fin();};
 if(kind==='self')return a.statuses.overwatch=1,self('OVERWATCH',C.b,'combo');
 if(kind==='self_brace')return a.shield=Math.min(6,a.shield+(sh||2)),a.statuses.braced=2,a.statuses.counter=1,self('PIKE BRACE +2','#8a3220','normal','#fff7e6');
 if(kind==='gate_or_self'){a.shield=Math.min(6,a.shield+sh);a.statuses.braced=1;if(!t?.gateId)return self(`+${sh} SHIELD`,'#0e7a82');}
 if(kind==='ground'){
  sfx.playSteamCloud();
  for(const[dx,dy]of D5){const cx=tx+dx,cy=ty+dy;if(T.getTile(st.grid,cx,cy)?.passable){st.steamClouds=st.steamClouds.filter(c=>c.x!==cx||c.y!==cy);st.steamClouds.push({x:cx,y:cy,turns:2});pt(st,cx,cy,'#d9f8ff',6,26);}}
  return pop(tx,ty,'STEAM (-35%)','#13576b',`${a.name}: Steam Cloud`,'water',C.i),fin();
 }
 if(kind==='mortar')return st.mortars.push({x:tx,y:ty,radius:ab.radius,damage:ab.damage,ownerId:a.id}),sfx.playHit(),pt(st,tx,ty,'#ff8e38',12,34),pop(tx,ty,id==='superheated_mortar'?'OVERPRESSURE!':'MORTAR LOCKED',C.m,`${a.name}: ${abN} (${tx},${ty})`,'miss'),fin();
 if(t?.gateId&&ab.canToggleGate)return await useGate(a,t.gateId),fin();
 const tgt=uAt(tx,ty);if(!tgt||tgt.faction===a.faction)return;
 al&&(st.tutorialFlags.attacked=true);
 if(kind==='vault_attack'){const l=P.findVaultLandingTile(st,a,tgt);if(l){await slide(a,a.x,a.y,l.x,l.y,9);a.x=l.x;a.y=l.y;}}
 a.lungeX=Math.sign(tgt.x-a.x)*.22;a.lungeY=Math.sign(tgt.y-a.y)*.22;await slp(70);a.lungeX=a.lungeY=0;
 const r=resolveAttack(st,a,tgt,ab,null,false);
 if(!r.hit)missFx(a,tgt,abN,r);
 else{
  const{preview:pv,displacementOutcome:dp,thermalShocked:ts,killed:ko,totalDamage:td,chainHits:chs,wetSplashTiles:ws,counterDamage:cd,bossPhased:bp}=r;
  const ch=ab.conductiveChain&&pv.conductive.active,cb=pv.tethered||pv.flanked||ts||(dp?.extraDamage??0)>0;
  cue(...(ts?['ThermalShock',6,.25]:ch?['VoltChain',5.5,.22]:cb?['ComboHit',4.5,.2]:['Hit',3,.14]));
  ptU(tgt,ch||ts?C.e:C.y,14,46);tr(a,tgt,{style:ab.conductiveChain||id==='copper_arc'?'volt':'shot',color:al?C.y:C.p,ttl:.65});
  dp&&await slide(tgt,dp.fromX,dp.fromY,dp.landedX,dp.landedY,9);
  note(tgt.x,tgt.y,ts?`THERMAL SHOCK -${td}!`:ko?`-${td} KO!`:cb?`COMBO -${td}`:`-${td} HP`,ko?C.b:ts?C.s:C.r,C.w,1.6);
  for(const c of chs){ptU(c,C.e,10,38);tr(tgt,c,{style:'volt',ttl:.85});note(c.x,c.y,`⚡ CHAIN -${c.damage}`,C.s,C.i,1.6);const bu=c.bossPhased&&byId(c.unitId);bu&&bossP(bu);}
  for(const w of ws)ptU(w,C.a,5,24);
  cd&&tagU(a,`COUNTER -${cd}`,C.m,'miss');bp&&bossP(tgt);(ko||chs.some(c=>c.killed))&&kin(a);
  const ns=[pv.highGround&&'High',pv.flanked&&'Flank',pv.tethered&&'Tether',ts&&'Shock',ch&&`Chain x${chs.length+1}`].filter(Boolean);
  S.addLog(st,`${a.name} → ${tgt.name} -${td}${ns.length?` [${ns}]`:''}${ko?' KO!':''}`,ko?'kill':ns.length?'combo':'normal');
 }
 th();ui();await slp(150);fin();
}
async function endTurn(){
 const a=cur();a&&(a.actedThisRound=true);st.undoSnapshot=st.moveAttackPreview=null;
 if(done()){st.outcome==='victory'&&sfx.playVictory();return ui();}
 const nx=S.advanceToNextReadyUnit(st);ui();if(!nx)return;
 isE(nx)?await aiTurn(nx):(sfx.playTurnChime(true),toast(`${nx.name} (${nx.className})`,950));
}
async function aiTurn(e){
 st.busy=true;ui();await mortars(e.id);if(done()){st.busy=false;return ui();}if(!e.alive){st.busy=false;return endTurn();}
 toast(`${e.name} Acting…`,550);await slp(110);
 const pl=AI.evaluateEnemyTacticalTurn(st,e),{type:ty,destX:dx,destY:dy,abilityId:aid}=pl,mv=dx!==undefined&&(dx!==e.x||dy!==e.y);
 mv&&await movePath(e,P.findShortestPath(pl.cameFrom,e.x,e.y,dx,dy));
 if(e.alive&&!done()){
  if(ty==='toggle_gate')await useGate(e,pl.gateId);
  else if(ty==='brace')await useAb(e,aid,e.x,e.y);
  else if(ty==='attack'){const t=byId(pl.targetId);t?.alive&&await useAb(e,aid,t.x,t.y);}
  else if(ty==='mortar')await useAb(e,aid,pl.targetX,pl.targetY);
  else if(mv)tagU(e,'REPOSITION','#463338','normal','#f8d8c8',1.1);
 }
 st.lastTurnSummary=st.combatLog[0]?.text??`${e.name} held.`;AI.refreshEnemyIntents(st);st.busy=false;await endTurn();
}
async function doMove(a,path,cost){S.saveUndoMove(st,a);st.moveAttackPreview=null;await movePath(a,path);a.moveRemaining=Math.max(0,a.moveRemaining-cost);a.movedThisTurn=true;st.tutorialFlags.moved=true;}
async function post(a,win){st.busy=false;ov();AI.refreshEnemyIntents(st);th();if(done()){win&&st.outcome==='victory'&&sfx.playVictory();return ui();}a.movedThisTurn&&a.actionUsedThisTurn?await endTurn():ui();}

async function handleTile(x,y){
 const a=cur();if(!a||isE(a)||st.busy||st.outcome)return;
 const k=`${x},${y}`,u=uAt(x,y),t=T.getTile(st.grid,x,y),{reachableMap:rm,moveAttackPreview:mp,cameFromMap:cf}=st,act=a.actionUsedThisTurn,mv=a.movedThisTurn;
 if(u&&!isE(u)&&u.id!==a.id&&S.switchReadyAlly(st,u.id))return sel();
 if(!act&&t?.gateId&&!st.validTargets.has(k)){const id=S.findGateSkill(st,a,k);id&&(st.selectedAbilityId=id,ov());}
 const run=async(fn,win)=>{st.busy=true;await fn();return post(a,win);};
 if(!act&&st.validTargets.has(k))return run(()=>(st.moveAttackPreview=null,useAb(a,st.selectedAbilityId,x,y)),true);
 if(mp?.isMoveAndStrike&&u?.id===mp.targetId&&!mv&&!act)return run(async()=>{await doMove(a,mp.path,rm.get(`${mp.moveTile.x},${mp.moveTile.y}`)?.cost??1);a.alive&&u.alive&&await useAb(a,mp.abilityId,u.x,u.y);},true);
 if(!mv&&rm.has(k))return run(()=>doMove(a,P.findShortestPath(cf,a.x,a.y,x,y),rm.get(k)?.cost??0),false);
 const ab=gAb(st.selectedAbilityId),cd=ab?a.cooldowns[ab.id]??0:0;
 toast(t?.gateId?(a.abilities.some(i=>gAb(i)?.canToggleGate)?(act?'Acted.':'Move closer!'):'Maren/Vesper only.'):u&&isE(u)?(act?'Acted — [Space] End.':cd?`${ab.name} CD ${cd}t`:'Out of range/LOS!'):u&&!isE(u)?(mv||act?FIN:'After foe.'):t&&!t.passable?`${t.name} blocked.`:mv?'Moved — [1-3]/[Z].':'Out of move.');
}

function bindControls(cv,sd){
 const go=(src,s0,ex,t=false)=>{st=S.createBattleState(src,s0,{difficulty:st.difficulty,...ex});st.showTitle=t;sc?.syncMap(st);ui();t||toast(`${st.mapName} — ${cur()?.name??''}`,1050);};
 const stage=(i,t=false,keep=false)=>go(i,sd,{relics:keep?[...st.relics]:[]},t);
 const skirm=seed=>{const ns=+seed||(st.skirmishSeed||84)+17;go(genSk(ns,st.difficulty),ns,{relics:[...st.relics],isSkirmish:true,skirmishSeed:ns});};
 UI={
  hover:ui,tap:handleTile,rot:d=>{S.rotateCameraStep(st,d);sfx.playSelect();},zoom:d=>S.adjustCameraZoom(st,d),
  guide:()=>$('guide-overlay')?.classList.toggle('hidden'),
  audio:()=>{const e=$('btn-audio');e&&(e.textContent=sfx.toggle()?'Audio':'Muted');},
  threat:()=>{st.showThreat=!st.showThreat;ui();},
  cycle:()=>S.switchReadyAlly(st)?sel():toast(S.getContiguousReadyAllies(st).length<=1?'No ready ally.':FIN),
  undo:()=>S.undoLastMove(st)&&sel(),
  reset:()=>st.isSkirmish?skirm():stage(Math.max(0,st.stageIndex),false,st.stageIndex>0),
  end:()=>!st.busy&&!st.outcome&&endTurn(),
  start:()=>{st.showTitle=false;sfx.playTurnChime(true);ui();toast(`${st.mapName} — Deployed`,1050);},
  cancel:()=>{const g=$('guide-overlay');if(g&&!g.classList.contains('hidden'))return g.classList.add('hidden');const a=cur();a&&st.selectedAbilityId!==a.abilities[0]?(st.selectedAbilityId=a.abilities[0],ov(),ui()):UI.undo();},
  onSelectUnitChip:id=>{if(S.switchReadyAlly(st,id))return sel();const u=byId(id),a=cur();if(!u?.alive)return;st.cursorTile=st.hoverTile={x:u.x,y:u.y};S.updateHoverGate(st);S.updateMoveAttackPreview(st);ui();toast(`${u.name}: ${isE(u)?(u.intent?.label??'Ready'):u.id===a?.id?'Active':a?.movedThisTurn||a?.actionUsedThisTurn?FIN:u.actedThisRound?'Acted':'After foe'}`);},
  onSelectAbility:id=>{const a=cur();if(!a||isE(a)||st.busy)return;st.selectedAbilityId=id;sfx.playSelect();ov();gAb(id)?.targetType==='self'&&!a.actionUsedThisTurn?handleTile(a.x,a.y):ui();},
  onChooseRelic:id=>{const p=pickRelic(st,id);if(!p)return;sfx.playRelicPick();S.addLog(st,`Relic: ${p.name}`,'combo');toast(`Relic: ${p.name}`,1100);ui();},
  onHoverGatePill:gid=>{const g=gid&&st.gates.find(x=>x.id===gid);st.hoverTile=g?{x:g.x,y:g.y}:null;S.updateHoverGate(st);ui();},
 };
 for(const p of'threat,audio,help:guide,close-guide:guide,restart:reset,undo,cycle,end-turn:end,start-campaign:start,result-replay:reset'.split(',')){const[id,k=id]=p.split(':');on(`btn-${id}`,UI[k]);}
 on('btn-camera-left',()=>UI.rot(-1));on('btn-camera-right',()=>UI.rot(1));
 on('btn-dismiss-hint',()=>{S.dismissTutorialHint(st);ui();});on('btn-start-skirmish',()=>skirm());
 on('btn-difficulty',()=>{const t=st.showTitle;st.difficulty=st.difficulty==='standard'?'master':'standard';st.isSkirmish?skirm(st.skirmishSeed):stage(Math.max(0,st.stageIndex),t,st.stageIndex>0);});
 on('btn-result-next',()=>{const d=st.relicDraft;d&&!d.chosenId&&d.options[0]&&pickRelic(st,d.options[0].id);st.isSkirmish?skirm():st.stageIndex+1<MAPS.length&&stage(st.stageIndex+1,false,true);});
 on('stage-select',e=>e.target.value==='skirmish'?skirm():stage(+e.target.value),'change');
 bindIn(cv,()=>st,()=>sc,UI);
}

if(typeof document!=='undefined')startSluicewardApp();
