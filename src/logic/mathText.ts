import { AngleUnit } from '../types/calculator';
import {
  CONSTANT_VALUE_MAP,
  EQUATION_VARIABLES,
  MATH_CONSTANTS,
  SolveOutcome,
  combination,
  formatCleanNumber,
  hasEquationOrVariables,
  permutation,
  solveEquationTokens,
} from './solver';
import { formatNumericResult } from './calculator';
import { FractionRepresentation, decimalToFraction, stringDecimalToFraction } from './fractions';

export interface DefinedVariableEntry {
  name: string;
  value: number | null;
  valueText?: string;
  source: 'defined' | 'equation' | 'constant' | 'ans';
  description: string;
}

export interface AutoSuggestionItem {
  insertText: string;
  label: string;
  detail: string;
  category: 'variable' | 'constant' | 'function' | 'structure';
}

export type HighlightTokenKind =
  | 'number'
  | 'operator'
  | 'function'
  | 'structure'
  | 'variable'
  | 'constant'
  | 'paren'
  | 'separator'
  | 'text';

export interface HighlightedSegment {
  text: string;
  kind: HighlightTokenKind;
}

export interface TextEvalResult {
  ok: boolean;
  displayText: string;
  fraction: FractionRepresentation | null;
  solvedAnswers: string[];
  expressionText: string;
  definedVariables: Record<string, number>;
  newlyDefinedVariables: Record<string, number>;
  solverTokens: string[] | null;
  reverseVarMap?: Record<string, string>;
  numericValue?: number | null;
  error: string | null;
}

export const PROBLEM_STRUCTURES = [
  { id: 'sum', label: 'Σ', title: 'Summation Σ(expr, var, start, end)', template: 'Σ(k^2, k, 1, 10)' },
  { id: 'prod', label: 'Π', title: 'Product Π(expr, var, start, end)', template: 'Π(k, k, 1, 5)' },
  { id: 'int', label: '∫', title: 'Definite Integral ∫(expr, var, a, b)', template: '∫(x^2, x, 0, 3)' },
  { id: 'deriv', label: 'd/dx', title: 'Derivative d/dx(expr, var, x0)', template: 'd/dx(x^3, x, 2)' },
  { id: 'frac', label: 'a/b', title: 'Fraction (a)/(b)', template: '()/()' },
  { id: 'assign', label: 'var =', title: 'Multi-step variable step', template: 'a = 5; ' },
] as const;

const FUNCTION_CATALOG: Array<{ name: string; insertText: string; detail: string; category: 'function' | 'structure' }> = [
  { name: 'sum', insertText: 'Σ(k, k, 1, 10)', detail: 'Summation Σ(expr, var, start, end)', category: 'structure' },
  { name: 'prod', insertText: 'Π(k, k, 1, 5)', detail: 'Product Π(expr, var, start, end)', category: 'structure' },
  { name: 'int', insertText: '∫(x^2, x, 0, 1)', detail: 'Integral ∫(expr, var, a, b)', category: 'structure' },
  { name: 'deriv', insertText: 'd/dx(x^2, x, 2)', detail: 'Derivative at point', category: 'structure' },
  { name: 'sin', insertText: 'sin(', detail: 'Sine', category: 'function' },
  { name: 'cos', insertText: 'cos(', detail: 'Cosine', category: 'function' },
  { name: 'tan', insertText: 'tan(', detail: 'Tangent', category: 'function' },
  { name: 'asin', insertText: 'asin(', detail: 'Inverse sine', category: 'function' },
  { name: 'acos', insertText: 'acos(', detail: 'Inverse cosine', category: 'function' },
  { name: 'atan', insertText: 'atan(', detail: 'Inverse tangent', category: 'function' },
  { name: 'sqrt', insertText: '√(', detail: 'Square root', category: 'function' },
  { name: 'ln', insertText: 'ln(', detail: 'Natural log', category: 'function' },
  { name: 'log', insertText: 'log(', detail: 'Base-10 log', category: 'function' },
  { name: 'abs', insertText: 'abs(', detail: 'Absolute value', category: 'function' },
];

const RESERVED_FUNCS = new Set([
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'sin⁻¹', 'cos⁻¹', 'tan⁻¹', 'ln', 'log', 'sqrt', 'abs', 'exp',
  'sum', 'prod', 'int', 'deriv', 'd/dx', 'npr', 'ncr',
]);

const STRUCTURE_NAMES = new Set(['Σ', 'Π', '∫', 'sum', 'prod', 'int', 'deriv', 'd/dx']);

const CONST_ALIASES: Record<string, string> = {
  pi: 'π',
  π: 'π',
  e: 'e',
  phi: 'φ',
  φ: 'φ',
  tau: 'τ',
  τ: 'τ',
  g: 'g',
  'c₀': 'c₀',
  c0: 'c₀',
  h: 'h',
  'Nₐ': 'Nₐ',
  Na: 'Nₐ',
};

const SOLVER_FUNC_CANONICAL: Record<string, string> = {
  sin: 'SIN(',
  cos: 'COS(',
  tan: 'TAN(',
  asin: 'SIN⁻¹(',
  acos: 'COS⁻¹(',
  atan: 'TAN⁻¹(',
  'sin⁻¹': 'SIN⁻¹(',
  'cos⁻¹': 'COS⁻¹(',
  'tan⁻¹': 'TAN⁻¹(',
  ln: 'LN(',
  log: 'LOG(',
  sqrt: '√(',
  '√': '√(',
  abs: 'ABS(',
  '10^': '10^(',
  'e^': 'e^(',
  exp: 'e^(',
};

const EQUATION_PURE_CONSTANTS = new Set(['π', 'e', 'φ', 'τ', 'c₀', 'Nₐ']);

// ---------------- Low-Level Tokenizer & Evaluator ----------------

type RawTok =
  | { type: 'num'; value: number; raw: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'eq' }
  | { type: 'postfix'; value: '%' | '!' };

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) return NaN;
  if (n > 170) return Infinity;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function normalizeTextInput(input: string): string {
  return input
    .replace(/\u2212/g, '-')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\|([^|]+)\|/g, 'abs($1)')
    .replace(/\b(sin|cos|tan|asin|acos|atan|ln|log|sqrt|abs)\s+([0-9]+(?:\.[0-9]+)?|[A-Za-zπθφτ])(?![A-Za-z0-9_(])/gi, '$1($2)')
    .replace(/√\s*([0-9]+(?:\.[0-9]+)?|[A-Za-zπθφτ])/g, '√($1)')
    .replace(/=\s*\?\s*$/, '')
    .replace(/\?+$/g, '')
    .replace(/Σ/g, 'sum')
    .replace(/Π/g, 'prod')
    .replace(/∫/g, 'int');
}

function tokenizeMathText(rawInput: string): RawTok[] | null {
  const s = normalizeTextInput(rawInput);
  const out: RawTok[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number (including optional scientific notation like 1.5e-4)
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < s.length && /[0-9]/.test(s[i + 1]))) {
      const rest = s.slice(i);
      const numMatch = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!numMatch) return null;
      const val = Number(numMatch[0]);
      if (!Number.isFinite(val)) return null;
      out.push({ type: 'num', value: val, raw: numMatch[0] });
      i += numMatch[0].length;
      continue;
    }

    // Special d/dx function call (with optional space before '(')
    const ddxCall = s.slice(i).match(/^d\/dx\s*(?=\()/i);
    if (ddxCall) {
      out.push({ type: 'ident', value: 'd/dx' });
      i += ddxCall[0].length;
      continue;
    }

    // √( ... )
    if (ch === '√') {
      out.push({ type: 'ident', value: 'sqrt' });
      i++;
      continue;
    }

    // Greek / multi-char identifiers
    if (/[A-Za-zπθφτ₀ₐ]/.test(ch)) {
      const rest = s.slice(i);
      const idMatch = rest.match(/^[A-Za-zπθφτ₀ₐ][A-Za-z0-9_⁻¹₀ₐ]*/);
      if (!idMatch) return null;
      const word = idMatch[0];
      const lower = word.toLowerCase();

      if (lower === 'npr') {
        out.push({ type: 'op', value: 'nPr' });
      } else if (lower === 'ncr') {
        out.push({ type: 'op', value: 'nCr' });
      } else if (
        RESERVED_FUNCS.has(lower) ||
        CONST_ALIASES[word] === 'π' ||
        word === 'c₀' ||
        word === 'Nₐ' ||
        word === 'Ans' ||
        lower === 'ans'
      ) {
        out.push({ type: 'ident', value: word });
      } else if (word.length > 1 && /^[a-z]+$/i.test(word) && !/^(pi|tau|phi|c0|na)$/i.test(word)) {
        // Check if followed by '(' -> function name; otherwise split implicit single-letter multiplication like 2xy -> 2*x*y
        const after = s.slice(i + word.length).trimStart();
        if (after.startsWith('(')) {
          out.push({ type: 'ident', value: word });
        } else if (/^[a-z]{2,}$/i.test(word) && word.length <= 4) {
          // Could be a user-defined multi-char variable or implicit multiplication: keep as ident and resolve at eval time!
          out.push({ type: 'ident', value: word });
        } else {
          out.push({ type: 'ident', value: word });
        }
      } else {
        out.push({ type: 'ident', value: word });
      }
      i += word.length;
      continue;
    }

    if (ch === '(') {
      out.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      out.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      out.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === '=') {
      out.push({ type: 'eq' });
      i++;
      continue;
    }
    if (ch === '%' || ch === '!') {
      out.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      out.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    return null;
  }

  // Insert implicit multiplication tokens where mathematically unambiguous:
  // 2x -> 2 * x, 2(x+1) -> 2 * (x+1), (a)(b) -> (a)*(b), x(y+1) ONLY if x is not a function
  const withMul: RawTok[] = [];
  for (let k = 0; k < out.length; k++) {
    const curr = out[k];
    const prev = withMul[withMul.length - 1];
    if (prev) {
      const prevIsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix' ||
        (prev.type === 'ident' && !RESERVED_FUNCS.has(prev.value.toLowerCase()));
      const currStartsValue =
        curr.type === 'num' ||
        curr.type === 'lparen' ||
        curr.type === 'ident';

      const isFnCall =
        prev.type === 'ident' &&
        RESERVED_FUNCS.has(prev.value.toLowerCase()) &&
        curr.type === 'lparen';

      if (prevIsValue && currStartsValue && !isFnCall) {
        withMul.push({ type: 'op', value: '*' });
      }
    }
    withMul.push(curr);
  }

  return withMul;
}

type ExprAst =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; arg: ExprAst }
  | { kind: 'postfix'; op: '%' | '!'; arg: ExprAst }
  | { kind: 'bin'; op: string; left: ExprAst; right: ExprAst }
  | { kind: 'call'; name: string; args: ExprAst[] };

function parseExpressionAst(rawExpr: string): ExprAst | null {
  const tokens = tokenizeMathText(rawExpr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAdd(): ExprAst | null {
    let left = parseMul();
    if (!left) return null;
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: string }).value;
      const right = parseMul();
      if (!right) return null;
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parseMul(): ExprAst | null {
    let left = parseComb();
    if (!left) return null;
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '*' || (peek() as { value: string }).value === '/')) {
      const op = (consume() as { value: string }).value;
      const right = parseComb();
      if (!right) return null;
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parseComb(): ExprAst | null {
    let left = parsePow();
    if (!left) return null;
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === 'nPr' || (peek() as { value: string }).value === 'nCr')) {
      const op = (consume() as { value: string }).value;
      const right = parsePow();
      if (!right) return null;
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parsePow(): ExprAst | null {
    const base = parseUnary();
    if (!base) return null;
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exp = parsePow();
      if (!exp) return null;
      return { kind: 'bin', op: '^', left: base, right: exp };
    }
    return base;
  }

  function parseUnary(): ExprAst | null {
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
      consume();
      const arg = parseUnary();
      if (!arg) return null;
      return { kind: 'unary', arg };
    }
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
      consume();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): ExprAst | null {
    let node = parsePrimary();
    if (!node) return null;
    while (peek()?.type === 'postfix') {
      const p = (consume() as { value: '%' | '!' }).value;
      node = { kind: 'postfix', op: p, arg: node };
    }
    return node;
  }

  function parsePrimary(): ExprAst | null {
    const tok = peek();
    if (!tok) return null;

    if (tok.type === 'num') {
      consume();
      return { kind: 'num', value: tok.value };
    }

    if (tok.type === 'lparen') {
      consume();
      const inner = parseAdd();
      if (!inner) return null;
      if (peek()?.type !== 'rparen') return null;
      consume();
      return inner;
    }

    if (tok.type === 'ident') {
      consume();
      if (peek()?.type === 'lparen') {
        consume();
        const args: ExprAst[] = [];
        if (peek()?.type !== 'rparen') {
          while (true) {
            const arg = parseAdd();
            if (!arg) return null;
            args.push(arg);
            if (peek()?.type === 'comma') {
              consume();
              continue;
            }
            break;
          }
        }
        if (peek()?.type !== 'rparen') return null;
        consume();
        return { kind: 'call', name: tok.value.toLowerCase(), args };
      }
      return { kind: 'var', name: tok.value };
    }

    return null;
  }

  const root = parseAdd();
  if (!root || pos < tokens.length) return null;
  return root;
}

function evalExprAst(
  node: ExprAst,
  env: Record<string, number>,
  angleUnit: AngleUnit,
): number {
  const toRad = angleUnit === 'DEG' ? Math.PI / 180 : 1;
  const fromRad = angleUnit === 'DEG' ? 180 / Math.PI : 1;

  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var': {
      if (Object.prototype.hasOwnProperty.call(env, node.name)) {
        return env[node.name];
      }
      if (node.name.toLowerCase() === 'ans' && Object.prototype.hasOwnProperty.call(env, 'Ans')) {
        return env.Ans;
      }
      const constSym = CONST_ALIASES[node.name] ?? CONST_ALIASES[node.name.toLowerCase()];
      if (constSym && Object.prototype.hasOwnProperty.call(CONSTANT_VALUE_MAP, constSym)) {
        return CONSTANT_VALUE_MAP[constSym];
      }
      // Support implicit multi-letter product like "xy" if both x and y exist in env
      if (node.name.length > 1 && /^[a-z]+$/i.test(node.name)) {
        let prod = 1;
        for (const ch of node.name) {
          if (Object.prototype.hasOwnProperty.call(env, ch)) {
            prod *= env[ch];
          } else {
            return NaN;
          }
        }
        return prod;
      }
      return NaN;
    }
    case 'unary':
      return -evalExprAst(node.arg, env, angleUnit);
    case 'postfix': {
      const v = evalExprAst(node.arg, env, angleUnit);
      return node.op === '%' ? v * 0.01 : factorial(v);
    }
    case 'bin': {
      const l = evalExprAst(node.left, env, angleUnit);
      const r = evalExprAst(node.right, env, angleUnit);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return r === 0 ? NaN : l / r;
        case '^':
          return Math.pow(l, r);
        case 'nPr':
          return permutation(l, r);
        case 'nCr':
          return combination(l, r);
        default:
          return NaN;
      }
    }
    case 'call': {
      const { name, args } = node;

      // Summation Σ(expr, var, start, end)
      if (name === 'sum' && args.length === 4 && args[1].kind === 'var') {
        const loopVar = args[1].name;
        const start = Math.round(evalExprAst(args[2], env, angleUnit));
        const end = Math.round(evalExprAst(args[3], env, angleUnit));
        if (!Number.isFinite(start) || !Number.isFinite(end) || Math.abs(end - start) > 20000) {
          return NaN;
        }
        let total = 0;
        const step = start <= end ? 1 : -1;
        for (let k = start; step > 0 ? k <= end : k >= end; k += step) {
          const term = evalExprAst(args[0], { ...env, [loopVar]: k }, angleUnit);
          if (!Number.isFinite(term)) return NaN;
          total += term;
        }
        return total;
      }

      // Product Π(expr, var, start, end)
      if (name === 'prod' && args.length === 4 && args[1].kind === 'var') {
        const loopVar = args[1].name;
        const start = Math.round(evalExprAst(args[2], env, angleUnit));
        const end = Math.round(evalExprAst(args[3], env, angleUnit));
        if (!Number.isFinite(start) || !Number.isFinite(end) || Math.abs(end - start) > 2000) {
          return NaN;
        }
        let product = 1;
        const step = start <= end ? 1 : -1;
        for (let k = start; step > 0 ? k <= end : k >= end; k += step) {
          const term = evalExprAst(args[0], { ...env, [loopVar]: k }, angleUnit);
          if (!Number.isFinite(term)) return NaN;
          product *= term;
        }
        return product;
      }

      // Definite Integral ∫(expr, var, a, b) via composite Simpson's rule
      if (name === 'int' && args.length === 4 && args[1].kind === 'var') {
        const intVar = args[1].name;
        const a = evalExprAst(args[2], env, angleUnit);
        const b = evalExprAst(args[3], env, angleUnit);
        if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
        if (a === b) return 0;
        const n = 400; // even intervals
        const h = (b - a) / n;
        let sum = 0;
        for (let i = 0; i <= n; i++) {
          const x = a + i * h;
          const fx = evalExprAst(args[0], { ...env, [intVar]: x }, angleUnit);
          if (!Number.isFinite(fx)) return NaN;
          const coeff = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
          sum += coeff * fx;
        }
        const rawInt = (h / 3) * sum;
        return Math.abs(rawInt) < 1e-12 ? 0 : Number(rawInt.toPrecision(12));
      }

      // Numerical Derivative d/dx(expr, var, x0) or d/dx(expr, x0) (defaults var='x')
      if (name === 'deriv' || name === 'd/dx') {
        let targetAst: ExprAst;
        let diffVar = 'x';
        let x0: number;
        if (args.length === 3 && args[1].kind === 'var') {
          targetAst = args[0];
          diffVar = args[1].name;
          x0 = evalExprAst(args[2], env, angleUnit);
        } else if (args.length === 2) {
          targetAst = args[0];
          x0 = evalExprAst(args[1], env, angleUnit);
        } else {
          return NaN;
        }
        if (!Number.isFinite(x0)) return NaN;
        const h = Math.max(1e-3, Math.abs(x0) * 1e-4);
        const f = (t: number) => evalExprAst(targetAst, { ...env, [diffVar]: t }, angleUnit);
        const fm2 = f(x0 - 2 * h);
        const fm1 = f(x0 - h);
        const fp1 = f(x0 + h);
        const fp2 = f(x0 + 2 * h);
        if (!Number.isFinite(fm2) || !Number.isFinite(fm1) || !Number.isFinite(fp1) || !Number.isFinite(fp2)) {
          return NaN;
        }
        const rawDeriv = (-fp2 + 8 * fp1 - 8 * fm1 + fm2) / (12 * h);
        return Math.abs(rawDeriv) < 1e-11 ? 0 : Number(rawDeriv.toPrecision(11));
      }

      if (args.length !== 1) return NaN;
      const arg = evalExprAst(args[0], env, angleUnit);
      switch (name) {
        case 'sin':
          if (angleUnit === 'DEG' && Math.abs(arg % 180) === 0) return 0;
          return Math.sin(arg * toRad);
        case 'cos':
          if (angleUnit === 'DEG' && Math.abs(arg % 180) === 90) return 0;
          return Math.cos(arg * toRad);
        case 'tan':
          if (angleUnit === 'DEG' && Math.abs(arg % 180) === 90) return NaN;
          if (angleUnit === 'DEG' && Math.abs(arg % 180) === 0) return 0;
          return Math.tan(arg * toRad);
        case 'asin':
        case 'sin⁻¹':
          return Math.asin(arg) * fromRad;
        case 'acos':
        case 'cos⁻¹':
          return Math.acos(arg) * fromRad;
        case 'atan':
        case 'tan⁻¹':
          return Math.atan(arg) * fromRad;
        case 'ln':
          return arg <= 0 ? NaN : Math.log(arg);
        case 'log':
          return arg <= 0 ? NaN : Math.log10(arg);
        case 'sqrt':
          return arg < 0 ? NaN : Math.sqrt(arg);
        case 'abs':
          return Math.abs(arg);
        case 'exp':
          return Math.exp(arg);
        default:
          return NaN;
      }
    }
  }
}

// ---------------- Bridge to Solver Tokens for Equations & Graphing ----------------

interface SolverTokenBridgeResult {
  tokens: string[];
  /** Maps canonical solver variable ('x','y',...) back to the user's original variable name ('m','radius',...) */
  reverseVarMap: Record<string, string>;
}

export function restoreOriginalVariableNames(
  text: string,
  reverseVarMap: Record<string, string>,
): string {
  const entries = Object.entries(reverseVarMap);
  if (entries.length === 0) return text;
  let result = text;
  for (const [slot, original] of entries) {
    // Only replace standalone variable slot tokens, avoiding digits or function names like exp
    const escaped = slot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, 'g');
    result = result.replace(re, original);
  }
  return result;
}

function textToSolverTokensWithMap(
  expr: string,
  definedEnv: Record<string, number> = {},
): SolverTokenBridgeResult | null {
  const rawTokens = tokenizeMathText(expr);
  if (!rawTokens || rawTokens.length === 0) return null;

  const hasEqInExpr = rawTokens.some((t) => t.type === 'eq');

  // Collect solver variable names already used literally in the expression so aliases never collide
  const usedSlots = new Set<string>();
  for (let i = 0; i < rawTokens.length; i++) {
    const t = rawTokens[i];
    if (
      t.type === 'ident' &&
      !Object.prototype.hasOwnProperty.call(definedEnv, t.value) &&
      !(t.value.toLowerCase() in SOLVER_FUNC_CANONICAL && rawTokens[i + 1]?.type === 'lparen') &&
      (EQUATION_VARIABLES as readonly string[]).includes(t.value)
    ) {
      usedSlots.add(t.value);
    }
  }

  const aliasToSlot = new Map<string, string>();
  const reverseVarMap: Record<string, string> = {};

  const allocateSlot = (origName: string): string | null => {
    if (aliasToSlot.has(origName)) return aliasToSlot.get(origName)!;
    for (const candidate of EQUATION_VARIABLES) {
      if (!usedSlots.has(candidate)) {
        usedSlots.add(candidate);
        aliasToSlot.set(origName, candidate);
        reverseVarMap[candidate] = origName;
        return candidate;
      }
    }
    return null;
  };

  const out: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const t = rawTokens[i];
    if (t.type === 'num') {
      out.push(t.raw);
    } else if (t.type === 'lparen') {
      out.push('(');
    } else if (t.type === 'rparen') {
      out.push(')');
    } else if (t.type === 'comma') {
      out.push(',');
    } else if (t.type === 'eq') {
      out.push('=');
    } else if (t.type === 'postfix') {
      if (out.length > 0 && !out[out.length - 1].endsWith(t.value)) {
        out[out.length - 1] = `${out[out.length - 1]}${t.value}`;
      } else {
        out.push(t.value);
      }
    } else if (t.type === 'op') {
      const mapped = t.value === '*' ? '×' : t.value === '/' ? '÷' : t.value;
      out.push(mapped);
    } else if (t.type === 'ident') {
      const lower = t.value.toLowerCase();
      if (STRUCTURE_NAMES.has(lower)) return null; // Evaluated directly by text evaluator

      if (Object.prototype.hasOwnProperty.call(definedEnv, t.value)) {
        out.push(String(definedEnv[t.value]));
        continue;
      }
      if (lower === 'ans' && Object.prototype.hasOwnProperty.call(definedEnv, 'Ans')) {
        out.push(String(definedEnv.Ans));
        continue;
      }

      if (lower in SOLVER_FUNC_CANONICAL && rawTokens[i + 1]?.type === 'lparen') {
        out.push(SOLVER_FUNC_CANONICAL[lower]);
        i++; // consume '('
        continue;
      }

      // Built-in constants (allow 'g' and 'h' to act as normal algebra variables in '=' equations)
      const constSym = CONST_ALIASES[t.value] ?? CONST_ALIASES[lower];
      if (
        constSym &&
        (EQUATION_PURE_CONSTANTS.has(constSym) || !hasEqInExpr)
      ) {
        out.push(constSym);
        continue;
      }

      // Standard single-letter solver variables ('x', 'y', 'z', 'a', 'b', 'c', 't', 'θ')
      if ((EQUATION_VARIABLES as readonly string[]).includes(t.value)) {
        out.push(t.value);
        continue;
      }

      // Any other custom variable name (e.g. 'm', 'n', 'k', 'r', 'X', 'radius', 'x1') -> alias cleanly!
      if (t.value.length >= 2 && /^[a-z]+$/i.test(t.value)) {
        const chars = Array.from(t.value);
        // Split 2-3 char product like 'xy' if every letter is a standard equation variable or defined in env
        if (
          chars.length <= 3 &&
          chars.every((c) => (EQUATION_VARIABLES as readonly string[]).includes(c) || c in definedEnv)
        ) {
          chars.forEach((c, idx) => {
            if (idx > 0) out.push('×');
            out.push(c in definedEnv ? String(definedEnv[c]) : c);
          });
          continue;
        }
      }

      const slot = allocateSlot(t.value);
      if (slot) {
        out.push(slot);
        continue;
      }

      return null;
    }
  }

  return { tokens: out, reverseVarMap };
}

export function textToSolverTokens(
  expr: string,
  definedEnv: Record<string, number> = {},
): string[] | null {
  return textToSolverTokensWithMap(expr, definedEnv)?.tokens ?? null;
}

function splitMultiStepOrCommaAssignments(input: string): string[] {
  const semiSteps = input
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (semiSteps.length > 1 || !input.includes(',')) {
    return semiSteps;
  }

  // Also support comma-separated variable steps like "a = 3, b = 4, a + b"
  // while keeping equation systems like "2x + y = 7, x - y = 2" intact!
  const commaParts = input
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (commaParts.length >= 2) {
    const leadingAreAssignments = commaParts
      .slice(0, -1)
      .every((p) => /^([A-Za-z][A-Za-z0-9_]*)\s*=\s*(.+)$/.test(p));
    const lastPart = commaParts[commaParts.length - 1];
    const lastHasEquals = lastPart.includes('=');
    const hasStructureCall = /(?:Σ|Π|∫|sum|prod|int|d\/dx|deriv)\s*\(/i.test(input);
    if (leadingAreAssignments && !lastHasEquals && !hasStructureCall) {
      return commaParts;
    }
  }

  return semiSteps;
}

/**
 * Evaluates a complex multi-step text expression (including semicolon variable definitions,
 * Σ/Π/∫/d/dx structures, arithmetic, and equations/systems).
 */
export function evaluateTextExpression(
  input: string,
  angleUnit: AngleUnit = 'DEG',
  initialEnv: Record<string, number> = {},
  preferredVar: string | null = null,
): TextEvalResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      displayText: '0',
      fraction: null,
      solvedAnswers: [],
      expressionText: '',
      definedVariables: { ...initialEnv },
      newlyDefinedVariables: {},
      solverTokens: null,
      error: null,
    };
  }

  const env: Record<string, number> = { ...initialEnv };
  const localEnv: Record<string, number> = {};
  const newlyDefinedVariables: Record<string, number> = {};
  if (Object.prototype.hasOwnProperty.call(initialEnv, 'Ans')) {
    localEnv.Ans = initialEnv.Ans;
  }

  const steps = splitMultiStepOrCommaAssignments(trimmed);

  if (steps.length === 0) {
    return {
      ok: false,
      displayText: '0',
      fraction: null,
      solvedAnswers: [],
      expressionText: '',
      definedVariables: env,
      newlyDefinedVariables: {},
      solverTokens: null,
      error: null,
    };
  }

  // Process preceding assignment steps: e.g. "r = 5; h = r * 2; π * r^2 * h"
  for (let idx = 0; idx < steps.length - 1; idx++) {
    const step = steps[idx];
    const assignMatch = step.match(/^([A-Za-z][A-Za-z0-9_]*)\s*=\s*(.+)$/);
    if (!assignMatch) {
      return {
        ok: false,
        displayText: 'Error',
        fraction: null,
        solvedAnswers: [],
        expressionText: trimmed,
        definedVariables: env,
        newlyDefinedVariables,
        solverTokens: null,
        error: `Step "${step}" must assign a value (e.g. a = 5)`,
      };
    }
    const varName = assignMatch[1];
    const rhsAst = parseExpressionAst(assignMatch[2]);
    if (!rhsAst) {
      return {
        ok: false,
        displayText: 'Error',
        fraction: null,
        solvedAnswers: [],
        expressionText: trimmed,
        definedVariables: env,
        newlyDefinedVariables,
        solverTokens: null,
        error: `Could not read "${assignMatch[2]}"`,
      };
    }
    const val = evalExprAst(rhsAst, env, angleUnit);
    if (!Number.isFinite(val)) {
      return {
        ok: false,
        displayText: 'Error',
        fraction: null,
        solvedAnswers: [],
        expressionText: trimmed,
        definedVariables: env,
        newlyDefinedVariables,
        solverTokens: null,
        error: `Value for ${varName} needs a defined number`,
      };
    }
    env[varName] = val;
    localEnv[varName] = val;
    newlyDefinedVariables[varName] = val;
  }

  const finalStep = steps[steps.length - 1];

  // Quick helpful validation for trailing '=' without right-hand side
  if (/=\s*$/.test(finalStep)) {
    return {
      ok: false,
      displayText: 'Error',
      fraction: null,
      solvedAnswers: [],
      expressionText: trimmed,
      definedVariables: env,
      newlyDefinedVariables,
      solverTokens: null,
      error: 'Enter a value after "=" (e.g. 2x + 5 = 13)',
    };
  }

  // Check if final step itself is an assignment (e.g. user typed "a = 3" alone or "a=3; b=a+2")
  const finalAssign = finalStep.match(/^([A-Za-z][A-Za-z0-9_]*)\s*=\s*(.+)$/);
  if (finalAssign) {
    const varName = finalAssign[1];
    const rhsAst = parseExpressionAst(finalAssign[2]);
    if (rhsAst) {
      const val = evalExprAst(rhsAst, env, angleUnit);
      if (Number.isFinite(val)) {
        // Distinguish equation "x = 5" vs user variable binding "r = 5" when RHS is constant/defined
        const isSolverVarAlone =
          steps.length === 1 && (EQUATION_VARIABLES as readonly string[]).includes(varName);
        if (!isSolverVarAlone) {
          env[varName] = val;
          localEnv[varName] = val;
          newlyDefinedVariables[varName] = val;
          const displayText = formatNumericResult(val);
          return {
            ok: true,
            displayText,
            fraction: decimalToFraction(val),
            solvedAnswers: [`${varName} = ${displayText}`],
            expressionText: trimmed,
            definedVariables: env,
            newlyDefinedVariables,
            solverTokens: null,
            error: null,
          };
        }
      }
    }
  }

  // Try direct AST evaluation first (handles Σ, Π, ∫, d/dx, defined variables, pure arithmetic)
  const directAst = parseExpressionAst(finalStep);
  let directNumericVal: number | null = null;
  if (directAst) {
    const val = evalExprAst(directAst, env, angleUnit);
    directNumericVal = val;
    if (Number.isFinite(val)) {
      const displayText = formatNumericResult(val);
      const bridge = textToSolverTokensWithMap(finalStep, env);
      return {
        ok: true,
        displayText,
        fraction: decimalToFraction(val),
        solvedAnswers: [],
        expressionText: trimmed,
        definedVariables: env,
        newlyDefinedVariables,
        solverTokens: bridge?.tokens ?? null,
        numericValue: val,
        error: null,
      };
    }
  }

  // Bridge to symbolic/numeric equation & system solver (supports ANY variable via aliasing!)
  // Inside an equation with '=', use localEnv (+ Ans) so previously saved variables don't swallow equation unknowns like 2r + 1 = 15
  const solverEnv = finalStep.includes('=') ? localEnv : env;
  const bridge = textToSolverTokensWithMap(finalStep, solverEnv);
  const solverTokens = bridge?.tokens ?? null;
  if (solverTokens && solverTokens.length > 0 && hasEquationOrVariables(solverTokens)) {
    const mappedPreferred =
      preferredVar && bridge
        ? Object.entries(bridge.reverseVarMap).find(([, orig]) => orig === preferredVar)?.[0] ??
          preferredVar
        : preferredVar;

    const outcome: SolveOutcome = solveEquationTokens(solverTokens, angleUnit, mappedPreferred);
    if (outcome.ok) {
      const reverseMap = bridge?.reverseVarMap ?? {};
      const restoredDisplay = restoreOriginalVariableNames(outcome.displayText, reverseMap);
      const restoredAnswers = outcome.answers.map((a) =>
        restoreOriginalVariableNames(a, reverseMap),
      );
      const restoredExpr = restoreOriginalVariableNames(
        outcome.expressionText || finalStep,
        reverseMap,
      );

      let frac: FractionRepresentation | null = null;
      if (restoredAnswers.length === 1) {
        const eqIdx = restoredAnswers[0].indexOf('=');
        const valPart =
          eqIdx !== -1 ? restoredAnswers[0].slice(eqIdx + 1).trim() : restoredAnswers[0];
        frac = stringDecimalToFraction(valPart);
      }

      const enrichedAnswers = restoredAnswers.map((ans) => {
        const eqIdx = ans.indexOf('=');
        if (eqIdx === -1) return ans;
        const rhs = ans.slice(eqIdx + 1).trim();
        const f = stringDecimalToFraction(rhs);
        return f ? `${ans} (${f.formatted})` : ans;
      });

      return {
        ok: true,
        displayText: restoredDisplay,
        fraction: frac,
        solvedAnswers: enrichedAnswers,
        expressionText: restoredExpr,
        definedVariables: env,
        newlyDefinedVariables,
        solverTokens,
        reverseVarMap: reverseMap,
        error: null,
      };
    }
  }

  const openCount = (finalStep.match(/\(/g) || []).length;
  const closeCount = (finalStep.match(/\)/g) || []).length;
  const helpfulError =
    openCount !== closeCount
      ? 'Check matching parentheses ( )'
      : 'Check expression syntax or finish typing';

  return {
    ok: false,
    displayText: 'Error',
    fraction: null,
    solvedAnswers: [],
    expressionText: trimmed,
    definedVariables: env,
    newlyDefinedVariables,
    solverTokens,
    numericValue: directNumericVal,
    error: helpfulError,
  };
}

/**
 * Extracts currently defined variable bindings from the text input up to the caret position,
 * merged with saved variables, active calculator variables, and last answer.
 */
export function extractDefinedVariablesForSuggest(
  text: string,
  activeCalculatorVars: string[],
  lastAnswer: string | null,
  angleUnit: AngleUnit = 'DEG',
  savedVariables: Record<string, number> = {},
): DefinedVariableEntry[] {
  const entries: DefinedVariableEntry[] = [];
  const seen = new Set<string>();

  const env: Record<string, number> = { ...savedVariables };
  if (lastAnswer && /^-?\d+(?:\.\d+)?$/.test(lastAnswer.replace(/,/g, ''))) {
    env.Ans = Number(lastAnswer.replace(/,/g, ''));
  }

  // 1) Parse semicolon or comma variable bindings typed in the text input
  const steps = splitMultiStepOrCommaAssignments(text);
  for (const step of steps) {
    const m = step.trim().match(/^([A-Za-z][A-Za-z0-9_]*)\s*=\s*(.+)$/);
    if (!m) continue;
    const varName = m[1];
    const rhsAst = parseExpressionAst(m[2]);
    let val: number | null = null;
    if (rhsAst) {
      const computed = evalExprAst(rhsAst, env, angleUnit);
      if (Number.isFinite(computed)) {
        val = computed;
        env[varName] = computed;
      }
    }
    if (!seen.has(varName)) {
      seen.add(varName);
      entries.push({
        name: varName,
        value: val,
        valueText: val !== null ? formatCleanNumber(val) : undefined,
        source: 'defined',
        description: val !== null ? `Defined = ${formatCleanNumber(val)}` : 'Defined variable',
      });
    }
  }

  // 2) Previously saved variables from earlier steps
  for (const [varName, val] of Object.entries(savedVariables)) {
    if (!seen.has(varName) && Number.isFinite(val)) {
      seen.add(varName);
      entries.push({
        name: varName,
        value: val,
        valueText: formatCleanNumber(val),
        source: 'defined',
        description: `Saved = ${formatCleanNumber(val)}`,
      });
    }
  }

  // 3) Active variables present in calculator token state
  for (const v of activeCalculatorVars) {
    if (!seen.has(v)) {
      seen.add(v);
      entries.push({
        name: v,
        value: null,
        source: 'equation',
        description: 'Active equation variable',
      });
    }
  }

  // 4) Ans from last evaluated answer
  if (env.Ans !== undefined && !seen.has('Ans')) {
    seen.add('Ans');
    entries.push({
      name: 'Ans',
      value: env.Ans,
      valueText: formatCleanNumber(env.Ans),
      source: 'ans',
      description: `Previous answer = ${formatCleanNumber(env.Ans)}`,
    });
  }

  return entries;
}

/**
 * Computes variable/constant/function auto-suggestions for the word right before cursorPos.
 */
export function getAutoSuggestions(
  text: string,
  cursorPos: number,
  activeCalculatorVars: string[],
  lastAnswer: string | null,
  angleUnit: AngleUnit = 'DEG',
  savedVariables: Record<string, number> = {},
): { prefix: string; replaceStart: number; items: AutoSuggestionItem[] } {
  const beforeCursor = text.slice(0, cursorPos);
  const wordMatch = beforeCursor.match(/([A-Za-zπθφτ][A-Za-z0-9_]*)$/);
  if (!wordMatch) {
    return { prefix: '', replaceStart: cursorPos, items: [] };
  }

  const prefix = wordMatch[1];
  const replaceStart = cursorPos - prefix.length;
  const lowerPrefix = prefix.toLowerCase();

  // Do not interrupt if user is currently on the LHS of a brand-new assignment "myvar ="
  const currentStep = beforeCursor.split(/[;\n]/).pop() || '';
  if (!currentStep.includes('=') && currentStep.trim() === prefix && prefix.length === 1 && activeCalculatorVars.length === 0) {
    // Still show matching variables/constants if there are defined variables or constants!
  }

  const definedVars = extractDefinedVariablesForSuggest(
    beforeCursor,
    activeCalculatorVars,
    lastAnswer,
    angleUnit,
    savedVariables,
  );

  const items: AutoSuggestionItem[] = [];
  const usedLabels = new Set<string>();

  // Priority 1: Currently defined variables & active calculator variables
  for (const dv of definedVars) {
    if (dv.name.toLowerCase().startsWith(lowerPrefix)) {
      usedLabels.add(dv.name);
      items.push({
        insertText: dv.name,
        label: dv.name,
        detail: dv.description,
        category: 'variable',
      });
    }
  }

  // Priority 2: Solver variables (x, y, z, a, b, c, t) when single-letter matches
  for (const v of EQUATION_VARIABLES) {
    if (!usedLabels.has(v) && v.toLowerCase().startsWith(lowerPrefix)) {
      usedLabels.add(v);
      items.push({
        insertText: v,
        label: v,
        detail: 'Equation variable',
        category: 'variable',
      });
    }
  }

  // Priority 3: Built-in Constants
  for (const c of MATH_CONSTANTS) {
    const aliases = [c.symbol, c.label];
    if (
      !usedLabels.has(c.symbol) &&
      aliases.some((a) => a.toLowerCase().startsWith(lowerPrefix))
    ) {
      usedLabels.add(c.symbol);
      items.push({
        insertText: c.symbol,
        label: `${c.symbol} (${c.label})`,
        detail: `Constant ≈ ${c.hint}`,
        category: 'constant',
      });
    }
  }

  // Priority 4: Functions & Complex Structures
  for (const fn of FUNCTION_CATALOG) {
    if (!usedLabels.has(fn.name) && fn.name.startsWith(lowerPrefix)) {
      usedLabels.add(fn.name);
      items.push({
        insertText: fn.insertText,
        label: fn.name,
        detail: fn.detail,
        category: fn.category,
      });
    }
  }

  return {
    prefix,
    replaceStart,
    items: items.slice(0, 6),
  };
}

/**
 * Tokenizes text into typed segments for safe React syntax highlighting (zero innerHTML).
 */
export function tokenizeHighlightedMath(
  input: string,
  definedVarNames: string[] = [],
): HighlightedSegment[] {
  if (!input) return [];
  const definedSet = new Set(definedVarNames);
  const segments: HighlightedSegment[] = [];
  let i = 0;

  while (i < input.length) {
    const rest = input.slice(i);

    // Whitespace
    const ws = rest.match(/^\s+/);
    if (ws) {
      segments.push({ text: ws[0], kind: 'text' });
      i += ws[0].length;
      continue;
    }

    // Numbers
    const num = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
    if (num) {
      segments.push({ text: num[0], kind: 'number' });
      i += num[0].length;
      continue;
    }

    // d/dx structure
    const ddx = rest.match(/^d\/dx\b/i);
    if (ddx) {
      segments.push({ text: ddx[0], kind: 'structure' });
      i += ddx[0].length;
      continue;
    }

    // Structures Σ Π ∫
    if (input[i] === 'Σ' || input[i] === 'Π' || input[i] === '∫') {
      segments.push({ text: input[i], kind: 'structure' });
      i++;
      continue;
    }

    // √
    if (input[i] === '√') {
      segments.push({ text: '√', kind: 'function' });
      i++;
      continue;
    }

    // Identifiers
    const id = rest.match(/^[A-Za-zπθφτ₀ₐ][A-Za-z0-9_⁻¹₀ₐ]*/);
    if (id) {
      const word = id[0];
      const lower = word.toLowerCase();
      if (lower === 'sum' || lower === 'prod' || lower === 'int' || lower === 'deriv') {
        segments.push({ text: word, kind: 'structure' });
      } else if (lower === 'npr' || lower === 'ncr') {
        segments.push({ text: word, kind: 'operator' });
      } else if (RESERVED_FUNCS.has(lower)) {
        segments.push({ text: word, kind: 'function' });
      } else if (CONST_ALIASES[word] || CONST_ALIASES[lower]) {
        segments.push({ text: word, kind: 'constant' });
      } else if (definedSet.has(word) || (EQUATION_VARIABLES as readonly string[]).includes(word) || /^[a-z]$/i.test(word)) {
        segments.push({ text: word, kind: 'variable' });
      } else {
        segments.push({ text: word, kind: 'variable' });
      }
      i += word.length;
      continue;
    }

    const ch = input[i];
    if ('+-*/×÷^=%!²³|'.includes(ch)) {
      segments.push({ text: ch, kind: 'operator' });
    } else if (ch === '(' || ch === ')') {
      segments.push({ text: ch, kind: 'paren' });
    } else if (ch === ',' || ch === ';') {
      segments.push({ text: ch, kind: 'separator' });
    } else {
      segments.push({ text: ch, kind: 'text' });
    }
    i++;
  }

  return segments;
}
