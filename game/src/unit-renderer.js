// 3D figurines, AO shadows, ripples & Boss.
import{drawRoundedRect as rr,isoProject as isoP,tracePoly as tp}from'./board-geometry.js';
import{FACTION_PALETTE}from'./config.js';
import{getTile}from'./terrain.js';

const F='"Avenir Next",system-ui,sans-serif',TAU=6.2832,{sin,min,max,ceil,round}=Math;
const TAGS=[['thermalShock','SHOCK +4','#149bb8'],['tethered','TETHER','#f2bc38','#1a1200'],['exposed','EXPOSE','#eb654d'],['shredded','SHRED','#c95c34'],['pinned','PINNED','#b54632'],['counter','COUNTER','#9a362c'],['overwatch','WATCH','#1b5fa8'],['braced','COVER','#11808a']];
const INT={mortar:['#d9541e','!'],brace:['#2c7890','♦'],gate:['#c2881e','⚙']};
const pos=(tf,g,u)=>{const tile=getTile(g,round(u.renderX),round(u.renderY));return{tile,...isoP(tf,u.renderX,u.renderY,tile?.elevation??1)};};
const txt=(c,s,x,y,col,fs)=>{c.fillStyle=col;c.font=`800 ${round(fs)}px ${F}`;c.textAlign='center';c.fillText(s,x,y);};
const R=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h);},SW=(c,cl,w)=>{c.strokeStyle=cl;c.lineWidth=w;};
const g3=(g,p)=>{g.addColorStop(0,p[0]);g.addColorStop(.55,p[1]);g.addColorStop(1,p[2]??p[1]);return g;};

export function renderUnitBody(c,tf,g,u,act,t){
 const {tile,cx,cy}=pos(tf,g,u),s=tf.scale,{x:ux,y:uy,faction:fc,isBoss:bs0,archetype:a,statuses:us,lungeX:lx,lungeY:ly,facing:fa,flashTimer:fl0,bossPhase:bp,actedThisRound:ac}=u;
 const al=fc==='ally',boss=!!bs0,{primary:pr,deep:dp,brass:bs,bright:brt}=FACTION_PALETTE[fc];
 const sc=boss?1.32:a==='boiler_captain'?1.1:1,wet=!!tile?.wet,doused=wet||(us?.thermalShock??0)>0,p2=boss&&(bp??1)>=2&&!doused,fl=fl0>0;
 const lg=(x0,y0,x1,y1,p)=>Array.isArray(p)?g3(c.createLinearGradient(x0,y0,x1,y1),p):p;
 const rg=(x,y,r,p)=>g3(c.createRadialGradient(x-r*.34,y-r*.36,r*.08,x,y,r),p);
 const E=(x,y,rx,ry,f,st,a0=0,a1=TAU)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,a0,a1);if(f){c.fillStyle=f;c.fill();}if(st)c.stroke();};
 const A=(x,y,rx,ry,cl,w,a0=0,a1=TAU)=>{SW(c,cl,w);E(x,y,rx,ry,0,1,a0,a1);};
 const P=(q,p,st=1)=>{const pts=[];let x0=99,y0=99,x1=-99,y1=-99;for(let i=0;i<q.length;i+=2){const x=q[i],y=q[i+1];pts.push({x,y});x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);}tp(c,pts);c.fillStyle=lg(x0,y0,x1,y1,p);c.fill();if(st)c.stroke();};
 const B=(x,y,w,h,r,p,st=1)=>{rr(c,x,y,w,h,r);c.fillStyle=lg(x,y,x+w,y+h*.85,p);c.fill();if(st)c.stroke();};
 const C=(x,y,w,h,r,p,st=1)=>{B(x,y,w,h,r,p,st);c.fillStyle='#fff8e233';rr(c,x+w*.1,y+1,w*.32,h*.72,max(1,r*.5));c.fill();};
 const D=(x,y,r,p,st=1)=>{E(x,y,r,r,rg(x,y,r,p),st);E(x-r*.34,y-r*.34,max(.8,r*.24),max(.8,r*.24),'#fffcee85');};
 const S=(x0,y0,x1,y1,cl,w)=>{SW(c,cl,w);c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();};
 const W=(x0,y0,x1,y1,bg,fg,w1,w2)=>{S(x0,y0,x1,y1,bg,w1);S(x0,y0,x1,y1,lg(x0,y0,x1,y1,fg),w2);};
 const H=(x,y,r,a0,a1,p,j)=>{c.beginPath();c.arc(x,y,r,a0,a1);if(j)c.lineTo(x,y);c.closePath();c.fillStyle=rg(x-1,y-2,r+1,p);c.fill();c.stroke();};
 const puff=(x,y,r,cl,sd)=>{for(let i=0;i<3;i++){const ph=(t*.9+sd+i*.33)%1,rd=r*(.62+ph*.78);c.globalAlpha=(1-ph)*.65;E(x+sin(t*2.2+i*2+sd)*r*.45,y-ph*r*3.1,rd,rd,cl);}c.globalAlpha=1;};

 c.save();c.translate(cx+(lx||0),cy-s+(ly||0));c.scale(s,s);
 c.save();c.translate(7*sc,5.5*sc);c.rotate(.2);E(0,0,19.5*sc,8.2*sc,'#050e1857');c.restore();
 E(0,3.5,14.5*sc,6.6*sc,'#040a128a');
 if(wet){const r0=(16.5+sin(t*3.8+ux)*1.8)*sc;E(0,6.5,13*sc,5.4*sc,al?'#207ebc40':'#b03a2e3d');A(0,3.8,r0,r0*.45,'#d6feffc7',1.25);A(0,4.2,r0+4.2,(r0+4.2)*.45,'#68eeff6b',1,.25,4.1);}
 if(act){const ar=(23+sin(t*4.8)*2)*sc;E(0,3,ar*1.15,ar*.56,rg(0,3,ar,['#ffd65875','#ffd6582e','#ffd65800']));A(0,3,ar*.92,ar*.46,'#ffd65e',2.1);}
 else if(p2){const pr=(24+sin(t*6)*2)*sc;A(0,3,pr,pr*.48,'#ff822ad1',2.2);}

 const br=16.5*sc,a0=al?['#2c76c7','#123d6e','#0a1622']:['#c94132','#6c1b15','#0a1622'];
 E(0,4.2,br,br*.47,lg(-br,0,br,8,a0));SW(c,act?'#ffe07a':ac?'#8896a48c':boss?'#ffae42':brt,act?2:1.35);E(0,2.5,br*.96,br*.44,al?'#1e62aab8':'#b02e22b8',1);

 c.save();c.translate(0,sin(t*2.9+ux*1.4+uy*.9)*1.1-(wet?1.5:0));c.scale((fa>=0?1:-1)*sc,sc);
 const fP=fl?['#fff','#e8f4ff','#cce4ff']:[al?'#52a1f5':'#ed614d',pr,dp],iP=fl?['#e8eef4','#d0dae4','#8ea0b2']:['#5e5a64','#312f37','#16141a'];
 const bP=['#ffea9c',bs,'#7a4d0e'],vP=['#fffdf7','#eee5d0','#b2a68d'],kP=['#fce5cc','#e8be96','#b5845d'];
 const bt=['#4c5f73','#222f3c','#101820'],gl=['#fff0b2','#ff8c28','#8a220c'];
 SW(c,al?'#0c1c2e94':'#1c0b0ea3',1.08);c.lineJoin=c.lineCap='round';
 C(-7.2,-3,5.4,6.2,1.8,bt);C(2.1,-3,5.4,6.2,1.8,bt);

 if(a==='lockwright'){
  P([-13,-2,-11,-21,11,-21,13,-2],fP);C(-9.5,-22,19,19,5,fP);C(-7,-18,14,10,3,bP,0);
  D(-10.5,-18.5,5.2,bP);D(10.5,-18.5,5.2,bP);D(0,-25.5,5.5,kP);H(0,-27.5,7.8,3.3,-.05,bP);B(-9,-28,18,2.4,1.2,bP);
  C(-21,-20.5,11.5,22,3.8,vP);S(-15.2,-18,-15.2,-1,bs,2.5);D(-15.2,-10,2.5,bP,0);
  W(10,-6,21.5,-31.5,'#1a2733',bP,4.6,2.6);H(22,-33,7.2,.55,5.72,bP,1);
 }else if(a==='harpoonist'){
  P([-14,1,-8.5,-23,8,-23,10.5,0],fP);P([-7.5,-21.5,7.5,-21.5,4.5,-10,-5.5,-10],vP);
  B(-7.5,-11.5,15,2.6,1,bs,0);D(0,-25.5,5.2,kP);P([-14,-27,0,-39.5,14,-27],fP);S(-8.5,-28.5,8.5,-28.5,'#ffea9c',2);
  W(-8,-10,27.5,-25,'#172330',bP,4.3,2.2);D(6,-15.5,3.6,bP);P([33,-27.2,22.5,-27.6,26,-19.4],['#fff','#cceeff','#6b9ab8']);
 }else if(a==='voltcaster'){
  const cyP=['#fff','#6ef8ff','#158da8'];
  C(-18,-25.5,10,18.5,3.8,['#d2feff','#38d8f0','#0d6882']);R(c,-15.5,-22.5,2.6,11.5,'#ffffffd1');
  B(-18.5,-26.5,11,3,1.2,bs);B(-18.5,-9.5,11,3,1.2,bs);
  P([-11,1,-8.5,-23,8.5,-23,11.5,1],fP);C(-4.5,-22,9,21.5,2,vP,0);D(0,-27,5.5,kP);B(-6.2,-30.5,12.4,4.5,2,bs);
  D(-2.2,-28.2,2.1,cyP,0);D(2.5,-28.2,2.1,cyP,0);W(11,1,15.2,-26,'#7a4d0e','#ffea9c',3.6,1.8);
  S(10,-35.8,15.2,-25.8,bs,2.4);S(20.4,-35.8,15.2,-25.8,'#ffea9c',2.4);
  const r=4.8+sin(t*9)*.9;E(15.2,-33.5,r*2,r*2,rg(15.2,-33.5,r*2,['#fff','#62f8ffe0','#3cdcff00']));D(15.2,-33.5,r*.72,cyP,0);
 }else if(a==='skiff_runner'){
  const fp=sin(t*4.2+ux)*1.5;
  c.save();c.beginPath();c.moveTo(-2.5,-20);c.quadraticCurveTo(-17,-34+fp,-26,-32+fp);c.quadraticCurveTo(-22,-17+fp*.5,-14,-5);c.quadraticCurveTo(-9,-12,-2.5,-15);c.closePath();
  c.fillStyle=lg(-26,-33,-3,-6,['#fffcf0e0','#daecf4a3','#8ab0c685']);c.fill();SW(c,'#7a561cbf',1.1);c.stroke();
  S(-3,-19.5,-25,-31.5+fp,bs,1.9);S(-4,-17.5,-20.5,-20.5+fp*.5,'#c4963abf',1.2);S(-4,-16,-15,-9.5,'#809eb099',1);c.restore();
  P([-8.5,1,-5.5,-21.5,9,-19.5,9.5,1],fP);S(-5.5,-16,8.5,-11,'#ffea9c',2.2);D(2.5,-26,5.1,kP);B(-3,-30.5,11.5,3.4,1.4,bP);
  A(14.5,-14.5,7.2,7.2,'#fff',2.7,-1.05,1.85);A(11,-9,5.4,5.4,'#a4e6ff',2.1,-.8,1.75);
 }else if(a==='ballast_bruiser'){
  const sp=['#6d6874','#38343e','#1a181e'];
  C(-17,-24,34,25,6,iP);P([-13,-19,13,-19,10,-6,-10,-6],fP,0);C(-18.5,-23,8,10,3,sp);C(10.5,-23,8,10,3,sp);
  D(-14.5,-18,1.6,bP,0);D(14.5,-18,1.6,bP,0);C(-9,-36.5,18,15.5,8,bP);D(2.2,-29,4.4,gl,0);S(-2,-29,6.4,-29,'#16141a',1.4);S(2.2,-33.2,2.2,-24.8,'#16141a',1.4);
  W(18,2,18,-37,'#171214','#76707c',4.6,1.5);S(10.5,-31,25.5,-31,'#2e272c',3.8);A(18,-13,9,9,'#383036',3.6,.22,2.92);
 }else if(a==='boiler_captain'){
  const sk=['#c27b4c','#66381e','#2e160a'];
  C(-14.5,-43,6,20,1.8,sk);C(-6,-40,6,17,1.8,sk);B(-15.5,-44,8,2.5,1,bs);B(-7,-41,8,2.5,1,bs);
  if(doused){puff(-11.5,-46,4.8,'#e8faffe6',.1);puff(-3,-43,4.2,'#cef2ffd1',.55);}
  else{
   puff(-11.5,-46,p2?5.4:4,p2?'#ff902cdb':'#ffb06894',.2);
   if(p2){puff(-3,-43,4.6,'#ff6626c7',.6);for(let e=0;e<5;e++){const ph=(t*1.4+e*.2)%1;c.globalAlpha=1-ph;E(sin(e*2.3+t*4)*16,-12-ph*34,1.8,1.8,e%2?'#ffe484':'#ff6c2c');}c.globalAlpha=1;}
  }
  const d0=p2?['#ff7848',fP[1],fP[2]]:fP;C(-16,-28.5,32,29.5,7.5,iP);C(-11.8,-25,23.6,19,4.5,d0,0);
  if(boss){D(-14.2,-22.5,5.4,bP);D(13.8,-22.5,5,bP);}
  B(-7,-17.5,14,10.5,2.5,doused?['#96c2d4','#4e7588','#29404d']:['#fff7c2',p2?'#ff9220':'#ffaa38','#c8340e']);
  for(let gx=-3.5;gx<=3.5;gx+=3.5)S(gx,-17.5,gx,-7,'#1a0c0aa3',1.2);
  if(p2){SW(c,'#ffd668e0',1.6);rr(c,-8,-18.5,16,12.5,3);c.stroke();}
  c.save();c.translate(10,-26.5);c.rotate(-.56);C(0,-5.5,20.5,11,2.2,['#544850','#2b2226','#140f12']);B(15,-6.2,4.5,12.4,1.2,bP);if(!doused)D(20.5,0,2.7,gl,0);c.restore();
 }else if(a==='rivet_marksman'){
  P([-11,1,-8.5,-22.5,8.5,-22.5,11,1],iP);C(-7.5,-20,15,11,2.8,fP,0);
  P([-13,-23,13,-23,8,-32,-8,-32],iP);S(-12,-23.5,12,-23.5,bs,1.9);D(4,-27,3.3,gl,0);
  W(-9,-14,31.5,-15.5,'#171114',bP,4.6,2.3);D(31.5,-15.5,2.1,gl,0);
 }else{
  C(-10,-22,20,23,5,iP);C(-6.8,-19,13.6,14,3,fP,0);P([-10,-22,0,-36.5,10,-22],iP);
  D(2.2,-26,2.1,gl,0);S(11.5,2,13.2,-37.5,'#e2eef8',2.5);P([13,-36.2,24.8,-31.2,12.6,-25.8],fP,0);
 }
 c.restore();c.restore();
}

export function renderUnitOverlayBar(c,tf,g,u,dmg,idx,t){
 const {tile,cx,cy}=pos(tf,g,u),s=tf.scale,{hp,maxHp:mh,shield:sh,isBoss:bs0,faction:fc,intent:it,statuses:st={},bossPhase:bp}=u;
 const boss=!!bs0,al=fc==='ally',bw=(boss?50:37)*s,bh=(boss?6.8:5.4)*s,bx=cx-bw*.5,by=cy-(boss?64:46.5)*s;
 c.save();rr(c,bx-1.6,by-1.6,bw+3.2,bh+3.2,3.2);c.fillStyle='#08131eeb';c.fill();SW(c,boss?'#ffc24ae0':'#d8c08a66',1);c.stroke();
 const hpR=max(0,hp/mh),remR=dmg>0?max(0,(hp-max(0,dmg-sh))/mh):hpR;
 const gr=c.createLinearGradient(bx,by,bx,by+bh);gr.addColorStop(0,al?'#5ef0b4':'#ff7a66');gr.addColorStop(1,al?'#26a876':'#cc3024');
 R(c,bx,by,bw*remR,bh,gr);
 if(dmg>0&&hpR>remR)R(c,bx+bw*remR,by,bw*(hpR-remR),bh,`rgba(255,224,92,${.62+sin(t*10)*.32})`);
 const pips=min(boss?10:8,ceil(mh/2));SW(c,'#08131e94',1);
 for(let i=1;i<pips;i++){const x=bx+bw*i/pips;c.beginPath();c.moveTo(x,by);c.lineTo(x,by+bh);c.stroke();}
 if(sh>0)R(c,bx,by-3.4*s,min(bw,sh/4*bw),2.3*s,'#62f4ff');
 const mid=by+bh*.5,pip=(x,r,bg,bd,tx,fs)=>{c.fillStyle=bg;SW(c,bd,1.1);c.beginPath();c.arc(x,mid,r,0,TAU);c.fill();c.stroke();txt(c,tx,x,mid+2.6*s,'#fff9ee',fs);};
 if(idx>0)pip(bx-(boss?8.8:6.2)*s,5.9*s,al?'#1b5fa8':'#bd3426','#faf6eb',String(idx),7.8*s);
 const ik=!al&&it?.kind;
 if(ik&&ik!=='advance'&&ik!=='move'){const ic=INT[ik]??['#bc281c','×'];pip(bx+bw+5.8*s,5.2*s,ic[0],'#ffe5bd',ic[1],7.4*s);}
 let tg=boss&&(bp??1)>=2&&!tile?.wet&&!(st.thermalShock>0)?['OVERPRESSURE','#d6451a','#fff6dc']:null;
 if(!tg)for(const [k,l,bg,fg]of TAGS)if(st[k]>0){tg=[l,bg,fg??'#fff'];break;}
 if(!tg&&tile?.wet)tg=['WET','#1396b8','#fff'];
 if(tg){const tw=max(33*s,tg[0].length*5.4*s+7*s);rr(c,cx-tw*.5,by-13*s,tw,10.6*s,3.2);c.fillStyle=tg[1];c.fill();txt(c,tg[0],cx,by-5.4*s,tg[2],6.9*s);}
 c.restore();
}
