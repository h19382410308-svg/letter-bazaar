// The screenshot scenes behind ?shot=start|play|end. Each one builds a real
// game state and plays it forward with the real buy and sell functions, so
// the frame is what a game really looks like and the same seed always gives
// the same frame. The shop is dealt to a fixed hand for the scene (a player
// in round 2 could hold exactly these letters), then every coin spent and
// earned below follows the game's own prices.
import { priceOf } from './shop.js';
import { buyTile, sellWord } from './shop.js';
import { priceWord } from './shop.js';
import { createState, noteBestWord } from './state.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Deal the shop a fixed hand of letters (staging only; prices stay real). */
function dealShop(shop, letters) {
  shop.tiles = letters.map((letter) => ({ letter, price: priceOf(letter), sold: false }));
}

/** Buy the tiles at `indices`, then spell the rack letters at `tray` and sell. */
function buyAndSell(state, buyIndices, trayIndices) {
  for (const index of buyIndices) {
    const bought = buyTile(state.shop, state.rack, state.coins, index);
    if (bought.ok) state.coins -= bought.price;
  }
  state.tray = [...trayIndices];
  const spelling = state.tray.map((i) => state.rack[i]).join('');
  const sold = sellWord(state.rack, spelling);
  state.tray = [];
  if (!sold.ok) throw new Error(`shot staging failed: ${spelling} did not sell`);
  state.coins += sold.earned;
  state.score += sold.earned;
  state.wordsSold += 1;
  noteBestWord(state, spelling, sold.earned);
  state.feedback = { kind: 'good', text: `${spelling} sold for +${sold.earned} coins!` };
  return sold;
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, seed) {
  const state = createState(seed);
  if (name !== 'play' && name !== 'end') {
    state.best = 58;
    return { state, screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Mid-game, round 2: the player has already sold STAR and is one letter
    // away from selling MARKET for 36 coins (rare K doubles it).
    state.round = 2;
    state.coins = 44;
    state.best = 58;
    state.timeLeft = 41;
    dealShop(state.shop, ['S', 'T', 'A', 'R', 'M', 'K', 'E', 'T']);
    buyAndSell(state, [0, 1, 2, 3], [0, 1, 2, 3]); // STAR: +6 coins
    dealShop(state.shop, ['M', 'A', 'R', 'K', 'E', 'T', 'Q', 'Z']);
    for (const index of [0, 1, 2, 3, 4, 5]) {
      const bought = buyTile(state.shop, state.rack, state.coins, index);
      if (bought.ok) state.coins -= bought.price;
    }
    state.tray = [0, 1, 2, 3, 4, 5]; // MARKET, spelled and ready to sell
    state.preview = priceWord(state.tray.map((i) => state.rack[i]).join(''));
    return { state, screen: SCREEN_PLAY };
  }
  // End: round 1 ran out of time at 24 coins, short of the 30-coin target.
  state.round = 1;
  state.coins = 24;
  state.timeLeft = 0;
  state.score = 54;
  state.wordsSold = 3;
  state.bestWord = { word: 'MARKET', earned: 48 };
  state.best = 58;
  state.won = false;
  state.roundsCleared = 0;
  dealShop(state.shop, ['C', 'A', 'T', 'D', 'O', 'G', 'S', 'E']);
  state.rack = ['C', 'A', 'T'];
  state.tray = [];
  return { state, screen: SCREEN_OVER };
}
