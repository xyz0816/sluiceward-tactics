import { getActiveUnit, updateHoverGate, updateMoveAttackPreview } from './state.js';

export function attachTacticalInputHandlers(canvasElement, getState, getSceneController, actions) { return bindInput(canvasElement, getState, getSceneController, actions); }
export const attachInputHandlers = attachTacticalInputHandlers;

const D={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
const G={h:'guide',m:'audio',t:'threat',r:'reset',Escape:'cancel'};

function bindInput(cv,getSt,getSc,act){
 const pv=e=>e.preventDefault(),pick=e=>{const s=getSt(),c=getSc();return!c||s.showTitle||s.outcome?null:c.raycastGridTile(e.clientX,e.clientY,s);};
 const setH=(s,p)=>{s.moveAttackPreview?.sticky&&(s.moveAttackPreview=null);s.hoverTile=p;p&&(s.cursorTile=p);updateHoverGate(s);updateMoveAttackPreview(s);act.hover();};
 cv.onmousemove=e=>{const s=getSt(),h=pick(e);if(h&&(s.hoverTile?.x!==h.x||s.hoverTile?.y!==h.y))setH(s,h);else if(!h&&s.hoverTile)setH(s,null);};
 cv.onmouseleave=()=>{const s=getSt();(s.hoverTile||s.hoverGateId||s.moveAttackPreview)&&setH(s,null);};
 cv.onclick=e=>{if(!getSt().busy){const h=pick(e);h&&act.tap(h.x,h.y);}};
 cv.oncontextmenu=e=>{pv(e);act.cancel();};
 cv.addEventListener('wheel',e=>{const s=getSt();if(!s.showTitle&&!s.outcome){pv(e);act.zoom(e.deltaY>0?-.08:.08);}},{passive:false});
 addEventListener('keydown',e=>{
  const s=getSt(),k=e.key,l=k.toLowerCase(),g=G[k]??G[l];if(g)return act[g]();
  if(s.showTitle)return(k==='Enter'||k===' ')&&(pv(e),act.start());
  if(s.outcome||s.busy)return;
  if(l==='q'||l==='e')return act.rot(l==='q'?-1:1);
  const a=getActiveUnit(s);if(!a||a.faction!=='ally')return;
  if('123'.includes(k))return a.abilities[+k-1]&&act.onSelectAbility(a.abilities[+k-1]);
  if(k==='Tab')return pv(e),act.cycle();
  if(l==='z')return act.undo();
  if(k===' ')return pv(e),act.end();
  const d=D[k]??D[l];
  if(d){pv(e);const c=s.cursorTile??a;setH(s,{x:Math.max(0,Math.min(s.grid[0].length-1,c.x+d[0])),y:Math.max(0,Math.min(s.grid.length-1,c.y+d[1]))});}
  else if(k==='Enter'){const c=s.cursorTile??s.hoverTile;c&&(pv(e),act.tap(c.x,c.y));}
 });
}
