// Showcase shots.
import{getAbility}from'./abilities.js';
import{resolveAttack}from'./combat.js';
import{toggleSluiceGate}from'./hydraulics.js';
import{buildRelicDraft,chooseRelic}from'./relics.js';
import{addLog,createBattleState,evaluateMatchOutcome,getUnitById as uid,refreshActiveOverlays,startUnitTurn}from'./state.js';

const put=(s,pairs)=>{for(const [k,x,y]of pairs){const u=uid(s,k);if(u)u.x=u.renderX=x,u.y=u.renderY=y;}};
const fx=(s,o)=>s.effects.push({...o,ttl:1,maxTtl:1,sticky:true});
const tag=(s,x,y,ox,oy,text,bg,priority=2)=>fx(s,{kind:'callout',x,y,ox,oy,text,bg,fg:'#fffdf7',priority});
const logs=(s,ls)=>{for(const [t,c]of ls)addLog(s,t,c);};
const prep=(s,id,ab,hx,hy)=>{for(const x of s.units)x.flashTimer=0;startUnitTurn(s,uid(s,id));s.selectedAbilityId=ab;refreshActiveOverlays(s);if(hx!==undefined)s.hoverTile=s.cursorTile={x:hx,y:hy};return s;};
const mk=(idx,seed,relics=[])=>{const s=createBattleState(idx,seed,{relics,skipTutorial:true});s.round=2;return s;};

export function stageShowcaseShot(shot,seed=7){
 if(shot==='combo'){
  const s=mk(1,seed,['high_head','steam_condenser']),U=k=>uid(s,k);
  put(s,[['ally_maren',1,4],['ally_cassian',1,1],['ally_lin',4,1],['ally_vesper',4,5]]);
  U('ally_cassian').statuses.overwatch=1;
  const sg=toggleSluiceGate(s,'aqueduct_weir','Maren',true),g1=U('foe_pike_1'),sn=U('foe_marks_1'),l=U('ally_lin');
  fx(s,{kind:'flood_wave',tiles:sg.affectedTiles});
  if(g1){g1.alive=true;g1.hp=6;put(s,[['foe_pike_1',6,3]]);tag(s,3,3,-8,46,'FLOOD CRASH -6','#0b5d6c');}
  s.steamClouds.push({x:4,y:1,turns:2},{x:5,y:1,turns:2});
  const ms=resolveAttack(s,sn,l,getAbility('rivet_shot'),91,true);
  logs(s,[['Maren opened Central Weir — Flood Surge slammed Weir Guards (-6 HP)!','water'],['Lin deployed Steam Cloud (-35% foe hit; Condenser +2 HP).','water'],[`${sn.name} ${ms.missInfo.logDetail}`,'miss']]);
  fx(s,{kind:'tracer',fromX:sn.x,fromY:sn.y,toX:l.x,toY:l.y,color:'#ff6e4a',missed:true});
  tag(s,l.x,l.y,26,74,ms.missInfo.shortBanner,'#b8281c',4);
  return prep(s,'ally_vesper','conductive_surge',g1?.x,g1?.y);
 }
 if(shot==='drydock'){
  const s=mk(2,seed,['winch_mk2']),U=k=>uid(s,k);
  put(s,[['ally_cassian',4,2],['ally_maren',1,3],['ally_vesper',1,5],['ally_lin',3,2],['foe_bruiser_1',5,1],['foe_pike_1',6,4],['foe_pike_2',7,2],['foe_captain',5,5]]);
  const cap=U('foe_captain'),g=U('foe_pike_2'),m=U('ally_maren');
  Object.assign(cap,{isBoss:true,bossPhase:2,maxHp:22,hp:14,facing:-1});g.hp=9;m.statuses.braced=1;m.shield=3;
  s.mortars.push({x:3,y:5,radius:1,damage:5,ownerId:cap.id});
  logs(s,[['Boiler Boss entered OVERPRESSURE & locked Mortar on (3,5)!','miss'],['Winch Mk.II armed — reel Channel Guard into Whirlpool (+6)!','water']]);
  return prep(s,'ally_cassian','winch_drag',g.x,g.y);
 }
 if(shot==='victory'){
  const s=mk(0,seed),U=k=>uid(s,k);s.round=4;
  toggleSluiceGate(s,'north_sluice','Maren',true);
  put(s,[['ally_cassian',1,2],['ally_maren',1,5],['ally_vesper',8,4],['ally_lin',8,1]]);
  U('ally_maren').hp=12;U('ally_lin').hp=9;
  for(const u of s.units){u.flashTimer=0;if(u.faction==='enemy')u.hp=0,u.alive=false;}
  s.stats={damageDealt:62,kills:5,combosTriggered:5,floodSweeps:2,waterChains:3,highGroundHits:4,flankHits:2,enemyShotsMissed:3,gatesToggled:2};
  logs(s,[['Vesper chained Conductive Surge across North Sluice — victory!','kill'],['Grand Sluice cleared in 4 rounds. Rank S & Relic Draft unlocked!','combo']]);
  evaluateMatchOutcome(s);
  if(!s.relicDraft)s.relicDraft=buildRelicDraft(s);
  if(s.relicDraft?.options?.[1])chooseRelic(s,s.relicDraft.options[1].id);
  return s;
 }
 const s=mk(0,seed),U=k=>uid(s,k);
 toggleSluiceGate(s,'north_sluice','Maren',true);
 put(s,[['ally_lin',2,1],['ally_cassian',1,2],['ally_maren',1,5],['ally_vesper',3,4],['foe_pike_2',4,3],['foe_marks_2',7,2],['foe_pike_1',6,0]]);
 const p1=U('foe_pike_1'),p2=U('foe_pike_2'),m=U('ally_maren');
 if(p1?.alive)p1.hp=6;p2.hp=8;p2.statuses.tethered=2;U('foe_marks_2').hp=6;
 U('ally_lin').actedThisRound=U('ally_cassian').actedThisRound=true;m.shield=3;m.statuses.braced=1;
 logs(s,[['Maren opened North Sluice — flooded L-canal & slammed Pike I (-4)!','water'],['Spire Arquebus missed Maren (roll 84 > 45%): Sluice Wall Cover (-35%)','miss'],['Cassian Winch Dragged Canal Pike II into water (Tethered +25% Hit).','combo']]);
 return prep(s,'ally_vesper','conductive_surge',p2.x,p2.y);
}
