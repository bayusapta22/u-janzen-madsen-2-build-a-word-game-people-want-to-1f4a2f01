// LETTERLOOM's screenshot states: ?shot=start|play|weave|end&seed=N freezes
// the game in one readable moment, built from fixed positions so the same
// seed always renders the same picture. Real play never uses these.

import { createGame, startRound, endRound, THREAD_COLORS } from './loom.js';

// Build a frozen game for the requested shot. Returns null for an unknown shot.
export function setupShot(shot, seed) {
  const game = createGame(seed);
  game.frozen = true;
  if (shot === 'start') {
    return game; // title screen, untouched
  }
  if (shot === 'play') {
    startRound(game);
    game.word = 'WEAVE';
    game.filled = 2; // W E caught, A is next
    game.score = 120;
    game.streak = 2;
    game.bestStreak = 2;
    game.lives = 3;
    game.level = 1;
    game.wordsWoven = 2;
    game.rows = [
      { word: 'LOOM', colors: ['#ff6b9d', '#4ecdc4', '#ffd166', '#a78bfa'], motif: 'diamond' },
      { word: 'STAR', colors: ['#4ecdc4', '#ffd166', '#a78bfa', '#ff9f43'], motif: 'zigzag' },
    ];
    game.tiles = [
      tileAt(178, 210, 'A', 0), // the needed letter, mid-fall
      tileAt(286, 150, 'V', 1),
      tileAt(394, 260, 'E', 2),
      tileAt(502, 120, 'R', 3),
      tileAt(610, 300, 'T', 4),
      tileAt(718, 180, 'S', 5),
      tileAt(826, 240, 'A', 0),
    ];
    return game;
  }
  if (shot === 'weave') {
    startRound(game);
    game.word = 'LOOM';
    game.filled = 4; // just completed
    game.score = 260;
    game.streak = 3;
    game.bestStreak = 3;
    game.lives = 3;
    game.level = 2;
    game.wordsWoven = 3;
    game.rows = [
      { word: 'CAT', colors: ['#ff6b9d', '#4ecdc4', '#ffd166'], motif: 'stripe' },
      { word: 'STAR', colors: ['#4ecdc4', '#ffd166', '#a78bfa', '#ff9f43'], motif: 'diamond' },
      { word: 'LOOM', colors: ['#ff6b9d', '#4ecdc4', '#ffd166', '#a78bfa'], motif: 'zigzag' },
    ];
    game.banner = { text: 'WORD WOVEN!', sub: 'LOOM  +80  ·  streak x3  ·  LEVEL 2!', t: 1.8, total: 1.8 };
    game.tiles = [
      tileAt(286, 140, 'B', 1),
      tileAt(502, 200, 'R', 3),
      tileAt(718, 160, 'N', 5),
    ];
    return game;
  }
  if (shot === 'end') {
    startRound(game);
    game.score = 540;
    game.wordsWoven = 6;
    game.bestStreak = 4;
    game.level = 2;
    game.lives = 0;
    game.rows = [
      { word: 'CAT', colors: ['#ff6b9d', '#4ecdc4', '#ffd166'], motif: 'stripe' },
      { word: 'STAR', colors: ['#4ecdc4', '#ffd166', '#a78bfa', '#ff9f43'], motif: 'diamond' },
      { word: 'LOOM', colors: ['#ff6b9d', '#4ecdc4', '#ffd166', '#a78bfa'], motif: 'zigzag' },
      { word: 'RIVER', colors: ['#4ecdc4', '#ffd166', '#a78bfa', '#ff9f43', '#6ee7a0'], motif: 'stripe' },
    ];
    endRound(game);
    return game;
  }
  return null;
}

// One falling tile at a fixed spot, on a fixed thread.
function tileAt(x, y, letter, colorIndex) {
  return {
    x, y, vy: 50,
    letter,
    color: THREAD_COLORS[colorIndex % THREAD_COLORS.length],
    thread: Math.round((x - 70) / 108),
    id: x,
  };
}
