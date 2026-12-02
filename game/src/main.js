// LETTERLOOM's entry point: size the canvas to the window, build the game
// (or a frozen screenshot state from ?shot=), run the loop, and announce the
// word in progress for screen readers. No network, no storage, no sound.

import { createGame, update } from './loom.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { setupShot } from './shots.js';

const FIELD_W = 960;
const FIELD_H = 600;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const game = shot ? setupShot(shot, seed) || createGame(seed) : createGame();
if (shot) game.frozen = true;

// Debug hook for local play-testing only: lets a test read the live state
// (current word, tiles, score) and drive a real round. It reads nothing,
// sends nothing, and changes nothing about the game.
window.__letterloom = game;

// Canvas transform: fit the 960x600 field into the window, centred, crisp.
let viewScale = 1;
let viewX = 0;
let viewY = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  viewScale = Math.min(w / FIELD_W, h / FIELD_H) * dpr;
  viewX = (canvas.width - FIELD_W * viewScale) / 2;
  viewY = (canvas.height - FIELD_H * viewScale) / 2;
}

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const px = (clientX - rect.left) * (canvas.width / rect.width);
  const py = (clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - viewX) / viewScale, y: (py - viewY) / viewScale };
}

function announce() {
  if (!status) return;
  if (game.screen === 'play' && game.word) {
    const done = game.word.slice(0, game.filled);
    const rest = game.word.slice(game.filled);
    status.textContent = `Weave ${game.word}. Caught ${done || 'nothing yet'}; next letter ${rest[0] || 'none'}. Score ${game.score}, ${game.lives} lives.`;
  } else if (game.screen === 'end') {
    status.textContent = `Round over. Final score ${game.score}, ${game.wordsWoven} words woven.`;
  } else {
    status.textContent = 'LETTERLOOM. Press Enter or click to play.';
  }
}

window.addEventListener('resize', resize);
resize();
bindInput(canvas, game, toLogical);

let last = performance.now();
let lastAnnounced = '';
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(game, dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120a26';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewX, viewY);
  render(ctx, game);
  const line = `${game.screen}|${game.word}|${game.filled}|${game.score}`;
  if (line !== lastAnnounced) {
    lastAnnounced = line;
    announce();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
