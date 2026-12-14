// Overlays, gate flow, forked arcs & zero-overlap callouts.
import{getAbility as abBy}from'./abilities.js';
import{drawRoundedRect as rr,isoDiamond as isoD,isoProject as isoP,tracePoly as tp}from'./board-geometry.js';
import{previewAttack as atkP}from'./combat.js';
import{previewGateToggle as gateP}from'./hydraulics.js';
import{computeAbilityTargets as abTgt,findShortestPath as sPath}from'./pathfinding.js';
import{getActiveUnit as actU,getUnitById as uBy}from'./state.js';
import{getDirectionalCover as dCov,getTile as gT}from'./terrain.js';

const ED=[[0,-1,0,1],[1,0,1,2],[0,1,2,3],[-1,0,3,0]],F='"Avenir Next",system-ui,sans-serif',TAU=6.2832;
const OF=[[0,0],[0,-22],[0,-46],[0,-72],[0,32]];
for(const [x,y]of [[44,-18],[76,8],[58,-40],[88,-16],[88,-48],[128,-24],[52,24]])OF.push([x,y],[-x,y]);
const {sin,cos,min,max,abs,round,hypot,atan2}=Math,cl=(v,a,b)=>max(a,min(b,v));
const ln=(c,a,b,x,y)=>{c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();};
const arc=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();};
const fl=(c,f,s,w,d)=>{if(f){c.fillStyle=f;c.fill();}if(s){c.strokeStyle=s;if(w)c.lineWidth=w;if(d)c.setLineDash(d);c.stroke();}};
const pj=(tf,g,x,y)=>{const p=isoP(tf,x,y,gT(g,x,y)?.elevation??1);return[p.cx,p.cy];};
const foes=us=>us.filter(u=>u.alive&&u.faction==='enemy'),foeAt=(us,f,x,y)=>us.find(u=>u.alive&&u.faction!==f&&u.x===x&&u.y===y);
const tag=(o,cx,cy,ax,ay,tx,bg,fg,pr=2,al=1)=>o.push({cx,cy,ax,ay,tx,bg,fg:fg||'#fffdf7',pr,al});
const box=(o,a,b,x,y,p=0)=>o.push({x:min(a,x)-p,y:min(b,y)-p,w:abs(a-x)+p*2,h:abs(b-y)+p*2});
const pF=(c,pts,f,st,lw=2,d=[])=>{c.save();tp(c,pts);fl(c,f,st,lw,d);c.restore();};
const stP=(c,pts,cl0,lw,bl=0,d=[])=>{c.save();c.strokeStyle=cl0;c.lineWidth=lw;c.lineCap=c.lineJoin='round';c.setLineDash(d);if(bl){c.shadowColor=cl0;c.shadowBlur=bl;}c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore();};
const ovA=(a,b,p=4)=>max(0,min(a.x+a.w+p,b.x+b.w)-max(a.x-p,b.x))*max(0,min(a.y+a.h+p,b.y+b.h)-max(a.y-p,b.y));

function contour(c,tf,t,ks,f,st,lw=2,d=[]){
 const {cx,cy}=isoP(tf,t.x,t.y,t.elevation),dm=isoD(tf,cx,cy,1.5);
 c.save();if(f){tp(c,dm);fl(c,f);}c.strokeStyle=st;c.lineWidth=lw;c.setLineDash(d);
 for(const [dx,dy,e0,e1]of ED)if(!ks.has(`${t.x+dx},${t.y+dy}`))ln(c,dm[e0].x,dm[e0].y,dm[e1].x,dm[e1].y);
 c.restore();
}

export function buildOverlayContext(s){
 const {units:us,grid:g,hoverTile:hv,validTargets:vt,outcome:oc,hoverGatePreview:hgp,hoverGateId:hgi}=s;
 const a=actU(s),al=a?.faction==='ally'&&!oc,th=new Set(),wc=new Set(),gp=new Set(),hk=new Set();
 const mv=al?new Set(s.reachableMap.keys()):new Set(),rg=al?s.rangeTiles:new Set();
 let hp=null,gate=hgp??(hgi?gateP(s,hgi):null);
 for(const h of s.tutorialHint?.highlightTiles??[])hk.add(Array.isArray(h)?`${h[0]},${h[1]}`:`${h.x},${h.y}`);
 if(s.showThreat)for(const f of foes(us)){const ab=abBy(f.abilities[0]);if(ab)for(const k of abTgt(s,f,ab,f).rangeTiles)th.add(k);}
 if(al&&hv){
  const ab=abBy(s.selectedAbilityId),{x,y}=hv,ht=gT(g,x,y);
  if(ht?.gateId&&!gate)gate=gateP(s,ht.gateId);
  if(ab&&vt.has(`${x},${y}`)&&!(ht?.gateId&&ab.canToggleGate)){
   const tgt=foeAt(us,a.faction,x,y);
   if(tgt){hp=atkP(s,a,tgt,ab);if(hp.conductive.active)for(const w of hp.conductive.waterTiles)wc.add(`${w.x},${w.y}`);}
  }
 }
 if(gate)for(const q of gate.affectedTiles)gp.add(`${q.x},${q.y}`);
 return{mv,rg,th,wc,gp,hk,gate,hoverAttackPreview:hp};
}

export function renderTileInterleavedOverlays(c,tf,st,t,ov,tm){
 const {x,y,elevation:ev,gateId}=t,k=`${x},${y}`,{cx,cy}=isoP(tf,x,y,ev),D=(m=1.5)=>isoD(tf,cx,cy,m),d=D(),s=tf.scale;
 const {mv,th,rg,wc,gp,hk,gate}=ov,{effects:ef,mortars:mt,steamClouds:sc,validTargets:vt,outcome:oc}=st;
 for(const [set,f,col,lw,dash]of [[mv,'#269af21c','#54c6ffd1',2],[th,'#dc322424','#f85848bd',1.7,[4,4]],[rg,0,'#ff765cb8',1.8,[6,4]],[wc,`rgba(60,236,255,${.2+sin(tm*6.5)*.06})`,'#78faff',2.2]])if(set.has(k))contour(c,tf,t,set,f,col,lw,dash);
 if(gp.has(k)){
  const op=gate?.willOpen??true,{flowDx:dx=0,flowDy:dy=0}=gate;
  contour(c,tf,t,gp,op?'#1cd6ea52':'#e8ac2c42',op?'#6ef8ff':'#ffd55e',2.4);
  if(dx||dy){const vx=(dx-dy)*10*s,vy=(dx+dy)*5*s,sh=tm*1.4%1-.5,ax=cx+vx*sh*.65,ay=cy+vy*sh*.65,g=atan2(vy,vx),r=6*s;stP(c,[[ax-cos(g-.6)*r,ay-sin(g-.6)*r],[ax+cos(g)*3*s,ay+sin(g)*3*s],[ax-cos(g+.6)*r,ay-sin(g+.6)*r]],op?'#d8feff':'#ffe494',2.2*s);}
 }
 if(hk.has(k))pF(c,D(3*s),0,`rgba(255,222,102,${.55+sin(tm*5.4)*.35})`,2.6*s);
 if(actU(st)?.faction==='ally'&&!oc&&vt.has(k)){const isG=gateId&&abBy(st.selectedAbilityId)?.canToggleGate,p=.75+sin(tm*5.2)*.22;pF(c,D(2.5),isG?'#f4c03a47':'#f24a383d',isG?`rgba(255,220,108,${p})`:`rgba(255,122,96,${p})`,2.5);}
 for(const fx of ef)if(fx.kind==='flood_wave'&&fx.tiles.some(q=>q.x===x&&q.y===y))pF(c,d,`rgba(92,244,255,${fx.sticky?.3:max(0,fx.ttl/fx.maxTtl)*.4})`);
 for(const m of mt)if(abs(x-m.x)+abs(y-m.y)<=m.radius)pF(c,d,`rgba(235,68,34,${.24+sin(tm*6)*.07})`,'#ff7048',1.9,[5,3]);
 if(sc.some(q=>q.x===x&&q.y===y&&q.turns>0))for(let i=0;i<5;i++){
  const px=cx+cos(i*1.3+tm*.55+x)*15*s,py=cy+sin(i*1.6+tm*.65+y)*5.5*s-(6+i%3*3.8)*s,pr=(14+i%3*3.4)*s;
  const g=c.createRadialGradient(px-pr*.28,py-pr*.3,pr*.1,px,py,pr);g.addColorStop(0,'#f8ffffba');g.addColorStop(.55,'#c6eef657');g.addColorStop(1,'#88cada00');
  arc(c,px,py,pr,g);
 }
 const cur=st.hoverTile??st.cursorTile;if(cur?.x===x&&cur?.y===y)pF(c,d,0,'#fffcf0eb',2.2);
}

export function drawLightningArc(c,x1,y1,x2,y2,col='#52f6ff'){
 const dx=x2-x1,dy=y2-y1,len=hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,pts=[[x1,y1]];
 for(let i=1;i<7;i++){const f=i/7,j=(i%2?1:-1)*(5+abs(sin(i*4.7+x1*.09+y2*.07))*7.5);pts.push([x1+dx*f+nx*j,y1+dy*f+ny*j]);}
 pts.push([x2,y2]);
 stP(c,pts,'#2ae8ff4d',8.5,14);stP(c,pts,col,3.1,8);stP(c,pts,'#fff',1.35);
 for(const i of [2,4]){const [px,py]=pts[i],d=i===2?1:-1,br=[[px,py],[px+dx*.1+nx*d*13,py+dy*.1+ny*d*13],[px+dx*.19+nx*d*7,py+dy*.19+ny*d*18]];stP(c,br,col,1.5,5);stP(c,br,'#eefeff',.75);}
 c.save();c.strokeStyle='#d8feff';c.lineWidth=1.4;
 for(let k=0;k<5;k++){const a=k*1.25+x2*.05;ln(c,x2+cos(a)*3,y2+sin(a)*3,x2+cos(a)*10,y2+sin(a)*10);}c.restore();
}

function drawArrow(c,x1,y1,x2,y2,col,braid){
 for(const [cl0,w,d]of braid?[['#182430',5],['#e5b244',2.6],['#fff5cc',1.3,[4,5]]]:[[col,3]])stP(c,[[x1,y1],[x2,y2]],cl0,w,0,d);
 const a=atan2(y2-y1,x2-x1);pF(c,[{x:x2,y:y2},{x:x2-cos(a-.5)*10,y:y2-sin(a-.5)*10},{x:x2-cos(a+.5)*10,y:y2-sin(a+.5)*10}],col);
}

export function renderTacticalArcs(c,tf,st,ov,out){
 const {grid:g,units:us,mortars:mt,steamClouds:sc,hoverTile:hv,outcome:oc}=st,a=actU(st),s=tf.scale,P=(x,y)=>pj(tf,g,x,y),obs=[{x:0,y:0,w:380,h:48}];
 for(const m of mt){
  const [mx,my]=P(m.x,m.y);obs.push({x:mx-34*s,y:my-12*s,w:68*s,h:22*s});
  c.save();rr(c,mx-32*s,my-9*s,64*s,17*s,4);fl(c,'#9e1d12','#ffd280',1.4);
  c.fillStyle='#fff9ee';c.font=`800 ${round(8.8*s)}px ${F}`;c.textAlign='center';c.fillText(`MORTAR · ${m.damage}`,mx,my+3*s);c.restore();
 }
 const stm=sc.filter(q=>q.turns>0);
 if(stm.length){const [sx,sy]=P(stm[0].x,stm[0].y);tag(out,sx-64*s,sy-26*s,sx-16*s,sy-8*s,'STEAM -35%','#0c4e61','#defcff',1);}
 out._obs=obs;
 const curve=([x1,y1],[x2,y2],col,lw,lift=34)=>{c.save();c.strokeStyle=col;c.lineWidth=lw;c.setLineDash([6,4]);c.beginPath();c.moveTo(x1,y1-16*s);c.quadraticCurveTo((x1+x2)*.5,min(y1,y2)-lift*s,x2,y2-16*s);c.stroke();c.restore();};
 if(!oc)for(const f of foes(us))if(f.intent?.kind==='attack'){
  const h=hv?.x===f.x&&hv?.y===f.y;if(!h&&!st.showThreat)continue;
  const v=uBy(st,f.intent.targetId);if(v?.alive)curve(P(f.x,f.y),P(v.x,v.y),h?'#ff604cd9':'#f25c4a70',h?2.4:1.7);
 }
 const v=ov.hoverAttackPreview;
 if(ov.gate&&!oc){
  const gp=ov.gate,gt=st.gates.find(q=>q.id===gp.gateId),hp=gt?P(gt.x,gt.y):hv?P(hv.x,hv.y):null;
  for(const sw of gp.sweeps){const [fx,fy]=P(sw.fromX,sw.fromY),[tx,ty]=P(sw.toX,sw.toY);drawArrow(c,fx,fy-8*s,tx,ty-8*s,'#62f8ff');tag(out,tx,ty-76*s,tx,ty-64*s,`FLOOD -${sw.damage}${sw.lethal?' KO':''}`,'#0a5a68','#e8fcff',3);}
  for(const bid of gp.bossShockIds??[]){const bu=uBy(st,bid);if(bu?.alive){const [bx,by]=P(bu.x,bu.y);tag(out,bx,by-96*s,bx,by-84*s,'THERMAL SHOCK +4!','#0f738a',0,4);}}
  if(hp)tag(out,hp[0],hp[1]-62*s,hp[0],hp[1]-34*s,`${gp.gateName}\n${gp.willOpen?'FLOOD SURGE':'DRAIN CANAL'}`,gp.willOpen?'#0c5460':'#6b470c','#eefdff',3);
  if(!v)return;
 }
 if(!a||a.faction!=='ally'||!hv||oc)return;
 if(st.reachableMap.has(`${hv.x},${hv.y}`)){
  const path=sPath(st.cameFromMap,a.x,a.y,hv.x,hv.y);
  if(path.length>=2){
   stP(c,path.map(q=>P(q.x,q.y)),'#ffd65c',3,0,[7,5]);
   const dst=path.at(-1),dt=gT(g,dst.x,dst.y),[dx,dy]=P(dst.x,dst.y),ab=abBy(st.selectedAbilityId);
   if(ab&&!a.actionUsedThisTurn){c.save();c.strokeStyle='#ffd65c70';c.lineWidth=1.5;c.setLineDash([4,4]);for(const vk of abTgt(st,a,ab,dst).validTargets){const [vx,vy]=vk.split(',').map(Number);if(foeAt(us,a.faction,vx,vy)){const [fx,fy]=P(vx,vy);ln(c,dx,dy-8*s,fx,fy-14*s);}}c.restore();}
   const f0=foes(us)[0],cov=f0?dCov(st,f0,{id:a.id,x:dst.x,y:dst.y,faction:'ally'}):{protected:0};
   const lbl=[dt.elevation>=2&&'▲ HIGH',cov.protected&&'COVER -35%'].filter(Boolean).join(' · ');
   if(lbl)tag(out,dx,dy-30*s,dx,dy-4*s,lbl,'#10283a','#7bf5ff');
   return;
  }
 }
 const tgt=v?uBy(st,v.targetId):null;if(!v||!tgt)return;
 const [ax,ay]=P(a.x,a.y),[hx,hy]=P(tgt.x,tgt.y),dp=v.displacement,cn=v.conductive,topY=hy-(tgt.isBoss?86:66)*s;
 if(dp?.mode==='pull'){drawArrow(c,hx,hy-16*s,ax,ay-16*s,'#ffe285',1);box(obs,ax,ay-22*s,hx,hy-10*s,4);}
 else curve([ax,ay],[hx,hy],cn.active?'#4ef4ff':'#ffd65c',2.6,23);
 if(cn.active)for(const f of cn.chainedUnits){const [fx,fy]=P(f.x,f.y);drawLightningArc(c,hx,hy-18*s,fx,fy-18*s);tag(out,fx,fy-88*s,fx,fy-66*s,`⚡ CHAIN -${v.chainDmg??4}`,'#0b5d76','#e8fcff');}
 if(dp){
  const [dx,dy]=P(dp.toX,dp.toY),o=dp.outcome;drawArrow(c,hx,hy-10*s,dx,dy-10*s,'#ffd65c');box(obs,hx,hy-18*s,dx,dy,8);
  tag(out,dx+34*s,dy+22*s,dx+6*s,dy-2*s,o==='whirlpool'?'WHIRLPOOL +6!':/crash/.test(o)?'CRASH +2':dp.mode==='pull'?'DRAG 2':'PUSH 2','#132a3c','#ffd65c');
 }
 const sub=[cn.chainedUnits.length&&`CHAIN +${cn.chainedUnits.length}`,v.bossDousePreview&&'DOUSE',v.lethal&&'LETHAL'].filter(Boolean);
 tag(out,hx+42*s,topY-16*s,hx+4*s,topY,`${v.hitChance}% HIT · ${v.totalDamage} DMG${sub.length?`\n${sub.join(' · ')}`:''}`,v.lethal?'#b8281c':cn.active?'#0d637d':'#12293b',0,4);
}

export function renderActiveEffects(c,tf,st,out){
 const s=tf.scale,P=(x,y)=>pj(tf,st.grid,x,y);
 for(const {kind:k,sticky:sk,ttl,maxTtl:mt,fromX:x1,fromY:y1,toX:x2,toY:y2,style:sy,color:cl0,missed:ms,x,y,ox,oy,text,bg,fg,priority:pr}of st.effects){
  const a=sk?1:cl(ttl/mt,0,1);
  if(k==='tracer'){
   const [ax,ay]=P(x1,y1),[bx,by]=P(x2,y2);c.save();c.globalAlpha=a;
   if(sy==='volt')drawLightningArc(c,ax,ay-18*s,bx,by-18*s);
   else{
    stP(c,[[ax,ay-18*s],[bx+(ms?18*s:0),by-(ms?30:18)*s]],cl0??'#ff7a4d',3,0,ms?[7,5]:[]);
    if(ms){if(out._obs)for(const t of [.35,.68])out._obs.push({x:ax+(bx-ax)*t-16,y:ay+(by-ay)*t-22*s-16,w:32,h:32});c.strokeStyle='#ffeb85';c.lineWidth=1.9;for(let i=0;i<6;i++){const g=i/6*TAU;ln(c,bx+cos(g)*5*s,by-22*s+sin(g)*5*s,bx+cos(g)*12*s,by-22*s+sin(g)*12*s);}}
   }
   c.restore();
  }else if(k==='callout'){
   const [px,py]=P(x,y);tag(out,px+(ox??0)*s,py-(oy??84)*s-(sk?0:(1-a)*24),px,py-64*s,text,bg??'#12293b',fg,pr??3,a);
  }
 }
}

export function spawnParticles(st,x,y,color,n=12,sp0=42){
 for(let i=0;i<n;i++){const a=i/n*TAU+st.rng.next()*.5,sp=sp0*(.45+st.rng.next()*.75);st.particles.push({x,y,ox:0,oy:-12,vx:cos(a)*sp,vy:sin(a)*sp*.6-28,color,size:2.5+st.rng.next()*2.4,ttl:.55,maxTtl:.65});}
}

export function updateAndRenderParticles(c,tf,st,dt){
 st.particles=st.particles.filter(p=>(p.ttl-=dt)>0);
 for(const p of st.particles){
  p.ox+=p.vx*dt;p.oy+=p.vy*dt;p.vy+=110*dt;
  const [bx,by]=pj(tf,st.grid,round(p.x),round(p.y));c.save();c.globalAlpha=max(0,p.ttl/p.maxTtl);arc(c,bx+p.ox*tf.scale,by+p.oy*tf.scale,p.size*tf.scale,p.color);c.restore();
 }
}

export function renderCalloutsNoOverlap(c,list,cw,ch,sc,forbidden=[]){
 if(!list.length)return;
 const fs=round(10.3*max(.88,sc)),placed=[],fn=n=>`800 ${n}px ${F}`;
 const obs=[...(list._obs??[]),...forbidden.map(o=>o.kind==='unit'?{x:o.x-3,y:o.y-6,w:o.w+6,h:o.h+6}:o)];
 c.save();c.font=fn(fs);
 for(const q of [...list].sort((a,b)=>(b.pr??1)-(a.pr??1))){
  const ls=String(q.tx).split('\n'),w=max(...ls.map(l=>c.measureText(l).width))+16,h=ls.length>1?32:21;
  let best=null,bs=Infinity;
  for(const [dx,dy]of OF){
   const r={x:cl(q.cx+dx-w*.5,12,cw-w-12),y:cl(q.cy+dy-h*.5,46,ch-h-12),w,h};
   let sc2=(dx*dx+dy*dy)*.04+(dy>14?75:0);
   for(const p of placed)sc2+=ovA(r,p,6)*26;
   for(const o of obs)sc2+=ovA(r,o,6)*32;
   if(sc2<bs){bs=sc2;best={...q,...r,ls};if(sc2<4)break;}
  }
  placed.push(best);
 }
 for(const {x,y,w,h,ax,ay,ls,bg,fg,al}of placed){
  const mx=x+w*.5;c.save();c.globalAlpha=al??1;
  if(ax!==undefined&&hypot(mx-ax,y+h*.5-ay)<190){
   const px=cl(ax,x+8,x+w-8),py=ay<y?y:ay>y+h?y+h:y+h*.5;
   c.strokeStyle='#fff8e4c7';c.lineWidth=1.3;ln(c,px,py,ax,ay);arc(c,ax,ay,2.5,'#fff5d6');
  }
  rr(c,x,y,w,h,6);c.shadowColor='#020a1280';c.shadowBlur=7;c.shadowOffsetY=2;fl(c,bg);
  c.shadowBlur=c.shadowOffsetY=0;fl(c,0,'#faf4e0e6',1.35);c.fillStyle=fg;c.textAlign='center';
  if(ls.length>1){c.fillText(ls[0],mx,y+13);c.fillStyle='#ffe596';c.font=fn(max(8,fs-1));c.fillText(ls[1],mx,y+26);c.font=fn(fs);}
  else c.fillText(ls[0],mx,y+h*.69);
  c.restore();
 }
 c.restore();
}
