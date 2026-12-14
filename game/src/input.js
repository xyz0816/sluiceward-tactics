// Mouse and keyboard tactical controls with isometric diamond hit-testing and threat toggle.
import { screenToIsoTile } from './renderer.js';
import { getActiveUnit } from './state.js';

export function attachInputHandlers(canvas, getState, getTransform, actions) {
  const pick = (ev) => {
    const s = getState(), tf = getTransform();
    if (!tf || s.showTitle || s.outcome) return null;
    const r = canvas.getBoundingClientRect();
    return screenToIsoTile(tf, s.grid, ev.clientX - r.left, ev.clientY - r.top);
  };
  canvas.addEventListener('mousemove', (ev) => {
    const s = getState(), hit = pick(ev);
    if (hit && (s.hoverTile?.x !== hit.x || s.hoverTile?.y !== hit.y)) { s.hoverTile = hit; s.cursorTile = hit; actions.onHoverChanged(); }
  });
  canvas.addEventListener('mouseleave', () => { const s = getState(); if (s.hoverTile) { s.hoverTile = null; actions.onHoverChanged(); } });
  canvas.addEventListener('click', (ev) => { const s = getState(); if (s.busy) return; const hit = pick(ev); if (hit) actions.onTileActivate(hit.x, hit.y); });
  canvas.addEventListener('contextmenu', (ev) => { ev.preventDefault(); actions.onCancelOrUndo(); });

  window.addEventListener('keydown', (ev) => {
    const s = getState(), k = ev.key;
    if (k === 'h' || k === 'H') return actions.onToggleGuide();
    if (k === 'm' || k === 'M') return actions.onToggleAudio();
    if (k === 't' || k === 'T') return actions.onToggleThreat();
    if (k === 'r' || k === 'R') return actions.onRestart();
    if (s.showTitle) { if (k === 'Enter' || k === ' ') { ev.preventDefault(); actions.onStartCampaign(); } return; }
    if (s.outcome || s.busy) return;
    const a = getActiveUnit(s);
    if (!a || a.faction !== 'ally') return;
    if (k === '1' || k === '2' || k === '3') { if (a.abilities[Number(k) - 1]) actions.onSelectAbility(a.abilities[Number(k) - 1]); return; }
    if (k === 'Tab') { ev.preventDefault(); return actions.onCycleAlly(); }
    if (k === 'z' || k === 'Z') return actions.onUndoMove();
    if (k === 'e' || k === 'E') return actions.onEndUnitTurn();
    const dirs = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] };
    if (dirs[k]) {
      ev.preventDefault();
      const [dx, dy] = dirs[k], cur = s.cursorTile ?? { x: a.x, y: a.y };
      const nx = Math.max(0, Math.min(s.grid[0].length - 1, cur.x + dx)), ny = Math.max(0, Math.min(s.grid.length - 1, cur.y + dy));
      s.cursorTile = { x: nx, y: ny }; s.hoverTile = { x: nx, y: ny }; actions.onHoverChanged();
    } else if (k === 'Enter' || k === ' ') {
      const cur = s.cursorTile ?? s.hoverTile; if (cur) { ev.preventDefault(); actions.onTileActivate(cur.x, cur.y); }
    }
  });
}
