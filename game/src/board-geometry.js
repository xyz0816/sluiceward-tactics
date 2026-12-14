// True 2:1 isometric projection, hit-testing, and textured prism/box/step helpers.
import{ISO_LAYOUT as L}from'./config.js';
import{getTile}from'./terrain.js';

export function computeIsoTransform(cw,ch,cols,rows){
 const s=Math.min((cw-28)/((cols+rows)*L.tileW*.5),(ch-40)/((cols+rows)*L.tileH*.5+L.elevPx*3.8+L.slabDepth+24),1.52);
 const tileW=L.tileW*s,tileH=L.tileH*s,halfW=tileW*.5,halfH=tileH*.5,elevPx=L.elevPx*s,slabDepth=L.slabDepth*s;
 return{scale:s,tileW,tileH,halfW,halfH,elevPx,slabDepth,originX:Math.round(cw*.5-(cols-rows)*halfW*.5),originY:Math.round((ch-(cols+rows)*halfH)*.5+elevPx*1.5),cols,rows};
}
export const isoProject=(tf,x,y,el=1)=>({cx:tf.originX+(x-y)*tf.halfW,cy:tf.originY+(x+y)*tf.halfH-el*tf.elevPx});
export const isoDiamond=(tf,cx,cy,ins=0)=>{const hw=tf.halfW-ins,hh=tf.halfH-ins*.5;return[{x:cx,y:cy-hh},{x:cx+hw,y:cy},{x:cx,y:cy+hh},{x:cx-hw,y:cy}];};
export function tracePoly(c,p){c.beginPath();c.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)c.lineTo(p[i].x,p[i].y);c.closePath();}
export function drawRoundedRect(c,x,y,w,h,r){const rd=Math.min(r,w*.5,h*.5);c.beginPath();c.moveTo(x+rd,y);c.arcTo(x+w,y,x+w,y+h,rd);c.arcTo(x+w,y+h,x,y+h,rd);c.arcTo(x,y+h,x,y,rd);c.arcTo(x,y,x+w,y,rd);c.closePath();}

function prism(c,d,h,top,lft,rgt,st,pats){
 const f=(pts,fl,pt)=>{tracePoly(c,pts);c.fillStyle=fl;c.fill();if(pt){c.fillStyle=pt;c.fill();}if(st){c.strokeStyle=st;c.lineWidth=.8;c.stroke();}};
 if(h>.5){f([d[3],d[2],{x:d[2].x,y:d[2].y+h},{x:d[3].x,y:d[3].y+h}],lft,pats?.left);f([d[2],d[1],{x:d[1].x,y:d[1].y+h},{x:d[2].x,y:d[2].y+h}],rgt,pats?.right);}
 f(d,top,pats?.top);return d;
}
export const drawIsoPrism=(c,tf,cx,cy,h,top,lft,rgt,ins=0,st='rgba(14,28,42,.24)',pats=null)=>prism(c,isoDiamond(tf,cx,cy,ins),h,top,lft,rgt,st,pats);
export function drawIsoBox(c,cx,cy,hw,hh,h,top,lft,rgt,st='rgba(12,26,38,.42)'){
 const d=prism(c,[{x:cx,y:cy-hh},{x:cx+hw,y:cy},{x:cx,y:cy+hh},{x:cx-hw,y:cy}],h,top,lft,rgt,st,null);
 c.strokeStyle='rgba(255,252,238,.44)';c.lineWidth=.85;c.beginPath();c.moveTo(d[3].x,d[3].y);c.lineTo(d[0].x,d[0].y);c.lineTo(d[1].x,d[1].y);c.stroke();return d;
}
export function drawIsoStairs(c,d,nw,el,top,ris){
 const a=nw?d[3]:d[0],b=nw?d[0]:d[1],ix=(nw?d[1].x:d[3].x)-d[0].x,iy=(nw?d[1].y:d[3].y)-d[0].y;
 const pt=(u,f,dh)=>({x:a.x+(b.x-a.x)*u+ix*f,y:a.y+(b.y-a.y)*u+iy*f-dh});
 c.strokeStyle='rgba(16,32,46,.3)';c.lineWidth=.65;
 for(let i=0;i<3;i++){
  const f0=i*.055,f1=f0+.055,hT=el*(3-i)/3.25,rH=hT-(i===2?0:el*(2-i)/3.25);
  const q0=pt(.2,f0,hT),q1=pt(.8,f0,hT),q2=pt(.8,f1,hT),q3=pt(.2,f1,hT);
  tracePoly(c,[q3,q2,{x:q2.x,y:q2.y+rH},{x:q3.x,y:q3.y+rH}]);c.fillStyle=ris;c.fill();c.stroke();
  tracePoly(c,[q0,q1,q2,q3]);c.fillStyle=top;c.fill();c.stroke();
 }
}
export function screenToIsoTile(tf,g,px,py){
 for(let s=tf.cols+tf.rows-2;s>=0;s--)for(let x=Math.min(tf.cols-1,s);x>=Math.max(0,s-tf.rows+1);x--){
  const y=s-x,t=getTile(g,x,y);
  if(t){const{cx,cy}=isoProject(tf,x,y,t.elevation);if(Math.abs(px-cx)/tf.halfW+Math.abs(py-cy)/tf.halfH<=1.04)return{x,y};}
 }
 return null;
}
