import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { LiquidGlassProvider, sweepFrom, sweepPage, warmSweep } from '@/components/liquid-glass';
import { ALL_SKINS, DEFAULT_THEME_WALLPAPERS } from './data/skins';
import { APP_ICON_BY_ID } from './data/appIconsRegistry';
import { buildDynaprintSkin } from './logic/wallpaperTheme';
import {
  extractWallpaperSeedFromFile,
  readDeviceWallpaperSeed,
  readSystemPrefersDark,
} from './utils/wallpaperSampler';
import {
  AppIconId,
  HistoryItem,
  SettingsState,
  SkinId,
  TipsState,
} from './types/calculator';
import {
  CalcState,
  INITIAL_CALC_STATE,
  evaluateEquals,
  evaluateTokens,
  getDisplayParts,
  inputBackspace,
  inputDigit,
  inputOperator,
  inputPercent,
  inputScientific,
  inputToggleSign,
  inputVariableOrConstant,
  selectExpressionToken,
} from './logic/calculator';
import {
  DetectiveBanner,
  DetectiveState,
  DetectiveTransitionResult,
  INITIAL_DETECTIVE_STATE,
  crackArchiveEditionLead,
  evaluateDetectiveKeypadAction,
  evaluateDetectiveSoundProfileAction,
  evaluateDetectiveTextAction,
  getActiveDetectiveLead,
  sanitizeDetectiveState,
} from './logic/detectiveCase';
import {
  KisiMiniEasterEggResult,
  KisiMiniScoldTracker,
  evaluateKisiMiniEasterEgg,
} from './logic/kisiMiniEasterEgg';
import { parseEssentialAiTrigger } from './logic/essentialAi';
import { evaluateTextExpression } from './logic/mathText';
import { playCalcSound, playDetectiveLeadSound, SoundKind, triggerHaptic } from './utils/sound';
import {
  ANSWER_SWEEP_COLORS,
  BLUEPRINT_ANSWER_SWEEP_COLORS,
  THEME_SWEEP_COLORS_TO_DARK,
  THEME_SWEEP_COLORS_TO_LIGHT,
  getMaterialSoundProfile,
  getSkinSoundProfile,
  parseLaunchMode,
  resolveEffectiveColorMode,
  resolveToggleColorModePatch,
} from './logic/themeEffects';
import { SPRING_SCREEN } from './logic/motionPhysics';
import { readNativeLauncherIcon, syncAppIconAndManifest } from './utils/appShortcuts';
import {
  applyNativeSystemBarVisibility,
  enterImmersiveFullscreen,
  exitImmersiveFullscreen,
  isMobileOrApkContext,
  isTopLevelWindow,
} from './utils/fullscreen';
import { CalculatorView } from './components/CalculatorView';
import { SciDrawerTab } from './components/ExpressionInputBar';
import { ConverterView } from './components/ConverterView';
import { DetectiveCaseModal, DetectiveUnlockOverlay } from './components/DetectiveCaseModal';
import { DunesdayModalView, DunesdayShowcaseModal } from './components/DunesdayShowcaseModal';
import { ThemeLaunchSplash } from './components/ReckoningAndMirageScenes';
import { HistorySheet } from './components/HistorySheet';
import { SettingsSheet } from './components/SettingsSheet';
import { SkinStoreView } from './components/SkinStoreView';
import { QuickTileOverlay } from './components/WidgetsAndRateModals';
import { UpdateNotifierModal } from './components/UpdateNotifierModal';
import { ExportCardModal } from './components/ExportCardModal';
import { CreatorEasterEggModal } from './components/CreatorEasterEggModal';
import { EssentialAiModal } from './components/EssentialAiModal';
import { AcademicExportPayload } from './utils/exportCard';
import {
  UpdateCheckResult,
  UpdateReleaseInfo,
  checkForAppUpdate,
  triggerDirectDownload,
} from './logic/updates';

const STORAGE_SETTINGS_KEY = 'essential_calc_settings_v4';
const PREV_V3_SETTINGS_KEY = 'essential_calc_settings_v3';
const PREV_SETTINGS_KEY = 'essential_calc_settings_v2';
const LEGACY_SETTINGS_KEY = 'essential_calc_settings_v1';
const STORAGE_HISTORY_KEY = 'essential_calc_history_v1';
const STORAGE_TIPS_KEY = 'essential_calc_tips_v1';
const STORAGE_DETECTIVE_KEY = 'essential_calc_detective_v1';

const STORAGE_UPDATE_LAST_CHECK_KEY = 'essential_calc_last_update_check_v1';
const AUTO_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.2';
const DEFAULT_GITHUB_REPO =
  typeof __GITHUB_REPOSITORY__ !== 'undefined' && __GITHUB_REPOSITORY__.trim()
    ? __GITHUB_REPOSITORY__.trim()
    : '4ksh2574/EssentialCalculate';

const DEFAULT_SETTINGS: SettingsState = {
  skin: 'dynaprint',
  material: 'default',
  appIcon: 'operators',
  legacyFont: false,
  launchAnimation: true,
  immersiveFullscreen: true,
  scientificAndConverter: true,
  livePreviewOnTop: true,
  showFractionOutput: true,
  soundEffects: true,
  soundVolume: 50,
  soundProfile: 'pop',
  hapticFeedback: true,
  hapticIntensity: 100,
  liteEffectsMode: false,
  liquidGlass: true,
  angleUnit: 'DEG',
  unlockedItems: [],
  themeWallpapers: { ...DEFAULT_THEME_WALLPAPERS },
  syncSystemColorMode: true,
  autoCheckUpdates: true,
  githubRepo: DEFAULT_GITHUB_REPO,
};

const SEED_HISTORY: HistoryItem[] = [
  { id: 'seed-1', expression: '38.6 ÷ 2', result: '19.3', timestamp: 1731120000000 },
  { id: 'seed-2', expression: '6 + 6', result: '12', timestamp: 1731119000000 },
  { id: 'seed-3', expression: 'e', result: '2.71828182845905', timestamp: 1731118000000 },
  { id: 'seed-4', expression: 'π', result: '3.14159265358979', timestamp: 1731117000000 },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialLaunchMode =
    typeof window !== 'undefined' ? parseLaunchMode(window.location.search) : null;

  const [detective, setDetective] = useState<DetectiveState>(() =>
    sanitizeDetectiveState(loadJson(STORAGE_DETECTIVE_KEY, INITIAL_DETECTIVE_STATE)),
  );

  const [settings, setSettings] = useState<SettingsState>(() => {
    const initialDetective = sanitizeDetectiveState(
      loadJson(STORAGE_DETECTIVE_KEY, INITIAL_DETECTIVE_STATE),
    );
    const v4 = loadJson<Partial<SettingsState> | null>(STORAGE_SETTINGS_KEY, null);
    let merged: SettingsState;
    if (v4) {
      merged = { ...DEFAULT_SETTINGS, ...v4 };
    } else {
      const v3 = loadJson<Partial<SettingsState> | null>(PREV_V3_SETTINGS_KEY, null);
      const v2 = v3 ?? loadJson<Partial<SettingsState> | null>(PREV_SETTINGS_KEY, null);
      const base = v2 ?? loadJson<Partial<SettingsState>>(LEGACY_SETTINGS_KEY, {});
      merged = {
        ...DEFAULT_SETTINGS,
        ...base,
        skin: base.skin === 'newsprint' || !base.skin ? 'dynaprint' : base.skin,
        syncSystemColorMode: true,
      };
    }
    const nativeLauncherIcon = readNativeLauncherIcon();
    if (nativeLauncherIcon) {
      merged.appIcon = nativeLauncherIcon;
    }
    if (initialLaunchMode?.skinOverride) {
      merged.skin = initialLaunchMode.skinOverride;
    }
    if (!initialDetective.newsprintUnlocked) {
      if (merged.skin === 'newsprint') {
        merged.skin = 'dynaprint';
      }
      merged.unlockedItems = (merged.unlockedItems ?? []).filter((id) => id !== 'newsprint');
    }
    if (!merged.githubRepo?.trim()) {
      merged.githubRepo = DEFAULT_GITHUB_REPO;
    }
    merged.themeWallpapers = {
      ...DEFAULT_THEME_WALLPAPERS,
      ...(merged.themeWallpapers ?? {}),
    };
    const validSoundProfiles = new Set(['pop', 'mellow', 'typewriter', 'vice6', 'reckoning', 'mirage']);
    merged.material = 'default';
    if (!validSoundProfiles.has(merged.soundProfile)) {
      merged.soundProfile = 'pop';
    }
    return merged;
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (raw === null) return SEED_HISTORY;
      return JSON.parse(raw) as HistoryItem[];
    } catch {
      return SEED_HISTORY;
    }
  });

  const [tips, setTips] = useState<TipsState>(() => ({
    pasteTipDismissed: false,
    copyTipDismissed: false,
    editOperandTipDismissed: false,
    ...loadJson<Partial<TipsState>>(STORAGE_TIPS_KEY, {}),
  }));

  const [calcState, setCalcState] = useState<CalcState>(INITIAL_CALC_STATE);
  const [evaluateTick, setEvaluateTick] = useState(0);
  const [clearTick, setClearTick] = useState(0);
  const [replaceTick, setReplaceTick] = useState(0);
  const [activeScreen, setActiveScreen] = useState<'calculator' | 'converter' | 'store'>(
    initialLaunchMode?.initialScreen ?? 'calculator',
  );
  const [sciOpen, setSciOpen] = useState(false);
  const [sciTab, setSciTab] = useState<SciDrawerTab>('sci');
  const [varsOpen, setVarsOpen] = useState(false);
  const [solveTargetVar, setSolveTargetVar] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quickTileOverlayOpen, setQuickTileOverlayOpen] = useState(
    initialLaunchMode?.quickTile ?? false,
  );
  const [dunesdayOpen, setDunesdayOpen] = useState(false);
  const [dunesdayView, setDunesdayView] = useState<DunesdayModalView>('hub');
  const [previewSkinId, setPreviewSkinId] = useState<'reckoning' | 'mirage' | 'vice6' | null>(null);
  const [previewWallpaperId, setPreviewWallpaperId] = useState<string | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [lastUpdateResult, setLastUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [availableRelease, setAvailableRelease] = useState<UpdateReleaseInfo | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [easterEggOpen, setEasterEggOpen] = useState(false);
  const [essentialAiOpen, setEssentialAiOpen] = useState(false);
  const [pendingEssentialAiPrompt, setPendingEssentialAiPrompt] = useState<string | null>(null);
  const [caseFileOpen, setCaseFileOpen] = useState(false);
  const [detectiveBanner, setDetectiveBanner] = useState<DetectiveBanner | null>(null);
  const [detectivePill, setDetectivePill] = useState<string | null>(null);
  const [detectiveUnlockActive, setDetectiveUnlockActive] = useState(false);
  const [kisiMiniResult, setKisiMiniResult] = useState<KisiMiniEasterEggResult | null>(null);
  const kisiMiniTrackerRef = useRef<KisiMiniScoldTracker | null>(null);
  if (!kisiMiniTrackerRef.current) {
    kisiMiniTrackerRef.current = new KisiMiniScoldTracker();
  }
  const [textExpr, setTextExpr] = useState('');
  const [textCommitted, setTextCommitted] = useState(false);
  const [savedVariables, setSavedVariables] = useState<Record<string, number>>({});
  const [activeTextAnswer, setActiveTextAnswer] = useState<string | null>(null);
  const [pendingTextAnswer, setPendingTextAnswer] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [clipboardCache, setClipboardCache] = useState<string>('175');

  const calcStateRef = useRef(calcState);
  calcStateRef.current = calcState;
  const detectiveRef = useRef(detective);
  detectiveRef.current = detective;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [showLaunchIntro, setShowLaunchIntro] = useState<boolean>(() => {
    if (initialLaunchMode?.autostart) {
      return false;
    }
    return settings.launchAnimation;
  });
  const [launchIntroFromOpaque, setLaunchIntroFromOpaque] = useState<boolean>(true);

  const toastTimerRef = useRef<number | null>(null);
  const detectivePillTimerRef = useRef<number | null>(null);
  const detectiveUnlockTimerRef = useRef<number | null>(null);
  const detectiveThemeSwitchTimerRef = useRef<number | null>(null);
  const [deviceWallpaper, setDeviceWallpaper] = useState(() => readDeviceWallpaperSeed());
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => readSystemPrefersDark());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const updateDark = () => setSystemPrefersDark(mq.matches);
    updateDark();
    mq.addEventListener?.('change', updateDark);
    return () => mq.removeEventListener?.('change', updateDark);
  }, []);

  useEffect(() => {
    const refreshWallpaper = () => {
      setDeviceWallpaper(readDeviceWallpaperSeed());
      setSystemPrefersDark(readSystemPrefersDark());
    };
    window.addEventListener('essential-wallpaper-changed', refreshWallpaper);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshWallpaper();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('essential-wallpaper-changed', refreshWallpaper);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const effectiveWallpaperSeed =
    settings.wallpaperColorSource === 'image' || settings.wallpaperColorSource === 'custom'
      ? settings.wallpaperSeedColor || deviceWallpaper.seedHex
      : deviceWallpaper.seedHex;

  const wallpaperSourceLabel =
    settings.wallpaperColorSource === 'image'
      ? 'Wallpaper Image'
      : settings.wallpaperColorSource === 'custom'
        ? 'Custom Color'
        : deviceWallpaper.label;

  const systemColorMode: 'light' | 'dark' = resolveEffectiveColorMode(
    settings.colorModeOverride,
    settings.syncSystemColorMode,
    systemPrefersDark,
  );

  const dynaprintSkin = useMemo(
    () => buildDynaprintSkin(effectiveWallpaperSeed, systemColorMode),
    [effectiveWallpaperSeed, systemColorMode],
  );

  const effectiveSkinId = previewSkinId ?? settings.skin;
  const skin =
    effectiveSkinId === 'dynaprint'
      ? dynaprintSkin
      : ALL_SKINS[effectiveSkinId] || dynaprintSkin;
  const skinRef = useRef(skin);
  skinRef.current = skin;
  const activeSoundProfile =
    previewSkinId === 'vice6'
      ? 'vice6'
      : previewSkinId === 'reckoning'
        ? 'reckoning'
        : previewSkinId === 'mirage'
          ? 'mirage'
          : settings.soundProfile;

  // Register lightweight service worker cleanly once
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const base =
        (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
      const swUrl = `${base.endsWith('/') ? base : `${base}/`}sw.js`;
      navigator.serviceWorker.register(swUrl).catch(() => {
        // Ignore in restricted iframe/sandbox contexts
      });
    }
  }, []);

  // Idle-warm WebGL wave shaders after initial launch splash finishes so boot frames never stutter
  useEffect(() => {
    if (settingsRef.current.liteEffectsMode) return;
    let stopWarm: (() => void) | undefined;
    const t = window.setTimeout(() => {
      const eqBtn = document.querySelector('[data-testid="keypad-equals-btn"]') ?? undefined;
      stopWarm = warmSweep(eqBtn, 'center');
    }, 950);
    return () => {
      window.clearTimeout(t);
      stopWarm?.();
    };
  }, []);

  // Dynamically sync Favicon, iOS Apple Touch Icon, theme-color, and Manifest outside active sweep transitions
  useEffect(() => {
    let cancelled = false;
    let innerTimer: number | undefined;
    const runSync = () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-sweep')) {
        innerTimer = window.setTimeout(runSync, 240);
        return;
      }
      void syncAppIconAndManifest(settings.appIcon, skinRef.current);
    };
    const timer = window.setTimeout(runSync, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (innerTimer !== undefined) window.clearTimeout(innerTimer);
    };
  }, [settings.appIcon, settings.skin, systemColorMode, settings.wallpaperSeedColor]);

  // Keep root document background and theme attribute synced so edge-to-edge bars & controls match
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = skin.canvasBg;
      document.body.style.backgroundColor = skin.canvasBg;
      document.documentElement.setAttribute('data-theme', skin.isDark ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', skin.isDark);
    }
  }, [skin.canvasBg, skin.isDark]);

  // Sticky-immersive fullscreen on mobile/Android APKs: hides status & nav bars until swiped from bottom
  useEffect(() => {
    if (typeof window === 'undefined') return;
    applyNativeSystemBarVisibility(settings.immersiveFullscreen);
    if (!settings.immersiveFullscreen) return;
    if (!isTopLevelWindow() || !isMobileOrApkContext()) return;

    const triggerImmersive = () => {
      void enterImmersiveFullscreen();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        applyNativeSystemBarVisibility(true);
      }
    };

    window.addEventListener('pointerdown', triggerImmersive, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', triggerImmersive);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [settings.immersiveFullscreen]);

  // Persist settings, history, and tips
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TIPS_KEY, JSON.stringify(tips));
    } catch {
      // Ignore
    }
  }, [tips]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DETECTIVE_KEY, JSON.stringify(detective));
    } catch {
      // Ignore
    }
  }, [detective]);

  useEffect(() => {
    return () => {
      if (detectivePillTimerRef.current) window.clearTimeout(detectivePillTimerRef.current);
      if (detectiveUnlockTimerRef.current) window.clearTimeout(detectiveUnlockTimerRef.current);
      if (detectiveThemeSwitchTimerRef.current) window.clearTimeout(detectiveThemeSwitchTimerRef.current);
    };
  }, []);

  // Dismiss launch intro automatically
  useEffect(() => {
    if (!showLaunchIntro) return;
    const delayMs = launchIntroFromOpaque ? 890 : 930;
    const t = window.setTimeout(() => setShowLaunchIntro(false), delayMs);
    return () => window.clearTimeout(t);
  }, [showLaunchIntro, launchIntroFromOpaque]);

  // Collapse scientific drawer if disabled in settings
  useEffect(() => {
    if (!settings.scientificAndConverter) {
      setSciOpen(false);
      if (activeScreen === 'converter') {
        setActiveScreen('calculator');
      }
    }
  }, [settings.scientificAndConverter, activeScreen]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const feedback = useCallback(
    (kind: SoundKind = 'digit') => {
      playCalcSound(settings.soundEffects, settings.soundVolume, activeSoundProfile, kind);
      triggerHaptic(settings.hapticFeedback, settings.hapticIntensity, kind === 'secret');
    },
    [
      settings.soundEffects,
      settings.soundVolume,
      activeSoundProfile,
      settings.hapticFeedback,
      settings.hapticIntensity,
    ],
  );

  const runUpdateCheck = useCallback(
    async (manual: boolean) => {
      setUpdateChecking(true);
      const result = await checkForAppUpdate({
        currentVersion: APP_VERSION,
        repoInput: DEFAULT_GITHUB_REPO,
      });
      setUpdateChecking(false);
      setLastUpdateResult(result);

      try {
        localStorage.setItem(STORAGE_UPDATE_LAST_CHECK_KEY, String(result.checkedAt));
      } catch {
        // Ignore storage errors
      }

      if (result.status === 'update-available') {
        setAvailableRelease(result.release);
        setUpdateModalOpen(true);
        if (manual) {
          feedback('toggle');
        }
        return;
      }

      setAvailableRelease(null);
      if (manual) {
        if (result.status === 'up-to-date') {
          showToast(`UP TO DATE (v${result.currentVersion})`);
        } else {
          showToast(result.message.toUpperCase());
        }
      }
    },
    [feedback, showToast],
  );

  const hasAutoCheckedRef = useRef(false);

  // Automatic throttled background update check on startup when enabled
  useEffect(() => {
    if (hasAutoCheckedRef.current) return;
    if (!settings.autoCheckUpdates) return;

    let lastCheck = 0;
    try {
      lastCheck = Number(localStorage.getItem(STORAGE_UPDATE_LAST_CHECK_KEY) || '0');
    } catch {
      lastCheck = 0;
    }

    if (Date.now() - lastCheck < AUTO_CHECK_INTERVAL_MS) {
      hasAutoCheckedRef.current = true;
      return;
    }

    const timer = window.setTimeout(() => {
      hasAutoCheckedRef.current = true;
      void runUpdateCheck(false);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [settings.autoCheckUpdates, runUpdateCheck]);

  const handleConfirmUpdateDownload = useCallback(
    (release: UpdateReleaseInfo) => {
      feedback('equals');
      const started = triggerDirectDownload(release.downloadUrl, release.assetName);
      setUpdateModalOpen(false);
      if (started) {
        showToast(
          release.isDirectApk
            ? `DOWNLOADING ${release.assetName || release.tag}...`
            : `DOWNLOADING ${release.tag}...`,
        );
      } else {
        showToast('INVALID DOWNLOAD URL');
      }
    },
    [feedback, showToast],
  );

  const applyDetectiveResult = useCallback(
    (res: DetectiveTransitionResult): boolean => {
      if (!res.crackedLeadId) return false;
      setDetective(res.nextState);
      detectiveRef.current = res.nextState;

      if (res.pillText) {
        setDetectivePill(res.pillText);
        if (detectivePillTimerRef.current) window.clearTimeout(detectivePillTimerRef.current);
        detectivePillTimerRef.current = window.setTimeout(() => {
          setDetectivePill(null);
          detectivePillTimerRef.current = null;
        }, res.isFinalUnlock ? 5400 : 4500);
      }

      playDetectiveLeadSound(settings.soundEffects, settings.soundVolume, res.crackedLeadId);
      triggerHaptic(settings.hapticFeedback, settings.hapticIntensity, res.isFinalUnlock);

      if (res.isFinalUnlock) {
        setHistoryOpen(false);
        setCaseFileOpen(false);
        setSettingsOpen(false);
        setDetectiveUnlockActive(true);
        if (detectiveThemeSwitchTimerRef.current) {
          window.clearTimeout(detectiveThemeSwitchTimerRef.current);
        }
        if (detectiveUnlockTimerRef.current) {
          window.clearTimeout(detectiveUnlockTimerRef.current);
        }
        const switchDelay = settings.liteEffectsMode ? 140 : 440;
        const endDelay = settings.liteEffectsMode ? 520 : 1480;
        detectiveThemeSwitchTimerRef.current = window.setTimeout(() => {
          setCalcState(INITIAL_CALC_STATE);
          setTextExpr('');
          setTextCommitted(false);
          setSettings((s) => ({
            ...s,
            skin: 'newsprint',
            unlockedItems: s.unlockedItems.includes('newsprint')
              ? s.unlockedItems
              : [...s.unlockedItems, 'newsprint'],
          }));
          setDetectiveBanner(res.banner);
          setEvaluateTick((t) => t + 1);
          detectiveThemeSwitchTimerRef.current = null;
        }, switchDelay);

        detectiveUnlockTimerRef.current = window.setTimeout(() => {
          setDetectiveUnlockActive(false);
          detectiveUnlockTimerRef.current = null;
        }, endDelay);
      } else if (res.banner) {
        setDetectiveBanner(res.banner);
      }
      return true;
    },
    [settings.soundEffects, settings.soundVolume, settings.hapticFeedback, settings.hapticIntensity, settings.liteEffectsMode],
  );

  const handleReplayDetectiveCase = useCallback(() => {
    feedback('toggle');
    setDetective(INITIAL_DETECTIVE_STATE);
    detectiveRef.current = INITIAL_DETECTIVE_STATE;
    setDetectiveBanner(null);
    setDetectivePill(null);
    setSettings((s) => ({
      ...s,
      skin: s.skin === 'newsprint' ? 'dynaprint' : s.skin,
      unlockedItems: s.unlockedItems.filter((id) => id !== 'newsprint'),
    }));
    showToast('CASE REOPENED · LEAD #01 READY');
  }, [feedback, showToast]);

  const applySkinWithThemeAudio = useCallback(
    (skinId: SkinId, replayIntro = false, wallpaperId?: string | null) => {
      if (skinId === 'newsprint' && !detectiveRef.current.newsprintUnlocked) {
        setCaseFileOpen(true);
        return;
      }
      const themeSound = getSkinSoundProfile(skinId);
      setPreviewSkinId(null);
      setPreviewWallpaperId(null);
      setSettings((s) => {
        const picked = ALL_SKINS[skinId];
        return {
          ...s,
          skin: skinId,
          ...(skinId !== 'dynaprint' && picked
            ? {
                colorModeOverride: picked.isDark ? 'dark' : 'light',
                ...(picked.isDark ? { lastDarkSkin: skinId } : { lastLightSkin: skinId }),
              }
            : {}),
          soundProfile:
            themeSound ??
            (s.soundProfile === 'reckoning' ||
            s.soundProfile === 'mirage' ||
            s.soundProfile === 'vice6'
              ? getMaterialSoundProfile(s.material)
              : s.soundProfile),
          unlockedItems: s.unlockedItems.includes(skinId)
            ? s.unlockedItems
            : [...s.unlockedItems, skinId],
          themeWallpapers:
            wallpaperId !== undefined && wallpaperId !== null
              ? { ...(s.themeWallpapers ?? {}), [skinId]: wallpaperId }
              : s.themeWallpapers,
        };
      });
      if (replayIntro && settings.launchAnimation) {
        setLaunchIntroFromOpaque(false);
        setShowLaunchIntro(true);
      }
      const skinLabel = skinId === 'dynaprint' ? dynaprintSkin.name : ALL_SKINS[skinId].name;
      showToast(`APPLIED ${skinLabel} THEME`);
    },
    [dynaprintSkin.name, settings.launchAnimation, showToast],
  );

  const handleToggleColorMode = useCallback(
    (triggerEl?: Element | null) => {
      feedback('toggle');
      const curSettings = settingsRef.current;
      const curSkin = skinRef.current;
      const patch = resolveToggleColorModePatch({
        currentSkin: curSkin.id,
        isCurrentlyDark: curSkin.isDark,
        lastLightSkin: curSettings.lastLightSkin,
        lastDarkSkin: curSettings.lastDarkSkin,
        newsprintUnlocked: detectiveRef.current.newsprintUnlocked,
        isSkinDark: (id) => Boolean(ALL_SKINS[id]?.isDark),
      });

      const nextSkinTheme =
        patch.skin === 'dynaprint'
          ? buildDynaprintSkin(effectiveWallpaperSeed, patch.colorModeOverride)
          : ALL_SKINS[patch.skin] || buildDynaprintSkin(effectiveWallpaperSeed, patch.colorModeOverride);
      const nextSoundProfile = getSkinSoundProfile(patch.skin);

      const commitThemeChange = () => {
        flushSync(() => {
          setPreviewSkinId(null);
          setPreviewWallpaperId(null);
          setSettings((s) => ({
            ...s,
            skin: patch.skin,
            colorModeOverride: patch.colorModeOverride,
            ...(patch.lastLightSkin ? { lastLightSkin: patch.lastLightSkin } : {}),
            ...(patch.lastDarkSkin ? { lastDarkSkin: patch.lastDarkSkin } : {}),
            ...(nextSoundProfile
              ? { soundProfile: nextSoundProfile }
              : s.soundProfile === 'reckoning' ||
                  s.soundProfile === 'mirage' ||
                  s.soundProfile === 'vice6'
                ? { soundProfile: getMaterialSoundProfile(s.material) }
                : {}),
          }));
        });
        if (typeof document !== 'undefined') {
          document.documentElement.style.backgroundColor = nextSkinTheme.canvasBg;
          document.body.style.backgroundColor = nextSkinTheme.canvasBg;
          document.documentElement.setAttribute(
            'data-theme',
            nextSkinTheme.isDark ? 'dark' : 'light',
          );
          document.documentElement.classList.toggle('dark', nextSkinTheme.isDark);
        }
      };

      const sweepColors = nextSkinTheme.isDark
        ? THEME_SWEEP_COLORS_TO_DARK
        : THEME_SWEEP_COLORS_TO_LIGHT;

      const anchorEl = triggerEl instanceof Element ? triggerEl : null;
      const toDark = nextSkinTheme.isDark;
      const played =
        !curSettings.liteEffectsMode && anchorEl
          ? sweepPage({
              ...sweepFrom(anchorEl, 'center'),
              keep: undefined,
              under: null,
              surface: 'dark',
              colors: sweepColors,
              tune: {
                gather: 0,
                snap: 0,
                letGo: 200,
                wave: {
                  anticipation: 0.03,
                  travel: 0.94,
                  easeX1: 0.22,
                  easeY1: 0.68,
                  easeX2: 0.34,
                  easeY2: 1,
                  rimFade: 0.82,
                  hairlineLinger: 0.14,
                  hairlineFade: 0.64,
                  particleLife: 0.88,
                  particleCount: 42,
                  strength: toDark ? 0.85 : 0.72,
                  rimStrength: toDark ? 0.72 : 0.56,
                  hairlineOpacity: toDark ? 0.78 : 0.62,
                  blur: toDark ? 10 : 7,
                  blurAhead: toDark ? 44 : 32,
                  blurBehind: toDark ? 68 : 48,
                  amplitude: 18,
                  lensWidth: 82,
                  swell: 12,
                },
              },
              work: Promise.resolve(),
              change: commitThemeChange,
            })
          : false;

      if (!played) {
        commitThemeChange();
      }
    },
    [effectiveWallpaperSeed, feedback],
  );

  const handleSyncDeviceWallpaper = useCallback(() => {
    feedback('equals');
    const latest = readDeviceWallpaperSeed();
    setDeviceWallpaper(latest);
    setSystemPrefersDark(readSystemPrefersDark());
    setSettings((s) => ({
      ...s,
      skin: 'dynaprint',
      wallpaperColorSource: 'device',
      wallpaperSeedColor: latest.seedHex,
      unlockedItems: s.unlockedItems.includes('dynaprint')
        ? s.unlockedItems
        : [...s.unlockedItems, 'dynaprint'],
    }));
    showToast(`SYNCED ${latest.label.toUpperCase()} (${latest.seedHex})`);
  }, [feedback, showToast]);

  const handleSampleWallpaperFile = useCallback(
    async (file: File) => {
      try {
        const hex = await extractWallpaperSeedFromFile(file);
        feedback('equals');
        setSettings((s) => ({
          ...s,
          skin: 'dynaprint',
          wallpaperColorSource: 'image',
          wallpaperSeedColor: hex,
          unlockedItems: s.unlockedItems.includes('dynaprint')
            ? s.unlockedItems
            : [...s.unlockedItems, 'dynaprint'],
        }));
        showToast(`SYSTEM TINTED FROM WALLPAPER (${hex})`);
      } catch {
        showToast('COULD NOT READ WALLPAPER IMAGE');
      }
    },
    [feedback, showToast],
  );

  const handlePickCustomWallpaperColor = useCallback(
    (hex: string) => {
      setSettings((s) => ({
        ...s,
        skin: 'dynaprint',
        wallpaperColorSource: 'custom',
        wallpaperSeedColor: hex.toUpperCase(),
        unlockedItems: s.unlockedItems.includes('dynaprint')
          ? s.unlockedItems
          : [...s.unlockedItems, 'dynaprint'],
      }));
    },
    [],
  );

  const handleSelectThemeWallpaper = useCallback(
    (skinId: SkinId, wallpaperId: string) => {
      feedback('toggle');
      setSettings((s) => ({
        ...s,
        themeWallpapers: {
          ...(s.themeWallpapers ?? {}),
          [skinId]: wallpaperId,
        },
      }));
    },
    [feedback],
  );

  const handleDigit = useCallback(
    (d: string) => {
      feedback('digit');
      setDetectiveBanner(null);
      setKisiMiniResult(null);
      const prev = calcStateRef.current;
      const isFreshEntry =
        prev.justEvaluated ||
        prev.error !== null ||
        prev.editingFresh ||
        prev.currentInput === '';
      setCalcState(inputDigit(prev, d));
      if (isFreshEntry) {
        setReplaceTick((t) => t + 1);
      }
    },
    [feedback],
  );

  const handleOperator = useCallback(
    (op: string) => {
      feedback('operator');
      setDetectiveBanner(null);
      setKisiMiniResult(null);
      setCalcState((prev) => inputOperator(prev, op));
    },
    [feedback],
  );

  const handlePercent = useCallback(() => {
    feedback('operator');
    setDetectiveBanner(null);
    setKisiMiniResult(null);
    setCalcState((prev) => inputPercent(prev));
  }, [feedback]);

  const handleToggleSign = useCallback(() => {
    feedback('operator');
    setDetectiveBanner(null);
    setKisiMiniResult(null);
    setCalcState((prev) => inputToggleSign(prev));
  }, [feedback]);

  const handleBackspace = useCallback(() => {
    feedback('digit');
    setDetectiveBanner(null);
    setKisiMiniResult(null);
    setCalcState((prev) => inputBackspace(prev));
  }, [feedback]);

  const handleClear = useCallback(() => {
    feedback('clear');
    setDetectiveBanner(null);
    setKisiMiniResult(null);
    const prev = calcStateRef.current;
    const hadContent =
      prev.tokens.length > 0 ||
      prev.currentInput !== '0' ||
      prev.justEvaluated ||
      prev.error !== null ||
      textExpr.trim().length > 0;
    setCalcState(INITIAL_CALC_STATE);
    setTextExpr('');
    setTextCommitted(false);
    if (hadContent) {
      if (pendingTextAnswer !== null) {
        setActiveTextAnswer(pendingTextAnswer);
        setPendingTextAnswer(null);
      }
      setClearTick((t) => t + 1);
    } else {
      // Pressing Clear when already idle resets stored variables & Ans
      setSavedVariables({});
      setActiveTextAnswer(null);
      setPendingTextAnswer(null);
    }
  }, [feedback, textExpr, pendingTextAnswer]);

  const handleTextExprChange = useCallback(
    (next: string) => {
      setDetectiveBanner(null);
      setKisiMiniResult(null);
      setTextExpr(next);
      setTextCommitted(false);
      if (pendingTextAnswer !== null) {
        setActiveTextAnswer(pendingTextAnswer);
        setPendingTextAnswer(null);
      }
    },
    [pendingTextAnswer],
  );

  const handleTextExprClear = useCallback(() => {
    setDetectiveBanner(null);
    setKisiMiniResult(null);
    setTextExpr('');
    setTextCommitted(false);
    if (pendingTextAnswer !== null) {
      setActiveTextAnswer(pendingTextAnswer);
      setPendingTextAnswer(null);
    }
    setClearTick((t) => t + 1);
  }, [pendingTextAnswer]);

  const evalAnsSource =
    activeTextAnswer ||
    calcState.evaluatedResult ||
    (calcState.currentInput && calcState.currentInput !== '0'
      ? calcState.currentInput
      : history[0]?.result || '0');

  const lastAnswer = pendingTextAnswer || evalAnsSource;

  const evalEnv = useMemo(() => {
    const next: Record<string, number> = { ...savedVariables };
    const cleanAns = (evalAnsSource || '').replace(/,/g, '').trim();
    if (/^-?\d+(?:\.\d+)?$/.test(cleanAns)) {
      next.Ans = Number(cleanAns);
    } else {
      const singleEq = cleanAns.match(/^[A-Za-zπθφτ][A-Za-z0-9_]*\s*=\s*(-?\d+(?:\.\d+)?)$/);
      if (singleEq) {
        next.Ans = Number(singleEq[1]);
      }
    }
    return next;
  }, [savedVariables, evalAnsSource]);

  const handleTextExprSubmit = useCallback(
    (triggerEl?: Element | null, opts?: { skipSweep?: boolean; noFlush?: boolean }) => {
      const trimmed = textExpr.trim();
      if (!trimmed) return;
      const aiTrigger = parseEssentialAiTrigger(trimmed);
      const res = evaluateTextExpression(trimmed, settings.angleUnit, evalEnv, solveTargetVar);
      const kisiMiniRes = aiTrigger.triggered
        ? { matched: false, target: null, sentiment: null, headline: '', subtitle: '', badge: '' }
        : evaluateKisiMiniEasterEgg(trimmed, res.ok, kisiMiniTrackerRef.current!);
      const detRes = evaluateDetectiveTextAction(
        detectiveRef.current,
        trimmed,
        settings.angleUnit,
        res.numericValue ?? null,
        res.displayText,
      );

      const applyEvalState = () => {
        if (aiTrigger.triggered) {
          setDetectiveBanner(null);
          setKisiMiniResult(null);
          setTextExpr('');
          setTextCommitted(false);
          feedback('secret');
          triggerHaptic(settings.hapticFeedback, settings.hapticIntensity, true);
          if (aiTrigger.initialPrompt) {
            setPendingEssentialAiPrompt(aiTrigger.initialPrompt);
          }
          setEssentialAiOpen(true);
          showToast('ESSENTIALAI UNLOCKED');
          return;
        }

        setTextCommitted(true);
        if (kisiMiniRes.matched) {
          setDetectiveBanner(null);
          setKisiMiniResult(kisiMiniRes);
          feedback(kisiMiniRes.sentiment === 'positive' ? 'secret' : 'toggle');
          if (kisiMiniRes.sentiment === 'negative') {
            triggerHaptic(settings.hapticFeedback, settings.hapticIntensity, true);
          }
          setEvaluateTick((t) => t + 1);
          return;
        }
        setKisiMiniResult(null);

        if (res.ok) {
          const isEasterEgg2574 = trimmed === '2574';
          feedback(isEasterEgg2574 ? 'secret' : 'equals');
          if (isEasterEgg2574) {
            setEasterEggOpen(true);
          }
          setEvaluateTick((t) => t + 1);
          if (Object.keys(res.newlyDefinedVariables).length > 0) {
            setSavedVariables((prev) => ({ ...prev, ...res.newlyDefinedVariables }));
          }
          const cleanDisp = res.displayText.replace(/,/g, '').trim();
          const singleEq = cleanDisp.match(/^[A-Za-zπθφτ][A-Za-z0-9_]*\s*=\s*(-?\d+(?:\.\d+)?)$/);
          if (/^-?\d+(?:\.\d+)?$/.test(cleanDisp)) {
            setPendingTextAnswer(cleanDisp);
          } else if (singleEq) {
            setPendingTextAnswer(singleEq[1]);
          }
          setHistory((h) => [
            {
              id: `text-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              expression: trimmed,
              result: res.displayText,
              timestamp: Date.now(),
            },
            ...h,
          ]);
          if (!applyDetectiveResult(detRes)) {
            setDetectiveBanner(null);
          }
        } else {
          if (applyDetectiveResult(detRes)) {
            setEvaluateTick((t) => t + 1);
          } else {
            setDetectiveBanner(null);
            feedback('operator');
            showToast(res.error?.toUpperCase() || 'CHECK EXPRESSION SYNTAX');
          }
        }
      };

      if (opts?.noFlush) {
        applyEvalState();
      } else {
        flushSync(applyEvalState);
      }
    },
    [textExpr, settings.angleUnit, settings.hapticFeedback, settings.hapticIntensity, evalEnv, solveTargetVar, feedback, showToast, applyDetectiveResult],
  );

  const handleLatexConverted = useCallback(
    (converted: string) => {
      if (!converted) {
        showToast('NO CLIPBOARD CONTENT');
        return;
      }
      showToast('LATEX CONVERTED TO EQUATION');
    },
    [showToast],
  );

  const handleEquals = useCallback(
    (_triggerEl?: Element | null) => {
      const prev = calcStateRef.current;
      const exprTokens = prev.justEvaluated
        ? prev.committedTokens
        : [...prev.tokens, ...(prev.currentInput ? [prev.currentInput] : [])];
      const rawNumeric = exprTokens.length > 0 ? evaluateTokens(exprTokens, settings.angleUnit) : null;
      const detRes = evaluateDetectiveKeypadAction(
        detectiveRef.current,
        exprTokens,
        settings.angleUnit,
        rawNumeric,
      );

      const isEasterEgg2574 =
        prev.tokens.length === 0 &&
        (prev.currentInput === '2574' || (prev.justEvaluated && prev.evaluatedResult === '2574'));
      feedback(isEasterEgg2574 ? 'secret' : 'equals');

      const { nextState, historyEntry } = evaluateEquals(prev, settings.angleUnit, solveTargetVar);
      const didChange = nextState !== prev;

      if (isEasterEgg2574) {
        setEasterEggOpen(true);
      }
      if (didChange) {
        setCalcState(nextState);
        setActiveTextAnswer(null);
        setPendingTextAnswer(null);
        setEvaluateTick((t) => t + 1);
        if (historyEntry) {
          setHistory((h) => [
            {
              id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              expression: historyEntry.expression,
              result: historyEntry.result,
              timestamp: Date.now(),
            },
            ...h,
          ]);
        }
      }
      if (!applyDetectiveResult(detRes)) {
        setDetectiveBanner(null);
      }
    },
    [feedback, settings.angleUnit, solveTargetVar, applyDetectiveResult],
  );

  const handleScientific = useCallback(
    (key: string) => {
      feedback('operator');
      setDetectiveBanner(null);
      setKisiMiniResult(null);
      setCalcState((prev) => inputScientific(prev, key));
    },
    [feedback],
  );

  const handleVariableOrConstant = useCallback(
    (symbol: string) => {
      feedback('operator');
      setDetectiveBanner(null);
      setKisiMiniResult(null);
      const prev = calcStateRef.current;
      const isFresh = prev.justEvaluated || prev.error !== null;
      setCalcState((curr) => inputVariableOrConstant(curr, symbol));
      if (isFresh && symbol !== '=' && symbol !== ',') {
        setReplaceTick((t) => t + 1);
      }
    },
    [feedback],
  );

  const handleCycleSolveTargetVar = useCallback(
    (varsInExpr: string[]) => {
      feedback('toggle');
      const pool = varsInExpr.length > 0 ? varsInExpr : ['x', 'y', 'z', 'a', 'b', 'c', 't', 'θ'];
      setSolveTargetVar((curr) => {
        if (curr === null) return pool[0];
        const idx = pool.indexOf(curr);
        if (idx === -1 || idx === pool.length - 1) return null;
        return pool[idx + 1];
      });
    },
    [feedback],
  );

  const handleSelectExpressionToken = useCallback(
    (tokenIndex: number) => {
      feedback('toggle');
      setCalcState((prev) => selectExpressionToken(prev, tokenIndex));
      setReplaceTick((t) => t + 1);
    },
    [feedback],
  );

  const handlePasteNumber = useCallback(async () => {
    feedback('toggle');
    let text = clipboardCache;
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const clip = await navigator.clipboard.readText();
        if (clip && clip.trim()) text = clip.trim();
      }
    } catch {
      // Use fallback clipboardCache in restricted environments
    }

    const numeric = text.replace(/,/g, '').match(/-?\d+(\.\d+)?/)?.[0];
    if (!numeric) {
      showToast('NO NUMBER IN CLIPBOARD');
      return;
    }

    setDetectiveBanner(null);
    setCalcState((prev) => ({
      ...prev,
      justEvaluated: false,
      error: null,
      currentInput: numeric,
    }));
    setReplaceTick((t) => t + 1);
    setTips((t) => ({ ...t, pasteTipDismissed: true }));
    showToast(`PASTED ${numeric}`);
  }, [clipboardCache, feedback, showToast]);

  const handleCopyAnswer = useCallback(
    async (val: string) => {
      feedback('toggle');
      const clean = val.replace(/,/g, '');
      setClipboardCache(clean);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(clean);
        }
      } catch {
        // Fallback already stored in clipboardCache
      }
      setTips((t) => ({ ...t, copyTipDismissed: true }));
      showToast(`COPIED ${clean} TO CLIPBOARD`);
    },
    [feedback, showToast],
  );

  // Desktop keyboard shortcuts when calculator is active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (
        activeScreen !== 'calculator' ||
        historyOpen ||
        settingsOpen ||
        quickTileOverlayOpen ||
        dunesdayOpen ||
        updateModalOpen ||
        exportOpen ||
        easterEggOpen ||
        essentialAiOpen ||
        caseFileOpen
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key;
      if (/^[0-9.]$/.test(k)) {
        e.preventDefault();
        handleDigit(k);
      } else if (k === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (k === '-') {
        e.preventDefault();
        handleOperator('-');
      } else if (k === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (k === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (k === '%') {
        e.preventDefault();
        handlePercent();
      } else if (k === 'Enter' || k === '=') {
        e.preventDefault();
        handleEquals();
      } else if (k === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (k === 'Escape' || k.toLowerCase() === 'c') {
        e.preventDefault();
        handleClear();
      } else if (k === '(' || k === ')' || k === '^') {
        e.preventDefault();
        handleScientific(k === '^' ? 'x^y' : k);
      } else if (k === ',' || k === 'x' || k === 'y' || k === 'z' || k === 'a' || k === 'b' || k === 't') {
        e.preventDefault();
        handleVariableOrConstant(k);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeScreen,
    historyOpen,
    settingsOpen,
    quickTileOverlayOpen,
    dunesdayOpen,
    updateModalOpen,
    exportOpen,
    easterEggOpen,
    essentialAiOpen,
    caseFileOpen,
    handleDigit,
    handleOperator,
    handlePercent,
    handleEquals,
    handleBackspace,
    handleClear,
    handleScientific,
    handleVariableOrConstant,
  ]);

  const exportPayload: AcademicExportPayload = (() => {
    const stripFracNote = (items: string[]) =>
      settings.showFractionOutput
        ? items
        : items.map((a) => a.replace(/\s*\(-?\d+\/\d+\)\s*$/, '').trim());

    const trimmedText = textExpr.trim();
    if (trimmedText) {
      const res = evaluateTextExpression(trimmedText, settings.angleUnit, evalEnv, solveTargetVar);
      return {
        expression: trimmedText,
        result: res.ok ? res.displayText : 'Error',
        fraction: settings.showFractionOutput && res.ok ? res.fraction : null,
        solvedAnswers: res.ok ? stripFracNote(res.solvedAnswers) : [],
        angleUnit: settings.angleUnit,
      };
    }
    const parts = getDisplayParts(calcState, settings.angleUnit, true, solveTargetVar);
    const exprText =
      calcState.committedExpression ||
      parts.expressionTokens.map((t) => t.text).join(' ').replace(/\s*=\s*$/, '') ||
      parts.mainValue;
    const resultText =
      calcState.evaluatedResult || parts.previewResult || parts.mainValue;
    return {
      expression: exprText,
      result: resultText,
      fraction: settings.showFractionOutput ? parts.fraction : null,
      solvedAnswers: stripFracNote(parts.solvedAnswers),
      angleUnit: settings.angleUnit,
    };
  })();

  const isMobileApk = typeof window !== 'undefined' && isMobileOrApkContext();

  return (
    <MotionConfig reducedMotion="user">
    <LiquidGlassProvider disabled={!settings.liquidGlass}>
    <main
      className={`fixed inset-0 w-full h-full flex items-center justify-center overflow-hidden ${
        isMobileApk ? '' : 'md:static md:inset-auto md:h-dvh'
      }`}
      style={{ backgroundColor: isMobileApk ? skin.canvasBg : skin.studioBg }}
    >
      {/* Mobile-full / APK edge-to-edge / Desktop tactile device frame */}
      <div
        className={`relative w-full h-full overflow-hidden ${
          isMobileApk
            ? 'rounded-none border-0 shadow-none'
            : 'md:w-[412px] md:h-[min(860px,93dvh)] md:rounded-[34px] shadow-none md:shadow-[0_32px_80px_rgba(0,0,0,0.28)] md:border'
        }`}
        style={{
          backgroundColor: skin.canvasBg,
          borderColor: skin.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)',
        }}
      >
        <motion.div
          className="h-full w-full will-change-[transform,opacity]"
          animate={
            settings.liteEffectsMode
              ? { scale: 1, x: 0, opacity: 1 }
              : activeScreen !== 'calculator'
                ? { scale: 0.945, x: -24, opacity: 0.68 }
                : historyOpen || settingsOpen
                  ? { scale: 0.972, x: 0, opacity: 0.88 }
                  : { scale: 1, x: 0, opacity: 1 }
          }
          transition={settings.liteEffectsMode ? { duration: 0.12 } : SPRING_SCREEN}
          aria-hidden={activeScreen !== 'calculator' || historyOpen || settingsOpen}
        >
          <CalculatorView
            calcState={calcState}
            skin={skin}
            settings={settings}
            tips={tips}
            showLaunchIntro={showLaunchIntro}
            launchIntroFromOpaque={launchIntroFromOpaque}
            sciOpen={sciOpen}
            sciTab={sciTab}
            varsOpen={varsOpen}
            solveTargetVar={solveTargetVar}
            evaluateTick={evaluateTick}
            clearTick={clearTick}
            replaceTick={replaceTick}
            previewSkinId={previewSkinId}
            previewWallpaperId={previewWallpaperId}
            onApplyPreview={() => {
              if (previewSkinId) {
                feedback('equals');
                applySkinWithThemeAudio(previewSkinId, true, previewWallpaperId);
              }
            }}
            onExitPreview={() => {
              feedback('toggle');
              setPreviewSkinId(null);
              setPreviewWallpaperId(null);
            }}
            onSecretSceneReveal={() => {
              playCalcSound(
                settings.soundEffects,
                Math.max(settings.soundVolume, 45),
                skin.id === 'vice6'
                  ? 'vice6'
                  : skin.id === 'mirage'
                    ? 'mirage'
                    : 'reckoning',
                'secret',
              );
              triggerHaptic(settings.hapticFeedback, settings.hapticIntensity, true);
            }}
            onToggleSci={() => {
              feedback('toggle');
              setSciOpen((v) => !v);
            }}
            onChangeSciTab={(tab) => setSciTab(tab)}
            onToggleVars={() => {
              feedback('toggle');
              setVarsOpen((v) => !v);
            }}
            onCycleSolveTargetVar={handleCycleSolveTargetVar}
            onOpenHistory={() => {
              feedback('toggle');
              setHistoryOpen(true);
            }}
            onOpenConverter={() => {
              feedback('toggle');
              setActiveScreen('converter');
            }}
            onOpenSettings={() => {
              feedback('toggle');
              setSettingsOpen(true);
            }}
            onToggleAngleUnit={() => {
              feedback('toggle');
              setSettings((s) => ({
                ...s,
                angleUnit: s.angleUnit === 'DEG' ? 'RAD' : 'DEG',
              }));
            }}
            onDigit={handleDigit}
            onOperator={handleOperator}
            onPercent={handlePercent}
            onToggleSign={handleToggleSign}
            onBackspace={handleBackspace}
            onClear={handleClear}
            onEquals={handleEquals}
            onScientific={handleScientific}
            onVariableOrConstant={handleVariableOrConstant}
            onSelectExpressionToken={handleSelectExpressionToken}
            onPasteNumber={handlePasteNumber}
            onCopyAnswer={handleCopyAnswer}
            onDismissPasteTip={() => setTips((t) => ({ ...t, pasteTipDismissed: true }))}
            onDismissCopyTip={() => setTips((t) => ({ ...t, copyTipDismissed: true }))}
            onDismissEditTip={() => setTips((t) => ({ ...t, editOperandTipDismissed: true }))}
            textExpr={textExpr}
            textCommitted={textCommitted}
            lastAnswer={lastAnswer}
            savedVariables={savedVariables}
            evalEnv={evalEnv}
            onTextExprChange={handleTextExprChange}
            onTextExprSubmit={handleTextExprSubmit}
            onTextExprClear={handleTextExprClear}
            onLatexConverted={handleLatexConverted}
            onFeedback={(k) => feedback(k)}
            onOpenExport={() => {
              feedback('toggle');
              setExportOpen(true);
            }}
            detectiveBanner={detectiveBanner}
            detectivePill={detectivePill}
            onOpenDetectiveCase={() => {
              feedback('toggle');
              setCaseFileOpen(true);
            }}
            kisiMiniResult={kisiMiniResult}
            onDismissKisiMini={() => {
              feedback('toggle');
              setKisiMiniResult(null);
            }}
          />
        </motion.div>

        {/* Full-screen Converter Overlay */}
        <AnimatePresence>
          {activeScreen === 'converter' && (
            <ConverterView
              key="converter"
              skin={skin}
              settings={settings}
              lastAnswer={lastAnswer}
              onBack={() => {
                feedback('toggle');
                setActiveScreen('calculator');
              }}
              onCopy={handleCopyAnswer}
              onPlaySound={(k) => feedback(k)}
            />
          )}
        </AnimatePresence>

        {/* Full-screen Skin Store Overlay */}
        <AnimatePresence>
          {activeScreen === 'store' && (
            <SkinStoreView
              key="store"
              skin={skin}
              settings={settings}
              dynaprintSkin={dynaprintSkin}
              wallpaperSeedColor={effectiveWallpaperSeed}
              wallpaperSourceLabel={wallpaperSourceLabel}
              onSyncDeviceWallpaper={handleSyncDeviceWallpaper}
              onSampleWallpaperFile={handleSampleWallpaperFile}
              onPickCustomWallpaperColor={handlePickCustomWallpaperColor}
              onBack={() => {
                feedback('toggle');
                setActiveScreen('calculator');
              }}
              onOpenDunesday={(view) => {
                feedback('toggle');
                setDunesdayView(view);
                setDunesdayOpen(true);
              }}
              onUnlockAndApplySkin={(skinId: SkinId, wallpaperId?: string) => {
                feedback('equals');
                applySkinWithThemeAudio(skinId, true, wallpaperId);
              }}
              onSelectThemeWallpaper={handleSelectThemeWallpaper}
              newsprintUnlocked={detective.newsprintUnlocked}
              onOpenDetectiveCase={() => {
                feedback('toggle');
                setCaseFileOpen(true);
              }}
            />
          )}
        </AnimatePresence>

        {/* History Bottom Sheet */}
        <HistorySheet
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          items={history}
          skin={skin}
          liteEffectsMode={settings.liteEffectsMode}
          showTodaysEdition={getActiveDetectiveLead(detective)?.id === 5}
          onOpenTodaysEdition={() => {
            const detRes = crackArchiveEditionLead(detectiveRef.current);
            applyDetectiveResult(detRes);
          }}
          onClearAll={() => {
            feedback('clear');
            setHistory([]);
          }}
          onSelectItem={(item) => {
            feedback('toggle');
            setDetectiveBanner(null);
            if (/[ΣΠ∫;]|d\/dx|\b(?:sum|prod|int|deriv)\(/i.test(item.expression)) {
              setCalcState(INITIAL_CALC_STATE);
              setTextExpr(item.expression);
              setTextCommitted(false);
              setSciTab('equation');
              setSciOpen(true);
            } else {
              setTextExpr('');
              setTextCommitted(false);
              setCalcState({
                ...INITIAL_CALC_STATE,
                currentInput: item.result,
              });
            }
            setReplaceTick((t) => t + 1);
            setHistoryOpen(false);
          }}
        />

        {/* Skins & Settings Bottom Sheet */}
        <SettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          skin={skin}
          dynaprintSkin={dynaprintSkin}
          settings={settings}
          newsprintUnlocked={detective.newsprintUnlocked}
          crackedLeadsCount={detective.crackedLeads.length}
          onOpenDetectiveCase={() => {
            feedback('toggle');
            setCaseFileOpen(true);
          }}
          onToggleColorMode={handleToggleColorMode}
          onSelectSkin={(skinId) => {
            feedback('toggle');
            applySkinWithThemeAudio(skinId, true);
          }}
          onSelectAppIcon={(iconId: AppIconId) => {
            feedback('equals');
            setSettings((s) => ({ ...s, appIcon: iconId }));
            const label = APP_ICON_BY_ID[iconId]?.label ?? iconId.toUpperCase();
            showToast(`LAUNCHER ICON: ${label}`);
          }}
          onOpenStore={() => {
            feedback('toggle');
            setSettingsOpen(false);
            setActiveScreen('store');
          }}
          onUpdateSettings={(patch) => {
            feedback('toggle');
            if (patch.immersiveFullscreen === true) {
              void enterImmersiveFullscreen();
            } else if (patch.immersiveFullscreen === false) {
              void exitImmersiveFullscreen();
            }
            if (patch.soundProfile) {
              const detRes = evaluateDetectiveSoundProfileAction(
                detectiveRef.current,
                patch.soundProfile,
              );
              applyDetectiveResult(detRes);
            }
            setSettings((s) => {
              const next = {
                ...s,
                ...patch,
                ...(patch.syncSystemColorMode === true ? { colorModeOverride: null } : {}),
              };
              if (patch.launchAnimation === true) {
                setLaunchIntroFromOpaque(false);
                setShowLaunchIntro(true);
              }
              return next;
            });
          }}
          onVolumePreview={(vol, profileOverride) => {
            playCalcSound(
              settings.soundEffects,
              vol,
              profileOverride ?? settings.soundProfile,
              'digit',
            );
          }}
          onResetTips={() => {
            feedback('toggle');
            setTips({
              pasteTipDismissed: false,
              copyTipDismissed: false,
              editOperandTipDismissed: false,
            });
            showToast('TIPS RESET');
          }}
          updateChecking={updateChecking}
          updateStatusText={
            updateChecking
              ? `Checking v${APP_VERSION}...`
              : availableRelease
                ? `Update ${availableRelease.tag} ready to download`
                : lastUpdateResult?.status === 'up-to-date'
                  ? `v${APP_VERSION} • Up to date`
                  : lastUpdateResult &&
                      (lastUpdateResult.status === 'error' ||
                        lastUpdateResult.status === 'no-releases' ||
                        lastUpdateResult.status === 'no-repo')
                    ? lastUpdateResult.message
                    : `Installed v${APP_VERSION}`
          }
          hasAvailableUpdate={Boolean(availableRelease)}
          onCheckUpdates={() => {
            feedback('toggle');
            void runUpdateCheck(true);
          }}
          onOpenUpdateModal={() => {
            feedback('toggle');
            setUpdateModalOpen(true);
          }}
        />

        {/* Limited & Special Edition Showcase Modal (Vice VI / Dunesday) */}
        <DunesdayShowcaseModal
          open={dunesdayOpen}
          view={dunesdayView}
          onChangeView={setDunesdayView}
          onClose={() => setDunesdayOpen(false)}
          selectedWallpapers={settings.themeWallpapers}
          onStartLivePreview={(id, wallpaperId) => {
            setDunesdayOpen(false);
            setSettingsOpen(false);
            setActiveScreen('calculator');
            setPreviewSkinId(id);
            setPreviewWallpaperId(wallpaperId ?? null);
          }}
          onApplySkin={(id, wallpaperId) => {
            setDunesdayOpen(false);
            setSettingsOpen(false);
            setActiveScreen('calculator');
            applySkinWithThemeAudio(id, true, wallpaperId);
          }}
          onEnableBoth={() => {
            setDunesdayOpen(false);
            setSettingsOpen(false);
            setActiveScreen('calculator');
            applySkinWithThemeAudio('reckoning', true);
          }}
          soundEnabled={settings.soundEffects}
          soundVolume={settings.soundVolume}
          hapticEnabled={settings.hapticFeedback}
          hapticIntensity={settings.hapticIntensity}
        />

        <QuickTileOverlay
          open={quickTileOverlayOpen}
          skin={skin}
          onExpandFull={() => {
            feedback('toggle');
            setQuickTileOverlayOpen(false);
          }}
          onCopy={handleCopyAnswer}
          onPlaySound={(k) => feedback(k)}
        />
        <UpdateNotifierModal
          open={updateModalOpen}
          onClose={() => setUpdateModalOpen(false)}
          skin={skin}
          currentVersion={APP_VERSION}
          release={availableRelease}
          onConfirmDownload={handleConfirmUpdateDownload}
        />
        <ExportCardModal
          open={exportOpen}
          onClose={() => setExportOpen(false)}
          skin={skin}
          payload={exportPayload}
          onNotify={showToast}
        />
        <CreatorEasterEggModal
          open={easterEggOpen}
          onClose={() => setEasterEggOpen(false)}
          skin={skin}
          liteEffectsMode={settings.liteEffectsMode}
        />
        <EssentialAiModal
          open={essentialAiOpen}
          onClose={() => setEssentialAiOpen(false)}
          skin={skin}
          liteEffectsMode={settings.liteEffectsMode}
          pendingInitialPrompt={pendingEssentialAiPrompt}
          onConsumedInitialPrompt={() => setPendingEssentialAiPrompt(null)}
          onFeedback={(k) => feedback(k)}
        />
        <DetectiveCaseModal
          open={caseFileOpen}
          onClose={() => setCaseFileOpen(false)}
          detective={detective}
          skin={skin}
          liteEffectsMode={settings.liteEffectsMode}
          onApplyNewsprint={() => {
            setCaseFileOpen(false);
            setSettingsOpen(false);
            setActiveScreen('calculator');
            applySkinWithThemeAudio('newsprint', true);
          }}
          onReplayCase={handleReplayDetectiveCase}
        />
        <DetectiveUnlockOverlay
          active={detectiveUnlockActive}
          liteEffectsMode={settings.liteEffectsMode}
        />

        {/* Theme-Specific Full-Viewport Launch Intro Overlay */}
        <AnimatePresence>
          {showLaunchIntro && (
            <ThemeLaunchSplash skin={skin} fromOpaque={launchIntroFromOpaque} />
          )}
        </AnimatePresence>

        {/* Bottom Snackbar Toast */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute bottom-5 inset-x-5 z-[60] px-4 py-3 rounded-xl shadow-xl font-condensed text-[13px] font-bold tracking-wider uppercase will-change-transform"
              style={{
                backgroundColor: skin.toastBg,
                color: skin.toastText,
              }}
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
    </LiquidGlassProvider>
    </MotionConfig>
  );
}
