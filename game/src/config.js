// Letter Bazaar tuning: every number and colour in one place.
// The game is DOM-based; the play area is a centred column that fits a
// 1280x720 desktop window, so no rule below depends on the screen size.

export const START_COINS = 20;
export const RACK_MAX = 7;
export const SHOP_SIZE = 8;
export const ROUND_SECONDS = 60;
export const TARGETS = [30, 50, 80];
export const ROUND_COUNT = 3;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const INVALID_PENALTY = 2;
export const RESTOCK_COST = 3;

/** Letter values (Scrabble-style): common letters are worth little, rare ones a lot. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** Letters worth doubling a word's pay: the rare ones. */
export const RARE_LETTERS = new Set(['Q', 'Z', 'X', 'J', 'K']);

/** Buying a tile costs its value plus this much, so common letters stay cheap. */
export const PRICE_MARKUP = 1;

/** How often each letter shows up in the shop, by weight. */
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 3, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4,
  M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1,
  Y: 2, Z: 1,
};

/** Extra coins for every letter in a sold word, so selling a word always pays more than its letters cost. */
export const LENGTH_BONUS_PER_LETTER = 2;

export const PALETTE = {
  backdrop: '#f7ead1',
  panel: '#fff8e7',
  panelEdge: '#d9b96a',
  header: '#1e4d3b',
  headerText: '#fdf6e3',
  accent: '#c47f17',
  accentDark: '#9a6209',
  tile: '#fffdf5',
  tileEdge: '#b98a2f',
  tileRare: '#ffe9a8',
  coin: '#b7791f',
  good: '#1e7d46',
  bad: '#c0392b',
  text: '#2b2118',
  muted: '#7a6a52',
  bar: '#e8c96a',
  barFill: '#1e7d46',
  barLow: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Small deterministic RNG (mulberry32) so ?seed=1 always deals the same shop. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
