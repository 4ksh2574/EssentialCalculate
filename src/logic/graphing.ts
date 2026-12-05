import { AngleUnit } from '../types/calculator';
import {
  AstNode,
  astContainsFunc,
  collectLinearForVar,
  evalAst,
  extractVariablesFromTokens,
  formatCleanNumber,
  parseTokensToAst,
  simplifyAst,
  solveEquationTokens,
  splitTopLevelTokens,
} from './solver';

export interface GraphPoint {
  x: number;
  y1: number | null;
  y2?: number | null;
}

export interface GraphMarker {
  x: number;
  y: number;
  label: string;
}

export interface GraphModel {
  plottable: boolean;
  xLabel: string;
  yLabel: string;
  series1Label: string;
  series2Label?: string;
  points: GraphPoint[];
  markers: GraphMarker[];
  xDomain: [number, number];
  yDomain: [number, number];
  solveSummary: string;
}

function parseSolvedRealRoots(displayText: string, varName: string): number[] {
  const prefix = `${varName} = `;
  if (!displayText.startsWith(prefix)) return [];
  const rest = displayText.slice(prefix.length).trim();
  if (!rest || rest.includes('i') || rest.includes('ℝ')) return [];
  const nums = rest
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  return nums;
}

function parseSystemMarkers(
  answers: string[],
  xVar: string,
  yVar: string,
): Array<{ x: number; y: number }> {
  // Linear system answers format: ['x = 6', 'y = 4']
  const xLine = answers.find((a) => a.startsWith(`${xVar} = `));
  const yLine = answers.find((a) => a.startsWith(`${yVar} = `));
  if (xLine && yLine && answers.length <= 4) {
    const xv = Number(xLine.split('=')[1].trim());
    const yv = Number(yLine.split('=')[1].trim());
    if (Number.isFinite(xv) && Number.isFinite(yv)) {
      return [{ x: xv, y: yv }];
    }
  }

  // Nonlinear tuple answers format: ['(x = 2, y = 3)', '(x = 3, y = 2)']
  const pts: Array<{ x: number; y: number }> = [];
  for (const ans of answers) {
    const mX = ans.match(new RegExp(`${xVar}\\s*=\\s*(-?[\\d.eE+-]+)`));
    const mY = ans.match(new RegExp(`${yVar}\\s*=\\s*(-?[\\d.eE+-]+)`));
    if (mX && mY) {
      const xv = Number(mX[1]);
      const yv = Number(mY[1]);
      if (Number.isFinite(xv) && Number.isFinite(yv)) {
        pts.push({ x: xv, y: yv });
      }
    }
  }
  return pts;
}

function computePaddedYDomain(vals: Array<number | null | undefined>, markers: GraphMarker[]): [number, number] {
  const finite: number[] = [];
  for (const v of vals) {
    if (typeof v === 'number' && Number.isFinite(v)) finite.push(v);
  }
  for (const m of markers) {
    if (Number.isFinite(m.y)) finite.push(m.y);
  }
  if (finite.length === 0) return [-10, 10];

  // Filter extreme outliers near poles using IQR/percentile clamp
  const sorted = [...finite].sort((a, b) => a - b);
  const loIdx = Math.floor(sorted.length * 0.04);
  const hiIdx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.96) - 1);
  let yMin = Math.min(sorted[loIdx], 0);
  let yMax = Math.max(sorted[hiIdx], 0);
  for (const m of markers) {
    if (Number.isFinite(m.y)) {
      yMin = Math.min(yMin, m.y);
      yMax = Math.max(yMax, m.y);
    }
  }
  const span = yMax - yMin;
  const pad = span < 1e-6 ? 5 : span * 0.18;
  return [Number((yMin - pad).toFixed(4)), Number((yMax + pad).toFixed(4))];
}

function solveImplicitY(
  ast: AstNode,
  xVar: string,
  xVal: number,
  yVar: string,
  yCenter: number,
  angleUnit: AngleUnit,
): number | null {
  const linear = collectLinearForVar(ast, yVar);
  if (linear) {
    const coeff = evalAst(linear.coeff, { [xVar]: xVal }, angleUnit);
    const cnst = evalAst(linear.constant, { [xVar]: xVal }, angleUnit);
    if (Number.isFinite(coeff) && Number.isFinite(cnst) && Math.abs(coeff) > 1e-10) {
      const y = -cnst / coeff;
      return Number.isFinite(y) ? y : null;
    }
    return null;
  }

  // Numerical scan around yCenter for general nonlinear F(x, y) = 0
  const span = 24;
  const steps = 64;
  const yStart = yCenter - span;
  const yEnd = yCenter + span;
  const fn = (y: number) => evalAst(ast, { [xVar]: xVal, [yVar]: y }, angleUnit);

  let bestRoot: number | null = null;
  let bestDist = Infinity;
  let prevY = yStart;
  let prevF = fn(prevY);

  for (let i = 1; i <= steps; i++) {
    const currY = yStart + ((yEnd - yStart) * i) / steps;
    const currF = fn(currY);
    if (Number.isFinite(prevF) && Number.isFinite(currF) && prevF * currF <= 0) {
      let a = prevY;
      let b = currY;
      let fa = prevF;
      for (let k = 0; k < 28; k++) {
        const mid = 0.5 * (a + b);
        const fm = fn(mid);
        if (!Number.isFinite(fm)) break;
        if (Math.abs(fm) < 1e-9 || Math.abs(b - a) < 1e-9) {
          a = b = mid;
          break;
        }
        if (fa * fm <= 0) b = mid;
        else {
          a = mid;
          fa = fm;
        }
      }
      const root = 0.5 * (a + b);
      const check = fn(root);
      if (Number.isFinite(check) && Math.abs(check) < 1e-3) {
        const dist = Math.abs(root - yCenter);
        if (dist < bestDist) {
          bestDist = dist;
          bestRoot = root;
        }
      }
    }
    prevY = currY;
    prevF = currF;
  }
  return bestRoot;
}

function isZeroAst(node: AstNode): boolean {
  const s = simplifyAst(node);
  return s.kind === 'num' && Math.abs(s.value) < 1e-12;
}

export function buildGraphModel(
  tokens: string[],
  angleUnit: AngleUnit,
  preferredVar: string | null = null,
): GraphModel | null {
  const vars = extractVariablesFromTokens(tokens);
  if (vars.length === 0) return null;

  const eqGroups = splitTopLevelTokens(tokens, ',').filter((g) => g.length > 0);
  if (eqGroups.length === 0) return null;

  const solved = solveEquationTokens(tokens, angleUnit, preferredVar);
  const solveSummary = solved.ok ? solved.displayText : '';

  // Case A: 2 equations with 2 unknowns (system visualization)
  if (eqGroups.length >= 2 && vars.length >= 2) {
    const [xVar, yVar] = vars;
    const sides1 = splitTopLevelTokens(eqGroups[0], '=');
    const sides2 = splitTopLevelTokens(eqGroups[1], '=');
    if (sides1.length > 2 || sides2.length > 2) return null;

    const lhs1 = parseTokensToAst(sides1[0]);
    const rhs1 = sides1.length === 2 ? parseTokensToAst(sides1[1]) : { kind: 'num' as const, value: 0 };
    const lhs2 = parseTokensToAst(sides2[0]);
    const rhs2 = sides2.length === 2 ? parseTokensToAst(sides2[1]) : { kind: 'num' as const, value: 0 };
    if (!lhs1 || !rhs1 || !lhs2 || !rhs2) return null;

    const f1: AstNode = { kind: 'bin', op: '-', left: lhs1, right: rhs1 };
    const f2: AstNode = { kind: 'bin', op: '-', left: lhs2, right: rhs2 };

    const interPts = solved.ok ? parseSystemMarkers(solved.answers, xVar, yVar) : [];
    const xs = interPts.map((p) => p.x);
    const ys = interPts.map((p) => p.y);
    const xMin = xs.length > 0 ? Math.min(...xs) - Math.max(6, (Math.max(...xs) - Math.min(...xs)) * 0.8) : -10;
    const xMax = xs.length > 0 ? Math.max(...xs) + Math.max(6, (Math.max(...xs) - Math.min(...xs)) * 0.8) : 10;
    const yCenter = ys.length > 0 ? ys.reduce((a, b) => a + b, 0) / ys.length : 0;

    const sampleXs: number[] = [];
    const N = 84;
    for (let i = 0; i <= N; i++) {
      sampleXs.push(xMin + ((xMax - xMin) * i) / N);
    }
    for (const px of xs) sampleXs.push(px);
    sampleXs.sort((a, b) => a - b);

    const points: GraphPoint[] = sampleXs.map((xv) => {
      const y1 = solveImplicitY(f1, xVar, xv, yVar, yCenter, angleUnit);
      const y2 = solveImplicitY(f2, xVar, xv, yVar, yCenter, angleUnit);
      return {
        x: Number(xv.toFixed(4)),
        y1: y1 !== null && Math.abs(y1) < 1e4 ? Number(y1.toFixed(4)) : null,
        y2: y2 !== null && Math.abs(y2) < 1e4 ? Number(y2.toFixed(4)) : null,
      };
    });

    const markers: GraphMarker[] = interPts.map((p) => ({
      x: Number(p.x.toFixed(4)),
      y: Number(p.y.toFixed(4)),
      label: `(${formatCleanNumber(p.x)}, ${formatCleanNumber(p.y)})`,
    }));

    const yDomain = computePaddedYDomain(
      points.flatMap((pt) => [pt.y1, pt.y2]),
      markers,
    );

    return {
      plottable: points.some((p) => p.y1 !== null || p.y2 !== null),
      xLabel: xVar,
      yLabel: yVar,
      series1Label: 'Eq 1',
      series2Label: 'Eq 2',
      points,
      markers,
      xDomain: [Number(xMin.toFixed(4)), Number(xMax.toFixed(4))],
      yDomain,
      solveSummary,
    };
  }

  // Case B: Single equation with 2 variables (e.g. 2x + y = 10)
  if (eqGroups.length === 1 && vars.length === 2) {
    const depVar =
      preferredVar && vars.includes(preferredVar)
        ? preferredVar
        : vars.includes('y')
          ? 'y'
          : vars[1];
    const indepVar = vars.find((v) => v !== depVar) ?? vars[0];

    const sides = splitTopLevelTokens(eqGroups[0], '=');
    if (sides.length > 2) return null;
    const lhs = parseTokensToAst(sides[0]);
    const rhs = sides.length === 2 ? parseTokensToAst(sides[1]) : { kind: 'num' as const, value: 0 };
    if (!lhs || !rhs) return null;
    const ast: AstNode = { kind: 'bin', op: '-', left: lhs, right: rhs };

    const xMin = -10;
    const xMax = 10;
    const N = 84;
    const points: GraphPoint[] = [];
    for (let i = 0; i <= N; i++) {
      const xv = xMin + ((xMax - xMin) * i) / N;
      const yv = solveImplicitY(ast, indepVar, xv, depVar, 0, angleUnit);
      points.push({
        x: Number(xv.toFixed(4)),
        y1: yv !== null && Math.abs(yv) < 1e4 ? Number(yv.toFixed(4)) : null,
      });
    }

    // Intercept markers at x = 0 and y = 0 if defined
    const markers: GraphMarker[] = [];
    const yAtZero = solveImplicitY(ast, indepVar, 0, depVar, 0, angleUnit);
    if (yAtZero !== null && Math.abs(yAtZero) < 1e4) {
      markers.push({
        x: 0,
        y: Number(yAtZero.toFixed(4)),
        label: `(0, ${formatCleanNumber(yAtZero)})`,
      });
    }
    const xAtZero = solveImplicitY(ast, depVar, 0, indepVar, 0, angleUnit);
    if (xAtZero !== null && Math.abs(xAtZero) < 1e4 && Math.abs(xAtZero) > 1e-6) {
      markers.push({
        x: Number(xAtZero.toFixed(4)),
        y: 0,
        label: `(${formatCleanNumber(xAtZero)}, 0)`,
      });
    }

    return {
      plottable: points.some((p) => p.y1 !== null),
      xLabel: indepVar,
      yLabel: depVar,
      series1Label: solved.ok && solved.solvedVariable === depVar ? solved.displayText : `${depVar}(${indepVar})`,
      points,
      markers,
      xDomain: [xMin, xMax],
      yDomain: computePaddedYDomain(
        points.map((p) => p.y1),
        markers,
      ),
      solveSummary,
    };
  }

  // Case C: Single variable equation or expression (e.g. x^2 - 5x + 6 = 0, SIN(x) = 0.5)
  if (eqGroups.length === 1 && vars.length === 1) {
    const v = vars[0];
    const sides = splitTopLevelTokens(eqGroups[0], '=');
    if (sides.length > 2) return null;
    const lhs = parseTokensToAst(sides[0]);
    if (!lhs) return null;
    const rhs = sides.length === 2 && sides[1].length > 0 ? parseTokensToAst(sides[1]) : null;
    const hasNonZeroRhs = rhs !== null && !isZeroAst(rhs);

    const roots = solved.ok ? parseSolvedRealRoots(solved.displayText, v) : [];
    const hasTrig =
      astContainsFunc(lhs, new Set(['SIN', 'COS', 'TAN'])) ||
      (rhs !== null && astContainsFunc(rhs, new Set(['SIN', 'COS', 'TAN'])));

    let xMin = -10;
    let xMax = 10;
    if (hasTrig) {
      xMin = 0;
      xMax = angleUnit === 'DEG' ? 360 : Number((2 * Math.PI).toFixed(4));
      if (roots.length > 0) {
        xMin = Math.min(xMin, ...roots);
        xMax = Math.max(xMax, ...roots);
      }
    } else if (roots.length > 0) {
      const rMin = Math.min(...roots);
      const rMax = Math.max(...roots);
      const pad = Math.max(3, (rMax - rMin) * 0.65);
      xMin = rMin - pad;
      xMax = rMax + pad;
    }

    const N = 96;
    const sampleXs: number[] = [];
    for (let i = 0; i <= N; i++) {
      sampleXs.push(xMin + ((xMax - xMin) * i) / N);
    }
    for (const r of roots) {
      if (r >= xMin && r <= xMax) sampleXs.push(r);
    }
    sampleXs.sort((a, b) => a - b);

    // Pre-pass values to detect median scale and clip extreme poles
    const rawY1 = sampleXs.map((xv) => evalAst(lhs, { [v]: xv }, angleUnit));
    const rawY2 = hasNonZeroRhs && rhs ? sampleXs.map((xv) => evalAst(rhs, { [v]: xv }, angleUnit)) : [];
    const finiteMags = [...rawY1, ...rawY2]
      .filter((y) => Number.isFinite(y))
      .map((y) => Math.abs(y))
      .sort((a, b) => a - b);
    const p90 = finiteMags.length > 0 ? finiteMags[Math.floor(finiteMags.length * 0.9)] : 20;
    const poleCutoff = Math.max(50, p90 * 6);

    const points: GraphPoint[] = sampleXs.map((xv, idx) => {
      const v1 = rawY1[idx];
      const y1 = Number.isFinite(v1) && Math.abs(v1) <= poleCutoff ? Number(v1.toFixed(4)) : null;
      const pt: GraphPoint = { x: Number(xv.toFixed(4)), y1 };
      if (hasNonZeroRhs && rhs) {
        const v2 = rawY2[idx];
        pt.y2 = Number.isFinite(v2) && Math.abs(v2) <= poleCutoff ? Number(v2.toFixed(4)) : null;
      }
      return pt;
    });

    const markers: GraphMarker[] = roots.map((r) => {
      const yr = rhs ? evalAst(rhs, { [v]: r }, angleUnit) : 0;
      const ySafe = Number.isFinite(yr) ? yr : 0;
      return {
        x: Number(r.toFixed(4)),
        y: Number(ySafe.toFixed(4)),
        label: `(${formatCleanNumber(r)}, ${formatCleanNumber(ySafe)})`,
      };
    });

    const yDomain = computePaddedYDomain(
      points.flatMap((pt) => [pt.y1, pt.y2]),
      markers,
    );

    return {
      plottable: points.some((p) => p.y1 !== null),
      xLabel: v,
      yLabel: 'y',
      series1Label: sides[0].join(' '),
      series2Label: hasNonZeroRhs && sides[1] ? sides[1].join(' ') : undefined,
      points,
      markers,
      xDomain: [Number(xMin.toFixed(4)), Number(xMax.toFixed(4))],
      yDomain,
      solveSummary,
    };
  }

  return null;
}
