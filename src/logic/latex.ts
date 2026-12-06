/**
 * Detects whether a clipboard string looks like LaTeX math notation.
 */
export function looksLikeLatex(raw: string): boolean {
  const s = raw.trim();
  if (!s) return false;
  if (/^\$\$?[\s\S]+\$\$?$/.test(s)) return true;
  if (/^\\\[[\s\S]+\\\]$/.test(s) || /^\\\([\s\S]+\\\)$/.test(s)) return true;
  return /\\(?:d?t?frac|sqrt|sum|prod|int|binom|left|right|cdot|times|div|sin|cos|tan|arcsin|arccos|arctan|ln|log|exp|pi|theta|phi|varphi|tau|pm|leq|geq)(?![a-zA-Z])|\^\{[^}]+\}|_\{[^}]+\}/.test(
    s,
  );
}

function skipWhitespace(str: string, idx: number): number {
  let i = idx;
  while (i < str.length && /\s/.test(str[i])) i++;
  return i;
}

function readBracedGroup(str: string, startIdx: number): { content: string; nextIdx: number } | null {
  const i = skipWhitespace(str, startIdx);
  if (i >= str.length) return null;

  if (str[i] === '{') {
    let depth = 0;
    let pos = i;
    while (pos < str.length) {
      if (str[pos] === '\\' && pos + 1 < str.length) {
        pos += 2;
        continue;
      }
      if (str[pos] === '{') depth++;
      else if (str[pos] === '}') {
        depth--;
        if (depth === 0) {
          return { content: str.slice(i + 1, pos), nextIdx: pos + 1 };
        }
      }
      pos++;
    }
    return { content: str.slice(i + 1), nextIdx: str.length };
  }

  // Single token fallback (e.g. \frac 1 2 or x^2)
  if (str[i] === '\\') {
    const m = str.slice(i).match(/^\\[a-zA-Z]+/);
    if (m) return { content: m[0], nextIdx: i + m[0].length };
  }
  return { content: str[i], nextIdx: i + 1 };
}

function readBracketGroup(str: string, startIdx: number): { content: string; nextIdx: number } | null {
  const i = skipWhitespace(str, startIdx);
  if (str[i] !== '[') return null;
  let depth = 0;
  let pos = i;
  while (pos < str.length) {
    if (str[pos] === '[') depth++;
    else if (str[pos] === ']') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(i + 1, pos), nextIdx: pos + 1 };
      }
    }
    pos++;
  }
  return null;
}

function needsParens(expr: string): boolean {
  const t = expr.trim();
  if (!t) return false;
  if (/^[A-Za-z0-9_.]+$/.test(t)) return false;
  if (t.startsWith('(') && t.endsWith(')')) {
    let depth = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '(') depth++;
      else if (t[i] === ')') {
        depth--;
        if (depth === 0 && i < t.length - 1) return true;
      }
    }
    return false;
  }
  return true;
}

function wrapIfNeeded(expr: string): string {
  const t = expr.trim();
  return needsParens(t) ? `(${t})` : t;
}

function readSubSupBounds(str: string, startIdx: number): {
  lower: string | null;
  upper: string | null;
  nextIdx: number;
} {
  let i = skipWhitespace(str, startIdx);
  let lower: string | null = null;
  let upper: string | null = null;

  for (let pass = 0; pass < 2; pass++) {
    i = skipWhitespace(str, i);
    if (str[i] === '_' && lower === null) {
      const grp = readBracedGroup(str, i + 1);
      if (grp) {
        lower = grp.content;
        i = grp.nextIdx;
        continue;
      }
    }
    if (str[i] === '^' && upper === null) {
      const grp = readBracedGroup(str, i + 1);
      if (grp) {
        upper = grp.content;
        i = grp.nextIdx;
        continue;
      }
    }
    break;
  }

  return { lower, upper, nextIdx: i };
}

function readMathBodySegment(str: string, startIdx: number): { body: string; nextIdx: number } {
  let i = skipWhitespace(str, startIdx);
  let depthParen = 0;
  let depthBrace = 0;
  const start = i;

  while (i < str.length) {
    const ch = str[i];
    if (ch === '\\') {
      const rest = str.slice(i);
      // Stop top-level body at +, -, =, comma, or another big operator if depth === 0?
      // Actually in LaTeX, \sum_{k=1}^n k^2 + 1 has body k^2, stopping at top-level +,-,=,comma,semi
      if (depthParen === 0 && depthBrace === 0) {
        if (/^\\(?:sum|prod|int)(?![a-zA-Z])/.test(rest) && i > start) {
          break;
        }
      }
      i++;
      while (i < str.length && /[a-zA-Z]/.test(str[i])) i++;
      continue;
    }
    if (ch === '(') depthParen++;
    else if (ch === ')') {
      if (depthParen === 0) break;
      depthParen--;
    } else if (ch === '{') depthBrace++;
    else if (ch === '}') {
      if (depthBrace === 0) break;
      depthBrace--;
    } else if (depthParen === 0 && depthBrace === 0) {
      if (ch === '=' || ch === ',' || ch === ';') break;
      if ((ch === '+' || ch === '-') && i > start) break;
    }
    i++;
  }

  return { body: str.slice(start, i).trim(), nextIdx: i };
}

function convertInnerLatex(raw: string): string {
  let s = raw.trim();

  // Strip outer math delimiters ($...$, $$...$$, \[...\], \(...\))
  s = s
    .replace(/^\$\$([\s\S]*)\$\$$/, '$1')
    .replace(/^\$([\s\S]*)\$$/, '$1')
    .replace(/^\\\[([\s\S]*)\\\]$/, '$1')
    .replace(/^\\\(([\s\S]*)\\\)$/, '$1')
    .trim();

  // Handle \begin{cases} ... \end{cases} as comma-separated system
  s = s.replace(/\\begin\{(?:cases|aligned|align\*?)\}([\s\S]*?)\\end\{(?:cases|aligned|align\*?)\}/g, (_, inner: string) => {
    return inner
      .replace(/\\\\/g, ', ')
      .replace(/&/g, '')
      .trim();
  });

  // Remove spacing/formatting macros
  s = s
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\s*([()[\]|.])/g, '$1')
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\(?:quad|qquad|hspace\{[^}]*\})/g, ' ')
    .replace(/\\[,;:!]/g, ' ')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^}]*)\}/g, '$1');

  let out = '';
  let i = 0;

  while (i < s.length) {
    const ch = s[i];

    if (ch === '\\') {
      const rest = s.slice(i);

      // \sum_{var=a}^{b} body
      const sumMatch = rest.match(/^\\(sum|prod)(?![a-zA-Z])/);
      if (sumMatch) {
        const fnSym = sumMatch[1] === 'sum' ? 'Σ' : 'Π';
        const { lower, upper, nextIdx } = readSubSupBounds(s, i + sumMatch[0].length);
        const seg = readMathBodySegment(s, nextIdx);
        let varName = 'k';
        let startExpr = '1';
        if (lower) {
          const eqParts = lower.split('=');
          if (eqParts.length === 2) {
            varName = convertInnerLatex(eqParts[0]).trim() || 'k';
            startExpr = convertInnerLatex(eqParts[1]).trim() || '1';
          } else {
            startExpr = convertInnerLatex(lower).trim() || '1';
          }
        }
        const endExpr = upper ? convertInnerLatex(upper).trim() : '10';
        const bodyExpr = seg.body ? convertInnerLatex(seg.body).trim() : varName;
        out += `${fnSym}(${bodyExpr}, ${varName}, ${startExpr}, ${endExpr})`;
        i = seg.nextIdx;
        continue;
      }

      // \int_{a}^{b} body \, dx
      const intMatch = rest.match(/^\\int(?![a-zA-Z])/);
      if (intMatch) {
        const { lower, upper, nextIdx } = readSubSupBounds(s, i + intMatch[0].length);
        const seg = readMathBodySegment(s, nextIdx);
        let rawBody = seg.body;
        let varName = 'x';
        const diffMatch = rawBody.match(/(?:\\,|\\mathrm\{d\}|d)\s*([a-zA-Z]|\\theta)\s*$/);
        if (diffMatch) {
          varName = diffMatch[1] === '\\theta' ? 'θ' : diffMatch[1];
          rawBody = rawBody.slice(0, diffMatch.index).trim();
        }
        const aExpr = lower ? convertInnerLatex(lower).trim() : '0';
        const bExpr = upper ? convertInnerLatex(upper).trim() : '1';
        const bodyExpr = rawBody ? convertInnerLatex(rawBody).trim() : varName;
        out += `∫(${bodyExpr}, ${varName}, ${aExpr}, ${bExpr})`;
        i = seg.nextIdx;
        continue;
      }

      // \frac, \dfrac, \tfrac (including \frac{d}{dx} derivative syntax!)
      const fracMatch = rest.match(/^\\[dt]?frac(?![a-zA-Z])/);
      if (fracMatch) {
        const numGrp = readBracedGroup(s, i + fracMatch[0].length);
        const denGrp = numGrp ? readBracedGroup(s, numGrp.nextIdx) : null;
        if (numGrp && denGrp) {
          const rawNum = numGrp.content.trim();
          const rawDen = denGrp.content.trim();
          const derivVarMatch = rawNum === 'd' && rawDen.match(/^d\s*([a-zA-Z]|\\theta)$/);
          if (derivVarMatch) {
            const v = derivVarMatch[1] === '\\theta' ? 'θ' : derivVarMatch[1];
            const argGrp = readBracedGroup(s, denGrp.nextIdx);
            if (argGrp && s[skipWhitespace(s, denGrp.nextIdx)] === '(') {
              // skip: handled below
            }
            const nextPos = skipWhitespace(s, denGrp.nextIdx);
            if (s[nextPos] === '(') {
              let depth = 0;
              let endPos = nextPos;
              while (endPos < s.length) {
                if (s[endPos] === '(') depth++;
                else if (s[endPos] === ')') {
                  depth--;
                  if (depth === 0) break;
                }
                endPos++;
              }
              const inner = convertInnerLatex(s.slice(nextPos + 1, endPos));
              out += `d/dx(${inner}, ${v}, 1)`;
              i = endPos + 1;
              continue;
            }
            const seg = readMathBodySegment(s, nextPos);
            const inner = seg.body ? convertInnerLatex(seg.body) : v;
            out += `d/dx(${inner}, ${v}, 1)`;
            i = seg.nextIdx;
            continue;
          }

          const numConverted = convertInnerLatex(rawNum);
          const denConverted = convertInnerLatex(rawDen);
          out += `${wrapIfNeeded(numConverted)} / ${wrapIfNeeded(denConverted)}`;
          i = denGrp.nextIdx;
          continue;
        }
      }

      // \binom{n}{r}
      const binomMatch = rest.match(/^\\binom(?![a-zA-Z])/);
      if (binomMatch) {
        const nGrp = readBracedGroup(s, i + binomMatch[0].length);
        const rGrp = nGrp ? readBracedGroup(s, nGrp.nextIdx) : null;
        if (nGrp && rGrp) {
          const n = wrapIfNeeded(convertInnerLatex(nGrp.content));
          const r = wrapIfNeeded(convertInnerLatex(rGrp.content));
          out += `(${n} nCr ${r})`;
          i = rGrp.nextIdx;
          continue;
        }
      }

      // \sqrt[n]{x} or \sqrt{x}
      const sqrtMatch = rest.match(/^\\sqrt(?![a-zA-Z])/);
      if (sqrtMatch) {
        let cursor = i + sqrtMatch[0].length;
        const rootOrder = readBracketGroup(s, cursor);
        if (rootOrder) cursor = rootOrder.nextIdx;
        const argGrp = readBracedGroup(s, cursor);
        if (argGrp) {
          const inner = convertInnerLatex(argGrp.content);
          if (rootOrder) {
            const ord = convertInnerLatex(rootOrder.content);
            out += `${wrapIfNeeded(inner)}^(1/${wrapIfNeeded(ord)})`;
          } else {
            out += `√(${inner})`;
          }
          i = argGrp.nextIdx;
          continue;
        }
      }

      // Inverse trig \sin^{-1}(x) / \arcsin
      const invTrigMatch = rest.match(/^\\(sin|cos|tan)\s*\^\{\s*-1\s*\}/);
      if (invTrigMatch) {
        out += `${invTrigMatch[1].toUpperCase()}⁻¹`;
        i += invTrigMatch[0].length;
        continue;
      }

      const cmdMatch = rest.match(/^\\([a-zA-Z]+)/);
      if (cmdMatch) {
        const cmd = cmdMatch[1];
        const map: Record<string, string> = {
          arcsin: 'SIN⁻¹',
          arccos: 'COS⁻¹',
          arctan: 'TAN⁻¹',
          sin: 'sin',
          cos: 'cos',
          tan: 'tan',
          ln: 'ln',
          log: 'log',
          exp: 'e^',
          cdot: ' * ',
          times: ' * ',
          div: ' / ',
          pi: 'π',
          theta: 'θ',
          phi: 'φ',
          varphi: 'φ',
          tau: 'τ',
          pm: '±',
          neq: '!=',
          le: '<=',
          leq: '<=',
          ge: '>=',
          geq: '>=',
        };
        if (Object.prototype.hasOwnProperty.call(map, cmd)) {
          out += map[cmd];
        }
        i += cmdMatch[0].length;
        continue;
      }

      i++;
      continue;
    }

    // Power ^{...}
    if (ch === '^') {
      const grp = readBracedGroup(s, i + 1);
      if (grp) {
        const exp = convertInnerLatex(grp.content).trim();
        out += needsParens(exp) ? `^(${exp})` : `^${exp}`;
        i = grp.nextIdx;
        continue;
      }
      out += '^';
      i++;
      continue;
    }

    // Convert subscripted constants (c_0, N_a) or numbered variables (x_1 -> x1)
    if (ch === '_') {
      const grp = readBracedGroup(s, i + 1);
      if (grp) {
        const sub = grp.content.trim();
        if (out.endsWith('c') && sub === '0') {
          out = out.slice(0, -1) + 'c₀';
        } else if (out.endsWith('N') && (sub === 'A' || sub === 'a')) {
          out = out.slice(0, -1) + 'Nₐ';
        } else if (/^[0-9A-Za-z]+$/.test(sub) && !out.endsWith('log')) {
          out += sub;
        }
        i = grp.nextIdx;
        continue;
      }
    }

    if (ch === '{') {
      const grp = readBracedGroup(s, i);
      if (grp) {
        out += `(${convertInnerLatex(grp.content)})`;
        i = grp.nextIdx;
        continue;
      }
    }

    out += ch;
    i++;
  }

  return out
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s*;\s*/g, '; ')
    .replace(/\s*=\s*/g, ' = ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .trim();
}

/**
 * Converts a pasted LaTeX string into an editable equation/expression ready for EssentialCalc.
 */
export function convertLatexToExpression(rawLatex: string): string {
  if (!rawLatex) return '';
  return convertInnerLatex(rawLatex);
}

/**
 * Formats an EssentialCalc expression and optional fraction into clean LaTeX for academic sharing.
 */
export function expressionToLatex(expr: string): string {
  if (!expr.trim()) return '';
  let out = expr.trim();

  // Convert Σ(body, v, a, b) and Π(body, v, a, b)
  out = out.replace(/[Σsum]+\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^)]+)\)/gi, (_, body, v, a, b) => {
    return `\\sum_{${v.trim()}=${a.trim()}}^{${b.trim()}} ${body.trim()}`;
  });
  out = out.replace(/[Πprod]+\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^)]+)\)/gi, (_, body, v, a, b) => {
    return `\\prod_{${v.trim()}=${a.trim()}}^{${b.trim()}} ${body.trim()}`;
  });
  out = out.replace(/[∫int]+\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^)]+)\)/gi, (_, body, v, a, b) => {
    return `\\int_{${a.trim()}}^{${b.trim()}} ${body.trim()} \\, d${v.trim()}`;
  });

  out = out
    .replace(/×/g, ' \\cdot ')
    .replace(/÷/g, ' \\div ')
    .replace(/π/g, '\\pi ')
    .replace(/θ/g, '\\theta ')
    .replace(/φ/g, '\\phi ')
    .replace(/τ/g, '\\tau ')
    .replace(/√\(/g, '\\sqrt{')
    .replace(/SIN⁻¹\(/gi, '\\arcsin(')
    .replace(/COS⁻¹\(/gi, '\\arccos(')
    .replace(/TAN⁻¹\(/gi, '\\arctan(')
    .replace(/\b(SIN|COS|TAN|LN|LOG)\(/gi, (_, fn: string) => `\\${fn.toLowerCase()}(`);

  return out.replace(/\s+/g, ' ').trim();
}
