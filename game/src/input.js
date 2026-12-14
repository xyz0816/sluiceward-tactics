// Mouse & keyboard tactical controls with passive Brass Gate hover & iso hit-testing.
import { screenToIsoTile } from './renderer.js';
import { getActiveUnit, updateHoverGate } from './state.js';

const DIRS={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
const GLOBAL={h:'onToggleGuide',m:'onToggleAudio',t:'onToggleThreat',r:'onRestart',Escape:'onCancelOrUndo'};

export function attachInputHandlers(canvas,getState,getTf,act){
 const pick=ev=>{const s=getState(),tf=getTf();if(!tf||s.showTitle||s.outcome)return null;const r=canvas.getBoundingClientRect();return screenToIsoTile(tf,s.grid,ev.clientX-r.left,ev.clientY-r.top);};
 const setH=(s,pt)=>{s.hoverTile=pt;if(pt)s.cursorTile=pt;updateHoverGate(s);act.onHoverChanged();};

 canvas.addEventListener('mousemove',ev=>{const s=getState(),h=pick(ev);if(h&&(s.hoverTile?.x!==h.x||s.hoverTile?.y!==h.y))setH(s,h);else if(!h&&s.hoverTile)setH(s,null);});
 canvas.addEventListener('mouseleave',()=>{const s=getState();if(s.hoverTile||s.hoverGateId)setH(s,null);});
 canvas.addEventListener('click',ev=>{const s=getState();if(!s.busy){const h=pick(ev);if(h)act.onTileActivate(h.x,h.y);}});
 canvas.addEventListener('contextmenu',ev=>{ev.preventDefault();act.onCancelOrUndo();});

 window.addEventListener('keydown',ev=>{
  const s=getState(),k=ev.key,kl=k.toLowerCase(),gA=GLOBAL[k]??GLOBAL[kl];
  if(gA)return act[gA]();
  if(s.showTitle){if(k==='Enter'||k===' '){ev.preventDefault();act.onStartCampaign();}return;}
  if(s.outcome||s.busy)return;
  const a=getActiveUnit(s);if(!a||a.faction!=='ally')return;
  if('123'.includes(k)){if(a.abilities[+k-1])act.onSelectAbility(a.abilities[+k-1]);return;}
  if(k==='Tab'){ev.preventDefault();return act.onCycleAlly();}
  if(kl==='z')return act.onUndoMove();
  if(kl==='e')return act.onEndUnitTurn();
  const d=DIRS[k]??DIRS[kl];
  if(d){
   ev.preventDefault();
   const c=s.cursorTile??{x:a.x,y:a.y};
   setH(s,{x:Math.max(0,Math.min(s.grid[0].length-1,c.x+d[0])),y:Math.max(0,Math.min(s.grid.length-1,c.y+d[1]))});
  }else if(k==='Enter'||k===' '){const c=s.cursorTile??s.hoverTile;if(c){ev.preventDefault();act.onTileActivate(c.x,c.y);}}
 });
}
