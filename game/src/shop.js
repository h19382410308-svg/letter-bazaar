// Letter Bazaar's market: the shop's tiles, the player's rack, and what a
// word pays. Nothing here touches the DOM; render.js draws what this returns.
import {
  LETTER_VALUES, LETTER_WEIGHTS, PRICE_MARKUP, RACK_MAX, RARE_LETTERS,
  SHOP_SIZE, LENGTH_BONUS_PER_LETTER, createRandom,
} from './config.js';
import { isWord } from './words.js';

/** The price of a tile: its letter value plus the markup, so rare tiles cost more. */
export function priceOf(letter) {
  return LETTER_VALUES[letter] + PRICE_MARKUP;
}

/** One shop tile: a letter, its price, and whether it is still for sale. */
function makeTile(random) {
  const letters = Object.keys(LETTER_WEIGHTS);
  const total = letters.reduce((sum, letter) => sum + LETTER_WEIGHTS[letter], 0);
  let roll = random() * total;
  for (const letter of letters) {
    roll -= LETTER_WEIGHTS[letter];
    if (roll <= 0) return { letter, price: priceOf(letter), sold: false };
  }
  return { letter: 'E', price: priceOf('E'), sold: false };
}

export function createShop(random) {
  const tiles = [];
  for (let i = 0; i < SHOP_SIZE; i += 1) tiles.push(makeTile(random));
  return { tiles, random };
}

/** Fill every sold slot with a fresh tile. Called after a purchase. */
export function restockSold(shop) {
  for (let i = 0; i < shop.tiles.length; i += 1) {
    if (shop.tiles[i].sold) shop.tiles[i] = makeTile(shop.random);
  }
}

/** Replace the whole shop (a new round, or a paid restock). */
export function restockAll(shop) {
  for (let i = 0; i < shop.tiles.length; i += 1) shop.tiles[i] = makeTile(shop.random);
}

/** The rack: the letters the player owns, at most RACK_MAX. */
export function createRack() {
  return [];
}

/**
 * Buy the tile at `index` into the rack. Returns an object saying what happened:
 * { ok: true } or { ok: false, reason } where reason is 'broke', 'full' or 'sold'.
 */
export function buyTile(shop, rack, coins, index) {
  const tile = shop.tiles[index];
  if (!tile || tile.sold) return { ok: false, reason: 'sold' };
  if (rack.length >= RACK_MAX) return { ok: false, reason: 'full' };
  if (coins < tile.price) return { ok: false, reason: 'broke' };
  tile.sold = true;
  rack.push(tile.letter);
  restockSold(shop);
  return { ok: true, price: tile.price, letter: tile.letter };
}

/**
 * What a word pays, before it is sold. Returns null when the spelling is too
 * short; otherwise { value, bonus, rare, total, valid }.
 */
export function priceWord(spelling) {
  const letters = spelling.toUpperCase().split('');
  const value = letters.reduce((sum, letter) => sum + (LETTER_VALUES[letter] || 0), 0);
  const bonus = letters.length * LENGTH_BONUS_PER_LETTER;
  const rare = letters.some((letter) => RARE_LETTERS.has(letter));
  let total = value + bonus;
  if (rare) total *= 2;
  return { value, bonus, rare, total, valid: isWord(spelling) };
}

/**
 * Sell the spelling: letters leave the rack, coins are paid. Returns
 * { ok, earned, message, ...price } — ok is false for a bad word, and the
 * caller applies the invalid-word penalty itself.
 */
export function sellWord(rack, spelling) {
  const priced = priceWord(spelling);
  if (!priced.valid) return { ...priced, ok: false, earned: 0 };
  // Take the spelled letters out of the rack, in the order they were spelled.
  for (const letter of spelling.toUpperCase()) {
    const at = rack.indexOf(letter);
    if (at !== -1) rack.splice(at, 1);
  }
  return { ...priced, ok: true, earned: priced.total };
}

export { createRandom };
