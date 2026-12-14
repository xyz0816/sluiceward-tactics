// 3D tactical range pads, curved move-attack preview ribbons, branching lightning & hydraulic VFX.
import * as THREE from '../vendor/three.module.min.js';
import { getAbility } from './abilities.js';
import { gridToWorld } from './config.js';
import { previewAttack } from './combat.js';
import { previewGateToggle } from './hydraulics.js';
import { computeAbilityTargets } from './pathfinding.js';
import { getActiveUnit, getUnitById } from './state.js';
import { getTile } from './terrain.js';

export function createTacticalFxLayer(scene) { return initTacticalFx(scene); }
export function spawnParticles(state, gridX, gridY, color = '#7bf5ff', count = 12, speed = 2.6) { emitParticles3D(state, gridX, gridY, color, count, speed); }
export function buildTacticalOverlayState(state) { return computeOverlayState(state); }

const {Group,Mesh,Vector3:V3,CatmullRomCurve3:CR,TubeGeometry:TG,LineCurve3:LC,MeshBasicMaterial:MBM,PlaneGeometry:PG,BoxGeometry:BG,RingGeometry:RG,CircleGeometry:CG,ConeGeometry:NG,SphereGeometry:SG}=THREE,{sin,cos,abs,max,min,atan2,floor,round}=Math,HP=Math.PI/2;
const PAD=new PG(.92,.92),EDGE=new BG(.95,.036,.078),RING=new RG(.32,.43,24),DISC=new CG(.34,20),CONE=new NG(.14,.3,12),SPH=new SG(1,9,7),UP=new V3(0,1,0);
const EDGES=[[0,-1,0,-.45,0],[0,1,0,.45,0],[-1,0,-.45,0,HP],[1,0,.45,0,HP]],V=w=>new V3(w.x,w.y,w.z);

function initTacticalFx(scene){
 const rt=new Group();rt.name='tactical-fx-3d';const stG=new Group(),dyG=new Group(),ptG=new Group();rt.add(stG,dyG,ptG);scene.add(rt);
 let lk='',sD=[],dD=[];const hd={ch:[],pu:[],bc:[]},pool=[];
 const gw=(d,c,op=1,add=0,dbl=0)=>{const m=new MBM({color:c,transparent:op<1||!!add,opacity:op,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,side:dbl?THREE.DoubleSide:THREE.FrontSide,depthWrite:!(op<1||add)});d.push(m);return m;};
 const put=(g,geo,mat,p,r=null,sc=null)=>{const m=new Mesh(geo,mat);if(p)m.position.set(...p);if(r)m.rotation.set(...r);if(sc)Array.isArray(sc)?m.scale.set(...sc):m.scale.setScalar(sc);g.add(m);return m;};
 const tb=(g,d,cv,sg,r,m)=>{const geo=new TG(cv,sg,r,6,false);d.push(geo);return put(g,geo,m);};
 const addS=(g,ks,fH,fO,eH,yL,eO=.94,eS=null)=>{const ok=new Set();for(const k of ks){const[x,y]=k.split(',').map(Number),t=getTile(g,x,y);if(t&&t.code!=='~')ok.add(k);}if(!ok.size)return;const fM=fO>0?gw(sD,fH,fO):null,eM=eH?gw(sD,eH,eO):null;for(const k of ok){const[x,y]=k.split(',').map(Number),w=gridToWorld(g,x,y,yL);if(fM)put(stG,PAD,fM,[w.x,w.y,w.z],[-HP,0,0]);if(eM)for(const[dx,dy,ox,oz,ry]of EDGES)if(!ok.has(`${x+dx},${y+dy}`))put(stG,EDGE,eM,[w.x+ox,w.y+.012,w.z+oz],[0,ry,0],eS);}};
 const bolt=(fW,tW,t,sd)=>{const s=V(fW),e=V(tW),sp=e.clone().sub(s),side=new V3(-sp.z,0,sp.x).normalize(),pts=[s];for(let i=1;i<7;i++){const f=i/7,j=(i%2?1:-1)*(.14+abs(sin(i*4.3+sd*2.1+floor(t*8)*.7))*.16),pt=s.clone().lerp(e,f).addScaledVector(side,j);pt.y+=sin(f*Math.PI)*.32+(i%2?.06:-.05);pts.push(pt);}pts.push(e);const cv=new CR(pts);for(const[r,col,op,add]of[[.064,0x0088ff,.26,1],[.034,0x00dcff,.92,0],[.011,0xe8feff,1,0]])tb(dyG,dD,cv,18,r,gw(dD,col,op,add));for(const idx of[2,3,5]){const sg=idx===3?-1:1,bE=pts[idx].clone().addScaledVector(side,sg*.36).addScaledVector(sp,.1);bE.y+=sg*.16;tb(dyG,dD,new LC(pts[idx],bE),4,.012,gw(dD,0x4ceeff,.9));}};
 const rg=(w,c,op,ls)=>ls.push(put(stG,RING,gw(sD,c,op,0,1),[w.x,w.y,w.z],[-HP,0,0]));
 return{
  syncEffects(s,t,dt){
   const ov=computeOverlayState(s),key=ovKey(s,ov),g=s.grid,W=(x,y,h)=>gridToWorld(g,x,y,h);
   if(key!==lk){
    clr(stG,sD);sD=[];hd.ch.length=hd.pu.length=hd.bc.length=0;
    addS(g,ov.reachable,0x1565ff,.52,0x64b8ff,.03);addS(g,ov.threat,0xe03424,.24,0xff6452,.034);
    addS(g,ov.range,0xc88a58,0,0xd49662,.036,.34,[1,.55,.45]);addS(g,ov.conductive,0x1cd8f5,.32,0x68f0ff,.042);
    if(ov.gateTiles.size){
     const op=ov.gatePrev?.willOpen??true,dx=ov.gatePrev?.flowDx??1,dy=ov.gatePrev?.flowDy??0,cm=gw(sD,op?0xdcfeff:0xffe99a,.9);
     addS(g,ov.gateTiles,op?0x18d8ec:0xe8ac2c,.38,op?0x7efaff:0xffdc6b,.045);
     for(const tk of ov.gateTiles){const[x,y]=tk.split(',').map(Number),w=W(x,y,.09),c=put(stG,CONE,cm,[w.x,w.y,w.z],[0,-atan2(dy,dx),-HP],[.65,.72,.65]);c.userData={bx:w.x,bz:w.z,dx,dy};hd.ch.push(c);}
    }
    if(ov.canAct){const ab=getAbility(s.selectedAbilityId);for(const tk of s.validTargets){const[x,y]=tk.split(',').map(Number),tl=getTile(g,x,y);if(tl&&tl.code!=='~')rg(W(x,y,.048),tl.gateId&&ab?.canToggleGate?0xffd65c:0xff5842,.94,hd.pu);}}
    for(const m of s.mortars)for(let y=0;y<g.length;y++)for(let x=0;x<g[0].length;x++){if(abs(x-m.x)+abs(y-m.y)>m.radius)continue;const tl=getTile(g,x,y);if(!tl||tl.code==='~')continue;const w=W(x,y,.052);put(stG,PAD,gw(sD,0xeb3c1e,.34),[w.x,w.y,w.z],[-HP,0,0]);rg({x:w.x,y:w.y+.01,z:w.z},0xff8254,.95,hd.pu);}
    const cur=s.hoverTile??s.cursorTile;if(cur)addS(g,new Set([`${cur.x},${cur.y}`]),0xfffcf0,.14,0xfffcf0,.055);
    if(ov.mvPrev?.path?.length>=2){
     const mv=ov.mvPrev,pts=mv.path.map((st,i)=>{const w=W(st.x,st.y,.16);return new V3(w.x,w.y+(i>0&&i<mv.path.length-1?.18:.06),w.z);});
     if(pts.length===2){const m=pts[0].clone().lerp(pts[1],.5);m.y=max(pts[0].y,pts[1].y)+.3;pts.splice(1,0,m);}
     const cv=new CR(pts),st=!!mv.attackPreview,cC=st?0xffa400:0x2898ff,aM=gw(sD,st?0xffcc30:0x86d8ff);
     tb(stG,sD,cv,26,.072,gw(sD,st?0xffc638:0x74ccff,.34));tb(stG,sD,cv,26,.044,gw(sD,cC));
     for(const f of[.3,.6,.92]){const ar=put(stG,CONE,aM,cv.getPoint(f).toArray(),null,f>.8?.92:.72);ar.quaternion.setFromUnitVectors(UP,cv.getTangent(f));}
     const tl=mv.moveTile??mv.path[mv.path.length-1],dw=W(tl.x,tl.y,.055);
     rg(dw,st?0xffb81c:0x52c4ff,.96,hd.bc);put(stG,DISC,gw(sD,cC,.22,0,1),[dw.x,dw.y-.004,dw.z],[-HP,0,0]);
    }
    lk=key;
   }
   clr(dyG,dD);dD=[];
   if(ov.atkPrev&&ov.origin){
    const tg=getUnitById(s,ov.atkPrev.targetId);
    if(tg?.alive){
     const fW=W(ov.origin.x,ov.origin.y,.62),tW=W(tg.renderX,tg.renderY,.62),a=ov.atkPrev;
     if(a.conductive?.active||a.abilityId==='conductive_surge'||a.abilityId==='copper_arc'){bolt(fW,tW,t,1);(a.conductive?.chainedUnits??[]).forEach((ch,i)=>bolt(tW,W(ch.x,ch.y,.58),t,i+2));}
     else if(ov.mvPrev?.isMoveAndStrike)tb(dyG,dD,new CR([V(fW),new V3((fW.x+tW.x)*.5,max(fW.y,tW.y)+.55,(fW.z+tW.z)*.5),V(tW)]),16,.038,gw(dD,0xffb424,.95));
    }
   }
   for(const fx of s.effects){
    const a=fx.sticky?1:max(0,min(1,fx.ttl/fx.maxTtl));
    if(fx.kind==='flood_wave'){const m=gw(dD,0x3ce8ff,a*.45,1);for(const p of fx.tiles){const w=W(p.x,p.y,.14);put(dyG,PAD,m,[w.x,w.y,w.z],[-HP,0,0]);}}
    else if(fx.kind==='tracer'&&fx.style==='volt')bolt(W(fx.fromX,fx.fromY,.62),W(fx.toX,fx.toY,.62),t,fx.fromX+fx.toY);
   }
   const cls=s.steamClouds.filter(c=>c.turns>0);
   if(cls.length){
    const m=new THREE.MeshStandardMaterial({color:0xeafbff,emissive:0x7ac8dc,emissiveIntensity:.25,roughness:.92,transparent:true,opacity:.44,depthWrite:false});dD.push(m);
    for(const cl of cls){const b=W(cl.x,cl.y,.34);for(let i=0;i<5;i++){const r=.24+(i%3)*.08,a=i*1.28+t*.45+cl.x;put(dyG,SPH,m,[b.x+cos(a)*.24,b.y+(i%3)*.11,b.z+sin(a)*.24],null,[r*1.25,r*.85,r*1.25]);}}
   }
   for(const c of hd.ch){const v=((t*1.4)%1)-.5;c.position.x=c.userData.bx+c.userData.dx*v*.42;c.position.z=c.userData.bz+c.userData.dy*v*.42;}
   const pS=.94+sin(t*5.2)*.08,bS=1+sin(t*4.5)*.08;for(const r of hd.pu)r.scale.setScalar(pS);for(const b of hd.bc)b.scale.setScalar(bS);
   tickPt(ptG,pool,s,dt,put);
  },
  dispose(){clr(stG,sD);clr(dyG,dD);scene.remove(rt);},
 };
}

function emitParticles3D(s,gx,gy,color,cnt,spd){if(!s?.particles)return;for(let i=0;i<cnt;i++){const a=(i/cnt)*6.283+(s.rng?s.rng.next()*.45:i*.37),r=spd*(.45+(s.rng?s.rng.next()*.65:(i%3)*.25));s.particles.push({x:gx,y:gy,ox:0,oy:.35,oz:0,vx:cos(a)*r*.45,vy:1.4+(i%3)*.65,vz:sin(a)*r*.45,color,size:.055+(i%3)*.02,ttl:.55,maxTtl:.65});}}
function computeOverlayState(s){
 const act=getActiveUnit(s),canAct=!!(act?.faction==='ally'&&!s.outcome),S=Set,reachable=canAct?new S(s.reachableMap.keys()):new S(),range=canAct?new S(s.rangeTiles):new S(),threat=new S(),conductive=new S(),gateTiles=new S(),{grid:g,units,hoverTile:hv,validTargets:vt,moveAttackPreview:mp}=s;
 if(s.showThreat)for(const f of units)if(f.alive&&f.faction==='enemy'){const ab=getAbility(f.abilities[0]);if(ab)for(const k of computeAbilityTargets(s,f,ab,f).rangeTiles)threat.add(k);}
 let gatePrev=s.hoverGatePreview??(s.hoverGateId?previewGateToggle(s,s.hoverGateId):null),atkPrev=mp?.attackPreview??null,origin=mp?.moveTile??(act?{x:act.x,y:act.y}:null);
 if(canAct&&hv){const{x,y}=hv,t=getTile(g,x,y),ab=getAbility(s.selectedAbilityId);if(t?.gateId&&!gatePrev)gatePrev=previewGateToggle(s,t.gateId);if(!atkPrev&&ab&&vt.has(`${x},${y}`)&&!(t?.gateId&&ab.canToggleGate)){const tg=units.find(u=>u.alive&&u.faction!==act.faction&&u.x===x&&u.y===y);if(tg){atkPrev=previewAttack(s,act,tg,ab);origin={x:act.x,y:act.y};}}}
 for(const t of atkPrev?.conductive?.active?atkPrev.conductive.waterTiles:[])conductive.add(`${t.x},${t.y}`);
 for(const t of gatePrev?.affectedTiles??[])gateTiles.add(`${t.x},${t.y}`);
 return{active:act,canAct,reachable,range,threat,conductive,gateTiles,gatePrev,atkPrev,origin,mvPrev:mp??null};
}
function ovKey(s,o){const m=o.mvPrev,h=s.hoverTile,c=s.cursorTile;return[s.mapId,s.activeUnitId,s.selectedAbilityId,+s.showThreat,h?.x,h?.y,c?.x,c?.y,s.hoverGateId,o.reachable.size,o.range.size,o.conductive.size,o.gateTiles.size,o.atkPrev?.targetId,m?.unitId,m?.moveTile?.x,m?.moveTile?.y,m?.targetId,m?.path?.length,s.outcome,s.mortars.length].join('|');}
function clr(g,d){while(g.children.length)g.remove(g.children[0]);for(const it of d)it.dispose();}
function tickPt(g,pl,s,dt,put){s.particles=s.particles.filter(p=>(p.ttl-=dt)>0);while(pl.length<s.particles.length)pl.push(put(g,SPH,new MBM({color:0xffffff,transparent:true,opacity:1})));for(let i=0;i<pl.length;i++){const m=pl[i],p=s.particles[i];if(!p){m.visible=false;continue;}p.ox=(p.ox??0)+(p.vx??0)*dt;p.oy=(p.oy??.35)+(p.vy??0)*dt;p.oz=(p.oz??0)+(p.vz??0)*dt;p.vy=(p.vy??0)-4.8*dt;const b=gridToWorld(s.grid,round(p.x),round(p.y),0);m.visible=true;m.position.set(b.x+p.ox,max(b.y+.04,b.y+p.oy),b.z+p.oz);m.scale.setScalar(p.size??.06);m.material.color.set(p.color??'#7bf5ff');m.material.opacity=max(0,p.ttl/(p.maxTtl||.65));}}
