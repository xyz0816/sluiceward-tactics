// Deterministic 3D showcase shot staging for campaign hero, combo, drydock & victory views.
import { getAbility } from './abilities.js';
import { resolveAttack } from './combat.js';
import { toggleSluiceGateAndFlood } from './hydraulics.js';
import { buildRelicDraft, draftHydraulicRelic } from './relics.js';
import { addLog, createBattleState, evaluateMatchOutcome, getUnitById, refreshActiveOverlays, setMoveAttackPreview, startUnitTurn } from './state.js';

export const SHOWCASE_SHOTS = ['battle', 'combo', 'drydock', 'victory'];
export function stageShowcaseShot(shotName = 'battle', seed = 7) { return buildShowcaseState(shotName, seed); }

const ID={m:'ally_maren',c:'ally_cassian',v:'ally_vesper',l:'ally_lin',p1:'foe_pike_1',p2:'foe_pike_2',m1:'foe_marks_1',m2:'foe_marks_2',b1:'foe_bruiser_1',cp:'foe_captain'};

function buildShowcaseState(shot,seed){
 let s;
 const fl=g=>toggleSluiceGateAndFlood(s,g,'Maren',true),u=id=>getUnitById(s,ID[id]??id);
 const fx=o=>s.effects.push({...o,ttl:1,maxTtl:1,sticky:true});
 const tag=(x,y,ox,oy,text,bg,p=2)=>fx({kind:'callout',x,y,ox,oy,text,bg,fg:'#fff',priority:p});
 const set=(id,x,y,o)=>{const n=u(id);if(n){n.x=n.renderX=x;n.y=n.renderY=y;if(o)Object.assign(n,o);}return n;};
 const put=sp=>sp.split('|').forEach(it=>{const[id,x,y]=it.split(':');set(id,+x,+y);});
 const mk=(i,sp,r=[])=>{s=createBattleState(i,seed,{relics:r,skipTutorial:true});s.round=2;if(sp)put(sp);};
 const log=rs=>rs.forEach(([t,c])=>addLog(s,t,c));
 const miss=(sh,vc,rl,ox,oy)=>{const r=resolveAttack(s,sh,vc,getAbility('rivet_shot'),rl,true);fx({kind:'tracer',fromX:sh.x,fromY:sh.y,toX:vc.x,toY:vc.y,color:'#f64',missed:true});tag(vc.x,vc.y,ox,oy,r.missInfo.shortBanner,'#b21',4);return`${sh.name} ${r.missInfo.logDetail}`;};
 const foc=(id,ab,hx,hy)=>{s.units.forEach(x=>x.flashTimer=0);startUnitTurn(s,u(id));s.selectedAbilityId=ab;refreshActiveOverlays(s);if(hx!==undefined)s.hoverTile=s.cursorTile={x:hx,y:hy};return s;};

 if(shot==='combo'){
  mk(1,'m:1:4|c:2:1|l:4:1|v:5:5|p1:7:3|p2:5:3|m1:8:1|b1:8:5|m2:7:5',['high_head','steam_condenser']);
  u('c').statuses.overwatch=1;fx({kind:'flood_wave',tiles:fl('aqueduct_weir').affectedTiles});
  set('p1',7,3,{alive:true,hp:6});const g2=set('p2',5,3,{alive:true,hp:7});
  tag(2,3,-16,52,'FLOOD CRASH -6','#056',3);s.steamClouds.push({x:4,y:1,turns:2},{x:5,y:1,turns:2});
  log([['Maren opened Central Weir — Flood hit Guards (-6)!','water'],['Lin dropped Steam (-35% hit; Condenser +2 HP).','water'],[miss(u('m1'),u('l'),91,34,68),'miss']]);
  return foc('v','conductive_surge',g2.x,g2.y);
 }
 if(shot==='drydock'){
  mk(2,'c:5:2|l:3:2|m:1:3|v:1:5|cp:6:6|p2:7:2|p1:2:5|b1:5:0|m1:8:1',['winch_mk2']);
  const bs=set('cp',6,6,{isBoss:true,bossPhase:2,maxHp:22,hp:14,shield:4,facing:-1}),gd=u('p2'),mr=u('m');
  gd.hp=9;mr.statuses.braced=1;mr.shield=3;s.mortars.push({x:3,y:3,radius:1,damage:5,ownerId:bs.id});
  log([['Boiler Boss OVERPRESSURE — Mortar (3,3)!','miss'],['Winch Mk.II — reel Guard to Whirlpool (+6)!','water']]);
  return foc('c','winch_drag',gd.x,gd.y);
 }
 if(shot==='victory'){
  mk(0,'c:1:2|m:1:4|v:2:1|l:8:1');s.round=4;fl('north_sluice');u('m').hp=12;u('l').hp=9;
  s.units.forEach(x=>{x.flashTimer=0;if(x.faction==='enemy')x.hp=0,x.alive=false;});
  Object.assign(s.stats,{damageDealt:62,kills:5,combosTriggered:5,floodSweeps:2,waterChains:3,enemyShotsMissed:3});
  log([['Vesper chained Conductive Surge across North Sluice!','kill'],['Grand Sluice cleared in 4 rounds — Rank S!','combo']]);
  evaluateMatchOutcome(s);s.relicDraft||=buildRelicDraft(s);
  if(s.relicDraft?.options?.[1])draftHydraulicRelic(s,s.relicDraft.options[1].id);
  return s;
 }
 mk(0);fl('north_sluice');put('l:1:2|c:4:7|v:2:3|m:1:4|p1:6:0|p2:4:3|b1:7:2|m2:5:5|m1:9:1');
 const p1=u('p1'),p2=u('p2'),br=u('b1'),mr=u('m');
 p1.alive=br.alive=true;p1.hp=br.hp=6;p2.hp=8;p2.statuses.tethered=2;mr.shield=3;mr.statuses.braced=1;
 u('l').actedThisRound=u('c').actedThisRound=true;
 log([['Maren opened North Sluice — flooded canal (-4).','water'],[miss(u('m2'),mr,86,-42,74),'miss'],['Cassian dragged Pike II (Tethered +25%).','combo']]);
 foc('v','conductive_surge',2,1);
 setMoveAttackPreview(s,u('v'),{x:2,y:1},p2,getAbility('conductive_surge'),{isMoveAndStrike:true,sticky:true});
 return s;
}