// Three.js 3D tabletop miniature figurines with PBR metallic/enamel shading, soft shadows & Boss states.
import * as THREE from '../vendor/three.module.min.js';
import { gridToWorld } from './config.js';
import { getTile } from './terrain.js';

export function createUnitsLayer(scene) { return initUnitsLayer3D(scene); }
export function createUnitFigurineMesh(unit) { return buildUnitFigurine3D(unit); }

const T=THREE,{Mesh:M,BoxGeometry:BG,CylinderGeometry:CG,SphereGeometry:SG,TorusGeometry:TG,MeshStandardMaterial:SM,MeshBasicMaterial:BM,DoubleSide:DS}=T,{sin,round,min,PI}=Math;
const TR=op=>({transparent:true,opacity:op}),PK_G=new CG(.42,.42,1.42,8),PK_M=new BM({...TR(0),depthWrite:false,colorWrite:false}),hx=(o,v)=>o.setHex(v);

function initUnitsLayer3D(scene){
 const root=new T.Group(),ms=new Map(),pickMeshes=[];scene.add(root);let mk=null;
 const pl=(r,on,sc)=>{r&&(r.visible=on)&&r.scale.set(sc,sc,1);};
 return{
  root,pickMeshes,
  syncUnits(s,t){
   const k=`${s.mapId}:${s.skirmishSeed??0}`;
   if(mk!==k){for(const g of ms.values())root.remove(g);ms.clear();mk=k;}
   const seen=new Set(),s9=sin(t*9);pickMeshes.length=0;
   for(const u of s.units){
    seen.add(u.id);let g=ms.get(u.id);if(!g){g=buildUnitFigurine3D(u);ms.set(u.id,g);root.add(g);}
    const on=!!u.alive,ud=g.userData,{body,ar,wr,br,wg,ob,fn,lg,pf,fl,rm,pk}=ud;
    if(!(g.visible=pk.visible=on))continue;
    ud.gridPos=pk.userData.gridPos={x:u.x,y:u.y};pk.userData.gridX=u.x;pk.userData.gridY=u.y;pickMeshes.push(pk);
    const bs=u.isBoss,tl=getTile(s.grid,round(u.renderX),round(u.renderY)),p=gridToWorld(s.grid,u.renderX,u.renderY,0);
    const wet=!!tl?.wet,act=u.id===s.activeUnitId&&!s.outcome,ds=wet||(u.statuses?.thermalShock||0)>0,p2=!!(bs&&(u.bossPhase||1)>1&&!ds);
    g.position.set(p.x+(u.lungeX||0)*.45,p.y-(wet?.04:0),p.z+(u.lungeY||0)*.45);
    body.rotation.y=bs?.52:u.facing>=0?.72:-.25;
    body.position.y=.08+sin(t*3.1+u.x*1.4+u.y)*.02;
    pl(ar,act,1+sin(t*5.2)*.08);pl(wr,wet,1+sin(t*3.8+u.x)*.1);pl(br,p2,1+sin(t*6.4)*.07);
    if(wg)wg.rotation.y=sin(t*4.2+u.x)*.09;
    if(ob)ob.scale.setScalar(1+sin(t*8.5)*.16);
    if(fn){hx(fn.color,ds?0x7ec2d8:0xfff0a8);hx(fn.emissive,ds?0x2a7d96:p2?0xff5808:0xff8818);fn.emissiveIntensity=ds?.55:p2?2.65+s9*.35:1.6;}
    if(lg){hx(lg.color,ds?0x4ee8ff:0xff7c24);lg.intensity=ds?.9:p2?3.2+s9*.4:1.8;}
    if(pf)pf.forEach((o,i)=>{const ph=(t*.85+i*.25)%1,m=o.material;o.position.set((i%2?-.02:-.18)+sin(t*2.4+i)*.05,1.02+ph*.48,-.04);o.scale.setScalar(.55+ph*.85);hx(m.color,ds?0xe8fbff:p2?0xff842c:0x8a7d76);m.opacity=(1-ph)*(ds?.72:.65);});
    const hit=u.flashTimer>0;for(const m of fl){hx(m.emissive,hit?0xffffff:m.userData.e);m.emissiveIntensity=hit?.85:m.userData.i;}
    hx(rm.color,act?0xffe07a:u.actedThisRound?0x6f7e8c:bs?0xffb844:u.faction==='ally'?0xe6b84c:0xe85a48);
   }
   for(const[id,g]of ms)if(!seen.has(id)){root.remove(g);ms.delete(id);}
  },
 };
}

function buildUnitFigurine3D(u){
 const root=new T.Group(),ally=u.faction==='ally',ak=u.archetype.slice(0,2),cap=ak==='bo';
 const sc=u.isBoss?1.4:ak==='ba'?1.18:cap?1.14:1,pR=.36*min(1.22,sc);
 const mat=(c,r,m,e=0,ei=0,ex)=>new SM({color:c,roughness:r,metalness:m,emissive:e,emissiveIntensity:ei,...ex});
 const add=(p,g,m,ps,rt)=>{const o=new M(g,m);o.position.set(ps[0]||0,ps[1]||0,ps[2]||0);if(rt)o.rotation.set(...rt);o.castShadow=o.receiveShadow=true;return p.add(o),o;};
 const ring=(a,b,c,op,y)=>{const r=new M(new T.RingGeometry(a,b,28),new BM({color:c,side:DS,...TR(op)}));r.rotation.x=-PI*.5;r.position.y=y;r.visible=false;return root.add(r),r;};
 const grp=(p,ps,rt)=>{const g=new T.Group();g.position.set(...ps);if(rt)g.rotation.set(...rt);return p.add(g),g;};
 const tri=(a,b,c,d)=>new T.ShapeGeometry(new T.Shape().moveTo(0,0).lineTo(a,b).lineTo(c,d).closePath());

 const rm=mat(ally?0xe6b84c:0xe85a48,.36,.72);
 add(root,new CG(pR*.94,pR,.08,20),mat(ally?0x184b82:0x64201a,.58,.24),[0,.04,0]);
 add(root,new TG(pR*.96,.02,8,24),rm,[0,.08,0],[1.57,0,0]);
 const ar=ring(pR*1.08,pR*1.28,0xffd65e,.92,.022),wr=ring(pR*1.02,pR*1.18,0xbcfaff,.7,.03);
 const body=grp(root,[0,.08,0]);body.scale.setScalar(sc);
 const pk=new M(PK_G,PK_M);pk.position.y=.72;body.add(pk);

 const fl=[],pal={};
 for(const[k,c,r,m,e=0,ei=0,sd]of[
  ['f',ally?0x246ec6:0xdc4230,.58,.12],['d',ally?0x113660:0x601a16,.68,.1],
  ['i',0x637186,.38,.62],['b',0xeab448,.36,.72],['v',0xf8f2e6,.6,.05],['s',0xeac098,.72,.04],
  ['t',0xd4eaf8,.28,.76],['p',0xd0824a,.36,.7],['c',0x78faff,.2,.1,0x3ae8ff,1.65],
  ['e',0xffcc62,.24,.1,0xff741a,1.85],['n',0xe84632,.56,.08,0,0,DS],
 ]){const mt=mat(c,r,m,e,ei,sd&&{side:sd});mt.userData={e,i:ei};fl.push(mt);pal[k]=mt;}

 const build=(p,sp)=>{
  for(const raw of sp.split('|')){
   const mir=raw[0]==='~',[gm,rs]=(mir?raw.slice(1):raw).split('@'),[k,ds]=gm.split(':'),[ps,tl]=rs.split('#'),[mk,rt]=tl.split('^'),d=ds.split(',').map(Number);
   const g=k==='b'?new BG(d[0],d[1],d[2]??d[0]):k==='c'?new CG(d[0],d[2]==null?d[0]:d[1],d.at(-1),12):k==='n'?new T.ConeGeometry(d[0],d[1],14):k==='t'?new TG(d[0],d[1],8,16,d[2]??PI*2):k==='d'?new SG(d[0],14,10,0,PI*2,0,PI*.56):new SG(d[0],12,10);
   const pt=ps.split(',').map(Number),rot=rt?rt==='x'?[1.57,0,0]:rt.split(',').map(Number):null;
   add(p,g,pal[mk],pt,rot);mir&&add(p,g,pal[mk],[-(pt[0]||0),pt[1]||0,pt[2]||0],rot&&[rot[0],-rot[1],-rot[2]]);
  }
 };

 const rig={body,ar,wr,rm,fl,pk};
 build(body,'~b:.14,.16,.17@.1,.08#d|'+(SCULPTS[ak]||SCULPTS.dr));
 const sub=SUBS[ak];if(sub)build(grp(body,sub[0],sub[1]),sub[2]);
 if(ak==='vo')rig.ob=add(body,new SG(.15,14,12),pal.c,[.43,1.03,.14]);
 else if(ak==='sk'){
  const wg=grp(body,[0,.56,-.14]);
  add(wg,tri(-.54,.34,-.34,-.34),mat(0xfefaf0,.56,.06,0,0,{...TR(.88),side:DS}),[0,0,0],[0,.34,0]);
  build(wg,'c:.02,.64@-.25,.16,.09#b^.32,0,1.02|c:.015,.46@-.19,-.06,.07#b^.25,0,1.48');rig.wg=wg;
 }else if(cap){
  rig.fn=mat(0xfff0a8,.2,.1,0xff6810,2.2);add(body,new BG(.3,.25,.1),rig.fn,[0,.42,.28]);
  rig.lg=new T.PointLight(0xff7c24,2.8,4.2,1.5);rig.lg.position.set(0,.46,.52);body.add(rig.lg);
  rig.br=ring(pR*1.12,pR*1.36,0xff8c28,.95,.025);
  rig.pf=Array.from({length:4},()=>body.add(new M(new SG(.09,10,8),new BM({color:0xff8838,...TR(.6)}))).children.at(-1));
 }else if(ak==='dr')add(body,tri(.38,-.13,0,-.29),pal.n,[.3,1.22,.1]);
 root.userData=rig;return root;
}

const SCULPTS={
 lo:'c:.2,.25,.46@,.36#f|b:.32,.22,.24@,.44,.04#b|b:.14,.38,.23@,.34,.04#v|~s:.12@.23,.52#b|s:.13@,.68,.02#s|d:.17@,.71#b|c:.2,.04@,.71#b|b:.18,.54,.36@-.31,.4,.18#v^0,.48,0|b:.2,.48,.08@-.32,.4,.21#b^0,.48,0',
 ha:'c:.17,.26,.52@,.38#f|b:.26,.28,.22@,.44,.05#v|c:.22,.05@,.32#b|s:.13@,.7#s|n:.32,.24@,.86#f|t:.17,.03@,.77#b^x',
 vo:'c:.135,.195,.5@,.37#f|b:.14,.44,.19@,.38,.03#v|b:.15,.11,.2@-.23,.59,.01#b^0,0,.22|s:.07@-.27,.64,.02#i|b:.14,.09,.18@.22,.51,.02#b^0,0,-.34|c:.11,.52@-.03,.57,-.21#c|c:.13,.06@-.03,.84,-.21#b|c:.13,.06@-.03,.31,-.21#b|s:.095@-.03,.89,-.21#c|s:.125@,.73#s|b:.23,.09,.16@,.77,.06#b|~s:.04@.06,.76,.14#c|c:.032,.04,.84@.43,.46,.14#b|b:.26,.055,.065@.43,.84,.14#b|b:.046,.26@.32,.97,.14#b|b:.046,.26@.54,.97,.14#b',
 sk:'c:.15,.21,.46@.03,.36,.04#f|b:.14,.34,.2@.04,.38,.06#v|s:.13@.06,.68,.06#s|c:.15,.06@.06,.74,.06#b|t:.14,.03,3.45@.26,.42,.16#t|t:.11,.025,3.45@.18,.3,.22#c',
 ba:'c:.27,.3,.5@,.38#i|b:.32,.26,.28@,.42,.1#f|~s:.165@.33,.54#i|~b:.15,.12,.25@.32,.56,.02#b^0,0,-.26|s:.155@,.71#b|c:.078,.06@,.71,.145#e^x|c:.04,.05,.92@.4,.46,.1#i|b:.28,.06,.07@.4,.78,.1#b|t:.17,.04,3.14@.4,.24,.1#i^0,0,3.14',
 bo:'c:.29,.31,.58@,.42#i|c:.31,.16@,.46#f|t:.31,.03@,.58#b^x|~b:.03,.24,.1@.07,.42,.3#i|c:.07,.08,.48@-.18,.78,-.06#p|c:.06,.07,.4@-.02,.74,-.1#p|c:.09,.04@-.18,1.01,-.06#b|c:.08,.04@-.02,.93,-.1#b|~s:.13@.31,.54#b',
 ri:'c:.17,.24,.48@,.36#i|b:.26,.22,.22@,.44,.04#f|s:.13@,.68#i|c:.27,.04@,.72#i|c:.15,.17,.12@,.78#b|s:.05@.05,.68,.12#e',
 dr:'c:.13,.19,.24@,.26#i|c:.21,.15,.26@,.49#i|b:.23,.24,.2@,.48,.06#f|~b:.13,.09,.2@.23,.56,.02#i^0,0,-.38|n:.155,.32@,.8,.05#i^.14,0,0|s:.045@,.7,.16#e|c:.032,.032,1.28@.29,.64,.09#t|n:.075,.19@.29,1.34,.09#b',
};
const SUBS={
 lo:[[.28,.46,.08],[0,0,-.38],'c:.04,.05,.72@,.18#b|t:.13,.04,4.55@,.58#b'],
 ha:[[.18,.45,.16],[.18,0,-1.08],'c:.03,.04,.96@,.12#b|n:.09,.22@,.68#t'],
 bo:[[.26,.66,.05],[-.45,.2,-.35],'c:.11,.12,.44@,.12#i|c:.12,.08@,.3#b'],
 ri:[[.16,.46,.12],null,'c:.03,.04,.92@,,.32#b^x|s:.05@,,.78#e'],
};