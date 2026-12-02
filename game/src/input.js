// LETTERLOOM's controls: mouse clicks on letter tiles, typed letters, and
// Enter / R to start and restart. The canvas reports logical coordinates
// (see main.js) so clicks land on tiles at any window size.

import { startRound, catchLetter, toTitle, TILE } from './loom.js';

// Wire the canvas and keyboard up to a live game.
export function bindInput(canvas, game, toLogical) {
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    onPress(game, point.x, point.y);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'Enter') {
      if (game.screen === 'title') startRound(game);
      return;
    }
    if (key === 'r' || key === 'R') {
      if (game.screen === 'end') {
        toTitle(game);
        startRound(game);
      }
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      if (game.screen === 'title') {
        startRound(game);
        return;
      }
      if (game.screen === 'play') catchLetter(game, key.toUpperCase());
    }
  });
}

// One press (mouse click or tap) at logical coordinates.
export function onPress(game, x, y) {
  if (game.screen === 'title') {
    startRound(game);
    return;
  }
  if (game.screen === 'end') {
    toTitle(game);
    startRound(game);
    return;
  }
  if (game.screen !== 'play') return;
  // The topmost tile under the press wins; a press between tiles does nothing.
  let best = -1;
  for (let i = 0; i < game.tiles.length; i++) {
    const t = game.tiles[i];
    if (Math.abs(x - t.x) <= TILE / 2 && Math.abs(y - t.y) <= TILE / 2) {
      if (best === -1 || game.tiles[i].y > game.tiles[best].y) best = i;
    }
  }
  if (best !== -1) catchLetter(game, game.tiles[best].letter);
}
