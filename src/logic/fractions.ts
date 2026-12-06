export interface FractionRepresentation {
  num: number;
  den: number;
  formatted: string;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Converts a finite non-integer decimal to an exact/clean rational fraction via continued fractions.
 * Returns null for integers, irrational values outside tolerance, or overly large denominators.
 */
export function decimalToFraction(
  value: number,
  maxDenom = 10000,
  tolerance = 1e-8,
): FractionRepresentation | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value) > 1e9) return null;

  const nearestInt = Math.round(value);
  if (Math.abs(value - nearestInt) < 1e-10) {
    return null; // Already an integer; no dual fraction needed
  }

  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);

  let h1 = 1;
  let h0 = 0;
  let k1 = 0;
  let k0 = 1;
  let b = x;

  for (let i = 0; i < 32; i++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxDenom) break;

    h0 = h1;
    h1 = h2;
    k0 = k1;
    k1 = k2;

    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }

  if (k1 <= 1 || k1 > maxDenom) return null;

  const approx = h1 / k1;
  const scaleTol = Math.max(tolerance, x * 1e-9);
  if (Math.abs(x - approx) > scaleTol) {
    return null;
  }

  const divisor = gcd(h1, k1);
  const num = sign * Math.round(h1 / divisor);
  const den = Math.round(k1 / divisor);
  if (den <= 1) return null;

  return {
    num,
    den,
    formatted: `${num}/${den}`,
  };
}

/**
 * Parses a displayed numeric string (including commas) and returns its clean fraction equivalent if non-integer rational.
 */
export function stringDecimalToFraction(raw: string | null | undefined): FractionRepresentation | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/,/g, '');
  if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) return null;
  if (!cleaned.includes('.')) return null;
  const num = Number(cleaned);
  return decimalToFraction(num);
}
