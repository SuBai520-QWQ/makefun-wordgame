import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_LETTERS, LETTER_BAG, WORDS } from '../game/src/data.js';
import { createGame, getSuggestions, giveHint, startRound, submitWord } from '../game/src/game.js';

const winningWords = ['STAR', 'ROSE', 'SEED', 'SWAN', 'WILD'];

function play(words) {
  let state = startRound(createGame());
  for (const word of words) {
    const move = submitWord(state, word);
    assert.equal(move.accepted, true, `${word}: ${move.state.message}`);
    state = move.state;
  }
  return state;
}

test('the designed loom supports a complete five-word round and exact scoring', () => {
  const state = play(winningWords);
  assert.equal(state.outcome, 'bloomed');
  assert.equal(state.screen, 'end');
  assert.equal(state.locked, true);
  assert.deepEqual(state.history.map((move) => move.points), [40, 69, 74, 67, 72]);
  assert.equal(state.score, 322);
  assert.deepEqual(state.chain, winningWords);
  assert.equal(state.turn, 5);
  assert.equal(submitWord(state, 'AIR').accepted, false);
  assert.equal(giveHint(state), state);
});

test('every distinct shared letter returns once, even with repeated letters', () => {
  const before = play(['STAR', 'ROSE']);
  assert.equal(before.bank.E, 2);
  const after = submitWord(before, 'SEED').state;
  assert.equal(after.bank.E, 1, 'spend two E tiles, save exactly one');
  assert.equal(after.bank.S, before.bank.S, 'spend and save S');
  assert.equal(after.bank.D, 0, 'D is spent because it was not in ROSE');
  assert.deepEqual(after.history.at(-1).returned, ['S', 'E']);
  assert.deepEqual(after.history.at(-1).drawn, ['A', 'W']);
});

test('first word saves its final letter, draws two tiles, and leaves the input state intact', () => {
  const before = startRound(createGame());
  const snapshot = structuredClone(before);
  const after = submitWord(before, '  star  ').state;
  assert.deepEqual(before, snapshot);
  assert.deepEqual(after.lastReturned, ['R']);
  assert.equal(after.bank.R, 1);
  assert.equal(after.bank.S, 1, 'the S comes from the visible draw');
  assert.equal(after.bank.T, 0);
  assert.equal(after.bank.E, 2);
  assert.equal(after.score, 40);
});

test('invalid guesses spend no tiles or turns and do not silently remove punctuation', () => {
  const initial = startRound(createGame());
  for (const [word, reason] of [['', 'format'], ['a', 'format'], ['STAR!', 'format'], ['a b c', 'format'], ['123', 'format'], ['abcdefghij', 'format'], ['ZZZ', 'unknown'], ['TREE', 'letters']]) {
    const result = submitWord(initial, word);
    assert.equal(result.accepted, false, word);
    assert.equal(result.reason, reason, word);
    assert.equal(result.state.turn, 0);
    assert.equal(result.state.score, 0);
    assert.deepEqual(result.state.bank, initial.bank);
    assert.deepEqual(result.state.bag, initial.bag);
  }
});

test('repeated words and words without a bridge get specific feedback', () => {
  const state = play(['STAR', 'ROSE']);
  assert.equal(submitWord(state, 'ROSE').reason, 'repeat');
  const disconnected = { ...state, bank: { I: 1, N: 1, K: 1 } };
  assert.equal(submitWord(disconnected, 'INK').reason, 'bridge');
  assert.deepEqual(getSuggestions(disconnected), []);
});

test('running out of legal words ends honestly and can be restarted', () => {
  let state = startRound(createGame());
  while (state.screen === 'play') {
    const [word] = getSuggestions(state);
    assert.ok(word, 'an active round always offers at least one legal move');
    state = submitWord(state, word).state;
  }
  assert.equal(state.outcome, 'stranded');
  assert.ok(state.turn > 0 && state.turn < 5);
  assert.match(state.message, /No unused word fits/);
  const restart = startRound(createGame());
  assert.equal(restart.score, 0);
  assert.deepEqual(restart.chain, []);
  assert.equal(restart.bag.length, LETTER_BAG.length);
});

test('suggestions and hints use only playable unused words and cost nothing', () => {
  const state = play(['STAR', 'ROSE']);
  const snapshot = structuredClone(state);
  for (const word of getSuggestions(state, WORDS.length)) {
    assert.equal(submitWord(state, word).accepted, true, word);
  }
  const hinted = giveHint(state);
  assert.ok(hinted.hint);
  assert.equal(hinted.score, state.score);
  assert.equal(hinted.turn, state.turn);
  assert.deepEqual(hinted.bank, state.bank);
  assert.deepEqual(state, snapshot);
});

test('lexicon, fresh rounds, and opening supply remain independent', () => {
  assert.equal(new Set(WORDS).size, WORDS.length);
  assert.ok(WORDS.every((word) => /^[A-Z]{3,9}$/.test(word)));
  const first = createGame();
  first.bag.shift();
  first.bank.A = 99;
  const second = createGame();
  assert.equal(second.bank.A, 1);
  assert.equal(second.bag.length, LETTER_BAG.length);
  assert.equal(INITIAL_LETTERS.length, 9);
  assert.equal(submitWord(second, 'STAR').reason, 'inactive');
});
