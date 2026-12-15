// Bootstrap: canvas scaling to the 1280x480 stage, input, and the frame loop.
import { createGame, clickAt, keyDown, keyUp, update, W, H, getButtons } from './game.js';
import { draw } from './render.js';
import { ensureAudio, sfxBlink } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = Number(params.get('shot') || 0) || 0;
const game = createGame(seed, shot);
window.__forger = game; // play-test / debugging handle

let scale = 1, offsetX = 0, offsetY = 0;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
}
addEventListener('resize', resize);
resize();

function toStage(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}

let blinkButtonHeld = false;
canvas.addEventListener('pointermove', (e) => {
  const p = toStage(e);
  game.mouse = { x: p.x, y: p.y, inside: p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H };
});
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toStage(e);
  game.mouse = { x: p.x, y: p.y, inside: true };
  const blink = getButtons(game).find((b) => b.id === 'blink');
  if (blink && p.x >= blink.x && p.x <= blink.x + blink.w && p.y >= blink.y && p.y <= blink.y + blink.h) {
    blinkButtonHeld = true;
    game.blinkHeld = true;
    sfxBlink();
    return;
  }
  clickAt(game, p.x, p.y);
  status.textContent = game.tell;
});
addEventListener('pointerup', () => {
  if (blinkButtonHeld) { blinkButtonHeld = false; game.blinkHeld = false; }
});
canvas.addEventListener('pointerleave', () => { game.mouse.inside = false; });

addEventListener('keydown', (e) => {
  if (e.key === ' ') e.preventDefault();
  if (e.repeat) return;
  ensureAudio();
  if (e.key === ' ' && game.screen === 'play') sfxBlink();
  keyDown(game, e.key);
  status.textContent = game.tell;
});
addEventListener('keyup', (e) => keyUp(game, e.key));

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  update(game, dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#17100b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
status.textContent = game.tell || "The Forger's Tell. Choose a painting from the gallery wall.";
