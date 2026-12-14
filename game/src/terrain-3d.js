// Sculpted 3D canal fortress builder: chamfered masonry, stairs, waterwheels, waterfalls & whirlpools.
import * as THREE from '../vendor/three.module.min.js';
import { WORLD_LAYOUT, gridToWorld } from './config.js';
import { getTile } from './terrain.js';
import { deterministicHash2D } from './textures.js';

export function buildCanalTerrainLayer(scene, state, materials) { return assembleTerrain(scene, state, materials); }
export function computeTopologySignature(state) { return gridSignature(state); }
export function updateTerrainAnimations(animated, materials, state, elapsedSec) { tickTerrain(animated, materials, state, elapsedSec); }

const {Group,Mesh,Color,Vector3,MeshStandardMaterial:MSM,MeshBasicMaterial:MBM,PlaneGeometry:PG,BoxGeometry:BG,CylinderGeometry:CG,ConeGeometry:NG,SphereGeometry:SG,TorusGeometry:TG,RingGeometry:RG}=THREE,D4=[[1,0],[-1,0],[0,1],[0,-1]];
const FY=-.82,HP=Math.PI/2,H=deterministicHash2D,{sin,cos,atan2,sign,max}=Math,PMAT=new MBM({visible:false});
let GEO=null;

function gridSignature(s){return`${s.biomeKey}|${s.mapId}|${s.grid.map(r=>r.map(t=>`${t.code}${t.wet?'w':''}`).join('')).join('/')}|${s.gates.map(g=>`${g.id}:${g.open?1:0}`).join(',')}`;}
function getGeo(){if(GEO)return GEO;const s=new THREE.Shape();s.moveTo(-.22,-.14);s.lineTo(.06,-.14);s.lineTo(.22,0);s.lineTo(.06,.14);s.lineTo(-.22,.14);s.lineTo(-.06,0);s.closePath();return(GEO={pl:new PG(.98,.98),fd:new PG(1,1).rotateX(-HP),bx:new BG(.99,1,.99),cy:new CG(1,1,1,8),cn:new NG(1,1,6),sp:new SG(1,9,7),ar:new CG(.14,.14,.1,10,1,false,0,Math.PI),tr:new TG(1,.14,8,18),rg:new RG(.12,.24,18),ch:new THREE.ExtrudeGeometry(s,{depth:.028,bevelEnabled:false}).rotateX(-HP)});}
const isW=t=>!!(t&&(t.code==='W'||t.code==='~'));
function flowOf(st,t){if(t.flowDx||t.flowDy)return{fx:t.flowDx,fy:t.flowDy,g:null};for(const g of st.gates){const i=g.channel.findIndex(([x,y])=>x===t.x&&y===t.y);if(i<0)continue;const n=g.channel[i+1],p=g.channel[i-1];return n?{fx:sign(n[0]-t.x),fy:sign(n[1]-t.y),g}:p?{fx:sign(t.x-p[0]),fy:sign(t.y-p[1]),g}:{fx:g.flowDx||1,fy:g.flowDy||0,g};}return{fx:1,fy:0,g:null};}
function wpKind(st,t){if(t.code!=='~')return 0;if(D4.every(([dx,dy])=>{const n=getTile(st.grid,t.x+dx,t.y+dy);return n&&n.code!=='~';}))return 2;if(t.y===0||t.y===st.grid.length-1)return 0;return st.gates.some(g=>{const e=g.channel[g.channel.length-1];return e&&e[0]+g.flowDx===t.x&&e[1]+g.flowDy===t.y;})?1:0;}

function assembleTerrain(scene,state,mats){
 const {elevationStep:eS,waterLevel:wL,seaLevel:sL}=WORLD_LAYOUT;
 const {wetCanalWall:wW,dryWall:dW,stoneTop:sT,stoneAlt:sA,bastionTop:bT,towerTop:tT,brass:br,brassDark:bD,wroughtIron:ir,copperRoof:rf,drawbridgeWood:wd,canalWater:cW,canalFoam:cF,waterfallCurtain:wfM,drySpillway:dS,reedBed:rB,maps}=mats;
 const grp=new Group();grp.name='canal-terrain-diorama';scene.add(grp);
 const pMs=[],gPMs=[],disp=[],G=getGeo(),grid=state.grid,an={wh:[],vl:[],sp:[],wp:[],rd:[],lt:[],ch:[],wf:[],fm:[]},gt=(a,b)=>getTile(grid,a,b);
 const K=it=>{disp.push(it);return it;},std=(c,r,m,ex={})=>K(new MSM({color:c,roughness:r,metalness:m,...ex})),rM=std(0x3f8c5c,.78,.04),tpM=std(0x7a4822,.85,.04),lM=K(new MBM({color:new Color(mats.biome.lanternGlow)}));
 const gw=(c,op=1,add=false,dbl=false,ex={})=>K(new MBM({color:c,transparent:op<1||add,opacity:op,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,side:dbl?THREE.DoubleSide:THREE.FrontSide,depthWrite:!(op<1||add),...ex}));
 const put=(p,g,m,pos,sc=null,rot=null,sh=true)=>{const o=new Mesh(g,m);if(pos)o.position.set(...pos);if(sc)Array.isArray(sc)?o.scale.set(...sc):o.scale.setScalar(sc);if(rot)o.rotation.set(...rot);o.castShadow=o.receiveShadow=sh;p.add(o);return o;};
 const box=(p,m,pos,sc,rot=null,sh=true)=>put(p,G.bx,m,pos,sc,rot,sh),P=(g,m,pos,sc,rot,sh)=>put(grp,g,m,pos,sc,rot,sh),B=(m,pos,sc,rot,sh)=>box(grp,m,pos,sc,rot,sh);
 const pick=(t,x,y,z)=>{const h=P(G.pl,PMAT,[x,y+.004,z],null,[-HP,0,0],false);h.userData={gridX:t.x,gridY:t.y};pMs.push(h);};
 const lamp=(x,y,z)=>{P(G.cy,ir,[x,y+.24,z],[.024,.48,.024],null,false);const g=P(G.sp,lM,[x,y+.52,z],.085,null,false);g.userData={p:x+z};an.lt.push(g);P(G.cn,rf,[x,y+.62,z],[.13,.11,.13],null,false);};
 const sides=top=>[wW,wW,top,wW,wW,wW],shM=gw(0xb4ecf8,.28,false,true),spM=gw(0xc8f8ff,.46,true,true);

 for(let y=0;y<grid.length;y++)for(let x=0;x<grid[0].length;x++){
  const t=grid[y][x],w=gridToWorld(grid,x,y,0),cd=t.code;
  if(cd==='~'){
   pick(t,w.x,sL,w.z);const wp=wpKind(state,t);
   if(wp){const e=wp===2,v=new Group();v.position.set(w.x,sL+.018,w.z);for(const[sc,c,op,sp,yo]of[[e?.96:.82,0x2cd2ee,e?.78:.48,1.5,0],[e?.6:.48,e?0xc6fcff:0x78ecff,e?.92:.58,2.7,.005]]){const m=put(v,G.fd,gw(c,op,true,false,{map:maps.whirlpool}),[0,yo,0],sc,null,false);m.userData={sp};an.wp.push(m);}grp.add(v);}
  }else if(cd==='W'){
   B(dW,[w.x,FY+.225,w.z],[1,.45,1],null,false).receiveShadow=true;P(G.pl,cW,[w.x,wL,w.z],null,[-HP,0,0],false).receiveShadow=true;
   const fl=flowOf(state,t);P(G.pl,cF,[w.x,wL+.012,w.z],null,[-HP,0,-atan2(fl.fy,fl.fx)],false);
   for(const[dx,dy,ry,ox,oz]of[[1,0,HP,.48,0],[-1,0,-HP,-.48,0],[0,1,0,0,.48],[0,-1,Math.PI,0,-.48]]){
    const nb=gt(x+dx,y+dy);if(nb&&nb.code!=='~')continue;
    const op=gt(x-dx,y-dy),fh=wL-sL+.04,ch=wL-FY+.06;
    if(!op||op.code!=='~'){
     for(const s of[-.39,.39])B(dW,[w.x+ox+(dx?0:s),FY+ch*.5,w.z+oz+(dy?0:s)],[dx?.12:.22,ch,dy?.12:.22]);
     const f=P(G.pl,wfM,[w.x+ox*1.03,wL-fh*.5,w.z+oz*1.03],[.58,fh,1],[0,ry,0],false);f.userData={p:x*.9+y*1.1};an.wf.push(f);
     P(G.fd,spM,[w.x+ox*1.15,sL+.016,w.z+oz*1.15],[dx?.2:.56,1,dy?.2:.56],null,false);
    }else{B(dW,[w.x+ox,FY+ch*.5,w.z+oz],[dx?.14:1,ch,dy?.14:1]);B(sT,[w.x+ox,wL+.07,w.z+oz],[dx?.16:1,.05,dy?.16:1]);}
   }
   pick(t,w.x,wL,w.z);
  }else if(cd==='D'){
   const h=max(.25,w.y-FY);B(sides(dS),[w.x,FY+h*.5,w.z],[1,h,1]);
   const fl=flowOf(state,t),c=P(G.ch,std(0x26a6b8,.38,.55,{emissive:0x0b4b58,emissiveIntensity:.35}),[w.x,w.y+.008,w.z],null,[0,-atan2(fl.fy,fl.fx),0],false);
   c.userData={gid:fl.g?.id??null};an.ch.push(c);pick(t,w.x,w.y,w.z);
  }else if(cd==='B'){
   P(G.pl,cW,[w.x,wL,w.z],null,[-HP,0,0],false).receiveShadow=true;B(wd,[w.x,w.y-.055,w.z],[.96,.11,.96]);
   const hz=isW(gt(x,y-1))||isW(gt(x,y+1));
   for(const s of[-.45,.45])B(bD,[w.x+(hz?0:s),w.y-.03,w.z+(hz?s:0)],[.98,.14,.075],[0,hz?0:HP,0]);
   for(const px of[-.38,.38])for(const pz of[-.38,.38]){P(G.cy,bD,[w.x+px,w.y-.52,w.z+pz],[.07,.92,.07],null,false);P(G.sp,br,[w.x+px,w.y+.04,w.z+pz],.035,null,false);}
   pick(t,w.x,w.y,w.z);
  }else if(cd==='R'){
   const h=w.y-FY;B(sides(rB),[w.x,FY+h*.5,w.z],[1,h,1]);
   for(let i=0;i<8;i++){const a=i*.785+H(x,y,i)*.35,d=.34+(i%2)*.07,st=new Group();st.position.set(w.x+cos(a)*d,w.y,w.z+sin(a)*d);put(st,G.cn,rM,[0,.2,0],[.024,.42,.024]);if(i%3===0)put(st,G.cy,tpM,[0,.35,0],[.022,.11,.022],null,false);st.userData={p:x*1.3+y*.7+i};grp.add(st);an.rd.push(st);}
   pick(t,w.x,w.y,w.z);
  }else{
   const nearW=D4.some(([dx,dy])=>{const n=gt(x+dx,y+dy);return!n||isW(n);}),wM=nearW?wW:dW,tM=t.elevation>=3?tT:t.elevation===2?bT:(x+y)%2?sA:sT,h=max(.2,w.y-.08-FY);
   B(wM,[w.x,FY+h*.5,w.z],[1,h,1]);B(tM,[w.x,w.y-.04,w.z],t.elevation>=2?[1.02,.09,1.02]:[.95,.08,.95]);
   if(t.wet)P(G.pl,gw(0x52f2ff,.28),[w.x,w.y+.008,w.z],.84,[-HP,0,0],false);
   for(const[dx,dy,ox,oz]of[[0,1,0,.55],[1,0,.55,0],[0,-1,0,-.55],[-1,0,-.55,0]]){const nb=gt(x+dx,y+dy);if(!nb||nb.code==='~'){const fm=P(G.fd,shM,[w.x+ox,sL+.014,w.z+oz],[dx?.12:.98,1,dy?.12:.98],null,false);fm.userData={p:x+y};an.fm.push(fm);}}
   if(nearW&&(x+y)%2===0&&t.elevation>=1)for(const[dx,dy,ry,ox,oz]of[[0,1,0,0,.495],[1,0,HP,.495,0]]){const nb=gt(x+dx,y+dy);if(nb&&!isW(nb))continue;P(G.ar,ir,[w.x+ox,sL+.08,w.z+oz],null,[HP,ry,0],false);P(G.tr,br,[w.x+ox*1.03+(dx?0:.25),sL+.24,w.z+oz*1.03+(dy?0:.25)],.055,[0,ry,0],false);}
   if(cd==='H'||cd==='T')for(const[dx,dy,hz,ox,oz]of[[-1,0,0,-.45,0],[0,-1,1,0,-.45]]){const nb=gt(x+dx,y+dy);if(nb&&nb.elevation>t.elevation-2&&!isW(nb))continue;P(G.cy,ir,[w.x+ox,w.y+.22,w.z+oz],[.015,.9,.015],[hz?0:HP,0,hz?HP:0],false);for(const o of[-.36,0,.36]){const px=w.x+ox+(hz?o:0),pz=w.z+oz+(hz?0:o);P(G.cy,ir,[px,w.y+.11,pz],[.02,.22,.02],null,false);P(G.sp,br,[px,w.y+.23,pz],.032,null,false);}}
   if(t.passable&&t.elevation>=1)for(const[dx,dy,ry]of[[-1,0,-HP],[1,0,HP],[0,-1,Math.PI],[0,1,0]]){const hi=gt(x+dx,y+dy);if(!hi||!hi.passable||hi.code==='B'||hi.elevation!==t.elevation+1)continue;const st=new Group();st.position.set(w.x+dx*.49,w.y,w.z+dy*.49);st.rotation.y=ry;for(let s=0;s<3;s++){const rH=eS*((3-s)/3.1);box(st,s===0?tM:wM,[0,rH*.5,-(s*.11+.06)],[.56,rH,.115]);}grp.add(st);}
   if(cd==='T')lamp(w.x-.36,w.y,w.z-.36);pick(t,w.x,w.y,w.z);
  }

  if(cd==='C')for(const[m,p,sc,r,sh]of[[dW,[w.x,w.y+.17,w.z],[.76,.34,.56]],[bT,[w.x-.24,w.y+.42,w.z],[.24,.18,.52]],[bT,[w.x+.24,w.y+.42,w.z],[.24,.18,.52]],[br,[w.x,w.y+.22,w.z+.27],[.16,.16,.08],[0,0,.785],false]])B(m,p,sc,r,sh??true);
  else if(cd==='P'){for(const[m,p,sc,sh]of[[dW,[w.x,w.y+.12,w.z],[.72,.24,.72]],[tT,[w.x,w.y+.68,w.z],[.46,.92,.46]],[br,[w.x,w.y+1.15,w.z],[.54,.1,.54],false]])B(m,p,sc,null,sh??true);P(G.cn,rf,[w.x,w.y+1.38,w.z],[.32,.36,.32]);lamp(w.x,w.y+.96,w.z);}
  else if(cd==='G'){
   const gate=state.gates.find(e=>e.id===t.gateId),open=!!gate?.open,fx=gate?.flowDx??1,fy=gate?.flowDy??0,gG=new Group();
   gG.position.set(w.x,w.y,w.z);gG.rotation.y=atan2(fx,fy);gG.userData.gridPos={x:t.x,y:t.y};
   const gh=B(PMAT,[w.x,w.y+.56,w.z],[.94,1.15,.94],null,false);gh.userData={gridX:t.x,gridY:t.y,gridPos:{x:t.x,y:t.y}};gPMs.push(gh);
   box(gG,open?std(0x1e8f9e,.34,.72,{emissive:0x0b4b56,emissiveIntensity:.35}):br,[0,.36,0],[.84,.72,.72]);for(const sx of[-.36,.36])box(gG,tT,[sx,.44,0],[.24,.88,.78]);
   const wh=new Group();wh.position.set(fx>fy?-.46:.46,.36,0);wh.rotation.y=HP;wh.userData={s:open};put(wh,G.tr,br,null,.24,null,false);
   for(let i=0;i<4;i++)box(wh,bD,null,[.46,.028,.028],[0,0,i*.785],false);for(let i=0;i<8;i++){const a=i*.785;box(wh,wd,[cos(a)*.27,sin(a)*.27,0],[.08,.035,.11],[0,0,a],false);}gG.add(wh);an.wh.push(wh);
   const vl=new Group(),vM=open?std(0x6ef6ff,.28,.75,{emissive:0x24c6e0,emissiveIntensity:.55}):br;vl.position.set(0,.96,0);vl.userData={s:open};
   put(vl,G.tr,vM,null,.21,[HP,0,0],false);for(let i=0;i<3;i++)box(vl,vM,null,[.4,.024,.024],[0,i*1.047,0],false);put(vl,G.cy,ir,[0,-.14,0],[.02,.24,.02],null,false);gG.add(vl);an.vl.push(vl);
   if(open){
    put(gG,G.ar,ir,[0,.14,.36],[1.5,1,1.4],[HP,0,0],false);const dy=wL-w.y;
    for(const[ox,rad,col,op]of[[-.12,.06,0x22bdd8,.85],[.12,.055,0x3ad2e6,.82],[0,.052,0xe8feff,.95]]){const st=put(gG,K(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new Vector3(ox*.6,.22,.34),new Vector3(ox,.14,.62),new Vector3(ox*1.25,dy+.03,.88)]),12,rad,8,false)),gw(col,op),null,null,null,false);st.userData={p:ox*10};an.wf.push(st);}
    for(let i=0;i<2;i++){const r=put(gG,G.rg,gw(i?0x62f4ff:0xffffff,.75,true,true),[0,dy+.035,.9],null,[-HP,0,0],false);r.userData={o:i*.5};an.sp.push(r);}
   }
   grp.add(gG);
  }
 }
 return{group:grp,pickMeshes:pMs,gatePickMeshes:gPMs,topologySignature:gridSignature(state),update(s,t){tickTerrain(an,mats,s,t);},dispose(){scene.remove(grp);for(const it of disp)it.dispose();}};
}

function tickTerrain(an,mats,s,t){const mp=mats.maps;mp.waterCaustics?.offset.set(t*.08,t*.04);mp.waterFlow?.offset.set(-t*.65,0);mp.waterFall?.offset.set(0,t*.85);for(const w of an.wh)if(w.userData.s)w.rotation.z=-t*2.4;for(const v of an.vl)if(v.userData.s)v.rotation.y=t*1.9;for(const r of an.sp){const p=(t*1.8+r.userData.o)%1;r.scale.set(.65+p*.72,.65+p*.72,1);r.material.opacity=(1-p)*.75;}for(const v of an.wp)v.rotation.y=-t*v.userData.sp;for(const r of an.rd)r.rotation.z=sin(t*2.2+r.userData.p)*.12;for(const l of an.lt)l.scale.setScalar(.085*(.88+sin(t*4.2+l.userData.p)*.14));for(const c of an.ch){const hv=!!(c.userData.gid&&s.hoverGateId===c.userData.gid);c.material.color.setHex(hv?0x72f8ff:0x26a6b8);c.material.emissive.setHex(hv?0x3cecff:0x0b4b58);c.material.emissiveIntensity=hv?.95:.35;}for(const f of an.wf)f.material.opacity=.62+sin(t*6.5+f.userData.p)*.12;for(const f of an.fm)f.material.opacity=.22+sin(t*2.1+f.userData.p)*.07;}
