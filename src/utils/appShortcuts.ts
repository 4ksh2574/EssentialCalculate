import { AppIconId, SkinTheme } from '../types/calculator';
import { APP_ICON_BY_ID } from '../data/appIconsRegistry';
import { buildWebAppManifest, generateAppIconSvg } from '../logic/themeEffects';

declare global {
  interface Window {
    EssentialLauncher?: {
      setLauncherIcon?: (iconId: string) => string | boolean | void;
      getLauncherIcon?: () => string;
    };
  }
}

let currentManifestBlobUrl: string | null = null;

function upsertHeadLink(rel: string, attrs: Record<string, string>, selectorSuffix = ''): HTMLLinkElement {
  const selector = `link[rel="${rel}"]${selectorSuffix}`;
  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

function upsertMeta(name: string, content: string): void {
  let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.name = name;
    document.head.appendChild(el);
  }
  el.content = content;
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getAppIconStaticPaths(appIcon: AppIconId, absStartBase: string) {
  const safeId: AppIconId = APP_ICON_BY_ID[appIcon] ? appIcon : 'operators';
  const resolveUrl = (rel: string) => {
    try {
      return new URL(rel, absStartBase).href;
    } catch {
      return rel;
    }
  };
  return {
    svg: resolveUrl(`icons/${safeId}.svg`),
    png180: resolveUrl(`icons/${safeId}-180.png`),
    png192: resolveUrl(`icons/${safeId}-192.png`),
    png512: resolveUrl(`icons/${safeId}-512.png`),
    maskable512: resolveUrl(`icons/${safeId}-maskable-512.png`),
  };
}

export function readNativeLauncherIcon(): AppIconId | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.EssentialLauncher?.getLauncherIcon?.();
    if (raw && raw in APP_ICON_BY_ID) {
      return raw as AppIconId;
    }
  } catch {
    // Ignore when running outside native container
  }
  return null;
}

export function applyNativeLauncherIcon(appIcon: AppIconId): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (readNativeLauncherIcon() === appIcon) {
      return false;
    }
    const bridge = window.EssentialLauncher;
    if (bridge?.setLauncherIcon) {
      const result = bridge.setLauncherIcon(appIcon);
      return result !== false && result !== 'error';
    }
  } catch {
    // Ignore when running outside native container
  }
  return false;
}

/**
 * Dynamically updates the live browser favicon, iOS apple-touch-icon,
 * theme-color meta tag, Web App Manifest, and native Android launcher alias.
 */
export async function syncAppIconAndManifest(
  appIcon: AppIconId,
  skin: SkinTheme,
): Promise<{ svgUrl: string; nativeSwitched: boolean }> {
  const safeIcon: AppIconId = APP_ICON_BY_ID[appIcon] ? appIcon : 'operators';
  const svg = generateAppIconSvg(safeIcon, 512);
  const svgUrl = svgToDataUrl(svg);

  if (typeof document === 'undefined') {
    return { svgUrl, nativeSwitched: false };
  }

  const baseUrl =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  const absStartBase =
    typeof window !== 'undefined'
      ? new URL(baseUrl, window.location.href).href
      : baseUrl;

  const staticPaths = getAppIconStaticPaths(safeIcon, absStartBase);

  upsertHeadLink('icon', { type: 'image/svg+xml', href: svgUrl }, '[type="image/svg+xml"]');
  upsertHeadLink('icon', { type: 'image/png', sizes: '192x192', href: staticPaths.png192 }, '[sizes="192x192"]');
  upsertMeta('theme-color', skin.canvasBg);
  upsertMeta('apple-mobile-web-app-title', 'EssentialCalc');
  upsertHeadLink('apple-touch-icon', { sizes: '180x180', href: staticPaths.png180 });

  const nativeSwitched = applyNativeLauncherIcon(safeIcon);

  try {
    const manifestObj = buildWebAppManifest({
      baseUrl: absStartBase,
      skin,
      appIcon: safeIcon,
      svgUrl: staticPaths.svg,
      png192Url: staticPaths.png192,
      png512Url: staticPaths.png512,
      maskable512Url: staticPaths.maskable512,
    });

    const blob = new Blob([JSON.stringify(manifestObj)], {
      type: 'application/manifest+json',
    });
    const nextBlobUrl = URL.createObjectURL(blob);
    upsertHeadLink('manifest', { href: nextBlobUrl });
    if (currentManifestBlobUrl) {
      URL.revokeObjectURL(currentManifestBlobUrl);
    }
    currentManifestBlobUrl = nextBlobUrl;
  } catch {
    // Ignore in restricted environments
  }

  return { svgUrl, nativeSwitched };
}

export function getQuickTileLaunchUrl(): string {
  if (typeof window === 'undefined') return '?quick=1';
  const url = new URL(window.location.href);
  url.searchParams.set('quick', '1');
  return url.toString();
}
