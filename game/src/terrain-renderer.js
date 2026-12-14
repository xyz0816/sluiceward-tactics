// Sculpted 2:1 isometric canal terrain: stonework, recessed canal walls, waterfalls, parapets, whirlpools, lanterns.
import { drawIsoPrism, drawRoundedRect, isoDiamond, isoProject, tracePoly } from './board-geometry.js';
import { getTile } from './terrain.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const FONT = '"Avenir Next",system-ui,sans-serif';
const ln = (c, x1, y1, x2, y2, s, w = 1) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const pill = (c, x, y, w, h, bg, bd, txt, fg, fs) => {
  drawRoundedRect(c, x, y, w, h, 4); c.fillStyle = bg; c.fill();
  if (bd) { c.strokeStyle = bd; c.lineWidth = 1.2; c.stroke(); }
  c.fillStyle = fg; c.font = `800 ${Math.round(fs)}px ${FONT}`; c.textAlign = 'center'; c.fillText(txt, x + w * 0.5, y + h * 0.72);
};

export function renderDioramaBackdrop(ctx, w, h, b, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, b.skyTop); g.addColorStop(0.55, b.skyMid); g.addColorStop(1, b.skyBottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  for (const [cx, cy, r0, r1, c0, c1] of [[w * 0.24, h * 0.14, 12, w * 0.62, b.ambientGlow, 'rgba(0,0,0,0)'], [w * 0.5, h * 0.5, w * 0.26, w * 0.72, 'rgba(0,0,0,0)', 'rgba(3,10,18,.36)']]) {
    const rg = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1); rg.addColorStop(0, c0); rg.addColorStop(1, c1); ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
  }
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.075)'; ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    const ry = h * (0.14 + i * 0.145); ctx.beginPath();
    for (let x = 0; x <= w; x += 36) { const wy = ry + Math.sin(x * 0.011 + t * 0.7 + i * 1.3) * 3.2; if (!x) ctx.moveTo(x, wy); else ctx.lineTo(x, wy); }
    ctx.stroke();
  }
  ctx.fillStyle = b.lanternGlow;
  for (let i = 0; i < 14; i += 1) {
    ctx.globalAlpha = 0.25 + (i % 3) * 0.14;
    ctx.beginPath(); ctx.arc(((i * 97 + t * (8 + (i % 4) * 3)) % (w - 40)) + 20, ((i * 67 + Math.sin(t * 0.9 + i) * 18) % (h - 60)) + 30, 1.5 + (i % 2), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.translate(40, h - 38); ctx.strokeStyle = 'rgba(242,212,144,.38)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
  tracePoly(ctx, [{ x: 0, y: -23 }, { x: 4, y: -4 }, { x: 23, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 23 }, { x: -4, y: 4 }, { x: -23, y: 0 }, { x: -4, y: -4 }]);
  ctx.fillStyle = 'rgba(242,212,144,.18)'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(250,242,218,.75)'; ctx.font = `800 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('N', 0, -26);
  ctx.restore();
}

export function renderIslandDropShadow(ctx, tf, cols, rows) {
  const t = isoProject(tf, 0, 0, 0), r = isoProject(tf, cols - 1, 0, 0), b = isoProject(tf, cols - 1, rows - 1, 0), l = isoProject(tf, 0, rows - 1, 0), d = tf.slabDepth + 16 * tf.scale;
  tracePoly(ctx, [{ x: t.cx, y: t.cy - tf.halfH + d }, { x: r.cx + tf.halfW + 10, y: r.cy + d }, { x: b.cx, y: b.cy + tf.halfH + d + 8 }, { x: l.cx - tf.halfW - 10, y: l.cy + d }]);
  ctx.fillStyle = 'rgba(2,12,22,.44)'; ctx.fill();
}

const isWhirl = (g, t) => t.code === '~' && DIRS.some(([dx, dy]) => { const n = getTile(g, t.x + dx, t.y + dy); return n && 'DWH.'.includes(n.code); });

export function renderIsoTileBase(ctx, tf, state, tile, b, time) {
  const { cx, cy } = isoProject(tf, tile.x, tile.y, tile.elevation), depth = tile.elevation * tf.elevPx + tf.slabDepth, s = tf.scale;

  if (tile.code === '~' || tile.code === 'W') {
    const deep = tile.code === '~';
    const d = drawIsoPrism(ctx, tf, cx, cy, depth, deep ? b.waterDeep : b.waterTop, deep ? '#062836' : b.waterMid, deep ? '#041a24' : b.waterDeep, 0, 'rgba(5,30,42,.34)');
    drawBanks(ctx, tf, state.grid, tile, d);
    drawWater(ctx, tf, state.grid, d, cx, cy, tile, b, time, deep);
    if (tile.x === tf.cols - 1 || tile.y === tf.rows - 1) drawEdgeFalls(ctx, tf, d, tile, b, time);
    return;
  }
  if (tile.code === 'D') {
    const d = drawIsoPrism(ctx, tf, cx, cy, depth, b.dryTop, b.dryLeft, b.dryRight, 0, 'rgba(18,30,40,.34)');
    drawBanks(ctx, tf, state.grid, tile, d);
    tracePoly(ctx, isoDiamond(tf, cx, cy, 4.5 * s)); ctx.strokeStyle = 'rgba(32,38,44,.28)'; ctx.lineWidth = 1.2; ctx.stroke();
    const g = state.gates.find((x) => x.channel.some(([gx, gy]) => gx === tile.x && gy === tile.y));
    if (g) {
      const vx = (g.flowDx - g.flowDy) * 10 * s, vy = (g.flowDx + g.flowDy) * 5 * s;
      ln(ctx, cx - vx * 0.55, cy - vy * 0.55, cx + vx * 0.55, cy + vy * 0.55, 'rgba(18,144,158,.72)', 2.2 * s);
      ctx.fillStyle = 'rgba(36,186,202,.86)'; ctx.beginPath(); ctx.arc(cx + vx * 0.55, cy + vy * 0.55, 2.5 * s, 0, Math.PI * 2); ctx.fill();
    }
    drawShadow(ctx, state.grid, tile, d); return;
  }
  if (tile.code === 'B') {
    const wp = isoProject(tf, tile.x, tile.y, 0);
    drawIsoPrism(ctx, tf, wp.cx, wp.cy, tf.slabDepth, b.waterMid, b.waterDeep, '#041c27', 0, null);
    const d = drawIsoPrism(ctx, tf, cx, cy, 7 * s, '#ba8c56', '#896034', '#5c3e1e', 1.5 * s, '#291a0d');
    for (let k = 1; k <= 3; k += 1) { const f = k / 4; ln(ctx, d[0].x + (d[3].x - d[0].x) * f, d[0].y + (d[3].y - d[0].y) * f, d[1].x + (d[2].x - d[1].x) * f, d[1].y + (d[2].y - d[1].y) * f, 'rgba(68,42,18,.58)', 1.2); }
    ln(ctx, d[0].x, d[0].y, d[1].x, d[1].y, b.brass, 2.2 * s); ln(ctx, d[3].x, d[3].y, d[2].x, d[2].y, b.brass, 2.2 * s);
    return;
  }
  if (tile.code === 'R') {
    const d = drawIsoPrism(ctx, tf, cx, cy, depth, '#469688', '#2d6a62', '#1c4743', 0, 'rgba(10,38,36,.36)');
    drawShadow(ctx, state.grid, tile, d);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + tile.x, dist = (6 + (i % 3) * 7.5) * s, rx = cx + Math.cos(a) * dist * 1.4, ry = cy + Math.sin(a) * dist * 0.65, sw = Math.sin(time * 2.1 + i + tile.x) * 2.4 * s;
      ctx.strokeStyle = i % 2 ? '#2a7854' : '#18593f'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(rx, ry + 3 * s); ctx.quadraticCurveTo(rx + sw * 0.6, ry - 6 * s, rx + sw, ry - 13 * s); ctx.stroke();
      if (i % 3 === 0) { ctx.fillStyle = '#7c4c22'; ctx.beginPath(); ctx.ellipse(rx + sw * 0.85, ry - 10.5 * s, 1.8 * s, 3.6 * s, 0.15, 0, Math.PI * 2); ctx.fill(); }
    }
    return;
  }

  const ch = (tile.x + tile.y) % 2 === 0;
  const top = tile.elevation >= 3 ? b.towerTop : tile.elevation === 2 ? b.bastionTop : ch ? b.stoneTop : b.stoneAlt;
  const lft = tile.elevation >= 3 ? b.towerLeft : tile.elevation === 2 ? b.bastionLeft : b.stoneLeft;
  const rgt = tile.elevation >= 3 ? b.towerRight : tile.elevation === 2 ? b.bastionRight : b.stoneRight;
  const d = drawIsoPrism(ctx, tf, cx, cy, depth, top, lft, rgt, 0, 'rgba(14,30,44,.3)');

  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.48)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(d[3].x + 2, d[3].y); ctx.lineTo(d[0].x, d[0].y + 1); ctx.lineTo(d[1].x - 2, d[1].y); ctx.stroke();
  ln(ctx, (d[0].x + d[1].x) * 0.5, (d[0].y + d[1].y) * 0.5, (d[2].x + d[3].x) * 0.5, (d[2].y + d[3].y) * 0.5, 'rgba(20,38,54,.12)', 0.9);
  if (tile.elevation >= 2) { ctx.strokeStyle = 'rgba(14,30,44,.2)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d[3].x, d[3].y + tf.elevPx); ctx.lineTo(d[2].x, d[2].y + tf.elevPx); ctx.lineTo(d[1].x, d[1].y + tf.elevPx); ctx.stroke(); }
  if (DIRS.some(([dx, dy]) => { const n = getTile(state.grid, tile.x + dx, tile.y + dy); return n && (n.code === 'W' || n.code === '~'); })) {
    const my = depth - 9 * s; tracePoly(ctx, [{ x: d[3].x, y: d[3].y + my }, { x: d[2].x, y: d[2].y + my }, { x: d[2].x, y: d[2].y + depth }, { x: d[3].x, y: d[3].y + depth }]); ctx.fillStyle = 'rgba(22,92,74,.24)'; ctx.fill();
  }
  if (tile.code === 'H' || tile.code === 'T') {
    const inner = isoDiamond(tf, cx, cy, 8 * s); tracePoly(ctx, inner); ctx.strokeStyle = 'rgba(24,72,112,.24)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = b.brass; for (const pt of inner) { ctx.beginPath(); ctx.arc(pt.x, pt.y, 1.8 * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(18,42,60,.6)'; ctx.font = `800 ${Math.round(8.5 * s)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`▲${tile.elevation}`, cx, cy + tf.halfH - 4.5 * s);
  }
  if (tile.code === 'T') drawLantern(ctx, d[0].x, d[0].y + 4 * s, b, s, time);
  ctx.restore();
  drawShadow(ctx, state.grid, tile, d);
}

function drawBanks(ctx, tf, grid, tile, d) {
  const bh = 6.5 * tf.scale, w = getTile(grid, tile.x - 1, tile.y), n = getTile(grid, tile.x, tile.y - 1);
  if (w && w.elevation > tile.elevation) { tracePoly(ctx, [d[3], d[0], { x: d[0].x, y: d[0].y + bh }, { x: d[3].x, y: d[3].y + bh }]); ctx.fillStyle = 'rgba(14,34,44,.56)'; ctx.fill(); }
  if (n && n.elevation > tile.elevation) { tracePoly(ctx, [d[0], d[1], { x: d[1].x, y: d[1].y + bh }, { x: d[0].x, y: d[0].y + bh }]); ctx.fillStyle = 'rgba(8,22,32,.64)'; ctx.fill(); }
}

function drawShadow(ctx, grid, tile, d) {
  const n = getTile(grid, tile.x, tile.y - 1), w = getTile(grid, tile.x - 1, tile.y);
  const cn = n && (n.elevation > tile.elevation || n.code === 'P' || n.code === 'C'), cw = w && (w.elevation > tile.elevation || w.code === 'P' || w.code === 'C');
  if (!cn && !cw) return;
  ctx.fillStyle = 'rgba(6,20,34,.22)';
  if (cw) { tracePoly(ctx, [d[0], { x: (d[0].x + d[1].x) * 0.5, y: (d[0].y + d[1].y) * 0.5 }, { x: (d[3].x + d[2].x) * 0.5, y: (d[3].y + d[2].y) * 0.5 }, d[3]]); ctx.fill(); }
  if (cn) { tracePoly(ctx, [d[0], d[1], { x: (d[1].x + d[2].x) * 0.5, y: (d[1].y + d[2].y) * 0.5 }, { x: (d[0].x + d[3].x) * 0.5, y: (d[0].y + d[3].y) * 0.5 }]); ctx.fill(); }
}

function drawWater(ctx, tf, grid, d, cx, cy, tile, b, t, deep) {
  const s = tf.scale; ctx.save(); tracePoly(ctx, d); ctx.clip();
  const ph = t * 1.5 + tile.x * 0.7 + tile.y * 0.9;
  ctx.strokeStyle = b.caustic; ctx.lineWidth = 2.8 * s; ctx.beginPath(); ctx.moveTo(cx - tf.halfW * 0.72, cy + Math.sin(ph) * 4 * s);
  ctx.quadraticCurveTo(cx, cy - 5 * s + Math.cos(ph) * 3.5 * s, cx + tf.halfW * 0.72, cy + Math.sin(ph + 1) * 4 * s); ctx.stroke();
  if (deep) {
    if (isWhirl(grid, tile)) {
      const c = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18 * s); c.addColorStop(0, 'rgba(2,14,24,.85)'); c.addColorStop(1, 'rgba(10,62,82,0)');
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, cy, 22 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill();
      for (let r = 1; r <= 2; r += 1) {
        ctx.strokeStyle = r === 1 ? b.waterFoam : 'rgba(128,232,248,.5)'; ctx.lineWidth = (r === 1 ? 2.1 : 1.3) * s;
        const a = t * (2.8 - r * 0.5) + tile.x + tile.y; ctx.beginPath(); ctx.ellipse(cx, cy, r * 9.5 * s, r * 4.8 * s, 0, a, a + Math.PI * 1.35); ctx.stroke();
      }
    } else {
      ctx.strokeStyle = 'rgba(155,226,242,.28)'; ctx.lineWidth = 1.4 * s;
      for (let k = -1; k <= 1; k += 1) { const oy = cy + k * 7 * s; ctx.beginPath(); ctx.moveTo(cx - 12 * s, oy + Math.sin(ph + k) * 2 * s); ctx.quadraticCurveTo(cx, oy - 3 * s, cx + 12 * s, oy + Math.cos(ph + k) * 2 * s); ctx.stroke(); }
    }
  } else {
    const fx = tile.flowDx || 1, fy = tile.flowDy || 0, ivx = (fx - fy) * 14 * s, ivy = (fx + fy) * 7 * s, sh = ((t * 1.1) % 1) - 0.5;
    for (let k = -1; k <= 1; k += 1) { const ox = k * 7 * s + ivx * sh, oy = k * 4 * s + ivy * sh; ln(ctx, cx + ox - ivx * 0.35, cy + oy - ivy * 0.35, cx + ox + ivx * 0.35, cy + oy + ivy * 0.35, b.waterFoam, 1.6 * s); }
  }
  ctx.restore();
}

function drawEdgeFalls(ctx, tf, d, tile, b, t) {
  const s = tf.scale, drop = tf.slabDepth + 14 * s;
  const fall = (p1, p2) => {
    const g = ctx.createLinearGradient(0, p1.y, 0, p1.y + drop);
    g.addColorStop(0, b.waterFoam); g.addColorStop(0.55, 'rgba(72,212,228,.68)'); g.addColorStop(1, 'rgba(72,212,228,0)');
    tracePoly(ctx, [p1, p2, { x: p2.x, y: p2.y + drop }, { x: p1.x, y: p1.y + drop }]); ctx.fillStyle = g; ctx.fill();
    for (let i = 1; i <= 3; i += 1) { const f = i / 4, sx = p1.x + (p2.x - p1.x) * f, sy = p1.y + (p2.y - p1.y) * f, off = (t * 28 + i * 7) % (drop * 0.7); ln(ctx, sx, sy + off, sx, sy + Math.min(drop, off + 10 * s), 'rgba(242,254,255,.78)', 1.4 * s); }
  };
  if (tile.y === tf.rows - 1) fall(d[3], d[2]);
  if (tile.x === tf.cols - 1) fall(d[2], d[1]);
}

function drawLantern(ctx, x, y, b, s, t) {
  ctx.save();
  const r = (28 + Math.sin(t * 3.5) * 3) * s, g = ctx.createRadialGradient(x, y - 16 * s, 2, x, y - 16 * s, r);
  g.addColorStop(0, b.lanternGlow); g.addColorStop(1, 'rgba(255,200,100,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 16 * s, r, 0, Math.PI * 2); ctx.fill();
  ln(ctx, x, y, x, y - 16 * s, '#2d2219', 2.4 * s);
  ctx.fillStyle = '#fff2ba'; ctx.strokeStyle = b.brassDark; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.arc(x, y - 17 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function renderIsoTileProp(ctx, tf, state, tile, b, t) {
  const { cx, cy } = isoProject(tf, tile.x, tile.y, tile.elevation), s = tf.scale;
  if (tile.code === 'C') {
    const bh = 12 * s;
    drawIsoPrism(ctx, tf, cx, cy - bh, bh, '#e9e1d0', '#c4baa5', '#827969', 9 * s, '#182b3a');
    drawIsoPrism(ctx, tf, cx - 10 * s, cy - bh - 6 * s, 6 * s, '#f4ede0', '#cec4ae', '#8f8675', 28 * s, '#182b3a');
    drawIsoPrism(ctx, tf, cx + 10 * s, cy - bh - 6 * s, 6 * s, '#f4ede0', '#cec4ae', '#8f8675', 28 * s, '#182b3a');
    tracePoly(ctx, [{ x: cx, y: cy - bh - 2 * s }, { x: cx + 4.5 * s, y: cy - bh + 3 * s }, { x: cx, y: cy - bh + 8 * s }, { x: cx - 4.5 * s, y: cy - bh + 3 * s }]);
    ctx.fillStyle = b.brass; ctx.fill(); ctx.strokeStyle = '#122230'; ctx.lineWidth = 1.1; ctx.stroke();
  } else if (tile.code === 'P') {
    const h = 32 * s;
    drawIsoPrism(ctx, tf, cx, cy - h, h, '#f3eee2', '#cec6b4', '#857e70', 16 * s, '#162838');
    ctx.fillStyle = b.brass; ctx.strokeStyle = '#142330'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy - h - 6 * s, 6.2 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawLantern(ctx, cx, cy - h + 4 * s, b, s * 0.85, t);
  } else if (tile.code === 'G') {
    const gate = state.gates.find((g) => g.id === tile.gateId), open = Boolean(gate?.open), h = 24 * s;
    drawIsoPrism(ctx, tf, cx, cy - h, h, open ? '#1c8c99' : '#b88524', open ? '#116873' : '#8c6114', open ? '#0a434c' : '#5e3f09', 6 * s, '#0f202c');
    if (open && gate) {
      const fx = gate.flowDx - gate.flowDy, fy = gate.flowDx + gate.flowDy, sx = cx + fx * 11 * s, sy = cy - 6 * s + fy * 3 * s, ox = cx + fx * tf.halfW * 0.72, oy = cy + fy * tf.halfH * 0.72 + 5 * s;
      ctx.save(); ctx.fillStyle = '#062630'; ctx.beginPath(); ctx.ellipse(sx, sy, 8 * s, 6 * s, 0, Math.PI, 0); ctx.fill();
      for (const [off, w, c] of [[-4.5 * s, 3.2 * s, 'rgba(62,224,240,.88)'], [0, 4 * s, 'rgba(232,254,255,.94)'], [4.5 * s, 2.8 * s, 'rgba(92,236,250,.84)']]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + off * 0.5, sy); ctx.quadraticCurveTo((sx + ox) * 0.5 + off, sy - 6 * s, ox + off, oy); ctx.stroke();
      }
      for (let r = 0; r < 2; r += 1) { const rad = (10 + r * 5 + Math.sin(t * 8 + r) * 2) * s; ctx.strokeStyle = r ? 'rgba(110,242,255,.55)' : 'rgba(235,254,255,.9)'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.ellipse(ox, oy, rad, rad * 0.48, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }
    ctx.save(); ctx.translate(cx, cy - h - 10 * s); ctx.rotate(open ? t * 1.8 : 0);
    ctx.fillStyle = open ? '#5cf0ff' : b.brass; ctx.strokeStyle = '#0e1f2c'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < 8; i += 1) { const a1 = (i / 8) * Math.PI * 2, a2 = ((i + 0.45) / 8) * Math.PI * 2; ctx.lineTo(Math.cos(a1) * 11.5 * s, Math.sin(a1) * 11.5 * s); ctx.lineTo(Math.cos(a2) * 7.2 * s, Math.sin(a2) * 7.2 * s); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#0e1f2c'; ctx.beginPath(); ctx.arc(0, 0, 3 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    pill(ctx, cx - 20 * s, cy - 10 * s, 40 * s, 12.5 * s, open ? '#0c5b66' : '#5e3d06', open ? '#6ef5ff' : '#f2c14e', open ? 'OPEN' : 'SLUICE', '#fffdf7', 8 * s);
  }
}
