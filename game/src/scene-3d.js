// Three.js WebGL diorama controller: PBR lighting, 4 biome horizons, framing camera & raycasting.
import * as THREE from '../vendor/three.module.min.js';
import { BIOMES, WORLD_LAYOUT, gridToWorld } from './config.js';
import { buildCanalTerrainLayer, computeTopologySignature } from './terrain-3d.js';
import { createBiomeMaterialSet, deterministicHash2D } from './textures.js';
import { createUnitsLayer } from './units-3d.js';
import { createTacticalFxLayer } from './water-fx-3d.js';

export function createSceneController(canvas3d, initialState) { return initDioramaScene(canvas3d, initialState); }
export function configureBiomeAtmosphere(rig, scene, biomeKey, materials) { applyBiomeRig(rig, scene, biomeKey, materials); }
export function computeFramingCameraPose(cols, rows, aspect, yawOffset = 0, zoom = 1) { return solveCameraPose(cols, rows, aspect, yawOffset, zoom); }

const T=THREE,{Color,Group,Mesh,Vector2,Vector3,MeshStandardMaterial:MSM,MeshBasicMaterial:MBM}=T;
const {elevationStep:eStep,tileSize,seaLevel:sLvl,gridCols,gridRows}=WORLD_LAYOUT;
const BOX=new T.BoxGeometry(1,1,1),CYL=new T.CylinderGeometry(.32,.56,1,10),SPH=new T.SphereGeometry(1,10,8),BEAM=new T.PlaneGeometry(5.6,13.5).rotateZ(1.5708).translate(6.75,0,0),skyC=new Map(),H=deterministicHash2D,{sin,cos,abs,min,max,round}=Math;
const PR={
 grand_sluice:['#fff2d6',2.32,[-9,14,8],'#bce6ff','#2c7f94',.94,'#bcecff',.96,'#ffe08a',.6,[3.4,2.4,-1.6],.014,'#166a88','#0c465c',.34],
 copper_aqueduct:['#ffb46a',2.48,[-12,8.5,6],'#ffd09e','#8a4636',.9,'#ffdcb0',1.02,'#ff9a42',.95,[2.4,2.4,1.2],.014,'#7a3c3c','#6c3024',.46],
 tidal_drydock:['#bcdbff',2.25,[-8,12,7],'#7ea8dc','#244666',1.05,'#9cdbff',1.32,'#ff9e42',2.75,[2.2,2.2,1.8],.016,'#163254','#0e223c',.32],
 turbine_citadel:['#a8e0ff',2.15,[-8,13,8],'#82bef5','#184e78',.94,'#82f4ff',1.15,'#4ef2ff',1.8,[2.6,2.4,-1.4],.016,'#10345e','#0d2b52',.36],
};

const put=(p,g,m,pos,sc,rot)=>{const o=new Mesh(g,m);if(pos)o.position.set(...pos);if(sc)Array.isArray(sc)?o.scale.set(...sc):o.scale.setScalar(sc);if(rot)o.rotation.set(...rot);p.add(o);return o;};
const bMat=(c,op=1,add=0,dbl=0,ex={})=>new MBM({color:c,transparent:op<1||!!add,opacity:op,blending:add?T.AdditiveBlending:T.NormalBlending,side:dbl?T.DoubleSide:T.FrontSide,depthWrite:!(op<1||add),...ex});

function initDioramaScene(cv,initSt){
 const ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 Object.assign(ren,{outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:1.12});
 ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1.38,.5,160),rig=buildRig(scene),units=createUnitsLayer(scene),fx=createTacticalFxLayer(scene);
 const ray=new T.Raycaster(),ptr=new Vector2(),pv=new Vector3(),hit=new Vector3(),pl=new T.Plane(new Vector3(0,1,0),-eStep);
 let bk='',mats=null,ter=null,vw=cv.clientWidth||1024,vh=cv.clientHeight||740;
 const resize=()=>{vw=cv.clientWidth||1024;vh=cv.clientHeight||740;ren.setPixelRatio(min(window.devicePixelRatio||1,2));ren.setSize(vw,vh,false);cam.aspect=vw/max(1,vh);cam.updateProjectionMatrix();};
 const syncMap=st=>{const nx=BIOMES[st.biomeKey]?st.biomeKey:'grand_sluice';if(nx!==bk){bk=nx;mats=createBiomeMaterialSet(nx);applyBiomeRig(rig,scene,nx,mats);}const sig=computeTopologySignature(st);if(!ter||ter.topologySignature!==sig){ter?.dispose();ter=buildCanalTerrainLayer(scene,st,mats);}};
 const aimCam=(st,t,dt)=>{const tg=st.cameraTargetYaw??0;st.cameraYaw=(st.cameraYaw??0)+(tg-(st.cameraYaw??0))*min(1,dt*8.5);if(abs(tg-st.cameraYaw)<.001)st.cameraYaw=tg;const p=st.grid?.length?solveIslandPose(st.grid,cam.aspect,st.cameraYaw,st.cameraZoom??1):solveCameraPose(gridCols,gridRows,cam.aspect,st.cameraYaw,st.cameraZoom??1),sh=(st.shakeTime??0)>0?(st.shakeMag??0)*st.shakeTime*.04:0,sx=sh?sin(t*64)*sh:0,sy=sh?cos(t*52)*sh*.7:0;cam.position.set(p.position.x+sx,p.position.y+sy,p.position.z);cam.lookAt(p.target.x+sx*.4,p.target.y,p.target.z);cam.updateMatrixWorld();};
 const renderFrame=(st,t,dt=.016)=>{if((cv.clientWidth&&cv.clientWidth!==vw)||(cv.clientHeight&&cv.clientHeight!==vh))resize();syncMap(st);aimCam(st,t,dt);animateRig(rig,bk,mats,t);ter?.update(st,t);units.syncUnits(st,t,dt);fx.syncEffects(st,t,dt);ren.render(scene,cam);};
 const projectWorldToScreen=(x,y,z)=>{pv.set(x,y,z).project(cam);return{x:(pv.x*.5+.5)*vw,y:(-pv.y*.5+.5)*vh,visible:pv.z>=-1&&pv.z<=1,ndcZ:pv.z};};
 const projectGridToScreen=(g,gx,gy,h=0)=>{const w=gridToWorld(g,gx,gy,h);return{...projectWorldToScreen(w.x,w.y,w.z),world:w};};
 const raycastGridTile=(cx,cy,st)=>{if(!st?.grid?.length)return null;const r=cv.getBoundingClientRect();if(!r.width||!r.height)return null;ptr.set(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);ray.setFromCamera(ptr,cam);const pr=ray.intersectObjects([...(units.pickMeshes??[]),...(ter?.gatePickMeshes??[])],false);if(pr.length)return{x:pr[0].object.userData.gridX,y:pr[0].object.userData.gridY};const h=ter?.pickMeshes?.length?ray.intersectObjects(ter.pickMeshes,false):[];if(h.length)return{x:h[0].object.userData.gridX,y:h[0].object.userData.gridY};if(ray.ray.intersectPlane(pl,hit)){const c=st.grid[0].length,rw=st.grid.length,gx=round(hit.x/tileSize+(c-1)/2),gy=round(hit.z/tileSize+(rw-1)/2);if(gx>=0&&gx<c&&gy>=0&&gy<rw)return{x:gx,y:gy};}return null;};
 resize();if(initSt){syncMap(initSt);aimCam(initSt,0,.016);units.syncUnits(initSt,0,.016);}
 return{scene,camera:cam,renderer:ren,canvas:cv,syncMap,renderFrame,projectWorldToScreen,projectGridToScreen,raycastGridTile,resize,dispose(){ter?.dispose();fx.dispose();ren.dispose();}};
}
function camPose(cx,cz,pW,pH,aspect,yaw,zoom,ky=.238,kx=.248){const pi=.63,d=max((pH*.5)/ky,(pW*.5)/(kx*max(.9,aspect||1.38)))/max(.76,min(1.38,zoom)),hz=d*cos(pi);return{target:{x:cx,y:.34,z:cz},position:{x:cx+sin(yaw)*hz,y:.34+sin(pi)*d,z:cz+cos(yaw)*hz}};}
function solveCameraPose(c,r,a,yo,z){const y=.62+yo;return camPose(0,.06,c*abs(cos(y))+r*abs(sin(y))+.35,(c*abs(sin(y))+r*abs(cos(y)))*sin(.63)+2*cos(.63),a,y,z,.245,.255);}
function solveIslandPose(g,a,yo,z){const y=.62+yo,cy=cos(y),sy=sin(y),cs=g[0].length,rs=g.length;let nU=99,xU=-99,nV=99,xV=-99;for(let r=0;r<rs;r++)for(let c=0;c<cs;c++){if(g[r][c].code==='~')continue;const wx=c-(cs-1)/2,wz=r-(rs-1)/2,u=wx*cy-wz*sy,v=wx*sy+wz*cy;if(u<nU)nU=u;if(u>xU)xU=u;if(v<nV)nV=v;if(v>xV)xV=v;}if(nU>xU)return solveCameraPose(cs,rs,a,yo,z);const uM=(nU+xU)*.5,vM=(nV+xV)*.5;return camPose(uM*cy+vM*sy,-uM*sy+vM*cy+.08,xU-nU+1.12,(xV-nV+1.12)*sin(.63)+2.04*cos(.63),a,y,z);}
function buildRig(scene){const key=new T.DirectionalLight(0xfff1d4,2.3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:2,far:36});Object.assign(key.shadow,{bias:-.0005,normalBias:.025});const hemi=new T.HemisphereLight(0xb9e4ff,0x287a8c,.9),rim=new T.DirectionalLight(0xffe7b3,.68),acc=new T.PointLight(0xffe08a,.8,12,1.4),seaMat=new MSM({color:0x166a88,roughness:.44,metalness:.1,bumpScale:.04}),seaPlane=put(scene,new T.PlaneGeometry(110,110,10,10),seaMat,[0,sLvl-.006,0],null,[-1.5708,0,0]),hg=new Group();rim.position.set(8,6,-9);seaPlane.receiveShadow=true;scene.add(key,hemi,rim,acc,hg);return{key,hemi,rim,acc,seaPlane,seaMat,hg,pv:null,rain:null,vents:[],disp:[]};}

function applyBiomeRig(rig,scene,bk,mats){
 const b=BIOMES[bk]??BIOMES.grand_sluice,[sC,sI,sP,skC,bC,hI,rC,rI,aC,aI,aP,fD,seaC,seaE,seaEI]=PR[bk]??PR.grand_sluice,{key,hemi,rim,acc,seaMat,hg}=rig;
 if(!skyC.has(bk)&&typeof document!=='undefined'){const c=document.createElement('canvas');c.width=16;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,b.skyTop);g.addColorStop(.55,b.skyMid);g.addColorStop(1,b.skyBottom);x.fillStyle=g;x.fillRect(0,0,16,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;skyC.set(bk,t);}
 scene.background=skyC.get(bk)??new Color(b.skyMid);scene.fog=new T.FogExp2(new Color(b.fogColor),fD);key.color.set(sC);key.intensity=sI;key.position.set(...sP);hemi.color.set(skC);hemi.groundColor.set(bC);hemi.intensity=hI;rim.color.set(rC);rim.intensity=rI;acc.color.set(aC);acc.intensity=aI;acc.position.set(...aP);seaMat.color.set(seaC);seaMat.emissive.set(seaE);Object.assign(seaMat,{emissiveIntensity:seaEI,map:mats.maps.seaMap,bumpMap:mats.maps.waterBump,needsUpdate:true});
 while(hg.children.length)hg.remove(hg.children[0]);for(const it of rig.disp)it.dispose();rig.disp=[];rig.pv=rig.rain=null;rig.vents=[];
 const K=it=>{rig.disp.push(it);return it;},C=v=>new Color(v),M=(c,r,m=.04)=>K(new MSM({color:c,roughness:r,metalness:m})),sil=M(C(b.stoneSide).lerp(C(b.skyMid),.52),.92),silD=M(C(b.fogColor).lerp(C(b.stoneSide),.36),.94);
 if(bk==='grand_sluice'||bk==='copper_aqueduct'){const aq=M(C(b.fogColor).lerp(C(bk==='grand_sluice'?'#153f56':'#4e2a28'),.48),.96,.02),aqD=M(C(b.skyBottom).lerp(C(b.fogColor),.55),.98,.02);for(const[bx,bz,ry,ln]of[[-4.8,-5.8,.48,5.8],[2.9,-7.2,-.36,5.2]]){const br=new Group();br.position.set(bx,0,bz);br.rotation.y=ry;put(br,BOX,aq,[0,.68,0],[ln,.22,.38]);put(br,BOX,aqD,[0,.82,0],[ln,.08,.44]);for(let i=-3;i<=3;i+=2){put(br,BOX,aqD,[i*.84,.18,0],[.26,.92,.4]);if(i<3)put(br,BOX,aq,[i*.84+.84,.5,0],[1.22,.15,.34]);}hg.add(br);}}
 else if(bk==='tidal_drydock'){const lx=-6.5,lz=-1.2;for(const[g,m,p,sc,r]of[[BOX,silD,[lx-.1,-.02,lz],[2.8,.48,.95],[0,.45,0]],[CYL,sil,[lx,1.12,lz],[.82,2.1,.82]],[CYL,silD,[lx,2.22,lz],[.68,.24,.68]],[SPH,K(bMat(0xffe6a0)),[lx,2.32,lz],.24],[BOX,silD,[2.5,.8,-6.6],[1.5,1.8,.8]],[BOX,sil,[1.8,1.9,-6.4],[3.6,.18,.18],[0,0,.22]]])put(hg,g,m,p,sc,r);const pv=new Group();pv.position.set(lx,2.32,lz);for(const[op,sc,rx]of[[.16,[1,.78,1],-.62],[.08,[1.08,1.28,1],.24]])put(pv,BEAM,K(bMat(0xffdc88,op,true,true,{map:mats.maps.beamMap})),null,sc,[rx,0,-.06]);hg.add(pv);rig.pv=pv;const rain=new Group(),dm=K(bMat(0xa8e4ff,.22));for(let i=0;i<18;i++)put(rain,BOX,dm,[(H(i,1,205)-.5)*14,H(i,2,205)*6,(H(i,3,205)-.5)*12],[.022,.52,.022],[0,0,.22]);hg.add(rain);rig.rain=rain;}
 else{const vm=K(bMat(0x52f4ff,.78));rig.vents.push(vm);for(const[dx,dz]of[[-5.8,-4.2],[-2.4,-6.8],[2.2,-7],[5.2,-5.6]]){put(hg,BOX,silD,[dx,1.25,dz],[1.6,3,1]);for(const ox of[-.4,0,.4])put(hg,BOX,vm,[dx+ox,1.65,dz+.52],[.22,.85,.14]);}}
}
function animateRig(rig,bk,mats,t){rig.seaPlane.position.y=sLvl-.006+sin(t*1.1)*.01;mats?.maps?.seaMap?.offset.set(t*.018,t*.012);if(rig.pv)rig.pv.rotation.y=-.34+sin(t*.42)*.22;if(rig.rain)for(const d of rig.rain.children){d.position.y-=.14;d.position.x-=.03;if(d.position.y<0){d.position.y=6;d.position.x+=1.3;}}if(bk==='turbine_citadel')for(const m of rig.vents)m.opacity=.58+sin(t*3.2)*.22;}
