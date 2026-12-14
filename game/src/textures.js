// Deterministic procedural Three.js PBR texture & material factory (zero external assets).
import * as THREE from '../vendor/three.module.min.js';
import { BIOMES } from './config.js';

export function createBiomeMaterialSet(biomeKey = 'grand_sluice') { return buildBiomeMaterials(biomeKey); }
export function generateProceduralStoneTextures(biomeKey = 'grand_sluice') { return buildBiomeTextures(biomeKey); }
export function deterministicHash2D(x, y, seed = 0) {
  const mix = Math.imul(((x | 0) * 374761393 + (y | 0) * 668265263 + (seed | 0) * 1442695041) | 0, 1274126177);
  return (Math.imul((mix ^ (mix >>> 13)) >>> 0, 1274126177) >>> 0) / 4294967296;
}
export const hash2d = deterministicHash2D;

const {Color,CanvasTexture,MeshStandardMaterial:MSM,MeshBasicMaterial:MBM,RepeatWrapping:RW,ClampToEdgeWrapping:CW,SRGBColorSpace:SC,NoColorSpace:NC,AdditiveBlending:AB,DoubleSide:DS}=THREE;
const {round:rd,abs,max,min,sin,cos,hypot,exp}=Math,mC=new Map(),bC=new Map(),H=deterministicHash2D,rg=(r,g,b,a)=>`rgba(${r},${g},${b},${a})`;
const CRGB={grand_sluice:[195,248,255],copper_aqueduct:[255,224,172],tidal_drydock:[148,224,252],turbine_citadel:[130,244,255]};
const SRGB={grand_sluice:[[12,68,90],[22,108,136],[124,218,236]],copper_aqueduct:[[70,34,42],[118,56,48],[240,168,112]],tidal_drydock:[[12,26,48],[24,50,84],[126,180,226]],turbine_citadel:[[10,28,58],[18,58,98],[108,220,248]]};
let S=null;
const pbr=(c,r,m,ex={})=>new MSM({color:new Color(c),roughness:r,metalness:m,...ex});
const rc=(c,x,y,w,h,f,s,lw=2)=>{if(f){c.fillStyle=f;c.fillRect(x,y,w,h);}if(s){c.strokeStyle=s;c.lineWidth=lw;c.strokeRect(x,y,w,h);}};
const lg=(c,x0,y0,x1,y1,st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);for(const[k,v]of st)g.addColorStop(k,v);return g;};
const dt=(c,x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,6.283);c.fill();};

function buildBiomeMaterials(bk){
 const k=BIOMES[bk]?bk:'grand_sluice';if(mC.has(k))return mC.get(k);
 const b=BIOMES[k],m=buildBiomeTextures(k),bD=new Color(b.brass).multiplyScalar(.52),wM=new Color(b.waterTop).lerp(new Color(b.waterDeep),.45),bm=(mp,bs=.04,b2=mp)=>({map:mp,bumpMap:b2,bumpScale:bs});
 const out={biomeKey:k,biome:b,maps:m,stoneTop:pbr(b.stoneTop,.9,.02,bm(m.limestone)),stoneAlt:pbr(b.stoneAlt,.92,.02,bm(m.limestone)),bastionTop:pbr(b.bastionTop,.86,.02,bm(m.bastion,.04,m.limestone)),towerTop:pbr(b.towerTop,.85,.03,bm(m.bastion,.038,m.limestone)),dryWall:pbr(b.stoneSide,.92,.02,bm(m.ashlar,.05)),wetCanalWall:pbr(b.stoneSide,1,.04,{...bm(m.wetWall,.055,m.ashlar),roughnessMap:m.wetRough}),drySpillway:pbr(b.dryTop,.82,.04,bm(m.spillway,.045,m.limestone)),drawbridgeWood:pbr('#c8985e',.82,.05,bm(m.wood,.05)),reedBed:pbr('#347d70',.55,.08,bm(m.limestone,.03,m.waterCaustics)),brass:pbr(b.brass,.35,.74,{...bm(m.brass,.03),emissive:bD,emissiveIntensity:.14}),brassDark:pbr(bD,.46,.68,bm(m.brass,.03)),wroughtIron:pbr('#27323c',.52,.78),copperRoof:pbr('#2d7474',.44,.52),canalWater:pbr(b.waterTop,.18,.14,{...bm(m.waterCaustics,.045),emissive:wM,emissiveMap:m.waterCaustics,emissiveIntensity:.44,transparent:true,opacity:.92}),canalFoam:new MBM({map:m.waterFlow,color:0xe6feff,transparent:true,opacity:.72,blending:AB,depthWrite:false}),waterfallCurtain:new MBM({map:m.waterFall,color:new Color(b.waterTop).lerp(new Color('#dffcff'),.48),transparent:true,opacity:.68,side:DS,depthWrite:false})};
 mC.set(k,out);return out;
}
function buildBiomeTextures(bk){
 if(!S){const L=v=>(c,w,h)=>pStone(c,w,h,v),A=v=>(c,w,h)=>pAshlar(c,w,h,v);S={limestone:mkT(256,256,1,1,L(0)),bastion:mkT(256,256,1,1,L(1)),spillway:mkT(256,256,1,1,L(2)),ashlar:mkT(256,256,1,1,A(0)),wetWall:mkT(256,256,1,0,A(1)),wetRough:mkT(64,256,0,0,(c,w,h)=>rc(c,0,0,w,h,lg(c,0,0,0,h,[[0,'#e6e6e6'],[.56,'#dcdcdc'],[.72,'#525252'],[1,'#323232']]))),wood:mkT(256,256,1,1,pWood),brass:mkT(128,128,1,1,pBrass),waterFlow:mkT(256,128,1,1,(c,w,h)=>pFlow(c,w,h,0)),waterFall:mkT(128,256,1,1,(c,w,h)=>pFlow(c,w,h,1)),whirlpool:mkT(256,256,1,0,pWhirl),beamMap:mkT(128,256,1,0,pBeam)};}
 if(!bC.has(bk)){const seaMap=mkT(256,256,1,1,(c,w,h)=>pSea(c,w,h,SRGB[bk]??SRGB.grand_sluice));seaMap?.repeat.set(13,13);bC.set(bk,{waterCaustics:mkT(256,256,1,1,(c,w,h)=>pCaus(c,w,h,CRGB[bk]??CRGB.grand_sluice)),seaMap});}
 const bt=bC.get(bk);return{...S,waterCaustics:bt.waterCaustics,waterBump:bt.waterCaustics,seaMap:bt.seaMap};
}
function mkT(w,h,col,rep,fn){if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(x)fn(x,w,h);const t=new CanvasTexture(c);t.wrapS=t.wrapT=rep?RW:CW;t.colorSpace=col?SC:NC;t.anisotropy=4;return t;}

function pStone(c,w,h,v){
 rc(c,0,0,w,h,'#ece6d8');const s=w*.5;
 for(let y=0;y<2;y++)for(let x=0;x<2;x++){const d=rd((H(x,y,11)-.5)*18);rc(c,x*s+3,y*s+3,s-6,s-6,`rgb(${236+d},${230+d},${218+d})`,rg(255,252,244,.65),2);rc(c,x*s+1.5,y*s+1.5,s-3,s-3,0,rg(72,66,56,.36),3);}
 for(let i=0;i<300;i++){const z=1+H(i,3,17)*2.5,a=.045+H(i,5,17)*.08;rc(c,H(i,1,17)*w,H(i,2,17)*h,z,z,H(i,4,17)>.5?rg(255,253,246,a):rg(54,48,40,a));}
 if(v===1){rc(c,18,18,w-36,h-36,0,rg(202,152,52,.65),7);for(const x of[18,w-18])for(const y of[18,h-18])dt(c,x,y,5,rg(186,134,36,.82));}
 if(v===2){rc(c,0,0,w,h,rg(22,38,44,.16));for(const x of[28,w-34])rc(c,x,0,6,h,rg(196,154,68,.46));}
}
function pAshlar(c,w,h,wet){
 rc(c,0,0,w,h,'#cfc7b8');const rh=h/8,cw=w/4;
 for(let r=0;r<8;r++)for(let k=-1;k<=4;k++){const x=k*cw+(r%2)*cw*.5,y=r*rh,d=rd((H((k+8)&3,r,43)-.5)*28);rc(c,x+2,y+2,cw-4,rh-4,`rgb(${212+d},${205+d},${192+d})`);rc(c,x+2,y+2,cw-4,3,rg(255,252,240,.28));rc(c,x+1,y+1,cw-2,rh-2,0,rg(34,38,44,.5),2.5);}
 if(wet)rc(c,0,h*.42,w,h*.58,lg(c,0,h*.42,0,h,[[0,rg(24,52,48,0)],[.28,rg(232,238,226,.22)],[.46,rg(38,94,70,.54)],[.76,rg(18,54,52,.72)],[1,rg(8,26,34,.85)]]));
}
function pWood(c,w,h){rc(c,0,0,w,h,'#a47542');const ph=h/6;for(let p=0;p<6;p++){const y=p*ph,d=rd((H(p,2,71)-.5)*26);rc(c,0,y+2,w,ph-4,`rgb(${178+d},${128+rd(d*.7)},${76+rd(d*.5)})`);rc(c,0,y,w,2.5,rg(42,22,8,.65));rc(c,0,y+2.5,w,2,rg(255,232,190,.22));for(const x of[18,w-18])dt(c,x,y+ph*.5,3.2,'#2d241c');}}
function pBrass(c,w,h){rc(c,0,0,w,h,'#d49d35');for(let y=0;y<h;y+=2){const v=H(y,1,83)-.5;rc(c,0,y,w,1.5,v>0?rg(255,242,192,v*.18):rg(62,38,8,-v*.18));}}
function pCaus(c,w,h,rgb){const im=c.createImageData(w,h),d=im.data,ps=Array.from({length:12},(_,i)=>[H(i,1,89)*w,H(i,2,89)*h]);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let d1=9e3,d2=9e3;for(const[px,py]of ps){let dx=abs(x-px),dy=abs(y-py);if(dx>w*.5)dx=w-dx;if(dy>h*.5)dy=h-dy;const ds=hypot(dx,dy);if(ds<d1){d2=d1;d1=ds;}else if(ds<d2)d2=ds;}const r=max(0,1-(d2-d1)/8),g=min(1,r*r*.92+max(0,1-d1/22)*.14),i=(y*w+x)*4;d[i]=rd(rgb[0]*(.42+g*.58));d[i+1]=rd(rgb[1]*(.52+g*.48));d[i+2]=rd(rgb[2]*(.58+g*.42));d[i+3]=255;}c.putImageData(im,0,0);}
function pSea(c,w,h,[dp,md,cr]){rc(c,0,0,w,h,rg(...dp,1));for(let i=0;i<20;i++){const sx=H(i,1,131)*w,sy=H(i,2,131)*h,rx=28+H(i,3,131)*44,ry=10+H(i,4,131)*16;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const g=c.createRadialGradient(sx+ox,sy+oy,2,sx+ox,sy+oy,rx);g.addColorStop(0,rg(...md,.44));g.addColorStop(1,rg(...md,0));c.save();c.translate(sx+ox,sy+oy);c.scale(1,ry/rx);dt(c,0,0,rx,g);c.restore();}}c.lineCap='round';for(let i=0;i<22;i++){const x=H(i,5,137)*w,y=H(i,6,137)*h,l=18+H(i,7,137)*34;c.strokeStyle=lg(c,x,y,x+l,y,[[0,rg(...cr,0)],[.5,rg(...cr,.15+H(i,8,137)*.18)],[1,rg(...cr,0)]]);c.lineWidth=1.5+(i%3)*.7;for(const ox of[0,-w]){c.beginPath();c.moveTo(x+ox,y);c.quadraticCurveTo(x+ox+l*.5,y-3.5,x+ox+l,y);c.stroke();}}}
function pFlow(c,w,h,v){c.clearRect(0,0,w,h);for(let i=0;i<16;i++){const u=H(i,1,97)*(v?h:w),p=(i+.5)*((v?w:h)/16),l=34+H(i,2,97)*64,st=[[0,rg(180,250,255,0)],[.5,rg(i%3?155:255,i%3?248:255,255,i%3?.68:.9)],[1,rg(180,250,255,0)]],g=v?lg(c,p,u,p,u+l,st):lg(c,u,p,u+l,p,st);if(v){rc(c,p-2,u,4,l,g);if(u+l>h)rc(c,p-2,u-h,4,l,g);}else{rc(c,u,p-1.8,l,3.6,g);if(u+l>w)rc(c,u-w,p-1.8,l,3.6,g);}}}
function pWhirl(c,w,h){c.clearRect(0,0,w,h);const m=w*.5,g=c.createRadialGradient(m,m,4,m,m,w*.48);for(const[k,v]of[[0,rg(210,254,255,.72)],[.32,rg(56,214,242,.38)],[.72,rg(18,136,174,.14)],[1,rg(12,86,120,0)]])g.addColorStop(k,v);dt(c,m,m,w*.48,g);c.lineCap='round';for(let a=0;a<3;a++)for(let k=0;k<30;k++){const t0=k/30,t1=(k+1)/30,r0=w*(.04+t0*.41),r1=w*(.04+t1*.41),p0=a*2.094+t0*4.6,p1=a*2.094+t1*4.6,f=sin(t0*3.1416);c.strokeStyle=rg(198,252,255,f*.78);c.lineWidth=2.5+f*6.5;c.beginPath();c.moveTo(m+cos(p0)*r0,m+sin(p0)*r0);c.lineTo(m+cos(p1)*r1,m+sin(p1)*r1);c.stroke();}}
function pBeam(c,w,h){const im=c.createImageData(w,h),d=im.data;for(let y=0;y<h;y++){const t=y/h,hw=w*(.045+t*.42),lf=Math.pow(1-t,1.55)*min(1,t*18);for(let x=0;x<w;x++){const dx=abs(x-w*.5)/hw,a=dx>1.35?0:lf*exp(-3.4*dx*dx),i=(y*w+x)*4;d[i]=255;d[i+1]=232;d[i+2]=166;d[i+3]=rd(min(1,a)*255);}}c.putImageData(im,0,0);}
