/**
 * Fullscreen & Android APK / TWA / WebView Immersive Sticky Bar Control.
 * Hides status bar and bottom system navigation bar until the user swipes from the edge/bottom.
 */

interface ImmersiveWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      StatusBar?: {
        hide?: () => Promise<void> | void;
        show?: () => Promise<void> | void;
        setOverlaysWebView?: (opts: { overlay: boolean }) => Promise<void> | void;
      };
      NavigationBar?: {
        hide?: () => Promise<void> | void;
        show?: () => Promise<void> | void;
      };
    };
  };
  Android?: {
    enterFullscreen?: () => void;
    exitFullscreen?: () => void;
    hideSystemUI?: () => void;
    showSystemUI?: () => void;
  };
  AndroidInterface?: {
    hideSystemUI?: () => void;
    showSystemUI?: () => void;
    setFullscreen?: (enabled: boolean) => void;
  };
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

export function isTopLevelWindow(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

export function isMobileOrApkContext(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as ImmersiveWindow;
  const ua = (navigator.userAgent || '').toLowerCase();
  const isAndroidOrMobile = /android|iphone|ipad|ipod|mobile/.test(ua);
  const isWebView = /; wv\)/.test(ua) || !!w.Android || !!w.AndroidInterface;
  const isNative = Boolean(w.Capacitor?.isNativePlatform?.());
  const isDisplayStandalone =
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;

  return isAndroidOrMobile || isWebView || isNative || isDisplayStandalone;
}

export function isDocumentFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function applyNativeSystemBarVisibility(hide: boolean): void {
  if (typeof window === 'undefined') return;
  const w = window as ImmersiveWindow;

  try {
    const statusBar = w.Capacitor?.Plugins?.StatusBar;
    if (statusBar) {
      void statusBar.setOverlaysWebView?.({ overlay: true });
      if (hide) {
        void statusBar.hide?.();
      } else {
        void statusBar.show?.();
      }
    }
    const navBar = w.Capacitor?.Plugins?.NavigationBar;
    if (navBar) {
      if (hide) {
        void navBar.hide?.();
      } else {
        void navBar.show?.();
      }
    }
    if (hide) {
      w.Android?.hideSystemUI?.();
      w.Android?.enterFullscreen?.();
      w.AndroidInterface?.hideSystemUI?.();
      w.AndroidInterface?.setFullscreen?.(true);
    } else {
      w.Android?.showSystemUI?.();
      w.Android?.exitFullscreen?.();
      w.AndroidInterface?.showSystemUI?.();
      w.AndroidInterface?.setFullscreen?.(false);
    }
  } catch {
    // Ignore native bridge invocation failures
  }
}

export async function enterImmersiveFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;

  applyNativeSystemBarVisibility(true);

  if (isDocumentFullscreen()) {
    return true;
  }

  const el = document.documentElement as FullscreenElement;
  try {
    if (typeof el.requestFullscreen === 'function') {
      await el.requestFullscreen({ navigationUI: 'hide' });
      try {
        const orientation = screen.orientation as unknown as {
          lock?: (mode: string) => Promise<void>;
        };
        await orientation?.lock?.('portrait');
      } catch {
        // Orientation lock optional
      }
      return true;
    }
    if (typeof el.webkitRequestFullscreen === 'function') {
      await el.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Expected when blocked without active user gesture or inside restricted sandbox
  }
  return false;
}

export async function exitImmersiveFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  applyNativeSystemBarVisibility(false);

  const doc = document as FullscreenDocument;
  try {
    if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit errors
  }
}
