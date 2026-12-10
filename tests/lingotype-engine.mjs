import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSentence,
  tokenize,
  alignTokens,
  analyzeInput,
  determineCurrentTarget,
  getCorrectionRange,
  getHint,
  applyFullWordHint,
  isComplete
} from '../js/lingotype-sentence-practice.mjs';

const target = 'The policy has sparked widespread controversy.';
const types = input => analyzeInput(input, target, { submitted: true }).alignment.map(item => item.type);

test('normalize ignores case, edge and repeated spaces, and final punctuation', () => {
  assert.equal(normalizeSentence('  THE   policy has sparked widespread controversy?!  '),
    normalizeSentence(target));
});

test('normalize treats smart apostrophes and quotation marks like straight ones', () => {
  assert.equal(normalizeSentence('“She can’t”'), normalizeSentence('"She can\'t"'));
  assert.equal(normalizeSentence('“She can’t.”'), normalizeSentence('"She can\'t"'));
});

test('normalize keeps word order and internal punctuation meaningful', () => {
  assert.notEqual(normalizeSentence('policy the'), normalizeSentence('the policy'));
  assert.notEqual(normalizeSentence('wait, please'), normalizeSentence('wait please'));
});

test('tokenize retains source offsets while normalizing terminal punctuation', () => {
  assert.deepEqual(tokenize('  Hello   world!').map(({ comparable, start, end }) => [comparable, start, end]),
    [['hello', 2, 7], ['world', 10, 16]]);
});

test('fully correct sentence aligns as matches', () => {
  assert.deepEqual(types(target), Array(6).fill('match'));
});

test('a misspelled word is one substitution', () => {
  assert.deepEqual(types('The policy has spakred widespread controversy.'),
    ['match', 'match', 'match', 'substitution', 'match', 'match']);
});

test('a missing word does not shift all following words', () => {
  const analysis = analyzeInput('The policy sparked widespread controversy.', target, { submitted: true });
  assert.deepEqual(analysis.alignment.map(item => item.type),
    ['match', 'match', 'deletion', 'match', 'match', 'match']);
  assert.equal(analysis.alignment[2].targetIndex, 2);
});

test('an extra word is one insertion', () => {
  assert.deepEqual(types('The policy really has sparked widespread controversy.'),
    ['match', 'match', 'insertion', 'match', 'match', 'match', 'match']);
});

test('a changed middle word is one substitution', () => {
  assert.deepEqual(types('The policy has caused widespread controversy.'),
    ['match', 'match', 'match', 'substitution', 'match', 'match']);
});

test('the unfinished current word stays pending before Space', () => {
  const analysis = analyzeInput('The policy has spa', target, { caretIndex: 18 });
  assert.deepEqual(analysis.wordStates.map(word => word.type),
    ['match', 'match', 'match', 'pending']);
});

test('unfinished recall aligns to the target prefix, not the final word', () => {
  const english = 'Their decision came as a complete surprise to us.';
  const input = 'Their decision came as a complete surprize ';
  const analysis = analyzeInput(input, english);
  assert.equal(analysis.wordStates.at(-1).type, 'substitution');
  assert.equal(determineCurrentTarget(input, english).word, 'to');
});

test('Space makes a word eligible without locking its state', () => {
  const before = analyzeInput('The policy has spakred ', target);
  const after = analyzeInput('The policy has sparked ', target);
  assert.equal(before.wordStates[3].type, 'substitution');
  assert.equal(after.wordStates[3].type, 'match');
});

test('a word under the caret is quiet while being edited', () => {
  const input = 'The policy has spakred widespread';
  const analysis = analyzeInput(input, target, { caretIndex: input.indexOf('spakred') + 3 });
  assert.equal(analysis.wordStates[3].type, 'pending');
});

test('Enter exposes an unfinished final error', () => {
  const input = 'The policy has sparked widespread cont';
  assert.equal(analyzeInput(input, target).wordStates.at(-1).type, 'pending');
  assert.equal(analyzeInput(input, target, { submitted: true }).wordStates.at(-1).type, 'substitution');
});

test('hint level 1 reveals first letter and length', () => {
  assert.equal(getHint('sparked', 1), 's _ _ _ _ _ _');
});

test('hint level 2 reveals three letters for a longer word', () => {
  assert.equal(getHint('sparked', 2), 'spa _ _ _ _');
  assert.equal(getHint('has', 2), 'ha _');
});

test('hint level 3 reveals the whole word', () => {
  assert.equal(getHint('sparked', 3), 'sparked');
});

test('full word hint replaces only the partial word and appends a space', () => {
  const input = 'The policy has spa';
  const result = applyFullWordHint(input, 'sparked');
  assert.deepEqual(result, { text: 'The policy has sparked ', caretIndex: 23 });
});

test('full word hint preserves following text and moves caret past its existing space', () => {
  const input = 'The policy has spa widespread';
  const result = applyFullWordHint(input, 'sparked', { caretIndex: 18 });
  assert.equal(result.text, 'The policy has sparked widespread');
  assert.equal(result.text.slice(result.caretIndex), 'widespread');
});

test('full word hint can insert a missing word without swallowing the next one', () => {
  const input = 'The policy sparked widespread controversy';
  const hintTarget = determineCurrentTarget(input, target, { submitted: true });
  const range = getCorrectionRange(input, target, hintTarget);
  const result = applyFullWordHint(input, 'has', { range });
  assert.equal(result.text, 'The policy has sparked widespread controversy');
});

test('correction range isolates the misspelled word', () => {
  const input = 'The policy has spakred widespread controversy';
  const hintTarget = determineCurrentTarget(input, target, { submitted: true });
  const range = getCorrectionRange(input, target, hintTarget);
  assert.equal(input.slice(range.start, range.end), 'spakred');
});

test('normal hint targets the input frontier even when an earlier word is wrong', () => {
  const input = 'The policy has spakred widespread con';
  assert.equal(determineCurrentTarget(input, target).word, 'controversy');
});

test('after submission hint targets the first unresolved target word', () => {
  const input = 'The policy has spakred widespread con';
  assert.equal(determineCurrentTarget(input, target, { submitted: true }).word, 'sparked');
});

test('the user can continue typing after an earlier error', () => {
  const input = 'The policy has spakred widespread con';
  const analysis = analyzeInput(input, target);
  assert.equal(analysis.wordStates[3].type, 'substitution');
  assert.equal(analysis.wordStates[4].type, 'match');
  assert.equal(analysis.wordStates[5].type, 'pending');
});

test('normal hint after Space moves to the next target word', () => {
  assert.equal(determineCurrentTarget('The policy has ', target).word, 'sparked');
});

test('complete accepts normalized equivalent and rejects a missing word', () => {
  assert.equal(isComplete('  the  policy has sparked widespread controversy ', target), true);
  assert.equal(isComplete('The policy sparked widespread controversy.', target), false);
});

test('raw alignment supports its four operation types', () => {
  assert.deepEqual(alignTokens(['a', 'x', 'c'], ['a', 'b', 'c']).map(item => item.type),
    ['match', 'substitution', 'match']);
});
