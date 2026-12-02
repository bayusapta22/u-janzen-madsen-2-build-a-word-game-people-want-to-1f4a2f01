// LETTERLOOM's look: every pixel is drawn here on one canvas — the loom
// frame, the coloured threads, the falling letter tiles, the HUD, the woven
// rows, the title, the how-to-play panel and the end screen. No images, no
// fonts from the network: canvas shapes and system fonts only.

import { FIELD_W, FIELD_H, LOOM_TOP, TILE, THREAD_COLORS } from './loom.js';

// Rounded-rectangle path helper (works in every desktop Chrome).
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(ctx, text, maxWidth, startSize, weight) {
  let size = startSize;
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  while (size > 12 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  }
  return size;
}

// Draw the whole game for the current state.
export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake * 22;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx);
  if (game.screen === 'title') {
    drawTitle(ctx, game);
  } else if (game.screen === 'play') {
    drawThreads(ctx, game);
    drawTiles(ctx, game);
    drawLoom(ctx, game);
    drawHud(ctx, game);
    drawWordSlots(ctx, game);
    drawBanner(ctx, game);
    drawHint(ctx, game);
  } else {
    drawThreads(ctx, game);
    drawLoom(ctx, game);
    drawEnd(ctx, game);
  }
  ctx.restore();
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD_H);
  g.addColorStop(0, '#241448');
  g.addColorStop(0.55, '#1b1035');
  g.addColorStop(1, '#120a26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  // Faint warp lines across the field, like a loom's frame.
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let y = 60; y < FIELD_H; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD_W, y);
    ctx.stroke();
  }
  // Wooden loom frame at the edges.
  ctx.fillStyle = '#3d2b1f';
  ctx.fillRect(0, 0, 14, FIELD_H);
  ctx.fillRect(FIELD_W - 14, 0, 14, FIELD_H);
  ctx.fillStyle = '#5a3d2b';
  ctx.fillRect(0, 0, 5, FIELD_H);
  ctx.fillRect(FIELD_W - 5, 0, 5, FIELD_H);
}

// The coloured threads the letters ride down, one per lane.
function drawThreads(ctx, game) {
  for (let lane = 0; lane < 8; lane++) {
    const x = 70 + lane * 108;
    ctx.strokeStyle = THREAD_COLORS[lane % THREAD_COLORS.length];
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x, LOOM_TOP);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// Falling letter tiles: a bright tile on its thread, the letter big inside.
function drawTiles(ctx, game) {
  for (const tile of game.tiles) {
    const x = tile.x - TILE / 2;
    const y = tile.y - TILE / 2;
    ctx.save();
    ctx.shadowColor = tile.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = tile.color;
    roundRect(ctx, x, y, TILE, TILE, 12);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, x + 4, y + 4, TILE - 8, TILE - 8, 9);
    ctx.fill();
    ctx.fillStyle = '#241448';
    ctx.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.letter, tile.x, tile.y + 2);
  }
}

// The woven rows at the bottom: each finished word is a striped band.
function drawLoom(ctx, game) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(14, LOOM_TOP, FIELD_W - 28, FIELD_H - LOOM_TOP);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('YOUR LOOM — words you wove', 26, LOOM_TOP + 18);
  if (game.rows.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '15px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Finish a word and its colours weave in here.', 26, LOOM_TOP + 52);
    return;
  }
  const rowH = 15;
  const gap = 4;
  game.rows.forEach((row, i) => {
    const y = LOOM_TOP + 26 + i * (rowH + gap);
    const segW = (FIELD_W - 28 - 220) / row.colors.length;
    row.colors.forEach((c, j) => {
      ctx.fillStyle = c;
      const x = 26 + j * segW;
      if (row.motif === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(x + segW / 2, y);
        ctx.lineTo(x + segW - 1, y + rowH / 2);
        ctx.lineTo(x + segW / 2, y + rowH);
        ctx.lineTo(x + 1, y + rowH / 2);
        ctx.closePath();
        ctx.fill();
      } else if (row.motif === 'zigzag') {
        ctx.beginPath();
        ctx.moveTo(x, y + rowH);
        ctx.lineTo(x + segW / 2, y);
        ctx.lineTo(x + segW, y + rowH);
        ctx.lineTo(x + segW, y + rowH - 4);
        ctx.lineTo(x + segW / 2, y + 5);
        ctx.lineTo(x, y + rowH - 4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(x + 1, y, segW - 2, rowH);
      }
    });
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(row.word, FIELD_W - 220, y + 12);
  });
}

// Top bar: score, streak, lives, level — always visible while playing.
function drawHud(ctx, game) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(14, 0, FIELD_W - 28, 52);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`SCORE ${game.score}`, 28, 28);
  ctx.fillStyle = '#ff6b9d';
  ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`STREAK x${game.streak}`, 220, 28);
  ctx.fillStyle = '#4ecdc4';
  ctx.fillText(`LEVEL ${game.level}`, 380, 28);
  // Lives as hearts on the right.
  ctx.textAlign = 'right';
  ctx.font = '22px Trebuchet MS, Verdana, sans-serif';
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < game.lives ? '♥ ' : '♡ ';
  ctx.fillStyle = '#ff6b9d';
  ctx.fillText(hearts, FIELD_W - 28, 28);
  ctx.textAlign = 'left';
}

// The target word as letter slots: caught letters filled in gold, the next
// one pulsing, the rest empty — the player always sees what comes next.
function drawWordSlots(ctx, game) {
  const word = game.word;
  if (!word) return;
  const slot = 52;
  const gap = 8;
  const total = word.length * slot + (word.length - 1) * gap;
  const startX = (FIELD_W - total) / 2;
  const y = 66;
  ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#a78bfa';
  ctx.textAlign = 'center';
  ctx.fillText('WEAVE THIS WORD', FIELD_W / 2, y - 6);
  for (let i = 0; i < word.length; i++) {
    const x = startX + i * (slot + gap);
    const caught = i < game.filled;
    const next = i === game.filled;
    ctx.save();
    if (next && !game.frozen) {
      const pulse = 1 + Math.sin(game.time * 6) * 0.08;
      ctx.translate(x + slot / 2, y + 14 + slot / 2);
      ctx.scale(pulse, pulse);
      ctx.translate(-(x + slot / 2), -(y + 14 + slot / 2));
    }
    ctx.fillStyle = caught ? '#ffd166' : next ? '#ffffff' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, y + 14, slot, slot, 10);
    ctx.fill();
    if (next) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y + 14, slot, slot, 10);
      ctx.stroke();
    }
    if (caught) {
      ctx.fillStyle = '#241448';
      ctx.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(word[i], x + slot / 2, y + 14 + slot / 2 + 2);
    } else if (next) {
      ctx.fillStyle = '#241448';
      ctx.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(word[i], x + slot / 2, y + 14 + slot / 2 + 2);
    }
    ctx.restore();
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

// Big centre feedback when a word is woven or a thread snaps.
function drawBanner(ctx, game) {
  const b = game.banner;
  if (!b) return;
  const alpha = Math.min(1, b.t / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, FIELD_W / 2 - 300, 220, 600, 96, 16);
  ctx.fill();
  ctx.fillStyle = b.text.includes('SNAPPED') ? '#ff6b6b' : '#ffd166';
  ctx.font = 'bold 40px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.text, FIELD_W / 2, 252);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(b.sub, FIELD_W / 2, 290);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

// Small hint line under the word slots after a wrong catch.
function drawHint(ctx, game) {
  if (!game.hint) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, game.hint.t);
  ctx.fillStyle = '#ffb3c6';
  ctx.font = 'bold 17px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.hint.text, FIELD_W / 2, 200);
  ctx.restore();
  ctx.textAlign = 'left';
}

// Title screen: the name, the twist, and the how-to-play panel.
function drawTitle(ctx, game) {
  drawThreads(ctx, game);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, 90, 60, FIELD_W - 180, 120, 20);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  fitFont(ctx, 'LETTERLOOM', 700, 78, 'bold');
  ctx.textBaseline = 'middle';
  ctx.fillText('LETTERLOOM', FIELD_W / 2, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('Weave falling letters into words — before the thread runs out.', FIELD_W / 2, 156);

  // How-to-play panel: rules, controls, twist — all on one screen.
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, 130, 205, FIELD_W - 260, 235, 18);
  ctx.fill();
  ctx.strokeStyle = '#a78bfa';
  ctx.lineWidth = 2;
  roundRect(ctx, 130, 205, FIELD_W - 260, 235, 18);
  ctx.stroke();
  ctx.fillStyle = '#a78bfa';
  ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOW TO PLAY', 155, 238);
  const lines = [
    ['1  CATCH IN ORDER', 'Click (or type) the falling letters of the word, left to right.'],
    ['2  DON’T DROP THE NEXT ONE', 'If the letter you need slips past the loom, a thread snaps — 3 lives.'],
    ['3  WEAVE THE WORD', 'Finish a word and its colours weave a pattern row into your loom.'],
    ['THE TWIST', 'Every word weaves a different pattern — long words, fast threads, bigger streaks.'],
    ['CONTROLS', 'Mouse: click a letter tile  ·  Keyboard: type the letter  ·  Enter: start  ·  R: restart'],
  ];
  ctx.font = '16px Trebuchet MS, Verdana, sans-serif';
  let y = 268;
  for (const [head, body] of lines) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 16px Trebuchet MS, Verdana, sans-serif';
    const headWidth = ctx.measureText(head).width;
    ctx.fillText(head, 155, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px Trebuchet MS, Verdana, sans-serif';
    fitFont(ctx, body, FIELD_W - 260 - headWidth - 24, 16, '');
    ctx.fillText(body, 155 + headWidth + 24, y);
    y += 30;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4ecdc4';
  ctx.font = 'bold 22px Trebuchet MS, Verdana, sans-serif';
  const blink = game.frozen ? 1 : 0.65 + Math.sin(game.time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', FIELD_W / 2, 492);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '15px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('3 lives  ·  every 3 words the level rises  ·  streaks multiply your score', FIELD_W / 2, 528);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

// End screen: the round's tally and a restart call.
function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, 180, 90, FIELD_W - 360, 360, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, 180, 90, FIELD_W - 360, 360, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px Trebuchet MS, Verdana, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('ROUND OVER', FIELD_W / 2, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('Your loom is full of the words you wove.', FIELD_W / 2, 178);
  const rows = [
    ['FINAL SCORE', String(game.score)],
    ['WORDS WOVEN', String(game.wordsWoven)],
    ['BEST STREAK', `x${game.bestStreak}`],
    ['LEVEL REACHED', String(game.level)],
  ];
  let y = 224;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#a78bfa';
    ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, 250, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, FIELD_W - 250, y);
    y += 40;
  }
  ctx.fillStyle = '#4ecdc4';
  ctx.font = 'bold 22px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  const blink = game.frozen ? 1 : 0.65 + Math.sin(game.time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD_W / 2, 410);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}
