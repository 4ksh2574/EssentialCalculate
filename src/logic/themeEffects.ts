import { AppIconId, MaterialId, SkinId, SkinTheme, SoundProfile } from '../types/calculator';
import { buildAppIconSvgMarkup } from '../data/appIconsRegistry';

export interface ClockAngles {
  secondDeg: number;
  minuteDeg: number;
  hourDeg: number;
}

/**
 * Computes continuous real-time clock hand angles (in degrees clockwise from 12 o'clock)
 * for the Reckoning (Doomsday) dial overlay.
 */
export function getClockAngles(date: Date): ClockAngles {
  const ms = date.getMilliseconds();
  const seconds = date.getSeconds() + ms / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  return {
    secondDeg: Number((seconds * 6).toFixed(2)),
    minuteDeg: Number((minutes * 6).toFixed(2)),
    hourDeg: Number((hours * 30).toFixed(2)),
  };
}

export interface LaunchMode {
  quickTile: boolean;
  autostart: boolean;
  initialScreen: 'calculator' | 'converter';
  skinOverride: SkinId | null;
}

const VALID_SKINS: ReadonlySet<SkinId> = new Set([
  'marigold',
  'newsprint',
  'charcoal',
  'blueprint',
  'vice6',
  'mirage',
  'reckoning',
  'matcha',
  'frost',
  'velvet',
  'dynaprint',
]);

export function parseLaunchMode(search: string): LaunchMode {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const quickTile = params.get('quick') === '1' || params.get('mode') === 'quick';
  const autostart = params.get('autostart') === '1' || quickTile;
  const initialScreen =
    params.get('view') === 'converter' || params.get('converter') === '1'
      ? 'converter'
      : 'calculator';
  const rawSkin = params.get('skin') as SkinId | null;
  const skinOverride = rawSkin && VALID_SKINS.has(rawSkin) ? rawSkin : null;

  return {
    quickTile,
    autostart,
    initialScreen,
    skinOverride,
  };
}

export function getSkinSoundProfile(skinId: SkinId): SoundProfile | null {
  if (skinId === 'vice6') return 'vice6';
  if (skinId === 'reckoning') return 'reckoning';
  if (skinId === 'mirage') return 'mirage';
  return null;
}

export function getMaterialSoundProfile(_materialId: MaterialId): SoundProfile {
  return 'pop';
}

/**
 * Generates crisp 128x128 SVG artwork for each of the 13 EssentialCalc App Icons
 * so favicons, home screen shortcuts, Android launcher icons, and Web App Manifest icons genuinely update.
 */
export function generateAppIconSvg(iconId: AppIconId, size = 512): string {
  return buildAppIconSvgMarkup(iconId, size, 'squircle');
}

export interface ManifestConfigInput {
  baseUrl: string;
  skin: SkinTheme;
  appIcon: AppIconId;
  png192Url?: string;
  png512Url?: string;
  maskable512Url?: string;
  svgUrl: string;
}

export function buildWebAppManifest({
  baseUrl,
  skin,
  png192Url,
  png512Url,
  maskable512Url,
  svgUrl,
}: ManifestConfigInput) {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const icons: Array<{ src: string; sizes: string; type: string; purpose: string }> = [
    {
      src: svgUrl,
      sizes: 'any',
      type: 'image/svg+xml',
      purpose: 'any',
    },
  ];
  if (png192Url) {
    icons.push({
      src: png192Url,
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    });
  }
  if (png512Url) {
    icons.push({
      src: png512Url,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    });
    icons.push({
      src: maskable512Url ?? png512Url,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    });
  }

  return {
    id: normalizedBase,
    name: 'Essential Calculate',
    short_name: 'Essential',
    description:
      'Tactile dot-matrix calculator, scientific evaluator, and 11-category converter.',
    start_url: normalizedBase,
    scope: normalizedBase,
    display: 'fullscreen',
    display_override: ['fullscreen', 'standalone'],
    orientation: 'portrait',
    theme_color: skin.canvasBg,
    background_color: skin.studioBg,
    icons,
    shortcuts: [
      {
        name: 'Quick Tile Calc',
        short_name: 'Quick Calc',
        description: 'Open compact Quick Settings calculator overlay',
        url: `${normalizedBase}?quick=1`,
        icons: png192Url
          ? [{ src: png192Url, sizes: '192x192', type: 'image/png' }]
          : [{ src: svgUrl, sizes: 'any', type: 'image/svg+xml' }],
      },
      {
        name: 'Unit Converter',
        short_name: 'Converter',
        description: 'Open 11-category unit & currency converter',
        url: `${normalizedBase}?view=converter&autostart=1`,
        icons: png192Url
          ? [{ src: png192Url, sizes: '192x192', type: 'image/png' }]
          : [{ src: svgUrl, sizes: 'any', type: 'image/svg+xml' }],
      },
    ],
  };
}

export interface DisplayTiltInput {
  normX: number;
  normY: number;
  isTilting: boolean;
  liteEffectsMode: boolean;
  baseShadowDx: number;
  baseShadowDy: number;
}

export interface DisplayTiltOutput {
  rotateXDeg: number;
  rotateYDeg: number;
  scale: number;
  shadowDx: number;
  shadowDy: number;
  shadowShiftX: number;
  shadowShiftY: number;
  blueprintDx: number;
  blueprintDy: number;
  blueprintShiftX: number;
  blueprintShiftY: number;
  transform: string;
}

function clampUnit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-1, Math.min(1, v));
}

export function computeDisplayTiltEffect({
  normX,
  normY,
  isTilting,
  liteEffectsMode,
  baseShadowDx,
  baseShadowDy,
}: DisplayTiltInput): DisplayTiltOutput {
  if (liteEffectsMode) {
    return {
      rotateXDeg: 0,
      rotateYDeg: 0,
      scale: 1,
      shadowDx: baseShadowDx,
      shadowDy: baseShadowDy,
      shadowShiftX: 0,
      shadowShiftY: 0,
      blueprintDx: 2.6,
      blueprintDy: 3.2,
      blueprintShiftX: 0,
      blueprintShiftY: 0,
      transform: 'none',
    };
  }

  const nx = clampUnit(normX);
  const ny = clampUnit(normY);
  const rotateXDeg = Number((-ny * 7.5).toFixed(2));
  const rotateYDeg = Number((nx * 8.5).toFixed(2));
  const scale = isTilting ? 1.015 : 1;
  const shadowShiftX = Number((-nx * 2.2).toFixed(2));
  const shadowShiftY = Number((-ny * 2.0).toFixed(2));
  const shadowDx = Number((baseShadowDx + shadowShiftX).toFixed(2));
  const shadowDy = Number((baseShadowDy + shadowShiftY).toFixed(2));
  const blueprintShiftX = Number((-nx * 1.4).toFixed(2));
  const blueprintShiftY = Number((-ny * 1.4).toFixed(2));
  const blueprintDx = Number((2.4 + blueprintShiftX).toFixed(2));
  const blueprintDy = Number((3.0 + blueprintShiftY).toFixed(2));

  return {
    rotateXDeg,
    rotateYDeg,
    scale,
    shadowDx,
    shadowDy,
    shadowShiftX,
    shadowShiftY,
    blueprintDx,
    blueprintDy,
    blueprintShiftX,
    blueprintShiftY,
    transform: `perspective(900px) rotateX(${rotateXDeg}deg) rotateY(${rotateYDeg}deg) scale(${scale})`,
  };
}

