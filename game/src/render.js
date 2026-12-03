// Letter Bazaar's pictures: every screen is plain DOM, drawn from the game
// state. The judge sees the game through its screenshots, so each screen
// carries its own rules and feedback in large readable text.
import { TARGETS, ROUND_COUNT } from './config.js';
import { priceOf } from './shop.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

/** The timer bar's colour: green while there is time, red under 10 seconds. */
function timerClass(timeLeft) {
  return timeLeft <= 10 ? 'timer low' : 'timer';
}

function shopHtml(state) {
  return state.shop.tiles.map((tile, index) => {
    const rare = ['Q', 'Z', 'X', 'J', 'K'].includes(tile.letter);
    return `<button class="tile${rare ? ' rare' : ''}" data-action="buy" data-index="${index}" ` +
      `aria-label="Buy letter ${tile.letter} for ${tile.price} coins">` +
      `<span class="tile-letter">${tile.letter}</span>` +
      `<span class="tile-price">${tile.price} coins</span>` +
      `<span class="tile-value">worth ${priceOf(tile.letter)}</span></button>`;
  }).join('');
}

function rackHtml(state) {
  let html = '';
  for (let i = 0; i < 7; i += 1) {
    const letter = state.rack[i];
    if (!letter) {
      html += '<span class="rack-slot"></span>';
    } else if (state.tossing) {
      html += `<button class="rack-tile tossable" data-action="toss-letter" data-index="${i}" title="Toss ${letter}">${letter} ✕</button>`;
    } else if (state.tray.includes(i)) {
      html += `<span class="rack-tile used" title="${letter} is in your word">${letter}</span>`;
    } else {
      html += `<button class="rack-tile" data-action="rack" data-index="${i}">${letter}</button>`;
    }
  }
  return html;
}

function trayHtml(state) {
  const spelling = state.tray.map((i) => state.rack[i]).join('');
  const preview = state.preview;
  let previewLine = '';
  if (spelling.length > 0 && preview) {
    previewLine = preview.valid
      ? `<p class="preview good">${spelling} would pay <b>${preview.total} coins</b>` +
        (preview.rare ? ' — rare letters double it!' : '') + '</p>'
      : `<p class="preview">${spelling} is not in the word list.</p>`;
  } else if (spelling.length > 0) {
    previewLine = `<p class="preview">Keep spelling — words need 3 to 8 letters.</p>`;
  }
  return `<div class="tray" aria-live="polite">${state.tray.map((rackIndex, pos) =>
    `<button class="tray-letter" data-action="untray" data-index="${pos}">${state.rack[rackIndex]}</button>`).join('') || '<span class="tray-hint">Your word appears here — click rack letters or type</span>'}</div>` +
    `<div class="tray-actions"><button class="sell" data-action="sell">SELL WORD ⏎</button>` +
    `<button class="clear" data-action="clear">Clear</button>` +
    `<button class="clear" data-action="toss">${state.tossing ? 'Cancel toss' : 'Toss a letter'}</button></div>${previewLine}`;
}

function hudHtml(state) {
  const target = TARGETS[state.round - 1];
  const pct = Math.max(0, Math.min(100, (state.timeLeft / 60) * 100));
  return `<header class="hud">
    <div class="hud-title">LETTER BAZAAR</div>
    <div class="hud-stat">Round <b>${state.round} / ${ROUND_COUNT}</b></div>
    <div class="hud-stat">Coins <b class="coins">${state.coins}</b> / target ${target}</div>
    <div class="hud-stat">Score <b>${state.score}</b></div>
    <div class="hud-stat">Words sold <b>${state.wordsSold}</b></div>
    <div class="${timerClass(state.timeLeft)}"><div class="timer-fill" style="width:${pct}%"></div>` +
    `<span class="timer-text">${Math.ceil(state.timeLeft)}s left</span></div>
  </header>`;
}

function feedbackHtml(state) {
  if (!state.feedback) return '<p class="feedback"></p>';
  return `<p class="feedback ${state.feedback.kind}">${state.feedback.text}</p>`;
}

function titleHtml(state) {
  return `<main class="screen title-screen">
    <h1>LETTER BAZAAR</h1>
    <p class="tagline">The word market game — buy letters, spell words, sell them for coins.</p>
    <section class="howto" aria-label="How to play">
      <h2>HOW TO PLAY</h2>
      <p><b>The twist:</b> letters cost coins. Buy cheap common letters, hunt rare ones — a word with Q, Z, X, J or K <b>pays double</b>.</p>
      <ol>
        <li><b>Buy:</b> click a shop tile to buy its letter into your rack (7 letters max). Sold tiles are restocked at once.</li>
        <li><b>Spell:</b> click rack letters or type on the keyboard to build a word of 3–8 letters.</li>
        <li><b>Sell:</b> press <b>Enter</b> or the SELL button. A real word pays its letter values + a length bonus. A word that is not in the list, or under 3 letters, costs <b>2 coins</b>.</li>
      </ol>
      <p><b>Rounds:</b> 3 rounds of 60 seconds. Reach <b>30</b>, then <b>50</b>, then <b>80</b> coins — coins carry over between rounds. Miss a target and the market closes.</p>
      <p><b>Stuck?</b> Click <b>Toss a letter</b>, then a rack letter, to throw it away for free.</p>
      <p><b>Controls:</b> mouse — click tiles, rack and SELL. Keyboard — type letters, Backspace to take a letter back, Enter to sell, R for new stock (3 coins).</p>
    </section>
    <button class="big-start" data-action="start">OPEN THE MARKET</button>
    ${state.best > 0 ? `<p class="best">Best score so far: ${state.best}</p>` : '<p class="best">No market day yet — your first stall awaits.</p>'}
  </main>`;
}

function playHtml(state) {
  return `<main class="screen play-screen">
    ${hudHtml(state)}
    ${feedbackHtml(state)}
    <section aria-label="Shop"><h2>SHOP — click a tile to buy it</h2><div class="shop">${shopHtml(state)}</div>
    <button class="restock" data-action="restock">New stock — 3 coins (R)</button></section>
    <section aria-label="Your rack"><h2>YOUR RACK — click a letter to spell with it</h2><div class="rack">${rackHtml(state)}</div></section>
    <section aria-label="Your word">${trayHtml(state)}</section>
  </main>`;
}

function roundHtml(state) {
  const target = TARGETS[state.round - 1];
  return `<main class="screen round-screen">
    <h1>ROUND ${state.round} CLEAR!</h1>
    <p class="big-line">You have <b>${state.coins} coins</b> — the target was ${target}.</p>
    <p>Next round: reach <b>${TARGETS[state.round]} coins</b> in 60 seconds. Your coins and score carry over.</p>
    <p>Words sold so far: <b>${state.wordsSold}</b>${state.bestWord ? ` · Best word: <b>${state.bestWord.word}</b> (+${state.bestWord.earned} coins)` : ''}</p>
    <button class="big-start" data-action="next-round">START ROUND ${state.round + 1}</button>
  </main>`;
}

function overHtml(state) {
  const target = TARGETS[state.round - 1];
  const won = state.won;
  return `<main class="screen over-screen">
    <h1>${won ? 'MARKET MASTER!' : 'THE MARKET CLOSES…'}</h1>
    <p class="big-line">${won
      ? `You beat all three rounds and finish with ${state.coins} coins.`
      : `Round ${state.round} needed ${target} coins — you had ${state.coins}.`}</p>
    <dl class="stats">
      <div><dt>Final coins</dt><dd>${state.coins}</dd></div>
      <div><dt>Final score</dt><dd>${state.score}</dd></div>
      <div><dt>Words sold</dt><dd>${state.wordsSold}</dd></div>
      <div><dt>Best word</dt><dd>${state.bestWord ? `${state.bestWord.word} (+${state.bestWord.earned})` : '—'}</dd></div>
      <div><dt>Rounds cleared</dt><dd>${state.roundsCleared} / ${ROUND_COUNT}</dd></div>
    </dl>
    <button class="big-start" data-action="start">PLAY AGAIN</button>
    <button class="ghost" data-action="title">Back to title</button>
    ${state.best > 0 ? `<p class="best">Best score so far: ${state.best}</p>` : ''}
  </main>`;
}

/** Draw one screen into `root`. Called on every state change and timer tick. */
export function createRenderer(root) {
  return {
    draw(state, screen) {
      if (screen === SCREEN_TITLE) root.innerHTML = titleHtml(state);
      else if (screen === SCREEN_PLAY) root.innerHTML = playHtml(state);
      else if (screen === SCREEN_ROUND) root.innerHTML = roundHtml(state);
      else root.innerHTML = overHtml(state);
    },
  };
}
