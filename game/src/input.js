// Letter Bazaar's input: one delegated click handler on the app root plus one
// keyboard listener. Clicks and keys both become plain action objects that
// main.js reads once a frame, so the game logic never touches the DOM.
import { MAX_WORD } from './config.js';

export const ACTION_START = 'start';
export const ACTION_TITLE = 'title';
export const ACTION_BUY = 'buy';
export const ACTION_RACK = 'rack';
export const ACTION_UNTRAY = 'untray';
export const ACTION_SELL = 'sell';
export const ACTION_CLEAR = 'clear';
export const ACTION_RESTOCK = 'restock';
export const ACTION_NEXT_ROUND = 'next-round';
export const ACTION_TYPE = 'type';
export const ACTION_BACKSPACE = 'backspace';

/** Attach the listeners; returns { takeActions } which drains the queue. */
export function createInput(root) {
  const queue = [];

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const index = button.dataset.index === undefined ? -1 : Number.parseInt(button.dataset.index, 10);
    queue.push({ type: action, index });
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter') {
      queue.push({ type: ACTION_SELL, index: -1 });
      event.preventDefault();
    } else if (key === 'Backspace') {
      queue.push({ type: ACTION_BACKSPACE, index: -1 });
      event.preventDefault();
    } else if (key.length === 1 && /[a-zA-Z]/.test(key)) {
      queue.push({ type: ACTION_TYPE, letter: key.toUpperCase() });
    } else if (key === 'r' || key === 'R') {
      queue.push({ type: ACTION_RESTOCK, index: -1 });
    }
  });

  return {
    /** Drain the actions queued since the last call. */
    takeActions() {
      return queue.splice(0, queue.length);
    },
  };
}

export { MAX_WORD };
