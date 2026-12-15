// Three original procedural paintings, drawn from parameters. Each painting is
// painted twice from the same code: once as the original (no variants) and once
// as the suspect copy (a set of variant ids switched on). A difference is a
// variant; two of the eight per painting are UV-only and live purely in the
// underdrawing layer, invisible until the ultraviolet lamp is lit.
//
// Local painting space is always 560 x 320. Difference coordinates live here.

export const PW = 560;
export const PH = 320;

export const PAINTINGS = [
  {
    id: 'lemons',
    title: 'Still Life with Lemons',
    artist: 'attrib. P. van der Meer, 1643',
    year: '1643',
    par: 150,
    diffs: [
      { id: 'lemon', x: 438, y: 250, r: 38, tell: 'The forger painted five lemons. The original has four — and a shadow for the fifth.' },
      { id: 'candle', x: 512, y: 116, r: 36, tell: 'The candle is unlit in the copy, yet its wax still drips as if it burned all evening.' },
      { id: 'vase', x: 232, y: 210, r: 40, tell: 'Delft blue, the forger decided, was not blue enough. He added a crimson band no kiln ever fired.' },
      { id: 'grapes', x: 356, y: 198, r: 40, tell: 'Green grapes where the original ripened purple. He copied the bunch, not the season.' },
      { id: 'window', x: 104, y: 102, r: 42, tell: 'A bird sits in the window of the copy. The original window is shut, and the bird knows it.' },
      { id: 'bread', x: 142, y: 270, r: 42, tell: 'One slice too many. The forger cut the loaf, then forgot he had already cut it.' },
      { id: 'uv-skull', x: 398, y: 122, r: 54, uv: true, tell: 'UV: the master sketched a skull beneath the lemons, then painted over death. The copy has nothing underneath.' },
      { id: 'uv-sign', x: 498, y: 290, r: 42, uv: true, tell: 'UV: a hidden signature glows through the varnish — signed in a pigment invented in 1912.' },
    ],
  },
  {
    id: 'windmill',
    title: 'Windmill at Dusk',
    artist: 'attrib. J. Ruysdael school, 1671',
    year: '1671',
    par: 150,
    diffs: [
      { id: 'millwindow', x: 302, y: 196, r: 36, tell: 'A lit window in the mill tower. The miller in the original had gone to bed hours before dusk.' },
      { id: 'sail', x: 438, y: 258, r: 42, tell: 'The boat flies a scarlet sail. On this canal, in 1671, sails were canvas — and canvas was never scarlet.' },
      { id: 'tulip', x: 118, y: 296, r: 42, tell: 'One white tulip stands in a row of red. A white bulb that year cost more than the windmill.' },
      { id: 'birds', x: 472, y: 66, r: 42, tell: 'Five birds cross the copy. The original sent four home before dark.' },
      { id: 'smoke', x: 104, y: 176, r: 42, tell: 'No smoke rises from the cottage chimney, though its windows glow with supper.' },
      { id: 'reflection', x: 300, y: 286, r: 46, tell: 'The canal forgets the sails. The copy reflects the tower but not the turning cross above it.' },
      { id: 'uv-mill', x: 128, y: 108, r: 58, uv: true, tell: 'UV: a second windmill was sketched, then abandoned under the sky. The forger never knew it was there.' },
      { id: 'uv-moon', x: 486, y: 128, r: 44, uv: true, tell: 'UV: a crescent moon glows in the copy where the master left only sky. Modern white, betraying itself.' },
    ],
  },
  {
    id: 'lady',
    title: 'Lady with a Feathered Hat',
    artist: 'attrib. studio of A. Verhoeven, 1658',
    year: '1658',
    par: 165,
    diffs: [
      { id: 'feather', x: 368, y: 66, r: 44, tell: 'The great feather is crimson in the copy. The original plume is white — dyed feathers were a stage trick, not portraiture.' },
      { id: 'earring', x: 224, y: 196, r: 34, tell: 'Her pearl earring is gone. The forger painted the ear, then lost his nerve at the pearl.' },
      { id: 'pendant', x: 280, y: 272, r: 38, tell: 'A sapphire hangs where a pearl should. The sitter owned one jewel, and the whole town knew which.' },
      { id: 'jewel', x: 280, y: 104, r: 36, tell: 'A gold brooch pins the hat band in the copy. The original hat is held by ribbon and confidence.' },
      { id: 'curtain', x: 84, y: 150, r: 46, tell: 'The curtain turns teal where it should fall in shadowed crimson. Cheap pigment, cheaper eye.' },
      { id: 'flowers', x: 472, y: 226, r: 44, tell: 'Roses bloom in the vase behind her. The original holds tulips, painted in the one week they lasted.' },
      { id: 'uv-face', x: 132, y: 232, r: 56, uv: true, tell: 'UV: another face turns in profile beneath the curtain — the first sitting, painted over. The copy is blank there.' },
      { id: 'uv-initials', x: 492, y: 292, r: 42, uv: true, tell: 'UV: the forger initialled his work in modern zinc white. Vanity, glowing violet.' },
    ],
  },
];

// ---- small drawing helpers (all in local 560x320 space) ----

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function circ(c, x, y, r, fill) { ell(c, x, y, r, r, fill); }
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function curve(c, pts, stroke, w = 2) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i + 1 < pts.length; i += 2) c.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function vgrad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
// Deterministic brush grain: identical on original and copy, so it never
// masquerades as a difference. Seeded per painting.
function grain(c, seed, n, alpha) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * PW, y = r() * PH, len = 4 + r() * 14, a = r() * Math.PI;
    c.strokeStyle = r() > 0.5 ? `rgba(255,240,210,${alpha})` : `rgba(10,5,0,${alpha})`;
    c.lineWidth = 1 + r() * 1.6;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.3); c.stroke();
  }
  const v = c.createRadialGradient(PW / 2, PH / 2, PH * 0.42, PW / 2, PH / 2, PW * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,4,0,0.42)');
  c.fillStyle = v; c.fillRect(0, 0, PW, PH);
}
function shadow(c, x, y, rx, ry) { ell(c, x, y, rx, ry, 'rgba(0,0,0,0.38)'); }

// ---- 1. Still Life with Lemons ----
function lemon(c, x, y, r, rot) {
  ell(c, x, y, r * 1.18, r * 0.92, '#d9a51f', rot);
  ell(c, x - r * 0.28, y - r * 0.34, r * 0.72, r * 0.5, '#f2c94c', rot);
  ell(c, x - r * 0.42, y - r * 0.46, r * 0.3, r * 0.18, '#ffe9a3', rot);
  circ(c, x + Math.cos(rot) * r * 1.14, y + Math.sin(rot) * r * 0.9, r * 0.2, '#b9821a');
  const r2 = rng(Math.floor(x * 7 + y));
  c.fillStyle = 'rgba(146,98,10,0.5)';
  for (let i = 0; i < 14; i++) circ(c, x + (r2() - 0.5) * r * 1.7, y + (r2() - 0.5) * r * 1.2, 1.3, 'rgba(146,98,10,0.45)');
}
function grapes(c, x, y, green) {
  curve(c, [[x, y - 46], [x + 4, y - 30], [x, y - 16]], '#4a3517', 4);
  ell(c, x + 26, y - 38, 26, 13, green ? '#5d7d2e' : '#4c6b2a', -0.5);
  ell(c, x - 24, y - 34, 22, 11, '#55752c', 0.5);
  const rows = [3, 4, 4, 3, 2, 1];
  rows.forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      const gx = x + (i - (n - 1) / 2) * 21 + (row % 2) * 4;
      const gy = y - 14 + row * 18;
      circ(c, gx, gy, 11.5, green ? '#9dbb4e' : '#4b2a63');
      circ(c, gx - 3.5, gy - 4, 4.4, green ? '#cfe08a' : '#7d559e');
      circ(c, gx - 4.5, gy - 5.5, 1.8, 'rgba(255,255,255,0.75)');
    }
  });
}
function tulip(c, x, y, col, lean) {
  curve(c, [[x, y + 78], [x + lean * 0.4, y + 40], [x + lean, y + 8]], '#3f6128', 4);
  ell(c, x - 12, y + 52, 16, 6, '#4c7030', -0.7);
  const tx = x + lean;
  poly(c, [[tx - 13, y + 12], [tx - 15, y - 14], [tx - 6, y - 2], [tx, y - 20], [tx + 6, y - 2], [tx + 15, y - 14], [tx + 13, y + 12], [tx, y + 20]], col);
  ell(c, tx, y + 2, 6, 14, 'rgba(255,255,255,0.22)');
}
function paintLemons(c, v) {
  vgrad(c, 0, 0, PW, PH, [[0, '#2b1d12'], [0.62, '#3a2817'], [1, '#241609']]);
  // arched window, left
  glow(c, 104, 110, 150, 'rgba(255,196,110,0.20)');
  c.save();
  c.beginPath();
  c.moveTo(48, 212); c.lineTo(48, 92); c.quadraticCurveTo(48, 34, 104, 34);
  c.quadraticCurveTo(160, 34, 160, 92); c.lineTo(160, 212); c.closePath(); c.clip();
  vgrad(c, 48, 34, 112, 178, [[0, '#c8d6cf'], [0.55, '#93a894'], [1, '#5f7263']]);
  circ(c, 128, 66, 17, 'rgba(255,244,200,0.9)');
  poly(c, [[48, 212], [86, 150], [118, 178], [142, 146], [160, 170], [160, 212]], '#44584a');
  if (v.has('window')) { // the intruding bird on the sill
    ell(c, 104, 106, 15, 10, '#26303a', -0.25);
    circ(c, 118, 96, 7.5, '#26303a');
    poly(c, [[124, 94], [136, 97], [124, 101]], '#d98a2b');
    poly(c, [[90, 110], [72, 122], [92, 118]], '#1a222b');
    circ(c, 120, 94, 1.8, '#f5e9c8');
    line(c, 102, 116, 102, 126, '#26303a', 2); line(c, 110, 116, 110, 126, '#26303a', 2);
  }
  c.restore();
  c.strokeStyle = '#170e06'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(48, 212); c.lineTo(48, 92); c.quadraticCurveTo(48, 34, 104, 34);
  c.quadraticCurveTo(160, 34, 160, 92); c.lineTo(160, 212); c.stroke();
  line(c, 104, 38, 104, 212, '#170e06', 5); line(c, 50, 128, 158, 128, '#170e06', 5);
  // table + cloth
  poly(c, [[0, 320], [0, 252], [560, 236], [560, 320]], '#4a2f18');
  poly(c, [[30, 320], [66, 254], [500, 242], [536, 320]], '#7a2e26');
  poly(c, [[66, 254], [500, 242], [514, 268], [52, 282]], '#8f3a2f');
  for (let x = 70; x < 520; x += 26) line(c, x, 306, x + 4, 320, '#c8a24a', 2.5);
  // Delft vase with tulips
  shadow(c, 232, 262, 62, 12);
  tulip(c, 206, 96, '#c23b4e', -16); tulip(c, 232, 82, '#e8e2d2', 0); tulip(c, 258, 96, '#d97b2f', 16);
  poly(c, [[214, 150], [250, 150], [262, 196], [252, 254], [212, 254], [202, 196]], '#e9e4d4');
  ell(c, 232, 150, 19, 6, '#d8d0ba');
  poly(c, [[206, 190], [258, 190], [254, 222], [210, 222]], v.has('vase') ? '#a62b3a' : '#2c4f8f');
  for (let i = 0; i < 5; i++) {
    const fx = 214 + i * 9.5;
    circ(c, fx, 206, 3.4, '#f2ead2');
    circ(c, fx, 198, 2.2, '#f2ead2'); circ(c, fx, 214, 2.2, '#f2ead2');
  }
  curve(c, [[214, 162], [232, 174], [250, 162]], '#2c4f8f', 3);
  curve(c, [[212, 238], [232, 248], [252, 238]], '#2c4f8f', 3);
  ell(c, 218, 200, 7, 42, 'rgba(255,255,255,0.35)');
  // bread loaf + slices
  shadow(c, 140, 288, 74, 11);
  ell(c, 128, 262, 58, 27, '#a96a2e');
  ell(c, 122, 252, 48, 19, '#c9853e');
  for (let i = 0; i < 4; i++) curve(c, [[92 + i * 24, 244], [104 + i * 24, 236], [116 + i * 24, 244]], '#7c4c1d', 3.5);
  const slices = v.has('bread') ? 3 : 2;
  for (let i = 0; i < slices; i++) {
    const sx = 178 + i * 17, sy = 272 - i * 4;
    ell(c, sx, sy, 15, 20, '#8a5424', 0.28);
    ell(c, sx - 2, sy - 1, 11, 16, '#e8c88f', 0.28);
  }
  // knife (same in both — a decoy)
  poly(c, [[262, 300], [322, 288], [330, 294], [276, 308], [264, 306]], '#c9ccd2');
  poly(c, [[262, 300], [322, 288], [326, 292], [272, 304]], '#eef0f4');
  poly(c, [[322, 288], [352, 282], [356, 292], [330, 296]], '#5a3a1e');
  circ(c, 338, 289, 2.4, '#d8b25e'); circ(c, 348, 287, 2.4, '#d8b25e');
  // grapes + lemon bowl
  shadow(c, 398, 272, 96, 13);
  grapes(c, 356, 196, v.has('grapes'));
  ell(c, 424, 262, 74, 17, '#31456e');
  ell(c, 424, 256, 74, 16, '#42598c');
  lemon(c, 386, 240, 21, 0.3); lemon(c, 424, 232, 23, -0.15); lemon(c, 460, 242, 20, 0.55);
  ell(c, 398, 226, 17, 7, '#4c7030', -0.6); ell(c, 452, 224, 16, 7, '#55752c', 0.5);
  lemon(c, 406, 254, 19, 0.9);
  if (v.has('lemon')) lemon(c, 442, 256, 18, 1.25);
  ell(c, 424, 264, 66, 12, 'rgba(20,30,58,0.55)');
  // candle in brass holder
  shadow(c, 512, 268, 30, 8);
  rect(c, 503, 150, 18, 104, '#e6dcc2');
  rect(c, 503, 150, 6, 104, '#f4ecd6');
  ell(c, 512, 168, 4, 16, '#d8cba6'); ell(c, 518, 190, 3.4, 12, '#d8cba6');
  poly(c, [[492, 266], [532, 266], [522, 252], [502, 252]], '#9a742f');
  ell(c, 512, 267, 22, 5, '#7c5c22');
  if (!v.has('candle')) {
    glow(c, 512, 126, 58, 'rgba(255,176,66,0.42)');
    ell(c, 512, 128, 8.5, 19, '#f59b23');
    ell(c, 512, 133, 4.6, 12, '#ffd970');
    ell(c, 512, 140, 2.2, 6, '#fff6d8');
  } else {
    curve(c, [[512, 150], [514, 140], [510, 132]], '#3a3128', 2.5);
    ell(c, 511, 128, 5, 8, 'rgba(160,160,160,0.35)');
  }
  grain(c, 1643, 260, 0.05);
}

// ---- 2. Windmill at Dusk ----
function bird(c, x, y, s) {
  curve(c, [[x - 13 * s, y], [x - 5 * s, y - 7 * s], [x, y]], '#241a20', 2.6 * s);
  curve(c, [[x, y], [x + 5 * s, y - 7 * s], [x + 13 * s, y]], '#241a20', 2.6 * s);
}
function sailBlade(c, hx, hy, ang, len) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const px = -dy, py = dx;
  line(c, hx, hy, hx + dx * len, hy + dy * len, '#3a2a1c', 5);
  poly(c, [
    [hx + dx * len * 0.24, hy + dy * len * 0.24],
    [hx + dx * len * 0.98 + px * 17, hy + dy * len * 0.98 + py * 17],
    [hx + dx * len * 0.98, hy + dy * len * 0.98],
    [hx + dx * len * 0.24 + px * 17, hy + dy * len * 0.24 + py * 17],
  ], 'rgba(238,226,196,0.92)');
  for (let i = 1; i <= 3; i++) {
    const t = 0.24 + i * 0.185;
    line(c, hx + dx * len * t, hy + dy * len * t,
      hx + dx * len * t + px * 17, hy + dy * len * t + py * 17, 'rgba(90,64,38,0.65)', 2);
  }
}
function paintWindmill(c, v) {
  vgrad(c, 0, 0, PW, 216, [[0, '#3b2c4e'], [0.45, '#8a4a52'], [0.78, '#d97e4a'], [1, '#f2b25c']]);
  circ(c, 96, 178, 30, '#ffd98a');
  glow(c, 96, 178, 92, 'rgba(255,170,80,0.4)');
  // dusk clouds
  const cloud = (x, y, w, col) => { ell(c, x, y, w, w * 0.22, col); ell(c, x - w * 0.4, y + 5, w * 0.6, w * 0.16, col); ell(c, x + w * 0.42, y + 4, w * 0.55, w * 0.15, col); };
  cloud(150, 58, 88, 'rgba(74,48,84,0.75)');
  cloud(420, 40, 104, 'rgba(64,42,78,0.8)');
  cloud(300, 96, 70, 'rgba(150,80,80,0.55)');
  cloud(512, 108, 62, 'rgba(120,64,76,0.6)');
  bird(c, 428, 72, 1); bird(c, 458, 56, 0.85); bird(c, 488, 78, 0.95); bird(c, 452, 92, 0.7);
  if (v.has('birds')) bird(c, 516, 50, 0.9);
  // far bank + cottage
  poly(c, [[0, 216], [0, 196], [180, 204], [380, 198], [560, 208], [560, 216]], '#3d4a33');
  rect(c, 66, 188, 76, 34, '#5c4030');
  poly(c, [[58, 190], [104, 164], [150, 190]], '#3c2a20');
  rect(c, 96, 158, 11, 20, '#4a3428');
  if (!v.has('smoke')) {
    ell(c, 104, 146, 8, 6, 'rgba(230,220,215,0.65)');
    ell(c, 112, 132, 11, 8, 'rgba(230,220,215,0.5)');
    ell(c, 124, 116, 15, 10, 'rgba(230,220,215,0.36)');
  }
  rect(c, 78, 198, 13, 14, '#ffd970'); rect(c, 116, 198, 13, 14, '#ffca55');
  line(c, 84, 198, 84, 212, '#5c4030', 2); line(c, 122, 198, 122, 212, '#5c4030', 2);
  rect(c, 98, 200, 12, 22, '#33241a');
  // windmill tower
  shadow(c, 302, 224, 66, 9);
  poly(c, [[268, 224], [282, 118], [322, 118], [338, 224]], '#6e4f36');
  poly(c, [[282, 118], [302, 118], [306, 224], [268, 224]], 'rgba(255,190,120,0.20)');
  for (let y = 140; y < 220; y += 16) line(c, 276 - (y - 140) * 0.09, y, 330 + (y - 140) * 0.09, y, 'rgba(40,24,14,0.35)', 2);
  poly(c, [[274, 120], [302, 92], [330, 120]], '#43301f');
  rect(c, 294, 150, 15, 19, '#2e2118');
  rect(c, 296, 152, 11, 15, '#54402c');
  if (v.has('millwindow')) { rect(c, 294, 188, 16, 20, '#ffd970'); glow(c, 302, 198, 30, 'rgba(255,200,90,0.5)'); line(c, 302, 188, 302, 208, '#6e4f36', 2); }
  else { rect(c, 294, 188, 16, 20, '#241a12'); rect(c, 297, 191, 10, 14, '#3a2c1e'); }
  rect(c, 294, 204, 17, 20, '#33241a');
  // sails (X cross, hub at 302,104)
  const hub = [302, 104];
  for (const a of [-2.35, -0.79, 0.79, 2.35]) sailBlade(c, hub[0], hub[1], a, 96);
  circ(c, hub[0], hub[1], 9, '#2e2118'); circ(c, hub[0], hub[1], 4, '#c8a24a');
  // canal
  vgrad(c, 0, 216, PW, 104, [[0, '#7a5638'], [0.25, '#4c4460'], [1, '#2c2c44']]);
  const r = rng(1671);
  for (let i = 0; i < 90; i++) {
    const x = r() * PW, y = 222 + r() * 92, w = 8 + r() * 34;
    c.fillStyle = r() > 0.45 ? 'rgba(255,180,100,0.20)' : 'rgba(190,200,230,0.14)';
    c.fillRect(x, y, w, 2);
  }
  // mill reflection: tower smear + (in the original) the sail cross
  poly(c, [[282, 220], [322, 220], [334, 300], [272, 300]], 'rgba(60,40,30,0.45)');
  if (!v.has('reflection')) {
    c.save(); c.globalAlpha = 0.20;
    for (const a of [-2.35, -0.79, 0.79, 2.35]) {
      const dx = Math.cos(a) * 74, dy = -Math.sin(a) * 40;
      line(c, 302, 258, 302 + dx, 258 + dy, '#e8dcc0', 5);
    }
    c.restore();
  }
  ell(c, 96, 238, 34, 6, 'rgba(255,205,120,0.5)');
  ell(c, 96, 256, 24, 5, 'rgba(255,205,120,0.35)');
  // boat with sail
  shadow(c, 438, 292, 56, 7);
  poly(c, [[392, 282], [486, 282], [470, 298], [406, 298]], '#43301f');
  rect(c, 392, 278, 94, 6, '#5c4030');
  line(c, 438, 282, 438, 214, '#33241a', 4);
  poly(c, [[442, 218], [442, 276], [480, 276]], v.has('sail') ? '#b03040' : '#efe4c8');
  poly(c, [[434, 226], [434, 276], [404, 276]], v.has('sail') ? '#8f2836' : '#ddd0ae');
  circ(c, 424, 272, 6, '#2e2118'); rect(c, 419, 276, 10, 8, '#31456e');
  // tulip bank, foreground left
  poly(c, [[0, 320], [0, 282], [210, 274], [250, 320]], '#33402a');
  const tulipRow = (y, n, off) => {
    for (let i = 0; i < n; i++) {
      const x = 18 + i * 24 + off;
      line(c, x, y + 16, x, y, '#3f6128', 3);
      const white = v.has('tulip') && Math.abs(x - 118) < 13 && y > 288;
      poly(c, [[x - 6, y + 4], [x - 6, y - 8], [x - 2, y - 3], [x, y - 11], [x + 2, y - 3], [x + 6, y - 8], [x + 6, y + 4], [x, y + 8]], white ? '#f2ead8' : (i % 3 ? '#c23b4e' : '#d97b2f'));
    }
  };
  tulipRow(284, 8, 6); tulipRow(298, 9, 0); tulipRow(312, 8, 10);
  grain(c, 1671, 220, 0.045);
}

// ---- 3. Lady with a Feathered Hat (an original, generic sitter) ----
function feather(c, x, y, len, ang, col, col2) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.32, -len * 0.30, len, -len * 0.06);
  c.quadraticCurveTo(len * 0.4, len * 0.14, 0, 0);
  c.fillStyle = col; c.fill();
  c.strokeStyle = col2; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.12, len * 0.97, -len * 0.06); c.stroke();
  c.lineWidth = 1.3; c.globalAlpha = 0.55;
  for (let i = 1; i <= 7; i++) {
    const t = i / 8, bx = len * t, by = -len * 0.12 * Math.sin(t * Math.PI * 0.7);
    c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - len * 0.05, by - len * 0.13); c.stroke();
    c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - len * 0.04, by + len * 0.09); c.stroke();
  }
  c.restore();
}
function paintLady(c, v) {
  vgrad(c, 0, 0, PW, PH, [[0, '#33241c'], [0.6, '#453023'], [1, '#2a1a10']]);
  glow(c, 280, 150, 210, 'rgba(255,205,140,0.16)');
  // curtain, left, in heavy folds
  const curtainCol = v.has('curtain') ? '#1f5a5e' : '#6e2430';
  const curtainDark = v.has('curtain') ? '#143c40' : '#4c1620';
  for (let i = 0; i < 6; i++) {
    const x = i * 30;
    poly(c, [[x, 0], [x + 30, 0], [x + 22, 320], [x - 8, 320]], i % 2 ? curtainCol : curtainDark);
    ell(c, x + 15, 150, 6, 150, 'rgba(255,220,190,0.07)');
  }
  poly(c, [[0, 0], [196, 0], [150, 44], [0, 30]], curtainDark);
  for (let x = 8; x < 150; x += 18) { line(c, x, 34, x, 48, '#c8a24a', 2.5); circ(c, x, 52, 3, '#c8a24a'); }
  curve(c, [[150, 44], [138, 150], [152, 320]], 'rgba(0,0,0,0.4)', 5);
  // backdrop panel + vase of flowers, right
  rect(c, 408, 36, 118, 196, 'rgba(20,12,8,0.35)');
  c.strokeStyle = 'rgba(200,162,74,0.5)'; c.lineWidth = 3; c.strokeRect(408, 36, 118, 196);
  shadow(c, 472, 262, 34, 7);
  poly(c, [[456, 214], [488, 214], [482, 260], [462, 260]], '#31456e');
  ell(c, 472, 214, 17, 5, '#42598c');
  const bloom = (x, y, col, col2) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ell(c, x + Math.cos(a) * 8, y + Math.sin(a) * 8, 7.5, 5.5, col, a);
    }
    circ(c, x, y, 5, col2);
  };
  line(c, 472, 214, 448, 182, '#3f6128', 3); line(c, 472, 214, 472, 168, '#3f6128', 3); line(c, 472, 214, 496, 184, '#3f6128', 3);
  ell(c, 452, 200, 13, 6, '#4c7030', -0.6); ell(c, 492, 202, 13, 6, '#4c7030', 0.6);
  if (v.has('flowers')) { bloom(448, 176, '#c23b5e', '#7c1e38'); bloom(472, 160, '#d94f70', '#8f2440'); bloom(496, 178, '#c23b5e', '#7c1e38'); }
  else { tulip(c, 436, 178, '#c23b4e', -8); tulip(c, 472, 164, '#e8c84c', 0); tulip(c, 496, 180, '#c23b4e', 8); }
  rect(c, 420, 262, 104, 8, '#3a2817');
  // dress + shoulders
  poly(c, [[168, 320], [196, 252], [236, 228], [324, 228], [366, 254], [394, 320]], '#27354f');
  poly(c, [[196, 252], [236, 228], [280, 320], [212, 320]], 'rgba(255,255,255,0.06)');
  // lace collar
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.12 + i * 0.095);
    ell(c, 280 + Math.cos(a) * 58, 238 + Math.sin(a) * 26, 13, 9, '#ece2cc', a);
  }
  ell(c, 280, 242, 46, 20, '#f4ecd8');
  // neck + face (stylised, serene, three-quarter)
  rect(c, 264, 196, 32, 40, '#dcae86');
  ell(c, 280, 232, 18, 9, 'rgba(150,95,60,0.45)');
  ell(c, 280, 150, 52, 64, '#eec39c');
  ell(c, 258, 146, 34, 56, 'rgba(255,235,205,0.5)');
  ell(c, 246, 176, 13, 8, 'rgba(214,120,105,0.5)');
  ell(c, 314, 176, 13, 8, 'rgba(214,120,105,0.45)');
  // hair under the hat
  c.beginPath(); c.ellipse(280, 128, 56, 52, 0, Math.PI * 1.02, Math.PI * 1.98);
  c.lineTo(336, 176); c.quadraticCurveTo(322, 108, 280, 104);
  c.quadraticCurveTo(238, 108, 224, 176); c.closePath();
  c.fillStyle = '#4a2c17'; c.fill();
  ell(c, 228, 186, 11, 30, '#4a2c17'); ell(c, 332, 186, 11, 30, '#4a2c17');
  for (let i = 0; i < 5; i++) curve(c, [[238 + i * 20, 104], [246 + i * 20, 92], [258 + i * 20, 102]], 'rgba(140,90,50,0.6)', 2.5);
  // brows, eyes, nose, lips
  curve(c, [[244, 142], [256, 136], [268, 141]], '#4a2c17', 3.4);
  curve(c, [[292, 141], [304, 136], [316, 142]], '#4a2c17', 3.4);
  ell(c, 256, 152, 9, 5, '#fff8ec'); ell(c, 304, 152, 9, 5, '#fff8ec');
  circ(c, 257, 152, 3.6, '#3a2415'); circ(c, 303, 152, 3.6, '#3a2415');
  circ(c, 258.4, 150.6, 1.2, '#fff'); circ(c, 304.4, 150.6, 1.2, '#fff');
  curve(c, [[280, 156], [276, 172], [281, 178]], 'rgba(160,100,64,0.75)', 2.6);
  ell(c, 280, 192, 12, 5.5, '#b0524a');
  ell(c, 280, 189, 9, 3.6, '#c4655c');
  line(c, 269, 192, 291, 192, 'rgba(110,40,36,0.7)', 1.8);
  // earrings: the copy loses the left pearl
  if (!v.has('earring')) {
    line(c, 226, 182, 226, 192, '#c8a24a', 2);
    circ(c, 226, 198, 6.5, '#f2ead8'); circ(c, 224, 195.5, 2.2, '#fff');
  }
  line(c, 334, 182, 334, 192, '#c8a24a', 2);
  circ(c, 334, 198, 6.5, '#f2ead8'); circ(c, 332, 195.5, 2.2, '#fff');
  // necklace + pendant
  curve(c, [[248, 232], [280, 262], [312, 232]], '#c8a24a', 2.6);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, x = 248 + t * 64, y = 232 + Math.sin(t * Math.PI) * 27;
    circ(c, x, y, 2.6, '#e8cc7e');
  }
  if (v.has('pendant')) {
    poly(c, [[280, 258], [291, 272], [280, 288], [269, 272]], '#2c4f9e');
    poly(c, [[280, 258], [286, 272], [280, 288]], '#5b84d6');
  } else {
    circ(c, 280, 272, 9, '#f2ead8'); circ(c, 277, 268, 3, '#fff');
    circ(c, 280, 260, 3.4, '#c8a24a');
  }
  // the hat: wide brim, ribbon, and the great feather
  ell(c, 280, 104, 118, 27, '#2c2119');
  ell(c, 280, 98, 118, 26, '#3d2d20');
  ell(c, 280, 82, 62, 34, '#463322');
  ell(c, 262, 70, 36, 18, 'rgba(255,220,180,0.14)');
  c.beginPath(); c.ellipse(280, 96, 63, 20, 0, 0.15, Math.PI - 0.15);
  c.strokeStyle = '#7c2434'; c.lineWidth = 11; c.stroke();
  if (v.has('jewel')) {
    circ(c, 280, 104, 10, '#c8a24a'); circ(c, 280, 104, 6, '#e8cc7e');
    poly(c, [[280, 98], [285, 104], [280, 110], [275, 104]], '#a62b3a');
  }
  feather(c, 322, 78, 128, -0.52, v.has('feather') ? '#b03040' : '#f0e8d6', v.has('feather') ? '#7c1e2a' : '#c9b995');
  feather(c, 316, 84, 96, -0.22, v.has('feather') ? '#8f2836' : '#e2d6ba', v.has('feather') ? '#641824' : '#b8a67f');
  grain(c, 1658, 240, 0.05);
}

// ---- UV underdrawing layer ----
// Under the lamp the surface goes violet and old varnish fluoresces in cloudy
// patches (identical on both panels — decoys). The real tells are chalky
// fluorescent sketches that exist on one panel only.
function uvWash(c, seed) {
  c.fillStyle = 'rgba(58,16,110,0.46)';
  c.fillRect(0, 0, PW, PH);
  const r = rng(seed + 99);
  for (let i = 0; i < 26; i++) {
    const x = r() * PW, y = r() * PH, rad = 26 + r() * 70;
    glow(c, x, y, rad, r() > 0.5 ? 'rgba(140,90,255,0.13)' : 'rgba(90,40,190,0.16)');
  }
  glow(c, PW / 2, PH / 2, 330, 'rgba(170,120,255,0.14)');
}
const CHALK = 'rgba(216,196,255,0.95)';
const CHALK_DIM = 'rgba(178,150,255,0.65)';
function uvSkull(c, x, y) {
  glow(c, x, y, 62, 'rgba(190,150,255,0.30)');
  c.strokeStyle = CHALK; c.lineWidth = 3;
  c.beginPath(); c.ellipse(x, y - 8, 34, 38, 0, 0, Math.PI * 2); c.stroke();
  c.strokeRect(x - 18, y + 24, 36, 20);
  ell(c, x - 14, y - 6, 9, 12, 'rgba(30,8,60,0.85)');
  ell(c, x + 14, y - 6, 9, 12, 'rgba(30,8,60,0.85)');
  poly(c, [[x, y + 8], [x - 6, y + 22], [x + 6, y + 22]], 'rgba(30,8,60,0.85)');
  for (let i = -2; i <= 2; i++) line(c, x + i * 7, y + 26, x + i * 7, y + 42, CHALK_DIM, 2);
  curve(c, [[x - 30, y - 34], [x, y - 48], [x + 30, y - 34]], CHALK_DIM, 2);
}
function uvSignature(c, x, y, text) {
  glow(c, x, y, 52, 'rgba(190,150,255,0.32)');
  c.fillStyle = CHALK;
  c.font = 'italic 700 25px Georgia, serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.save(); c.translate(x, y); c.rotate(-0.06); c.fillText(text, 0, 0); c.restore();
  curve(c, [[x - 34, y + 16], [x, y + 22], [x + 36, y + 14]], CHALK_DIM, 2.4);
}
function uvMillSketch(c, x, y) {
  glow(c, x, y, 74, 'rgba(190,150,255,0.28)');
  c.strokeStyle = CHALK; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x - 24, y + 58); c.lineTo(x - 13, y - 16); c.lineTo(x + 13, y - 16); c.lineTo(x + 24, y + 58);
  c.stroke();
  c.beginPath(); c.moveTo(x - 17, y - 16); c.lineTo(x, y - 36); c.lineTo(x + 17, y - 16); c.stroke();
  for (const a of [-2.35, -0.79, 0.79, 2.35]) {
    line(c, x, y - 30, x + Math.cos(a) * 52, y - 30 + Math.sin(a) * 52, CHALK, 3);
    line(c, x + Math.cos(a) * 52, y - 30 + Math.sin(a) * 52,
      x + Math.cos(a) * 52 - Math.sin(a) * 12, y - 30 + Math.sin(a) * 52 + Math.cos(a) * 12, CHALK_DIM, 2.4);
  }
  circ(c, x, y - 30, 4, CHALK);
  c.strokeRect(x - 7, y + 16, 14, 18);
  curve(c, [[x - 44, y + 64], [x, y + 56], [x + 46, y + 64]], CHALK_DIM, 2.4);
}
function uvMoon(c, x, y) {
  glow(c, x, y, 54, 'rgba(190,150,255,0.34)');
  c.beginPath(); c.arc(x, y, 26, Math.PI * 0.32, Math.PI * 1.68);
  c.quadraticCurveTo(x + 20, y, x + Math.cos(Math.PI * 0.32) * 26, y + Math.sin(Math.PI * 0.32) * 26);
  c.closePath(); c.fillStyle = CHALK; c.fill();
  circ(c, x + 26, y - 22, 3, CHALK); circ(c, x + 34, y + 8, 2.4, CHALK_DIM);
}
function uvFace(c, x, y) {
  glow(c, x, y, 70, 'rgba(190,150,255,0.28)');
  c.strokeStyle = CHALK; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x - 8, y - 52);
  c.quadraticCurveTo(x + 30, y - 50, x + 32, y - 14);
  c.quadraticCurveTo(x + 40, y - 2, x + 30, y + 4);   // nose
  c.quadraticCurveTo(x + 34, y + 14, x + 26, y + 20); // lips
  c.quadraticCurveTo(x + 30, y + 34, x + 14, y + 44); // chin
  c.quadraticCurveTo(x - 6, y + 52, x - 12, y + 70);  // neck
  c.stroke();
  curve(c, [[x - 8, y - 52], [x - 34, y - 20], [x - 26, y + 34]], CHALK_DIM, 2.6);
  curve(c, [[x + 2, y - 18], [x + 12, y - 22], [x + 20, y - 17]], CHALK, 2.6);
  circ(c, x + 11, y - 10, 2.6, CHALK);
  curve(c, [[x - 24, y - 44], [x + 6, y - 62], [x + 30, y - 40]], CHALK_DIM, 2.6);
  circ(c, x - 2, y + 30, 5, CHALK_DIM);
}
function paintUV(c, id, isCopy) {
  uvWash(c, id === 'lemons' ? 1643 : id === 'windmill' ? 1671 : 1658);
  if (id === 'lemons') {
    if (!isCopy) uvSkull(c, 398, 122);
    else uvSignature(c, 498, 290, 'R. Voss');
  } else if (id === 'windmill') {
    if (!isCopy) uvMillSketch(c, 128, 108);
    else uvMoon(c, 486, 128);
  } else {
    if (!isCopy) uvFace(c, 132, 232);
    else uvSignature(c, 492, 292, 'R.V.');
  }
}

const PAINTERS = { lemons: paintLemons, windmill: paintWindmill, lady: paintLady };

// Paint one panel. `variants` is the set of difference ids switched on (empty
// for the original, all eight for the copy). UV adds the underdrawing layer.
export function paintPanel(c, painting, variants, uv) {
  c.save();
  c.beginPath(); c.rect(0, 0, PW, PH); c.clip();
  PAINTERS[painting.id](c, variants);
  if (uv) paintUV(c, painting.id, variants.size > 0);
  c.restore();
}

export function allVariantIds(painting) {
  return new Set(painting.diffs.map((d) => d.id));
}
