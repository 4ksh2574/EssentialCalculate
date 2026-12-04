import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_CALC_STATE,
  evaluateEquals,
  formatNumberString,
  getDisplayParts,
  inputBackspace,
  inputDigit,
  inputOperator,
  inputPercent,
  inputScientific,
  inputToggleSign,
  selectExpressionToken,
} from './calculator';

function typeDigits(state = INITIAL_CALC_STATE, str: string) {
  let s = state;
  for (const ch of str) {
    s = inputDigit(s, ch);
  }
  return s;
}

test('basic multiplication 175 x 5 = 875 with live preview', () => {
  let s = typeDigits(INITIAL_CALC_STATE, '175');
  s = inputOperator(s, '×');
  s = typeDigits(s, '5');

  const preview = getDisplayParts(s, 'DEG', true);
  assert.equal(preview.mainValue, '5');
  assert.equal(preview.previewResult, '875');

  const { nextState, historyEntry } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.evaluatedResult, '875');
  assert.deepEqual(historyEntry, { expression: '175 × 5', result: '875' });
});

test('percent calculation 26% x 5 = 1.3', () => {
  let s = typeDigits(INITIAL_CALC_STATE, '26');
  s = inputPercent(s);
  const pctPreview = getDisplayParts(s, 'DEG', true);
  assert.equal(pctPreview.mainValue, '26%');
  assert.equal(pctPreview.previewResult, '0.26');

  s = inputOperator(s, '×');
  s = typeDigits(s, '5');
  const { nextState } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.evaluatedResult, '1.3');
});

test('scientific TAN(6) in DEG matches exact 14-decimal output', () => {
  let s = inputScientific(INITIAL_CALC_STATE, 'TAN');
  s = inputDigit(s, '6');
  s = inputScientific(s, ')');

  const live = getDisplayParts(s, 'DEG', true);
  assert.equal(live.mainValue, '0.10510423526568');

  const { nextState, historyEntry } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.evaluatedResult, '0.10510423526568');
  assert.deepEqual(historyEntry, { expression: 'TAN(6)', result: '0.10510423526568' });
});

test('scientific LOG(9) matches exact output', () => {
  let s = inputScientific(INITIAL_CALC_STATE, 'LOG');
  s = inputDigit(s, '9');
  s = inputScientific(s, ')');
  const { nextState } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.evaluatedResult, '0.95424250943932');
});

test('operator precedence and parentheses', () => {
  let s = typeDigits(INITIAL_CALC_STATE, '2');
  s = inputOperator(s, '+');
  s = typeDigits(s, '3');
  s = inputOperator(s, '×');
  s = typeDigits(s, '4');
  const { nextState } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.evaluatedResult, '14');
});

test('factorial, power, toggle sign, and backspace', () => {
  let s = typeDigits(INITIAL_CALC_STATE, '5');
  s = inputScientific(s, '!');
  const factRes = evaluateEquals(s, 'DEG');
  assert.equal(factRes.nextState.evaluatedResult, '120');

  let p = typeDigits(INITIAL_CALC_STATE, '2');
  p = inputScientific(p, 'x^y');
  p = typeDigits(p, '10');
  const powRes = evaluateEquals(p, 'DEG');
  assert.equal(powRes.nextState.evaluatedResult, '1024');

  let neg = typeDigits(INITIAL_CALC_STATE, '42');
  neg = inputToggleSign(neg);
  assert.equal(neg.currentInput, '-42');
  neg = inputBackspace(neg);
  assert.equal(neg.currentInput, '-4');
});

test('mid-expression negation 64324 + -32 = 64292', () => {
  let s = typeDigits(INITIAL_CALC_STATE, '64324');
  s = inputOperator(s, '+');
  s = typeDigits(s, '32');
  s = inputToggleSign(s);
  const parts = getDisplayParts(s, 'DEG', true);
  assert.equal(parts.mainValue, '-32');
  assert.equal(parts.previewResult, '64292');
  const { nextState } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.evaluatedResult, '64292');
});

test('tap any number above to edit operand inline and re-evaluate', () => {
  let s = typeDigits(INITIAL_CALC_STATE, '653');
  s = inputOperator(s, '+');
  s = typeDigits(s, '645');
  const { nextState: done } = evaluateEquals(s, 'DEG');
  assert.equal(done.evaluatedResult, '1298');

  // Tap first operand (index 0: '653')
  let editing = selectExpressionToken(done, 0);
  assert.equal(editing.editingTokenIndex, 0);
  editing = typeDigits(editing, '700');

  const live = getDisplayParts(editing, 'DEG', true);
  assert.equal(live.mainValue, '700');
  assert.equal(live.previewResult, '1345');

  const { nextState: updated, historyEntry } = evaluateEquals(editing, 'DEG');
  assert.equal(updated.evaluatedResult, '1345');
  assert.deepEqual(historyEntry, { expression: '700 + 645', result: '1345' });
});

test('division by zero produces Error state', () => {
  let s = typeDigits(INITIAL_CALC_STATE, '9');
  s = inputOperator(s, '÷');
  s = typeDigits(s, '0');
  const { nextState, historyEntry } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.error, 'Error');
  assert.equal(historyEntry, null);
});

test('comma formatting handles large numbers and decimals', () => {
  assert.equal(formatNumberString('997995558'), '997,995,558');
  assert.equal(formatNumberString('8613.25'), '8,613.25');
  assert.equal(formatNumberString('-12345'), '-12,345');
});
