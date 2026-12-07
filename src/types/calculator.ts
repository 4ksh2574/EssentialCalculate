export type SkinId =
  | 'marigold'
  | 'newsprint'
  | 'charcoal'
  | 'blueprint'
  | 'vice6'
  | 'mirage'
  | 'reckoning'
  | 'matcha'
  | 'frost'
  | 'velvet';

export type MaterialId = 'default' | 'chrome' | 'glass' | 'wood' | 'neon' | 'mechanical';

export type SoundProfile =
  | 'pop'
  | 'mellow'
  | 'typewriter'
  | 'vice6'
  | 'reckoning'
  | 'mirage'
  | 'chrome'
  | 'glass'
  | 'wood'
  | 'neon'
  | 'mechanical';

export type AppIconId =
  | 'classic'
  | 'keypad'
  | 'plus'
  | 'operators'
  | 'plus-minus'
  | 'percent'
  | 'root'
  | 'ruler';

export type AngleUnit = 'DEG' | 'RAD';

export type ConverterCategory =
  | 'CURRENCY'
  | 'LENGTH'
  | 'WEIGHT'
  | 'TEMP'
  | 'VOLUME'
  | 'AREA'
  | 'SPEED'
  | 'TIME'
  | 'DATA'
  | 'PRESSURE'
  | 'ENERGY';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

export interface ThemeWallpaperOption {
  id: string;
  label: string;
  src: string | null;
  objectPosition?: string;
}

export interface SettingsState {
  skin: SkinId;
  material: MaterialId;
  appIcon: AppIconId;
  legacyFont: boolean;
  launchAnimation: boolean;
  immersiveFullscreen: boolean;
  scientificAndConverter: boolean;
  livePreviewOnTop: boolean;
  showFractionOutput: boolean;
  soundEffects: boolean;
  soundVolume: number; // 0 to 100
  soundProfile: SoundProfile;
  hapticFeedback: boolean;
  hapticIntensity: number; // 0 to 100
  liteEffectsMode: boolean;
  angleUnit: AngleUnit;
  unlockedItems: string[];
  themeWallpapers?: Partial<Record<SkinId, string>>;
  autoCheckUpdates: boolean;
  githubRepo: string;
}

export interface TipsState {
  pasteTipDismissed: boolean;
  copyTipDismissed: boolean;
  editOperandTipDismissed: boolean;
}

export interface SkinTheme {
  id: SkinId;
  name: string;
  isDark: boolean;
  isBlueprint?: boolean;
  canvasBg: string;
  studioBg: string;
  sheetBg: string;
  cardBg: string;
  cardAltBg: string;
  divider: string;
  ink: string;
  inkMuted: string;
  inkZero: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  keyPressBg: string;
  shadowDot: string;
  sciDrawerBg: string;
  badgeOctagonBg: string;
  badgeOctagonNum: string;
  badgeOctagonDot: string;
  toggleOffBg: string;
  toastBg: string;
  toastText: string;
}

export interface UnitDef {
  id: string;
  name: string;
  code: string;
  symbol?: string;
  flag?: string;
  /** Factor to convert 1 unit -> base unit of category. Ignored for TEMP which uses custom formula. */
  toBase: number;
}

export interface CategoryConfig {
  id: ConverterCategory;
  label: string;
  defaultFrom: string;
  defaultTo: string;
  units: UnitDef[];
}
