import { createGame, giveHint, startRound, submitWord } from './game.js';
import { render } from './ui.js';

let state = createGame();
let screenOverride = null;
let draft = '';

function draw(focusSelector = 'h1') {
  render(state, screenOverride);
  const input = document.querySelector('#word-input');
  if (input) input.value = draft;
  requestAnimationFrame(() => {
    const target = document.querySelector(focusSelector);
    if (target?.tagName === 'H1') target.tabIndex = -1;
    target?.focus({ preventScroll: true });
  });
}

function begin() {
  state = startRound(createGame());
  screenOverride = null;
  draft = '';
  draw('#word-input');
}

function closeHelp() {
  screenOverride = null;
  draw(state.screen === 'play' ? '#word-input' : 'h1');
}

document.addEventListener('input', (event) => {
  if (event.target.id === 'word-input') draft = event.target.value;
});

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action], [data-word]');
  if (!target) return;
  const action = target.dataset.action;
  if (target.dataset.word) {
    const input = document.querySelector('#word-input');
    if (input) { draft = target.dataset.word; input.value = draft; input.focus(); }
    return;
  }
  if (action === 'start' || action === 'restart') begin();
  if (action === 'home') { state = createGame(); screenOverride = null; draft = ''; draw(); }
  if (action === 'howto') { screenOverride = 'how'; draw(); }
  if (action === 'close-help') closeHelp();
  if (action === 'hint') { state = giveHint(state); draw('#word-input'); }
});

document.addEventListener('submit', (event) => {
  if (!event.target.matches('[data-action="submit-word"]')) return;
  event.preventDefault();
  const input = event.target.querySelector('input');
  const result = submitWord(state, input.value);
  state = result.state;
  if (result.accepted) draft = '';
  draw(result.complete ? 'h1' : '#word-input');
});

document.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'h' && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.repeat && !event.target.closest('input, textarea, [contenteditable]')) {
    event.preventDefault();
    screenOverride = 'how'; draw();
  }
  if (event.key === 'Escape' && screenOverride) { event.preventDefault(); closeHelp(); }
});

draw();
