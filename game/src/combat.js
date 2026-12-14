import { COMBAT_RULES as R } from './config.js';
import * as H from './hydraulics.js';
import { hasRelic } from './relics.js';
import { getDirectionalCover as gCov, getTile as gT, hasSteamAt as hStm, isAdjacent as isAdj, isTileConductive as isW, manhattan as mDist, splashWetTiles as splash } from './terrain.js';
import { applyUnitDamage as dmgU, checkBossOverpressure as chkBoss } from './units.js';

export function previewMoveAndAttack(state, attacker, target, ability, moveTile = attacker) { return buildForecast(state, attacker, target, ability, moveTile); }
export function explainShotMissReason(preview, roll) { return formatMiss(preview, roll); }
export const previewAttack = previewMoveAndAttack;

export const getEffectiveArmor=(s,u)=>{
 let a=u.armor;
 if(u.archetype==='boiler_captain'){if(u.statuses.thermalShock>0||isW(gT(s.grid,u.x,u.y)))return 0;a+=u.bossPhase>=2?2:1;}
 return u.statuses.shredded>0?Math.max(0,a-R.shr):a;
};

export function resolveAttack(s,atk,tgt,ab,forcedRoll=null,imm=false){
 const p=buildForecast(s,atk,tgt,ab,atk),roll=forcedRoll??s.rng.rollPercent(),al=atk.faction==='ally',st=tgt.statuses,{stats,units,grid}=s;
 const{baseDamage:bd,displacement:dp,conductive:cc,chainDmg:cd}=p;
 atk.facing=tgt.x>=atk.x?1:-1;
 let hit=false,missInfo=null,ko=false,td=0,bp=false,ts=false,dpOut=null,ws=[],cnt=0,ch=[];
 if(roll>p.hitChance){tgt.faction==='ally'&&stats.enemyShotsMissed++;missInfo=formatMiss(p,roll);}
 else{
  hit=true;ko=dmgU(tgt,bd).killed;td=bd;
  if(p.tethered){st.tethered=0;al&&stats.combosTriggered++;}
  st.exposed>0&&(st.exposed=0);if(al){p.highGround&&stats.highGroundHits++;p.flanked&&stats.flankHits++;}
  tgt.alive&&ab.appliesStatus&&(st[ab.appliesStatus]=2);
  tgt.alive&&ab.id==='winch_drag'&&al&&hasRelic(s,'winch_mk2')&&(st.shredded=2);
  if(tgt.alive&&dp){
   const{x:fx,y:fy}=tgt,ld=dp.outcome==='whirlpool'?H.resolveSafeLanding(s,tgt,dp.toX,dp.toY,dp.dx,dp.dy,fx,fy):{x:dp.toX,y:dp.toY};
   tgt.x=ld.x;tgt.y=ld.y;if(imm){tgt.renderX=ld.x;tgt.renderY=ld.y;}
   if(p.bossDousePreview){douse(tgt);ts=true;}
   if(dp.extraDamage>0){ko=dmgU(tgt,dp.extraDamage).killed||ko;td+=dp.extraDamage;al&&stats.combosTriggered++;}
   if(dp.collidedUnitId){const c=units.find(u=>u.id===dp.collidedUnitId&&u.alive);if(c){td+=R.cr;dmgU(c,R.cr).killed&&al&&stats.kills++;}}
   dpOut={...dp,fromX:fx,fromY:fy,landedX:ld.x,landedY:ld.y};
  }
  if(ab.conductiveChain){
   for(const f of cc.active?cc.chainedUnits:units.filter(u=>u.alive&&u.faction!==atk.faction&&u.id!==tgt.id&&isAdj(u,tgt))){
    if(!f.alive)continue;const cr=dmgU(f,cd);td+=cd;
    ch.push({unitId:f.id,unitName:f.name,x:f.x,y:f.y,damage:cd,killed:cr.killed,bossPhased:!cr.killed&&chkBoss(f,s.round)});
    if(al){stats.waterChains++;stats.combosTriggered++;cr.killed&&stats.kills++;}
   }
   if(al&&hasRelic(s,'copper_bus')){ws=splash(grid,tgt.x,tgt.y);for(const w of ws){const u=units.find(x=>x.alive&&x.x===w.x&&x.y===w.y&&x.archetype==='boiler_captain');if(u){douse(u);ts=true;}}}
  }
  bp=!ko&&chkBoss(tgt,s.round);
  if(tgt.alive&&p.willTriggerCounter&&atk.alive){st.counter=0;cnt=R.cnt;dmgU(atk,R.cnt);}
  if(al){stats.damageDealt+=td;ko&&stats.kills++;}
 }
 return{hit,roll,preview:p,missInfo,displacementOutcome:dpOut,chainHits:ch,killed:ko,totalDamage:td,bossPhased:bp,thermalShocked:ts,wetSplashTiles:ws,counterDamage:cnt};
}

const douse=u=>{u.shield=0;u.statuses.thermalShock=2;};
const isFlank=(s,p,d,f)=>s.units.some(u=>u.alive&&u.faction===f&&(u.x!==p.x||u.y!==p.y)&&mDist(u.x,u.y,d.x,d.y)<=2)||(d.facing>0?p.x<d.x:p.x>d.x);
const formatMiss=(p,r)=>{const m=[...p.negativeHitFactors].sort((a,b)=>a.delta-b.delta)[0];return m?{shortBanner:`MISS · ${m.label.toUpperCase()} (${m.delta}%)`,logDetail:`missed (${r}>${p.hitChance}%): ${m.label} (${m.delta}%)`,causeCode:m.code}:{shortBanner:`MISS · WIDE SHOT (${p.hitChance}%)`,logDetail:`missed (${r}>${p.hitChance}%): Glancing`,causeCode:'WIDE'};};

function buildForecast(s,atk,tgt,ab,pos){
 const{grid}=s,{x:px,y:py}=pos,{x:tx,y:ty,statuses:st}=tgt,aT=gT(grid,px,py),dT=gT(grid,tx,ty),dist=mDist(px,py,tx,ty);
 const al=atk.faction==='ally',hr=k=>al&&hasRelic(s,k),cap=tgt.archetype==='boiler_captain',wet=isW(dT);
 const hf=[{label:'Base Aim',delta:atk.baseAcc,kind:'base'}],df=[{label:ab.name,delta:ab.damage,kind:'base'}],nf=[];
 let hit=atk.baseAcc,dmg=ab.damage;
 const aH=(label,delta,kind='pos',code)=>{hit+=delta;const f=code?{label,delta,kind,code}:{label,delta,kind};hf.push(f);code&&nf.push(f);};
 const pD=(label,delta,kind='pos')=>df.push({label,delta,kind}),aD=(l,d,k)=>{dmg+=d;pD(l,d,k);};
 ab.accMod&&aH('Skill Precision',ab.accMod,ab.accMod>0?'pos':'neg');
 const ed=(aT?.elevation??1)-(dT?.elevation??1),hg=ed>0,sex=hr('brass_sextant');
 if(hg){const l=sex?'Brass Sextant':'High Ground';aH(l,sex?R.sxH:R.hgH);aD(l,sex?R.sxD:R.hgD);}
 else if(ed<0&&ab.maxRange>1)aH('Uphill Shot',-R.up,'neg','UPHILL');
 hr('steam_condenser')&&hStm(s,px,py)&&aH('Steam Condenser',R.scH);
 ab.optimalRange&&dist>ab.optimalRange&&aH(`Long Range (${dist}t)`,-(dist-ab.optimalRange)*R.rPen,'neg','RANGE');
 const cv=ab.ignoresCover?{protected:false,source:null}:gCov(s,pos,tgt);
 cv.protected&&aH(`${cv.source} Cover`,-R.cov,'neg','COVER');
 hStm(s,tx,ty)&&aH('Steam Cloud',-R.stm,'neg','STEAM');
 dT?.evadeBonus>0&&aH(dT.name,-dT.evadeBonus,'neg','REEDS');
 tgt.evade>0&&aH(`${tgt.className} Evade`,-tgt.evade,'neg','EVADE');
 const flk=dist===1&&isFlank(s,pos,tgt,atk.faction),teth=st.tethered>0,ts=st.thermalShock>0;
 if(flk){aH('Flank Angle',R.flH);aD('Flank Strike',R.flD+(atk.archetype==='skiff_runner'?R.skF:0),'combo');}
 if(teth){aH('Tethered Primer',R.teH,'combo');aD('Tether Combo',R.teD,'combo');}
 st.exposed>0&&aD('Exposed',R.exD,'combo');
 ts&&aD('Thermal Shock',R.shk,'volt');
 const bus=hr('copper_bus');
 let cc={active:false,waterTiles:[],chainedUnits:[],chainDmg:R.chD+(bus?R.bus:0)};
 if(ab.conductiveChain&&wet){cc=H.computeConductiveWaterChain(s,tx,ty,atk.faction);aD('Conductive Water',R.sgB,'volt');}
 const cDmg=(cc.active?R.chD:R.drS)+(bus?R.bus:0),prc=ab.pierceArmor||(ab.id==='winch_drag'&&hr('winch_mk2')),arm=getEffectiveArmor(s,tgt);
 if(!prc&&arm>0){dmg=Math.max(1,dmg-arm);pD(cap?(tgt.bossPhase>=2?'Overpressure Armor':'Furnace Armor'):'Iron Armor',-arm,'neg');}
 else if(cap&&(ts||wet))pD('Furnace Doused (0 Arm)',0,'volt');
 let dp=null,bdp=false;
 if(ab.displacement){
  const n=Math.abs(ab.displacement),sg=ab.displacement>0?1:-1,ax=Math.abs(tx-px)>=Math.abs(ty-py),dx=(ax?Math.sign(tx-px):0)*sg,dy=(ax?0:Math.sign(ty-py))*sg;
  if(dx||dy){
   const sim=H.traceSweepDestination(s,tgt,dx,dy,n,atk.id);let d0=0;
   if(cap&&!ts&&isW(gT(grid,sim.toX,sim.toY))){bdp=true;d0=R.shk;pD('Thermal Shock Douse',d0,'volt');}
   dp={mode:sg>0?'push':'pull',dx,dy,steps:n,...sim,extraDamage:sim.extraDamage+d0};
   sim.extraDamage>0&&pD(sim.outcome==='whirlpool'?'Whirlpool Plunge':'Wall Crash',sim.extraDamage,'combo');
  }
 }
 const tot=dmg+(dp?.extraDamage??0),effSh=bdp?Math.min(tgt.shield,dmg):tgt.shield;
 return{ability:ab,attackerId:atk.id,targetId:tgt.id,moveTile:{x:px,y:py},fromMove:px!==atk.x||py!==atk.y,hitChance:Math.max(R.minHit,Math.min(R.maxHit,Math.round(hit))),baseDamage:dmg,totalDamage:tot,lethal:tot>=tgt.hp+effSh,highGround:hg,flanked:flk,tethered:teth,thermalShock:ts,bossDousePreview:bdp,willTriggerCounter:dist===1&&st.counter>0,cover:cv,conductive:cc,chainDmg:cDmg,displacement:dp,hitFactors:hf,dmgFactors:df,negativeHitFactors:nf};
}
