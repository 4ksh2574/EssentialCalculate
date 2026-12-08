import { SkinTheme } from '../types/calculator';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number; // 0..360
  s: number; // 0..1
  l: number; // 0..1
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHex(hex: string, fallback = '#2F6FED'): string {
  const cleaned = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = cleaned[0] + cleaned[0];
    const g = cleaned[1] + cleaned[1];
    const b = cleaned[2] + cleaned[2];
    return `#${r}${g}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex);
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number): HslColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (d > 1e-6) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s, l };
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 1);
  const ln = clamp(l, 0, 1);

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  return {
    r: Math.round(hue2rgb(hn / 360 + 1 / 3) * 255),
    g: Math.round(hue2rgb(hn / 360) * 255),
    b: Math.round(hue2rgb(hn / 360 - 1 / 3) * 255),
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linear = [r, g, b].map((c) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Extracts a vibrant, representative wallpaper seed color from an RGBA pixel buffer
 * using saturation- & midtone-weighted hue clustering.
 */
export function extractSeedFromRgbaPixels(pixels: ArrayLike<number>): string {
  const BUCKETS = 24;
  const bucketWeight = new Float64Array(BUCKETS);
  const bucketR = new Float64Array(BUCKETS);
  const bucketG = new Float64Array(BUCKETS);
  const bucketB = new Float64Array(BUCKETS);

  let fallbackWeight = 0;
  let fallbackR = 0;
  let fallbackG = 0;
  let fallbackB = 0;

  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a < 128) continue;
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const { h, s, l } = rgbToHsl(r, g, b);

    const lumWeight = 1 - Math.abs(l - 0.5) * 1.4;
    if (lumWeight > 0) {
      fallbackWeight += lumWeight;
      fallbackR += r * lumWeight;
      fallbackG += g * lumWeight;
      fallbackB += b * lumWeight;
    }

    if (l < 0.07 || l > 0.94 || s < 0.09) continue;

    const midBoost = 0.35 + 0.65 * Math.max(0, 1 - Math.abs(l - 0.52) * 1.6);
    const weight = (0.2 + s * 1.8) * midBoost;
    const idx = Math.floor((((h % 360) + 360) % 360) / (360 / BUCKETS)) % BUCKETS;
    bucketWeight[idx] += weight;
    bucketR[idx] += r * weight;
    bucketG[idx] += g * weight;
    bucketB[idx] += b * weight;
  }

  let bestIdx = -1;
  let bestWeight = 0;
  for (let i = 0; i < BUCKETS; i++) {
    if (bucketWeight[i] > bestWeight) {
      bestWeight = bucketWeight[i];
      bestIdx = i;
    }
  }

  if (bestIdx >= 0 && bestWeight > 0) {
    return rgbToHex(
      bucketR[bestIdx] / bestWeight,
      bucketG[bestIdx] / bestWeight,
      bucketB[bestIdx] / bestWeight,
    );
  }

  if (fallbackWeight > 0) {
    return rgbToHex(
      fallbackR / fallbackWeight,
      fallbackG / fallbackWeight,
      fallbackB / fallbackWeight,
    );
  }

  return '#2F6FED';
}

/**
 * Generates an adaptive Material 3 (Material You) System Color SkinTheme ("SYSTEM")
 * derived from the device wallpaper seed hex and OS light/dark appearance mode.
 * Uses Material 3 tonal surface container hierarchy, primary/onPrimary contrast pairs,
 * and distinct tonal ink roles completely separate from Newsprint.
 */
export function buildDynaprintSkin(
  seedHex: string,
  mode: 'light' | 'dark' = 'light',
): SkinTheme {
  const normSeed = normalizeHex(seedHex, '#2F6FED');
  const seedRgb = hexToRgb(normSeed);
  const { h, s } = rgbToHsl(seedRgb.r, seedRgb.g, seedRgb.b);

  const isNeutralSeed = s < 0.08;
  const sysHue = isNeutralSeed ? 218 : h;
  const isDark = mode === 'dark';

  const neutralVariantSat = isNeutralSeed ? 0.12 : clamp(s * 0.24, 0.12, 0.26);
  const tonalContainerSat = isNeutralSeed ? 0.18 : clamp(s * 0.34, 0.18, 0.36);

  const canvasBg = isDark
    ? hslToHex(sysHue, neutralVariantSat, 0.095)
    : hslToHex(sysHue, neutralVariantSat, 0.945);
  const studioBg = isDark
    ? hslToHex(sysHue, neutralVariantSat, 0.065)
    : hslToHex(sysHue, tonalContainerSat, 0.89);
  const sheetBg = isDark
    ? hslToHex(sysHue, neutralVariantSat, 0.125)
    : hslToHex(sysHue, clamp(neutralVariantSat * 0.75, 0.08, 0.20), 0.98);
  const cardBg = isDark
    ? hslToHex(sysHue, tonalContainerSat, 0.16)
    : hslToHex(sysHue, tonalContainerSat, 0.91);
  const cardAltBg = isDark
    ? hslToHex(sysHue, clamp(tonalContainerSat * 1.15, 0.20, 0.42), 0.215)
    : hslToHex(sysHue, clamp(tonalContainerSat * 1.12, 0.18, 0.38), 0.86);

  const inkSat = isNeutralSeed ? 0.12 : clamp(s * 0.32, 0.14, 0.36);
  const ink = isDark
    ? hslToHex(sysHue, inkSat, 0.925)
    : hslToHex(sysHue, inkSat, 0.115);
  const inkRgb = hexToRgb(ink);
  const inkZero = isDark
    ? hslToHex(sysHue, neutralVariantSat, 0.36)
    : hslToHex(sysHue, neutralVariantSat, 0.65);

  const accentHue = isNeutralSeed ? 218 : h;
  const accentSat = isNeutralSeed
    ? 0.72
    : clamp(Math.max(s, isDark ? 0.74 : 0.64), 0.56, 0.92);
  let accentLum = isDark ? 0.74 : 0.42;
  let accent = hslToHex(accentHue, accentSat, accentLum);

  if (isDark) {
    while (contrastRatio(accent, canvasBg) < 4.5 && accentLum < 0.88) {
      accentLum = Number((accentLum + 0.03).toFixed(3));
      accent = hslToHex(accentHue, accentSat, accentLum);
    }
  } else {
    while (contrastRatio(accent, canvasBg) < 4.2 && accentLum > 0.20) {
      accentLum = Number((accentLum - 0.03).toFixed(3));
      accent = hslToHex(accentHue, accentSat, accentLum);
    }
  }

  const accentRgb = hexToRgb(accent);
  const darkOnPrimary = hslToHex(accentHue, clamp(accentSat * 0.7, 0.35, 0.75), 0.14);
  const whiteContrast = contrastRatio(accent, '#FFFFFF');
  const darkContrast = contrastRatio(accent, darkOnPrimary);
  const accentText = isDark
    ? darkContrast >= whiteContrast
      ? darkOnPrimary
      : '#0B0F17'
    : whiteContrast >= darkContrast || whiteContrast >= 4.2
      ? '#FFFFFF'
      : darkOnPrimary;

  const rgbaInk = (alpha: number) => `rgba(${inkRgb.r}, ${inkRgb.g}, ${inkRgb.b}, ${alpha})`;
  const rgbaAcc = (alpha: number) =>
    `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, ${alpha})`;

  return {
    id: 'dynaprint',
    name: 'SYSTEM',
    isDark,
    canvasBg,
    studioBg,
    sheetBg,
    cardBg,
    cardAltBg,
    divider: rgbaInk(isDark ? 0.12 : 0.10),
    ink,
    inkMuted: rgbaInk(isDark ? 0.62 : 0.58),
    inkZero,
    accent,
    accentText,
    accentSoft: rgbaAcc(isDark ? 0.22 : 0.15),
    keyPressBg: rgbaAcc(isDark ? 0.22 : 0.14),
    shadowDot: isDark ? 'rgba(0, 0, 0, 0.52)' : rgbaInk(0.16),
    sciDrawerBg: rgbaAcc(isDark ? 0.12 : 0.08),
    badgeOctagonBg: isDark ? cardBg : canvasBg,
    badgeOctagonNum: ink,
    badgeOctagonDot: accent,
    toggleOffBg: rgbaInk(isDark ? 0.24 : 0.20),
    toastBg: isDark ? cardAltBg : ink,
    toastText: isDark ? ink : sheetBg,
  };
}
