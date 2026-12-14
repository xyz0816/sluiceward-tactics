import * as A from './abilities.js';
import { refreshEnemyIntents as refAI } from './ai.js';
import { previewMoveAndAttack as prevAtk } from './combat.js';
import { COMBAT_RULES as R, createRng } from './config.js';
import { initializeHydraulics as initH, previewGateToggle as prevGate } from './hydraulics.js';
import { getCampaignStageConfig as getMap } from './maps.js';
import * as P from './pathfinding.js';
import { buildRelicDraft, hasRelic } from './relics.js';
import * as T from './terrain.js';
import { checkBossOverpressure as chkBoss, createTacticalUnit as mkU } from './units.js';

export function createBattleState(stageOrMap = 0, seed = 7, options = {}) { return initState(stageOrMap, seed, options); }
export function updateMoveAttackPreview(state) { return computeMovePreview(state); }

const mkPv=(u,mt,path,tgt,ab,ap,ms,st)=>({unitId:u.id,moveTile:{x:mt.x,y:mt.y},path,targetId:tgt?.id??null,abilityId:tgt&&ab?ab.id:null,attackPreview:ap,isMoveAndStrike:!!ms,sticky:!!st});
export const setMoveAttackPreview=(s,u,mt,tgt=null,ab=null,opt={})=>{
 const{cameFrom}=P.computeReachableTiles(s,u);let p=P.findShortestPath(cameFrom,u.x,u.y,mt.x,mt.y);
 if(p.length<2||p[0].x!==u.x||p[0].y!==u.y)p=[{x:u.x,y:u.y},{x:mt.x,y:mt.y}];
 return(s.moveAttackPreview=mkPv(u,mt,p,tgt,ab,tgt&&ab?prevAtk(s,u,tgt,ab,mt):null,opt.isMoveAndStrike,opt.sticky));
};
export const rotateCameraStep=(s,d=1)=>{s.cameraTargetYaw+=d*1.5708;};
export const adjustCameraZoom=(s,d)=>{s.cameraZoom=Math.max(.76,Math.min(1.38,s.cameraZoom+d));};
export const dismissTutorialHint=s=>{s.tutorialFlags.dismissed=true;s.tutorialHint=null;};
export const buildTurnOrder=us=>us.filter(u=>u.alive).sort((a,b)=>(b.speed-a.speed)||(a.faction===b.faction?a.id.localeCompare(b.id):a.faction==='ally'?-1:1)).map(u=>u.id);
export const getUnitById=(s,id)=>s.units.find(u=>u.id===id)??null;
export const getActiveUnit=s=>getUnitById(s,s.activeUnitId);
export const addLog=(s,text,tone='normal')=>{s.combatLog.unshift({id:`${s.round}-${s.combatLog.length}`,round:s.round,text,tone});if(s.combatLog.length>24)s.combatLog.length=24;};
export const saveUndoMove=(s,u)=>{s.undoSnapshot={unitId:u.id,x:u.x,y:u.y,facing:u.facing,moveRemaining:u.moveRemaining};};
export const findGateSkill=(s,a,k)=>a.abilities.find(i=>{const ab=A.getAbility(i);return ab?.canToggleGate&&A.isAbilityReady(a,i)&&P.computeAbilityTargets(s,a,ab,a).validTargets.has(k);});

const isA=u=>!!(u?.alive&&u.faction==='ally');
export const updateHoverGate=s=>{
 const t=s.hoverTile&&T.getTile(s.grid,s.hoverTile.x,s.hoverTile.y);
 if(!t?.gateId){s.hoverGateId=s.hoverGatePreview=null;return;}
 s.hoverGateId=t.gateId;const gp=prevGate(s,t.gateId,'ally'),a=getActiveUnit(s);
 gp&&(gp.canTriggerNow=isA(a)&&!a.actionUsedThisTurn&&!s.outcome&&!!findGateSkill(s,a,`${t.x},${t.y}`));
 s.hoverGatePreview=gp;
};
export const refreshTutorialHint=s=>{
 const f=s.tutorialFlags;if(!f||f.dismissed||s.outcome||s.isSkirmish||s.stageIndex!==0||s.round>2){s.tutorialHint=null;return;}
 const n=!f.moved&&!f.attacked?0:!f.gate?1:!s.stats.waterChains?2:-1;
 s.tutorialHint=n<0?null:{step:n,title:HINTS[n][0],text:HINTS[n][1],highlightTiles:n<2&&s.gates[0]?[{x:s.gates[0].x,y:s.gates[0].y}]:[]};
};
export const refreshActiveOverlays=s=>{
 const u=getActiveUnit(s);clrOv(s);
 if(isA(u)&&!s.outcome){
  if(!u.movedThisTurn&&u.moveRemaining>0){const r=P.computeReachableTiles(s,u);s.reachableMap=r.reachable;s.cameFromMap=r.cameFrom;}
  const id=(s.selectedAbilityId??=u.abilities[0]),ab=A.getAbility(id);
  ab&&!u.actionUsedThisTurn&&A.isAbilityReady(u,id)&&Object.assign(s,P.computeAbilityTargets(s,u,ab,u));
 }
 updateHoverGate(s);computeMovePreview(s);
};
export const startUnitTurn=(s,u)=>{
 s.activeUnitId=u.id;u.movedThisTurn=u.actionUsedThisTurn=false;u.moveRemaining=Math.max(1,u.move-(u.statuses.pinned>0?R.pin:0));
 u.statuses.overwatch=u.statuses.braced=u.statuses.counter=0;s.undoSnapshot=null;
 for(const k in u.cooldowns)u.cooldowns[k]>0&&u.cooldowns[k]--;
 s.selectedAbilityId=u.abilities[0]??null;s.cursorTile={x:u.x,y:u.y};refreshActiveOverlays(s);
};
export const grantKineticValveMove=(s,u)=>{
 if(!isA(u)||!hasRelic(s,'kinetic_valve'))return false;
 u.movedThisTurn?(u.movedThisTurn=false,u.moveRemaining=R.kin):(u.moveRemaining+=R.kin);return true;
};
export const evaluateMatchOutcome=s=>{
 const r=!hasF(s,'enemy')?'victory':!hasF(s,'ally')?'defeat':null;if(!r)return null;
 s.outcome=r;s.tutorialHint=null;
 r==='victory'&&!s.isSkirmish&&s.stageIndex>=0&&s.stageIndex<3&&!s.relicDraft&&(s.relicDraft=buildRelicDraft(s));
 refreshActiveOverlays(s);return r;
};
export const advanceToNextReadyUnit=s=>{
 if(evaluateMatchOutcome(s))return null;
 s.turnOrder=buildTurnOrder(s.units);let nx=nextReady(s);if(!nx){startNewRound(s);nx=nextReady(s);}
 nx&&startUnitTurn(s,nx);refAI(s);return nx;
};
export const getContiguousReadyAllies=s=>{const b=[];for(const id of s.turnOrder){const u=getUnitById(s,id);if(!u?.alive||u.actedThisRound)continue;if(u.faction!=='ally')break;b.push(u);}return b;};
export const switchReadyAlly=(s,tid=null)=>{
 const a=getActiveUnit(s);if(!isA(a)||s.busy||s.outcome||a.movedThisTurn||a.actionUsedThisTurn)return false;
 const b=getContiguousReadyAllies(s);if(b.length<=1)return false;
 const ch=tid?b.find(u=>u.id===tid):b[(b.findIndex(u=>u.id===a.id)+1)%b.length];
 return ch&&ch.id!==a.id?(startUnitTurn(s,ch),true):false;
};
export const undoLastMove=s=>{
 const u=getActiveUnit(s),sn=s.undoSnapshot;if(!u||!sn||sn.unitId!==u.id||u.actionUsedThisTurn)return false;
 Object.assign(u,{x:sn.x,y:sn.y,renderX:sn.x,renderY:sn.y,facing:sn.facing,moveRemaining:sn.moveRemaining,movedThisTurn:false});
 s.undoSnapshot=null;refreshActiveOverlays(s);return true;
};
export const computeMissionRank=s=>{
 if(s.outcome!=='victory')return'F';
 const al=s.units.filter(u=>u.faction==='ally'),sv=al.filter(u=>u.alive).length,x=s.stats;
 const pt=sv*25+(s.difficulty==='master'?15:0)+Math.max(0,25-Math.max(0,s.round-s.parTurns)*8)+x.combosTriggered*8+x.floodSweeps*10+x.enemyShotsMissed*5;
 return pt>=120&&sv===al.length?'S':pt>=90?'A':'B';
};

const SK='damageDealt,kills,combosTriggered,floodSweeps,waterChains,highGroundHits,flankHits,enemyShotsMissed,gatesToggled'.split(',');
const HINTS=[['Move & Aim','Hover tiles/foes; Q/E orbits 3D.'],['Open Sluice','Maren/Vesper [3] floods Gate!'],['Volt Chain','Vesper [2] chains in water!']];
const clrOv=s=>Object.assign(s,{reachableMap:new Map(),cameFromMap:new Map(),rangeTiles:new Set(),validTargets:new Set()});
const hasF=(s,f)=>s.units.some(u=>u.alive&&u.faction===f),nextReady=s=>s.turnOrder.map(id=>getUnitById(s,id)).find(u=>u?.alive&&!u.actedThisRound)??null;
const scorePv=(p,c=0)=>(p.lethal?55:0)+(p.highGround?10:0)+(p.conductive.active?12:0)+(p.hitChance/100)*p.totalDamage*4-c*.5;

function initState(src,seed,opts){
 const m=typeof src==='object'&&src?src:getMap(src),df=opts.difficulty==='master'?'master':'standard',sk=!!(opts.isSkirmish||m.isSkirmish);
 const ss=sk?(opts.skirmishSeed??m.seed??seed):null,gs=m.gates.map(g=>({...g,channel:g.channel.map(p=>[...p])}));
 const al=m.allies.map((a,i)=>mkU(a,i,df)),us=[...al,...m.enemies.map((e,i)=>mkU(e,i,df))],N=null,F=false;
 const s=clrOv({
  stageIndex:sk?-1:m.index,mapId:m.id,mapName:m.name,biomeKey:m.biome,subtitle:m.subtitle,parTurns:m.parTurns,
  difficulty:df,isSkirmish:sk,skirmishSeed:ss,relics:[...(opts.relics??[])],relicDraft:N,
  rng:createRng((ss??seed)+Math.max(0,m.index)*31),grid:T.parseCanalGrid(m.grid,gs),gates:gs,units:us,
  turnOrder:buildTurnOrder(us),activeUnitId:N,round:1,selectedAbilityId:N,hoverTile:N,hoverGateId:N,
  hoverGatePreview:N,moveAttackPreview:N,cursorTile:{x:al[0].x,y:al[0].y},undoSnapshot:N,
  steamClouds:[],mortars:[],combatLog:[],effects:[],particles:[],cameraYaw:0,cameraTargetYaw:0,cameraZoom:1,
  shakeTime:0,shakeMag:0,showThreat:F,outcome:N,busy:F,showTitle:F,lastTurnSummary:'',
  tutorialHint:N,tutorialFlags:{moved:F,attacked:F,gate:F,dismissed:!!(opts.skipTutorial||sk||m.index!==0)},
  stats:Object.fromEntries(SK.map(k=>[k,0])),
 });
 initH(s);addLog(s,`${m.name}: ${m.subtitle}`,'water');advanceToNextReadyUnit(s);refAI(s);refreshTutorialHint(s);return s;
}
function computeMovePreview(s){
 if(s.moveAttackPreview?.sticky)return;
 const a=getActiveUnit(s),{hoverTile:hv,reachableMap:rm,validTargets:vt,units,cameFromMap:cf}=s;
 if(!isA(a)||s.outcome||!hv||a.movedThisTurn){s.moveAttackPreview=null;return;}
 const k=`${hv.x},${hv.y}`,ab=A.getAbility(s.selectedAbilityId),ok=!a.actionUsedThisTurn&&ab&&A.isAbilityReady(a,ab.id)&&(ab.targetType==='enemy'||ab.targetType==='enemy_or_gate');
 let bt=null,bf=null,bp=null,bs=-1e9,ms=false;
 const tg=t=>P.computeAbilityTargets(s,a,ab,t).validTargets,pick=(t,f,c,m)=>{const p=prevAtk(s,a,f,ab,t),sc=scorePv(p,c);if(sc>bs){bs=sc;bt=t;bf=f;bp=p;ms=m;}};
 if(rm.has(k)){bt={x:hv.x,y:hv.y};if(ok){const z=tg(hv);for(const f of units)if(f.alive&&f.faction==='enemy'&&z.has(`${f.x},${f.y}`))pick(bt,f,0,false);}}
 else{const f=units.find(u=>u.alive&&u.faction==='enemy'&&u.x===hv.x&&u.y===hv.y);if(f&&ok&&!vt.has(k))for(const t of rm.values())tg(t).has(k)&&pick(t,f,t.cost,true);}
 s.moveAttackPreview=bt?mkPv(a,bt,P.findShortestPath(cf,a.x,a.y,bt.x,bt.y),bf,ab,bp,ms,false):null;
}
function startNewRound(s){
 const{units,stats:st}=s;
 if(hasRelic(s,'steam_condenser'))for(const u of units)if(isA(u)&&u.hp<u.maxHp&&T.hasSteamAt(s,u.x,u.y)){const h=Math.min(R.scHeal,u.maxHp-u.hp);u.hp+=h;addLog(s,`Condenser +${h} (${u.name})`,'water');}
 s.round++;
 for(const u of units){if(u.alive){u.actedThisRound=false;chkBoss(u,s.round)&&addLog(s,`${u.name}: OVERPRESSURE!`,'miss');}for(const k of'tethered,exposed,pinned,shredded,thermalShock'.split(','))u.statuses[k]>0&&u.statuses[k]--;}
 s.steamClouds=s.steamClouds.filter(c=>--c.turns>0);s.turnOrder=buildTurnOrder(units);
 s.lastTurnSummary=`R${s.round} · ${st.kills} KO · ${st.combosTriggered} combos`;
 addLog(s,`Round ${s.round}.`,'normal');refreshTutorialHint(s);
}
