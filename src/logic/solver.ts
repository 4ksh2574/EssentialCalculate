import { AngleUnit } from '../types/calculator';

export const EQUATION_VARIABLES = ['x', 'y', 'z', 'a', 'b', 'c', 't', 'θ'] as const;
export type VariableSymbol = (typeof EQUATION_VARIABLES)[number];

export interface ConstantDef {
  symbol: string;
  label: string;
  value: number;
  hint: string;
}

export const MATH_CONSTANTS: ConstantDef[] = [
  { symbol: 'π', label: 'Pi', value: Math.PI, hint: '3.1416' },
  { symbol: 'e', label: 'Euler', value: Math.E, hint: '2.7183' },
  { symbol: 'φ', label: 'Golden Ratio', value: (1 + Math.sqrt(5)) / 2, hint: '1.6180' },
  { symbol: 'τ', label: 'Tau (2π)', value: 2 * Math.PI, hint: '6.2832' },
  { symbol: 'g', label: 'Gravity', value: 9.80665, hint: '9.807' },
  { symbol: 'c₀', label: 'Speed of Light', value: 299792458, hint: '3e8' },
  { symbol: 'h', label: 'Planck', value: 6.62607015e-34, hint: '6.6e-34' },
  { symbol: 'Nₐ', label: 'Avogadro', value: 6.02214076e23, hint: '6.0e23' },
];

export const CONSTANT_VALUE_MAP: Record<string, number> = MATH_CONSTANTS.reduce(
  (acc, item) => {
    acc[item.symbol] = item.value;
    return acc;
  },
  {} as Record<string, number>,
);

const VARIABLE_SET = new Set<string>(EQUATION_VARIABLES);
const OPERATORS = new Set(['+', '-', '×', '÷', '^', 'nPr', 'nCr']);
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
  '10^(',
  'e^(',
  'ABS(',
]);

export function isVariableToken(tok: string): boolean {
  return VARIABLE_SET.has(tok);
}

export function isConstantToken(tok: string): boolean {
  return Object.prototype.hasOwnProperty.call(CONSTANT_VALUE_MAP, tok);
}

export function isEquationOperatorToken(tok: string): boolean {
  return tok === '=' || tok === ',';
}

export function extractVariablesFromTokens(tokens: string[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const t of tokens) {
    if (VARIABLE_SET.has(t) && !seen.has(t)) {
      seen.add(t);
      ordered.push(t);
    }
  }
  return ordered;
}

export function hasEquationOrVariables(tokens: string[]): boolean {
  return tokens.some((t) => VARIABLE_SET.has(t) || t === '=' || t === ',');
}

// ---------------- AST Representation ----------------

export type AstNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: '-'; arg: AstNode }
  | { kind: 'postfix'; op: '%' | '!'; arg: AstNode }
  | { kind: 'bin'; op: '+' | '-' | '×' | '÷' | '^' | 'nPr' | 'nCr'; left: AstNode; right: AstNode }
  | { kind: 'func'; name: string; arg: AstNode };

type ParseTok =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string }
  | { type: 'op'; value: string }
  | { type: 'func'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'postfix'; value: '%' | '!' };

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  if (n === 0 || n === 1) return 1;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function permutation(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) return NaN;
  let res = 1;
  for (let i = 0; i < r; i++) {
    res *= n - i;
    if (!Number.isFinite(res)) return NaN;
  }
  return res;
}

export function combination(n: number, r: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) return NaN;
  const k = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (n - k + i)) / i;
    if (!Number.isFinite(res)) return NaN;
  }
  return Math.round(res);
}

function tokenizeAst(rawTokens: string[]): ParseTok[] | null {
  const out: ParseTok[] = [];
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
    } else if (VARIABLE_SET.has(tok)) {
      out.push({ type: 'var', name: tok });
    } else if (tok === '%' || tok === '!') {
      out.push({ type: 'postfix', value: tok });
    } else {
      let str = tok;
      const postfixes: ('%' | '!')[] = [];
      while (str.endsWith('%') || str.endsWith('!')) {
        postfixes.unshift(str.slice(-1) as '%' | '!');
        str = str.slice(0, -1);
      }
      if (isConstantToken(str)) {
        out.push({ type: 'num', value: CONSTANT_VALUE_MAP[str] });
      } else if (VARIABLE_SET.has(str)) {
        out.push({ type: 'var', name: str });
      } else if (str !== '' && str !== '-') {
        const num = Number(str);
        if (Number.isNaN(num)) return null;
        out.push({ type: 'num', value: num });
      }
      for (const p of postfixes) {
        out.push({ type: 'postfix', value: p });
      }
    }
  }
  return out;
}

function autoBalanceTokens(rawTokens: string[]): string[] {
  const cleaned = [...rawTokens];
  while (cleaned.length > 0 && OPERATORS.has(cleaned[cleaned.length - 1])) {
    cleaned.pop();
  }
  let openParens = 0;
  for (const t of cleaned) {
    if (t === '(' || FUNC_TOKENS.has(t)) openParens++;
    else if (t === ')') openParens = Math.max(0, openParens - 1);
  }
  while (openParens > 0) {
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
  return cleaned;
}

export function parseTokensToAst(rawTokens: string[]): AstNode | null {
  const cleaned = autoBalanceTokens(rawTokens);
  if (cleaned.length === 0) return null;
  const tokens = tokenizeAst(cleaned);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(): AstNode | null {
    let left = parseTerm();
    if (!left) return null;
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: '+' | '-' }).value;
      const right = parseTerm();
      if (!right) return null;
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parseTerm(): AstNode | null {
    let left = parseCombinatorics();
    if (!left) return null;
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '×' || (peek() as { value: string }).value === '÷')) {
      const op = (consume() as { value: '×' | '÷' }).value;
      const right = parseCombinatorics();
      if (!right) return null;
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parseCombinatorics(): AstNode | null {
    let left = parsePower();
    if (!left) return null;
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === 'nPr' || (peek() as { value: string }).value === 'nCr')) {
      const op = (consume() as { value: 'nPr' | 'nCr' }).value;
      const right = parsePower();
      if (!right) return null;
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parsePower(): AstNode | null {
    const base = parseUnary();
    if (!base) return null;
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exp = parsePower();
      if (!exp) return null;
      return { kind: 'bin', op: '^', left: base, right: exp };
    }
    return base;
  }

  function parseUnary(): AstNode | null {
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
      consume();
      const arg = parseUnary();
      if (!arg) return null;
      return { kind: 'unary', op: '-', arg };
    }
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
      consume();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): AstNode | null {
    let node = parsePrimary();
    if (!node) return null;
    while (peek()?.type === 'postfix') {
      const p = (consume() as { value: '%' | '!' }).value;
      node = { kind: 'postfix', op: p, arg: node };
    }
    return node;
  }

  function parsePrimary(): AstNode | null {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return { kind: 'num', value: tok.value };
    }
    if (tok.type === 'var') {
      consume();
      return { kind: 'var', name: tok.name };
    }
    if (tok.type === 'func') {
      consume();
      const arg = parseExpr();
      if (!arg) return null;
      if (peek()?.type === 'rparen') consume();
      return { kind: 'func', name: tok.value, arg };
    }
    if (tok.type === 'lparen') {
      consume();
      const arg = parseExpr();
      if (!arg) return null;
      if (peek()?.type === 'rparen') consume();
      return arg;
    }
    return null;
  }

  const root = parseExpr();
  if (!root || pos < tokens.length) return null;
  return root;
}

function applyFuncValue(name: string, arg: number, angleUnit: AngleUnit): number {
  const toRad = angleUnit === 'DEG' ? Math.PI / 180 : 1;
  const fromRad = angleUnit === 'DEG' ? 180 / Math.PI : 1;
  switch (name) {
    case 'SIN':
      if (angleUnit === 'DEG' && Math.abs(arg % 180) === 0) return 0;
      return Math.sin(arg * toRad);
    case 'COS':
      if (angleUnit === 'DEG' && Math.abs(arg % 180) === 90) return 0;
      return Math.cos(arg * toRad);
    case 'TAN':
      if (angleUnit === 'DEG' && Math.abs(arg % 180) === 90) return NaN;
      if (angleUnit === 'DEG' && Math.abs(arg % 180) === 0) return 0;
      return Math.tan(arg * toRad);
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
    case '10^':
      return Math.pow(10, arg);
    case 'e^':
      return Math.exp(arg);
    case 'ABS':
      return Math.abs(arg);
    default:
      return NaN;
  }
}

export function evalAst(node: AstNode, env: Record<string, number>, angleUnit: AngleUnit): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var':
      return Object.prototype.hasOwnProperty.call(env, node.name) ? env[node.name] : NaN;
    case 'unary':
      return -evalAst(node.arg, env, angleUnit);
    case 'postfix': {
      const v = evalAst(node.arg, env, angleUnit);
      return node.op === '%' ? v * 0.01 : factorial(v);
    }
    case 'func':
      return applyFuncValue(node.name, evalAst(node.arg, env, angleUnit), angleUnit);
    case 'bin': {
      const l = evalAst(node.left, env, angleUnit);
      const r = evalAst(node.right, env, angleUnit);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '×':
          return l * r;
        case '÷':
          return r === 0 ? NaN : l / r;
        case '^':
          return Math.pow(l, r);
        case 'nPr':
          return permutation(l, r);
        case 'nCr':
          return combination(l, r);
      }
    }
  }
}

export function astContainsFunc(node: AstNode, fnNames: ReadonlySet<string>): boolean {
  switch (node.kind) {
    case 'num':
    case 'var':
      return false;
    case 'unary':
    case 'postfix':
      return astContainsFunc(node.arg, fnNames);
    case 'func':
      return fnNames.has(node.name) || astContainsFunc(node.arg, fnNames);
    case 'bin':
      return astContainsFunc(node.left, fnNames) || astContainsFunc(node.right, fnNames);
  }
}

function astContainsCombinatorics(node: AstNode): boolean {
  switch (node.kind) {
    case 'num':
    case 'var':
      return false;
    case 'unary':
    case 'postfix':
      return astContainsCombinatorics(node.arg);
    case 'func':
      return astContainsCombinatorics(node.arg);
    case 'bin':
      return (
        node.op === 'nPr' ||
        node.op === 'nCr' ||
        astContainsCombinatorics(node.left) ||
        astContainsCombinatorics(node.right)
      );
  }
}

export function astContainsVar(node: AstNode, varName: string): boolean {
  switch (node.kind) {
    case 'num':
      return false;
    case 'var':
      return node.name === varName;
    case 'unary':
    case 'postfix':
      return astContainsVar(node.arg, varName);
    case 'func':
      return astContainsVar(node.arg, varName);
    case 'bin':
      return astContainsVar(node.left, varName) || astContainsVar(node.right, varName);
  }
}

// ---------------- Formatting Helpers ----------------

export function formatCleanNumber(val: number): string {
  if (!Number.isFinite(val)) return 'Error';
  if (Object.is(val, -0) || Math.abs(val) < 1e-11) return '0';
  const roundedInt = Math.round(val);
  if (Math.abs(val - roundedInt) < 1e-9 && Math.abs(roundedInt) < 1e14) {
    return String(roundedInt);
  }
  const abs = Math.abs(val);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-8)) {
    return val.toExponential(8).replace(/\.?0+e/, 'e');
  }
  const fixed = Number(val.toFixed(10));
  let s = String(fixed);
  if (s.includes('e')) {
    s = val.toPrecision(10).replace(/\.?0+$/, '');
  }
  return s;
}

function formatComplex(re: number, im: number): string {
  const r = Math.abs(re) < 1e-10 ? 0 : re;
  const i = Math.abs(im) < 1e-10 ? 0 : im;
  if (i === 0) return formatCleanNumber(r);
  const absIm = Math.abs(i);
  const imStr = Math.abs(absIm - 1) < 1e-9 ? 'i' : `${formatCleanNumber(absIm)}i`;
  if (r === 0) return i < 0 ? `-${imStr}` : imStr;
  return `${formatCleanNumber(r)} ${i < 0 ? '-' : '+'} ${imStr}`;
}

// ---------------- Polynomial Extraction & Complex Root Finding ----------------

type Poly = number[]; // poly[i] is coefficient of x^i

function trimPoly(p: Poly): Poly {
  const out = [...p];
  while (out.length > 1 && Math.abs(out[out.length - 1]) < 1e-13) {
    out.pop();
  }
  return out;
}

function addPoly(a: Poly, b: Poly): Poly {
  const len = Math.max(a.length, b.length);
  const out = new Array(len).fill(0);
  for (let i = 0; i < len; i++) {
    out[i] = (a[i] ?? 0) + (b[i] ?? 0);
  }
  return trimPoly(out);
}

function subPoly(a: Poly, b: Poly): Poly {
  const len = Math.max(a.length, b.length);
  const out = new Array(len).fill(0);
  for (let i = 0; i < len; i++) {
    out[i] = (a[i] ?? 0) - (b[i] ?? 0);
  }
  return trimPoly(out);
}

function mulPoly(a: Poly, b: Poly): Poly | null {
  if (a.length + b.length - 2 > 12) return null;
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      out[i + j] += a[i] * b[j];
    }
  }
  return trimPoly(out);
}

function toPoly(node: AstNode, varName: string, angleUnit: AngleUnit): Poly | null {
  switch (node.kind) {
    case 'num':
      return Number.isFinite(node.value) ? [node.value] : null;
    case 'var':
      return node.name === varName ? [0, 1] : null;
    case 'unary': {
      const p = toPoly(node.arg, varName, angleUnit);
      return p ? trimPoly(p.map((c) => -c)) : null;
    }
    case 'postfix': {
      const p = toPoly(node.arg, varName, angleUnit);
      if (!p || p.length > 1) return null;
      const v = node.op === '%' ? p[0] * 0.01 : factorial(p[0]);
      return Number.isFinite(v) ? [v] : null;
    }
    case 'func': {
      if (astContainsVar(node.arg, varName)) return null;
      const v = evalAst(node, {}, angleUnit);
      return Number.isFinite(v) ? [v] : null;
    }
    case 'bin': {
      const l = toPoly(node.left, varName, angleUnit);
      const r = toPoly(node.right, varName, angleUnit);
      if (!l || !r) return null;
      switch (node.op) {
        case '+':
          return addPoly(l, r);
        case '-':
          return subPoly(l, r);
        case '×':
          return mulPoly(l, r);
        case '÷': {
          if (r.length > 1 || Math.abs(r[0]) < 1e-14) return null;
          return trimPoly(l.map((c) => c / r[0]));
        }
        case '^': {
          if (r.length > 1) return null;
          const exp = r[0];
          if (!Number.isInteger(exp) || exp < 0 || exp > 10) return null;
          let res: Poly = [1];
          for (let k = 0; k < exp; k++) {
            const next = mulPoly(res, l);
            if (!next) return null;
            res = next;
          }
          return res;
        }
        case 'nPr': {
          if (l.length > 1 || r.length > 1) return null;
          const v = permutation(l[0], r[0]);
          return Number.isFinite(v) ? [v] : null;
        }
        case 'nCr': {
          if (l.length > 1 || r.length > 1) return null;
          const v = combination(l[0], r[0]);
          return Number.isFinite(v) ? [v] : null;
        }
      }
    }
  }
}

interface Complex {
  re: number;
  im: number;
}

function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}
function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}
function cMul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}
function cDiv(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im || 1e-30;
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}
function cAbs(a: Complex): number {
  return Math.hypot(a.re, a.im);
}

function evalPolyComplex(poly: Poly, z: Complex): { val: Complex; deriv: Complex } {
  const deg = poly.length - 1;
  let val: Complex = { re: poly[deg], im: 0 };
  let deriv: Complex = { re: 0, im: 0 };
  for (let i = deg - 1; i >= 0; i--) {
    deriv = cAdd(cMul(deriv, z), val);
    val = cAdd(cMul(val, z), { re: poly[i], im: 0 });
  }
  return { val, deriv };
}

function findPolynomialComplexRoots(rawPoly: Poly): Complex[] {
  let poly = trimPoly(rawPoly);
  const roots: Complex[] = [];

  // Factor out x = 0 roots directly
  while (poly.length > 1 && Math.abs(poly[0]) < 1e-13) {
    roots.push({ re: 0, im: 0 });
    poly = poly.slice(1);
  }

  const deg = poly.length - 1;
  if (deg <= 0) return roots;
  if (deg === 1) {
    roots.push({ re: -poly[0] / poly[1], im: 0 });
    return roots;
  }
  if (deg === 2) {
    const c = poly[0];
    const b = poly[1];
    const a = poly[2];
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      roots.push({ re: (-b - sq) / (2 * a), im: 0 });
      roots.push({ re: (-b + sq) / (2 * a), im: 0 });
    } else {
      const sq = Math.sqrt(-disc);
      roots.push({ re: -b / (2 * a), im: -sq / (2 * a) });
      roots.push({ re: -b / (2 * a), im: sq / (2 * a) });
    }
    return roots;
  }

  // Normalize monic polynomial
  const lead = poly[deg];
  const monic = poly.map((c) => c / lead);

  // Cauchy radius bound
  let maxCoeff = 0;
  for (let i = 0; i < deg; i++) {
    maxCoeff = Math.max(maxCoeff, Math.abs(monic[i]));
  }
  const radius = Math.max(1, 1 + maxCoeff);

  // Aberth-Ehrlich iteration
  const guesses: Complex[] = [];
  for (let k = 0; k < deg; k++) {
    const angle = (2 * Math.PI * k) / deg + 0.37;
    const r = radius * (0.45 + (0.4 * k) / deg);
    guesses.push({ re: r * Math.cos(angle), im: r * Math.sin(angle) });
  }

  for (let iter = 0; iter < 120; iter++) {
    let maxStep = 0;
    for (let i = 0; i < deg; i++) {
      const zi = guesses[i];
      const { val, deriv } = evalPolyComplex(monic, zi);
      if (cAbs(val) < 1e-14) continue;
      if (cAbs(deriv) < 1e-15) {
        guesses[i] = { re: zi.re + 0.01, im: zi.im + 0.01 };
        continue;
      }
      const w = cDiv(val, deriv);
      let sum = { re: 0, im: 0 };
      for (let j = 0; j < deg; j++) {
        if (i === j) continue;
        const diff = cSub(zi, guesses[j]);
        if (cAbs(diff) > 1e-14) {
          sum = cAdd(sum, cDiv({ re: 1, im: 0 }, diff));
        }
      }
      const denom = cSub({ re: 1, im: 0 }, cMul(w, sum));
      const delta = cDiv(w, denom);
      guesses[i] = cSub(zi, delta);
      maxStep = Math.max(maxStep, cAbs(delta));
    }
    if (maxStep < 1e-13) break;
  }

  // Polish real-candidate roots with pure real Newton steps
  for (const g of guesses) {
    if (Math.abs(g.im) < 1e-5) {
      let x = g.re;
      for (let k = 0; k < 20; k++) {
        const { val, deriv } = evalPolyComplex(monic, { re: x, im: 0 });
        if (Math.abs(val.re) < 1e-14 || Math.abs(deriv.re) < 1e-14) break;
        x -= val.re / deriv.re;
      }
      const check = evalPolyComplex(monic, { re: x, im: 0 }).val.re;
      if (Math.abs(check) < 1e-6) {
        roots.push({ re: x, im: 0 });
        continue;
      }
    }
    roots.push(g);
  }

  return roots;
}

// ---------------- Nonlinear 1D Root Solver ----------------

function deduplicateSortedNumbers(vals: number[], eps = 1e-6): number[] {
  const sorted = [...vals].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    const clean = Math.abs(v) < 1e-10 ? 0 : v;
    if (out.length === 0 || Math.abs(clean - out[out.length - 1]) > eps) {
      out.push(clean);
    }
  }
  return out;
}

function solveBracketBisect(fn: (x: number) => number, lo: number, hi: number): number | null {
  let a = lo;
  let b = hi;
  let fa = fn(a);
  let fb = fn(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;
  if (Math.abs(fa) < 1e-12) return a;
  if (Math.abs(fb) < 1e-12) return b;
  if (fa * fb > 0) return null;

  for (let i = 0; i < 64; i++) {
    const mid = 0.5 * (a + b);
    const fm = fn(mid);
    if (!Number.isFinite(fm)) return null;
    if (Math.abs(fm) < 1e-12 || Math.abs(b - a) < 1e-12) {
      // Reject vertical asymptote jumps (discontinuity)
      if (Math.abs(fm) > 1e-5) return null;
      return mid;
    }
    if (fa * fm <= 0) {
      b = mid;
      fb = fm;
    } else {
      a = mid;
      fa = fm;
    }
  }
  const finalMid = 0.5 * (a + b);
  const finalVal = fn(finalMid);
  if (!Number.isFinite(finalVal) || Math.abs(finalVal) > 1e-5) return null;
  // Guard against pole false positives by checking nearby smoothness
  const step = Math.max(1e-6, Math.abs(finalMid) * 1e-6);
  const fL = fn(finalMid - step);
  const fR = fn(finalMid + step);
  if (Number.isFinite(fL) && Number.isFinite(fR) && Math.abs(fL) > 1 && Math.abs(fR) > 1) {
    return null;
  }
  return finalMid;
}

function refineLocalMinimumRoot(fn: (x: number) => number, x0: number, span: number): number | null {
  let a = x0 - span;
  let b = x0 + span;
  const phi = (Math.sqrt(5) - 1) / 2;
  const absFn = (x: number) => {
    const v = fn(x);
    return Number.isFinite(v) ? Math.abs(v) : 1e30;
  };
  let c = b - phi * (b - a);
  let d = a + phi * (b - a);
  let fc = absFn(c);
  let fd = absFn(d);

  for (let i = 0; i < 55; i++) {
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - phi * (b - a);
      fc = absFn(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + phi * (b - a);
      fd = absFn(d);
    }
    if (Math.abs(b - a) < 1e-12) break;
  }
  const best = 0.5 * (a + b);
  const val = fn(best);
  if (Number.isFinite(val) && Math.abs(val) < 1e-6) {
    return best;
  }
  return null;
}

function solveNonlinear1D(ast: AstNode, varName: string, angleUnit: AngleUnit): {
  roots: number[];
  isIdentity: boolean;
} {
  const fn = (v: number) => evalAst(ast, { [varName]: v }, angleUnit);
  const hasTrig = astContainsFunc(ast, new Set(['SIN', 'COS', 'TAN']));

  // Combinatorics (nPr/nCr) are defined over non-negative integers
  if (astContainsCombinatorics(ast)) {
    const intRoots: number[] = [];
    for (let n = 0; n <= 170; n++) {
      const val = fn(n);
      if (Number.isFinite(val) && Math.abs(val) < 1e-8) {
        intRoots.push(n);
      }
    }
    return { roots: intRoots, isIdentity: false };
  }

  // Check if identity (every finite probe is ~0)
  const identityProbes = [0.17, 1.31, 4.72, -2.83, 11.4, 37.9];
  let finiteCount = 0;
  let zeroCount = 0;
  for (const p of identityProbes) {
    const val = fn(p);
    if (Number.isFinite(val)) {
      finiteCount++;
      if (Math.abs(val) < 1e-9) zeroCount++;
    }
  }
  if (finiteCount >= 5 && zeroCount === finiteCount) {
    return { roots: [], isIdentity: true };
  }

  // Check periodicity for trig functions to avoid infinite spam
  const period = angleUnit === 'DEG' ? 360 : 2 * Math.PI;
  let isPeriodic = false;
  if (hasTrig) {
    let matchCount = 0;
    let totalProbes = 0;
    for (const p of [11.3, 47.2, 123.7]) {
      const v1 = fn(p);
      const v2 = fn(p + period);
      if (Number.isFinite(v1) && Number.isFinite(v2)) {
        totalProbes++;
        if (Math.abs(v1 - v2) < 1e-8) matchCount++;
      }
    }
    if (totalProbes >= 2 && matchCount === totalProbes) {
      isPeriodic = true;
    }
  }

  const grid: number[] = [];
  if (isPeriodic) {
    const steps = 720;
    for (let i = 0; i <= steps; i++) {
      grid.push((period * i) / steps);
    }
  } else {
    // Dense near [-25, 25], medium [-300, 300], exponential reach out to +-1e4
    for (let x = -25; x <= 25; x += 0.25) grid.push(Number(x.toFixed(4)));
    for (let x = 26; x <= 300; x += 2) {
      grid.push(-x, x);
    }
    for (const mag of [400, 600, 1000, 2000, 5000, 10000]) {
      grid.push(-mag, mag);
    }
    grid.sort((a, b) => a - b);
  }

  const candidates: number[] = [];
  let prevX = grid[0];
  let prevY = fn(prevX);

  for (let i = 1; i < grid.length; i++) {
    const currX = grid[i];
    const currY = fn(currX);

    if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-10) {
      candidates.push(prevX);
    }

    if (Number.isFinite(prevY) && Number.isFinite(currY)) {
      if (prevY * currY < 0) {
        const root = solveBracketBisect(fn, prevX, currX);
        if (root !== null) candidates.push(root);
      } else if (i >= 2) {
        const p2X = grid[i - 2];
        const p2Y = fn(p2X);
        if (
          Number.isFinite(p2Y) &&
          Math.abs(prevY) <= Math.abs(p2Y) &&
          Math.abs(prevY) <= Math.abs(currY) &&
          Math.abs(prevY) < 0.25
        ) {
          const minRoot = refineLocalMinimumRoot(fn, prevX, Math.max(currX - prevX, prevX - p2X));
          if (minRoot !== null) candidates.push(minRoot);
        }
      }
    }

    prevX = currX;
    prevY = currY;
  }

  if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-10) {
    candidates.push(prevX);
  }

  let deduped = deduplicateSortedNumbers(candidates, 1e-5);
  if (isPeriodic) {
    // Collapse period endpoint (e.g. 360 == 0)
    deduped = deduped.filter((r) => r < period - 1e-5);
  }
  return { roots: deduped, isIdentity: false };
}

// ---------------- Symbolic Linear Isolation (Multi-Variable Equations) ----------------

interface LinearSplit {
  coeff: AstNode;
  constant: AstNode;
}

export function simplifyAst(node: AstNode): AstNode {
  switch (node.kind) {
    case 'num':
    case 'var':
      return node;
    case 'unary': {
      const arg = simplifyAst(node.arg);
      if (arg.kind === 'num') return { kind: 'num', value: -arg.value || 0 };
      if (arg.kind === 'unary') return arg.arg;
      if (arg.kind === 'bin' && arg.op === '-') {
        return simplifyAst({ kind: 'bin', op: '-', left: arg.right, right: arg.left });
      }
      return { kind: 'unary', op: '-', arg };
    }
    case 'postfix': {
      const arg = simplifyAst(node.arg);
      if (arg.kind === 'num') {
        const v = node.op === '%' ? arg.value * 0.01 : factorial(arg.value);
        if (Number.isFinite(v)) return { kind: 'num', value: v };
      }
      return { kind: 'postfix', op: node.op, arg };
    }
    case 'func': {
      const arg = simplifyAst(node.arg);
      return { kind: 'func', name: node.name, arg };
    }
    case 'bin': {
      const left = simplifyAst(node.left);
      const right = simplifyAst(node.right);
      if (left.kind === 'num' && right.kind === 'num') {
        let v = NaN;
        if (node.op === '+') v = left.value + right.value;
        else if (node.op === '-') v = left.value - right.value;
        else if (node.op === '×') v = left.value * right.value;
        else if (node.op === '÷' && right.value !== 0) v = left.value / right.value;
        else if (node.op === '^') v = Math.pow(left.value, right.value);
        else if (node.op === 'nPr') v = permutation(left.value, right.value);
        else if (node.op === 'nCr') v = combination(left.value, right.value);
        if (Number.isFinite(v)) return { kind: 'num', value: v };
      }
      if (node.op === '+') {
        if (left.kind === 'num' && left.value === 0) return right;
        if (right.kind === 'num' && right.value === 0) return left;
        if (right.kind === 'num' && right.value < 0) {
          return { kind: 'bin', op: '-', left, right: { kind: 'num', value: -right.value } };
        }
        if (right.kind === 'unary') {
          return { kind: 'bin', op: '-', left, right: right.arg };
        }
      }
      if (node.op === '-') {
        if (right.kind === 'num' && right.value === 0) return left;
        if (left.kind === 'num' && left.value === 0) return simplifyAst({ kind: 'unary', op: '-', arg: right });
        if (right.kind === 'num' && right.value < 0) {
          return { kind: 'bin', op: '+', left, right: { kind: 'num', value: -right.value } };
        }
        if (right.kind === 'unary') {
          return { kind: 'bin', op: '+', left, right: right.arg };
        }
      }
      if (node.op === '×') {
        if ((left.kind === 'num' && left.value === 0) || (right.kind === 'num' && right.value === 0)) {
          return { kind: 'num', value: 0 };
        }
        if (left.kind === 'num' && left.value === 1) return right;
        if (right.kind === 'num' && right.value === 1) return left;
        if (left.kind === 'num' && left.value === -1) return simplifyAst({ kind: 'unary', op: '-', arg: right });
        if (right.kind === 'num' && right.value === -1) return simplifyAst({ kind: 'unary', op: '-', arg: left });
      }
      if (node.op === '÷') {
        if (left.kind === 'num' && left.value === 0) return { kind: 'num', value: 0 };
        if (right.kind === 'num' && right.value === 1) return left;
        if (right.kind === 'num' && right.value === -1) return simplifyAst({ kind: 'unary', op: '-', arg: left });
      }
      if (node.op === '^') {
        if (right.kind === 'num' && right.value === 1) return left;
        if (right.kind === 'num' && right.value === 0) return { kind: 'num', value: 1 };
      }
      return { kind: 'bin', op: node.op, left, right };
    }
  }
}

export function collectLinearForVar(node: AstNode, varName: string): LinearSplit | null {
  if (!astContainsVar(node, varName)) {
    return { coeff: { kind: 'num', value: 0 }, constant: node };
  }
  switch (node.kind) {
    case 'var':
      return { coeff: { kind: 'num', value: 1 }, constant: { kind: 'num', value: 0 } };
    case 'unary': {
      const inner = collectLinearForVar(node.arg, varName);
      if (!inner) return null;
      return {
        coeff: simplifyAst({ kind: 'unary', op: '-', arg: inner.coeff }),
        constant: simplifyAst({ kind: 'unary', op: '-', arg: inner.constant }),
      };
    }
    case 'bin': {
      if (node.op === '+' || node.op === '-') {
        const l = collectLinearForVar(node.left, varName);
        const r = collectLinearForVar(node.right, varName);
        if (!l || !r) return null;
        return {
          coeff: simplifyAst({ kind: 'bin', op: node.op, left: l.coeff, right: r.coeff }),
          constant: simplifyAst({ kind: 'bin', op: node.op, left: l.constant, right: r.constant }),
        };
      }
      if (node.op === '×') {
        const lHas = astContainsVar(node.left, varName);
        const rHas = astContainsVar(node.right, varName);
        if (lHas && rHas) return null; // quadratic or higher
        if (!lHas) {
          const r = collectLinearForVar(node.right, varName);
          if (!r) return null;
          return {
            coeff: simplifyAst({ kind: 'bin', op: '×', left: node.left, right: r.coeff }),
            constant: simplifyAst({ kind: 'bin', op: '×', left: node.left, right: r.constant }),
          };
        }
        const l = collectLinearForVar(node.left, varName);
        if (!l) return null;
        return {
          coeff: simplifyAst({ kind: 'bin', op: '×', left: l.coeff, right: node.right }),
          constant: simplifyAst({ kind: 'bin', op: '×', left: l.constant, right: node.right }),
        };
      }
      if (node.op === '÷') {
        if (astContainsVar(node.right, varName)) return null;
        const l = collectLinearForVar(node.left, varName);
        if (!l) return null;
        return {
          coeff: simplifyAst({ kind: 'bin', op: '÷', left: l.coeff, right: node.right }),
          constant: simplifyAst({ kind: 'bin', op: '÷', left: l.constant, right: node.right }),
        };
      }
      return null;
    }
    default:
      return null;
  }
}

export function formatAstNode(node: AstNode, parentPrec = 0): string {
  switch (node.kind) {
    case 'num':
      return formatCleanNumber(node.value);
    case 'var':
      return node.name;
    case 'unary': {
      const inner = formatAstNode(node.arg, 3);
      return `-${inner}`;
    }
    case 'postfix':
      return `${formatAstNode(node.arg, 4)}${node.op}`;
    case 'func':
      return `${node.name}(${formatAstNode(node.arg, 0)})`;
    case 'bin': {
      const prec =
        node.op === '+' || node.op === '-'
          ? 1
          : node.op === '×' || node.op === '÷'
            ? 2
            : node.op === 'nPr' || node.op === 'nCr'
              ? 3
              : 4;
      const l = formatAstNode(node.left, prec);
      const rPrec = node.op === '-' || node.op === '÷' || node.op === 'nPr' || node.op === 'nCr' ? prec + 1 : prec;
      const r = formatAstNode(node.right, rPrec);
      const expr =
        node.op === '×' && (node.right.kind === 'var' || node.right.kind === 'func')
          ? `${l}${r}`
          : `${l} ${node.op} ${r}`;
      return prec < parentPrec ? `(${expr})` : expr;
    }
  }
}

// ---------------- System of Equations Solver ----------------

function solveLinearSystem(A: number[][], b: number[]): number[] | 'infinite' | 'none' {
  const n = A.length;
  const m = A[0].length;
  if (n < m) return 'infinite';
  const mat = A.map((row, i) => [...row, b[i]]);

  let rank = 0;
  for (let col = 0; col < m && rank < n; col++) {
    let pivot = rank;
    for (let r = rank + 1; r < n; r++) {
      if (Math.abs(mat[r][col]) > Math.abs(mat[pivot][col])) pivot = r;
    }
    if (Math.abs(mat[pivot][col]) < 1e-10) continue;
    [mat[rank], mat[pivot]] = [mat[pivot], mat[rank]];

    const div = mat[rank][col];
    for (let j = col; j <= m; j++) mat[rank][j] /= div;

    for (let r = 0; r < n; r++) {
      if (r === rank) continue;
      const factor = mat[r][col];
      if (Math.abs(factor) < 1e-14) continue;
      for (let j = col; j <= m; j++) {
        mat[r][j] -= factor * mat[rank][j];
      }
    }
    rank++;
  }

  for (let r = rank; r < n; r++) {
    if (Math.abs(mat[r][m]) > 1e-7) return 'none';
  }
  if (rank < m) return 'infinite';

  return mat.slice(0, m).map((row) => row[m]);
}

function solve2DNonlinearSystem(
  f1: (x: number, y: number) => number,
  f2: (x: number, y: number) => number,
): Array<[number, number]> {
  const seeds = [-12, -5, -2, -0.5, 0.5, 2, 5, 12];
  const solutions: Array<[number, number]> = [];
  const h = 1e-6;

  for (const sx of seeds) {
    for (const sy of seeds) {
      let x = sx;
      let y = sy;
      let converged = false;

      for (let iter = 0; iter < 40; iter++) {
        const v1 = f1(x, y);
        const v2 = f2(x, y);
        if (!Number.isFinite(v1) || !Number.isFinite(v2)) break;
        const err = Math.hypot(v1, v2);
        if (err < 1e-9) {
          converged = true;
          break;
        }
        const j11 = (f1(x + h, y) - f1(x - h, y)) / (2 * h);
        const j12 = (f1(x, y + h) - f1(x, y - h)) / (2 * h);
        const j21 = (f2(x + h, y) - f2(x - h, y)) / (2 * h);
        const j22 = (f2(x, y + h) - f2(x, y - h)) / (2 * h);
        const det = j11 * j22 - j12 * j21;
        if (!Number.isFinite(det) || Math.abs(det) < 1e-12) break;

        const dx = (-v1 * j22 + v2 * j12) / det;
        const dy = (-j11 * v2 + j21 * v1) / det;

        // Damped step
        let alpha = 1;
        while (alpha > 0.05) {
          const nx = x + alpha * dx;
          const ny = y + alpha * dy;
          const nv1 = f1(nx, ny);
          const nv2 = f2(nx, ny);
          if (Number.isFinite(nv1) && Number.isFinite(nv2) && Math.hypot(nv1, nv2) < err) {
            x = nx;
            y = ny;
            break;
          }
          alpha *= 0.5;
        }
        if (alpha <= 0.05) {
          x += 0.25 * dx;
          y += 0.25 * dy;
        }
      }

      if (converged && Math.abs(f1(x, y)) < 1e-6 && Math.abs(f2(x, y)) < 1e-6) {
        const cx = Math.abs(x) < 1e-10 ? 0 : x;
        const cy = Math.abs(y) < 1e-10 ? 0 : y;
        const dup = solutions.some(
          ([ox, oy]) => Math.abs(ox - cx) < 1e-4 && Math.abs(oy - cy) < 1e-4,
        );
        if (!dup) {
          solutions.push([cx, cy]);
        }
      }
    }
  }

  return solutions.sort((a, b) => (Math.abs(a[0] - b[0]) > 1e-5 ? a[0] - b[0] : a[1] - b[1]));
}

// ---------------- Public Solve Result & Entrypoint ----------------

export interface SolveOutcome {
  ok: boolean;
  /** Short primary text suitable for DotMatrixDisplay, e.g. "x = 2, 3" or "3" or "All ℝ" */
  displayText: string;
  /** Individual labeled answer chips when more than one solution exists (or tuple solutions) */
  answers: string[];
  /** Human-readable expression summary for History */
  expressionText: string;
  /** Solved variable label if single variable */
  solvedVariable?: string;
}

export function splitTopLevelTokens(tokens: string[], sep: string): string[][] {
  const parts: string[][] = [];
  let curr: string[] = [];
  for (const t of tokens) {
    if (t === sep) {
      parts.push(curr);
      curr = [];
    } else {
      curr.push(t);
    }
  }
  parts.push(curr);
  return parts;
}

export function buildEquationAst(eqTokens: string[]): { ast: AstNode; exprDisplay: string } | null {
  const sides = splitTopLevelTokens(eqTokens, '=');
  if (sides.length > 2) return null;
  if (sides.length === 1) {
    const ast = parseTokensToAst(sides[0]);
    if (!ast) return null;
    return { ast, exprDisplay: `${eqTokens.join(' ')} = 0` };
  }
  if (sides[0].length === 0 || sides[1].length === 0) return null;
  const lhs = parseTokensToAst(sides[0]);
  const rhs = parseTokensToAst(sides[1]);
  if (!lhs || !rhs) return null;
  return {
    ast: { kind: 'bin', op: '-', left: lhs, right: rhs },
    exprDisplay: `${sides[0].join(' ')} = ${sides[1].join(' ')}`,
  };
}

function toSubscriptIndex(num: number): string {
  const subs = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
  return String(num)
    .split('')
    .map((d) => subs[Number(d)] ?? d)
    .join('');
}

function buildLabeledAnswers(targetVar: string, vals: string[]): string[] {
  return vals.length === 1
    ? [`${targetVar} = ${vals[0]}`]
    : vals.map((v, idx) => `${targetVar}${toSubscriptIndex(idx + 1)} = ${v}`);
}

export function solveEquationTokens(
  rawTokens: string[],
  angleUnit: AngleUnit = 'DEG',
  preferredVar: string | null = null,
): SolveOutcome {
  const vars = extractVariablesFromTokens(rawTokens);
  const eqGroups = splitTopLevelTokens(rawTokens, ',').filter((g) => g.length > 0);
  if (eqGroups.length === 0) {
    return { ok: false, displayText: 'Error', answers: [], expressionText: '' };
  }

  // Build AST F_i = LHS_i - RHS_i for each equation
  const parsedEqs: Array<{ ast: AstNode; exprDisplay: string }> = [];
  for (const group of eqGroups) {
    const built = buildEquationAst(group);
    if (!built) {
      return {
        ok: false,
        displayText: 'Error',
        answers: [],
        expressionText: rawTokens.join(' '),
      };
    }
    parsedEqs.push(built);
  }
  const fullExprText = parsedEqs.map((e) => e.exprDisplay).join(' , ');

  // 1) Pure numeric check (e.g., 2 + 2 = 4 -> verify identity)
  if (vars.length === 0) {
    if (parsedEqs.length === 1 && !rawTokens.includes('=')) {
      const val = evalAst(parsedEqs[0].ast, {}, angleUnit);
      if (!Number.isFinite(val)) {
        return { ok: false, displayText: 'Error', answers: [], expressionText: fullExprText };
      }
      const txt = formatCleanNumber(val);
      return { ok: true, displayText: txt, answers: [txt], expressionText: fullExprText };
    }
    const allTrue = parsedEqs.every((eq) => {
      const v = evalAst(eq.ast, {}, angleUnit);
      return Number.isFinite(v) && Math.abs(v) < 1e-8;
    });
    const txt = allTrue ? 'True' : 'False';
    return { ok: true, displayText: txt, answers: [txt], expressionText: fullExprText };
  }

  // 2) System of Equations (>= 2 equations or >= 2 unknowns matched)
  if (parsedEqs.length >= 2) {
    if (vars.length > parsedEqs.length) {
      return {
        ok: true,
        displayText: 'Underdetermined',
        answers: ['Need more equations'],
        expressionText: fullExprText,
      };
    }

    // Try linear system first via exact finite-difference probe + verification
    const zeroEnv: Record<string, number> = {};
    for (const v of vars) zeroEnv[v] = 0;

    let looksLinear = true;
    const A: number[][] = [];
    const b: number[] = [];

    for (const eq of parsedEqs) {
      const f0 = evalAst(eq.ast, zeroEnv, angleUnit);
      if (!Number.isFinite(f0)) {
        looksLinear = false;
        break;
      }
      const row: number[] = [];
      for (const v of vars) {
        const e1 = { ...zeroEnv, [v]: 1 };
        const f1 = evalAst(eq.ast, e1, angleUnit);
        const e2 = { ...zeroEnv, [v]: 2 };
        const f2 = evalAst(eq.ast, e2, angleUnit);
        if (!Number.isFinite(f1) || !Number.isFinite(f2) || Math.abs(f2 - 2 * f1 + f0) > 1e-6) {
          looksLinear = false;
          break;
        }
        row.push(f1 - f0);
      }
      if (!looksLinear) break;
      A.push(row);
      b.push(-f0);
    }

    // Cross-check linearity at a non-axis point to catch cross terms like x*y
    if (looksLinear) {
      const probeEnv: Record<string, number> = {};
      vars.forEach((v, idx) => {
        probeEnv[v] = 1.7 + idx * 0.6;
      });
      for (let i = 0; i < parsedEqs.length; i++) {
        const actual = evalAst(parsedEqs[i].ast, probeEnv, angleUnit);
        const expected =
          A[i].reduce((sum, coeff, j) => sum + coeff * probeEnv[vars[j]], 0) - b[i];
        if (!Number.isFinite(actual) || Math.abs(actual - expected) > 1e-5) {
          looksLinear = false;
          break;
        }
      }
    }

    if (looksLinear) {
      const sysRes = solveLinearSystem(A, b);
      if (sysRes === 'infinite') {
        return { ok: true, displayText: 'Infinite', answers: ['Infinite solutions'], expressionText: fullExprText };
      }
      if (sysRes === 'none') {
        return { ok: true, displayText: 'No solution', answers: ['No solution'], expressionText: fullExprText };
      }
      const pairs = vars.map((v, idx) => `${v} = ${formatCleanNumber(sysRes[idx])}`);
      return {
        ok: true,
        displayText: pairs.join(', '),
        answers: pairs,
        expressionText: fullExprText,
      };
    }

    // 2D Nonlinear system fallback (2 equations, 2 unknowns)
    if (parsedEqs.length === 2 && vars.length === 2) {
      const [vx, vy] = vars;
      const sols = solve2DNonlinearSystem(
        (x, y) => evalAst(parsedEqs[0].ast, { [vx]: x, [vy]: y }, angleUnit),
        (x, y) => evalAst(parsedEqs[1].ast, { [vx]: x, [vy]: y }, angleUnit),
      );
      if (sols.length === 0) {
        return { ok: true, displayText: 'No solution', answers: ['No real solution'], expressionText: fullExprText };
      }
      const formattedTuples = sols.map(
        ([x, y]) => `(${vx} = ${formatCleanNumber(x)}, ${vy} = ${formatCleanNumber(y)})`,
      );
      return {
        ok: true,
        displayText: formattedTuples.length === 1 ? formattedTuples[0].slice(1, -1) : formattedTuples.join(' ; '),
        answers: formattedTuples,
        expressionText: fullExprText,
      };
    }

    return {
      ok: true,
      displayText: 'No solution',
      answers: ['Unsupported system'],
      expressionText: fullExprText,
    };
  }

  // 3) Single equation with >= 2 variables -> Symbolic isolation for target variable
  const eq = parsedEqs[0];
  if (vars.length >= 2) {
    const targetVar =
      preferredVar && vars.includes(preferredVar)
        ? preferredVar
        : vars.includes('x')
          ? 'x'
          : vars[0];

    const linear = collectLinearForVar(eq.ast, targetVar);
    if (linear) {
      const negConst = simplifyAst({ kind: 'unary', op: '-', arg: linear.constant });
      // Check if coeff is 0
      if (linear.coeff.kind === 'num' && Math.abs(linear.coeff.value) < 1e-12) {
        if (negConst.kind === 'num' && Math.abs(negConst.value) < 1e-12) {
          return { ok: true, displayText: 'All ℝ', answers: ['Identity'], expressionText: fullExprText };
        }
        return { ok: true, displayText: 'No solution', answers: ['No solution'], expressionText: fullExprText };
      }
      const isolated = simplifyAst({
        kind: 'bin',
        op: '÷',
        left: negConst,
        right: linear.coeff,
      });
      const formula = `${targetVar} = ${formatAstNode(isolated)}`;
      return {
        ok: true,
        displayText: formula,
        answers: [formula],
        expressionText: fullExprText,
        solvedVariable: targetVar,
      };
    }

    return {
      ok: true,
      displayText: `Need ${vars.length} eqs`,
      answers: [`Add ${vars.length - 1} more equation or reduce to linear in ${targetVar}`],
      expressionText: fullExprText,
    };
  }

  // 4) Single equation with 1 unknown variable
  const targetVar = vars[0];
  const poly = toPoly(eq.ast, targetVar, angleUnit);
  if (poly) {
    const trimmed = trimPoly(poly);
    if (trimmed.length === 1) {
      const isId = Math.abs(trimmed[0]) < 1e-11;
      return {
        ok: true,
        displayText: isId ? 'All ℝ' : 'No solution',
        answers: [isId ? 'All real numbers' : 'No solution'],
        expressionText: fullExprText,
        solvedVariable: targetVar,
      };
    }

    const complexRoots = findPolynomialComplexRoots(trimmed);
    const realVals = deduplicateSortedNumbers(
      complexRoots.filter((r) => Math.abs(r.im) < 1e-6).map((r) => r.re),
      1e-6,
    );

    if (realVals.length > 0) {
      const formattedVals = realVals.map((v) => formatCleanNumber(v));
      return {
        ok: true,
        displayText: `${targetVar} = ${formattedVals.join(', ')}`,
        answers: buildLabeledAnswers(targetVar, formattedVals),
        expressionText: fullExprText,
        solvedVariable: targetVar,
      };
    }

    // If polynomial has only complex roots (e.g. x^2 + 1 = 0), display all complex roots!
    const complexStrings: string[] = [];
    for (const r of complexRoots) {
      const s = formatComplex(r.re, r.im);
      if (!complexStrings.includes(s)) complexStrings.push(s);
    }
    return {
      ok: true,
      displayText: `${targetVar} = ${complexStrings.join(', ')}`,
      answers: buildLabeledAnswers(targetVar, complexStrings),
      expressionText: fullExprText,
      solvedVariable: targetVar,
    };
  }

  // General nonlinear 1D root finder
  const { roots, isIdentity } = solveNonlinear1D(eq.ast, targetVar, angleUnit);
  if (isIdentity) {
    return {
      ok: true,
      displayText: 'All ℝ',
      answers: ['All real numbers'],
      expressionText: fullExprText,
      solvedVariable: targetVar,
    };
  }
  if (roots.length === 0) {
    return {
      ok: true,
      displayText: 'No solution',
      answers: ['No real solution'],
      expressionText: fullExprText,
      solvedVariable: targetVar,
    };
  }

  const formattedVals = roots.map((v) => formatCleanNumber(v));

  return {
    ok: true,
    displayText: `${targetVar} = ${formattedVals.join(', ')}`,
    answers: buildLabeledAnswers(targetVar, formattedVals),
    expressionText: fullExprText,
    solvedVariable: targetVar,
  };
}
