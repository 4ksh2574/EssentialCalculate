import { AppIconId, MaterialId, SkinId, SkinTheme, SoundProfile } from '../types/calculator';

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

export function getMaterialSoundProfile(materialId: MaterialId): SoundProfile {
  switch (materialId) {
    case 'chrome':
      return 'chrome';
    case 'glass':
      return 'glass';
    case 'wood':
      return 'wood';
    case 'neon':
      return 'neon';
    case 'mechanical':
      return 'mechanical';
    case 'default':
    default:
      return 'pop';
  }
}

/**
 * Generates crisp 128x128 SVG artwork for each of the 8 EssentialCalc App Icons
 * so favicons, home screen shortcuts, and Web App Manifest icons genuinely update.
 */
export function generateAppIconSvg(iconId: AppIconId, size = 512): string {
  const wrap = (inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">${inner}</svg>`;

  switch (iconId) {
    case 'classic':
      return wrap(
        `<rect width="128" height="128" rx="28" fill="#181818"/>
         <rect x="26" y="34" width="76" height="24" rx="6" fill="#FFB300"/>
         <rect x="26" y="70" width="76" height="24" rx="6" fill="#FFB300"/>`,
      );
    case 'keypad': {
      const dots: string[] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const fill = r === 2 && c === 2 ? '#D93829' : '#FFB300';
          dots.push(
            `<rect x="${26 + c * 28}" y="${26 + r * 28}" width="20" height="20" rx="5" fill="${fill}"/>`,
          );
        }
      }
      return wrap(`<rect width="128" height="128" rx="28" fill="#181818"/>${dots.join('')}`);
    }
    case 'plus':
      return wrap(
        `<rect width="128" height="128" rx="28" fill="#FFB300"/>
         <rect x="54" y="28" width="20" height="72" rx="6" fill="#181818"/>
         <rect x="28" y="54" width="72" height="20" rx="6" fill="#181818"/>`,
      );
    case 'operators':
      return wrap(
        `<rect width="128" height="128" rx="28" fill="#181818"/>
         <rect x="18" y="18" width="42" height="42" rx="10" fill="#FFB300"/>
         <rect x="68" y="18" width="42" height="42" rx="10" fill="#FFB300"/>
         <rect x="18" y="68" width="42" height="42" rx="10" fill="#FFB300"/>
         <rect x="68" y="68" width="42" height="42" rx="10" fill="#D93829"/>
         <path d="M39 29v20M29 39h20" stroke="#181818" stroke-width="6" stroke-linecap="round"/>
         <path d="M79 39h20" stroke="#181818" stroke-width="6" stroke-linecap="round"/>
         <path d="M31 81l16 16M47 81L31 97" stroke="#181818" stroke-width="6" stroke-linecap="round"/>
         <path d="M79 89h20" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
         <circle cx="89" cy="80" r="3.6" fill="#FFFFFF"/>
         <circle cx="89" cy="98" r="3.6" fill="#FFFFFF"/>`,
      );
    case 'plus-minus':
      return wrap(
        `<rect width="128" height="128" rx="28" fill="#F5F1E8"/>
         <rect x="3" y="3" width="122" height="122" rx="25" fill="none" stroke="#1A1917" stroke-opacity="0.14" stroke-width="4"/>
         <path d="M64 26v32M48 42h32" stroke="#1A1917" stroke-width="11" stroke-linecap="round"/>
         <path d="M44 88h40" stroke="#D93829" stroke-width="11" stroke-linecap="round"/>`,
      );
    case 'percent':
      return wrap(
        `<rect width="128" height="128" rx="28" fill="#181818"/>
         <circle cx="64" cy="64" r="42" fill="none" stroke="#FFFFFF" stroke-width="7"/>
         <circle cx="48" cy="48" r="7" fill="#FFB300"/>
         <circle cx="80" cy="80" r="7" fill="#D93829"/>
         <path d="M46 82L82 46" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>`,
      );
    case 'root':
      return wrap(
        `<rect width="128" height="128" rx="28" fill="#FFB300"/>
         <path d="M26 70l14 26 20-58h42" fill="none" stroke="#181818" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`,
      );
    case 'ruler':
      return wrap(
        `<rect width="128" height="128" rx="28" fill="#181818"/>
         <g transform="rotate(-35 64 64)">
           <rect x="18" y="44" width="92" height="40" rx="8" fill="#FFB300"/>
           <rect x="34" y="44" width="6" height="16" fill="#181818"/>
           <rect x="52" y="44" width="6" height="22" fill="#181818"/>
           <rect x="70" y="44" width="6" height="16" fill="#181818"/>
           <rect x="88" y="44" width="6" height="22" fill="#181818"/>
         </g>`,
      );
  }
}

export interface ManifestConfigInput {
  baseUrl: string;
  skin: SkinTheme;
  appIcon: AppIconId;
  png192Url?: string;
  png512Url?: string;
  svgUrl: string;
}

export function buildWebAppManifest({
  baseUrl,
  skin,
  png192Url,
  png512Url,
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
      src: png512Url,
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
