// HUD: ribbon, SVG relics, forecast, Boss & brass plaque.
import{getAbility as abBy,isAbilityReady as abOk}from'./abilities.js';
import{getEffectiveArmor as effArm,previewAttack as atkP}from'./combat.js';
import{previewGateToggle as gateP}from'./hydraulics.js';
import{MAPS}from'./maps.js';
import{getRelic}from'./relics.js';
import * as S from'./state.js';
import{getTile as gT,hasSteamAt}from'./terrain.js';

const $=i=>document.getElementById(i),T=(i,v)=>{$(i).textContent=v;},H=(i,v)=>{$(i).innerHTML=v;},C=(i,c,v)=>$(i)?.classList.toggle(c,v);
const D=(c,h='')=>`<div class="${c}">${h}</div>`,sg=n=>(n>0?'+':'')+n;
const mk=(p,c,h,fn,ti)=>{const e=document.createElement('button');e.type='button';e.className=c;e.innerHTML=h;if(ti)e.title=ti;if(fn)e.onclick=fn;p.appendChild(e);return e;};
const SH={dredge_pike:'Pik',rivet_marksman:'Arq',ballast_bruiser:'Bru',boiler_captain:'Cap'};
const TT={self:'Self',tile:'Tile',enemy:'Foe',enemy_or_gate:'Foe/Gate',gate_or_self:'Gate/Self'},K={neg:'fn',combo:'fco',volt:'fv',pos:'fp'};
const IC={h:'M1 9c2-3 4-3 6 0s4 3 6 0M1 13c2-3 4-3 6 0s4 3 6 0M8 2v4',c:'M9 1L3 9h4l-1 6 7-8H9z',s:'M4 12h8a3 3 0 0 0 0-6 4 4 0 0 0-7-1 2.5 2.5 0 0 0-1 7z',w:'M8 2v11M5 5h6M3 10a5 5 0 0 0 10 0',b:'M8 2l5 10H3zM8 5v7M4 11a6 6 0 0 0 8 0',k:'M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3zm0-2v14M1 8h14'};
const ico=r=>`<svg class="ri" viewBox="0 0 16 16" stroke="${r.color}"><path d="${IC[r.id[0]]??''}"/></svg>`;
const rw=(l,v,c='')=>D('fr',`<span>${l}</span><span class="${c}">${v}</span>`),ir=(a,b)=>D('ir',a+b);
const st=(l,v)=>D('st',`<span>${l}</span><b>${v}</b>`),fm=(l,v,c)=>D('fm',`<span class="ml">${l}</span><span class="mv ${c}">${v}</span>`);
const rTxt=a=>a.targetType==='self'?'Self':`${a.minRange===a.maxRange?`Rng ${a.maxRange}`:`Rng ${a.minRange}-${a.maxRange}`} · ${TT[a.targetType]??'Foe'}`;
const rCard=(r,eq)=>D('rn',`${ico(r)}<span>${r.name}</span>`)+D('rtg',eq?'★ EQUIPPED':r.tag)+D('rds',r.desc);
const sameF=(h,d)=>d.label===h.label||(h.label==='Tethered Primer'&&d.label==='Tether Combo')||(h.label==='Flank Angle'&&d.label==='Flank Strike');

export function renderHud(s,h){
 const {units:us,difficulty:df,isSkirmish:sk,stageIndex:si,relics:rl,tutorialHint:th,outcome:oc,gates,combatLog:cl}=s;
 const left=us.filter(u=>u.alive&&u.faction==='enemy').length,ms=df==='master';
 T('sl',sk?`Skirmish #${s.skirmishSeed??101}`:`${si+1}/${MAPS.length} · ${s.mapName}`);
 T('ol',left>0?`${left} Dredge Left${ms?' · MASTER':''}`:'Canal Secured');
 const sel=$('stage-select'),v=sk?'skirmish':String(si);if(sel&&sel.value!==v)sel.value=v;
 const db=$('btn-difficulty');if(db){db.textContent=ms?'Master':'Std';db.classList.toggle('mon',ms);}
 C('btn-threat','active-toggle',!!s.showThreat);
 renderRibbon(s,h);
 const hs=$('hs');hs.innerHTML='';
 for(const g of gates){const b=mk(hs,`gate-pill ${g.open?'open':'shut'}`,`<span class="gl"></span><span>${g.name}: ${g.open?'OPEN · FLOODED':'SHUT · DRY'}</span>`,0,'Hover to preview flow');b.onmouseenter=()=>h.onHoverGatePill?.(g.id);b.onmouseleave=()=>h.onHoverGatePill?.(null);}
 const rList=(rl??[]).map(getRelic).filter(Boolean);C('rs','hidden',!rList.length);
 if(rList.length)H('rs',rList.map(r=>`<div class="rp" title="${r.name}: ${r.desc}">${ico(r)}<span>${r.shortName}</span></div>`).join(''));
 const showH=!!(th&&!s.showTitle&&!oc);C('tb','hidden',!showH);if(showH)H('tt',`<b>${th.title}:</b> ${th.text}`);
 renderForecast(s);renderInspector(s);
 H('cl',cl.slice(0,6).map(i=>`<li class="le log-${i.tone}">[R${i.round}] ${i.text}</li>`).join(''));
 renderDock(s,h);renderModals(s,h);
}

function renderRibbon(s,h){
 T('rc',`R${s.round}`);
 const isE=S.getActiveUnit(s)?.faction==='enemy',ph=$('pi'),aid=s.activeUnitId;ph.textContent=isE?'DREDGE':'GUILD';ph.classList.toggle('en',!!isE);
 const sw=new Set(S.getContiguousReadyAllies(s).map(u=>u.id)),q=$('tq');q.innerHTML='';let n=1;
 for(const id of s.turnOrder){
  const u=S.getUnitById(s,id);if(!u?.alive)continue;
  const {faction:fc,isBoss:bs,actedThisRound:ac,archetype:ar,sigil,hp,maxHp,name,className:cn}=u,ok=sw.has(id)&&id!==aid;
  mk(q,`turn-chip ${fc}${bs?' boss':''}${ok?' sw':''}${id===aid?' active':''}${ac?' acted':''}`,
   D('tct',`<span class="ti">${n++}</span><span class="ts">${bs?'BOS':fc==='ally'?name.slice(0,3):SH[ar]??sigil}</span>`)+D('thp',`<div class="thf" style="width:${Math.max(0,hp/maxHp*100|0)}%"></div>`),
   ()=>h.onSelectUnitChip(id),`${name} (${cn}) ${hp}/${maxHp} HP${ok?' — Switch':' — Inspect'}`);
 }
}

function renderForecast(s){
 const bg=$('fb'),a=S.getActiveUnit(s),hv=s.hoverTile,ab=abBy(s.selectedAbilityId);bg.className='fb';
 const setB=(t,c)=>{bg.textContent=t;if(c)bg.classList.add(c);};
 const gp=s.hoverGatePreview??(s.hoverGateId?gateP(s,s.hoverGateId):null);
 if(gp&&!s.outcome){
  const {gateName:gn,willOpen:wo,sweeps:sw,affectedTiles:at,bossShockIds:bs,canTriggerNow:ct}=gp;
  T('ft',gn);setB(wo?'FLOOD SURGE':'DRAIN','combo');
  const rs=sw.length?sw.map(q=>rw(q.unitName,`-${q.damage} HP${q.lethal?' KO':''}`,'fco')).join(''):rw('Spillway',wo?'Conductive Water':'Dry Stone','fv');
  const ex=(bs?.length?rw('Boiler Boss','THERMAL SHOCK +4','fv'):'')+(ct===false?rw('Trigger','Use Crank / Pulse','fco'):'');
  return H('fbo',D('g2',fm('Flood Tiles',at.length,'hi')+fm('Swept',sw.length,'dv'))+D('fl',rs+ex));
 }
 const tgt=a?.faction==='ally'&&hv&&ab&&s.validTargets.has(`${hv.x},${hv.y}`)?s.units.find(u=>u.alive&&u.faction!==a.faction&&u.x===hv.x&&u.y===hv.y):null;
 if(!tgt){T('ft',ab?ab.name:'Forecast');setB(ab?rTxt(ab):'Ready');return H('fbo',`<p class="mn">${ab?`${ab.shortDesc}. Hover foe or gate for math.`:'Hover foe or brass gate.'}</p>`);}
 const p=atkP(s,a,tgt,ab),{conductive:cn,hitFactors:hf,dmgFactors:df,hitChance:hc,totalDamage:td}=p,cm=cn.active||p.tethered||p.flanked||p.thermalShock;
 T('ft',ab.name);setB(p.lethal?'LETHAL':cm?'COMBO':ab.tag,p.lethal?'lethal':cm?'combo':'');
 const rs=[];let raw=0;
 for(const f of hf){const {label:l,delta:dl,kind:k}=f,d=df.find(x=>sameF(f,x));raw+=dl;rs.push(rw(l,k==='base'?`${dl}%`:`${sg(dl)}%${d?` / +${d.delta} Dmg`:''}`,K[k]??''));}
 if(Math.round(raw)!==hc)rs.push(rw('Hit Clamp',`${Math.round(raw)}% → ${hc}%`,'fco'));
 for(const f of df)if(f.kind!=='base'&&!hf.some(x=>sameF(x,f)))rs.push(rw(f.label,`${sg(f.delta)} Dmg`,K[f.kind]??'fco'));
 if(cn.chainedUnits.length)rs.push(rw(`Water Chain (${cn.chainedUnits.length} wet)`,`+${p.chainDmg??4} Dmg ea`,'fv'));
 if(p.willTriggerCounter)rs.push(rw('Pike Counter','-2 HP melee','fn'));
 H('fbo',D('ft',`<b>→ ${tgt.name}</b><span>${tgt.hp}/${tgt.maxHp} HP</span>`)+D('g2',fm('Hit Chance',`${hc}%`,hc>=80?'hi':hc>=55?'md':'lo')+fm('Total Damage',td,'dv'))+D('fl',rs.slice(0,7).join('')));
}

function renderInspector(s){
 const f=s.hoverTile??s.cursorTile??{x:0,y:0},t=gT(s.grid,f.x,f.y);T('ic',`${f.x}, ${f.y}`);if(!t)return H('ib','');
 const u=s.units.find(x=>x.alive&&x.x===f.x&&x.y===f.y);
 let o=ir(`<b>${t.name}</b>`,`<span>Elv ${t.elevation} · Move ${t.passable?t.moveCost:'×'}</span>`);
 if(hasSteamAt(s,f.x,f.y))o+=ir('<b class="fv">Steam Cloud</b>','<span class="fn">-35% Hit</span>');
 if(u){
  const {name,className:cn,hp,maxHp,shield:sh,isBoss:bs,statuses:us,evade:ev,intent:it,bossPhase:bp}=u;
  const bb=bs?D('bb',us?.thermalShock?'DOUSED · THERMAL SHOCK (+4)':(bp??1)>=2?'BOSS PHASE 2 · OVERPRESSURE':'BOSS · DOUSE TO QUENCH'):'';
  o+=D('dv')+bb+ir(`<b>${name}</b>`,`<span>${hp}/${maxHp} HP${sh>0?` +${sh}`:''}</span>`)+ir(`<span>${cn}</span>`,`<span>Arm ${effArm(s,u)} · Eva ${ev}%</span>`)+(it?ir('<span>Intent</span>',`<b class="fn">${it.label}</b>`):'');
 }else o+=`<p class="mn">${t.summary}</p>`;
 H('ib',o);
}

function renderDock(s,h){
 const a=S.getActiveUnit(s);if(!a)return;
 const {faction:fc,sigil,name,className:cn,hp,maxHp:mh,shield:sh,movedThisTurn:mvT,moveRemaining:mvR,move,actionUsedThisTurn:acT,abilities:abL,cooldowns:cds}=a;
 const mv=mvT?'Moved':`Move ${mvR??move}`,bar=$('ab'),ply=fc==='ally'&&!s.busy&&!s.outcome,canA=ply&&!acT;bar.innerHTML='';
 H('au',D(`sg ${fc}`,sigil)+D('us',D('ut',`${name} · ${cn}`)+D('ust',`HP ${hp}/${mh}${sh>0?` (+${sh})`:''} · ${mv} · ${acT?'Acted':'Ready'}`)));
 for(const id of abL){
  const ab=abBy(id),cd=cds[id]??0;
  const b=mk(bar,`ability-btn${s.selectedAbilityId===id?' selected':''}`,D('at',`<span class="an">[${ab.hotkey}] ${ab.name}</span><span class="am">${cd>0?`CD ${cd}`:rTxt(ab)}</span>`)+D('ad',ab.shortDesc),()=>h.onSelectAbility(id));
  b.disabled=!(canA&&abOk(a,id));
 }
 $('btn-undo').disabled=!(canA&&s.undoSnapshot);
 $('btn-cycle').disabled=!(canA&&!mvT&&S.getContiguousReadyAllies(s).length>1);
 $('btn-end-turn').disabled=!ply;
}

function renderModals(s,h){
 const {isSkirmish:sk,stageIndex:si,difficulty:df,relics:rl,round:rd,parTurns:pt,mapName:mn,stats:x,outcome:oc,relicDraft:dr}=s;
 C('title-overlay','hidden',!s.showTitle);C('result-overlay','hidden',!oc);if(!oc)return;
 const won=oc==='victory',rk=$('rrk');rk.textContent=S.computeMissionRank(s);rk.classList.toggle('defeat',!won);
 T('re',sk?`HARBOR SKIRMISH #${s.skirmishSeed} · ${df.toUpperCase()}`:won?'SLUICEWARD GUILD COMMENDATION':'SLUICEWARD AFTER-ACTION REPORT');
 T('rh',won?(si===MAPS.length-1&&!sk?'CITADEL LIBERATED':'CANAL SECURED'):'SQUAD OVERRUN');
 T('rsu',won?`${mn} cleared in ${rd} rounds (Par ${pt}).`:`${mn} held by Dredge. Exploit the sluices.`);
 H('rst',[['Rounds',`${rd} / ${pt}`],['Damage',x.damageDealt],['Combos',x.combosTriggered],['Flood Sweeps',x.floodSweeps],['Water Chains',x.waterChains],['Shots Missed',x.enemyShotsMissed]].map(a=>st(...a)).join(''));
 H('rsv',s.units.filter(u=>u.faction==='ally').map(u=>D(`sv${u.alive?'':' fallen'}`,`${u.name} · ${u.hp}/${u.maxHp} HP`)).join(''));
 const db=$('rdb'),hasD=won&&dr?.options?.length;C('rdb','hidden',!hasD&&!rl?.length);
 if(hasD){
  H('rdb',D('rdh',`Draft 1 Hydraulic Relic <span>${dr.chosenId?'Equipped':'Choose 1'}</span>`)+D('g3'));
  for(const r of dr.options){const eq=dr.chosenId===r.id;mk(db.lastChild,`rcd2${eq?' chosen':''}`,rCard(r,eq),()=>h.onChooseRelic?.(r.id));}
 }else if(rl?.length)H('rdb',D('rdh','Equipped Guild Relics')+D('g3',rl.map(getRelic).filter(Boolean).map(r=>D('rcd2 chosen',rCard(r,0))).join('')));
 const nb=$('btn-result-next');nb.textContent=sk?'Next Skirmish':'Next Lock Sector';
 nb.style.display=won&&(sk||si<MAPS.length-1)?'inline-flex':'none';
}

export function showBannerToast(text){C('bt','hidden',!text);if(text)T('bt',text);}
