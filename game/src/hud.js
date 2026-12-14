// Semantic DOM HUD: initiative bar, SVG hydraulic relics, Move+Strike forecast & victory plaque.
import { getAbility, isAbilityReady } from './abilities.js';
import { getEffectiveArmor, previewAttack } from './combat.js';
import { previewGateToggle } from './hydraulics.js';
import { MAPS } from './maps.js';
import { getRelic } from './relics.js';
import { computeMissionRank, getActiveUnit, getContiguousReadyAllies, getUnitById } from './state.js';
import { getTile, hasSteamAt } from './terrain.js';

export function renderHud(state, handlers) { return syncHud(state, handlers); }
export function showBannerToast(message) { return updateBannerToast(message); }

const FOE={r:'Pik',i:'Arq',a:'Bru',o:'Cap'};
const SVG={high_head:'M1 9q3-4 7 0t7 0M1 13q3-4 7 0t7 0M8 2v4',copper_bus:'M9 1L3 9h4l-1 6 7-8H9z',steam_condenser:'M3 12h9a3 3 0 0 0 0-6 4 4 0 0 0-8-1 3 3 0 0 0-1 7z',winch_mk2:'M8 2v11M5 5h6M3 10a5 5 0 0 0 10 0',brass_sextant:'M8 2l5 10H3zM8 5v7M4 11a6 6 0 0 0 8 0',kinetic_valve:'M8 3a5 5 0 1 0 .1 0M8 1v14M1 8h14'};
const $=i=>document.getElementById(i),E=i=>{const e=$(i);e.innerHTML='';return e;},T=(i,v)=>($(i).textContent=v),H=(i,v)=>($(i).innerHTML=v),C=(i,c,v)=>$(i).classList.toggle(c,v),V=(i,on)=>C(i,'hidden',!on);
const D=(c,h)=>`<div class="${c}">${h}</div>`,K=(c,h)=>D('col '+c,h),L=h=>D('row btw line',h),R=(l,v,c='')=>L(`<span>${l}</span><span class="${c}">${v}</span>`),M=(l,v,c)=>K('met',`<span>${l}</span><b class="${c}">${v}</b>`);
const isA=u=>u.faction==='ally',sgn=v=>`${v>0?'+':''}${v}`,svg=r=>`<svg class="rsvg" viewBox="0 0 16 16" stroke="${r.color}"><path d="${SVG[r.id]||''}"/></svg>`,at=(s,x,y)=>s.units.find(u=>u.alive&&u.x===x&&u.y===y);
const relH=(r,eq)=>D('row',`<span class="row ctr med">${svg(r)}</span><b>${r.name}</b>`)+`<i>${eq?'★ EQUIPPED':r.tag}</i><p>${r.desc}</p>`;
const rngT=a=>{const t=a.targetType;return t==='self'?'Self':`Rng ${a.minRange===a.maxRange?a.maxRange:`${a.minRange}-${a.maxRange}`} · ${{t:'Tile',g:'Gate/Self'}[t[0]]||(t[5]?'Foe/Gate':'Foe')}`;};
const same=(h,d)=>d.label===h.label||(/^(Tether|Flank)/.test(h.label)&&d.label[0]===h.label[0]);
const btn=(p,c,h,fn,t)=>{const b=document.createElement('button');b.className=c;b.innerHTML=h;if(t)b.title=t;if(fn)b.onclick=fn;return p.appendChild(b);};
function updateBannerToast(m){V('toast',m);if(m)T('toast',m);}

function syncHud(s,h){
 const {units:us,outcome:oc,isSkirmish:sk,stageIndex:si,round:rd,parTurns:pt,mapName:mn}=s,foes=us.filter(u=>u.alive&&!isA(u)).length,mst=s.difficulty==='master',act=getActiveUnit(s),en=act&&!isA(act);
 for(const[i,t]of[['stage',sk?`Skirmish #${s.skirmishSeed||101}`:`${si+1}/${MAPS.length} · ${mn}`],['goal',foes?`${foes} Dredge Left${mst?' · MASTER':''}`:'Canal Secured'],['round',`R${rd}`],['phase',en?'DREDGE':'GUILD'],['btn-difficulty',mst?'Master':'Std']])T(i,t);
 $('stage-select').value=sk?'skirmish':String(si);
 C('phase','enemy',!!en);C('btn-difficulty','mst',mst);C('btn-threat','lit',!!s.showThreat);V('title-overlay',s.showTitle);V('resmod',oc);
 const rdy=new Set(getContiguousReadyAllies(s).map(u=>u.id)),q=E('queue'),aid=s.activeUnitId;let idx=1;
 for(const id of s.turnOrder){
  const u=getUnitById(s,id);if(!u?.alive)continue;
  const bs=u.isBoss,tg=bs?'BOS':isA(u)?u.name.slice(0,3):FOE[u.archetype[1]]||u.sigil;
  btn(q,`col ctr turn-chip ${u.faction}${bs?' boss':''}${rdy.has(id)&&id!==aid?' swap':''}${id===aid?' active':''}${u.actedThisRound?' acted':''}`,D('row',`<i>${idx++}</i><b>${tg}</b>`)+D('hpbar',`<div style="width:${u.hp>0?u.hp*100/u.maxHp|0:0}%"></div>`),()=>h.onSelectUnitChip(id),`${u.name} ${u.hp}/${u.maxHp}`);
 }
 const gs=E('gates'),hg=h.onHoverGatePill;
 for(const g of s.gates){const b=btn(gs,`row gate-pill ${g.open?'open':'shut'}`,`<span class="lamp"></span><span>${g.name}: ${g.open?'OPEN · FLOODED':'SHUT · DRY'}</span>`);if(hg){b.onmouseenter=()=>hg(g.id);b.onmouseleave=()=>hg(null);}}
 const rel=(s.relics||[]).map(getRelic).filter(Boolean);V('relics',rel.length);
 if(rel.length)H('relics',rel.map(r=>`<div class="row rpil" title="${r.desc}">${svg(r)}<span>${r.shortName}</span></div>`).join(''));
 const th=s.tutorialHint,sh=th&&!s.showTitle&&!oc;V('hintbar',sh);if(sh)H('hint',`<b>${th.title}:</b> ${th.text}`);
 renderForecast(s,act);
 const f=s.hoverTile||s.cursorTile||{x:0,y:0},tl=getTile(s.grid,f.x,f.y);T('coord',`${f.x}, ${f.y}`);
 if(tl){
  const u=at(s,f.x,f.y);
  let out=L(`<b>${tl.name}</b><span>Elv ${tl.elevation} · Move ${tl.passable?tl.moveCost:'×'}</span>`)+(hasSteamAt(s,f.x,f.y)?L('<b class="volt">Steam Cloud</b><span class="neg">-35% Hit</span>'):'');
  if(u)out+=D('sep','')+(u.isBoss?D('bbar',u.statuses?.thermalShock?'THERMAL SHOCK (+4)':u.bossPhase>1?'PHASE 2 · OVERPRESSURE':'FLOOD TO QUENCH'):'')+L(`<b>${u.name}</b><span>${u.hp}/${u.maxHp} HP${u.shield?` +${u.shield}`:''}</span>`)+R(u.className,`Arm ${getEffectiveArmor(s,u)} · Eva ${u.evade}%`)+(u.intent?L(`<span>Intent</span><b class="neg">${u.intent.label}</b>`):'');
  else out+=`<p class="note">${tl.summary}</p>`;
  H('insp',out);
 }
 H('clog',s.combatLog.slice(0,6).map(e=>`<li class="${e.tone}">[R${e.round}] ${e.text}</li>`).join(''));
 if(act){
  const au=act.actionUsedThisTurn,mv=act.movedThisTurn,pl=!en&&!s.busy&&!oc,can=pl&&!au,bar=E('skills');
  H('unit',D(`row ctr sigil ${act.faction}`,act.sigil)+K('sum',`<b>${act.name} · ${act.className}</b><span>HP ${act.hp}/${act.maxHp}${act.shield?` (+${act.shield})`:''} · ${mv?'Moved':`Move ${act.moveRemaining??act.move}`} · ${au?'Acted':'Ready'}</span>`));
  for(const id of act.abilities){const ab=getAbility(id),cd=act.cooldowns[id]|0,b=btn(bar,`col ctr ability-btn${s.selectedAbilityId===id?' sel':''}`,D('row btw',`<b>[${ab.hotkey}] ${ab.name}</b><i>${cd?`CD ${cd}`:rngT(ab)}</i>`)+`<span>${ab.shortDesc}</span>`,()=>h.onSelectAbility(id));b.disabled=!(can&&isAbilityReady(act,id));}
  $('btn-undo').disabled=!(can&&s.undoSnapshot);$('btn-cycle').disabled=!(can&&!mv&&rdy.size>1);$('btn-end-turn').disabled=!pl;
 }
 if(!oc)return;
 const won=oc==='victory',st0=s.stats;C('rank','defeat',!won);
 for(const[i,t]of[['rank',computeMissionRank(s)],['resey',sk?`HARBOR SKIRMISH #${s.skirmishSeed} · ${s.difficulty.toUpperCase()}`:won?'SLUICEWARD GUILD COMMENDATION':'AFTER-ACTION REPORT'],['reshead',won?(si===MAPS.length-1&&!sk?'CITADEL LIBERATED':'VICTORY'):'SQUAD OVERRUN'],['ressub',won?`${mn} secured in ${rd} rounds (Par ${pt}).`:`${mn} held by Iron Dredge.`],['btn-result-next',sk?'Next Skirmish':'Next Lock Sector']])T(i,t);
 H('stats',[['Rounds',`${rd}/${pt}`],['Damage',st0.damageDealt],['Combos',st0.combosTriggered],['Misses',st0.enemyShotsMissed]].map(([l,v])=>K('stat',`<span>${l}</span><b>${v}</b>`)).join(''));
 H('squad',us.filter(isA).map(u=>D(`surv${u.alive?'':' fallen'}`,`${u.name} · ${u.hp}/${u.maxHp}`)).join(''));
 const box=$('draft'),dr=s.relicDraft,hasDr=won&&dr?.options?.length,hasRl=rel.length;
 V('draft',hasDr||hasRl);V('btn-result-next',won&&(sk||si<MAPS.length-1));
 if(hasDr||hasRl){
  box.innerHTML=D('row btw dhead',hasDr?`<b>Draft 1 Hydraulic Relic</b><span>${dr.chosenId?'Equipped':'Choose'}</span>`:'<b>Equipped Relics</b>')+D('tri','');
  const g=box.lastElementChild;
  if(hasDr)for(const r of dr.options)btn(g,`col rel${dr.chosenId===r.id?' sel':''}`,relH(r,dr.chosenId===r.id),()=>h.onChooseRelic?.(r.id));
  else g.innerHTML=rel.map(r=>K('rel sel',relH(r,0))).join('');
 }
}

function renderForecast(s,act){
 const bd=$('fcbad'),setB=(t,c='')=>{bd.textContent=t;bd.className=c;},g=s.hoverGatePreview||(s.hoverGateId&&previewGateToggle(s,s.hoverGateId));
 if(g&&!s.outcome){
  T('fctit',g.gateName);setB(g.willOpen?'FLOOD SURGE':'DRAIN','combo');
  const rs=g.sweeps.length?g.sweeps.map(w=>R(w.unitName,`-${w.damage} HP${w.lethal?' KO':''}`,'combo')).join(''):R('Spillway',g.willOpen?'Conductive Water':'Dry Stone','volt');
  return H('fcbod',D('two',M('Flood Tiles',g.affectedTiles.length,'high')+M('Swept',g.sweeps.length,'dmg'))+K('list',rs+(g.bossShockIds?.length?R('Boiler Boss','THERMAL SHOCK +4','volt'):'')+(g.canTriggerNow===false?R('Trigger','Crank / Pulse','combo'):'')));
 }
 const mv=s.moveAttackPreview;let pv=mv?.attackPreview,tg=pv&&getUnitById(s,pv.targetId);
 const ab=pv?.ability||getAbility(s.selectedAbilityId),fm=mv?.isMoveAndStrike&&pv,ht=s.hoverTile;
 if(!pv&&act&&isA(act)&&ht&&ab&&s.validTargets.has(`${ht.x},${ht.y}`)){tg=at(s,ht.x,ht.y);if(tg&&!isA(tg))pv=previewAttack(s,act,tg,ab);}
 if(!pv||!tg){T('fctit',ab?ab.name:'Combat Forecast');setB(ab?rngT(ab):'Ready');return H('fcbod',`<p class="note">${ab?`${ab.shortDesc}. `:''}Hover foe or gate.</p>`);}
 const {hitFactors:hf,dmgFactors:df,hitChance:hc,conductive:cv}=pv,cb=cv.active||pv.tethered||pv.flanked||pv.thermalShock,pre=fm?'MOVE → ':'';
 T('fctit',ab.name);setB(pv.lethal?`${pre}LETHAL`:cb?`${pre}COMBO`:fm?'MOVE → STRIKE':ab.tag,pv.lethal?'lethal':cb||fm?'combo':'');
 const rs=[],add=(l,v,c)=>rs.push(R(l,v,c));let sum=0;
 for(const f of hf){sum+=f.delta;const p=df.find(d=>same(f,d)),bs=f.kind==='base';add(f.label,bs?`${f.delta}%`:`${sgn(f.delta)}%${p?` / +${p.delta} Dmg`:''}`,bs?'':f.kind);}
 const sm=Math.round(sum);if(sm!==hc)add('Hit Clamp',`${sm}% → ${hc}%`,'combo');
 for(const f of df)if(f.kind!=='base'&&!hf.some(h=>same(h,f)))add(f.label,`${sgn(f.delta)} Dmg`,f.kind||'combo');
 if(cv.chainedUnits.length)add(`Water Chain (${cv.chainedUnits.length} wet)`,`+${pv.chainDmg??4} Dmg ea`,'volt');
 if(pv.willTriggerCounter)add('Pike Counter','-2 HP melee','neg');
 H('fcbod',L(`<b>→ ${tg.name}</b><span>${tg.hp}/${tg.maxHp} HP</span>`)+D('two',M('Hit Chance',`${hc}%`,hc>=80?'high':hc>=55?'mid':'low')+M('Total Damage',pv.totalDamage,'dmg'))+K('list',rs.slice(0,7).join('')));
}