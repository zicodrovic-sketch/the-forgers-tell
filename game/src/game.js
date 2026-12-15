// Game state and rules for The Forger's Tell. Rendering lives in render.js;
// this module owns what a click means.
import { PAINTINGS, PW, PH, rng } from './paintings.js';
import { ensureAudio, setMuted, muted, sfxFind, sfxCrack, sfxHint, sfxClick, sfxStamp, sfxWithdrawn, startHum, stopHum } from './audio.js';

export const W = 1280;
export const H = 480;
export const PANEL_L = { x: 36, y: 70, w: PW, h: PH };
export const PANEL_R = { x: 684, y: 70, w: PW, h: PH };
export const CARDS = [0, 1, 2].map((i) => ({ x: 36 + i * 412, y: 138, w: 384, h: 262 }));

function freshRecord() {
  return {
    found: new Set(), cracks: [], crackCount: 0, time: 0,
    hints: 0, clicks: 0, wrong: 0, done: false, withdrawn: 0, bonus: 0,
  };
}

export function createGame(seed = 1, shot = 0) {
  const g = {
    seed, shot, screen: 'gallery', idx: 0,
    records: PAINTINGS.map(freshRecord),
    score: 0, streak: 0, bestStreak: 0,
    uv: false, loupe: false, blinkHeld: false, blinkPhase: 0,
    mouse: { x: -99, y: -99, inside: false },
    tell: '', tellKind: 'info', hintId: null, hintUntil: 0,
    now: 0, stampT: 0, withdrawnUntil: 0, flash: '',
    lastFind: null, muted: false, started: false,
    rand: rng(seed * 7919 + 13),
  };
  if (shot) applyShot(g, shot);
  return g;
}

export const painting = (g) => PAINTINGS[g.idx];
export const record = (g) => g.records[g.idx];
export const remaining = (g) => painting(g).diffs.length - record(g).found.size;
export const allDone = (g) => g.records.every((r) => r.done);

function setTell(g, text, kind = 'info') { g.tell = text; g.tellKind = kind; }

export function startPainting(g, i) {
  g.idx = i;
  g.screen = 'play';
  g.uv = false; stopHum();
  g.loupe = false; g.blinkHeld = false; g.hintId = null; g.lastFind = null;
  const r = record(g);
  if (r.done) setTell(g, 'Already authenticated. Admire your work — or return to the gallery wall.');
  else if (r.found.size) setTell(g, `${remaining(g)} differences still hide in “${painting(g).title}”. The lamp is where you left it.`);
  else setTell(g, `“${painting(g).title}” — eight differences. Two of them only ultraviolet light can see.`);
}

export function backToGallery(g) {
  g.screen = 'gallery'; g.uv = false; stopHum(); g.blinkHeld = false;
}

export function toggleUV(g) {
  if (g.screen !== 'play') return;
  g.uv = !g.uv;
  if (g.uv) { ensureAudio(); startHum(); setTell(g, 'Ultraviolet lamp lit. Underdrawing fluoresces violet — look for what the surface hides.'); }
  else { stopHum(); setTell(g, 'Lamp off. The varnish keeps its secrets again.'); }
}

export function toggleLoupe(g) {
  if (g.screen !== 'play') return;
  g.loupe = !g.loupe;
  setTell(g, g.loupe ? 'Loupe raised. Move across either panel to inspect the brushwork at 2×.' : 'Loupe lowered.');
}

export function useHint(g) {
  if (g.screen !== 'play' || record(g).done) return;
  const left = painting(g).diffs.filter((d) => !record(g).found.has(d.id));
  if (!left.length) return;
  const visible = left.filter((d) => !d.uv || g.uv);
  const pool = visible.length ? visible : left;
  const pick = pool[Math.floor(g.rand() * pool.length)];
  record(g).hints++;
  g.score = Math.max(0, g.score - 50);
  g.hintId = pick.id;
  g.hintUntil = g.now + 2.6;
  ensureAudio(); sfxHint();
  setTell(g, pick.uv && !g.uv
    ? 'A conservator whispers: that one only exists under ultraviolet light. Press U. (−50)'
    : 'A conservator taps the frame, once, near the tell. (−50)', 'hint');
}

function completePainting(g) {
  const r = record(g);
  r.done = true;
  r.bonus = Math.max(0, Math.round((painting(g).par - r.time) * 2));
  g.score += r.bonus;
  g.screen = 'verdict';
  g.stampT = 0;
  g.uv = false; stopHum(); g.blinkHeld = false;
  ensureAudio(); sfxStamp();
  setTell(g, `Verdict: FORGED. All eight tells documented${r.bonus ? `, with a ${r.bonus}-point speed bonus` : ''}.`);
}

function wrongClick(g, side, lx, ly) {
  const r = record(g);
  r.wrong++;
  r.crackCount++;
  r.cracks.push({ side, x: lx, y: ly, seed: Math.floor(g.rand() * 1e9) });
  g.streak = 0;
  g.score = Math.max(0, g.score - 30);
  ensureAudio(); sfxCrack();
  if (r.crackCount >= 3) {
    r.withdrawn++;
    g.score = Math.max(0, g.score - 200);
    g.withdrawnUntil = g.now + 2.4;
    ensureAudio(); sfxWithdrawn();
    setTell(g, 'Three cracks in the varnish. The painting is withdrawn, the scene restarted. (−200)', 'bad');
  } else {
    setTell(g, `Varnish cracks under your fingertip. ${3 - r.crackCount} more and the painting is withdrawn. (−30)`, 'bad');
  }
}

function panelClick(g, side, lx, ly) {
  const r = record(g);
  if (r.done || g.now < g.withdrawnUntil) return;
  const diffs = painting(g).diffs;
  // Clicking an already-found marker is free — it is your own annotation.
  for (const d of diffs) {
    if (r.found.has(d.id) && Math.hypot(lx - d.x, ly - d.y) <= d.r) return;
  }
  r.clicks++;
  let best = null; let bestDist = Infinity;
  for (const d of diffs) {
    if (r.found.has(d.id)) continue;
    const dist = Math.hypot(lx - d.x, ly - d.y);
    if (dist <= d.r + 6 && dist < bestDist) { best = d; bestDist = dist; }
  }
  // A UV tell clicked under normal light is still just a wrong click: to the
  // naked eye there is nothing there, and the varnish pays for the guess.
  if (best && (!best.uv || g.uv)) {
    r.found.add(best.id);
    g.streak++;
    g.bestStreak = Math.max(g.bestStreak, g.streak);
    const points = 100 + 10 * Math.min(g.streak - 1, 10) + (best.uv ? 50 : 0);
    g.score += points;
    g.lastFind = { id: best.id, side, x: best.x, y: best.y, t: g.now, points };
    if (g.hintId === best.id) g.hintId = null;
    ensureAudio(); sfxFind(g.streak);
    setTell(g, `${best.tell}  (+${points})`, 'good');
    if (r.found.size === diffs.length) completePainting(g);
  } else {
    wrongClick(g, side, lx, ly);
  }
}

export function getButtons(g) {
  if (g.screen === 'play') {
    const y = 434, h = 40;
    return [
      { id: 'uv', x: 852, y, w: 74, h, label: 'UV lamp', key: 'U', active: g.uv },
      { id: 'loupe', x: 932, y, w: 74, h, label: 'Loupe', key: 'L', active: g.loupe },
      { id: 'blink', x: 1012, y, w: 74, h, label: 'Blink', key: 'hold ␣', active: g.blinkHeld, hold: true },
      { id: 'hint', x: 1092, y, w: 74, h, label: 'Hint −50', key: 'H', active: false },
      { id: 'gallery', x: 1172, y, w: 72, h, label: 'Gallery', key: 'Esc', active: false },
    ];
  }
  if (g.screen === 'verdict') {
    const last = allDone(g);
    return [
      { id: 'next', x: 470, y: 356, w: 160, h: 48, label: last ? 'Final report' : 'Next painting', key: 'Enter' },
      { id: 'gallery', x: 650, y: 356, w: 160, h: 48, label: 'Gallery wall', key: 'Esc' },
    ];
  }
  if (g.screen === 'report') {
    return [{ id: 'again', x: 540, y: 398, w: 200, h: 48, label: 'New commission', key: 'R' }];
  }
  if (g.screen === 'gallery' && allDone(g)) {
    return [{ id: 'report', x: 540, y: 414, w: 200, h: 44, label: 'Final report', key: 'Enter' }];
  }
  return [];
}

export function pressButton(g, id) {
  ensureAudio(); sfxClick();
  if (id === 'uv') toggleUV(g);
  else if (id === 'loupe') toggleLoupe(g);
  else if (id === 'hint') useHint(g);
  else if (id === 'gallery') backToGallery(g);
  else if (id === 'report') g.screen = 'report';
  else if (id === 'next') {
    if (allDone(g)) g.screen = 'report';
    else {
      const next = g.records.findIndex((r) => !r.done);
      startPainting(g, next >= 0 ? next : 0);
    }
  } else if (id === 'again') restartAll(g);
}

export function restartAll(g) {
  const shot = g.shot;
  Object.assign(g, createGame(g.seed + 1, 0));
  g.shot = shot;
  setTell(g, 'A new commission. Three paintings, three forgeries, one lamp.');
}

export function clickAt(g, x, y) {
  g.started = true;
  for (const b of getButtons(g)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (!b.hold) pressButton(g, b.id);
      return b.id;
    }
  }
  if (g.screen === 'gallery') {
    for (let i = 0; i < 3; i++) {
      const card = CARDS[i];
      if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) {
        ensureAudio(); sfxClick();
        startPainting(g, i);
        return 'card';
      }
    }
    return null;
  }
  if (g.screen === 'play') {
    for (const [side, p] of [['L', PANEL_L], ['R', PANEL_R]]) {
      if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
        panelClick(g, side, x - p.x, y - p.y);
        return 'panel';
      }
    }
  }
  return null;
}

export function keyDown(g, key) {
  g.started = true;
  const k = key.toLowerCase();
  if (k === 'm') {
    g.muted = !muted;
    setMuted(g.muted);
    setTell(g, g.muted ? 'Sound off. The gallery is quiet.' : 'Sound on.');
    return;
  }
  if (g.screen === 'gallery') {
    if (['1', '2', '3'].includes(k)) startPainting(g, Number(k) - 1);
    else if (k === 'enter') {
      if (allDone(g)) g.screen = 'report';
      else startPainting(g, Math.max(0, g.records.findIndex((r) => !r.done)));
    }
    return;
  }
  if (g.screen === 'verdict') {
    if (k === 'enter') pressButton(g, 'next');
    else if (k === 'escape') backToGallery(g);
    return;
  }
  if (g.screen === 'report') {
    if (k === 'r' || k === 'enter') restartAll(g);
    else if (k === 'escape') backToGallery(g);
    return;
  }
  // play screen
  if (k === 'u') { ensureAudio(); toggleUV(g); }
  else if (k === 'l') toggleLoupe(g);
  else if (k === 'h') useHint(g);
  else if (k === 'escape') backToGallery(g);
  else if (k === ' ') g.blinkHeld = true;
}

export function keyUp(g, key) {
  if (key === ' ') g.blinkHeld = false;
}

export function update(g, dt) {
  if (g.shot) return; // screenshot states are frozen and deterministic
  g.now += dt;
  if (g.screen === 'play' && !record(g).done && g.now >= g.withdrawnUntil) {
    record(g).time += dt;
  }
  if (g.blinkHeld) g.blinkPhase += dt;
  if (g.screen === 'verdict') g.stampT += dt;
  if (g.hintId && g.now > g.hintUntil) g.hintId = null;
  if (g.withdrawnUntil && g.now >= g.withdrawnUntil) {
    // The withdrawn painting returns, cleaned: finds and cracks reset, the
    // clock restarts, but the record of the incident stays on file.
    const r = record(g);
    r.found.clear(); r.cracks = []; r.crackCount = 0; r.time = 0;
    g.withdrawnUntil = 0;
    setTell(g, 'The painting returns under guard. Eight differences, varnish intact — this time, gently.');
  }
}

export function rankFor(score) {
  if (score >= 3600) return 'Master Authenticator';
  if (score >= 2900) return 'Senior Authenticator';
  if (score >= 2200) return 'Authenticator';
  if (score >= 1500) return 'Junior Examiner';
  return 'Apprentice';
}

export function totals(g) {
  const clicks = g.records.reduce((s, r) => s + r.clicks, 0);
  const wrong = g.records.reduce((s, r) => s + r.wrong, 0);
  const hints = g.records.reduce((s, r) => s + r.hints, 0);
  const time = g.records.reduce((s, r) => s + r.time, 0);
  const found = g.records.reduce((s, r) => s + r.found.size, 0);
  return {
    clicks, wrong, hints, time, found,
    accuracy: clicks ? Math.round(((clicks - wrong) / clicks) * 100) : 100,
  };
}

// Deterministic screenshot states: ?shot=1..4&seed=N
function applyShot(g, shot) {
  g.now = 12.35; // fixed pulse phase for markers
  if (shot === 1) {
    g.screen = 'gallery';
    g.score = 0;
    setTell(g, 'Three paintings. Three forgeries. Two tells in each hide where only ultraviolet light can see.');
  } else if (shot === 2) {
    startPainting(g, 0);
    const r = record(g);
    for (const id of ['lemon', 'candle', 'vase']) r.found.add(id);
    r.time = 47; r.clicks = 3;
    g.score = 330; g.streak = 3; g.bestStreak = 3;
    g.lastFind = { id: 'vase', side: 'R', x: 232, y: 210, t: g.now - 0.4, points: 120 };
    setTell(g, 'Delft blue, the forger decided, was not blue enough. He added a crimson band no kiln ever fired.  (+120)', 'good');
  } else if (shot === 3) {
    startPainting(g, 0);
    const r = record(g);
    for (const id of ['lemon', 'candle', 'vase', 'uv-skull']) r.found.add(id);
    r.time = 96; r.clicks = 4;
    g.score = 520; g.streak = 4; g.bestStreak = 4;
    g.uv = true;
    g.lastFind = { id: 'uv-skull', side: 'L', x: 398, y: 122, t: g.now - 0.4, points: 180 };
    setTell(g, 'UV: the master sketched a skull beneath the lemons, then painted over death. The copy has nothing underneath.  (+180)', 'good');
  } else if (shot === 4) {
    startPainting(g, 2);
    const r = record(g);
    for (const id of ['feather', 'earring', 'pendant', 'curtain']) r.found.add(id);
    r.time = 73; r.clicks = 5; r.wrong = 1; r.crackCount = 1;
    r.cracks.push({ side: 'R', x: 150, y: 250, seed: 424242 });
    g.score = 1240; g.streak = 2; g.bestStreak = 5;
    g.loupe = true;
    g.mouse = { x: PANEL_R.x + 368, y: PANEL_R.y + 66, inside: true };
    g.lastFind = { id: 'feather', side: 'R', x: 368, y: 66, t: g.now - 0.4, points: 110 };
    setTell(g, 'The great feather is crimson in the copy. The original plume is white — dyed feathers were a stage trick.  (+110)', 'good');
  }
}
