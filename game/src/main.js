// Letter Bazaar's boot and one loop: input is drained every frame, the round
// timer ticks in real time, and the renderer paints the state. The game moves
// between four screens: title, play, round-clear and game over.
//
// ?seed=N fixes the shop's deals. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { INVALID_PENALTY, MIN_WORD, RESTOCK_COST, ROUND_COUNT, ROUND_SECONDS, TARGETS } from './config.js';
import { buyTile, priceWord, restockAll, sellWord } from './shop.js';
import { createState, noteBestWord } from './state.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const root = document.getElementById('app');
const status = document.getElementById('status');
const renderer = createRenderer(root);
const BEST_KEY = 'letter-bazaar.best';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(scene.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(root);
  const state = createState(seed);
  state.best = readBest();
  let screen = SCREEN_TITLE;
  let last = performance.now();
  let lastDrawn = '';

  /** Paint only when something visible changed: re-rendering every frame
   * would replace the buttons under the player's mouse and break clicks. */
  function drawIfChanged() {
    const signature = JSON.stringify({
      screen,
      coins: state.coins,
      score: state.score,
      round: state.round,
      seconds: Math.ceil(state.timeLeft),
      wordsSold: state.wordsSold,
      rack: state.rack,
      tray: state.tray,
      shop: state.shop.tiles.map((t) => `${t.letter}${t.price}`),
      feedback: state.feedback,
      preview: state.preview,
      tossing: state.tossing,
      bestWord: state.bestWord,
      roundsCleared: state.roundsCleared,
      won: state.won,
      best: state.best,
    });
    if (signature !== lastDrawn) {
      lastDrawn = signature;
      renderer.draw(state, screen);
    }
  }

  function announce(message) {
    status.textContent = message;
  }

  function refreshPreview() {
    const spelling = state.tray.map((i) => state.rack[i]).join('');
    state.preview = spelling.length === 0 ? null : priceWord(spelling);
  }

  function startGame() {
    const fresh = createState(seed);
    Object.assign(state, fresh);
    state.best = readBest();
    screen = SCREEN_PLAY;
    announce(`Playing round 1. Reach ${TARGETS[0]} coins in ${ROUND_SECONDS} seconds.`);
  }

  function endGame(won) {
    state.won = won;
    state.roundsCleared = won ? ROUND_COUNT : state.round - 1;
    screen = SCREEN_OVER;
    if (state.score > state.best) {
      state.best = state.score;
      saveBest(state.best);
    }
    announce(won
      ? `You win! Final score ${state.score}, ${state.coins} coins.`
      : `Game over. Final score ${state.score}, ${state.coins} coins.`);
  }

  function roundClear() {
    state.roundsCleared = state.round;
    screen = SCREEN_ROUND;
    announce(`Round ${state.round} clear with ${state.coins} coins.`);
  }

  function nextRound() {
    state.round += 1;
    state.timeLeft = ROUND_SECONDS;
    state.tray = [];
    state.rack = [];
    state.feedback = { kind: 'good', text: `Round ${state.round}: reach ${TARGETS[state.round - 1]} coins!` };
    state.preview = null;
    restockAll(state.shop);
    screen = SCREEN_PLAY;
    announce(`Round ${state.round}. Reach ${TARGETS[state.round - 1]} coins.`);
  }

  function endRound() {
    if (state.coins >= TARGETS[state.round - 1]) {
      if (state.round === ROUND_COUNT) endGame(true);
      else roundClear();
    } else {
      endGame(false);
    }
  }

  function sell() {
    const spelling = state.tray.map((i) => state.rack[i]).join('');
    if (spelling.length < MIN_WORD) {
      state.feedback = { kind: 'bad', text: `"${spelling || '…'}" is too short — words need at least ${MIN_WORD} letters. −${INVALID_PENALTY} coins.` };
      state.coins = Math.max(0, state.coins - INVALID_PENALTY);
      state.tray = [];
      refreshPreview();
      announce(state.feedback.text);
      return;
    }
    const sold = sellWord(state.rack, spelling);
    state.tray = [];
    if (!sold.ok) {
      state.feedback = { kind: 'bad', text: `"${spelling}" is not in the word list. −${INVALID_PENALTY} coins.` };
      state.coins = Math.max(0, state.coins - INVALID_PENALTY);
      announce(state.feedback.text);
    } else {
      state.coins += sold.earned;
      state.score += sold.earned;
      state.wordsSold += 1;
      noteBestWord(state, spelling, sold.earned);
      state.feedback = {
        kind: 'good',
        text: `${spelling} sold for +${sold.earned} coins!` + (sold.rare ? ' Rare letters doubled it!' : ''),
      };
      announce(state.feedback.text);
    }
    refreshPreview();
  }

  function handleActions() {
    for (const action of input.takeActions()) {
      if (action.type === 'start') {
        if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      } else if (action.type === 'title') {
        screen = SCREEN_TITLE;
        announce('Letter Bazaar. Press Enter or click to start.');
      } else if (action.type === 'next-round') {
        if (screen === SCREEN_ROUND) nextRound();
      } else if (screen !== SCREEN_PLAY) {
        // Keys and clicks do nothing on the other screens except the buttons above.
        if (action.type === 'sell' && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
      } else if (action.type === 'buy') {
        const bought = buyTile(state.shop, state.rack, state.coins, action.index);
        if (bought.ok) {
          state.coins -= bought.price;
          state.feedback = { kind: '', text: `Bought ${bought.letter} for ${bought.price} coins.` };
        } else if (bought.reason === 'broke') {
          state.feedback = { kind: 'bad', text: 'Not enough coins for that tile.' };
        } else if (bought.reason === 'full') {
          state.feedback = { kind: 'bad', text: 'Your rack is full — sell a word first.' };
        }
      } else if (action.type === 'rack') {
        if (!state.tray.includes(action.index) && state.tray.length < 8) {
          state.tray.push(action.index);
          refreshPreview();
        }
      } else if (action.type === 'untray') {
        state.tray.splice(action.index, 1);
        refreshPreview();
      } else if (action.type === 'type') {
        const at = state.rack.findIndex((letter, i) => letter === action.letter && !state.tray.includes(i));
        if (at !== -1 && state.tray.length < 8) {
          state.tray.push(at);
          refreshPreview();
        }
      } else if (action.type === 'backspace') {
        state.tray.pop();
        refreshPreview();
      } else if (action.type === 'sell') {
        sell();
      } else if (action.type === 'clear') {
        state.tray = [];
        state.tossing = false;
        refreshPreview();
      } else if (action.type === 'toss') {
        state.tossing = !state.tossing;
        state.tray = [];
        refreshPreview();
      } else if (action.type === 'toss-letter') {
        const gone = state.rack.splice(action.index, 1)[0];
        state.tray = state.tray.filter((i) => i !== action.index).map((i) => (i > action.index ? i - 1 : i));
        state.tossing = false;
        state.feedback = { kind: '', text: `Tossed ${gone} — the rack has room again.` };
        refreshPreview();
      } else if (action.type === 'restock') {
        if (state.coins >= RESTOCK_COST) {
          state.coins -= RESTOCK_COST;
          restockAll(state.shop);
          state.feedback = { kind: '', text: 'Fresh stock on the shelves.' };
        } else {
          state.feedback = { kind: 'bad', text: `New stock costs ${RESTOCK_COST} coins.` };
        }
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      state.timeLeft -= elapsed;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        drawIfChanged();
        endRound();
      }
    }
    drawIfChanged();
  }

  // Leaving the tab pauses the clock rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last = performance.now();
  });

  announce('Letter Bazaar. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
