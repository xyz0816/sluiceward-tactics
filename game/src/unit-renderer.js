// Sculpted miniature unit renderer: separated body pass (true isometric depth occlusion) and HP/status/intent overlay.
import { drawRoundedRect, isoProject, tracePoly } from './board-geometry.js';
import { FACTION_PALETTE } from './config.js';
import { getTile } from './terrain.js';

const poly = (ctx, pts, fill, stroke = true) => { tracePoly(ctx, pts); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) ctx.stroke(); };
const rbox = (ctx, x, y, w, h, r, fill, stroke = true) => { drawRoundedRect(ctx, x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) ctx.stroke(); };
const dot = (ctx, x, y, r, fill, stroke = true) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) ctx.stroke(); };
const seg = (ctx, x1, y1, x2, y2, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };

export function renderUnitBody(ctx, tf, grid, unit, isActive, time) {
  const tile = getTile(grid, Math.round(unit.renderX), Math.round(unit.renderY));
  const { cx, cy } = isoProject(tf, unit.renderX, unit.renderY, tile?.elevation ?? 1);
  const s = tf.scale, pal = FACTION_PALETTE[unit.faction], bob = Math.sin(time * 3.1 + unit.x * 1.3 + unit.y) * 1.3 * s;

  ctx.save();
  ctx.translate(cx + unit.lungeX, cy - 2 * s + unit.lungeY);
  ctx.fillStyle = 'rgba(5,16,26,0.44)'; ctx.beginPath(); ctx.ellipse(2 * s, 5 * s, 20 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();

  if (isActive) {
    const r = (23 + Math.sin(time * 4.8) * 2) * s;
    ctx.fillStyle = 'rgba(245,194,66,0.24)'; ctx.beginPath(); ctx.ellipse(0, 3 * s, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.fillStyle = unit.faction === 'ally' ? 'rgba(24,88,156,0.34)' : 'rgba(184,52,38,0.34)';
  ctx.strokeStyle = isActive ? '#ffd257' : unit.actedThisRound ? 'rgba(128,142,156,0.62)' : pal.bright;
  ctx.lineWidth = isActive ? 2.4 : 1.8;
  ctx.beginPath(); ctx.ellipse(0, 3 * s, 17 * s, 8.5 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  ctx.save(); ctx.translate(0, bob); ctx.scale(unit.facing >= 0 ? 1 : -1, 1);
  const pr = unit.flashTimer > 0 ? '#fff' : pal.primary, dp = unit.flashTimer > 0 ? '#e8f4ff' : pal.deep;
  ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
  rbox(ctx, -7 * s, -1 * s, 5 * s, 5 * s, 1.5 * s, '#182430');
  rbox(ctx, 2 * s, -1 * s, 5 * s, 5 * s, 1.5 * s, '#182430');

  if (unit.archetype === 'lockwright') {
    rbox(ctx, -12 * s, -23 * s, 24 * s, 23 * s, 6 * s, dp); rbox(ctx, -9 * s, -20 * s, 18 * s, 15 * s, 3 * s, pr, false);
    dot(ctx, -10 * s, -18 * s, 5.2 * s, pal.brass); dot(ctx, 10 * s, -18 * s, 5.2 * s, pal.brass); dot(ctx, 0, -25 * s, 5.8 * s, '#f2d3b4');
    ctx.fillStyle = pal.brass; ctx.beginPath(); ctx.arc(0, -27 * s, 8 * s, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    rbox(ctx, -20 * s, -19 * s, 11 * s, 21 * s, 3.5 * s, pal.ivory); seg(ctx, -14.5 * s, -16 * s, -14.5 * s, -1 * s, pal.brass, 2.2 * s);
    seg(ctx, 10 * s, -6 * s, 20 * s, -30 * s, pal.outline, 4.8 * s); seg(ctx, 10 * s, -6 * s, 20 * s, -30 * s, pal.brass, 2.6 * s);
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.6; ctx.fillStyle = pal.brass;
    ctx.beginPath(); ctx.arc(21 * s, -32 * s, 6.8 * s, 0.5, Math.PI * 1.85); ctx.lineTo(21 * s, -32 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (unit.archetype === 'harpoonist') {
    poly(ctx, [{ x: -11 * s, y: s }, { x: -8 * s, y: -23 * s }, { x: 8 * s, y: -23 * s }, { x: 10 * s, y: s }], dp);
    poly(ctx, [{ x: -8 * s, y: -21 * s }, { x: 8 * s, y: -21 * s }, { x: 5 * s, y: -11 * s }, { x: -6 * s, y: -11 * s }], pal.ivory);
    dot(ctx, 0, -25 * s, 5.3 * s, '#f2d3b4');
    poly(ctx, [{ x: -13 * s, y: -27 * s }, { x: 0, y: -38 * s }, { x: 13 * s, y: -27 * s }], pr);
    seg(ctx, -7 * s, -10 * s, 26 * s, -24 * s, pal.outline, 4.4 * s); seg(ctx, -7 * s, -10 * s, 26 * s, -24 * s, pal.brass, 2.2 * s);
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.4;
    poly(ctx, [{ x: 31 * s, y: -26 * s }, { x: 22 * s, y: -27 * s }, { x: 25 * s, y: -19 * s }], '#e8f6ff');
  } else if (unit.archetype === 'voltcaster') {
    rbox(ctx, -17 * s, -25 * s, 9.5 * s, 18 * s, 3.5 * s, pal.cyan); ctx.fillStyle = 'rgba(255,255,255,0.68)'; ctx.fillRect(-14.5 * s, -22 * s, 2.8 * s, 11 * s);
    poly(ctx, [{ x: -10 * s, y: s }, { x: -8 * s, y: -23 * s }, { x: 8 * s, y: -23 * s }, { x: 11 * s, y: s }], pr);
    ctx.fillStyle = pal.ivory; ctx.fillRect(-4 * s, -22 * s, 8 * s, 21 * s);
    dot(ctx, 0, -27 * s, 5.8 * s, '#f2d3b4'); ctx.fillStyle = pal.cyan; ctx.fillRect(-5 * s, -29 * s, 10 * s, 3.4 * s);
    seg(ctx, 11 * s, s, 15 * s, -26 * s, pal.brass, 2.8 * s); seg(ctx, 10 * s, -35 * s, 15 * s, -26 * s, pal.brass, 2.4 * s); seg(ctx, 20 * s, -35 * s, 15 * s, -26 * s, pal.brass, 2.4 * s);
    dot(ctx, 15 * s, -33 * s, (4 + Math.sin(time * 10)) * s, '#96f9ff', false);
  } else if (unit.archetype === 'skiff_runner') {
    poly(ctx, [{ x: -3 * s, y: -18 * s }, { x: -26 * s, y: -35 * s }, { x: -16 * s, y: -4 * s }], pal.ivory);
    seg(ctx, -4 * s, -18 * s, -24 * s, -33 * s, pal.brass, 2 * s); ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.8;
    poly(ctx, [{ x: -8 * s, y: s }, { x: -6 * s, y: -21 * s }, { x: 8 * s, y: -19 * s }, { x: 9 * s, y: s }], pr);
    dot(ctx, 2 * s, -26 * s, 5.3 * s, '#f2d3b4'); ctx.fillStyle = pal.brass; ctx.fillRect(-3 * s, -30 * s, 10 * s, 3 * s);
    ctx.strokeStyle = '#eef8ff'; ctx.lineWidth = 2.7 * s; ctx.beginPath(); ctx.arc(14 * s, -14 * s, 6.8 * s, -0.9, 1.9); ctx.stroke();
  } else if (unit.archetype === 'ballast_bruiser') {
    rbox(ctx, -15 * s, -22 * s, 30 * s, 23 * s, 7 * s, pal.iron); rbox(ctx, -11 * s, -19 * s, 22 * s, 14 * s, 4 * s, pr, false);
    dot(ctx, -12 * s, -17 * s, 5.5 * s, pal.brass); dot(ctx, 12 * s, -17 * s, 5.5 * s, pal.brass);
    rbox(ctx, -9 * s, -35 * s, 18 * s, 15 * s, 8 * s, pal.brass); dot(ctx, 2 * s, -28 * s, 4.6 * s, pal.ember);
    seg(ctx, -2 * s, -28 * s, 6 * s, -28 * s, pal.outline, 1.3 * s); seg(ctx, 2 * s, -32 * s, 2 * s, -24 * s, pal.outline, 1.3 * s);
    seg(ctx, 16 * s, 2 * s, 16 * s, -34 * s, '#1b1315', 4 * s); seg(ctx, 9 * s, -29 * s, 23 * s, -29 * s, '#1b1315', 3.4 * s);
    ctx.strokeStyle = '#2d2224'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(16 * s, -12 * s, 7.5 * s, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (unit.archetype === 'boiler_captain') {
    rbox(ctx, -14 * s, -41 * s, 5.5 * s, 18 * s, 1.5 * s, '#522e19'); rbox(ctx, -6 * s, -38 * s, 5.5 * s, 15 * s, 1.5 * s, '#522e19');
    dot(ctx, -11 * s, -45 * s, 4.2 * s, 'rgba(255,176,104,0.52)', false);
    rbox(ctx, -15 * s, -27 * s, 30 * s, 28 * s, 7 * s, pal.iron); rbox(ctx, -11 * s, -23 * s, 22 * s, 18 * s, 4 * s, pr, false);
    rbox(ctx, -6 * s, -16 * s, 12 * s, 10 * s, 2 * s, tile?.wet ? '#668fa3' : '#ff9c38');
    ctx.save(); ctx.translate(10 * s, -25 * s); ctx.rotate(-0.56);
    rbox(ctx, 0, -5 * s, 19 * s, 10 * s, 2 * s, '#261a1c'); ctx.fillStyle = pal.brass; ctx.fillRect(14 * s, -5.5 * s, 4 * s, 11 * s); ctx.restore();
  } else if (unit.archetype === 'rivet_marksman') {
    poly(ctx, [{ x: -10 * s, y: s }, { x: -8 * s, y: -23 * s }, { x: 8 * s, y: -23 * s }, { x: 10 * s, y: s }], pal.iron);
    ctx.fillStyle = pr; ctx.fillRect(-7 * s, -19 * s, 14 * s, 13 * s);
    poly(ctx, [{ x: -11 * s, y: -23 * s }, { x: 11 * s, y: -23 * s }, { x: 7 * s, y: -33 * s }, { x: -7 * s, y: -33 * s }], '#241c1f');
    dot(ctx, 3 * s, -27.5 * s, 3 * s, pal.ember, false);
    seg(ctx, -5 * s, -12 * s, 26 * s, -17 * s, pal.outline, 4.4 * s); seg(ctx, -5 * s, -12 * s, 26 * s, -17 * s, pal.brass, 2.2 * s);
  } else {
    rbox(ctx, -10.5 * s, -22 * s, 21 * s, 23 * s, 5 * s, pal.iron); rbox(ctx, -7.5 * s, -19 * s, 15 * s, 14 * s, 3 * s, pr, false);
    poly(ctx, [{ x: -10 * s, y: -22 * s }, { x: 0, y: -35 * s }, { x: 10 * s, y: -22 * s }], '#2f2528');
    seg(ctx, 11 * s, 2 * s, 16 * s, -35 * s, '#dce4ec', 2.5 * s);
    poly(ctx, [{ x: 15 * s, y: -30 * s }, { x: 25 * s, y: -26 * s }, { x: 14 * s, y: -22 * s }], pr, false);
  }
  ctx.fillStyle = 'rgba(255,250,230,0.16)'; ctx.fillRect(-7 * s, -20 * s, 5 * s, 14 * s);
  ctx.restore(); ctx.restore();
}

export function renderUnitOverlayBar(ctx, tf, grid, unit, previewDmg, orderIdx, time) {
  const tile = getTile(grid, Math.round(unit.renderX), Math.round(unit.renderY));
  const { cx, cy } = isoProject(tf, unit.renderX, unit.renderY, tile?.elevation ?? 1);
  const s = tf.scale, bw = 38 * s, bh = 5.8 * s, bx = cx - bw * 0.5, by = cy - 49 * s;

  ctx.save();
  rbox(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, 3, 'rgba(9,20,30,0.92)', false);
  const hpR = Math.max(0, unit.hp / unit.maxHp);
  const remR = previewDmg > 0 ? Math.max(0, (unit.hp - Math.max(0, previewDmg - unit.shield)) / unit.maxHp) : hpR;
  ctx.fillStyle = unit.faction === 'ally' ? '#36c48c' : '#e84d3d'; ctx.fillRect(bx, by, bw * remR, bh);
  if (previewDmg > 0 && hpR > remR) { ctx.fillStyle = `rgba(255,224,92,${0.62 + Math.sin(time * 10) * 0.32})`; ctx.fillRect(bx + bw * remR, by, bw * (hpR - remR), bh); }

  const pips = Math.min(8, Math.ceil(unit.maxHp / 2));
  for (let i = 1; i < pips; i += 1) seg(ctx, bx + (bw * i) / pips, by, bx + (bw * i) / pips, by + bh, 'rgba(9,20,30,0.55)', 1);
  if (unit.shield > 0) { ctx.fillStyle = '#5cf0ff'; ctx.fillRect(bx, by - 3.5 * s, Math.min(bw, (unit.shield / 4) * bw), 2.4 * s); }

  if (orderIdx > 0) {
    ctx.strokeStyle = '#faf6eb'; ctx.lineWidth = 1.2;
    dot(ctx, bx - 6 * s, by + bh * 0.5, 6.2 * s, unit.faction === 'ally' ? '#1b5fa8' : '#bd3426');
    ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(8 * s)}px "Avenir Next",system-ui,sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(String(orderIdx), bx - 6 * s, by + bh * 0.5 + 2.7 * s);
  }
  if (unit.faction === 'enemy' && (unit.intent?.kind === 'attack' || unit.intent?.kind === 'mortar')) {
    ctx.strokeStyle = '#ffe0b5'; ctx.lineWidth = 1.1;
    dot(ctx, bx + bw + 6 * s, by + bh * 0.5, 5.2 * s, unit.intent.kind === 'mortar' ? '#d4531f' : '#b8281c');
    ctx.fillStyle = '#fff9ee'; ctx.font = `800 ${Math.round(7.5 * s)}px "Avenir Next",system-ui,sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(unit.intent.kind === 'mortar' ? '!' : '×', bx + bw + 6 * s, by + bh * 0.5 + 2.5 * s);
  }
  const tag = unit.statuses.tethered > 0 ? ['TETHER', '#f5be3b', '#1a1200'] : unit.statuses.exposed > 0 ? ['EXPOSE', '#eb654d', '#fff'] : unit.statuses.overwatch > 0 ? ['WATCH', '#1b5fa8', '#fff'] : unit.statuses.braced > 0 ? ['COVER', '#11808a', '#fff'] : tile?.wet ? ['WET', '#1396b8', '#fff'] : null;
  if (tag) {
    rbox(ctx, cx - 17 * s, by - 14.5 * s, 34 * s, 11.5 * s, 3, tag[1], false);
    ctx.fillStyle = tag[2]; ctx.font = `800 ${Math.round(7.2 * s)}px "Avenir Next",system-ui,sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(tag[0], cx, by - 6.3 * s);
  }
  ctx.restore();
}
