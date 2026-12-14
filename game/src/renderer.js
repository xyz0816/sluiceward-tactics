// Interleaved isometric painter's-order compositor with procedural textures & unit/gate forbidden rects.
import{computeIsoTransform,isoProject}from'./board-geometry.js';
import{BIOMES}from'./config.js';
import{buildOverlayContext,renderActiveEffects,renderCalloutsNoOverlap,renderTacticalArcs,renderTileInterleavedOverlays,updateAndRenderParticles}from'./fx-renderer.js';
import{renderDioramaBackdrop,renderIslandDropShadow,renderIsoTileBase,renderIsoTileProp}from'./terrain-renderer.js';
import{getTile}from'./terrain.js';
import{getBiomeTextures}from'./textures.js';
import{renderUnitBody,renderUnitOverlayBar}from'./unit-renderer.js';
export{screenToIsoTile}from'./board-geometry.js';

export function renderBattlefield(cv,st,tm,dt=.016){
 const c=cv.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),cw=cv.clientWidth||1016,ch=cv.clientHeight||684,rw=Math.round(cw*dpr),rh=Math.round(ch*dpr);
 if(cv.width!==rw||cv.height!==rh){cv.width=rw;cv.height=rh;}
 c.save();c.scale(dpr,dpr);
 if(st.shakeTime>0)c.translate(Math.sin(tm*68)*st.shakeMag*st.shakeTime,Math.cos(tm*54)*st.shakeMag*st.shakeTime);

 const{grid,units,gates,biomeKey:bk='grand_sluice'}=st,bm=BIOMES[bk]??BIOMES.grand_sluice,tx=getBiomeTextures(c,bk);
 const rows=grid.length,cols=grid[0].length,tf=computeIsoTransform(cw,ch,cols,rows),s=tf.scale;
 renderDioramaBackdrop(c,cw,ch,bm,tm,bk,tf);renderIslandDropShadow(c,tf,cols,rows,bm);

 const ov=buildOverlayContext(st),byCell=new Map();
 for(const u of units)if(u.alive){const k=`${Math.round(u.renderX)},${Math.round(u.renderY)}`;(byCell.get(k)??byCell.set(k,[]).get(k)).push(u);}

 for(let sum=0;sum<=cols+rows-2;sum++)for(let x=Math.max(0,sum-rows+1);x<=Math.min(cols-1,sum);x++){
  const y=sum-x,t=grid[y][x];
  renderIsoTileBase(c,tf,st,t,bm,tm,tx);renderTileInterleavedOverlays(c,tf,st,t,ov,tm);renderIsoTileProp(c,tf,st,t,bm,tm,tx);
  const list=byCell.get(`${x},${y}`);if(list)for(const u of list)renderUnitBody(c,tf,grid,u,u.id===st.activeUnitId,tm);
 }

 const dmg=new Map(),pr=ov.hoverAttackPreview,forb=[];
 if(pr){dmg.set(pr.targetId,pr.totalDamage);for(const f of pr.conductive.chainedUnits)dmg.set(f.id,pr.chainDmg??4);}
 for(const u of units)if(u.alive){
  renderUnitOverlayBar(c,tf,grid,u,dmg.get(u.id)??0,st.turnOrder.indexOf(u.id)+1,tm);
  const p=isoProject(tf,u.renderX,u.renderY,getTile(grid,Math.round(u.renderX),Math.round(u.renderY))?.elevation??1),top=u.isBoss?86:66;
  forb.push({x:p.cx-29*s,y:p.cy-top*s,w:58*s,h:(top+6)*s});
 }
 for(const g of gates){const gt=getTile(grid,g.x,g.y);if(gt){const p=isoProject(tf,g.x,g.y,gt.elevation);forb.push({x:p.cx-26*s,y:p.cy-44*s,w:52*s,h:50*s});}}

 const q=[];
 renderTacticalArcs(c,tf,st,ov,q);renderActiveEffects(c,tf,st,q);
 updateAndRenderParticles(c,tf,st,dt);renderCalloutsNoOverlap(c,q,cw,ch,s,forb);
 c.restore();return tf;
}
