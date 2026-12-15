// Synthesized WebAudio only — no audio files. Everything is created lazily on
// the first user gesture so the browser never blocks us, and shot mode stays silent.
let ctx = null;
let master = null;
let humNodes = null;
export let muted = false;

export function setMuted(v) {
  muted = v;
  if (master) master.gain.value = v ? 0 : 0.5;
  if (v) stopHum();
}

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, gain = 0.25, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 1.1;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A found difference: a struck-glass chime that climbs with the combo streak.
export function sfxFind(streak) {
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  const base = scale[Math.min(streak - 1, scale.length - 1)] || 523.25;
  tone(base, 0.5, 'sine', 0.22);
  tone(base * 2, 0.32, 'sine', 0.07);
  tone(base * 1.5, 0.4, 'triangle', 0.08, null, 0.06);
}

// Varnish cracking under a wrong click: dry splinters, then a low knock.
export function sfxCrack() {
  noiseBurst(0.09, 3200, 0.3);
  noiseBurst(0.14, 1700, 0.22, 0.05);
  noiseBurst(0.2, 900, 0.16, 0.12);
  tone(140, 0.18, 'triangle', 0.12, 70);
}

export function sfxHint() { tone(1568, 0.35, 'sine', 0.1); tone(2093, 0.3, 'sine', 0.06, null, 0.09); }
export function sfxClick() { tone(740, 0.07, 'triangle', 0.08); }
export function sfxBlink() { noiseBurst(0.04, 2400, 0.05); }

// The verdict stamp: a felt thump with a paper slap on top.
export function sfxStamp() {
  tone(95, 0.35, 'sine', 0.4, 45);
  noiseBurst(0.12, 700, 0.28);
  tone(392, 0.5, 'triangle', 0.1, null, 0.18);
  tone(587.33, 0.6, 'triangle', 0.1, null, 0.3);
}

export function sfxWithdrawn() {
  tone(330, 0.4, 'triangle', 0.14, 220);
  tone(220, 0.55, 'triangle', 0.14, 147, 0.22);
}

// UV lamp: mains hum plus a faint violet hiss while it burns.
export function startHum() {
  if (!ctx || muted || humNodes) return;
  const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 120;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.018;
  osc.connect(filter).connect(g).connect(master);
  osc.start();
  humNodes = { osc, g };
}

export function stopHum() {
  if (!humNodes) return;
  try { humNodes.osc.stop(); } catch { /* already stopped */ }
  humNodes = null;
}
