import test from 'node:test';
import assert from 'node:assert/strict';
import { decimalToFraction, stringDecimalToFraction } from './fractions';
import { convertLatexToExpression, expressionToLatex, looksLikeLatex } from './latex';
import {
  evaluateTextExpression,
  getAutoSuggestions,
  tokenizeHighlightedMath,
} from './mathText';

test('decimalToFraction converts messy repeating and terminating decimals cleanly while skipping irrationals', () => {
  assert.equal(decimalToFraction(1 / 3)?.formatted, '1/3');
  assert.equal(decimalToFraction(7 / 12)?.formatted, '7/12');
  assert.equal(decimalToFraction(-1.125)?.formatted, '-9/8');
  assert.equal(decimalToFraction(42), null);
  assert.equal(decimalToFraction(Math.SQRT2), null);
  assert.equal(decimalToFraction(7 / 22)?.formatted, '7/22');
  assert.equal(stringDecimalToFraction('0.31818181818182')?.formatted, '7/22');
  assert.equal(stringDecimalToFraction('0.33333333333333')?.formatted, '1/3');
});

test('LaTeX detection and conversion transforms complex equations ready to edit and solve', () => {
  assert.equal(looksLikeLatex('$$\\frac{x^2 - 1}{x - 1} = 5$$'), true);
  assert.equal(looksLikeLatex('2 + 3'), false);

  const fracEq = convertLatexToExpression('$$\\frac{3x + 1}{2} = 5$$');
  const fracRes = evaluateTextExpression(fracEq, 'DEG');
  assert.equal(fracRes.ok, true);
  assert.equal(fracRes.displayText, 'x = 3');

  const sumExpr = convertLatexToExpression('\\sum_{k=1}^{10} k^{2}');
  assert.equal(sumExpr, 'Σ(k^2, k, 1, 10)');
  assert.equal(evaluateTextExpression(sumExpr, 'DEG').displayText, '385');

  const combExpr = convertLatexToExpression('\\binom{8}{3}');
  assert.equal(evaluateTextExpression(combExpr, 'DEG').displayText, '56');

  const intExpr = convertLatexToExpression('\\int_{0}^{3} x^{2} \\, dx');
  assert.equal(evaluateTextExpression(intExpr, 'DEG').displayText, '9');
});

test('multi-step semicolon variable definitions, Σ, Π, ∫, and d/dx evaluate accurately', () => {
  const multi = evaluateTextExpression('a = 3; b = 4; √(a^2 + b^2)', 'DEG');
  assert.equal(multi.ok, true);
  assert.equal(multi.displayText, '5');
  assert.equal(multi.definedVariables.a, 3);
  assert.equal(multi.definedVariables.b, 4);

  const prod = evaluateTextExpression('Π(k, k, 1, 5)', 'DEG');
  assert.equal(prod.displayText, '120');

  const deriv = evaluateTextExpression('d/dx(x^3 + 2x, x, 2)', 'DEG');
  assert.equal(deriv.displayText, '14');

  const messy = evaluateTextExpression('2 / 3', 'DEG');
  assert.equal(messy.fraction?.formatted, '2/3');
});

test('getAutoSuggestions matches currently defined variables and calculator variables first', () => {
  const expr = 'radius = 7; height = 10; 2 * π * r';
  const sug = getAutoSuggestions(expr, expr.length, ['x'], '42', 'DEG');
  assert.equal(sug.prefix, 'r');
  assert.equal(sug.items[0].insertText, 'radius');
  assert.match(sug.items[0].detail, /7/);

  const eqSug = getAutoSuggestions('2 * x', 5, ['x', 'y'], null, 'DEG');
  assert.equal(eqSug.items[0].insertText, 'x');
});

test('tokenizeHighlightedMath classifies structures, variables, operators, and numbers accurately', () => {
  const tokens = tokenizeHighlightedMath('Σ(k^2, k, 1, 5) + r', ['r']);
  assert.equal(tokens[0].kind, 'structure');
  assert.equal(tokens[0].text, 'Σ');
  assert.ok(tokens.some((t) => t.kind === 'variable' && t.text === 'r'));
  assert.ok(tokens.some((t) => t.kind === 'operator' && t.text === '+'));
  assert.match(expressionToLatex('Σ(k^2, k, 1, 5)'), /\\sum_\{k=1\}\^\{5\}/);
});

test('student-friendly shorthand (², ³, bare √9, and |x|) evaluates naturally', () => {
  assert.equal(evaluateTextExpression('x² - 9 = 0', 'DEG').displayText, 'x = -3, 3');
  assert.equal(evaluateTextExpression('√16 + 2³', 'DEG').displayText, '12');
  assert.equal(evaluateTextExpression('|-7| + 3', 'DEG').displayText, '10');
});

test('custom algebra variables (m, n, k, p, r, u, v, g, h, radius, x1) solve cleanly without undefined variable errors', () => {
  const mRes = evaluateTextExpression('2m + 5 = 13', 'DEG');
  assert.equal(mRes.ok, true);
  assert.equal(mRes.displayText, 'm = 4');

  const sysRes = evaluateTextExpression('u + v = 5, u - v = 1', 'DEG');
  assert.equal(sysRes.ok, true);
  assert.equal(sysRes.displayText, 'u = 3, v = 2');

  const radRes = evaluateTextExpression('radius * 2 = 14', 'DEG');
  assert.equal(radRes.ok, true);
  assert.equal(radRes.displayText, 'radius = 7');

  const gRes = evaluateTextExpression('2g + 4 = 14', 'DEG');
  assert.equal(gRes.ok, true);
  assert.equal(gRes.displayText, 'g = 5');

  const subRes = convertLatexToExpression('x_1 + x_2 = 5');
  assert.equal(subRes, 'x1 + x2 = 5');
  const subSolve = evaluateTextExpression(subRes, 'DEG', { x1: 2 });
  assert.equal(subSolve.ok, true);
});

test('saved variables, Ans, |x - 3| = 2, spaced functions, and comma assignments evaluate accurately', () => {
  const step1 = evaluateTextExpression('r = 7', 'DEG');
  assert.equal(step1.ok, true);
  assert.equal(step1.newlyDefinedVariables.r, 7);

  const step2 = evaluateTextExpression('2 * r', 'DEG', { ...step1.newlyDefinedVariables, Ans: 7 });
  assert.equal(step2.ok, true);
  assert.equal(step2.displayText, '14');

  // Saved r=7 should not break solving a new equation in r
  const eqInR = evaluateTextExpression('2r + 1 = 15', 'DEG', { r: 7, Ans: 14 });
  assert.equal(eqInR.ok, true);
  assert.equal(eqInR.displayText, 'r = 7');

  const ansExpr = evaluateTextExpression('Ans + 6', 'DEG', { Ans: 14 });
  assert.equal(ansExpr.ok, true);
  assert.equal(ansExpr.displayText, '20');

  const absEq = evaluateTextExpression('|x - 3| = 2', 'DEG');
  assert.equal(absEq.ok, true);
  assert.equal(absEq.displayText, 'x = 1, 5');

  const spacedFn = evaluateTextExpression('sin 30 + sqrt 16', 'DEG');
  assert.equal(spacedFn.ok, true);
  assert.equal(spacedFn.displayText, '4.5');

  const commaSteps = evaluateTextExpression('a = 3, b = 4, a + b', 'DEG');
  assert.equal(commaSteps.ok, true);
  assert.equal(commaSteps.displayText, '7');
});

