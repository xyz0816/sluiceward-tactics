// Combat math (transparent hit factors), relic modifiers, Boss Thermal Shock & combos.
import {COMBAT_RULES as R} from './config.js';
import {computeConductiveChain as chain,resolveSafeLanding as safeLand,traceSweepDestination as trace} from './hydraulics.js';
import {hasRelic} from './relics.js';
import {getDirectionalCover as cov,getTile as gT,hasSteamAt as stm,isAdjacent as adj,isTileConductive as cond,manhattan as man,splashWetTiles as wet} from './terrain.js';
import {applyUnitDamage as dmgU,checkBossOverpressure as chkBoss} from './units.js';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),douse=u=>{u.shield=0;u.statuses.thermalShock=2;};
const isFlank=(s,p,d,f)=>s.units.some(u=>u.alive&&u.faction===f&&(u.x!==p.x||u.y!==p.y)&&man(u.x,u.y,d.x,d.y)<=2)||(d.facing>0?p.x<d.x:p.x>d.x);
const mk=(label,delta,kind='pos',code)=>code?{label,delta,kind,code}:{label,delta,kind};

export function getEffectiveArmor(s,u){
 let a=u.armor;
 if(u.archetype==='boiler_captain'){if(u.statuses.thermalShock>0||cond(gT(s.grid,u.x,u.y)))return 0;a+=u.bossPhase>=2?2:1;}
 return u.statuses.shredded>0?Math.max(0,a-R.shred):a;
}

export function previewAttack(s,atk,tgt,ab,pos=atk){
 const aT=gT(s.grid,pos.x,pos.y),dT=gT(s.grid,tgt.x,tgt.y),dist=man(pos.x,pos.y,tgt.x,tgt.y);
 const ally=atk.faction==='ally',st=tgt.statuses,cap=tgt.archetype==='boiler_captain';
 const hf=[mk('Base Aim',atk.baseAcc,'base')],df=[mk(ab.name,ab.damage,'base')],nf=[];
 let hit=atk.baseAcc,dmg=ab.damage;
 const addH=(l,d,k='pos',c)=>{hit+=d;const f=mk(l,d,k,c);hf.push(f);if(c)nf.push(f);};
 const addD=(l,d,k='pos')=>{dmg+=d;df.push(mk(l,d,k));};

 if(ab.accMod)addH('Skill Precision',ab.accMod,ab.accMod>0?'pos':'neg');
 const ed=(aT?.elevation??1)-(dT?.elevation??1),hg=ed>0,sex=ally&&hasRelic(s,'brass_sextant');
 if(hg)addH(sex?'Brass Sextant':'High Ground',sex?R.sexHit:R.hgHit);
 else if(ed<0&&ab.maxRange>1)addH('Uphill Shot',-R.uphill,'neg','UPHILL');
 if(ally&&hasRelic(s,'steam_condenser')&&stm(s,pos.x,pos.y))addH('Steam Condenser',R.stmHit);
 if(ab.optimalRange&&dist>ab.optimalRange)addH(`Long Range (${dist}t)`,-(dist-ab.optimalRange)*R.rngPen,'neg','RANGE');
 const cv=ab.ignoresCover?{protected:false,source:null}:cov(s,pos,tgt);
 if(cv.protected)addH(`${cv.source} Cover`,-R.cover,'neg','COVER');
 if(stm(s,tgt.x,tgt.y))addH('Steam Cloud',-R.steam,'neg','STEAM');
 if(dT?.evadeBonus>0)addH(dT.name,-dT.evadeBonus,'neg','REEDS');
 if(tgt.evade>0)addH(`${tgt.className} Evade`,-tgt.evade,'neg','EVADE');

 const flk=dist===1&&isFlank(s,pos,tgt,atk.faction),teth=st.tethered>0;
 if(flk)addH('Flank Angle',R.flkHit);
 if(teth)addH('Tethered Primer',R.tethHit,'combo');

 if(hg)addD(sex?'Brass Sextant':'High Ground',sex?R.sexDmg:R.hgDmg);
 if(flk)addD('Flank Strike',R.flkDmg+(atk.archetype==='skiff_runner'?R.skiffFlk:0),'combo');
 if(teth)addD('Tether Combo',R.tethDmg,'combo');
 if(st.exposed>0)addD('Exposed',R.expDmg,'combo');
 const ts=st.thermalShock>0;if(ts)addD('Thermal Shock',R.shockDmg,'volt');

 const bus=ally&&hasRelic(s,'copper_bus');
 let cc={active:false,waterTiles:[],chainedUnits:[],chainDmg:R.chainDmg+(bus?R.busDmg:0)};
 if(ab.conductiveChain&&cond(dT)){cc=chain(s,tgt.x,tgt.y,atk.faction);addD('Conductive Water',R.surgeDmg,'volt');}
 const cDmg=(cc.active?R.chainDmg:R.drySplash)+(bus?R.busDmg:0);

 const prc=ab.pierceArmor||(ab.id==='winch_drag'&&ally&&hasRelic(s,'winch_mk2')),arm=getEffectiveArmor(s,tgt);
 if(!prc&&arm>0){dmg=Math.max(1,dmg-arm);df.push(mk(cap?(tgt.bossPhase>=2?'Overpressure Armor':'Furnace Armor'):'Iron Armor',-arm,'neg'));}
 else if(cap&&(ts||cond(dT)))df.push(mk('Furnace Doused (0 Arm)',0,'volt'));

 let dp=null,bdp=false;
 if(ab.displacement){
  const px=Math.abs(tgt.x-pos.x)>=Math.abs(tgt.y-pos.y),sg=ab.displacement>0?1:-1;
  const dx=(px?Math.sign(tgt.x-pos.x):0)*sg,dy=(px?0:Math.sign(tgt.y-pos.y))*sg;
  if(dx||dy){
   const sim=trace(s,tgt,dx,dy,Math.abs(ab.displacement),atk.id);
   let d0=0;
   if(cap&&!ts&&cond(gT(s.grid,sim.toX,sim.toY))){bdp=true;d0=R.shockDmg;df.push(mk('Thermal Shock Douse',d0,'volt'));}
   dp={mode:sg>0?'push':'pull',dx,dy,steps:Math.abs(ab.displacement),...sim,extraDamage:sim.extraDamage+d0};
   if(sim.extraDamage>0)df.push(mk(sim.outcome==='whirlpool'?'Whirlpool Plunge':'Wall Crash',sim.extraDamage,'combo'));
  }
 }
 const tot=dmg+(dp?.extraDamage??0),effSh=bdp?Math.min(tgt.shield,dmg):tgt.shield;
 return{ability:ab,attackerId:atk.id,targetId:tgt.id,hitChance:clamp(Math.round(hit),R.minHit,R.maxHit),baseDamage:dmg,totalDamage:tot,lethal:tot>=tgt.hp+effSh,highGround:hg,flanked:flk,tethered:teth,thermalShock:ts,bossDousePreview:bdp,willTriggerCounter:dist===1&&st.counter>0,cover:cv,conductive:cc,chainDmg:cDmg,displacement:dp,hitFactors:hf,dmgFactors:df,negativeHitFactors:nf};
}

export function explainMissReason(p,roll){
 const m=[...p.negativeHitFactors].sort((a,b)=>a.delta-b.delta)[0];
 return m?{shortBanner:`MISS · ${m.label.toUpperCase()} (${m.delta}%)`,logDetail:`missed (${roll}>${p.hitChance}%): ${m.label} (${m.delta}%)`,causeCode:m.code}
  :{shortBanner:`MISS · WIDE SHOT (${p.hitChance}%)`,logDetail:`missed (${roll}>${p.hitChance}%): Glancing`,causeCode:'WIDE'};
}

export function resolveAttack(s,atk,tgt,ab,forcedRoll=null,imm=false){
 const p=previewAttack(s,atk,tgt,ab),roll=forcedRoll??s.rng.rollPercent(),ally=atk.faction==='ally',st=tgt.statuses,stat=s.stats;
 atk.facing=tgt.x>=atk.x?1:-1;
 const o={hit:false,roll,preview:p,missInfo:null,displacementOutcome:null,chainHits:[],killed:false,totalDamage:0,bossPhased:false,thermalShocked:false,wetSplashTiles:[],counterDamage:0};
 if(roll>p.hitChance){if(tgt.faction==='ally')stat.enemyShotsMissed++;o.missInfo=explainMissReason(p,roll);return o;}

 o.hit=true;o.killed=dmgU(tgt,p.baseDamage).killed;o.totalDamage=p.baseDamage;
 if(p.tethered){st.tethered=0;if(ally)stat.combosTriggered++;}
 if(st.exposed>0)st.exposed=0;
 if(p.highGround&&ally)stat.highGroundHits++;
 if(p.flanked&&ally)stat.flankHits++;
 if(tgt.alive&&ab.appliesStatus)st[ab.appliesStatus]=2;
 if(tgt.alive&&ab.id==='winch_drag'&&ally&&hasRelic(s,'winch_mk2'))st.shredded=2;

 if(tgt.alive&&p.displacement){
  const dp=p.displacement,fx=tgt.x,fy=tgt.y,ld=dp.outcome==='whirlpool'?safeLand(s,tgt,dp.toX,dp.toY,dp.dx,dp.dy,fx,fy):{x:dp.toX,y:dp.toY};
  tgt.x=ld.x;tgt.y=ld.y;if(imm){tgt.renderX=ld.x;tgt.renderY=ld.y;}
  if(p.bossDousePreview){douse(tgt);o.thermalShocked=true;}
  if(dp.extraDamage>0){o.killed=dmgU(tgt,dp.extraDamage).killed||o.killed;o.totalDamage+=dp.extraDamage;if(ally)stat.combosTriggered++;}
  if(dp.collidedUnitId){const c=s.units.find(u=>u.id===dp.collidedUnitId&&u.alive);if(c){o.totalDamage+=R.crash;if(dmgU(c,R.crash).killed&&ally)stat.kills++;}}
  o.displacementOutcome={...dp,fromX:fx,fromY:fy,landedX:ld.x,landedY:ld.y};
 }

 if(ab.conductiveChain){
  const foes=p.conductive.active?p.conductive.chainedUnits:s.units.filter(u=>u.alive&&u.faction!==atk.faction&&u.id!==tgt.id&&adj(u,tgt));
  for(const f of foes){
   if(!f.alive)continue;
   const d=p.chainDmg,cr=dmgU(f,d);o.totalDamage+=d;
   o.chainHits.push({unitId:f.id,unitName:f.name,x:f.x,y:f.y,damage:d,killed:cr.killed,bossPhased:!cr.killed&&chkBoss(f,s.round)});
   if(ally){stat.waterChains++;stat.combosTriggered++;if(cr.killed)stat.kills++;}
  }
  if(ally&&hasRelic(s,'copper_bus')){
   o.wetSplashTiles=wet(s.grid,tgt.x,tgt.y);
   for(const w of o.wetSplashTiles){const u=s.units.find(x=>x.alive&&x.x===w.x&&x.y===w.y&&x.archetype==='boiler_captain');if(u){douse(u);o.thermalShocked=true;}}
  }
 }
 o.bossPhased=!o.killed&&chkBoss(tgt,s.round);
 if(tgt.alive&&p.willTriggerCounter&&atk.alive){st.counter=0;o.counterDamage=R.counter;dmgU(atk,o.counterDamage);}
 if(ally){stat.damageDealt+=o.totalDamage;if(o.killed)stat.kills++;}
 return o;
}
