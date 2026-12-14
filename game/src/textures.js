// Deterministic offscreen procedural textures (zero external assets, baked once per biome).
export function hash2d(x,y,s=0){
 const h=Math.imul(((x|0)*374761393+(y|0)*668265263+(s|0)*1442695041)|0,1274126177);
 return(Math.imul((h^(h>>>13))>>>0,1274126177)>>>0)/4294967296;
}
const H=hash2d,cache=new Map(),W=a=>`rgba(255,252,240,${a})`,K=a=>`rgba(12,24,36,${a})`;
const seg=(g,a,b,x,y,s,w=.8)=>{g.strokeStyle=s;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();};
const bake=(w,h,fn)=>{if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c;};
let sh=null;

// Dressed limestone top: 2:1 paver joints, mineral grain, patina & micro-veins
const bStone=()=>bake(64,32,(g,w,h)=>{
 for(let r=-4;r<=6;r++){const y=r*16;seg(g,0,y,w,y+32,K(.085),.75);seg(g,0,y+1,w,y+33,W(.11),.65);seg(g,0,y+32,w,y,K(.075),.75);}
 for(let i=0;i<180;i++){
  const x=H(i,1,11)*w,y=H(i,2,11)*h,r=.7+H(i,3,11)*1.4,a=H(i,5,11);
  g.fillStyle=H(i,4,11)>.54?W(.09+a*.1):K(.05+a*.085);g.fillRect(x,y,r,r);
  if(i%30===0){g.fillStyle=i%60?K(.055):W(.07);g.beginPath();g.arc(x,y,6.5,0,6.28);g.fill();seg(g,x,y,x+(H(i,7,23)-.5)*12,y+(H(i,8,23)-.5)*7,K(.08),.7);}
 }
});
const bWall=sl=>bake(64,32,g=>{
 for(let r=-6;r<=10;r++)for(let k=-1;k<=5;k++){
  const x=k*16+(r&1?8:0),x1=x+16,y=r*8,d0=sl*x,d1=sl*x1,t=(H(k&3,r&3,sl>0?31:47)-.5)*.17;
  g.beginPath();g.moveTo(x,y+d0);g.lineTo(x1,y+d1);g.lineTo(x1,y+8+d1);g.lineTo(x,y+8+d0);g.closePath();
  g.fillStyle=t>0?W(t):K(-t);g.fill();
  seg(g,x,y+d0+.9,x1,y+d1+.9,W(.15));seg(g,x,y+d0,x1,y+d1,K(.23),.9);seg(g,x,y+d0,x,y+8+d0,K(.23),.9);
 }
});
const bWood=()=>bake(64,32,(g,w)=>{
 for(let r=-5;r<=9;r++){
  const y=r*8,v=(H(r&3,2,71)-.5)*.16;
  g.beginPath();g.moveTo(0,y);g.lineTo(w,y+32);g.lineTo(w,y+40);g.lineTo(0,y+8);g.closePath();
  g.fillStyle=v>0?W(v):`rgba(42,22,8,${-v})`;g.fill();
  seg(g,0,y,w,y+32,'rgba(34,18,6,.44)',1.05);seg(g,0,y+1.1,w,y+33.1,W(.16),.7);
  g.fillStyle='rgba(28,18,12,.48)';g.fillRect(12,y+9.4,1.5,1.5);g.fillRect(44,y+25.4,1.5,1.5);
 }
});
const bCaustic=rgb=>bake(96,48,(g,w,h)=>{
 const img=g.createImageData(w,h),d=img.data,pts=Array.from({length:10},(_,i)=>[H(i,1,89)*w,H(i,2,89)*h]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let d1=999,d2=999;
  for(const[px,py]of pts){let dx=Math.abs(x-px),dy=Math.abs(y-py);if(dx>48)dx=96-dx;if(dy>24)dy=48-dy;const ds=Math.hypot(dx,dy*2);if(ds<d1){d2=d1;d1=ds;}else if(ds<d2)d2=ds;}
  const r=Math.max(0,1-(d2-d1)/3.8),o=(y*w+x)*4;
  d[o]=rgb[0];d[o+1]=rgb[1];d[o+2]=rgb[2];d[o+3]=Math.round(Math.min(1,r*r*.92+Math.max(0,1-d1/12)*.1)*145);
 }
 g.putImageData(img,0,0);
});

const RGB={grand_sluice:[218,252,255],copper_aqueduct:[255,232,186],tidal_drydock:[168,234,255],turbine_citadel:[148,248,255]};
export function getBiomeTextures(ctx,bk){
 const k=RGB[bk]?bk:'grand_sluice';
 if(cache.has(k))return cache.get(k);
 if(!sh)sh={s:bStone(),l:bWall(.5),r:bWall(-.5),w:bWood()};
 const p=c=>(c&&ctx?.createPattern?ctx.createPattern(c,'repeat'):null);
 const e={stoneTop:p(sh.s),masonryL:p(sh.l),masonryR:p(sh.r),wood:p(sh.w),caustics:p(bCaustic(RGB[k]))};
 cache.set(k,e);return e;
}
