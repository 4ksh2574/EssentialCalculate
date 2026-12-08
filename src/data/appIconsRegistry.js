export const APP_ICON_REGISTRY = [
  {
    id: 'operators',
    label: 'OPERATORS',
    subtitle: 'Current',
    androidAlias: '.LauncherOperators',
    androidSlug: 'operators',
    bgColor: '#181818',
    fgScale: 0.72,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#181818"/>',
    fgLayer: `<rect x="18" y="18" width="42" height="42" rx="10" fill="#FFB300"/>
      <rect x="68" y="18" width="42" height="42" rx="10" fill="#FFB300"/>
      <rect x="18" y="68" width="42" height="42" rx="10" fill="#FFB300"/>
      <rect x="68" y="68" width="42" height="42" rx="10" fill="#D93829"/>
      <path d="M39 29v20M29 39h20" stroke="#181818" stroke-width="6" stroke-linecap="round"/>
      <path d="M79 39h20" stroke="#181818" stroke-width="6" stroke-linecap="round"/>
      <path d="M31 81l16 16M47 81L31 97" stroke="#181818" stroke-width="6" stroke-linecap="round"/>
      <path d="M79 89h20" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
      <circle cx="89" cy="80" r="3.6" fill="#FFFFFF"/>
      <circle cx="89" cy="98" r="3.6" fill="#FFFFFF"/>`,
  },
  {
    id: 'm3-tonal',
    label: 'MATERIAL 3',
    subtitle: 'Tonal You',
    androidAlias: '.LauncherM3Tonal',
    androidSlug: 'm3_tonal',
    bgColor: '#D3E3FD',
    fgScale: 0.74,
    defs: `<linearGradient id="m3-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E8F0FE"/>
        <stop offset="100%" stop-color="#C8DDFC"/>
      </linearGradient>`,
    bgLayer: '<rect width="128" height="128" fill="url(#m3-bg)"/>',
    fgLayer: `<rect x="22" y="22" width="38" height="38" rx="14" fill="#FFFFFF"/>
      <rect x="68" y="22" width="38" height="38" rx="19" fill="#A8C7FA"/>
      <rect x="22" y="68" width="38" height="38" rx="19" fill="#FFFFFF"/>
      <rect x="68" y="68" width="38" height="38" rx="14" fill="#0B57D0"/>
      <path d="M41 33v16M33 41h16" stroke="#041E49" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M79 41h16" stroke="#041E49" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M35 81l12 12M47 81L35 93" stroke="#041E49" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M78 82.5h18M78 91.5h18" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    id: 'calc-3d',
    label: 'SOFT 3D',
    subtitle: 'Tactile bezel',
    androidAlias: '.LauncherCalc3d',
    androidSlug: 'calc_3d',
    bgColor: '#DCE2EA',
    fgScale: 0.76,
    defs: `<linearGradient id="c3d-tile" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F2F4F7"/>
        <stop offset="55%" stop-color="#DCE2EA"/>
        <stop offset="100%" stop-color="#BAC5D2"/>
      </linearGradient>
      <linearGradient id="c3d-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3D3E42"/>
        <stop offset="100%" stop-color="#252628"/>
      </linearGradient>
      <linearGradient id="c3d-white" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="100%" stop-color="#E4E7EC"/>
      </linearGradient>
      <linearGradient id="c3d-orange" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFB84D"/>
        <stop offset="100%" stop-color="#F28B12"/>
      </linearGradient>`,
    bgLayer: '<rect width="128" height="128" fill="url(#c3d-tile)"/>',
    fgLayer: `<rect x="31" y="21" width="66" height="92" rx="13" fill="rgba(22,30,40,0.22)"/>
      <rect x="32" y="18" width="64" height="92" rx="12" fill="url(#c3d-body)" stroke="#55575C" stroke-width="1.2"/>
      <rect x="39" y="25" width="50" height="21" rx="4.5" fill="#5A5A5E"/>
      <path d="M41 26.5h46" stroke="rgba(0,0,0,0.28)" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="47" cy="60.5" r="6.8" fill="rgba(0,0,0,0.34)"/>
      <circle cx="64" cy="60.5" r="6.8" fill="rgba(0,0,0,0.34)"/>
      <circle cx="81" cy="60.5" r="6.8" fill="rgba(0,0,0,0.34)"/>
      <circle cx="47" cy="77.5" r="6.8" fill="rgba(0,0,0,0.34)"/>
      <circle cx="64" cy="77.5" r="6.8" fill="rgba(0,0,0,0.34)"/>
      <circle cx="81" cy="77.5" r="6.8" fill="rgba(0,0,0,0.34)"/>
      <rect x="40.2" y="87.7" width="30.6" height="13.6" rx="6.8" fill="rgba(0,0,0,0.34)"/>
      <circle cx="81" cy="94.5" r="6.8" fill="rgba(0,0,0,0.34)"/>
      <circle cx="47" cy="59" r="6.8" fill="url(#c3d-white)"/>
      <circle cx="64" cy="59" r="6.8" fill="url(#c3d-white)"/>
      <circle cx="81" cy="59" r="6.8" fill="url(#c3d-orange)"/>
      <circle cx="47" cy="76" r="6.8" fill="url(#c3d-white)"/>
      <circle cx="64" cy="76" r="6.8" fill="url(#c3d-white)"/>
      <circle cx="81" cy="76" r="6.8" fill="url(#c3d-orange)"/>
      <rect x="40.2" y="86.2" width="30.6" height="13.6" rx="6.8" fill="url(#c3d-white)"/>
      <circle cx="81" cy="93" r="6.8" fill="url(#c3d-orange)"/>`,
  },
  {
    id: 'calc-flat',
    label: 'FLAT MONO',
    subtitle: 'Clean vector',
    androidAlias: '.LauncherCalcFlat',
    androidSlug: 'calc_flat',
    bgColor: '#DCDCDC',
    fgScale: 0.78,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#DCDCDC"/>',
    fgLayer: `<rect x="33" y="20" width="62" height="88" rx="11" fill="#1C1C1C"/>
      <rect x="40" y="27" width="48" height="19" rx="4" fill="#525252"/>
      <circle cx="47" cy="59" r="6.5" fill="#DCDCDC"/>
      <circle cx="64" cy="59" r="6.5" fill="#DCDCDC"/>
      <circle cx="81" cy="59" r="6.5" fill="#FF9200"/>
      <circle cx="47" cy="75.5" r="6.5" fill="#DCDCDC"/>
      <circle cx="64" cy="75.5" r="6.5" fill="#DCDCDC"/>
      <circle cx="81" cy="75.5" r="6.5" fill="#FF9200"/>
      <rect x="40.5" y="85.5" width="30" height="13" rx="6.5" fill="#DCDCDC"/>
      <circle cx="81" cy="92" r="6.5" fill="#FF9200"/>`,
    squircleStroke: '#9A9A9A',
  },
  {
    id: 'calc-dark',
    label: 'DARK SILVER',
    subtitle: 'Silver body',
    androidAlias: '.LauncherCalcDark',
    androidSlug: 'calc_dark',
    bgColor: '#1E1E20',
    fgScale: 0.74,
    defs: `<linearGradient id="cdk-tile" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#29292B"/>
        <stop offset="100%" stop-color="#131315"/>
      </linearGradient>`,
    bgLayer: '<rect width="128" height="128" fill="url(#cdk-tile)"/>',
    fgLayer: `<rect x="31" y="16" width="66" height="96" rx="14" fill="#D5D5D7"/>
      <rect x="39" y="24" width="50" height="22" rx="5" fill="#434345"/>
      <circle cx="46.5" cy="59" r="6.6" fill="#464648"/>
      <circle cx="64" cy="59" r="6.6" fill="#464648"/>
      <circle cx="81.5" cy="59" r="6.6" fill="#FF9500"/>
      <circle cx="46.5" cy="76.5" r="6.6" fill="#464648"/>
      <circle cx="64" cy="76.5" r="6.6" fill="#464648"/>
      <circle cx="81.5" cy="76.5" r="6.6" fill="#FF9500"/>
      <circle cx="46.5" cy="94" r="6.6" fill="#464648"/>
      <circle cx="64" cy="94" r="6.6" fill="#464648"/>
      <circle cx="81.5" cy="94" r="6.6" fill="#FF9500"/>`,
  },
  {
    id: 'calc-cyan',
    label: 'CYAN SLATE',
    subtitle: 'Aqua display',
    androidAlias: '.LauncherCalcCyan',
    androidSlug: 'calc_cyan',
    bgColor: '#F5F7FA',
    fgScale: 0.72,
    defs: `<linearGradient id="ccy-scr" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#5CE8FF"/>
        <stop offset="100%" stop-color="#22B4F5"/>
      </linearGradient>`,
    bgLayer: '<rect width="128" height="128" fill="#F5F7FA"/>',
    fgLayer: `<rect x="27" y="14" width="74" height="100" rx="10" fill="#7B828C"/>
      <rect x="36" y="23" width="56" height="18" rx="4" fill="url(#ccy-scr)"/>
      <rect x="36" y="48" width="16" height="16" rx="3.5" fill="#CFD8E3"/>
      <rect x="56" y="48" width="16" height="16" rx="3.5" fill="#CFD8E3"/>
      <rect x="76" y="48" width="16" height="16" rx="3.5" fill="#CFD8E3"/>
      <rect x="36" y="69" width="16" height="16" rx="3.5" fill="#CFD8E3"/>
      <rect x="56" y="69" width="16" height="16" rx="3.5" fill="#CFD8E3"/>
      <rect x="36" y="90" width="16" height="16" rx="3.5" fill="#CFD8E3"/>
      <rect x="56" y="90" width="16" height="16" rx="3.5" fill="#CFD8E3"/>
      <rect x="76" y="69" width="16" height="37" rx="3.5" fill="#0B3E7B"/>`,
    squircleStroke: '#DCE2EC',
  },
  {
    id: 'classic',
    label: 'EQUALS',
    subtitle: 'Bold amber',
    androidAlias: '.LauncherClassic',
    androidSlug: 'classic',
    bgColor: '#181818',
    fgScale: 0.72,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#181818"/>',
    fgLayer: `<rect x="26" y="34" width="76" height="24" rx="6" fill="#FFB300"/>
      <rect x="26" y="70" width="76" height="24" rx="6" fill="#FFB300"/>`,
  },
  {
    id: 'keypad',
    label: 'KEYPAD',
    subtitle: '9-dot matrix',
    androidAlias: '.LauncherKeypad',
    androidSlug: 'keypad',
    bgColor: '#181818',
    fgScale: 0.72,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#181818"/>',
    fgLayer: `<rect x="26" y="26" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="54" y="26" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="82" y="26" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="26" y="54" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="54" y="54" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="82" y="54" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="26" y="82" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="54" y="82" width="20" height="20" rx="5" fill="#FFB300"/>
      <rect x="82" y="82" width="20" height="20" rx="5" fill="#D93829"/>`,
  },
  {
    id: 'plus',
    label: 'PLUS',
    subtitle: 'Marigold block',
    androidAlias: '.LauncherPlus',
    androidSlug: 'plus',
    bgColor: '#FFB300',
    fgScale: 0.72,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#FFB300"/>',
    fgLayer: `<rect x="54" y="28" width="20" height="72" rx="6" fill="#181818"/>
      <rect x="28" y="54" width="72" height="20" rx="6" fill="#181818"/>`,
  },
  {
    id: 'plus-minus',
    label: 'SIGN',
    subtitle: 'Paper ink',
    androidAlias: '.LauncherPlusMinus',
    androidSlug: 'plus_minus',
    bgColor: '#F5F1E8',
    fgScale: 0.74,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#F5F1E8"/>',
    fgLayer: `<path d="M64 26v32M48 42h32" stroke="#1A1917" stroke-width="11" stroke-linecap="round"/>
      <path d="M44 88h40" stroke="#D93829" stroke-width="11" stroke-linecap="round"/>`,
    squircleStroke: 'rgba(26,25,23,0.16)',
  },
  {
    id: 'percent',
    label: 'PERCENT',
    subtitle: 'Ratio dial',
    androidAlias: '.LauncherPercent',
    androidSlug: 'percent',
    bgColor: '#181818',
    fgScale: 0.72,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#181818"/>',
    fgLayer: `<circle cx="64" cy="64" r="42" fill="none" stroke="#FFFFFF" stroke-width="7"/>
      <circle cx="48" cy="48" r="7" fill="#FFB300"/>
      <circle cx="80" cy="80" r="7" fill="#D93829"/>
      <path d="M46 82L82 46" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>`,
  },
  {
    id: 'root',
    label: 'RADICAL',
    subtitle: 'Square root',
    androidAlias: '.LauncherRoot',
    androidSlug: 'root',
    bgColor: '#FFB300',
    fgScale: 0.74,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#FFB300"/>',
    fgLayer: `<path d="M26 70l14 26 20-58h42" fill="none" stroke="#181818" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: 'ruler',
    label: 'RULER',
    subtitle: 'Precision scale',
    androidAlias: '.LauncherRuler',
    androidSlug: 'ruler',
    bgColor: '#181818',
    fgScale: 0.72,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#181818"/>',
    fgLayer: `<g transform="rotate(-35 64 64)">
        <rect x="18" y="44" width="92" height="40" rx="8" fill="#FFB300"/>
        <rect x="34" y="44" width="6" height="16" fill="#181818"/>
        <rect x="52" y="44" width="6" height="22" fill="#181818"/>
        <rect x="70" y="44" width="6" height="16" fill="#181818"/>
        <rect x="88" y="44" width="6" height="22" fill="#181818"/>
      </g>`,
  },
  {
    id: 'duck-calc',
    label: 'DUCK ROOT',
    subtitle: 'Kawaii duck',
    androidAlias: '.LauncherDuckCalc',
    androidSlug: 'duck_calc',
    bgColor: '#FFFFFF',
    fgScale: 0.80,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#FFFFFF"/>',
    fgLayer: `<path d="M31 74v6a2 2 0 0 1-4 0v-6M41 75v6a2 2 0 0 1-4 0v-6" fill="#FFD278" stroke="#181615" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M23 48c0-9 7-15 14-15 6 0 11 4 12 10 3 3 6 9 5 16-2 10-10 16-21 16-11 0-17-6-17-14 0-5 3-10 7-13Z" fill="#FFFFFF" stroke="#181615" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M24 54c-4 3-4 11 1 14 4 3 10 1 11-2-5 0-8-4-7-9 0-2-2-4-5-3Z" fill="#181615"/>
      <circle cx="34" cy="40" r="2.6" fill="#181615"/>
      <path d="M44 43c10-6 27-11 43-12 5-.3 7 4 3 7-9 7-20 8-28 11-3 8-2 23 1 36 2 7-2 13-8 10-8-4-14-18-13-34 0-8 1-14 2-18Z" fill="#FFD278" stroke="#181615" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M68 47h7v-6c0-2 4-2 4 0v6h7c2 0 2 4 0 4h-7v7c0 2-4 2-4 0v-7h-7c-2 0-2-4 0-4Z" fill="#C88E56" stroke="#181615" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="85" y="54" width="21" height="5.5" rx="2.75" transform="rotate(-8 95 57)" fill="#E8DFD1" stroke="#181615" stroke-width="2.4"/>
      <path d="M67 70l5.5 5.5-5.5 5.5c-1.5 1.5 1 4 2.5 2.5l5.5-5.5 5.5 5.5c1.5 1.5 4-1 2.5-2.5L77.5 75.5l5.5-5.5c1.5-1.5-1-4-2.5-2.5L75 73l-5.5-5.5c-1.5-1.5-4 1-2.5 2.5Z" fill="#F8CDD3" stroke="#181615" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="87" y="74" width="18" height="4.8" rx="2.4" transform="rotate(-32 96 76)" fill="#FF9B3E" stroke="#181615" stroke-width="2.2"/>
      <circle cx="92" cy="68" r="2.7" fill="#FF9B3E" stroke="#181615" stroke-width="2.2"/>
      <circle cx="101" cy="83" r="2.7" fill="#FF9B3E" stroke="#181615" stroke-width="2.2"/>`,
    squircleStroke: '#E2E8F0',
  },
  {
    id: 'puppy-calc',
    label: 'SLEEPY PUP',
    subtitle: 'Pastel cloud',
    androidAlias: '.LauncherPuppyCalc',
    androidSlug: 'puppy_calc',
    bgColor: '#CDE0FF',
    fgScale: 0.80,
    defs: '',
    bgLayer: '<rect width="128" height="128" fill="#CDE0FF"/>',
    fgLayer: `<rect x="33" y="25" width="60" height="86" rx="10" fill="#FFFFFF" stroke="#9BB9ED" stroke-width="2"/>
      <rect x="41" y="33" width="44" height="17" rx="5" fill="#CDE0FF" stroke="#9BB9ED" stroke-width="1.6"/>
      <path d="M47 61h6v-6h5v6h6v5h-6v6h-5v-6h-6v-5Z" fill="#CDE0FF" stroke="#9BB9ED" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="66" y="61" width="19" height="5" rx="1.5" fill="#CDE0FF" stroke="#9BB9ED" stroke-width="1.4"/>
      <path d="M48 80l4-4 3.5 3.5L59 76l4 4-3.5 3.5L63 87l-4 4-3.5-3.5L52 91l-4-4 3.5-3.5L48 80Z" fill="#CDE0FF" stroke="#9BB9ED" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="66" y="81" width="19" height="5" rx="1.5" fill="#CDE0FF" stroke="#9BB9ED" stroke-width="1.4"/>
      <circle cx="75.5" cy="75.5" r="2.7" fill="#CDE0FF" stroke="#9BB9ED" stroke-width="1.4"/>
      <circle cx="75.5" cy="91.5" r="2.7" fill="#CDE0FF" stroke="#9BB9ED" stroke-width="1.4"/>
      <path d="M101 73c-6-5-16-2-16 6 0 7 9 13 16 19 7-6 16-12 16-19 0-8-10-11-16-6Z" fill="#A6C7FF"/>
      <path d="M58 29c-2-5 1-14 10-16 7-2 13 2 15 8 4 0 8 3 8 7 0 3-2 5-5 5H61c-2 0-3-2-3-4Z" fill="#FFFFFF" stroke="#9B7456" stroke-width="2" stroke-linejoin="round"/>
      <path d="M62 20c-6 2-8 9-4 13 4 3 11 0 11-5" fill="#FFFFFF" stroke="#9B7456" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M77 16c6 1 9 8 5 12" fill="#FFFFFF" stroke="#9B7456" stroke-width="2" stroke-linecap="round"/>
      <path d="M84 22c3-2 6 0 5 3-1 3-4 3-5 1" fill="none" stroke="#9B7456" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M69 25c1.5 1.2 3.5 1.2 5 0" fill="none" stroke="#7AA9EE" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="67.5" cy="27.8" rx="2.1" ry="1.2" fill="#F9C5D1"/>`,
  },
];

export const APP_ICON_BY_ID = Object.fromEntries(
  APP_ICON_REGISTRY.map((entry) => [entry.id, entry]),
);

export function buildAppIconSvgMarkup(iconId, size = 512, mode = 'squircle') {
  const def = APP_ICON_BY_ID[iconId] || APP_ICON_BY_ID.operators;
  const defsBlock = def.defs ? `<defs>${def.defs}</defs>` : '';

  if (mode === 'background') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">${defsBlock}${def.bgLayer}</svg>`;
  }

  if (mode === 'foreground') {
    const sc = def.fgScale || 0.74;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">${defsBlock}<g transform="translate(64,64) scale(${sc}) translate(-64,-64)">${def.fgLayer}</g></svg>`;
  }

  if (mode === 'maskable') {
    const sc = def.fgScale || 0.74;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">${defsBlock}${def.bgLayer}<g transform="translate(64,64) scale(${sc}) translate(-64,-64)">${def.fgLayer}</g></svg>`;
  }

  const clipId = `sq-${def.androidSlug}`;
  const strokeOverlay = def.squircleStroke
    ? `<rect x="1.5" y="1.5" width="125" height="125" rx="27" fill="none" stroke="${def.squircleStroke}" stroke-width="2"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128"><defs><clipPath id="${clipId}"><rect width="128" height="128" rx="28"/></clipPath>${def.defs || ''}</defs><g clip-path="url(#${clipId})">${def.bgLayer}${def.fgLayer}</g>${strokeOverlay}</svg>`;
}
