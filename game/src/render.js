// Rendering for The Forger's Tell: a dark museum room, gilt frames, museum
// labels, gold annotation rings. Paintings are rendered once to offscreen
// canvases and cached; only overlays (markers, cracks, loupe) redraw per frame.
import { PAINTINGS, PW, PH, paintPanel, allVariantIds, rng } from './paintings.js';
import { W, H, PANEL_L, PANEL_R, CARDS, painting, record, remaining, getButtons, totals, rankFor } from './game.js';

const GOLD = '#d8b25e';
const CREAM = '#f2e7cf';
const MUTED = '#b8a888';

const panelCache = new Map();
function panelCanvas(p, copy, uv) {
  const key = `${p.id}|${copy ? 'copy' : 'orig'}|${uv ? 'uv' : 'day'}`;
  if (!panelCache.has(key)) {
    const cv = document.createElement('canvas');
    cv.width = PW; cv.height = PH;
    paintPanel(cv.getContext('2d'), p, copy ? allVariantIds(p) : new Set(), uv);
    panelCache.set(key, cv);
  }
  return panelCache.get(key);
}

function text(c, str, x, y, font, fill, align = 'left', baseline = 'middle') {
  c.font = font; c.fillStyle = fill; c.textAlign = align; c.textBaseline = baseline;
  c.fillText(str, x, y);
}
function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function wrap(c, str, x, y, maxW, lineH, font, fill, align = 'left') {
  c.font = font;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (c.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => text(c, l, x, y + i * lineH, font, fill, align, 'top'));
  return lines.length;
}
function fmtTime(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function room(c, g) {
  const grad = c.createLinearGradient(0, 0, 0, H);
  if (g.uv && g.screen === 'play') {
    grad.addColorStop(0, '#1c1033'); grad.addColorStop(0.7, '#241239'); grad.addColorStop(1, '#12081f');
  } else {
    grad.addColorStop(0, '#2a1c11'); grad.addColorStop(0.7, '#21150c'); grad.addColorStop(1, '#150d07');
  }
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  // wall panelling
  c.strokeStyle = g.uv && g.screen === 'play' ? 'rgba(150,110,255,0.10)' : 'rgba(216,178,94,0.09)';
  c.lineWidth = 2;
  for (let x = 24; x < W; x += 212) c.strokeRect(x, 64, 188, 340);
  // picture lights: soft cones over each panel (play screens only)
  if (g.screen !== 'play' && g.screen !== 'verdict') return;
  for (const p of [PANEL_L, PANEL_R]) {
    const cx = p.x + p.w / 2;
    const cone = c.createLinearGradient(0, 56, 0, p.y + p.h);
    cone.addColorStop(0, g.uv && g.screen === 'play' ? 'rgba(170,120,255,0.20)' : 'rgba(255,214,140,0.16)');
    cone.addColorStop(1, 'rgba(255,214,140,0)');
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(cx - 60, 56); c.lineTo(cx + 60, 56);
    c.lineTo(p.x + p.w + 16, p.y + p.h); c.lineTo(p.x - 16, p.y + p.h);
    c.closePath(); c.fill();
    c.fillStyle = '#8a6a2f';
    rrect(c, cx - 64, 48, 128, 9, 4); c.fill();
    c.fillStyle = g.uv && g.screen === 'play' ? '#c9a8ff' : '#ffe2a3';
    rrect(c, cx - 58, 54, 116, 3, 2); c.fill();
  }
}

function giltFrame(c, x, y, w, h) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.65)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
  const grad = c.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#a67c2e'); grad.addColorStop(0.25, '#e3c06a');
  grad.addColorStop(0.5, '#8a6224'); grad.addColorStop(0.75, '#d8b25e');
  grad.addColorStop(1, '#7c551e');
  c.fillStyle = grad;
  c.fillRect(x - 13, y - 13, w + 26, h + 26);
  c.restore();
  c.strokeStyle = 'rgba(60,38,8,0.8)'; c.lineWidth = 2;
  c.strokeRect(x - 13, y - 13, w + 26, h + 26);
  c.strokeStyle = 'rgba(255,236,180,0.55)'; c.lineWidth = 1.5;
  c.strokeRect(x - 7, y - 7, w + 14, h + 14);
  c.strokeStyle = '#3a2708'; c.lineWidth = 3;
  c.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
  // corner rosettes
  for (const [cx, cy] of [[x - 13, y - 13], [x + w + 13, y - 13], [x - 13, y + h + 13], [x + w + 13, y + h + 13]]) {
    c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2);
    c.fillStyle = '#e3c06a'; c.fill();
    c.beginPath(); c.arc(cx, cy, 2.6, 0, Math.PI * 2);
    c.fillStyle = '#7c551e'; c.fill();
  }
}

function drawMarkers(c, g, panel) {
  const r = record(g);
  const pulse = 1 + Math.sin(g.now * 3.2) * 0.07;
  for (const d of painting(g).diffs) {
    if (!r.found.has(d.id)) continue;
    const x = panel.x + d.x, y = panel.y + d.y;
    const rad = Math.min(d.r, 37) * pulse;
    c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2);
    c.strokeStyle = d.uv ? '#d9c2ff' : GOLD; c.lineWidth = 3.4; c.stroke();
    c.beginPath(); c.arc(x, y, rad + 5, 0, Math.PI * 2);
    c.strokeStyle = d.uv ? 'rgba(190,150,255,0.45)' : 'rgba(216,178,94,0.45)';
    c.lineWidth = 1.8; c.stroke();
    // tick badge at the ring's shoulder
    const bx = x + rad * 0.72, by = y - rad * 0.72;
    c.beginPath(); c.arc(bx, by, 9, 0, Math.PI * 2);
    c.fillStyle = d.uv ? '#7c4dff' : '#8a6224'; c.fill();
    c.strokeStyle = CREAM; c.lineWidth = 1.6; c.stroke();
    c.beginPath();
    c.moveTo(bx - 4, by); c.lineTo(bx - 1, by + 3.4); c.lineTo(bx + 4.4, by - 3.6);
    c.strokeStyle = '#fff8e6'; c.lineWidth = 2.2; c.lineCap = 'round'; c.stroke();
  }
  if (g.hintId) {
    const d = painting(g).diffs.find((e) => e.id === g.hintId);
    if (d) {
      const x = panel.x + d.x, y = panel.y + d.y;
      const rad = (Math.min(d.r, 40) + 10) * (1 + Math.sin(g.now * 6) * 0.16);
      c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2);
      c.strokeStyle = '#ffe9a3'; c.lineWidth = 3;
      c.setLineDash([7, 6]); c.stroke(); c.setLineDash([]);
    }
  }
}

function drawCracks(c, g, panel, side) {
  for (const crack of record(g).cracks) {
    if (crack.side !== side) continue;
    const rand = rng(crack.seed);
    const x = panel.x + crack.x, y = panel.y + crack.y;
    for (let arm = 0; arm < 7; arm++) {
      let px = x, py = y;
      let ang = (arm / 7) * Math.PI * 2 + rand() * 0.7;
      const segs = 3 + Math.floor(rand() * 2);
      c.beginPath(); c.moveTo(px, py);
      for (let s = 0; s < segs; s++) {
        const len = 6 + rand() * 9;
        ang += (rand() - 0.5) * 0.9;
        px += Math.cos(ang) * len; py += Math.sin(ang) * len;
        c.lineTo(px, py);
      }
      c.strokeStyle = 'rgba(20,12,6,0.85)'; c.lineWidth = 2.4; c.stroke();
      c.strokeStyle = 'rgba(255,244,214,0.75)'; c.lineWidth = 1.1; c.stroke();
    }
    c.beginPath(); c.arc(x, y, 3.4, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,244,214,0.9)'; c.fill();
  }
}

function labelPlate(c, cx, y, line1, line2, accent) {
  const w = 300, h = 30;
  c.fillStyle = 'rgba(24,16,9,0.92)';
  rrect(c, cx - w / 2, y, w, h, 4); c.fill();
  c.strokeStyle = accent; c.lineWidth = 1.4;
  rrect(c, cx - w / 2, y, w, h, 4); c.stroke();
  text(c, line1, cx, y + 10, '700 13px Georgia, serif', CREAM, 'center');
  text(c, line2, cx, y + 23, 'italic 11px Georgia, serif', MUTED, 'center');
}

function drawPanel(c, g, panel, copy, side) {
  const p = painting(g);
  const blinkShowsOriginal = copy && g.blinkHeld && Math.floor(g.blinkPhase / 0.42) % 2 === 1;
  const img = panelCanvas(p, copy && !blinkShowsOriginal, g.uv);
  giltFrame(c, panel.x, panel.y, panel.w, panel.h);
  c.drawImage(img, panel.x, panel.y);
  if (blinkShowsOriginal) {
    c.fillStyle = 'rgba(255,240,200,0.10)';
    c.fillRect(panel.x, panel.y, panel.w, panel.h);
    text(c, 'ORIGINAL — blink', panel.x + panel.w / 2, panel.y + 20, '700 15px Georgia, serif', '#ffe9a3', 'center');
  }
  drawMarkers(c, g, panel);
  drawCracks(c, g, panel, side);
  const cx = panel.x + panel.w / 2;
  if (copy) labelPlate(c, cx, panel.y + panel.h + 7, 'SUSPECT COPY', 'seized 2026 · do not touch the varnish', '#c4655c');
  else labelPlate(c, cx, panel.y + panel.h + 7, `ORIGINAL, ${p.year}`, p.artist, GOLD);
}

function drawButtons(c, g) {
  for (const b of getButtons(g)) {
    const hover = g.mouse.inside && g.mouse.x >= b.x && g.mouse.x <= b.x + b.w && g.mouse.y >= b.y && g.mouse.y <= b.y + b.h;
    c.fillStyle = b.active ? (b.id === 'uv' ? '#4a2a8f' : '#6e5322') : hover ? '#3d2c18' : 'rgba(30,20,11,0.94)';
    rrect(c, b.x, b.y, b.w, b.h, 7); c.fill();
    c.strokeStyle = b.active ? '#e8cc7e' : 'rgba(216,178,94,0.55)';
    c.lineWidth = b.active ? 2.2 : 1.4;
    rrect(c, b.x, b.y, b.w, b.h, 7); c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 - 7, '700 14px Georgia, serif', CREAM, 'center');
    text(c, b.key, b.x + b.w / 2, b.y + b.h / 2 + 11, '11px Georgia, serif', MUTED, 'center');
  }
}

function drawTell(c, g) {
  const col = g.tellKind === 'good' ? '#ffe9a3' : g.tellKind === 'bad' ? '#f0a49a' : g.tellKind === 'hint' ? '#c9e8b8' : CREAM;
  c.fillStyle = 'rgba(18,11,6,0.88)';
  rrect(c, 36, 434, 800, 40, 7); c.fill();
  c.strokeStyle = 'rgba(216,178,94,0.4)'; c.lineWidth = 1.2;
  rrect(c, 36, 434, 800, 40, 7); c.stroke();
  wrap(c, g.tell, 52, 441, 768, 16, 'italic 15.5px Georgia, serif', col);
}

function drawHUD(c, g) {
  const p = painting(g), r = record(g);
  text(c, "THE FORGER'S TELL", 36, 20, '700 19px Georgia, serif', GOLD);
  text(c, `“${p.title}”`, 36, 42, 'italic 14px Georgia, serif', MUTED);
  // varnish crack pips
  text(c, 'Varnish', 212, 42, '12px Georgia, serif', MUTED);
  for (let i = 0; i < 3; i++) {
    const x = 262 + i * 20, y = 42;
    c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2);
    c.fillStyle = i < r.crackCount ? '#a63a2e' : 'rgba(216,178,94,0.18)';
    c.fill();
    c.strokeStyle = i < r.crackCount ? '#f0a49a' : 'rgba(216,178,94,0.6)';
    c.lineWidth = 1.4; c.stroke();
    if (i < r.crackCount) {
      c.beginPath();
      c.moveTo(x - 3.6, y - 3.6); c.lineTo(x + 3.6, y + 3.6);
      c.moveTo(x + 3.6, y - 3.6); c.lineTo(x - 3.6, y + 3.6);
      c.strokeStyle = '#ffe2da'; c.lineWidth = 1.8; c.stroke();
    }
  }
  // the counter, big and unmissable
  const left = remaining(g);
  text(c, `Differences remaining: ${left}`, W / 2, 24, '700 30px Georgia, serif', g.uv ? '#d9c2ff' : CREAM, 'center');
  for (let i = 0; i < 8; i++) {
    const d = p.diffs[i];
    const x = W / 2 - 84 + i * 24, y = 51;
    c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2);
    if (r.found.has(d.id)) { c.fillStyle = d.uv ? '#9a6bff' : GOLD; c.fill(); }
    c.strokeStyle = d.uv ? '#b79aff' : 'rgba(216,178,94,0.75)';
    c.lineWidth = 1.8; c.stroke();
    if (d.uv) text(c, 'UV', x, y + 0.5, '700 6.5px Georgia, serif', r.found.has(d.id) ? '#1c1033' : '#b79aff', 'center');
  }
  text(c, `Score ${g.score}`, 1244, 20, '700 20px Georgia, serif', CREAM, 'right');
  const streak = g.streak > 1 ? ` · streak ×${g.streak}` : '';
  text(c, `${fmtTime(r.time)}${streak}${g.muted ? ' · muted (M)' : ''}`, 1244, 42, '14px Georgia, serif', MUTED, 'right');
}

function drawLoupe(c, g) {
  if (!g.loupe || !g.mouse.inside) return;
  for (const [panel, copy] of [[PANEL_L, false], [PANEL_R, true]]) {
    const lx = g.mouse.x - panel.x, ly = g.mouse.y - panel.y;
    if (lx < 0 || ly < 0 || lx > PW || ly > PH) continue;
    const R = 96, src = R; // 2x zoom: 96px of painting fills 192px of glass
    const blinkOriginal = copy && g.blinkHeld && Math.floor(g.blinkPhase / 0.42) % 2 === 1;
    const img = panelCanvas(painting(g), copy && !blinkOriginal, g.uv);
    c.save();
    c.beginPath(); c.arc(g.mouse.x, g.mouse.y, R, 0, Math.PI * 2); c.clip();
    c.drawImage(img, lx - src / 2, ly - src / 2, src, src,
      g.mouse.x - R, g.mouse.y - R, R * 2, R * 2);
    const sheen = c.createLinearGradient(g.mouse.x - R, g.mouse.y - R, g.mouse.x + R, g.mouse.y + R);
    sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
    c.fillStyle = sheen;
    c.fillRect(g.mouse.x - R, g.mouse.y - R, R * 2, R * 2);
    c.restore();
    c.beginPath(); c.arc(g.mouse.x, g.mouse.y, R, 0, Math.PI * 2);
    c.strokeStyle = '#8a6224'; c.lineWidth = 9; c.stroke();
    c.beginPath(); c.arc(g.mouse.x, g.mouse.y, R + 4, 0, Math.PI * 2);
    c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
    const hx = g.mouse.x + R * 0.72, hy = g.mouse.y + R * 0.72;
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 44, hy + 44);
    c.strokeStyle = '#4a2f18'; c.lineWidth = 15; c.lineCap = 'round'; c.stroke();
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 44, hy + 44);
    c.strokeStyle = '#6e4a26'; c.lineWidth = 8; c.stroke();
    return;
  }
}

function drawFloatPoints(c, g) {
  const f = g.lastFind;
  if (!f) return;
  const age = g.now - f.t;
  if (age > 1.6) return;
  const panel = f.side === 'L' ? PANEL_L : PANEL_R;
  const x = panel.x + f.x, y = panel.y + f.y - 34 - age * 26;
  c.globalAlpha = Math.max(0, 1 - age / 1.6);
  text(c, `+${f.points}`, x, y, '700 24px Georgia, serif', '#ffe9a3', 'center');
  c.globalAlpha = 1;
}

function drawGallery(c, g) {
  text(c, "THE FORGER'S TELL", W / 2, 52, '700 46px Georgia, serif', GOLD, 'center');
  text(c, '3 paintings · 24 differences · 6 only ultraviolet light can see', W / 2, 88, 'italic 19px Georgia, serif', CREAM, 'center');
  text(c, 'You are the museum authenticator. Original left, suspect copy right — click every tell.', W / 2, 114, '15px Georgia, serif', MUTED, 'center');
  PAINTINGS.forEach((p, i) => {
    const card = CARDS[i];
    const r = g.records[i];
    const hover = g.mouse.inside && g.mouse.x >= card.x && g.mouse.x <= card.x + card.w && g.mouse.y >= card.y && g.mouse.y <= card.y + card.h;
    const lift = hover ? -4 : 0;
    giltFrame(c, card.x + 16, card.y + 14 + lift, 352, 201);
    c.drawImage(panelCanvas(p, false, false), card.x + 16, card.y + 14 + lift, 352, 201);
    text(c, p.title, card.x + card.w / 2, card.y + 240 + lift, '700 17px Georgia, serif', CREAM, 'center');
    const status = r.done
      ? `FORGED — all 8 tells documented · ${fmtTime(r.time)}`
      : r.found.size
        ? `${r.found.size} of 8 tells found · ${8 - r.found.size} remaining`
        : '8 differences · 2 hidden in the underdrawing';
    text(c, status, card.x + card.w / 2, card.y + 259 + lift, '13px Georgia, serif', r.done ? '#a8d89a' : MUTED, 'center');
    if (r.done) {
      c.save();
      c.translate(card.x + card.w / 2, card.y + 112 + lift); c.rotate(-0.16);
      c.strokeStyle = 'rgba(196,60,44,0.92)'; c.lineWidth = 4;
      rrect(c, -104, -27, 208, 54, 6); c.stroke();
      text(c, 'FORGED', 0, 2, '700 36px Georgia, serif', 'rgba(216,76,56,0.95)', 'center');
      c.restore();
    }
    text(c, `${i + 1}`, card.x + 16, card.y + 14 + lift, '700 15px Georgia, serif', GOLD, 'center');
  });
  const t = totals(g);
  const foot = t.found === 24
    ? `Commission complete — score ${g.score} · accuracy ${t.accuracy}% · ${fmtTime(t.time)}`
    : `Click a painting (or press 1–3) · U ultraviolet lamp · L loupe · hold Space blink-compare · H hint · M mute${g.score ? ` · score ${g.score}` : ''}`;
  text(c, foot, W / 2, 428, '15px Georgia, serif', MUTED, 'center');
  drawButtons(c, g);
}

function drawVerdict(c, g) {
  drawPlayScene(c, g);
  c.fillStyle = 'rgba(10,6,3,0.72)';
  c.fillRect(0, 0, W, H);
  const p = painting(g), r = record(g);
  c.fillStyle = '#f0e4c8';
  rrect(c, 390, 66, 500, 348, 8); c.fill();
  c.strokeStyle = '#8a6224'; c.lineWidth = 3;
  rrect(c, 390, 66, 500, 348, 8); c.stroke();
  text(c, 'AUTHENTICATION REPORT', 640, 98, '700 15px Georgia, serif', '#7c5c22', 'center');
  text(c, `“${p.title}”`, 640, 128, 'italic 700 25px Georgia, serif', '#33241a', 'center');
  text(c, p.artist, 640, 152, '14px Georgia, serif', '#6e5a40', 'center');
  // the stamp slams in over the first half second
  const t = Math.min(1, g.stampT / 0.45);
  const scale = 2.2 - 1.2 * (1 - Math.pow(1 - t, 3));
  c.save();
  c.translate(640, 216); c.rotate(-0.13); c.scale(scale, scale);
  c.globalAlpha = 0.35 + 0.65 * t;
  c.strokeStyle = '#b03024'; c.lineWidth = 5;
  rrect(c, -128, -36, 256, 72, 8); c.stroke();
  c.lineWidth = 1.8; rrect(c, -118, -27, 236, 54, 5); c.stroke();
  text(c, 'FORGED', 0, 3, '700 48px Georgia, serif', '#b03024', 'center');
  c.restore();
  const acc = r.clicks ? Math.round(((r.clicks - r.wrong) / r.clicks) * 100) : 100;
  const lines = [
    `8 of 8 tells documented in ${fmtTime(r.time)}${r.bonus ? ` · speed bonus +${r.bonus}` : ''}`,
    `Accuracy ${acc}% · hints ${r.hints} · varnish cracks ${r.wrong}${r.withdrawn ? ` · withdrawn ×${r.withdrawn}` : ''}`,
    `Running score ${g.score} · best streak ×${Math.max(g.bestStreak, 1)}`,
  ];
  lines.forEach((l, i) => text(c, l, 640, 282 + i * 24, '16px Georgia, serif', '#4a3826', 'center'));
  drawButtons(c, g);
}

function drawReport(c, g) {
  text(c, 'FINAL REPORT', W / 2, 48, '700 20px Georgia, serif', GOLD, 'center');
  text(c, 'Three forgeries, exposed', W / 2, 86, 'italic 700 34px Georgia, serif', CREAM, 'center');
  const t = totals(g);
  // report card
  c.fillStyle = 'rgba(24,16,9,0.94)';
  rrect(c, 330, 118, 620, 262, 10); c.fill();
  c.strokeStyle = 'rgba(216,178,94,0.6)'; c.lineWidth = 2;
  rrect(c, 330, 118, 620, 262, 10); c.stroke();
  PAINTINGS.forEach((p, i) => {
    const r = g.records[i];
    const y = 152 + i * 52;
    text(c, p.title, 366, y, '700 17px Georgia, serif', CREAM);
    text(c, r.done ? 'FORGED' : `${r.found.size}/8`, 914, y, '700 16px Georgia, serif', r.done ? '#e0785e' : MUTED, 'right');
    text(c, `${fmtTime(r.time)} · accuracy ${r.clicks ? Math.round(((r.clicks - r.wrong) / r.clicks) * 100) : 100}% · hints ${r.hints} · cracks ${r.wrong}`, 366, y + 22, '13.5px Georgia, serif', MUTED);
    if (i < 2) { c.strokeStyle = 'rgba(216,178,94,0.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(366, y + 36); c.lineTo(914, y + 36); c.stroke(); }
  });
  text(c, `Score ${g.score} · accuracy ${t.accuracy}% · total time ${fmtTime(t.time)} · best streak ×${Math.max(g.bestStreak, 1)}`, 640, 326, '16px Georgia, serif', CREAM, 'center');
  text(c, `Rank: ${rankFor(g.score)}`, 640, 356, '700 24px Georgia, serif', GOLD, 'center');
  drawButtons(c, g);
}

function drawPlayScene(c, g) {
  drawHUD(c, g);
  drawPanel(c, g, PANEL_L, false, 'L');
  drawPanel(c, g, PANEL_R, true, 'R');
  // VS seal in the gap
  const cx = 640, cy = 230;
  c.beginPath(); c.arc(cx, cy, 27, 0, Math.PI * 2);
  c.fillStyle = g.uv ? '#3a1c70' : '#33241a'; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2.4; c.stroke();
  text(c, 'vs', cx, cy + 1, 'italic 700 21px Georgia, serif', GOLD, 'center');
  if (g.now < g.withdrawnUntil) {
    c.fillStyle = 'rgba(60,10,6,0.45)';
    c.fillRect(0, 60, W, 360);
    text(c, 'PAINTING WITHDRAWN', 640, 218, '700 40px Georgia, serif', '#f0a49a', 'center');
    text(c, 'three cracks in the varnish — the scene restarts', 640, 252, 'italic 17px Georgia, serif', CREAM, 'center');
  }
  drawTell(c, g);
  drawButtons(c, g);
  drawFloatPoints(c, g);
  drawLoupe(c, g);
}

export function draw(c, g) {
  room(c, g);
  if (g.screen === 'gallery') drawGallery(c, g);
  else if (g.screen === 'report') drawReport(c, g);
  else if (g.screen === 'verdict') drawVerdict(c, g);
  else drawPlayScene(c, g);
}
