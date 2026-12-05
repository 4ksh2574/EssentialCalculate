import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_CALC_STATE,
  evaluateEquals,
  getDisplayParts,
  inputBackspace,
  inputDigit,
  inputOperator,
  inputScientific,
  inputVariableOrConstant,
} from './calculator';
import { MATH_CONSTANTS, solveEquationTokens } from './solver';

test('solves linear equations including negative RHS', () => {
  const res1 = solveEquationTokens(['2', '×', 'x', '+', '4', '=', '10'], 'DEG');
  assert.equal(res1.ok, true);
  assert.equal(res1.displayText, 'x = 3');
  assert.deepEqual(res1.answers, ['x = 3']);

  const res2 = solveEquationTokens(['2', '×', 'x', '=', '-', '6'], 'DEG');
  assert.equal(res2.ok, true);
  assert.equal(res2.displayText, 'x = -3');
});

test('solves quadratic equation with multiple real roots and returns all answers', () => {
  const res = solveEquationTokens(['x', '^', '2', '-', '5', '×', 'x', '+', '6', '=', '0'], 'DEG');
  assert.equal(res.ok, true);
  assert.equal(res.displayText, 'x = 2, 3');
  assert.deepEqual(res.answers, ['x₁ = 2', 'x₂ = 3']);
});

test('solves quadratic with repeated root cleanly as a single distinct root', () => {
  const res = solveEquationTokens(['x', '^', '2', '-', '4', '×', 'x', '+', '4', '=', '0'], 'DEG');
  assert.equal(res.ok, true);
  assert.equal(res.displayText, 'x = 2');
  assert.deepEqual(res.answers, ['x = 2']);
});

test('solves quadratic with complex conjugate roots', () => {
  const res = solveEquationTokens(['x', '^', '2', '+', '1', '=', '0'], 'DEG');
  assert.equal(res.ok, true);
  assert.equal(res.displayText, 'x = -i, i');
  assert.deepEqual(res.answers, ['x₁ = -i', 'x₂ = i']);
});

test('solves cubic equation and finds all 3 real roots', () => {
  // (x - 1)(x - 2)(x - 3) = x^3 - 6x^2 + 11x - 6
  const res = solveEquationTokens(
    ['x', '^', '3', '-', '6', '×', 'x', '^', '2', '+', '11', '×', 'x', '-', '6', '=', '0'],
    'DEG',
  );
  assert.equal(res.ok, true);
  assert.equal(res.displayText, 'x = 1, 2, 3');
  assert.deepEqual(res.answers, ['x₁ = 1', 'x₂ = 2', 'x₃ = 3']);
});

test('solves nonlinear trigonometric and exponential equations with multiple roots', () => {
  const trig = solveEquationTokens(['SIN(', 'x', ')', '=', '0.5'], 'DEG');
  assert.equal(trig.ok, true);
  assert.equal(trig.displayText, 'x = 30, 150');
  assert.deepEqual(trig.answers, ['x₁ = 30', 'x₂ = 150']);

  const exp = solveEquationTokens(['2', '^', 'x', '=', '16'], 'DEG');
  assert.equal(exp.ok, true);
  assert.equal(exp.displayText, 'x = 4');
});

test('isolates target variable symbolically in multi-variable equations', () => {
  const forX = solveEquationTokens(['2', '×', 'x', '+', 'y', '=', '10'], 'DEG', 'x');
  assert.equal(forX.ok, true);
  assert.equal(forX.solvedVariable, 'x');
  assert.equal(forX.displayText, 'x = (10 - y) ÷ 2');

  const forY = solveEquationTokens(['2', '×', 'x', '+', 'y', '=', '10'], 'DEG', 'y');
  assert.equal(forY.ok, true);
  assert.equal(forY.solvedVariable, 'y');
  assert.equal(forY.displayText, 'y = 10 - 2x');
});

test('solves 2x2 linear and nonlinear systems showing all solution pairs', () => {
  const linearSys = solveEquationTokens(
    ['x', '+', 'y', '=', '10', ',', 'x', '-', 'y', '=', '2'],
    'DEG',
  );
  assert.equal(linearSys.ok, true);
  assert.equal(linearSys.displayText, 'x = 6, y = 4');
  assert.deepEqual(linearSys.answers, ['x = 6', 'y = 4']);

  const nonlinSys = solveEquationTokens(
    ['x', '+', 'y', '=', '5', ',', 'x', '×', 'y', '=', '6'],
    'DEG',
  );
  assert.equal(nonlinSys.ok, true);
  assert.equal(nonlinSys.answers.length, 2);
  assert.deepEqual(nonlinSys.answers, ['(x = 2, y = 3)', '(x = 3, y = 2)']);
});

test('detects identities and contradictions', () => {
  const id = solveEquationTokens(['x', '+', '1', '=', 'x', '+', '1'], 'DEG');
  assert.equal(id.displayText, 'All ℝ');

  const none = solveEquationTokens(['x', '+', '1', '=', 'x', '+', '2'], 'DEG');
  assert.equal(none.displayText, 'No solution');
});

test('calculator button workflow for quadratic, live preview, constants, and backspace', () => {
  // Type: x ^ 2 - 5x + 6 = 0
  let s = inputVariableOrConstant(INITIAL_CALC_STATE, 'x');
  s = inputScientific(s, 'x^y');
  s = inputDigit(s, '2');
  s = inputOperator(s, '-');
  s = inputDigit(s, '5');
  s = inputVariableOrConstant(s, 'x');
  s = inputOperator(s, '+');
  s = inputDigit(s, '6');
  s = inputVariableOrConstant(s, '=');
  s = inputDigit(s, '0');

  const live = getDisplayParts(s, 'DEG', true);
  assert.equal(live.previewResult, 'x = 2, 3');

  const { nextState, historyEntry } = evaluateEquals(s, 'DEG');
  assert.equal(nextState.evaluatedResult, 'x = 2, 3');
  assert.deepEqual(nextState.solvedAnswers, ['x₁ = 2', 'x₂ = 3']);
  assert.ok(historyEntry);
  assert.equal(historyEntry.result, 'x = 2, 3');

  // Guard duplicate '=' in same equation segment
  const beforeDupEq = inputVariableOrConstant(
    inputDigit(inputVariableOrConstant(INITIAL_CALC_STATE, 'x'), '2'),
    '=',
  );
  const afterDupEq = inputVariableOrConstant(beforeDupEq, '=');
  assert.deepEqual(afterDupEq.tokens, beforeDupEq.tokens);

  // Constants evaluation: 2 × φ
  let cState = inputDigit(INITIAL_CALC_STATE, '2');
  cState = inputVariableOrConstant(cState, 'φ');
  const phiExpected = 2 * MATH_CONSTANTS.find((c) => c.symbol === 'φ')!.value;
  const cEval = evaluateEquals(cState, 'DEG');
  assert.ok(Math.abs(Number(cEval.nextState.evaluatedResult) - phiExpected) < 1e-10);

  // Backspace removes variable cleanly
  const afterVar = inputVariableOrConstant(INITIAL_CALC_STATE, 'y');
  const afterBs = inputBackspace(afterVar);
  assert.equal(afterBs.currentInput, '0');
});

test('permutations (nPr) and combinations (nCr) arithmetic, precedence, and button workflow', () => {
  // 5 nPr 2 = 20
  let p = inputDigit(INITIAL_CALC_STATE, '5');
  p = inputScientific(p, 'nPr');
  p = inputDigit(p, '2');
  assert.equal(evaluateEquals(p, 'DEG').nextState.evaluatedResult, '20');

  // 52 nCr 5 = 2598960
  let c = inputDigit(inputDigit(INITIAL_CALC_STATE, '5'), '2');
  c = inputScientific(c, 'nCr');
  c = inputDigit(c, '5');
  assert.equal(evaluateEquals(c, 'DEG').nextState.evaluatedResult, '2598960');

  // Edge cases: 0 nCr 0 = 1, 5 nPr 0 = 1, invalid 3 nCr 5 -> Error
  let c0 = inputDigit(INITIAL_CALC_STATE, '0');
  c0 = inputScientific(c0, 'nCr');
  c0 = inputDigit(c0, '0');
  assert.equal(evaluateEquals(c0, 'DEG').nextState.evaluatedResult, '1');

  let invalid = inputDigit(INITIAL_CALC_STATE, '3');
  invalid = inputScientific(invalid, 'nCr');
  invalid = inputDigit(invalid, '5');
  assert.equal(evaluateEquals(invalid, 'DEG').nextState.error, 'Error');

  // Precedence: 2 + 5 nCr 2 × 3 = 32, and 2 ^ 3 nCr 2 = 28
  const prec = solveEquationTokens(['2', '+', '5', 'nCr', '2', '×', '3'], 'DEG');
  assert.equal(prec.displayText, '32');

  const powPrec = solveEquationTokens(['2', '^', '3', 'nCr', '2'], 'DEG');
  assert.equal(powPrec.displayText, '28');
});

test('solves equations containing permutations and combinations including multi-root cases', () => {
  const solveN = solveEquationTokens(['x', 'nCr', '2', '=', '10'], 'DEG');
  assert.equal(solveN.ok, true);
  assert.equal(solveN.displayText, 'x = 5');

  const solveR = solveEquationTokens(['6', 'nCr', 'x', '=', '15'], 'DEG');
  assert.equal(solveR.ok, true);
  assert.equal(solveR.displayText, 'x = 2, 4');
  assert.deepEqual(solveR.answers, ['x₁ = 2', 'x₂ = 4']);

  const solveP = solveEquationTokens(['5', 'nPr', 'x', '=', '20'], 'DEG');
  assert.equal(solveP.ok, true);
  assert.equal(solveP.displayText, 'x = 2');
});

