import { INITIAL_LETTERS, LETTER_BAG, ROUND_LENGTH, WORDS } from './data.js';

const wordSet = new Set(WORDS);

function countLetters(word) {
  const counts = {};
  for (const letter of word) counts[letter] = (counts[letter] ?? 0) + 1;
  return counts;
}

function canSpend(word, bank) {
  const need = countLetters(word);
  return Object.entries(need).every(([letter, count]) => (bank[letter] ?? 0) >= count);
}

function lettersInCommon(a, b) {
  return [...new Set(a)].filter((letter) => b.includes(letter));
}

export function scoreWord(state, word) {
  const shared = lettersInCommon(word, state.chain.at(-1) ?? '');
  const lengthPoints = word.length * 10;
  const bridgePoints = shared.length * 12;
  const chainPoints = state.turn * 5;
  return { shared, lengthPoints, bridgePoints, chainPoints, points: lengthPoints + bridgePoints + chainPoints };
}

export function createGame() {
  return {
    screen: 'intro',
    bank: countLetters(INITIAL_LETTERS),
    bag: [...LETTER_BAG],
    chain: [],
    history: [],
    score: 0,
    turn: 0,
    lastReturned: [],
    message: 'The loom is ready. Choose a first thread.',
    messageTone: 'neutral',
    hint: null,
    locked: false,
    outcome: null
  };
}

export function startRound(state) {
  return { ...state, screen: 'play', message: 'Choose a first word. Its last letter returns to your loom.', messageTone: 'neutral', hint: null };
}

export function getSuggestions(state, limit = 4) {
  const previous = state.chain.at(-1) ?? '';
  const candidates = WORDS.filter((word) => !state.chain.includes(word) && canSpend(word, state.bank)
    && (!previous || lettersInCommon(word, previous).length > 0));
  return candidates
    .sort((a, b) => scoreWord(state, b).points - scoreWord(state, a).points || a.localeCompare(b))
    .slice(0, limit);
}

export function submitWord(state, rawWord) {
  const word = rawWord.trim().toUpperCase();
  if (state.locked || state.screen !== 'play') return { state, accepted: false, reason: 'inactive' };
  function reject(message, reason) {
    return { state: { ...state, message, messageTone: 'warn', hint: null }, accepted: false, reason };
  }
  if (!/^[A-Z]{3,9}$/.test(word)) return reject('Use 3–9 letters, without spaces, numbers or punctuation.', 'format');
  const previous = state.chain.at(-1) ?? '';
  if (!wordSet.has(word)) return reject(`${word.toLowerCase()} is outside our ${WORDS.length}-word loom. Try a suggestion or see the word list in Help.`, 'unknown');
  if (state.chain.includes(word)) return reject('That thread is already woven. Choose a different word.', 'repeat');
  if (!canSpend(word, state.bank)) return reject('You need every tile in that word, including repeated letters. Check the loom.', 'letters');
  const scoring = scoreWord(state, word);
  if (previous && !scoring.shared.length) return reject(`Share at least one letter with ${previous} to keep the kinship.`, 'bridge');

  const nextBank = { ...state.bank };
  for (const [letter, count] of Object.entries(countLetters(word))) nextBank[letter] -= count;
  const returned = previous ? scoring.shared : [word.at(-1)];
  for (const letter of returned) nextBank[letter] = (nextBank[letter] ?? 0) + 1;
  const drawn = state.bag.slice(0, 2);
  for (const letter of drawn) nextBank[letter] = (nextBank[letter] ?? 0) + 1;
  const turn = state.turn + 1;
  const nextState = {
    ...state,
    bank: nextBank,
    bag: state.bag.slice(drawn.length),
    chain: [...state.chain, word],
    history: [...state.history, { word, returned, drawn, ...scoring }],
    score: state.score + scoring.points,
    turn,
    lastReturned: returned,
    message: `+${scoring.points}: ${scoring.lengthPoints} letters + ${scoring.bridgePoints} shared + ${scoring.chainPoints} chain. Saved ${returned.join(' · ')}; drew ${drawn.join(' · ')}.`,
    messageTone: 'good',
    hint: null
  };
  const bloomed = turn >= ROUND_LENGTH;
  const stranded = !bloomed && getSuggestions(nextState, 1).length === 0;
  const complete = bloomed || stranded;
  if (complete) {
    nextState.screen = 'end';
    nextState.locked = true;
    nextState.outcome = bloomed ? 'bloomed' : 'stranded';
    nextState.message = bloomed ? `Five words woven. Your chain bloomed with ${nextState.score} points.` : `No unused word fits. Your ${turn}-word chain earned ${nextState.score} points.`;
  }
  return { state: nextState, accepted: true, word, points: scoring.points, complete };
}

export function giveHint(state) {
  if (state.screen !== 'play' || state.locked) return state;
  const [word] = getSuggestions(state, 1);
  if (!word) return state;
  return { ...state, hint: word, message: `Try ${word.toLowerCase()}: it fits your tiles${state.turn ? ' and shares a letter with your last word' : ''}.`, messageTone: 'hint' };
}
