// High-DPI 2D tactical overlay aligned to Three.js world space with obstacle-aware callout solver.
import { getAbility } from './abilities.js';
import { previewAttack } from './combat.js';
import { previewGateToggle } from './hydraulics.js';
import { getActiveUnit, getUnitById } from './state.js';
import { getDirectionalCover, getTile } from './terrain.js';

export function renderTacticalOverlay(canvas, state, sceneCtrl, elapsed) { return paintOverlay(canvas, state, sceneCtrl, elapsed); }
export function solveNonOverlappingCallouts(ctx, callouts, width, height, forbidden) { return layoutCallouts(ctx, callouts, width, height, forbidden); }

const FONT='"Avenir Next",sans-serif',TAU=Math.PI*2,{max,min,abs,sin,cos,round,ceil,hypot,atan2}=Math;
const OFF=[0,0,0,-24,56,-20,-56,-20,0,-52,72,-44,-72,-44,96,6,-96,6,100,-24,-100,-24,0,-84,106,-64,-106,-64,58,28,-58,28];
const STATS='thermalShock|SHOCK +4|#19b;tethered|TETHER|#fb3|#1a1200;exposed|EXPOSE|#e64;shredded|SHRED|#c53;pinned|PINNED|#b43;counter|COUNTER|#932;overwatch|WATCH|#15a;braced|COVER|#188'.split(';').map(r=>r.split('|'));
const INT={mortar:['#d52','!'],brace:['#279','♦'],gate:['#c82','⚙']};
const clp=(v,a,b)=>max(a,min(b,v)),lift=u=>u.isBoss?1.72:{bo:1.44,ba:1.38}[u.archetype.slice(0,2)]||1.24;
const ovl=(a,b,p=4)=>max(0,min(a.x+a.w+p,b.x+b.w)-max(a.x-p,b.x))*max(0,min(a.y+a.h+p,b.y+b.h)-max(a.y-p,b.y));
let c;
const P=()=>c.beginPath(),F=f=>{c.fillStyle=f;c.fill();},S=(s,w)=>{c.strokeStyle=s;c.lineWidth=w;c.stroke();},D=d=>c.setLineDash(d);
const txt=(t,x,y,s,f)=>{c.fillStyle=f;c.font=`800 ${s}px ${FONT}`;c.textAlign='center';c.fillText(t,x,y);};
const seg=(a,b,x,y,s,w)=>{P();c.moveTo(a,b);c.lineTo(x,y);S(s,w);};
const dseg=(a,b,x,y,s,w,d)=>{seg(a,b,x,y,'#012c',w+2.1);D(d);seg(a,b,x,y,s,w);D([]);};
const pill=(x,y,w,h,r,f,s,lw)=>{P();c.roundRect(x,y,w,h,r);F(f);s&&S(s,lw);};
const dot=(x,y,r,f,s)=>{P();c.arc(x,y,r,0,TAU);F(f);s&&S(s,1.3);};
const bdg=(x,y,w,h,r,f,s,lw,t,sz,fg)=>{pill(x-w*.5,y-h*.5,w,h,r,f,s,lw);txt(t,x,y+3.5,sz,fg);};
const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h);};
const pip=(x,y,r,bg,l)=>{dot(x,y,r,bg,'#ffd');txt(l,x,y+3.4,10,'#fff');};
const tri=(x,y,a,r,f)=>{P();c.moveTo(x,y);c.lineTo(x-cos(a-.5)*r,y-sin(a-.5)*r);c.lineTo(x-cos(a+.5)*r,y-sin(a+.5)*r);F(f);};
const crv=(a,b,s,w,z=24)=>{D([7,4]);P();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)*.5,min(a.y,b.y)-z,b.x,b.y);S(s,w);D([]);};
const arr=(a,b,s,br)=>{c.lineCap='round';for(const[k,w,d]of br?[['#123',5.8,[]],['#eb4',3,[]],['#ffc',1.4,[5,5]]]:[['#012c',6.4,[]],[s,3.6,[]],['#eff',1.5,[7,5]]]){D(d);seg(a.x,a.y,b.x,b.y,k,w);}D([]);tri(b.x,b.y,atan2(b.y-a.y,b.x-a.x),br?11:13,br?s:'#bff');};
const rose=(h,y)=>{c.save();c.globalAlpha=.46;dot(40,h-38,20,'#0129','#db6');c.translate(40,h-38);c.rotate(-(y||0));for(let i=4;i--;){c.rotate(1.57);seg(0,-14,0,-20,'#fc6',i?1:2);}tri(0,-14,-1.57,13,'#fd6');tri(0,14,1.57,13,'#7ab');txt('N',0,-23,8.5,'#fe9');c.restore();};

function paintOverlay(cv,st,ctrl,t){
 if(!cv||!ctrl)return;
 c=cv.getContext('2d');
  const d=min(devicePixelRatio||1,2),w=cv.clientWidth||1024,h=cv.clientHeight||684,W=round(w*d),H=round(h*d);
  if(cv.width!==W||cv.height!==H)cv.width=W,cv.height=H;
 c.save();c.scale(d,d);c.clearRect(0,0,w,h);
 if(st.outcome){rose(h,st.cameraYaw);c.restore();return;}
 const us=st.units,grid=st.grid,ht=st.hoverTile,mv=st.moveAttackPreview,act=getActiveUnit(st),isA=u=>u.faction==='ally';
 const pr=(x,y,z=0)=>{const v=ctrl.projectGridToScreen(grid,x,y,z);return v?.visible?v:null;},pu=(u,z)=>pr(u.renderX,u.renderY,z);
 const U=id=>{const u=getUnitById(st,id);return u?.alive?u:null;},fb=[],tags=[],blk=(x,y,w,h)=>fb.push({x,y,w,h});
 const tag=(cx,cy,ax,ay,text,bg,p=3,fs=12,fg='#fff',al=1,bd='#ffef',lw=1.6)=>tags.push({cx,cy,ax,ay,text,bg,fg,p,al,fs,bd,lw});
 blk(0,0,410,50);blk(w-290,0,290,50);blk(0,h-74,80,74);
 let pv=mv?.attackPreview;
 if(!pv&&act&&isA(act)&&ht&&st.validTargets.has(`${ht.x},${ht.y}`)){
  const f=us.find(u=>u.alive&&!isA(u)&&u.x===ht.x&&u.y===ht.y),ab=getAbility(st.selectedAbilityId);
  f&&ab&&(pv=previewAttack(st,act,f,ab));
 }
 const dm=new Map();if(pv){dm.set(pv.targetId,pv.totalDamage);for(const ch of pv.conductive.chainedUnits)dm.set(ch.id,pv.chainDmg||4);}
 const hov=ht&&us.find(u=>u.alive&&!isA(u)&&u.x===ht.x&&u.y===ht.y),py=hov?.intent?.targetId&&U(hov.intent.targetId);
 for(const g of st.gates){const p=pr(g.x,g.y,1.08);p&&(bdg(p.x,p.y,54,17,4,g.open?'#056e':'#531e',g.open?'#6ff':'#fd6',1.3,`${g.name[0]}·${g.open?'OPEN':'SHUT'}`,9.5,'#fff'),blk(p.x-34,p.y-36,68,90));}
 for(const m of st.mortars){const p=pr(m.x,m.y,.42);p&&(bdg(p.x,p.y,84,21,5,'#921e','#fc9',1.4,`MORTAR · ${m.damage}`,10.5,'#ffe'),blk(p.x-46,p.y-15,92,30));}
 const ord=new Map(),bsL=[];let n=1;for(const id of st.turnOrder)U(id)&&ord.set(id,n++);
 for(const u of us){
  if(!u.alive)continue;
  const hd=pu(u,lift(u)),ft=pu(u,.12);if(!hd||!ft)continue;
  const su=u.statuses,bs=u.isBoss,al=isA(u),tl=getTile(grid,round(u.renderX),round(u.renderY));
  let bg=bs&&u.bossPhase>1&&!tl?.wet&&!su.thermalShock?['OVERPRESSURE','#d41','#ffd']:null;
  if(!bg)for(const[k,l,cl,fg]of STATS)if(su[k]>0){bg=[l,cl,fg||'#fff'];break;}
  if(!bg&&tl?.wet)bg=['WET','#079','#eff'];
  if(!bg&&al&&((ht&&ht.x===u.x&&ht.y===u.y)||py?.id===u.id||st.effects.some(e=>e.toX===u.x&&e.toY===u.y))&&us.some(x=>x.alive&&!isA(x)&&getDirectionalCover(st,x,u).protected))bg=['COVER','#077','#eff'];
  bsL.push({u,al,bs,x:hd.x,hy:hd.y,fx:ft.x,fy:ft.y,w:bs?58:44,h:bs?8:7,bg,y:hd.y-12});
 }
 bsL.sort((a,b)=>b.hy-a.hy);
 for(let p=2;p--;)for(let i=0;i<bsL.length;i++)for(let j=i+1;j<bsL.length;j++){
  const a=bsL[i],b=bsL[j],ah=a.bg?30:14;
  if(abs(a.x-b.x)<(a.w+b.w)*.5+20&&b.y+b.h+3>a.y-ah&&b.y-(b.bg?30:14)<a.y+a.h+3)b.y=a.y-ah-4;
 }
 const uTop=new Map();
 for(const {u,al,bs,x,hy,fx,fy,w:bw,h:bh,bg,y} of bsL){
  const mh=u.maxHp,sh=u.shield,bx=x-bw*.5,dmg=dm.get(u.id)|0;
  if(hy-12-y>10)seg(x,y+bh+2,x,hy-4,'#ffe8',1.1);
  pill(bx-2,y-2,bw+4,bh+4,3.5,'#012e',bs?'#fb4':al?'#7cf':'#f87',1.2);rect(bx,y,bw,bh,'#234');
  const hpF=max(0,u.hp/mh),rmF=max(0,(u.hp-max(0,dmg-sh))/mh);
  rect(bx,y,bw*rmF,bh,al?'#3bf':bs?'#f82':'#f54');
  if(dmg&&hpF>rmF)rect(bx+bw*rmF,y,bw*(hpF-rmF),bh,`rgba(255,224,118,${.58+sin(t*9)*.3})`);
  for(let s=max(1,ceil(mh/8)),v=s;v<mh;v+=s)seg(bx+bw*v/mh,y,bx+bw*v/mh,y+bh,'#011b',1);
  if(sh)rect(bx,y-4,clp(sh/6*bw,8,bw),2.8,'#8ff');
  const num=ord.get(u.id),it=!al&&INT[u.intent?.type];
  if(num)pip(bx-(bs?14:11),y+bh*.5,9.5,u.id===st.activeUnitId?'#d92':al?'#148':'#821',num);
  if(it)pip(bx+bw+10,y+bh*.5,8.5,it[0],it[1]);
  let ty=y-4;
  if(bg){const[l,cl,fg]=bg;ty=y-22;bdg(x,ty+7.5,max(38,l.length*6.1+10),15,4,cl,'#ffed',1.1,l,9.5,fg);}
  uTop.set(u.id,ty);const hw=bs?52:46;blk(min(x,fx)-hw,ty-8,hw*2,max(78,fy-ty+22));
 }
 if(mv?.path?.length>=2){const m0=mv.moveTile??mv.path.at(-1),p=pr(m0.x,m0.y,.4);if(p)blk(p.x-48,p.y-46,96,84);}
 if(pv){
  const tg=U(pv.targetId),or=pv.moveTile??act;
  if(tg&&or){
   const fr=pr(or.x,or.y,.64),to=pu(tg,.64),hd=pu(tg,lift(tg)),ty=uTop.get(tg.id)??hd.y-38,cv=pv.conductive,dp=pv.displacement;
   if(fr&&to&&(mv?.isMoveAndStrike||cv.active))blk(fr.x+(to.x-fr.x)*.35-28,fr.y+(to.y-fr.y)*.35-22,56,44);
  if(pv.ability.id==='winch_drag'){arr(fr,to,'#fd6',1);for(const s of[.35,.65])blk(fr.x+(to.x-fr.x)*s-20,fr.y+(to.y-fr.y)*s-14,40,28);}
  else if(!(cv.active||/surge|arc/.test(pv.ability.id))&&!mv?.isMoveAndStrike)crv(fr,to,'#f64',3);
  if(cv.active)for(const ch of cv.chainedUnits){const cp=pr(ch.x,ch.y,lift(ch)),cy=uTop.get(ch.id)??cp?.y-38;cp&&tag(cp.x,cy-18,cp.x,cy-4,`⚡ -${pv.chainDmg}`,'#056',3,11,'#dff',1,'#8ef8',1.1);}
  if(dp){const ds=pr(dp.toX,dp.toY,.34),wh=dp.outcome==='whirlpool';crv(to,ds,wh?'#f64':'#6ff',3.2);dp.extraDamage&&tag(ds.x-14,ds.y+18,ds.x,ds.y,`${wh?'WHIRLPOOL':'CRASH'} +${dp.extraDamage}${wh?'!':''}`,'#b21',4,12.5,'#ffd',1,'#ffef',1.7);}
   const cn=cv.active&&cv.chainedUnits.length,l1=`${pv.fromMove?'MOVE → ':''}${pv.hitChance}% HIT · ${pv.totalDamage} DMG`,sub=[cn&&`CHAIN ×${cn}`,pv.lethal&&'LETHAL',pv.bossDousePreview&&'THERMAL SHOCK'].filter(Boolean);
   tag(hd.x+(pv.fromMove?22:0),ty-38,hd.x,ty-4,sub.length?`${l1}\n${sub.join(' · ')}`:l1,pv.lethal?'#b21':'#123',5,13.5,'#fff',1,'#ffef',1.9);
  }
 }
 if(py)crv(pu(hov,.65),pu(py,.65),'#f54d',2.4,22);
 const gp=st.hoverGatePreview??(st.hoverGateId&&previewGateToggle(st,st.hoverGateId));
 if(gp?.willOpen)for(const s of gp.sweeps){
  const fr=pr(s.fromX,s.fromY,.48),to=pr(s.toX,s.toY,.48);
  if(fr&&to){const cr=/crash/.test(s.outcome);arr(fr,to,'#3cf',0);blk((fr.x+to.x)*.5-24,(fr.y+to.y)*.5-16,48,32);tag(to.x+(cr?12:-18),to.y-(cr?58:48),to.x,to.y-18,`${cr?'FLOOD CRASH':'FLOOD'} -${s.damage}${s.thermalShock?' · SHOCK!':''}`,cr?'#046':'#056',cr?5:3,cr?13.5:11.5,'#eff',1,cr?'#9ff':'#7ef8',cr?1.8:1.1);}
 }
 for(const fx of st.effects){
  const al=fx.sticky?1:clp(fx.ttl/fx.maxTtl,0,1);
  if(fx.kind==='tracer'&&fx.style!=='volt'){
   const fr=pr(fx.fromX,fx.fromY,.65),to=pr(fx.toX,fx.toY,.65);if(!fr||!to)continue;
   const an=atan2(to.y-fr.y,to.x-fr.x),cx=cos(an),sy=sin(an),ix=fx.missed?to.x-cx*14:to.x,iy=fx.missed?to.y-sy*14:to.y;
   c.globalAlpha=al;c.lineCap='round';
   if(fx.missed){
    dseg(fr.x,fr.y,ix,iy,'#d95a45',2.9,[8,5]);tri((fr.x+ix)*.5+cx*5,(fr.y+iy)*.5+sy*5,an,8.5,'#e67452');
    const ba=an+(to.x>=fr.x?-.78:.78);dseg(ix,iy,ix-cos(ba)*30,iy-sin(ba)*30,'#f0b854',2.3,[5,4]);
    dot(ix,iy,10,'#fb34');dot(ix,iy,5,'#ffd');
    for(let i=8;i--;){const a=i/8*TAU+.2,r=i%2?17:12,ca=cos(a),sa=sin(a);seg(ix+ca*4,iy+sa*4,ix+ca*r,iy+sa*r,i%2?'#fff':'#fd4',i%2?2.4:1.8);}
    for(const s of[.35,.68])blk(fr.x+(ix-fr.x)*s-16,fr.y+(iy-fr.y)*s-16,32,32);
   }else seg(fr.x,fr.y,to.x,to.y,fx.color||'#f64',3.4);
   c.globalAlpha=1;
  }else if(fx.kind==='callout'){const p=pr(fx.x,fx.y,1.32),p0=fx.priority||3;p&&tag(p.x+(fx.ox||0),p.y-(fx.oy||54)-(fx.sticky?0:(1-al)*26),p.x,p.y-36,fx.text,fx.bg||'#123',p0,fx.fs||(p0>3?12:11.5),fx.fg||'#fff',al,fx.bd||'#ffef',fx.lw||1.5);}
 }
 layoutCallouts(c,tags,w,h,fb);rose(h,st.cameraYaw);c.restore();
}

function layoutCallouts(ctx,tags,W,H,fb){
 if(!tags.length)return;
 c=ctx;const pl=[];
 for(const it of[...tags].sort((a,b)=>(b.p??b.priority??1)-(a.p??a.priority??1))){
  const sz=it.fs||13;c.font=`800 ${sz}px ${FONT}`;
  const lns=it.text.split('\n'),w=max(...lns.map(l=>c.measureText(l).width))+20,h=lns.length>1?39:26;
  let best,bs=1e9;
  for(let i=0;i<OFF.length;i+=2){
   const dx=OFF[i],dy=OFF[i+1],r={x:clp(it.cx+dx-w*.5,14,W-w-14),y:clp(it.cy+dy-h*.5,52,H-h-14),w,h};
   let sc=(dx*dx+dy*dy)*.032+(dy>16?78:0);
   for(const p of pl)sc+=ovl(r,p,7)*28;
   for(const o of fb)sc+=ovl(r,o,6)*34;
   if(sc<bs){bs=sc;best={...r,it,lns,sz};if(sc<4)break;}
  }
  pl.push(best);
 }
 for(const {it,x,y,w,h,lns,sz} of pl){
  const mx=x+w*.5,ax=it.ax,ay=it.ay,bd=it.bd||'#ffef';
  c.globalAlpha=it.al??1;
  if(ax!=null&&hypot(mx-ax,y+h*.5-ay)<230){seg(clp(ax,x+10,x+w-10),ay<y?y:ay>y+h?y+h:y+h*.5,ax,ay,bd,1.4);dot(ax,ay,2.8,'#ffd');}
  pill(x,y+3,w,h,7,'#0119');pill(x,y,w,h,7,it.bg,bd,it.lw||1.6);
  if(lns.length>1){txt(lns[0],mx,y+16,sz,it.fg);txt(lns[1],mx,y+32,max(10,sz-1.5),'#fe9');}
  else txt(lns[0],mx,y+h*.68,sz,it.fg);
 }
 c.globalAlpha=1;
}