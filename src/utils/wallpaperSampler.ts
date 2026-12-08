import { extractSeedFromRgbaPixels, normalizeHex, rgbToHex } from '../logic/wallpaperTheme';

export interface DeviceWallpaperResult {
  seedHex: string;
  source: 'android-material-you' | 'android-wallpaper-colors' | 'os-accent' | 'fallback';
  label: string;
}

interface NativeWallpaperBridge {
  getWallpaperPaletteJson?: () => string;
  getWallpaperAccentColor?: () => string;
}

declare global {
  interface Window {
    EssentialWallpaper?: NativeWallpaperBridge;
  }
}

function parseRgbCssToHex(cssColor: string): string | null {
  const match = cssColor.match(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const hex = rgbToHex(r, g, b);
  if (hex === '#000000' || hex === '#FFFFFF' || hex === '#0000FF') {
    return null;
  }
  return hex;
}

/**
 * Probes the device/OS wallpaper color via Android Material You bridge or CSS AccentColor.
 */
export function readDeviceWallpaperSeed(): DeviceWallpaperResult {
  if (typeof window !== 'undefined') {
    const win = window as Window & {
      Android?: NativeWallpaperBridge;
      AndroidInterface?: NativeWallpaperBridge;
    };
    const bridges = [win.EssentialWallpaper, win.Android, win.AndroidInterface];
    for (const bridge of bridges) {
      if (!bridge) continue;
      try {
        if (bridge.getWallpaperPaletteJson) {
          const raw = bridge.getWallpaperPaletteJson();
          if (raw) {
            const parsed = JSON.parse(raw) as {
              accentHex?: string;
              seedHex?: string;
              source?: string;
            };
            const hex = parsed.accentHex || parsed.seedHex;
            if (hex) {
              return {
                seedHex: normalizeHex(hex),
                source:
                  parsed.source === 'android-material-you'
                    ? 'android-material-you'
                    : 'android-wallpaper-colors',
                label: 'Device Wallpaper',
              };
            }
          }
        }
        if (bridge.getWallpaperAccentColor) {
          const hex = bridge.getWallpaperAccentColor();
          if (hex) {
            return {
              seedHex: normalizeHex(hex),
              source: 'android-material-you',
              label: 'Device Wallpaper',
            };
          }
        }
      } catch {
        // Ignore bridge parse failures
      }
    }
  }

  if (typeof document !== 'undefined' && document.body) {
    try {
      const probe = document.createElement('span');
      probe.style.color = 'AccentColor';
      probe.style.position = 'absolute';
      probe.style.opacity = '0';
      probe.style.pointerEvents = 'none';
      document.body.appendChild(probe);
      const computed = window.getComputedStyle(probe).color;
      document.body.removeChild(probe);
      const osHex = parseRgbCssToHex(computed);
      if (osHex) {
        return {
          seedHex: osHex,
          source: 'os-accent',
          label: 'System Accent',
        };
      }
    } catch {
      // Ignore computed-style errors
    }
  }

  return {
    seedHex: '#2F6FED',
    source: 'fallback',
    label: 'Default Dynamic',
  };
}

export function readSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

export async function extractWallpaperSeedFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve('#2F6FED');
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const imgData = ctx.getImageData(0, 0, size, size).data;
        const seedHex = extractSeedFromRgbaPixels(imgData);
        URL.revokeObjectURL(objectUrl);
        resolve(seedHex);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load wallpaper image'));
    };
    img.src = objectUrl;
  });
}
