// True 2:1 isometric projection, hit-testing, and shared prism/shape helpers.

import { ISO_LAYOUT } from './config.js';
import { getTile } from './terrain.js';

export function computeIsoTransform(canvasW, canvasH, cols, rows) {
  const hw0 = ISO_LAYOUT.tileW * 0.5;
  const hh0 = ISO_LAYOUT.tileH * 0.5;
  const spanX = (cols + rows) * hw0;
  const spanY = (cols + rows) * hh0 + ISO_LAYOUT.elevPx * 3.8 + ISO_LAYOUT.slabDepth + 24;
  const scale = Math.min((canvasW - 28) / spanX, (canvasH - 40) / spanY, 1.52);

  const tileW = ISO_LAYOUT.tileW * scale;
  const tileH = ISO_LAYOUT.tileH * scale;
  const halfW = tileW * 0.5;
  const halfH = tileH * 0.5;
  const elevPx = ISO_LAYOUT.elevPx * scale;
  const slabDepth = ISO_LAYOUT.slabDepth * scale;

  const boardPixelH = (cols + rows) * halfH;
  const minXRel = -(rows - 1) * halfW;
  const maxXRel = (cols - 1) * halfW;
  const originX = Math.round(canvasW * 0.5 - (minXRel + maxXRel) * 0.5);
  const originY = Math.round((canvasH - boardPixelH) * 0.5 + elevPx * 1.5);

  return { scale, tileW, tileH, halfW, halfH, elevPx, slabDepth, originX, originY, cols, rows };
}

export function isoProject(tf, x, y, elevation = 1) {
  return {
    cx: tf.originX + (x - y) * tf.halfW,
    cy: tf.originY + (x + y) * tf.halfH - elevation * tf.elevPx,
  };
}

export function isoDiamond(tf, cx, cy, inset = 0) {
  const hw = tf.halfW - inset;
  const hh = tf.halfH - inset * 0.5;
  return [
    { x: cx, y: cy - hh },
    { x: cx + hw, y: cy },
    { x: cx, y: cy + hh },
    { x: cx - hw, y: cy },
  ];
}

export function tracePoly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawIsoPrism(ctx, tf, cx, cy, depthPx, topFill, leftFill, rightFill, inset = 0, stroke = 'rgba(10, 24, 36, 0.28)') {
  const d = isoDiamond(tf, cx, cy, inset);
  if (depthPx > 0.5) {
    tracePoly(ctx, [d[3], d[2], { x: d[2].x, y: d[2].y + depthPx }, { x: d[3].x, y: d[3].y + depthPx }]);
    ctx.fillStyle = leftFill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.85; ctx.stroke(); }

    tracePoly(ctx, [d[2], d[1], { x: d[1].x, y: d[1].y + depthPx }, { x: d[2].x, y: d[2].y + depthPx }]);
    ctx.fillStyle = rightFill;
    ctx.fill();
    if (stroke) ctx.stroke();
  }
  tracePoly(ctx, d);
  ctx.fillStyle = topFill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 0.9; ctx.stroke(); }
  return d;
}

export function screenToIsoTile(tf, grid, px, py) {
  for (let sum = tf.cols + tf.rows - 2; sum >= 0; sum -= 1) {
    for (let x = Math.min(tf.cols - 1, sum); x >= Math.max(0, sum - (tf.rows - 1)); x -= 1) {
      const y = sum - x;
      const tile = getTile(grid, x, y);
      if (!tile) continue;
      const { cx, cy } = isoProject(tf, x, y, tile.elevation);
      if (Math.abs(px - cx) / tf.halfW + Math.abs(py - cy) / tf.halfH <= 1.04) return { x, y };
    }
  }
  return null;
}
