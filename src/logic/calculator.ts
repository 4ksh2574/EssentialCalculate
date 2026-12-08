import { AngleUnit } from '../types/calculator';
import {
  CONSTANT_VALUE_MAP,
  combination,
  hasEquationOrVariables,
  isConstantToken,
  isVariableToken,
  permutation,
  solveEquationTokens,
} from './solver';
import { FractionRepresentation, stringDecimalToFraction } from './fractions';

export interface CalcState {
  tokens: string[];
  currentInput: string;
  justEvaluated: boolean;
  committedExpression: string;
  committedTokens: string[];
  evaluatedResult: string | null;
  solvedAnswers?: string[] | null;
  error: string | null;
  editingTokenIndex: number | null;
  editingFresh: boolean;
}

export const INITIAL_CALC_STATE: CalcState = {
  tokens: [],
  currentInput: '0',
  justEvaluated: false,
  committedExpression: '',
  committedTokens: [],
  evaluatedResult: null,
  solvedAnswers: null,
  error: null,
  editingTokenIndex: null,
  editingFresh: false,
};

export interface DisplayExpressionToken {
  text: string;
  isAccent: boolean;
  isEditableNumber: boolean;
  tokenIndex: number | null;
  isEditing: boolean;
}

const OPERATORS = new Set(['+', '-', '×', '÷', '^', 'nPr', 'nCr']);
const EQ_SEPARATORS = new Set(['=', ',']);
const FUNC_TOKENS = new Set([
  'SIN(',
  'COS(',
  'TAN(',
  'SIN⁻¹(',
  'COS⁻¹(',
  'TAN⁻¹(',
  'LN(',
  'LOG(',
  '√(',
  '³√(',
  '10^(',
  'e^(',
]);

function isEditableNumericToken(tok: string): boolean {
  if (!tok) return false;
  if (OPERATORS.has(tok) || EQ_SEPARATORS.has(tok) || FUNC_TOKENS.has(tok) || tok === '(' || tok === ')') {
    return false;
  }
  if (isConstantToken(tok) || isVariableToken(tok)) return false;
  const stripped = tok.replace(/[%!]/g, '');
  return stripped !== '' && stripped !== '-' && !Number.isNaN(Number(stripped));
}

export function formatNumberString(raw: string): string {
  if (!raw) return '0';
  if (raw === 'Error' || raw === 'Infinity' || raw === '-Infinity' || raw === 'NaN') {
    return raw === 'Error' ? 'Error' : 'Undefined';
  }
  if (!/^-?\d+(?:\.\d+)?%?$/.test(raw)) {
    return raw;
  }

  const hasPercent = raw.endsWith('%');
  const clean = hasPercent ? raw.slice(0, -1) : raw;

  if (clean === '-' || clean === '') return raw;
  if (clean.includes('e') || clean.includes('E')) return raw;

  const isNeg = clean.startsWith('-');
  const unsigned = isNeg ? clean.slice(1) : clean;
  const parts = unsigned.split('.');
  const intPart = parts[0] || '0';
  const decPart = parts.length > 1 ? parts[1] : null;

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = isNeg ? '-' : '';
  const suffix = hasPercent ? '%' : '';
  return decPart !== null ? `${sign}${formattedInt}.${decPart}${suffix}` : `${sign}${formattedInt}${suffix}`;
}

export function formatNumericResult(val: number): string {
  if (!Number.isFinite(val)) {
    return 'Error';
  }
  if (Object.is(val, -0) || Math.abs(val) < 1e-15) {
    return '0';
  }
  const abs = Math.abs(val);
  if (abs >= 1e14 || (abs > 0 && abs < 1e-10)) {
    // Use concise scientific notation
    const exp = val.toExponential(10).replace(/\.?0+e/, 'e');
    return exp;
  }
  // Round to 14 decimal places / 15 sig figs cleanly without floating point noise
  const rounded = Number(val.toFixed(14));
  // If integer-like or normal decimal, convert cleanly
  let str = String(rounded);
  if (str.includes('e')) {
    str = val.toPrecision(14).replace(/\.?0+$/, '');
  }
  return str;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) return NaN;
  if (n > 170) return Infinity;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

type EvalToken =
  | { type: 'num'; value: number }
  | { type: 'op'; value: string }
  | { type: 'func'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'postfix'; value: '%' | '!' };

function tokenizeForEval(rawTokens: string[]): EvalToken[] {
  const out: EvalToken[] = [];

  for (const tok of rawTokens) {
    if (!tok) continue;

    if (tok === '(') {
      out.push({ type: 'lparen' });
    } else if (tok === ')') {
      out.push({ type: 'rparen' });
    } else if (OPERATORS.has(tok)) {
      out.push({ type: 'op', value: tok });
    } else if (FUNC_TOKENS.has(tok)) {
      out.push({ type: 'func', value: tok.slice(0, -1) });
    } else if (isConstantToken(tok)) {
      out.push({ type: 'num', value: CONSTANT_VALUE_MAP[tok] });
    } else if (tok === '%' || tok === '!') {
      out.push({ type: 'postfix', value: tok });
    } else {
      // Number or constant possibly ending with % or !
      let str = tok;
      const postfixes: ('%' | '!')[] = [];
      while (str.endsWith('%') || str.endsWith('!')) {
        postfixes.unshift(str.slice(-1) as '%' | '!');
        str = str.slice(0, -1);
      }
      if (isConstantToken(str)) {
        out.push({ type: 'num', value: CONSTANT_VALUE_MAP[str] });
      } else if (str !== '' && str !== '-') {
        const num = Number(str);
        if (Number.isNaN(num)) return [];
        out.push({ type: 'num', value: num });
      }
      for (const p of postfixes) {
        out.push({ type: 'postfix', value: p });
      }
    }
  }

  return out;
}

export function evaluateTokens(rawTokens: string[], angleUnit: AngleUnit = 'DEG'): number | null {
  if (rawTokens.length === 0) return null;

  // Strip trailing operators for live preview safety
  const cleaned = [...rawTokens];
  while (cleaned.length > 0 && OPERATORS.has(cleaned[cleaned.length - 1])) {
    cleaned.pop();
  }
  if (cleaned.length === 0) return null;

  // Auto-close unmatched opening parentheses
  let openParens = 0;
  for (const t of cleaned) {
    if (t === '(' || FUNC_TOKENS.has(t)) openParens++;
    else if (t === ')') openParens = Math.max(0, openParens - 1);
  }
  while (openParens > 0) {
    // If the very last token is an empty func/lparen, e.g. ['TAN('], cannot evaluate yet
    const last = cleaned[cleaned.length - 1];
    if (last === '(' || FUNC_TOKENS.has(last)) {
      cleaned.pop();
      openParens--;
      while (cleaned.length > 0 && OPERATORS.has(cleaned[cleaned.length - 1])) {
        cleaned.pop();
      }
    } else {
      cleaned.push(')');
      openParens--;
    }
  }
  if (cleaned.length === 0) return null;

  const tokens = tokenizeForEval(cleaned);
  if (tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseCombinatorics();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '×' || (peek() as { value: string }).value === '÷')) {
      const op = (consume() as { value: string }).value;
      const right = parseCombinatorics();
      if (op === '÷' && right === 0) return NaN;
      left = op === '×' ? left * right : left / right;
    }
    return left;
  }

  function parseCombinatorics(): number {
    let left = parsePower();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === 'nPr' || (peek() as { value: string }).value === 'nCr')) {
      const op = (consume() as { value: string }).value;
      const right = parsePower();
      left = op === 'nPr' ? permutation(left, right) : combination(left, right);
    }
    return left;
  }

  function parsePower(): number {
    let base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
      consume();
      return parseUnary();
    }
    return parsePostfix();
  }

  function applyFunc(name: string, arg: number): number {
    const toRad = angleUnit === 'DEG' ? Math.PI / 180 : 1;
    const fromRad = angleUnit === 'DEG' ? 180 / Math.PI : 1;
    switch (name) {
      case 'SIN': {
        if (angleUnit === 'DEG' && Math.abs(arg % 180) === 0) return 0;
        return Math.sin(arg * toRad);
      }
      case 'COS': {
        if (angleUnit === 'DEG' && Math.abs(arg % 180) === 90) return 0;
        return Math.cos(arg * toRad);
      }
      case 'TAN': {
        if (angleUnit === 'DEG' && Math.abs(arg % 180) === 90) return NaN;
        if (angleUnit === 'DEG' && Math.abs(arg % 180) === 0) return 0;
        return Math.tan(arg * toRad);
      }
      case 'SIN⁻¹':
        return Math.asin(arg) * fromRad;
      case 'COS⁻¹':
        return Math.acos(arg) * fromRad;
      case 'TAN⁻¹':
        return Math.atan(arg) * fromRad;
      case 'LN':
        return arg <= 0 ? NaN : Math.log(arg);
      case 'LOG':
        return arg <= 0 ? NaN : Math.log10(arg);
      case '√':
        return arg < 0 ? NaN : Math.sqrt(arg);
      case '³√':
        return Math.cbrt(arg);
      case '10^':
        return Math.pow(10, arg);
      case 'e^':
        return Math.exp(arg);
      default:
        return NaN;
    }
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek()?.type === 'postfix') {
      const p = (consume() as { value: '%' | '!' }).value;
      if (p === '%') {
        val = val * 0.01;
      } else if (p === '!') {
        val = factorial(val);
      }
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) return NaN;
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'func') {
      consume();
      const inner = parseExpr();
      if (peek()?.type === 'rparen') consume();
      return applyFunc(tok.value, inner);
    }
    if (tok.type === 'lparen') {
      consume();
      const inner = parseExpr();
      if (peek()?.type === 'rparen') consume();
      return inner;
    }
    return NaN;
  }

  const result = parseExpr();
  if (pos < tokens.length) return NaN;
  return result;
}

export function buildAllTokens(state: CalcState): string[] {
  const list = [...state.tokens];
  if (state.editingTokenIndex === null && state.currentInput !== '') {
    list.push(state.currentInput);
  }
  return list;
}

export function selectExpressionToken(state: CalcState, tokenIndex: number): CalcState {
  if (state.error) return state;

  // Determine active token array (either committedTokens after '=' or live tokens + currentInput)
  const sourceTokens = state.justEvaluated ? [...state.committedTokens] : buildAllTokens(state);
  if (tokenIndex < 0 || tokenIndex >= sourceTokens.length) return state;
  const target = sourceTokens[tokenIndex];
  if (!isEditableNumericToken(target)) return state;

  return {
    tokens: sourceTokens,
    currentInput: target,
    justEvaluated: false,
    committedExpression: '',
    committedTokens: [],
    evaluatedResult: null,
    error: null,
    editingTokenIndex: tokenIndex,
    editingFresh: true,
  };
}

function extractFractionFromText(text: string | null | undefined): FractionRepresentation | null {
  if (!text) return null;
  const trimmed = text.trim();
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx !== -1) {
    // Only extract if single-value answer (no comma-separated multiple roots)
    const rhs = trimmed.slice(eqIdx + 1).trim();
    if (rhs.includes(',')) return null;
    return stringDecimalToFraction(rhs);
  }
  return stringDecimalToFraction(trimmed);
}

export function getDisplayParts(
  state: CalcState,
  angleUnit: AngleUnit,
  livePreviewOnTop: boolean,
  preferredVar: string | null = null,
): {
  mainValue: string;
  isMutedZero: boolean;
  expressionTokens: DisplayExpressionToken[];
  previewResult: string | null;
  hasEditableExpression: boolean;
  solvedAnswers: string[];
  fraction: FractionRepresentation | null;
} {
  if (state.error) {
    return {
      mainValue: state.error,
      isMutedZero: false,
      expressionTokens: state.committedExpression
        ? [
            {
              text: state.committedExpression,
              isAccent: false,
              isEditableNumber: false,
              tokenIndex: null,
              isEditing: false,
            },
          ]
        : [],
      previewResult: null,
      hasEditableExpression: false,
      solvedAnswers: [],
      fraction: null,
    };
  }

  if (state.justEvaluated && state.evaluatedResult !== null) {
    const exprParts: DisplayExpressionToken[] = [];
    for (let i = 0; i < state.committedTokens.length; i++) {
      const tok = state.committedTokens[i];
      if (OPERATORS.has(tok) || EQ_SEPARATORS.has(tok)) {
        exprParts.push({ text: tok, isAccent: true, isEditableNumber: false, tokenIndex: i, isEditing: false });
      } else if (tok.endsWith('%')) {
        const base = tok.slice(0, -1);
        exprParts.push({
          text: base,
          isAccent: false,
          isEditableNumber: isEditableNumericToken(tok),
          tokenIndex: i,
          isEditing: false,
        });
        exprParts.push({ text: '%', isAccent: true, isEditableNumber: false, tokenIndex: null, isEditing: false });
      } else {
        exprParts.push({
          text: tok,
          isAccent: isVariableToken(tok),
          isEditableNumber: isEditableNumericToken(tok),
          tokenIndex: i,
          isEditing: false,
        });
      }
    }
    if (!state.committedTokens.includes('=')) {
      exprParts.push({ text: '=', isAccent: true, isEditableNumber: false, tokenIndex: null, isEditing: false });
    }
    return {
      mainValue: state.evaluatedResult,
      isMutedZero: false,
      expressionTokens: exprParts,
      previewResult: null,
      hasEditableExpression: exprParts.some((t) => t.isEditableNumber),
      solvedAnswers: state.solvedAnswers ?? [],
      fraction: extractFractionFromText(state.evaluatedResult),
    };
  }

  const allTokens = buildAllTokens(state);
  const exprTokens: DisplayExpressionToken[] = [];

  for (let i = 0; i < allTokens.length; i++) {
    const tok = allTokens[i];
    // Skip lone '0' when nothing else typed yet
    if (allTokens.length === 1 && tok === '0' && state.tokens.length === 0) {
      continue;
    }
    const isEditing = state.editingTokenIndex === i;
    if (OPERATORS.has(tok) || EQ_SEPARATORS.has(tok)) {
      exprTokens.push({ text: tok, isAccent: true, isEditableNumber: false, tokenIndex: i, isEditing: false });
    } else if (tok.endsWith('%')) {
      exprTokens.push({
        text: tok.slice(0, -1),
        isAccent: false,
        isEditableNumber: isEditableNumericToken(tok),
        tokenIndex: i,
        isEditing,
      });
      exprTokens.push({ text: '%', isAccent: true, isEditableNumber: false, tokenIndex: null, isEditing: false });
    } else {
      exprTokens.push({
        text: tok,
        isAccent: isVariableToken(tok),
        isEditableNumber: isEditableNumericToken(tok),
        tokenIndex: i,
        isEditing,
      });
    }
  }

  // Determine main display value
  let mainValue = state.currentInput;
  let isMutedZero = false;

  if (state.editingTokenIndex !== null) {
    mainValue = state.tokens[state.editingTokenIndex] ?? state.currentInput ?? '0';
    isMutedZero = false;
  } else if (state.tokens.length === 0) {
    mainValue = state.currentInput || '0';
    isMutedZero = mainValue === '0';
  } else if (state.currentInput === '') {
    const lastTok = state.tokens[state.tokens.length - 1];
    if (lastTok === ')' && !hasEquationOrVariables(state.tokens)) {
      const val = evaluateTokens(state.tokens, angleUnit);
      mainValue = val !== null && Number.isFinite(val) ? formatNumericResult(val) : '0';
    } else {
      const prevNum = [...state.tokens]
        .reverse()
        .find((t) => !OPERATORS.has(t) && !EQ_SEPARATORS.has(t) && !FUNC_TOKENS.has(t) && t !== '(');
      if ((OPERATORS.has(lastTok) || EQ_SEPARATORS.has(lastTok)) && prevNum) {
        mainValue = prevNum;
      } else {
        mainValue = '0';
        isMutedZero = true;
      }
    }
  }

  // Live preview
  let previewResult: string | null = null;
  if (livePreviewOnTop && exprTokens.length > 0) {
    if (hasEquationOrVariables(allTokens)) {
      const lastTok = allTokens[allTokens.length - 1];
      if (lastTok !== '=' && lastTok !== ',') {
        const solved = solveEquationTokens(allTokens, angleUnit, preferredVar);
        if (solved.ok && solved.displayText && solved.displayText !== 'Error') {
          previewResult = solved.displayText;
        }
      }
    } else {
      const evalRes = evaluateTokens(allTokens, angleUnit);
      if (evalRes !== null && Number.isFinite(evalRes)) {
        const formatted = formatNumericResult(evalRes);
        const hasOperation =
          allTokens.length > 1 ||
          allTokens.some((t) => t.endsWith('%') || t.endsWith('!') || isConstantToken(t));
        if (hasOperation) {
          previewResult = formatted;
        }
      }
    }
  }

  return {
    mainValue,
    isMutedZero,
    expressionTokens: exprTokens,
    previewResult,
    hasEditableExpression: exprTokens.some((t) => t.isEditableNumber),
    solvedAnswers: [],
    fraction: isMutedZero ? null : extractFractionFromText(mainValue),
  };
}

function appendDigitToNumber(curr: string, digit: string, freshReplace: boolean): string {
  let next = freshReplace ? (digit === '.' ? '0.' : digit) : curr;
  if (!freshReplace) {
    if (digit === '.') {
      if (next.includes('.')) return next;
      next = next === '' ? '0.' : next + '.';
    } else {
      if (next === '0' || next === '') {
        next = digit;
      } else if (next === '-0') {
        next = '-' + digit;
      } else if (next.replace(/[-.]/g, '').length < 15) {
        next = next + digit;
      }
    }
  }
  return next;
}

export function inputDigit(state: CalcState, digit: string): CalcState {
  if (state.justEvaluated || state.error) {
    const next = digit === '.' ? '0.' : digit;
    return {
      ...INITIAL_CALC_STATE,
      currentInput: next,
    };
  }

  if (state.editingTokenIndex !== null) {
    const idx = state.editingTokenIndex;
    const tokens = [...state.tokens];
    const current = tokens[idx] || '0';
    const cleanCurr = state.editingFresh ? '' : current.replace(/[%!]/g, '');
    const nextVal = appendDigitToNumber(cleanCurr, digit, state.editingFresh);
    tokens[idx] = nextVal;
    return {
      ...state,
      tokens,
      currentInput: nextVal,
      editingFresh: false,
    };
  }

  let curr = state.currentInput;
  if (
    curr.endsWith('%') ||
    curr.endsWith('!') ||
    isConstantToken(curr) ||
    isVariableToken(curr)
  ) {
    return {
      ...state,
      tokens: [...state.tokens, curr, '×'],
      currentInput: digit === '.' ? '0.' : digit,
    };
  }

  curr = appendDigitToNumber(curr, digit, false);

  return {
    ...state,
    currentInput: curr,
  };
}

export function inputOperator(state: CalcState, op: string): CalcState {
  if (state.error) {
    return INITIAL_CALC_STATE;
  }

  if (state.editingTokenIndex !== null) {
    const tokens = [...state.tokens];
    const last = tokens[tokens.length - 1];
    if (OPERATORS.has(last)) {
      tokens[tokens.length - 1] = op;
    } else {
      tokens.push(op);
    }
    return {
      ...state,
      tokens,
      currentInput: '',
      editingTokenIndex: null,
      editingFresh: false,
    };
  }

  if (state.justEvaluated && state.evaluatedResult !== null) {
    return {
      ...INITIAL_CALC_STATE,
      tokens: [state.evaluatedResult, op],
      currentInput: '',
    };
  }

  const tokens = [...state.tokens];
  if (state.currentInput !== '') {
    tokens.push(state.currentInput);
    tokens.push(op);
  } else if (tokens.length > 0 && OPERATORS.has(tokens[tokens.length - 1])) {
    tokens[tokens.length - 1] = op;
  } else if (tokens.length > 0) {
    tokens.push(op);
  } else {
    tokens.push('0', op);
  }

  return {
    ...state,
    tokens,
    currentInput: '',
  };
}

export function inputPercent(state: CalcState): CalcState {
  if (state.error) return INITIAL_CALC_STATE;

  if (state.editingTokenIndex !== null) {
    const idx = state.editingTokenIndex;
    const tokens = [...state.tokens];
    const curr = tokens[idx] || '0';
    if (!curr.endsWith('%')) {
      tokens[idx] = `${curr}%`;
    }
    return {
      ...state,
      tokens,
      currentInput: tokens[idx],
      editingFresh: false,
    };
  }

  if (state.justEvaluated && state.evaluatedResult !== null) {
    return {
      ...INITIAL_CALC_STATE,
      currentInput: state.evaluatedResult.endsWith('%') ? state.evaluatedResult : `${state.evaluatedResult}%`,
    };
  }

  const curr = state.currentInput || '0';
  if (curr.endsWith('%')) return state;
  return {
    ...state,
    currentInput: `${curr}%`,
  };
}

export function inputToggleSign(state: CalcState): CalcState {
  if (state.error) return INITIAL_CALC_STATE;

  if (state.editingTokenIndex !== null) {
    const idx = state.editingTokenIndex;
    const tokens = [...state.tokens];
    const curr = tokens[idx] || '0';
    if (curr === '0') return state;
    const toggled = curr.startsWith('-') ? curr.slice(1) : `-${curr}`;
    tokens[idx] = toggled;
    return {
      ...state,
      tokens,
      currentInput: toggled,
      editingFresh: false,
    };
  }

  if (state.justEvaluated && state.evaluatedResult !== null) {
    const val = state.evaluatedResult;
    const toggled = val.startsWith('-') ? val.slice(1) : val === '0' ? '0' : `-${val}`;
    return {
      ...INITIAL_CALC_STATE,
      currentInput: toggled,
    };
  }
  const curr = state.currentInput;
  if (!curr || curr === '0') return state;
  return {
    ...state,
    currentInput: curr.startsWith('-') ? curr.slice(1) : `-${curr}`,
  };
}

export function inputBackspace(state: CalcState): CalcState {
  if (state.justEvaluated || state.error) {
    return INITIAL_CALC_STATE;
  }

  if (state.editingTokenIndex !== null) {
    const idx = state.editingTokenIndex;
    const tokens = [...state.tokens];
    const curr = tokens[idx] || '0';
    const next = curr.slice(0, -1);
    const resolved = next === '' || next === '-' ? '0' : next;
    tokens[idx] = resolved;
    return {
      ...state,
      tokens,
      currentInput: resolved,
      editingFresh: false,
    };
  }

  if (state.currentInput !== '') {
    const next = state.currentInput.slice(0, -1);
    return {
      ...state,
      currentInput: state.tokens.length === 0 && (next === '' || next === '-') ? '0' : next === '-' ? '' : next,
    };
  }
  if (state.tokens.length > 0) {
    const tokens = [...state.tokens];
    const last = tokens.pop()!;
    if (
      !OPERATORS.has(last) &&
      !EQ_SEPARATORS.has(last) &&
      !FUNC_TOKENS.has(last) &&
      last !== '(' &&
      last !== ')'
    ) {
      return {
        ...state,
        tokens,
        currentInput:
          isConstantToken(last) || isVariableToken(last)
            ? tokens.length === 0
              ? '0'
              : ''
            : last.slice(0, -1) || (tokens.length === 0 ? '0' : ''),
      };
    }
    return {
      ...state,
      tokens,
      currentInput: tokens.length === 0 ? '0' : '',
    };
  }
  return INITIAL_CALC_STATE;
}

export function inputVariableOrConstant(state: CalcState, symbol: string): CalcState {
  if (symbol === '=' || symbol === ',') {
    if (state.error) return INITIAL_CALC_STATE;
    const base =
      state.justEvaluated && state.evaluatedResult !== null
        ? {
            ...INITIAL_CALC_STATE,
            tokens: [state.evaluatedResult],
            currentInput: '',
          }
        : state.editingTokenIndex !== null
          ? {
              ...state,
              currentInput: '',
              editingTokenIndex: null,
              editingFresh: false,
            }
          : state;

    const tokens = [...base.tokens];
    if (base.currentInput !== '') {
      tokens.push(base.currentInput);
    }
    if (tokens.length === 0) {
      return state;
    }
    const last = tokens[tokens.length - 1];
    if (OPERATORS.has(last) || last === '(' || FUNC_TOKENS.has(last)) {
      return state;
    }
    // Avoid duplicate '=' in the same equation segment or consecutive ','
    if (symbol === ',') {
      if (last === ',' || last === '=') return state;
      tokens.push(',');
      return { ...base, tokens, currentInput: '' };
    }
    const lastCommaIdx = tokens.lastIndexOf(',');
    const lastEqIdx = tokens.lastIndexOf('=');
    if (lastEqIdx > lastCommaIdx) {
      return state;
    }
    tokens.push('=');
    return { ...base, tokens, currentInput: '' };
  }

  let base = state;
  if (state.justEvaluated || state.error) {
    base = INITIAL_CALC_STATE;
  } else if (state.editingTokenIndex !== null) {
    base = {
      ...state,
      currentInput: '',
      editingTokenIndex: null,
      editingFresh: false,
    };
  }

  const tokens = [...base.tokens];
  if (base.currentInput !== '' && !(tokens.length === 0 && base.currentInput === '0')) {
    tokens.push(base.currentInput, '×');
  } else if (tokens.length > 0 && tokens[tokens.length - 1] === ')') {
    tokens.push('×');
  }
  return {
    ...base,
    tokens,
    currentInput: symbol,
  };
}

export function inputScientific(state: CalcState, key: string): CalcState {
  let base = state;
  if (state.editingTokenIndex !== null) {
    base = {
      ...state,
      currentInput: '',
      editingTokenIndex: null,
      editingFresh: false,
    };
  } else if (state.justEvaluated || state.error) {
    if ((key === 'x^y' || key === 'nPr' || key === 'nCr') && state.evaluatedResult) {
      return inputOperator(state, key === 'x^y' ? '^' : key);
    }
    if (key === '!' && state.evaluatedResult) {
      return {
        ...INITIAL_CALC_STATE,
        currentInput: `${state.evaluatedResult}!`,
      };
    }
    base = INITIAL_CALC_STATE;
  }

  if (key === 'x^2') {
    const baseState = state.justEvaluated && state.evaluatedResult
      ? { ...INITIAL_CALC_STATE, tokens: [state.evaluatedResult, '^'], currentInput: '2' }
      : (() => {
          const opState = inputOperator(base, '^');
          return { ...opState, currentInput: '2' };
        })();
    return baseState;
  }
  if (key === 'x^y') {
    return inputOperator(base, '^');
  }
  if (key === 'nPr' || key === 'nCr') {
    return inputOperator(base, key);
  }

  if (key === '!') {
    const curr = base.currentInput || '0';
    if (curr.endsWith('!')) return base;
    return {
      ...base,
      currentInput: `${curr}!`,
    };
  }

  if (isConstantToken(key) || isVariableToken(key)) {
    return inputVariableOrConstant(base, key);
  }

  if (key === '(') {
    const tokens = [...base.tokens];
    if (base.currentInput !== '' && !(tokens.length === 0 && base.currentInput === '0')) {
      tokens.push(base.currentInput, '×');
    } else if (tokens.length > 0 && tokens[tokens.length - 1] === ')') {
      tokens.push('×');
    }
    tokens.push('(');
    return {
      ...base,
      tokens,
      currentInput: '',
    };
  }

  if (key === ')') {
    const tokens = [...base.tokens];
    if (base.currentInput !== '') {
      tokens.push(base.currentInput);
    }
    tokens.push(')');
    return {
      ...base,
      tokens,
      currentInput: '',
    };
  }

  // Function like SIN, COS, TAN, LN, LOG, √, SIN⁻¹, COS⁻¹, TAN⁻¹, 10^, e^
  const funcTok = `${key}(`;
  const tokens = [...base.tokens];
  if (base.currentInput !== '' && !(tokens.length === 0 && base.currentInput === '0')) {
    tokens.push(base.currentInput, '×');
  } else if (tokens.length > 0 && tokens[tokens.length - 1] === ')') {
    tokens.push('×');
  }
  tokens.push(funcTok);
  return {
    ...base,
    tokens,
    currentInput: '',
  };
}

export function evaluateEquals(
  state: CalcState,
  angleUnit: AngleUnit = 'DEG',
  preferredVar: string | null = null,
): { nextState: CalcState; historyEntry: { expression: string; result: string } | null } {
  if (state.justEvaluated || state.error) {
    return { nextState: state, historyEntry: null };
  }

  const tokens = buildAllTokens(state);
  if (tokens.length === 0) {
    return { nextState: state, historyEntry: null };
  }

  const committedTokens = cleanTokensForDisplay(tokens);
  const exprStr = formatExpressionForHistory(tokens);

  if (hasEquationOrVariables(tokens)) {
    const solved = solveEquationTokens(tokens, angleUnit, preferredVar);
    if (!solved.ok) {
      return {
        nextState: {
          ...INITIAL_CALC_STATE,
          committedExpression: exprStr,
          committedTokens,
          error: 'Error',
        },
        historyEntry: null,
      };
    }

    return {
      nextState: {
        tokens: [],
        currentInput: solved.displayText,
        justEvaluated: true,
        committedExpression: solved.expressionText || exprStr,
        committedTokens,
        evaluatedResult: solved.displayText,
        solvedAnswers: solved.answers,
        error: null,
        editingTokenIndex: null,
        editingFresh: false,
      },
      historyEntry: {
        expression: solved.expressionText || exprStr,
        result: solved.displayText,
      },
    };
  }

  const res = evaluateTokens(tokens, angleUnit);
  if (res === null || !Number.isFinite(res)) {
    return {
      nextState: {
        ...INITIAL_CALC_STATE,
        committedExpression: exprStr,
        committedTokens,
        error: 'Error',
      },
      historyEntry: null,
    };
  }

  const formatted = formatNumericResult(res);
  return {
    nextState: {
      tokens: [],
      currentInput: formatted,
      justEvaluated: true,
      committedExpression: exprStr,
      committedTokens,
      evaluatedResult: formatted,
      solvedAnswers: null,
      error: null,
      editingTokenIndex: null,
      editingFresh: false,
    },
    historyEntry: {
      expression: exprStr,
      result: formatted,
    },
  };
}

function cleanTokensForDisplay(tokens: string[]): string[] {
  const cleaned = [...tokens];
  while (cleaned.length > 0 && OPERATORS.has(cleaned[cleaned.length - 1])) {
    cleaned.pop();
  }
  let openParens = 0;
  for (const t of cleaned) {
    if (t === '(' || FUNC_TOKENS.has(t)) openParens++;
    else if (t === ')') openParens = Math.max(0, openParens - 1);
  }
  while (openParens > 0) {
    cleaned.push(')');
    openParens--;
  }
  return cleaned;
}

function formatExpressionForHistory(tokens: string[]): string {
  const cleaned = cleanTokensForDisplay(tokens);

  let out = '';
  for (let i = 0; i < cleaned.length; i++) {
    const t = cleaned[i];
    if (FUNC_TOKENS.has(t) || t === '(') {
      out += (out && !out.endsWith(' ') && !out.endsWith('(') ? ' ' : '') + t;
    } else if (t === ')') {
      out += ')';
    } else if (OPERATORS.has(t)) {
      out += ` ${t} `;
    } else {
      out += t;
    }
  }
  return out.trim();
}

export function evaluateExpressionString(
  expr: string,
  angleUnit: AngleUnit = 'DEG',
): string | null {
  const normalized = expr.replace(/\*/g, '×').replace(/\//g, '÷').replace(/\s+/g, '');
  if (!normalized) return '0';
  const rawTokens = normalized.match(/\d+(?:\.\d+)?%?|π|e|[+\-×÷^()]/g);
  if (!rawTokens || rawTokens.length === 0) return null;
  const val = evaluateTokens(rawTokens, angleUnit);
  if (val === null) return null;
  return formatNumericResult(val);
}
