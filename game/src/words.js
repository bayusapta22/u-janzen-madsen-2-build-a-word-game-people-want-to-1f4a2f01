// LETTERLOOM's word bank: everyday English words written for this game,
// grouped by length. Longer words appear as the level rises, so the weave
// gets harder the further the player gets.

export const WORDS_BY_LENGTH = {
  3: [
    'CAT', 'SUN', 'MAP', 'FOX', 'EGG', 'BUS', 'HAT', 'DOG', 'PIG', 'BEE',
    'SKY', 'SEA', 'JAM', 'PIE', 'ANT', 'OWL',
  ],
  4: [
    'LOOM', 'STAR', 'MOON', 'RAIN', 'WIND', 'BOOK', 'FISH', 'BIRD', 'TREE',
    'CAKE', 'SONG', 'FIRE', 'GOLD', 'KITE', 'LAKE', 'BEAR',
  ],
  5: [
    'APPLE', 'RIVER', 'CLOUD', 'DANCE', 'MUSIC', 'LIGHT', 'STONE', 'BREAD',
    'OCEAN', 'FLAME', 'BERRY', 'HONEY', 'PEARL', 'WOVEN', 'MAPLE',
  ],
  6: [
    'GARDEN', 'BRIDGE', 'PUZZLE', 'SADDLE', 'MEADOW', 'HARVEST',
    'WINTER', 'SUMMER', 'ROCKET', 'VELVET', 'CANDLE',
  ],
  7: [
    'RAINBOW', 'SUNRISE', 'JOURNEY', 'MYSTERY', 'COTTAGE', 'WHISPER',
    'TICKET', 'POPCORN', 'LANTERN', 'VOYAGER', 'WONDERS', 'CRYSTAL',
  ],
};

// Which word lengths a level may draw from.
export function lengthsForLevel(level) {
  if (level <= 1) return [3, 4];
  if (level === 2) return [4, 5];
  if (level === 3) return [5, 6];
  return [6, 7];
}

// Pick the next word for a level: a length from the level's band, then a word
// from that band that is not the one just played.
export function pickWord(rng, level, avoid) {
  const lengths = lengthsForLevel(level);
  const len = lengths[Math.floor(rng() * lengths.length)];
  const pool = WORDS_BY_LENGTH[len].filter((w) => w !== avoid);
  return pool[Math.floor(rng() * pool.length)];
}

// The alphabet the falling tiles may carry as decoys.
export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
