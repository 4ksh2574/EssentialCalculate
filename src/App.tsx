import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ALL_SKINS } from './data/skins';
import {
  AppIconId,
  HistoryItem,
  MaterialId,
  SettingsState,
  SkinId,
  TipsState,
} from './types/calculator';
import {
  CalcState,
  INITIAL_CALC_STATE,
  evaluateEquals,
  inputBackspace,
  inputDigit,
  inputOperator,
  inputPercent,
  inputScientific,
  inputToggleSign,
  selectExpressionToken,
} from './logic/calculator';
import { playCalcSound, SoundKind, triggerHaptic } from './utils/sound';
import {
  getMaterialSoundProfile,
  getSkinSoundProfile,
  parseLaunchMode,
} from './logic/themeEffects';
import { syncAppIconAndManifest } from './utils/appShortcuts';
import {
  applyNativeSystemBarVisibility,
  enterImmersiveFullscreen,
  exitImmersiveFullscreen,
  isMobileOrApkContext,
  isTopLevelWindow,
} from './utils/fullscreen';
import { usePWAInstall } from './utils/usePWAInstall';
import { CalculatorView } from './components/CalculatorView';
import { ConverterView } from './components/ConverterView';
import { DunesdayModalView, DunesdayShowcaseModal } from './components/DunesdayShowcaseModal';
import { HistorySheet } from './components/HistorySheet';
import { SettingsSheet } from './components/SettingsSheet';
import { SkinStoreView } from './components/SkinStoreView';
import {
  QuickTileModal,
  QuickTileOverlay,
  RateModal,
  WidgetsModal,
} from './components/WidgetsAndRateModals';

const STORAGE_SETTINGS_KEY = 'essential_calc_settings_v3';
const PREV_SETTINGS_KEY = 'essential_calc_settings_v2';
const LEGACY_SETTINGS_KEY = 'essential_calc_settings_v1';
const STORAGE_HISTORY_KEY = 'essential_calc_history_v1';
const STORAGE_TIPS_KEY = 'essential_calc_tips_v1';

const DEFAULT_SETTINGS: SettingsState = {
  skin: 'newsprint',
  material: 'default',
  appIcon: 'operators',
  legacyFont: false,
  launchAnimation: true,
  immersiveFullscreen: true,
  scientificAndConverter: true,
  livePreviewOnTop: true,
  soundEffects: true,
  soundVolume: 50,
  soundProfile: 'pop',
  hapticFeedback: true,
  hapticIntensity: 100,
  liteEffectsMode: false,
  angleUnit: 'DEG',
  unlockedItems: [],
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

  const [settings, setSettings] = useState<SettingsState>(() => {
    const v3 = loadJson<Partial<SettingsState> | null>(STORAGE_SETTINGS_KEY, null);
    let merged: SettingsState;
    if (v3) {
      merged = { ...DEFAULT_SETTINGS, ...v3 };
    } else {
      const v2 = loadJson<Partial<SettingsState> | null>(PREV_SETTINGS_KEY, null);
      const base = v2 ?? loadJson<Partial<SettingsState>>(LEGACY_SETTINGS_KEY, {});
      merged = {
        ...DEFAULT_SETTINGS,
        ...base,
        legacyFont: false,
        liteEffectsMode: false,
      };
    }
    if (initialLaunchMode?.skinOverride) {
      merged.skin = initialLaunchMode.skinOverride;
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
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const [quickTileModalOpen, setQuickTileModalOpen] = useState(false);
  const [quickTileOverlayOpen, setQuickTileOverlayOpen] = useState(
    initialLaunchMode?.quickTile ?? false,
  );
  const [dunesdayOpen, setDunesdayOpen] = useState(false);
  const [dunesdayView, setDunesdayView] = useState<DunesdayModalView>('hub');
  const [previewSkinId, setPreviewSkinId] = useState<'reckoning' | 'mirage' | null>(null);
  const [rateOpen, setRateOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [clipboardCache, setClipboardCache] = useState<string>('175');

  const pwaInstall = usePWAInstall();
  const calcStateRef = useRef(calcState);
  calcStateRef.current = calcState;

  const [showLaunchIntro, setShowLaunchIntro] = useState<boolean>(() => {
    if (initialLaunchMode?.autostart) {
      return false;
    }
    return settings.launchAnimation;
  });

  const toastTimerRef = useRef<number | null>(null);
  const effectiveSkinId = previewSkinId ?? settings.skin;
  const skin = ALL_SKINS[effectiveSkinId] || ALL_SKINS.newsprint;
  const activeSoundProfile =
    previewSkinId === 'reckoning'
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

  // Dynamically sync Favicon, iOS Apple Touch Icon, theme-color, and Manifest whenever appIcon or skin changes
  useEffect(() => {
    void syncAppIconAndManifest(settings.appIcon, skin);
  }, [settings.appIcon, skin]);

  // Keep root document background synced so edge-to-edge bars & swipe peeks never flash white
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = skin.canvasBg;
      document.body.style.backgroundColor = skin.canvasBg;
    }
  }, [skin.canvasBg]);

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

  // Dismiss launch intro automatically
  useEffect(() => {
    if (!showLaunchIntro) return;
    const t = window.setTimeout(() => setShowLaunchIntro(false), 950);
    return () => window.clearTimeout(t);
  }, [showLaunchIntro]);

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

  const applySkinWithThemeAudio = useCallback(
    (skinId: SkinId, replayIntro = false) => {
      const themeSound = getSkinSoundProfile(skinId);
      setPreviewSkinId(null);
      setSettings((s) => ({
        ...s,
        skin: skinId,
        soundProfile:
          themeSound ??
          (s.soundProfile === 'reckoning' || s.soundProfile === 'mirage'
            ? getMaterialSoundProfile(s.material)
            : s.soundProfile),
        unlockedItems: s.unlockedItems.includes(skinId)
          ? s.unlockedItems
          : [...s.unlockedItems, skinId],
      }));
      if (replayIntro && settings.launchAnimation) {
        setShowLaunchIntro(true);
      }
      showToast(`APPLIED ${ALL_SKINS[skinId].name} THEME`);
    },
    [settings.launchAnimation, showToast],
  );

  const handleDigit = useCallback(
    (d: string) => {
      feedback('digit');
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
      setCalcState((prev) => inputOperator(prev, op));
    },
    [feedback],
  );

  const handlePercent = useCallback(() => {
    feedback('operator');
    setCalcState((prev) => inputPercent(prev));
  }, [feedback]);

  const handleToggleSign = useCallback(() => {
    feedback('operator');
    setCalcState((prev) => inputToggleSign(prev));
  }, [feedback]);

  const handleBackspace = useCallback(() => {
    feedback('digit');
    setCalcState((prev) => inputBackspace(prev));
  }, [feedback]);

  const handleClear = useCallback(() => {
    feedback('clear');
    const prev = calcStateRef.current;
    const hadContent =
      prev.tokens.length > 0 ||
      prev.currentInput !== '0' ||
      prev.justEvaluated ||
      prev.error !== null;
    setCalcState(INITIAL_CALC_STATE);
    if (hadContent) {
      setClearTick((t) => t + 1);
    }
  }, [feedback]);

  const handleEquals = useCallback(() => {
    feedback('equals');
    const prev = calcStateRef.current;
    const { nextState, historyEntry } = evaluateEquals(prev, settings.angleUnit);
    if (nextState !== prev) {
      setCalcState(nextState);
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
  }, [feedback, settings.angleUnit]);

  const handleScientific = useCallback(
    (key: string) => {
      feedback('operator');
      setCalcState((prev) => inputScientific(prev, key));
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
      if (
        activeScreen !== 'calculator' ||
        historyOpen ||
        settingsOpen ||
        widgetsOpen ||
        quickTileModalOpen ||
        quickTileOverlayOpen ||
        dunesdayOpen ||
        rateOpen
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
      } else if (k === '(' || k === ')') {
        e.preventDefault();
        handleScientific(k);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeScreen,
    historyOpen,
    settingsOpen,
    widgetsOpen,
    quickTileModalOpen,
    quickTileOverlayOpen,
    dunesdayOpen,
    rateOpen,
    handleDigit,
    handleOperator,
    handlePercent,
    handleEquals,
    handleBackspace,
    handleClear,
    handleScientific,
  ]);

  const lastAnswer =
    calcState.evaluatedResult ||
    (calcState.currentInput && calcState.currentInput !== '0'
      ? calcState.currentInput
      : history[0]?.result || '0');

  const isMobileApk = typeof window !== 'undefined' && isMobileOrApkContext();

  return (
    <main
      className={`fixed inset-0 w-full h-full flex items-center justify-center transition-colors duration-300 overflow-hidden ${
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
        <div
          className="h-full w-full"
          aria-hidden={activeScreen !== 'calculator' || historyOpen || settingsOpen}
        >
          <CalculatorView
            calcState={calcState}
            skin={skin}
            settings={settings}
            tips={tips}
            showLaunchIntro={showLaunchIntro}
            sciOpen={sciOpen}
            evaluateTick={evaluateTick}
            clearTick={clearTick}
            replaceTick={replaceTick}
            previewSkinId={previewSkinId}
            onApplyPreview={() => {
              if (previewSkinId) {
                feedback('equals');
                applySkinWithThemeAudio(previewSkinId, true);
              }
            }}
            onExitPreview={() => {
              feedback('toggle');
              setPreviewSkinId(null);
            }}
            onSecretSceneReveal={() => {
              playCalcSound(
                settings.soundEffects,
                Math.max(settings.soundVolume, 45),
                skin.id === 'mirage' ? 'mirage' : 'reckoning',
                'secret',
              );
              triggerHaptic(settings.hapticFeedback, settings.hapticIntensity, true);
            }}
            onToggleSci={() => {
              feedback('toggle');
              setSciOpen((v) => !v);
            }}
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
            onSelectExpressionToken={handleSelectExpressionToken}
            onPasteNumber={handlePasteNumber}
            onCopyAnswer={handleCopyAnswer}
            onDismissPasteTip={() => setTips((t) => ({ ...t, pasteTipDismissed: true }))}
            onDismissCopyTip={() => setTips((t) => ({ ...t, copyTipDismissed: true }))}
            onDismissEditTip={() => setTips((t) => ({ ...t, editOperandTipDismissed: true }))}
          />
        </div>

        {/* Full-screen Converter Overlay */}
        <AnimatePresence>
          {activeScreen === 'converter' && (
            <div className="absolute inset-0 z-30">
              <ConverterView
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
            </div>
          )}
        </AnimatePresence>

        {/* Full-screen Skin Store Overlay */}
        <AnimatePresence>
          {activeScreen === 'store' && (
            <div className="absolute inset-0 z-50">
              <SkinStoreView
                skin={skin}
                settings={settings}
                onBack={() => {
                  feedback('toggle');
                  setActiveScreen('calculator');
                }}
                onOpenDunesday={(view) => {
                  feedback('toggle');
                  setDunesdayView(view);
                  setDunesdayOpen(true);
                }}
                onUnlockAndApplySkin={(skinId: SkinId) => {
                  feedback('equals');
                  applySkinWithThemeAudio(skinId, true);
                }}
                onUnlockMaterial={(materialId: MaterialId) => {
                  feedback('equals');
                  const key = `mat-${materialId}`;
                  const matSound = getMaterialSoundProfile(materialId);
                  setSettings((s) => ({
                    ...s,
                    material: materialId,
                    soundProfile: matSound,
                    unlockedItems: s.unlockedItems.includes(key)
                      ? s.unlockedItems
                      : [...s.unlockedItems, key],
                  }));
                  showToast(`ENABLED ${materialId.toUpperCase()} MATERIAL & SOUND`);
                }}
                onUnlockEverything={() => {
                  feedback('equals');
                  setSettings((s) => ({
                    ...s,
                    unlockedItems: [
                      'mirage',
                      'reckoning',
                      'matcha',
                      'frost',
                      'velvet',
                      'mat-chrome',
                      'mat-glass',
                      'mat-wood',
                      'mat-neon',
                      'mat-mechanical',
                    ],
                  }));
                  showToast('ENABLED ALL SKINS & MATERIALS');
                }}
              />
            </div>
          )}
        </AnimatePresence>

        {/* History Bottom Sheet */}
        <HistorySheet
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          items={history}
          skin={skin}
          liteEffectsMode={settings.liteEffectsMode}
          onClearAll={() => {
            feedback('clear');
            setHistory([]);
          }}
          onSelectItem={(item) => {
            feedback('toggle');
            setCalcState({
              ...INITIAL_CALC_STATE,
              currentInput: item.result,
            });
            setReplaceTick((t) => t + 1);
            setHistoryOpen(false);
          }}
        />

        {/* Skins & Settings Bottom Sheet */}
        <SettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          skin={skin}
          settings={settings}
          onSelectSkin={(skinId) => {
            feedback('toggle');
            applySkinWithThemeAudio(skinId, true);
          }}
          onOpenStore={() => {
            feedback('toggle');
            setSettingsOpen(false);
            setActiveScreen('store');
          }}
          onOpenDunesday={() => {
            feedback('toggle');
            setSettingsOpen(false);
            setDunesdayView('hub');
            setDunesdayOpen(true);
          }}
          onSelectAppIcon={(iconId: AppIconId) => {
            feedback('toggle');
            setSettings((s) => ({ ...s, appIcon: iconId }));
            showToast(`APP ICON UPDATED TO ${iconId.toUpperCase()}`);
          }}
          onUpdateSettings={(patch) => {
            feedback('toggle');
            if (patch.immersiveFullscreen === true) {
              void enterImmersiveFullscreen();
            } else if (patch.immersiveFullscreen === false) {
              void exitImmersiveFullscreen();
            }
            setSettings((s) => {
              const next = { ...s, ...patch };
              if (patch.launchAnimation === true) {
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
          onAddQuickTile={() => {
            feedback('toggle');
            setQuickTileModalOpen(true);
          }}
          onOpenWidgets={() => {
            feedback('toggle');
            setWidgetsOpen(true);
          }}
          onOpenRate={() => {
            feedback('toggle');
            setRateOpen(true);
          }}
        />

        {/* Dunesday / Reckoning / Mirage Interactive Showcase Modal */}
        <DunesdayShowcaseModal
          open={dunesdayOpen}
          view={dunesdayView}
          onChangeView={setDunesdayView}
          onClose={() => setDunesdayOpen(false)}
          onStartLivePreview={(id) => {
            setDunesdayOpen(false);
            setSettingsOpen(false);
            setActiveScreen('calculator');
            setPreviewSkinId(id);
          }}
          onApplySkin={(id) => {
            setDunesdayOpen(false);
            setSettingsOpen(false);
            setActiveScreen('calculator');
            applySkinWithThemeAudio(id, true);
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

        {/* Quick Tile Setup & Compact Quick Tile Mode Overlay */}
        <QuickTileModal
          open={quickTileModalOpen}
          onClose={() => setQuickTileModalOpen(false)}
          skin={skin}
          appIcon={settings.appIcon}
          isInstallable={pwaInstall.isInstallable}
          isInstalled={pwaInstall.isInstalled}
          isIOS={pwaInstall.isIOS}
          onInstallApp={pwaInstall.install}
          onOpenQuickTileOverlay={() => {
            setSettingsOpen(false);
            setActiveScreen('calculator');
            setQuickTileOverlayOpen(true);
          }}
          onNotify={showToast}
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

        {/* Widgets & Rate Modals */}
        <WidgetsModal
          open={widgetsOpen}
          onClose={() => setWidgetsOpen(false)}
          skin={skin}
        />
        <RateModal
          open={rateOpen}
          onClose={() => setRateOpen(false)}
          skin={skin}
          onSubmitRating={(stars) => {
            feedback('equals');
            showToast(`THANKS FOR THE ${stars}-STAR RATING!`);
          }}
        />

        {/* Bottom Snackbar Toast */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.16 }}
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute bottom-5 inset-x-5 z-50 px-4 py-3 rounded-xl shadow-xl font-condensed text-[13px] font-bold tracking-wider uppercase"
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
  );
}
