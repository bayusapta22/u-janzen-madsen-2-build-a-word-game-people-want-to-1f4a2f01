// LETTERLOOM's rules live here: the falling-letter state, scoring, streaks,
// lives, levels and the woven rows a finished word leaves behind.
// Rendering lives in render.js; input lives in input.js; this file only
// decides what happens when a letter is caught, missed or lost.

import { makeRandom, pick, intBetween } from './random.js';
import { pickWord, ALPHABET } from './words.js';

// Logical playfield size; render.js scales it to the window.
export const FIELD_W = 960;
export const FIELD_H = 600;
export const LOOM_TOP = 500; // woven rows sit below this line
export const TILE = 54; // falling letter tile size
export const MAX_LIVES = 3;
export const WORDS_PER_LEVEL = 3;

// One colour per thread, cycled as letters spawn.
export const THREAD_COLORS = ['#ff6b9d', '#4ecdc4', '#ffd166', '#a78bfa', '#ff9f43', '#6ee7a0'];

// A fresh game. `seed` drives the random spawns; the default seed is the
// clock, so every real game deals differently.
export function createGame(seed) {
  const rng = makeRandom(seed === undefined ? (Date.now() % 2147483647) : seed);
  const game = {
    rng,
    screen: 'title', // title | play | end
    score: 0,
    streak: 0,
    bestStreak: 0,
    lives: MAX_LIVES,
    level: 1,
    wordsWoven: 0,
    word: '',
    filled: 0, // letters of the word already caught, in order
    tiles: [], // falling letters: {x, y, vy, letter, color, thread, id}
    rows: [], // woven pattern rows: {word, colors, motif}
    banner: null, // {text, sub, t, total} floating feedback
    hint: null, // {text, t} small hint line under the word
    shake: 0, // shake timer for a wrong catch
    spawnTimer: 0,
    nextTileId: 1,
    wordPause: 0, // pause after a word is woven, before the next one
    over: false,
    frozen: false, // screenshot mode: render a fixed state, never advance
    time: 0,
  };
  return game;
}

// Start a round from the title screen.
export function startRound(game) {
  game.screen = 'play';
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.lives = MAX_LIVES;
  game.level = 1;
  game.wordsWoven = 0;
  game.tiles = [];
  game.rows = [];
  game.banner = null;
  game.hint = null;
  game.over = false;
  game.wordPause = 0;
  dealWord(game, '');
}

// Deal a new target word for the current level.
export function dealWord(game, avoid) {
  game.word = pickWord(game.rng, game.level, avoid);
  game.filled = 0;
  game.spawnTimer = 0.4;
}

// The letter the player must catch next.
export function nextLetter(game) {
  return game.word[game.filled];
}

// Fall speed grows with the level: 46 px/s at level 1, +9 per level.
export function fallSpeed(game) {
  return 46 + (game.level - 1) * 9;
}

// Spawn one falling letter on a random thread lane.
export function spawnTile(game, forceLetter) {
  const lanes = 8;
  const lane = intBetween(game.rng, 0, lanes - 1);
  const x = 70 + lane * 108 + intBetween(game.rng, -14, 14);
  const color = THREAD_COLORS[intBetween(game.rng, 0, THREAD_COLORS.length - 1)];
  let letter = forceLetter;
  if (!letter) {
    // One in three spawns is the letter the player needs next; the rest are
    // decoys, so the target letter is findable but never handed over.
    letter = game.rng() < 0.34 && game.word
      ? nextLetter(game)
      : ALPHABET[intBetween(game.rng, 0, 25)];
  }
  game.tiles.push({
    x, y: -TILE,
    vy: fallSpeed(game) * (0.85 + game.rng() * 0.4),
    letter, color, thread: lane,
    id: game.nextTileId++,
  });
}

// Is a needed letter already falling? The spawner uses this to guarantee one.
export function neededOnScreen(game) {
  const want = nextLetter(game);
  return game.tiles.some((t) => t.letter === want);
}

// One frame of play: spawn, fall, catch the letters that ran out.
export function update(game, dt) {
  if (game.frozen || game.screen !== 'play') return;
  game.time += dt;
  if (game.banner) {
    game.banner.t -= dt;
    if (game.banner.t <= 0) game.banner = null;
  }
  if (game.hint) {
    game.hint.t -= dt;
    if (game.hint.t <= 0) game.hint = null;
  }
  if (game.shake > 0) game.shake -= dt;
  if (game.wordPause > 0) {
    game.wordPause -= dt;
    if (game.wordPause <= 0) dealWord(game, game.word);
    return;
  }
  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0) {
    // Keep the field readable: at most 7 tiles at once.
    if (game.tiles.length < 7) {
      spawnTile(game, neededOnScreen(game) ? undefined : nextLetter(game));
    }
    game.spawnTimer = 0.55 + game.rng() * 0.5;
  }
  for (const tile of game.tiles) tile.y += tile.vy * dt;
  // Letters that reach the loom's edge fall off the thread.
  const kept = [];
  for (const tile of game.tiles) {
    if (tile.y > LOOM_TOP - TILE / 2) {
      if (tile.letter === nextLetter(game)) loseThread(game, tile);
    } else {
      kept.push(tile);
    }
  }
  game.tiles = kept;
}

// The player caught a tile carrying `letter`: right letter, wrong letter,
// or a letter that is in the word but not next — each answers differently.
export function catchLetter(game, letter) {
  if (game.screen !== 'play' || game.wordPause > 0) return 'idle';
  const want = nextLetter(game);
  if (letter === want) {
    // Remove the lowest tile carrying that letter (the one the eye follows).
    let best = -1;
    for (let i = 0; i < game.tiles.length; i++) {
      if (game.tiles[i].letter === letter && (best === -1 || game.tiles[i].y > game.tiles[best].y)) best = i;
    }
    if (best !== -1) game.tiles.splice(best, 1);
    game.filled += 1;
    const mult = 1 + Math.min(game.streak, 5);
    game.score += 10 * mult;
    if (game.filled >= game.word.length) {
      completeWord(game);
      return 'word';
    }
    return 'letter';
  }
  // Wrong letter: the streak breaks and the word shows what it still needs.
  game.streak = 0;
  game.shake = 0.35;
  game.hint = { text: `Not ${letter} — find ${want} next!`, t: 1.6 };
  return 'wrong';
}

// A finished word weaves a pattern row into the loom and pays out.
export function completeWord(game) {
  const word = game.word;
  game.wordsWoven += 1;
  game.streak += 1;
  if (game.streak > game.bestStreak) game.bestStreak = game.streak;
  const bonus = 40 + word.length * 10 + game.streak * 15;
  game.score += bonus;
  game.rows.push(weaveRow(game, word));
  if (game.rows.length > 4) game.rows.shift(); // the loom strip shows 4 rows
  game.banner = {
    text: 'WORD WOVEN!',
    sub: `${word}  +${bonus}  ·  streak x${game.streak}`,
    t: 1.8, total: 1.8,
  };
  game.tiles = [];
  if (game.wordsWoven % WORDS_PER_LEVEL === 0) {
    game.level += 1;
    game.banner.sub += `  ·  LEVEL ${game.level}!`;
  }
  game.wordPause = 1.9;
}

// A woven row: one colour per letter, from the word itself, so every row is
// a pattern no other word could have made.
export function weaveRow(game, word) {
  const colors = [];
  for (const ch of word) {
    colors.push(THREAD_COLORS[(ch.charCodeAt(0) + word.length) % THREAD_COLORS.length]);
  }
  return { word, colors, motif: pick(game.rng, ['diamond', 'zigzag', 'stripe']) };
}

// A needed letter fell off its thread: a life goes and the streak breaks.
export function loseThread(game, tile) {
  game.lives -= 1;
  game.streak = 0;
  game.banner = {
    text: 'THREAD SNAPPED!',
    sub: `The ${tile.letter} slipped away  ·  ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left`,
    t: 1.8, total: 1.8,
  };
  if (game.lives <= 0) endRound(game);
}

// The round is over: final tally, then the end screen.
export function endRound(game) {
  game.screen = 'end';
  game.over = true;
  game.tiles = [];
}

// Back to the title screen after a round.
export function toTitle(game) {
  game.screen = 'title';
  game.over = false;
}
