// Letter Bazaar's state: one plain object both the live game and the
// screenshot scenes build from, so a staged scene is a real game state.
import { START_COINS, ROUND_SECONDS, createRandom } from './config.js';
import { createShop, createRack } from './shop.js';

/** A fresh game: 20 coins, round 1, a full shop, an empty rack. */
export function createState(seed) {
  const random = createRandom(seed);
  return {
    coins: START_COINS,
    score: 0,
    round: 1,
    timeLeft: ROUND_SECONDS,
    shop: createShop(random),
    rack: createRack(),
    /** The word being spelled: rack indices, in spelling order. */
    tray: [],
    feedback: null,
    preview: null,
    tossing: false,
    wordsSold: 0,
    bestWord: null,
    roundsCleared: 0,
    won: false,
    best: 0,
    random,
  };
}

/** Remember the best-paying word sold so far. */
export function noteBestWord(state, word, earned) {
  if (!state.bestWord || earned > state.bestWord.earned) {
    state.bestWord = { word, earned };
  }
}
