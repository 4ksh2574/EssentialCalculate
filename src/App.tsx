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
import { CalculatorView } from './components/CalculatorView';
import { ConverterView } from './components/ConverterView';
import { HistorySheet } from './components/HistorySheet';
import { SettingsSheet } from './components/SettingsSheet';
import { SkinStoreView } from './components/SkinStoreView';
import { RateModal, WidgetsModal } from './components/WidgetsAndRateModals';

const STORAGE_SETTINGS_KEY = 'essential_calc_settings_v2';
const LEGACY_SETTINGS_KEY = 'essential_calc_settings_v1';
const STORAGE_HISTORY_KEY = 'essential_calc_history_v1';
const STORAGE_TIPS_KEY = 'essential_calc_tips_v1';

const DEFAULT_SETTINGS: SettingsState = {
  skin: 'newsprint',
  material: 'default',
  appIcon: 'operators',
  legacyFont: true,
  launchAnimation: true,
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
  const [settings, setSettings] = useState<SettingsState>(() => {
    const v2 = loadJson<Partial<SettingsState> | null>(STORAGE_SETTINGS_KEY, null);
    if (v2) {
      return { ...DEFAULT_SETTINGS, ...v2 };
    }
    const v1 = loadJson<Partial<SettingsState>>(LEGACY_SETTINGS_KEY, {});
    return {
      ...DEFAULT_SETTINGS,
      ...v1,
      liteEffectsMode: false,
    };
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
  const [activeScreen, setActiveScreen] = useState<'calculator' | 'converter' | 'store'>('calculator');
  const [sciOpen, setSciOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [clipboardCache, setClipboardCache] = useState<string>('175');

  const calcStateRef = useRef(calcState);
  calcStateRef.current = calcState;

  const [showLaunchIntro, setShowLaunchIntro] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return false;
    }
    return settings.launchAnimation;
  });

  const toastTimerRef = useRef<number | null>(null);
  const skin = ALL_SKINS[settings.skin] || ALL_SKINS.newsprint;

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
      playCalcSound(settings.soundEffects, settings.soundVolume, settings.soundProfile, kind);
      triggerHaptic(settings.hapticFeedback, settings.hapticIntensity);
    },
    [
      settings.soundEffects,
      settings.soundVolume,
      settings.soundProfile,
      settings.hapticFeedback,
      settings.hapticIntensity,
    ],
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

  return (
    <main
      className="w-full h-dvh flex items-center justify-center transition-colors duration-300 overflow-hidden"
      style={{ backgroundColor: skin.studioBg }}
    >
      {/* Mobile-full / Desktop tactile device frame */}
      <div
        className="relative w-full h-full sm:w-[412px] sm:h-[min(860px,93dvh)] sm:rounded-[34px] overflow-hidden shadow-none sm:shadow-[0_32px_80px_rgba(0,0,0,0.28)] sm:border"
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
                onUnlockAndApplySkin={(skinId: SkinId) => {
                  feedback('equals');
                  setSettings((s) => ({
                    ...s,
                    skin: skinId,
                    unlockedItems: s.unlockedItems.includes(skinId)
                      ? s.unlockedItems
                      : [...s.unlockedItems, skinId],
                  }));
                  showToast(`APPLIED ${ALL_SKINS[skinId].name} SKIN`);
                }}
                onUnlockMaterial={(materialId: MaterialId) => {
                  feedback('equals');
                  const key = `mat-${materialId}`;
                  const profileMap: Record<MaterialId, SettingsState['soundProfile']> = {
                    default: 'pop',
                    chrome: 'typewriter',
                    glass: 'mellow',
                    wood: 'mellow',
                    neon: 'pop',
                    mechanical: 'typewriter',
                  };
                  setSettings((s) => ({
                    ...s,
                    material: materialId,
                    soundProfile: profileMap[materialId],
                    unlockedItems: s.unlockedItems.includes(key)
                      ? s.unlockedItems
                      : [...s.unlockedItems, key],
                  }));
                  showToast(`ENABLED ${materialId.toUpperCase()} MATERIAL`);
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
            setSettings((s) => ({ ...s, skin: skinId }));
          }}
          onOpenStore={() => {
            feedback('toggle');
            setSettingsOpen(false);
            setActiveScreen('store');
          }}
          onSelectAppIcon={(iconId: AppIconId) => {
            feedback('toggle');
            setSettings((s) => ({ ...s, appIcon: iconId }));
            showToast(`APP ICON SET TO ${iconId.toUpperCase()}`);
          }}
          onUpdateSettings={(patch) => {
            feedback('toggle');
            setSettings((s) => {
              const next = { ...s, ...patch };
              if (patch.launchAnimation === true) {
                setShowLaunchIntro(true);
              }
              return next;
            });
          }}
          onVolumePreview={(vol) => {
            playCalcSound(settings.soundEffects, vol, settings.soundProfile, 'digit');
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
            showToast('QUICK SETTINGS TILE READY');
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
