// True interleaved isometric painter's-order compositor for SLUICEWARD.

import { computeIsoTransform } from './board-geometry.js';
import { BIOMES } from './config.js';
import {
  buildOverlayContext,
  renderActiveEffects,
  renderCalloutsNoOverlap,
  renderTacticalArcs,
  renderTileInterleavedOverlays,
  updateAndRenderParticles,
} from './fx-renderer.js';
import { renderDioramaBackdrop, renderIslandDropShadow, renderIsoTileBase, renderIsoTileProp } from './terrain-renderer.js';
import { renderUnitBody, renderUnitOverlayBar } from './unit-renderer.js';

export { screenToIsoTile } from './board-geometry.js';

export function renderBattlefield(canvas, state, time, dt = 0.016) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = canvas.clientWidth || 1016;
  const ch = canvas.clientHeight || 684;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  if (state.shakeTime > 0) {
    ctx.translate(Math.sin(time * 68) * state.shakeMag * state.shakeTime, Math.cos(time * 54) * state.shakeMag * state.shakeTime);
  }

  const biome = BIOMES[state.biomeKey] ?? BIOMES.grand_sluice;
  const rows = state.grid.length;
  const cols = state.grid[0].length;
  const tf = computeIsoTransform(cw, ch, cols, rows);

  renderDioramaBackdrop(ctx, cw, ch, biome, time);
  renderIslandDropShadow(ctx, tf, cols, rows);

  const ov = buildOverlayContext(state);

  // Bucket living units by their rounded tile key for true back-to-front interleaved occlusion
  const unitsByCell = new Map();
  for (const u of state.units) {
    if (!u.alive) continue;
    const key = `${Math.round(u.renderX)},${Math.round(u.renderY)}`;
    const arr = unitsByCell.get(key) ?? [];
    arr.push(u);
    unitsByCell.set(key, arr);
  }

  // Pass 1: Strict diagonal (x + y) interleaved rendering:
  // tile prism -> tile top overlays -> architectural prop -> unit miniature bodies!
  for (let sum = 0; sum <= cols + rows - 2; sum += 1) {
    for (let x = Math.max(0, sum - (rows - 1)); x <= Math.min(cols - 1, sum); x += 1) {
      const y = sum - x;
      const tile = state.grid[y][x];
      renderIsoTileBase(ctx, tf, state, tile, biome, time);
      renderTileInterleavedOverlays(ctx, tf, state, tile, ov, time);
      renderIsoTileProp(ctx, tf, state, tile, biome, time);

      const cellUnits = unitsByCell.get(`${x},${y}`);
      if (cellUnits) {
        for (const u of cellUnits) {
          renderUnitBody(ctx, tf, state.grid, u, u.id === state.activeUnitId, time);
        }
      }
    }
  }

  // Preview damage map for HP bar flashing
  const previewDmg = new Map();
  if (ov.hoverAttackPreview) {
    previewDmg.set(ov.hoverAttackPreview.targetId, ov.hoverAttackPreview.totalDamage);
    for (const foe of ov.hoverAttackPreview.conductive.chainedUnits) previewDmg.set(foe.id, 4);
  }

  // Pass 2: Always-legible HP bars, turn-order pips, status tags, and enemy intent indicators
  for (const u of state.units) {
    if (!u.alive) continue;
    renderUnitOverlayBar(ctx, tf, state.grid, u, previewDmg.get(u.id) ?? 0, state.turnOrder.indexOf(u.id) + 1, time);
  }

  // Pass 3: Firing/lightning arcs, active tracers, particles, and zero-overlap callout pills
  const calloutQueue = [];
  renderTacticalArcs(ctx, tf, state, ov, calloutQueue);
  renderActiveEffects(ctx, tf, state, calloutQueue);
  updateAndRenderParticles(ctx, tf, state, dt);
  renderCalloutsNoOverlap(ctx, calloutQueue, cw, ch, tf.scale);

  ctx.restore();
  return tf;
}
