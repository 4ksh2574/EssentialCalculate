import { AppIconId } from '../types/calculator';

export interface AppIconRegistryEntry {
  id: AppIconId;
  label: string;
  subtitle: string;
  androidAlias: string;
  androidSlug: string;
  bgColor: string;
  fgScale: number;
  defs: string;
  bgLayer: string;
  fgLayer: string;
  squircleStroke?: string;
}

export declare const APP_ICON_REGISTRY: AppIconRegistryEntry[];
export declare const APP_ICON_BY_ID: Record<AppIconId, AppIconRegistryEntry>;
export declare function buildAppIconSvgMarkup(
  iconId: AppIconId,
  size?: number,
  mode?: 'squircle' | 'maskable' | 'background' | 'foreground',
): string;
