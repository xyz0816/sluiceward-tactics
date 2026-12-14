// Unified turn queue, relic drafting, Boss escalation, passive gate hover & novice hints.
import {getAbility as abBy,isAbilityReady as abOk} from './abilities.js';
import {refreshEnemyIntents as refAI} from './ai.js';
import {COMBAT_RULES as R,createRng} from './config.js';
import {initializeHydraulics as initH,previewGateToggle as prevGate} from './hydraulics.js';
import {getMapConfig} from './maps.js';
import {computeAbilityTargets as abTgts,computeReachableTiles as reach} from './pathfinding.js';
import {buildRelicDraft,hasRelic} from './relics.js';
import {getTile as gT,hasSteamAt as stmAt,parseCanalGrid as parseG} from './terrain.js';
import {checkBossOverpressure as chkBoss,createUnit} from './units.js';

export const buildTurnOrder=us=>us.filter(u=>u.alive).sort((a,b)=>(b.speed-a.speed)||(a.faction===b.faction?a.id.localeCompare(b.id):a.faction==='ally'?-1:1)).map(u=>u.id);
export const getUnitById=(s,id)=>s.units.find(u=>u.id===id)??null;
export const getActiveUnit=s=>getUnitById(s,s.activeUnitId);
export const addLog=(s,text,tone='normal')=>{s.combatLog.unshift({id:`${s.round}-${s.combatLog.length}`,round:s.round,text,tone});if(s.combatLog.length>24)s.combatLog.length=24;};
const SK='damageDealt,kills,combosTriggered,floodSweeps,waterChains,highGroundHits,flankHits,enemyShotsMissed,gatesToggled'.split(',');
const clrOv=s=>Object.assign(s,{reachableMap:new Map(),cameFromMap:new Map(),rangeTiles:new Set(),validTargets:new Set()});
const hasF=(s,f)=>s.units.some(u=>u.alive&&u.faction===f),NIL=null;
const HINTS=[
 ['Step 1 · Move/Gate','Click blue tile or hover Gate [G] for flood preview.'],
 ['Step 2 · Act/Sluice','Pick skill [1–3], then click foe or Brass Gate.'],
 ['Tip · Brass Sluices','Maren [3] Crank or Vesper [3] Pulse floods foes!'],
 ['Combo · Volt Water','Vesper [2] Conductive Surge chains wet foes!'],
];

export function createBattleState(src=0,seed=7,opts={}){
 const m=typeof src==='object'&&src?src:getMapConfig(src),df=opts.difficulty==='master'?'master':'standard',sk=Boolean(opts.isSkirmish||m.isSkirmish);
 const ss=sk?(opts.skirmishSeed??m.seed??seed):NIL,gs=m.gates.map(g=>({...g,channel:g.channel.map(p=>[...p])}));
 const al=m.allies.map((a,i)=>createUnit(a,i,df)),us=[...al,...m.enemies.map((e,i)=>createUnit(e,i,df))];
 const s=clrOv({
  stageIndex:sk?-1:m.index,mapId:m.id,mapName:m.name,biomeKey:m.biome,subtitle:m.subtitle,parTurns:m.parTurns,
  difficulty:df,isSkirmish:sk,skirmishSeed:ss,relics:[...(opts.relics??[])],relicDraft:NIL,
  rng:createRng((ss??seed)+Math.max(0,m.index)*31),grid:parseG(m.grid,gs),gates:gs,units:us,
  turnOrder:buildTurnOrder(us),activeUnitId:NIL,round:1,selectedAbilityId:NIL,hoverTile:NIL,hoverGateId:NIL,
  hoverGatePreview:NIL,cursorTile:{x:al[0].x,y:al[0].y},undoSnapshot:NIL,steamClouds:[],mortars:[],combatLog:[],effects:[],
  particles:[],shakeTime:0,shakeMag:0,showThreat:false,outcome:NIL,busy:false,showTitle:false,lastTurnSummary:'',
  tutorialHint:NIL,tutorialFlags:{moved:false,attacked:false,gate:false,dismissed:Boolean(opts.skipTutorial||sk||m.index!==0)},
  stats:Object.fromEntries(SK.map(k=>[k,0])),
 });
 initH(s);addLog(s,`${m.name}: ${m.subtitle}`,'water');
 advanceToNextReadyUnit(s);refAI(s);refreshTutorialHint(s);return s;
}

export function updateHoverGate(s){
 const t=s.hoverTile?gT(s.grid,s.hoverTile.x,s.hoverTile.y):null;
 if(!t?.gateId){s.hoverGateId=s.hoverGatePreview=null;return;}
 s.hoverGateId=t.gateId;
 const gp=prevGate(s,t.gateId,'ally'),a=getActiveUnit(s),k=`${t.x},${t.y}`;
 if(gp)gp.canTriggerNow=Boolean(a?.faction==='ally'&&!a.actionUsedThisTurn&&!s.outcome&&a.abilities.some(id=>{const ab=abBy(id);return ab?.canToggleGate&&abOk(a,id)&&abTgts(s,a,ab,a).validTargets.has(k);}));
 s.hoverGatePreview=gp;
}

export function refreshTutorialHint(s){
 const f=s.tutorialFlags;
 if(!f||f.dismissed||s.outcome||s.isSkirmish||s.stageIndex!==0||s.round>2){s.tutorialHint=null;return;}
 const n=!f.moved&&!f.attacked?0:f.moved&&!f.attacked&&!f.gate?1:!f.gate?2:!s.stats.waterChains?3:-1;
 s.tutorialHint=n<0?null:{step:n,title:HINTS[n][0],text:HINTS[n][1],highlightTiles:n<3&&s.gates[0]?[{x:s.gates[0].x,y:s.gates[0].y}]:[]};
}

export const dismissTutorialHint=s=>{if(s.tutorialFlags)s.tutorialFlags.dismissed=true;s.tutorialHint=null;};

export function refreshActiveOverlays(s){
 const u=getActiveUnit(s);clrOv(s);
 if(u?.alive&&u.faction==='ally'&&!s.outcome){
  if(!u.movedThisTurn&&(u.moveRemaining??u.move)>0){const r=reach(s,u);s.reachableMap=r.reachable;s.cameFromMap=r.cameFrom;}
  const id=s.selectedAbilityId??u.abilities[0],ab=abBy(id);s.selectedAbilityId=id;
  if(ab&&!u.actionUsedThisTurn&&abOk(u,id)){const t=abTgts(s,u,ab,u);s.rangeTiles=t.rangeTiles;s.validTargets=t.validTargets;}
 }
 updateHoverGate(s);
}

export function startUnitTurn(s,u){
 s.activeUnitId=u.id;u.movedThisTurn=u.actionUsedThisTurn=false;
 u.moveRemaining=Math.max(1,u.move-(u.statuses.pinned>0?R.pinPen:0));
 u.statuses.overwatch=u.statuses.braced=u.statuses.counter=0;s.undoSnapshot=null;
 for(const k of Object.keys(u.cooldowns))if(u.cooldowns[k]>0)u.cooldowns[k]--;
 s.selectedAbilityId=u.abilities[0]??null;s.cursorTile={x:u.x,y:u.y};refreshActiveOverlays(s);
}

export function grantKineticValveMove(s,u){
 if(!u?.alive||u.faction!=='ally'||!hasRelic(s,'kinetic_valve'))return false;
 if(u.movedThisTurn){u.movedThisTurn=false;u.moveRemaining=R.kinMove;}else u.moveRemaining=(u.moveRemaining??u.move)+R.kinMove;
 return true;
}

export function evaluateMatchOutcome(s){
 const r=!hasF(s,'enemy')?'victory':!hasF(s,'ally')?'defeat':null;
 if(!r)return null;
 s.outcome=r;s.tutorialHint=null;
 if(r==='victory'&&!s.isSkirmish&&s.stageIndex>=0&&s.stageIndex<3&&!s.relicDraft)s.relicDraft=buildRelicDraft(s);
 refreshActiveOverlays(s);return r;
}

function startNewRound(s){
 if(hasRelic(s,'steam_condenser'))for(const u of s.units)if(u.alive&&u.faction==='ally'&&u.hp<u.maxHp&&stmAt(s,u.x,u.y)){const h=Math.min(R.stmHeal,u.maxHp-u.hp);u.hp+=h;addLog(s,`Condenser +${h} HP (${u.name}).`,'water');}
 s.round++;
 for(const u of s.units){
  if(u.alive){u.actedThisRound=false;if(chkBoss(u,s.round))addLog(s,`${u.name}: PHASE 2 OVERPRESSURE!`,'miss');}
  for(const k of['tethered','exposed','pinned','shredded','thermalShock'])if(u.statuses[k]>0)u.statuses[k]--;
 }
 s.steamClouds=s.steamClouds.filter(c=>(c.turns-=1)>0);s.turnOrder=buildTurnOrder(s.units);
 s.lastTurnSummary=`R${s.round} — ${s.stats.kills} KO · ${s.stats.combosTriggered} combos · ${s.stats.gatesToggled} gates.`;
 addLog(s,`Round ${s.round} begins.`,'normal');refreshTutorialHint(s);
}

const nextReady=s=>s.turnOrder.map(id=>getUnitById(s,id)).find(u=>u?.alive&&!u.actedThisRound)??null;

export function advanceToNextReadyUnit(s){
 if(evaluateMatchOutcome(s))return null;
 s.turnOrder=buildTurnOrder(s.units);let nx=nextReady(s);
 if(!nx){startNewRound(s);nx=nextReady(s);}
 if(nx)startUnitTurn(s,nx);refAI(s);return nx;
}

export function getContiguousReadyAllies(s){
 const b=[];
 for(const id of s.turnOrder){const u=getUnitById(s,id);if(!u?.alive||u.actedThisRound)continue;if(u.faction!=='ally')break;b.push(u);}
 return b;
}

export function switchReadyAlly(s,tid=null){
 const a=getActiveUnit(s);
 if(!a||a.faction!=='ally'||s.busy||s.outcome||a.movedThisTurn||a.actionUsedThisTurn)return false;
 const b=getContiguousReadyAllies(s);if(b.length<=1)return false;
 const ch=tid?b.find(u=>u.id===tid):b[(b.findIndex(u=>u.id===a.id)+1)%b.length];
 if(!ch||ch.id===a.id)return false;
 startUnitTurn(s,ch);return true;
}

export const saveUndoMove=(s,u)=>{s.undoSnapshot={unitId:u.id,x:u.x,y:u.y,facing:u.facing,moveRemaining:u.moveRemaining};};

export function undoLastMove(s){
 const u=getActiveUnit(s),sn=s.undoSnapshot;
 if(!u||!sn||sn.unitId!==u.id||u.actionUsedThisTurn)return false;
 Object.assign(u,{x:sn.x,y:sn.y,renderX:sn.x,renderY:sn.y,facing:sn.facing,moveRemaining:sn.moveRemaining,movedThisTurn:false});
 s.undoSnapshot=null;refreshActiveOverlays(s);return true;
}

export function computeMissionRank(s){
 if(s.outcome!=='victory')return'F';
 const al=s.units.filter(u=>u.faction==='ally'),sv=al.filter(u=>u.alive).length,x=s.stats;
 const pt=sv*25+(s.difficulty==='master'?15:0)+Math.max(0,25-Math.max(0,s.round-s.parTurns)*8)+x.combosTriggered*8+x.floodSweeps*10+x.enemyShotsMissed*5;
 return pt>=120&&sv===al.length?'S':pt>=90?'A':'B';
}
