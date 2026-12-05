import { AppIconId, SkinTheme } from '../types/calculator';
import { buildWebAppManifest, generateAppIconSvg } from '../logic/themeEffects';

let currentManifestBlobUrl: string | null = null;
const pngIconCache = new Map<string, string>();

function upsertHeadLink(rel: string, attrs: Record<string, string>): HTMLLinkElement {
  let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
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

async function renderSvgToPngDataUrl(svgDataUrl: string, size: number): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  const cacheKey = `${svgDataUrl}:${size}`;
  const cached = pngIconCache.get(cacheKey);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const pngUrl = canvas.toDataURL('image/png');
        pngIconCache.set(cacheKey, pngUrl);
        resolve(pngUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = svgDataUrl;
  });
}

/**
 * Dynamically updates the live browser favicon, iOS apple-touch-icon,
 * theme-color meta tag, and Web App Manifest (with Quick Tile shortcut).
 */
export async function syncAppIconAndManifest(
  appIcon: AppIconId,
  skin: SkinTheme,
): Promise<{ svgUrl: string }> {
  const svg = generateAppIconSvg(appIcon, 512);
  const svgUrl = svgToDataUrl(svg);

  if (typeof document === 'undefined') {
    return { svgUrl };
  }

  // Immediate synchronous update for favicon & theme-color
  upsertHeadLink('icon', { type: 'image/svg+xml', href: svgUrl });
  upsertMeta('theme-color', skin.canvasBg);
  upsertMeta('apple-mobile-web-app-title', 'EssentialCalc');

  // Generate real PNG icons for iOS & Android PWA manifests
  const [png180, png192, png512] = await Promise.all([
    renderSvgToPngDataUrl(svgUrl, 180),
    renderSvgToPngDataUrl(svgUrl, 192),
    renderSvgToPngDataUrl(svgUrl, 512),
  ]);

  if (png180) {
    upsertHeadLink('apple-touch-icon', { sizes: '180x180', href: png180 });
  } else {
    upsertHeadLink('apple-touch-icon', { href: svgUrl });
  }

  // Update dynamic Web App Manifest Blob URL
  try {
    const baseUrl =
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
    const absStartBase =
      typeof window !== 'undefined'
        ? new URL(baseUrl, window.location.origin).href
        : baseUrl;
    const manifestObj = buildWebAppManifest({
      baseUrl: absStartBase,
      skin,
      appIcon,
      svgUrl,
      png192Url: png192 ?? undefined,
      png512Url: png512 ?? undefined,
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

  return { svgUrl };
}

export function getQuickTileLaunchUrl(): string {
  if (typeof window === 'undefined') return '?quick=1';
  const url = new URL(window.location.href);
  url.searchParams.set('quick', '1');
  return url.toString();
}
