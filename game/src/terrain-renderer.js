// Sculpted 2:1 isometric canal terrain: procedural stone, stairs, waterwheels, waterfalls & harbor backdrop.
import{drawIsoBox,drawIsoPrism,drawIsoStairs,drawRoundedRect,isoDiamond,isoProject,tracePoly}from'./board-geometry.js';
import{getTile}from'./terrain.js';
import{hash2d as H}from'./textures.js';

const{cos:C,sin:S,min:MN,max:MX,round:RN,sign:SG}=Math,F='"Avenir Next",system-ui,sans-serif',isW=t=>t&&(t.code==='W'||t.code==='~');
const W=a=>`rgba(255,252,240,${a})`,D=a=>`rgba(8,22,34,${a})`,Q=a=>`rgba(116,246,255,${a})`,G=a=>`rgba(242,212,144,${a})`;
const ln=(c,a,b,x,y,s,w=1)=>{c.strokeStyle=s;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();};
const lp=(c,a,b,s,w=1,dy=0)=>ln(c,a.x,a.y+dy,b.x,b.y+dy,s,w);
const lg=(c,a,b,x,y,st)=>{const g=c.createLinearGradient(a,b,x,y);st.forEach(([o,k])=>g.addColorStop(o,k));return g;};
const rg=(c,x,y,r0,r1,st)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);st.forEach(([o,k])=>g.addColorStop(o,k));return g;};
const fs=(c,f,s,w=1)=>{if(f){c.fillStyle=f;c.fill();}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke();}};
const dot=(c,x,y,r,f,s,w=1)=>{c.beginPath();c.arc(x,y,r,0,6.28);fs(c,f,s,w);};
const ell=(c,x,y,rx,ry,f,s,w=1)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,6.28);fs(c,f,s,w);};
const pg=(c,p,f,s,w=1)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();fs(c,f,s,w);};
const stp=(c,a,b,y0,y1,f)=>pg(c,[a.x,a.y+y0,b.x,b.y+y0,b.x,b.y+y1,a.x,a.y+y1],f);
const dia=(c,tf,cx,cy,ins,f,s,w=1)=>{const p=isoDiamond(tf,cx,cy,ins);tracePoly(c,p);fs(c,f,s,w);return p;};
const mix=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});
const txt=(c,s,x,y,sz,f)=>{c.fillStyle=f;c.font=`800 ${sz}px ${F}`;c.textAlign='center';c.fillText(s,x,y);};

// 1. Atmospheric harbor backdrop (4 contrasting biomes)
export function renderDioramaBackdrop(c,w,h,b,t,bk='grand_sluice',tf=null){
 for(const fl of[lg(c,0,0,0,h,[[0,b.skyTop],[.52,b.skyMid],[1,b.skyBottom]]),rg(c,w*.18,h*.14,10,w*.68,[[0,b.ambientGlow],[1,D(0)]]),rg(c,w*.5,h*.52,w*.28,w*.74,[[0,D(0)],[1,'rgba(2,8,16,.42)']])]){c.fillStyle=fl;c.fillRect(0,0,w,h);}
 c.save();
 const hy=h*.29,cp=bk==='copper_aqueduct',td=bk==='tidal_drydock',tc=bk==='turbine_citadel';
 c.fillStyle=cp?'rgba(54,22,20,.26)':D(td||tc?.34:.22);
 c.beginPath();c.moveTo(0,hy+18);for(let x=0;x<=w;x+=96)c.lineTo(x,hy-14-S(x*.0055+1.2)*18-C(x*.014)*9);c.lineTo(w,hy+46);c.lineTo(0,hy+46);c.closePath();c.fill();

 if(!td&&!tc){
  for(const[x0,ty]of[[14,hy-40],[w-190,hy-34]]){
   c.fillStyle=cp?'rgba(76,34,24,.3)':D(.24);c.fillRect(x0,ty,176,6);ln(c,x0,ty,x0+176,ty,cp?G(.22):Q(.14));
   for(let i=0;i<4;i++){const px=x0+i*44;c.fillRect(px,ty+6,7,46);c.beginPath();c.moveTo(px+7,ty+6);c.lineTo(px+44,ty+6);c.lineTo(px+44,ty+19);c.arc(px+25.5,ty+19,18.5,0,3.14,true);c.closePath();c.fill();}
  }
  for(let i=0;i<3;i++){const bx=w*(.06+i*.21);pg(c,[bx,0,bx+70,0,bx+245,h*.68,bx+158,h*.68],lg(c,bx,0,bx+180,h*.65,[[0,cp?G(.09):W(.068)],[1,W(0)]]));}
 }else if(td){
  // Stone breakwater + lighthouse with dual-layer volumetric searchlight + muted harbor gantry crane
  const lx=w*.11,ly=hy-44,a=-.14+S(t*.45)*.1,x0=w-140,y0=hy+10;
  pg(c,[0,hy+2,lx+24,hy+2,lx+30,hy+16,0,hy+16],D(.42));
  pg(c,[lx-8,hy+4,lx-4,ly,lx+4,ly,lx+8,hy+4],D(.48));c.fillStyle=D(.5);c.fillRect(lx-6,ly-4,12,5);
  for(const[sp,al]of[[.2,.12],[.09,.24]])pg(c,[lx,ly+1,lx+C(a-sp)*350,ly+S(a-sp)*350,lx+C(a+sp)*350,ly+S(a+sp)*350],lg(c,lx,ly+1,lx+C(a)*340,ly+S(a)*340,[[0,G(al)],[.65,G(al*.25)],[1,G(0)]]));
  dot(c,lx,ly+1,14,rg(c,lx,ly+1,1,14,[[0,G(.45)],[1,G(0)]]));dot(c,lx,ly+1,2.8,W(.9));
  c.fillStyle=D(.28);c.fillRect(x0-16,y0-16,74,24);pg(c,[x0+4,y0-16,x0+12,y0-52,x0+20,y0-52,x0+28,y0-16],D(.3));
  ln(c,x0-22,y0-44,x0+52,y0-62,D(.32),2.4);ln(c,x0+12,y0-52,x0+52,y0-62,D(.26),1.4);
  for(let i=0;i<8;i++){const rx=(H(i,1,201)*w+t*28)%w,ry=(H(i,2,201)*h*.7+t*75)%(h*.72);ln(c,rx,ry,rx-9,ry+20,Q(.07),.9);}
 }else{
  for(const[tx,ty,tw]of[[w*.08,hy-46,30],[w*.15,hy-34,24],[w-150,hy-44,32],[w-92,hy-56,26]]){
   c.fillStyle=D(.46);c.fillRect(tx,ty,tw,hy-ty+32);c.strokeStyle=Q(.16);c.strokeRect(tx,ty,tw,hy-ty+32);
   c.fillStyle=Q(.26+S(t*2.4+tx)*.08);for(let k=0;k<3;k++)c.fillRect(tx+6+k*7,ty+10,3.5,9);
  }
 }

 // Floating sea-mist clouds under island + ambient motes + dual-ring brass compass
 const my0=tf?tf.originY+(tf.cols+tf.rows)*tf.halfH*.8:h*.77,mc=cp?G(.14):tc?Q(.13):W(.125);
 for(let i=0;i<6;i++){const mx=((H(i,4,211)*(w+180)+t*(4+i))%(w+220))-110,my=my0+(H(i,5,211)-.35)*95,rx=115+H(i,6,211)*90;c.save();c.translate(mx,my);c.scale(1,.18);dot(c,0,0,rx,rg(c,0,0,4,rx,[[0,mc],[1,D(0)]]));c.restore();}
 for(let i=0;i<9;i++){c.globalAlpha=.22+i%3*.1;dot(c,((H(i,1,223)*(w-40)+t*(5+i%4*2))%(w-40))+20,((H(i,2,223)*(h-60)+S(t*.8+i)*14)%(h-60))+30,1.3+i%2*.6,b.lanternGlow);}
 c.globalAlpha=1;c.translate(44,h-44);dot(c,0,0,22,null,G(.24),.9);dot(c,0,0,17,null,G(.48),1.2);
 for(let i=0;i<4;i++){const a=(i-1)*1.57,tp=i?19:22;pg(c,[0,0,C(a)*tp,S(a)*tp,C(a-.45)*4.8,S(a-.45)*4.8],i?G(.54):W(.84));pg(c,[0,0,C(a)*tp,S(a)*tp,C(a+.45)*4.8,S(a+.45)*4.8],'rgba(138,98,32,.52)');}
 dot(c,0,0,2.2,'#f5d68c');txt(c,'N',0,-25,8.5,W(.84));c.restore();
}

export function renderIslandDropShadow(c,tf,cols,rows,b){
 const t=isoProject(tf,0,0,0),r=isoProject(tf,cols-1,0,0),bt=isoProject(tf,cols-1,rows-1,0),l=isoProject(tf,0,rows-1,0),d=tf.slabDepth+15*tf.scale;
 for(const[e,dy,al]of[[22,12,.18],[4,0,.38]])pg(c,[t.cx,t.cy-tf.halfH+d+dy,r.cx+tf.halfW+e,r.cy+d+dy,bt.cx,bt.cy+tf.halfH+d+dy+e*.45,l.cx-tf.halfW-e,l.cy+d+dy],`rgba(2,10,20,${al})`);
 if(b?.caustic){c.fillStyle=rg(c,bt.cx,bt.cy+d+12,10,tf.halfW*4,[[0,b.caustic],[1,D(0)]]);c.fillRect(l.cx-tf.halfW*2,t.cy,r.cx-l.cx+tf.tileW*2,bt.cy-t.cy+d*2+40);}
}

function flowOf(st,t){
 if(t.flowDx||t.flowDy)return{fx:t.flowDx,fy:t.flowDy,gate:null};
 for(const g of st.gates){const i=g.channel.findIndex(([x,y])=>x===t.x&&y===t.y);if(i<0)continue;const n=g.channel[i+1],p=g.channel[i-1];return n?{fx:SG(n[0]-t.x),fy:SG(n[1]-t.y),gate:g}:p?{fx:SG(t.x-p[0]),fy:SG(t.y-p[1]),gate:g}:{fx:g.flowDx||1,fy:g.flowDy||0,gate:g};}
 return{fx:1,fy:0,gate:null};
}

// Strict tactical whirlpool: ONLY direct gate channel outfalls OR 4-side enclosed interior vortex (e.g. Drydock (6,2))
const isWhirl=(st,t)=>t.code==='~'&&(
 st.gates.some(g=>{const e=g.channel[g.channel.length-1];return e&&e[0]+g.flowDx===t.x&&e[1]+g.flowDy===t.y;})||
 [[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy])=>{const n=getTile(st.grid,t.x+dx,t.y+dy);return n&&n.code!=='~';})
);

// 2. Sculpted isometric tile base
export function renderIsoTileBase(c,tf,st,t,b,tm,tx=null){
 const{cx,cy}=isoProject(tf,t.x,t.y,t.elevation),{halfW:hw,halfH:hh,scale:s,elevPx:ep}=tf,dep=t.elevation*ep+tf.slabDepth,g=st.grid;
 const gT=stops=>lg(c,cx-hw,cy-hh,cx+hw,cy+hh,stops),mp=tx?{left:tx.masonryL,right:tx.masonryR}:null;

 if(isW(t)){
  const dp=t.code==='~',d=drawIsoPrism(c,tf,cx,cy,dep,gT(dp?[[0,'#0c5268'],[.55,b.waterDeep],[1,'#041f2d']]:[[0,b.waterTop],[.58,b.waterMid],[1,b.waterDeep]]),dp?'#052332':b.waterMid,dp?'#031520':b.waterDeep,0,D(.32));
  drawBanks(c,s,g,t,d);drawWater(c,tf,st,d,cx,cy,t,b,tm,dp,tx);
  if(t.x===tf.cols-1||t.y===tf.rows-1)drawEdgeFalls(c,tf,d,t,tm);return;
 }
 if(t.code==='D'){
  const d=drawIsoPrism(c,tf,cx,cy,dep,gT([[0,b.dryTop],[1,b.dryLeft]]),b.dryLeft,b.dryRight,0,D(.3),tx?{top:tx.stoneTop,...mp}:null);
  drawBanks(c,s,g,t,d);dia(c,tf,cx,cy,4.5*s,D(.08),D(.28));
  const fl=flowOf(st,t),vx=(fl.fx-fl.fy)*11*s,vy=(fl.fx+fl.fy)*5.5*s,px=-vy*.32,py=vx*.16,hv=fl.gate&&st.hoverGateId===fl.gate.id,hx=cx+vx*.45,hy=cy+vy*.45;
  for(const sg of[1,-1])ln(c,cx-vx*.65+px*sg,cy-vy*.65+py*sg,cx+vx*.65+px*sg,cy+vy*.65+py*sg,G(.34),1.2*s);
  c.strokeStyle=hv?'#6ef7ff':'rgba(22,158,174,.74)';c.lineWidth=(hv?2.5:1.9)*s;c.lineCap='round';
  c.beginPath();c.moveTo(cx-vx*.45,cy-vy*.45);c.lineTo(hx,hy);c.moveTo(hx-vx*.34+px*.9,hy-vy*.34+py*.9);c.lineTo(hx,hy);c.lineTo(hx-vx*.34-px*.9,hy-vy*.34-py*.9);c.stroke();
  drawWaterline(c,tf,g,t,d,dep);drawShadow(c,g,t,d);return;
 }
 if(t.code==='B'){
  const wp=isoProject(tf,t.x,t.y,0);
  drawIsoPrism(c,tf,wp.cx,wp.cy,tf.slabDepth,b.waterMid,b.waterDeep,'#041a26',0,D(.28));dia(c,tf,wp.cx,wp.cy,4*s,D(.45));
  const d=drawIsoPrism(c,tf,cx,cy,6.5*s,gT([[0,'#c89b62'],[.6,'#b08049'],[1,'#926535']]),'#7e562c','#533519',1.4*s,'rgba(32,18,8,.55)',tx?{top:tx.wood}:null);
  lp(c,d[3],d[0],W(.44),1.2*s);lp(c,d[0],d[1],b.brass,2.2*s);lp(c,d[3],d[2],b.brass,2.2*s);
  for(const pt of d)dot(c,pt.x,pt.y,1.7*s,'#fae19c');return;
 }
 if(t.code==='R'){
  const d=drawIsoPrism(c,tf,cx,cy,dep,gT([[0,'#4ea692'],[.55,'#347d72'],[1,'#215854']]),'#286058','#18403e',0,D(.32),mp);
  if(tx?.caustics){c.save();tracePoly(c,d);c.clip();c.globalAlpha=.28;c.fillStyle=tx.caustics;c.fill();c.restore();}
  drawShadow(c,g,t,d);
  for(let i=0;i<8;i++){
   const a=i*.785+H(t.x,t.y,i)*.4,ds=(11+i%3*4.5)*s,rx=cx+C(a)*ds*1.45,ry=cy+S(a)*ds*.62,hr=(10+i%3*3.2)*s,sw=S(tm*2.1+i*1.1+t.x)*2.2*s;
   c.strokeStyle=i%3===0?'#5ea668':i%2?'#2e7d56':'#18543d';c.lineWidth=1.8*s;
   c.beginPath();c.moveTo(rx,ry+2*s);c.quadraticCurveTo(rx+sw*.5,ry-hr*.5,rx+sw,ry-hr);c.stroke();
   if(i%3===0)ell(c,rx+sw*.85,ry-hr*.82,1.6*s,3.2*s,'#8a5224');
  }
  return;
 }

 const el=t.elevation,ti=MN(2,MX(0,el-1));
 const topC=el===1&&(t.x+t.y)%2?b.stoneAlt:[b.stoneTop,b.bastionTop,b.towerTop][ti];
 const lftC=[b.stoneLeft,b.bastionLeft,b.towerLeft][ti],rgtC=[b.stoneRight,b.bastionRight,b.towerRight][ti];
 const d=drawIsoPrism(c,tf,cx,cy,dep,gT([[0,topC],[1,lftC]]),lftC,rgtC,0,D(.24),tx?{top:tx.stoneTop,...mp}:null),[d0,d1,d2,d3]=d;
 lp(c,d3,d0,W(.64),1.25);lp(c,d0,d1,W(.3));
 const f1=.44+H(t.x,t.y,7)*.14;lp(c,(t.x^t.y)&1?mix(d0,d1,f1):mix(d3,d0,f1),(t.x^t.y)&1?mix(d3,d2,f1):mix(d2,d1,f1),D(.13),.85);
 if(el>=2){const lip=3*s;stp(c,d3,d2,0,lip,topC);stp(c,d2,d1,0,lip,lftC);lp(c,d3,d2,D(.34),1.4*s,lip+1);lp(c,d2,d1,D(.42),1.4*s,lip+1);}
 drawWaterline(c,tf,g,t,d,dep);
 if((t.x===tf.cols-1||t.y===tf.rows-1)&&(t.x+t.y)%2===0)drawArch(c,d,dep,s,t.y===tf.rows-1,t.x===tf.cols-1,b);
 if(t.code==='H'||t.code==='T'){
  for(const pt of dia(c,tf,cx,cy,7.5*s,'rgba(255,244,208,.18)','rgba(176,128,44,.44)',1.15))dot(c,pt.x,pt.y,1.6*s,b.brass);
  txt(c,`▲${el}`,cx,cy+hh-4.2*s,RN(8.2*s),'rgba(92,62,18,.8)');drawBackRails(c,g,t,d,b,s);
 }
 if(t.wet)dia(c,tf,cx,cy,4*s,Q(.24+S(tm*5+t.x)*.05),Q(.72),1.2);
 const nw=getTile(g,t.x-1,t.y),ne=getTile(g,t.x,t.y-1);
 if(t.passable&&el>=1){
  const hd=(dx,dy)=>t.stairDirs?.some(([sx,sy])=>sx===dx&&sy===dy);
  if((nw?.passable&&nw.elevation===el+1&&nw.code!=='B')||hd(-1,0))drawIsoStairs(c,d,true,ep,topC,rgtC);
  if((ne?.passable&&ne.elevation===el+1&&ne.code!=='B')||hd(0,-1))drawIsoStairs(c,d,false,ep,topC,lftC);
 }
 if(t.code==='T')drawLantern(c,d0.x,d0.y+3.5*s,b,s,tm);
 drawShadow(c,g,t,d);
}

function drawWaterline(c,tf,g,t,d,dep){
 const s=tf.scale;
 for(const[a,p,adjW,out]of[[d[3],d[2],isW(getTile(g,t.x,t.y+1)),t.y===tf.rows-1],[d[2],d[1],isW(getTile(g,t.x+1,t.y)),t.x===tf.cols-1]])if(adjW||out){
  const yB=adjW&&t.elevation>0?MN(dep,t.elevation*tf.elevPx+3*s):dep,yT=yB-MN(yB,(adjW?10:12.5)*s);
  stp(c,a,p,yT,yB,lg(c,0,a.y+yT,0,a.y+yB,[[0,D(0)],[.35,'rgba(18,74,60,.42)'],[1,'rgba(6,26,34,.58)']]));
  lp(c,a,p,W(.28),1.1*s,yT+2.2*s);
 }
}
function drawArch(c,d,dep,s,l,r,b){
 for(const[ok,a,p]of[[l,d[3],d[2]],[r,d[2],d[1]]])if(ok){
  const m=mix(a,p,.5),my=m.y+dep-12*s,rx=5.4*s,ry=8*s;
  c.fillStyle=D(.48);c.beginPath();c.moveTo(m.x-rx,my+ry);c.lineTo(m.x-rx,my);c.arc(m.x,my,rx,3.14,0);c.lineTo(m.x+rx,my+ry);c.closePath();c.fill();
  c.strokeStyle=W(.18);c.beginPath();c.arc(m.x,my,rx+.7,3.14,0);c.stroke();dot(c,m.x+rx*1.65,my+2*s,1.7*s,null,b.brass,s);
 }
}
function drawBackRails(c,g,t,d,b,s){
 const rh=5.5*s;
 for(const[nb,a,p]of[[getTile(g,t.x-1,t.y),d[3],d[0]],[getTile(g,t.x,t.y-1),d[0],d[1]]])if(!nb||nb.elevation<=t.elevation-2||isW(nb)){
  lp(c,a,p,D(.68),1.2*s,-rh);
  for(const f of[.15,.5,.85]){const q=mix(a,p,f);ln(c,q.x,q.y,q.x,q.y-rh,D(.72),1.15*s);dot(c,q.x,q.y-rh,1.15*s,b.brass);}
 }
}
function drawBanks(c,s,g,t,d){
 const bh=7.5*s;
 for(const[nb,a,p,col]of[[getTile(g,t.x-1,t.y),d[3],d[0],D(.62)],[getTile(g,t.x,t.y-1),d[0],d[1],D(.72)]])if((nb?.elevation??-1)>t.elevation){stp(c,a,p,0,bh,col);lp(c,a,p,Q(.28),s,bh-.8);}
}
function drawShadow(c,g,t,d){
 const[d0,d1,d2,d3]=d,n=getTile(g,t.x,t.y-1),w=getTile(g,t.x-1,t.y);
 if(w&&(w.elevation>t.elevation||'PCG'.includes(w.code))){const a=mix(d0,d1,.5),b=mix(d3,d2,.5);pg(c,[d0.x,d0.y,a.x,a.y,b.x,b.y,d3.x,d3.y],D(.2));}
 if(n&&(n.elevation>t.elevation||'PCG'.includes(n.code))){const a=mix(d1,d2,.5),b=mix(d0,d3,.5);pg(c,[d0.x,d0.y,d1.x,d1.y,a.x,a.y,b.x,b.y],D(.2));}
}
function drawWater(c,tf,st,d,cx,cy,tile,b,t,dp,tx){
 const s=tf.scale,fl=flowOf(st,tile),ivx=fl.fx-fl.fy,ivy=(fl.fx+fl.fy)*.5;
 c.save();tracePoly(c,d);c.clip();
 if(tx?.caustics){c.save();const ox=dp?S(t*.5)*6:t*22*ivx%96,oy=dp?C(t*.4)*4:t*22*ivy%48;c.translate(ox,oy);c.globalAlpha=dp?.34:.62;c.fillStyle=tx.caustics;c.fillRect(cx-tf.halfW-ox-4,cy-tf.halfH-oy-4,tf.tileW+8,tf.tileH+8);c.restore();}
 const ph=t*1.6+tile.x*.7+tile.y*.9;
 if(dp){
  if(isWhirl(st,tile)){
   ell(c,cx,cy,22*s,11*s,rg(c,cx,cy,1.5*s,20*s,[[0,'rgba(1,10,18,.94)'],[.45,'rgba(6,44,62,.76)'],[.85,Q(.28)],[1,Q(0)]]));
   for(let r=1;r<=3;r++){const a=t*(3.1-r*.45)+r*2.1;c.strokeStyle=r===1?'#d8fcff':Q(r===2?.78:.36);c.lineWidth=(2.2-r*.42)*s;c.beginPath();c.ellipse(cx,cy,r*5.8*s,r*2.9*s,0,a,a+3.9);c.stroke();}
   ell(c,cx,cy,2.2*s,1.1*s,Q(.65));
  }else{
   c.strokeStyle=Q(.22);c.lineWidth=1.2*s;
   for(let k=-1;k<=1;k++){const oy=cy+k*7.2*s,sx=cx+S(ph+k)*4*s;c.beginPath();c.moveTo(sx-11*s,oy);c.quadraticCurveTo(sx,oy-2.4*s,sx+11*s,oy);c.stroke();}
   for(const[dx,dy,a,p]of[[-1,0,d[3],d[0]],[0,-1,d[0],d[1]]])if((getTile(st.grid,tile.x+dx,tile.y+dy)?.elevation??0)>=1)lp(c,a,p,W(.32),1.8*s);
  }
 }else{
  const vx=ivx*16*s,vy=ivy*16*s,px=-vy*.42,py=vx*.21,sh=(t*1.25+(tile.x+tile.y)*.17)%1-.5;
  ln(c,cx-vx*.9,cy-vy*.9,cx+vx*.9,cy+vy*.9,Q(.28),6*s);
  for(let k=-1;k<=1;k++){const f=(sh+k*.33+1.5)%1-.5,bx=cx+px*k*.9+vx*f*.85,by=cy+py*k*.9+vy*f*.85;ln(c,bx-vx*.34,by-vy*.34,bx+vx*.34,by+vy*.34,k?b.waterFoam:W(.92),(k?1.25:1.85)*s);}
  const wx=cx+vx*sh*.45,wy=cy+vy*sh*.45;
  c.strokeStyle=W(.72);c.lineWidth=1.25*s;c.lineCap='round';
  c.beginPath();c.moveTo(wx-vx*.22+px*.65,wy-vy*.22+py*.65);c.lineTo(wx+vx*.12,wy+vy*.12);c.lineTo(wx-vx*.22-px*.65,wy-vy*.22-py*.65);c.stroke();
 }
 c.restore();
}
function drawEdgeFalls(c,tf,d,tile,t){
 const s=tf.scale,w=tile.code==='W',dr=tf.slabDepth+(w?18:10)*s;
 for(const[ok,a,p]of[[tile.y===tf.rows-1,d[3],d[2]],[tile.x===tf.cols-1,d[2],d[1]]])if(ok){
  stp(c,a,p,0,dr,lg(c,0,a.y,0,a.y+dr,[[0,w?W(.86):Q(.42)],[.45,w?Q(.68):'rgba(18,98,128,.36)'],[1,Q(0)]]));
  lp(c,a,p,w?W(.92):Q(.36),(w?2.4:1.2)*s,.8);
  for(let i=1,n=w?4:2;i<=n;i++){const q=mix(a,p,i/(n+1)),off=(t*(w?32:14)+i*8)%(dr*.72);ln(c,q.x,q.y+off,q.x,q.y+MN(dr,off+11*s),w?W(.84):Q(.28),(w?1.5:.9)*s);}
  if(w){const m=mix(a,p,.5);ell(c,m.x,m.y+dr-5*s,24*s,11*s,rg(c,m.x,m.y+dr-5*s,2,22*s,[[0,W(.42)],[.6,Q(.16)],[1,Q(0)]]));}
 }
}
function drawLantern(c,x,y,b,s,t){
 const r=(30+S(t*3.5)*3)*s;
 dot(c,x,y-16*s,r,rg(c,x,y-16*s,1.5,r,[[0,b.lanternGlow],[1,G(0)]]));
 ln(c,x,y,x,y-15*s,'#251e18',2.2*s);dot(c,x,y-16.5*s,4.1*s,'#fff5c8',b.brassDark,1.2*s);
 pg(c,[x-4.8*s,y-19*s,x,y-23*s,x+4.8*s,y-19*s],'#38464c');
}
function drawWheel(c,x,y,r,s,t,spin,b){
 c.save();c.translate(x,y);c.fillStyle=D(.45);c.beginPath();c.ellipse(0,s,r*.62,r*1.05,.28,0,6.28);c.fill();
 c.scale(.56,1);const a0=spin?t*2.5:.35;dot(c,0,0,r,null,b.brassDark,2.6*s);dot(c,0,0,r,null,b.brass,1.5*s);
 for(let i=0;i<8;i++){const a=a0+i*.785;ln(c,0,0,C(a)*r,S(a)*r,b.brass,1.25*s);dot(c,C(a)*(r+1.6*s),S(a)*(r+1.6*s),1.8*s,i%2?'#e8bd5a':'#94631e');}
 dot(c,0,0,2.4*s,'#fff1be');c.restore();
}

// 3. Sculpted architectural props (sluice gate + waterwheel, parapet, lock obelisk)
export function renderIsoTileProp(c,tf,st,tile,b,t,tx=null){
 const{cx,cy}=isoProject(tf,tile.x,tile.y,tile.elevation),s=tf.scale,mp=tx?{left:tx.masonryL,right:tx.masonryR}:null;
 if(tile.code==='C'){
  const bh=12.5*s;ell(c,cx+5*s,cy+2*s,21*s,10.5*s,D(.24));
  drawIsoPrism(c,tf,cx,cy-bh,bh,b.bastionTop,b.bastionLeft,b.bastionRight,8.5*s,D(.42),tx?{top:tx.stoneTop,...mp}:null);
  for(const dx of[-10.5,10.5])drawIsoBox(c,cx+dx*s,cy-bh-5.5*s,8.5*s,4.3*s,5.5*s,b.towerTop,b.bastionLeft,b.bastionRight);
  pg(c,[cx,cy-bh-2.5*s,cx+4.8*s,cy-bh+2.5*s,cx,cy-bh+7.5*s,cx-4.8*s,cy-bh+2.5*s],b.brass,D(.65));
 }else if(tile.code==='P'){
  const h=32*s;ell(c,cx+7*s,cy+3*s,19*s,9.5*s,D(.28));
  drawIsoBox(c,cx,cy-6*s,19*s,9.5*s,6*s,b.bastionTop,b.bastionLeft,b.bastionRight);
  drawIsoPrism(c,tf,cx,cy-h,h-5*s,b.towerTop,b.towerLeft,b.towerRight,16*s,D(.4),mp);
  drawIsoBox(c,cx,cy-h+s,15.5*s,7.8*s,3*s,b.brass,b.brassDark,'#4d3209',D(.5));
  pg(c,[cx,cy-h-11*s,cx+11*s,cy-h-s,cx,cy-h+4.5*s,cx-11*s,cy-h-s],'#337576',D(.5));
  drawLantern(c,cx,cy-h+3*s,b,s*.88,t);
 }else if(tile.code==='G'){
  const g=st.gates.find(x=>x.id===tile.gateId),op=Boolean(g?.open),hv=Boolean(g&&st.hoverGateId===g.id),h=23*s;
  const d=drawIsoPrism(c,tf,cx,cy-h,h,op?'#2297a6':'#c7922e',op?'#146f7d':'#966816',op?'#0b4752':'#63430a',6*s,hv?'#ffe68c':D(.46),mp);
  for(const dx of[-11,11])drawIsoBox(c,cx+dx*s,cy-h-2.5*s,7.5*s,3.8*s,4.5*s,b.towerTop,b.bastionLeft,b.bastionRight);
  for(const f of[.35,.68]){lp(c,d[3],d[2],op?Q(.32):G(.36),1.2*s,h*f);lp(c,d[2],d[1],op?Q(.24):G(.26),1.2*s,h*f);}
  const wr=!g||g.flowDx>=g.flowDy,wm=wr?mix(d[3],d[2],.5):mix(d[2],d[1],.5);
  drawWheel(c,wm.x+(wr?-2:2)*s,wm.y+h*.52,9.5*s,s,t,op,b);
  if(op&&g){
   const fx=g.flowDx-g.flowDy,fy=g.flowDx+g.flowDy,sx=cx+fx*11*s,sy=cy-7*s+fy*3*s,ox=cx+fx*tf.halfW*.78,oy=cy+fy*tf.halfH*.78+5*s;
   c.save();c.fillStyle='#041d28';c.beginPath();c.ellipse(sx,sy+s,8.5*s,6.5*s,0,3.14,0);c.fill();c.strokeStyle=b.brass;c.lineWidth=1.4*s;c.stroke();
   ell(c,ox,oy,23*s,11.5*s,rg(c,ox,oy,2,22*s,[[0,W(.55)],[.55,Q(.22)],[1,Q(0)]]));
   for(const[off,w,col]of[[-5*s,4.4*s,'rgba(28,176,204,.82)'],[5*s,4*s,'rgba(38,194,218,.78)'],[-2.2*s,3.2*s,Q(.92)],[1.2*s,3.4*s,W(.96)]]){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(sx+off*.45,sy);c.quadraticCurveTo((sx+ox)*.5+off,sy-7*s,ox+off,oy);c.stroke();}
   for(let r=0;r<2;r++){const rad=(9+r*5.5+S(t*7.5+r*1.4)*2)*s;ell(c,ox,oy,rad,rad*.48,null,r?Q(.56):W(.92),(r?1.25:1.75)*s);}
   c.restore();
  }
  c.save();c.translate(cx,cy-h-10*s);c.rotate(op?t*2.1:0);
  const vr=10*s;dot(c,0,0,vr,null,'#122230',4.2*s);dot(c,0,0,vr,null,op?'#7cf6ff':b.brass,2.4*s);
  for(let i=0;i<6;i++){const a=i*1.047;ln(c,0,0,C(a)*vr,S(a)*vr,op?'#b8fbff':'#f4cf6a',1.6*s);}
  dot(c,0,0,3.2*s,'#142432');dot(c,-.8*s,-.8*s,1.3*s,'#fff5cc');c.restore();
  const pw=44*s,ph=12.5*s,px=cx-pw*.5,py=cy-10.5*s;
  drawRoundedRect(c,px,py,pw,ph,3.5);fs(c,op?'#09525e':'#573706',hv?'#fff2a6':op?'#6ef5ff':'#f2c14e',1.15);
  c.fillStyle=W(.16);c.fillRect(px+2,py+1,pw-4,ph*.34);
  txt(c,g?.name?`${g.name[0]}·${op?'OPEN':'SHUT'}`:op?'OPEN':'SLUICE',cx,py+ph*.74,RN(7.8*s),'#fffdf7');
 }
}
