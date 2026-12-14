// Interleaved per-tile contours, post-move previews, enemy intent arcs, lightning, particles, and non-overlapping callouts.
import { getAbility } from './abilities.js';
import { drawRoundedRect, isoDiamond, isoProject, tracePoly } from './board-geometry.js';
import { previewAttack } from './combat.js';
import { previewGateToggle } from './hydraulics.js';
import { computeAbilityTargets, findShortestPath } from './pathfinding.js';
import { getActiveUnit, getUnitById } from './state.js';
import { getDirectionalCover, getTile } from './terrain.js';

const EDGES = [[0, -1, 0, 1], [1, 0, 1, 2], [0, 1, 2, 3], [-1, 0, 3, 0]];
const FONT = '"Avenir Next",system-ui,sans-serif';

function contour(ctx, tf, tile, keys, fill, stroke, lw = 2.2, dash = []) {
  const { cx, cy } = isoProject(tf, tile.x, tile.y, tile.elevation), d = isoDiamond(tf, cx, cy, 1.5);
  ctx.save();
  if (fill) { tracePoly(ctx, d); ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.setLineDash(dash);
  for (const [dx, dy, e0, e1] of EDGES) if (!keys.has(`${tile.x + dx},${tile.y + dy}`)) { ctx.beginPath(); ctx.moveTo(d[e0].x, d[e0].y); ctx.lineTo(d[e1].x, d[e1].y); ctx.stroke(); }
  ctx.restore();
}

export function buildOverlayContext(state) {
  const active = getActiveUnit(state), isAlly = active?.faction === 'ally' && !state.outcome;
  const moveKeys = isAlly ? new Set(state.reachableMap.keys()) : new Set();
  const rangeKeys = isAlly ? state.rangeTiles : new Set();
  const threatKeys = new Set(), waterCircuitKeys = new Set(), gatePreviewKeys = new Set();
  let gateWillOpen = true, hoverAttackPreview = null, hoverGatePreview = null;

  if (state.showThreat) {
    for (const f of state.units) {
      if (!f.alive || f.faction !== 'enemy') continue;
      const fab = getAbility(f.abilities[0]);
      if (fab) for (const k of computeAbilityTargets(state, f, fab, f).rangeTiles) threatKeys.add(k);
    }
  }
  if (isAlly && state.hoverTile) {
    const ab = getAbility(state.selectedAbilityId), hk = `${state.hoverTile.x},${state.hoverTile.y}`;
    if (ab && state.validTargets.has(hk)) {
      const ht = getTile(state.grid, state.hoverTile.x, state.hoverTile.y);
      if (ht?.gateId && ab.canToggleGate) {
        hoverGatePreview = previewGateToggle(state, ht.gateId);
        if (hoverGatePreview) { gateWillOpen = hoverGatePreview.willOpen; for (const c of hoverGatePreview.affectedTiles) gatePreviewKeys.add(`${c.x},${c.y}`); }
      } else {
        const tgt = state.units.find((u) => u.alive && u.faction !== active.faction && u.x === state.hoverTile.x && u.y === state.hoverTile.y);
        if (tgt) {
          hoverAttackPreview = previewAttack(state, active, tgt, ab);
          if (hoverAttackPreview.conductive.active) for (const w of hoverAttackPreview.conductive.waterTiles) waterCircuitKeys.add(`${w.x},${w.y}`);
        }
      }
    }
  }
  return { moveKeys, rangeKeys, threatKeys, waterCircuitKeys, gatePreviewKeys, gateWillOpen, hoverAttackPreview, hoverGatePreview };
}

export function renderTileInterleavedOverlays(ctx, tf, state, tile, ov, time) {
  const k = `${tile.x},${tile.y}`, { cx, cy } = isoProject(tf, tile.x, tile.y, tile.elevation), d = isoDiamond(tf, cx, cy, 1.5), s = tf.scale;
  if (ov.moveKeys.has(k)) contour(ctx, tf, tile, ov.moveKeys, 'rgba(54,168,255,.16)', 'rgba(86,202,255,.88)', 2.2);
  if (ov.rangeKeys.has(k)) contour(ctx, tf, tile, ov.rangeKeys, null, 'rgba(244,108,86,.5)', 1.6, [6, 4]);
  if (ov.threatKeys.has(k)) contour(ctx, tf, tile, ov.threatKeys, 'rgba(220,50,36,.15)', 'rgba(248,84,68,.72)', 1.7, [4, 4]);
  if (ov.waterCircuitKeys.has(k)) contour(ctx, tf, tile, ov.waterCircuitKeys, `rgba(60,234,255,${0.18 + Math.sin(time * 6.5) * 0.06})`, '#70f8ff', 2);
  if (ov.gatePreviewKeys.has(k)) contour(ctx, tf, tile, ov.gatePreviewKeys, ov.gateWillOpen ? 'rgba(28,206,226,.32)' : 'rgba(228,168,42,.26)', ov.gateWillOpen ? '#60f7ff' : '#ffd257', 2.4);

  const active = getActiveUnit(state);
  if (active?.faction === 'ally' && !state.outcome && state.validTargets.has(k)) {
    const ab = getAbility(state.selectedAbilityId), isGate = tile.gateId && ab?.canToggleGate, p = 0.7 + Math.sin(time * 5.2) * 0.24;
    tracePoly(ctx, isoDiamond(tf, cx, cy, 2.5));
    ctx.fillStyle = isGate ? 'rgba(242,188,56,.24)' : 'rgba(232,68,52,.18)'; ctx.fill();
    ctx.strokeStyle = isGate ? `rgba(255,214,96,${p})` : `rgba(255,114,92,${p})`; ctx.lineWidth = 2.4; ctx.stroke();
  }
  for (const fx of state.effects) if (fx.kind === 'flood_wave' && fx.tiles.some((t) => t.x === tile.x && t.y === tile.y)) { tracePoly(ctx, d); ctx.fillStyle = `rgba(92,244,255,${fx.sticky ? 0.36 : Math.max(0, fx.ttl / fx.maxTtl) * 0.44})`; ctx.fill(); }
  for (const m of state.mortars) if (Math.abs(tile.x - m.x) + Math.abs(tile.y - m.y) <= m.radius) {
    ctx.save(); tracePoly(ctx, d); ctx.fillStyle = `rgba(235,68,34,${0.26 + Math.sin(time * 6) * 0.08})`; ctx.fill(); ctx.strokeStyle = '#ff6a42'; ctx.lineWidth = 2; ctx.setLineDash([5, 3]); ctx.stroke(); ctx.restore();
  }
  if (state.steamClouds.some((c) => c.x === tile.x && c.y === tile.y && c.turns > 0)) {
    ctx.save();
    for (let i = 0; i < 5; i += 1) { ctx.fillStyle = 'rgba(236,252,255,.58)'; ctx.beginPath(); ctx.arc(cx + Math.cos(i * 1.3 + time * 0.8) * 14 * s, cy + Math.sin(i * 1.7 + time * 0.9) * 6 * s - 5 * s, (11 + (i % 2) * 3.5) * s, 0, Math.PI * 2); ctx.fill(); }
    drawRoundedRect(ctx, cx - 27 * s, cy + 6 * s, 54 * s, 12.5 * s, 4); ctx.fillStyle = 'rgba(12,54,68,.9)'; ctx.fill();
    ctx.fillStyle = '#d6faff'; ctx.font = `800 ${Math.round(7.6 * s)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('STEAM -35%', cx, cy + 14.8 * s); ctx.restore();
  }
  const cur = state.hoverTile ?? state.cursorTile;
  if (cur?.x === tile.x && cur?.y === tile.y) { tracePoly(ctx, d); ctx.strokeStyle = 'rgba(255,252,240,.92)'; ctx.lineWidth = 2.3; ctx.stroke(); }
}

export function drawLightningArc(ctx, x1, y1, x2, y2, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = color; ctx.shadowBlur = 11; ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i < 7; i += 1) { const f = i / 7, j = (i % 2 ? -1 : 1) * 8; ctx.lineTo(x1 + (x2 - x1) * f + j * 0.35, y1 + (y2 - y1) * f + j); }
  ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1); ctx.fillStyle = color;
  tracePoly(ctx, [{ x: x2, y: y2 }, { x: x2 - Math.cos(a - 0.5) * 10, y: y2 - Math.sin(a - 0.5) * 10 }, { x: x2 - Math.cos(a + 0.5) * 10, y: y2 - Math.sin(a + 0.5) * 10 }]); ctx.fill(); ctx.restore();
}

export function renderTacticalArcs(ctx, tf, state, ov, callouts) {
  const active = getActiveUnit(state), s = tf.scale;
  const proj = (x, y) => isoProject(tf, x, y, getTile(state.grid, x, y)?.elevation ?? 1);

  for (const m of state.mortars) {
    const mp = proj(m.x, m.y); ctx.save();
    drawRoundedRect(ctx, mp.cx - 32 * s, mp.cy - 9 * s, 64 * s, 17 * s, 4);
    ctx.fillStyle = '#9e1d12'; ctx.fill(); ctx.strokeStyle = '#ffd280'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#fff9ee'; ctx.font = `800 ${Math.round(8.8 * s)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`MORTAR · ${m.damage}`, mp.cx, mp.cy + 3 * s); ctx.restore();
  }
  if (state.hoverTile && !state.outcome) {
    const foe = state.units.find((u) => u.alive && u.faction === 'enemy' && u.x === state.hoverTile.x && u.y === state.hoverTile.y);
    const v = foe?.intent?.kind === 'attack' ? getUnitById(state, foe.intent.targetId) : null;
    if (v?.alive) {
      const fp = proj(foe.x, foe.y), vp = proj(v.x, v.y);
      ctx.save(); ctx.strokeStyle = 'rgba(242,92,74,.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(fp.cx, fp.cy - 18 * s); ctx.lineTo(vp.cx, vp.cy - 18 * s); ctx.stroke(); ctx.restore();
    }
  }
  if (!active || active.faction !== 'ally' || !state.hoverTile || state.outcome) return;

  const hk = `${state.hoverTile.x},${state.hoverTile.y}`;
  if (state.reachableMap.has(hk)) {
    const path = findShortestPath(state.cameFromMap, active.x, active.y, state.hoverTile.x, state.hoverTile.y);
    if (path.length >= 2) {
      ctx.save(); ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.beginPath();
      path.forEach((pt, i) => { const p = proj(pt.x, pt.y); if (!i) ctx.moveTo(p.cx, p.cy); else ctx.lineTo(p.cx, p.cy); });
      ctx.stroke(); ctx.setLineDash([]);
      const dest = path[path.length - 1], dt = getTile(state.grid, dest.x, dest.y), dp = proj(dest.x, dest.y), ab = getAbility(state.selectedAbilityId);
      if (ab && !active.actionUsedThisTurn) {
        ctx.strokeStyle = 'rgba(255,210,87,.42)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
        for (const vk of computeAbilityTargets(state, active, ab, dest).validTargets) {
          const [vx, vy] = vk.split(',').map(Number);
          if (!state.units.some((u) => u.alive && u.faction !== active.faction && u.x === vx && u.y === vy)) continue;
          const fp = proj(vx, vy); ctx.beginPath(); ctx.moveTo(dp.cx, dp.cy - 8 * s); ctx.lineTo(fp.cx, fp.cy - 14 * s); ctx.stroke();
        }
      }
      ctx.restore();
      const foe0 = state.units.find((u) => u.alive && u.faction === 'enemy');
      const cov = foe0 ? getDirectionalCover(state, foe0, { id: active.id, x: dest.x, y: dest.y, faction: 'ally' }) : { protected: false };
      const tags = [dt.elevation >= 2 && '▲ HIGH', cov.protected && 'COVER -35%'].filter(Boolean);
      if (tags.length) callouts.push({ cx: dp.cx, cy: dp.cy - 28 * s, anchorX: dp.cx, anchorY: dp.cy - 4 * s, text: tags.join(' · '), bg: '#10283a', fg: '#7bf5ff', priority: 2 });
      return;
    }
  }
  if (ov.hoverGatePreview) {
    const gp = ov.hoverGatePreview, hp = proj(state.hoverTile.x, state.hoverTile.y);
    for (const sw of gp.sweeps) {
      const fp = proj(sw.fromX, sw.fromY), tp = proj(sw.toX, sw.toY);
      drawArrow(ctx, fp.cx, fp.cy - 8 * s, tp.cx, tp.cy - 8 * s, '#5cf6ff');
      callouts.push({ cx: tp.cx, cy: tp.cy - 54 * s, anchorX: tp.cx, anchorY: tp.cy - 12 * s, text: `FLOOD -${sw.damage}${sw.lethal ? ' KO' : ''}`, bg: '#0a5a68', fg: '#e8fcff', priority: 2 });
    }
    callouts.push({ cx: hp.cx, cy: hp.cy - 56 * s, anchorX: hp.cx, anchorY: hp.cy - 26 * s, text: gp.actionLabel, bg: '#0c525c', fg: '#e8fcff', priority: 3 });
    return;
  }
  const prev = ov.hoverAttackPreview, tgt = prev ? getUnitById(state, prev.targetId) : null;
  if (!prev || !tgt) return;
  const ap = proj(active.x, active.y), hp = proj(tgt.x, tgt.y);
  ctx.save(); ctx.strokeStyle = prev.conductive.active ? '#46f2ff' : '#ffd257'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 4]);
  ctx.beginPath(); ctx.moveTo(ap.cx, ap.cy - 18 * s); ctx.quadraticCurveTo((ap.cx + hp.cx) * 0.5, Math.min(ap.cy, hp.cy) - 42 * s, hp.cx, hp.cy - 18 * s); ctx.stroke(); ctx.restore();
  if (prev.conductive.active) {
    for (const foe of prev.conductive.chainedUnits) {
      const fp = proj(foe.x, foe.y);
      drawLightningArc(ctx, hp.cx, hp.cy - 18 * s, fp.cx, fp.cy - 18 * s, '#52f6ff');
      callouts.push({ cx: fp.cx, cy: fp.cy - 76 * s, anchorX: fp.cx, anchorY: fp.cy - 54 * s, text: '⚡ CHAIN -4', bg: '#0b5d76', fg: '#e8fcff', priority: 2 });
    }
  }
  if (prev.displacement) {
    const dp = prev.displacement, dPos = proj(dp.toX, dp.toY);
    drawArrow(ctx, hp.cx, hp.cy - 10 * s, dPos.cx, dPos.cy - 10 * s, '#ffd257');
    const tag = dp.outcome === 'whirlpool' ? 'WHIRLPOOL +6!' : dp.outcome === 'wall_crash' || dp.outcome === 'unit_crash' ? 'CRASH +2' : dp.mode === 'pull' ? 'DRAG 2' : 'PUSH 2';
    callouts.push({ cx: dPos.cx - 8 * s, cy: dPos.cy - 22 * s, anchorX: dPos.cx, anchorY: dPos.cy - 6 * s, text: tag, bg: '#132a3c', fg: '#ffd257', priority: 2 });
  }
  const cTag = prev.conductive.chainedUnits.length ? ` · CHAIN +${prev.conductive.chainedUnits.length}` : '';
  callouts.push({ cx: hp.cx + (prev.displacement ? -34 * s : 0), cy: hp.cy - 78 * s, anchorX: hp.cx, anchorY: hp.cy - 54 * s, text: `${prev.hitChance}% HIT · ${prev.totalDamage} DMG${cTag}${prev.lethal ? ' · LETHAL' : ''}`, bg: prev.lethal ? '#b8281c' : prev.conductive.active ? '#0d637d' : '#12293b', fg: '#fffdf7', priority: 4 });
}

export function renderActiveEffects(ctx, tf, state, callouts) {
  const s = tf.scale;
  for (const fx of state.effects) {
    const a = fx.sticky ? 1 : Math.max(0, Math.min(1, fx.ttl / fx.maxTtl));
    if (fx.kind === 'tracer') {
      const fp = isoProject(tf, fx.fromX, fx.fromY, getTile(state.grid, fx.fromX, fx.fromY)?.elevation ?? 1);
      const tp = isoProject(tf, fx.toX, fx.toY, getTile(state.grid, fx.toX, fx.toY)?.elevation ?? 1);
      ctx.save(); ctx.globalAlpha = a;
      if (fx.style === 'volt') drawLightningArc(ctx, fp.cx, fp.cy - 18 * s, tp.cx, tp.cy - 18 * s, '#52f6ff');
      else {
        ctx.strokeStyle = fx.color ?? '#ff7a4d'; ctx.lineWidth = 3; if (fx.missed) ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(fp.cx, fp.cy - 18 * s); ctx.lineTo(tp.cx + (fx.missed ? 18 * s : 0), tp.cy - (fx.missed ? 30 : 18) * s); ctx.stroke();
        if (fx.missed) { ctx.setLineDash([]); ctx.strokeStyle = '#ffeb85'; ctx.lineWidth = 2.2; for (let i = 0; i < 6; i += 1) { const ang = (i / 6) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(tp.cx, tp.cy - 20 * s); ctx.lineTo(tp.cx + Math.cos(ang) * 14 * s, tp.cy - 20 * s + Math.sin(ang) * 14 * s); ctx.stroke(); } }
      }
      ctx.restore();
    } else if (fx.kind === 'callout') {
      const p = isoProject(tf, fx.x, fx.y, getTile(state.grid, fx.x, fx.y)?.elevation ?? 1);
      callouts.push({ cx: p.cx + (fx.ox ?? 0) * s, cy: p.cy - (fx.oy ?? 76) * s - (fx.sticky ? 0 : (1 - a) * 24), anchorX: p.cx, anchorY: p.cy - 50 * s, text: fx.text, bg: fx.bg ?? '#12293b', fg: fx.fg ?? '#fffdf7', alpha: a, priority: fx.priority ?? 3 });
    }
  }
}

export function spawnParticles(state, x, y, color, count = 12, spread = 42) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + state.rng.next() * 0.5, spd = spread * (0.45 + state.rng.next() * 0.75);
    state.particles.push({ x, y, ox: 0, oy: -12, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.6 - 28, color, size: 2.5 + state.rng.next() * 2.4, ttl: 0.55, maxTtl: 0.65 });
  }
}

export function updateAndRenderParticles(ctx, tf, state, dt) {
  for (const p of state.particles) { p.ttl -= dt; p.ox += p.vx * dt; p.oy += p.vy * dt; p.vy += 110 * dt; }
  state.particles = state.particles.filter((p) => p.ttl > 0);
  for (const p of state.particles) {
    const b = isoProject(tf, p.x, p.y, getTile(state.grid, Math.round(p.x), Math.round(p.y))?.elevation ?? 1);
    ctx.save(); ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(b.cx + p.ox * tf.scale, b.cy + p.oy * tf.scale, p.size * tf.scale, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}

export function renderCalloutsNoOverlap(ctx, callouts, cw, ch, scale) {
  if (!callouts.length) return;
  ctx.save(); ctx.font = `800 ${Math.round(10.6 * Math.max(0.88, scale))}px ${FONT}`;
  const boxes = callouts.sort((a, b) => (b.priority ?? 1) - (a.priority ?? 1)).map((c) => {
    const w = ctx.measureText(c.text).width + 15, h = 21;
    return { ...c, w, h, x: Math.max(10, Math.min(cw - w - 10, c.cx - w * 0.5)), y: Math.max(44, Math.min(ch - h - 10, c.cy - h * 0.5)) };
  });
  for (let pass = 0; pass < 4; pass += 1) {
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i], b = boxes[j], pad = 6;
        if (a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y) {
          b.y = a.y - b.h - pad >= 42 ? a.y - b.h - pad : Math.min(ch - b.h - 10, a.y + a.h + pad);
        }
      }
    }
  }
  for (const b of boxes) {
    ctx.save(); ctx.globalAlpha = b.alpha ?? 1;
    if (b.anchorX !== undefined && Math.abs(b.y + b.h - b.anchorY) < 95) {
      ctx.strokeStyle = 'rgba(250,246,235,.55)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(b.x + b.w * 0.5, b.y + b.h); ctx.lineTo(b.anchorX, b.anchorY); ctx.stroke();
    }
    drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fillStyle = b.bg; ctx.fill(); ctx.strokeStyle = 'rgba(250,246,235,.9)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = b.fg; ctx.textAlign = 'center'; ctx.fillText(b.text, b.x + b.w * 0.5, b.y + b.h * 0.69);
    ctx.restore();
  }
  ctx.restore();
}
