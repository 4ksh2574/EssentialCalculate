import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clock,
  LineChart,
  Share,
  SlidersHorizontal,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassLayer,
} from '@/components/liquid-glass';
import { getThemeWallpaper } from '../data/skins';
import {
  SettingsState,
  SkinTheme,
  TipsState,
} from '../types/calculator';
import { CalcState, formatNumberString, getDisplayParts } from '../logic/calculator';
import { DetectiveBanner } from '../logic/detectiveCase';
import { KisiMiniEasterEggResult } from '../logic/kisiMiniEasterEgg';
import { buildGraphModel } from '../logic/graphing';
import {
  EQUATION_VARIABLES,
  MATH_CONSTANTS,
  extractVariablesFromTokens,
} from '../logic/solver';
import { computeDisplayTiltEffect } from '../logic/themeEffects';
import { SPRING_DRAWER } from '../logic/motionPhysics';
import { stringDecimalToFraction } from '../logic/fractions';
import { evaluateTextExpression, restoreOriginalVariableNames } from '../logic/mathText';
import { DotMatrixDisplay } from './DotMatrixDisplay';
import { EquationGraphPanel } from './EquationGraphPanel';
import { ExpressionInputBar, SciDrawerTab } from './ExpressionInputBar';
import { KisiMiniEasterEggCard } from './KisiMiniEasterEggCard';
import {
  MirageDunesOverlay,
  ReckoningClockOverlay,
  ViceLogoArt,
  ViceMiamiOverlay,
} from './ReckoningAndMirageScenes';

interface CalculatorViewProps {
  calcState: CalcState;
  skin: SkinTheme;
  settings: SettingsState;
  tips: TipsState;
  showLaunchIntro: boolean;
  launchIntroFromOpaque?: boolean;
  sciOpen: boolean;
  sciTab: SciDrawerTab;
  varsOpen: boolean;
  solveTargetVar: string | null;
  evaluateTick: number;
  clearTick: number;
  replaceTick: number;
  previewSkinId?: 'reckoning' | 'mirage' | 'vice6' | null;
  previewWallpaperId?: string | null;
  onApplyPreview?: () => void;
  onExitPreview?: () => void;
  onSecretSceneReveal?: () => void;
  onToggleSci: () => void;
  onChangeSciTab: (tab: SciDrawerTab) => void;
  onToggleVars: () => void;
  onCycleSolveTargetVar: (varsInExpr: string[]) => void;
  onOpenHistory: () => void;
  onOpenConverter: () => void;
  onOpenSettings: () => void;
  onToggleAngleUnit: () => void;
  onDigit: (digit: string) => void;
  onOperator: (op: string) => void;
  onPercent: () => void;
  onToggleSign: () => void;
  onBackspace: () => void;
  onClear: () => void;
  onEquals: (triggerEl?: Element | null) => void;
  onScientific: (key: string) => void;
  onVariableOrConstant: (symbol: string) => void;
  onSelectExpressionToken: (tokenIndex: number) => void;
  onPasteNumber: () => void;
  onCopyAnswer: (val: string) => void;
  onDismissPasteTip: () => void;
  onDismissCopyTip: () => void;
  onDismissEditTip: () => void;
  textExpr: string;
  textCommitted: boolean;
  lastAnswer: string | null;
  savedVariables: Record<string, number>;
  evalEnv: Record<string, number>;
  onTextExprChange: (next: string) => void;
  onTextExprSubmit: (triggerEl?: Element | null) => void;
  onTextExprClear: () => void;
  onLatexConverted: (converted: string) => void;
  onFeedback: (kind: 'digit' | 'operator' | 'toggle') => void;
  onOpenExport: () => void;
  detectiveBanner?: DetectiveBanner | null;
  detectivePill?: string | null;
  onOpenDetectiveCase?: () => void;
  kisiMiniResult?: KisiMiniEasterEggResult | null;
  onDismissKisiMini?: () => void;
}

interface BurstEvent {
  id: number;
  kind: 'clear';
}

const BURST_RAYS_CLEAR = [
  { angle: -168, rStart: 40, length: 44, width: 2.0 },
  { angle: -140, rStart: 46, length: 36, width: 1.8 },
  { angle: -112, rStart: 42, length: 46, width: 2.0 },
  { angle: -82, rStart: 44, length: 38, width: 1.8 },
  { angle: -50, rStart: 40, length: 48, width: 2.0 },
  { angle: -22, rStart: 46, length: 40, width: 1.8 },
  { angle: 8, rStart: 42, length: 46, width: 2.0 },
  { angle: 34, rStart: 44, length: 40, width: 1.8 },
  { angle: 64, rStart: 40, length: 48, width: 2.0 },
  { angle: 92, rStart: 42, length: 42, width: 1.8 },
  { angle: 122, rStart: 46, length: 46, width: 2.0 },
  { angle: 150, rStart: 40, length: 38, width: 1.8 },
  { angle: 178, rStart: 44, length: 42, width: 1.8 },
];

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  calcState,
  skin,
  settings,
  tips,
  showLaunchIntro,
  launchIntroFromOpaque = true,
  sciOpen,
  sciTab,
  varsOpen,
  solveTargetVar,
  evaluateTick,
  clearTick,
  replaceTick,
  previewSkinId,
  previewWallpaperId,
  onApplyPreview,
  onExitPreview,
  onSecretSceneReveal: _onSecretSceneReveal,
  onToggleSci,
  onChangeSciTab,
  onToggleVars,
  onCycleSolveTargetVar,
  onOpenHistory,
  onOpenConverter,
  onOpenSettings,
  onToggleAngleUnit,
  onDigit,
  onOperator,
  onPercent,
  onToggleSign,
  onBackspace,
  onClear,
  onEquals,
  onScientific,
  onVariableOrConstant,
  onSelectExpressionToken,
  onPasteNumber,
  onCopyAnswer,
  onDismissPasteTip,
  onDismissCopyTip,
  onDismissEditTip,
  textExpr,
  textCommitted,
  lastAnswer,
  savedVariables,
  evalEnv,
  onTextExprChange,
  onTextExprSubmit,
  onTextExprClear,
  onLatexConverted,
  onFeedback,
  onOpenExport,
  detectiveBanner = null,
  detectivePill = null,
  onOpenDetectiveCase,
  kisiMiniResult = null,
  onDismissKisiMini,
}) => {
  const [sciSecond, setSciSecond] = useState(false);
  const [pressedSciKey, setPressedSciKey] = useState<string | null>(null);
  const [clearPulse, setClearPulse] = useState(false);
  const [evalPulse, setEvalPulse] = useState(false);
  const [burstEvent, setBurstEvent] = useState<BurstEvent | null>(null);
  const [graphVisible, setGraphVisible] = useState(true);
  const [viceSkyMood, setViceSkyMood] = useState(0);

  const pasteTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const burstCounterRef = useRef(0);
  const prevClearTickRef = useRef(clearTick);
  const prevEvalTickRef = useRef(evaluateTick);

  const activeExprTokens = useMemo(
    () =>
      calcState.justEvaluated
        ? calcState.committedTokens
        : [...calcState.tokens, ...(calcState.currentInput ? [calcState.currentInput] : [])],
    [calcState.justEvaluated, calcState.committedTokens, calcState.tokens, calcState.currentInput],
  );
  const varsInKeypadExpr = useMemo(() => extractVariablesFromTokens(activeExprTokens), [activeExprTokens]);

  const hasTextMode = textExpr.trim().length > 0;
  const textEval = useMemo(
    () =>
      hasTextMode
        ? evaluateTextExpression(textExpr, settings.angleUnit, evalEnv, solveTargetVar)
        : null,
    [hasTextMode, textExpr, settings.angleUnit, evalEnv, solveTargetVar],
  );

  const graphTokens = useMemo(
    () =>
      hasTextMode
        ? (textEval?.solverTokens ?? [])
        : activeExprTokens,
    [hasTextMode, textEval?.solverTokens, activeExprTokens],
  );

  const varsInExpr = useMemo(
    () => extractVariablesFromTokens(graphTokens.length > 0 ? graphTokens : activeExprTokens),
    [graphTokens, activeExprTokens],
  );

  const graphModel = useMemo(() => {
    const model = buildGraphModel(graphTokens, settings.angleUnit, solveTargetVar);
    if (!model) return null;
    const rev = hasTextMode ? textEval?.reverseVarMap : undefined;
    if (!rev || Object.keys(rev).length === 0) return model;
    return {
      ...model,
      xLabel: restoreOriginalVariableNames(model.xLabel, rev),
      series1Label: restoreOriginalVariableNames(model.series1Label, rev),
      series2Label: model.series2Label
        ? restoreOriginalVariableNames(model.series2Label, rev)
        : undefined,
      solveSummary: restoreOriginalVariableNames(model.solveSummary, rev),
      markers: model.markers.map((m) => ({
        ...m,
        label: restoreOriginalVariableNames(m.label, rev),
      })),
    };
  }, [graphTokens, settings.angleUnit, solveTargetVar, hasTextMode, textEval?.reverseVarMap]);
  const showGraph = Boolean(graphModel?.plottable && graphVisible);

  const display = getDisplayParts(
    calcState,
    settings.angleUnit,
    settings.livePreviewOnTop,
    solveTargetVar,
  );

  const activeMainValue = hasTextMode
    ? textEval?.ok
      ? textEval.displayText
      : textCommitted
        ? 'Error'
        : '...'
    : display.mainValue;

  const activeFraction = !settings.showFractionOutput
    ? null
    : hasTextMode
      ? textEval?.ok
        ? textEval.fraction
        : null
      : display.fraction;

  const activeSolvedAnswers = useMemo(() => {
    const raw = hasTextMode ? (textEval?.ok ? textEval.solvedAnswers : []) : display.solvedAnswers;
    if (!settings.showFractionOutput) {
      return raw.map((ans) => ans.replace(/\s*\(-?\d+\/\d+\)\s*$/, '').trim());
    }
    return raw.map((ans) => {
      if (ans.includes('(') && ans.includes('/')) return ans;
      const eqIdx = ans.indexOf('=');
      if (eqIdx === -1) return ans;
      const rhs = ans.slice(eqIdx + 1).trim();
      const frac = stringDecimalToFraction(rhs);
      return frac ? `${ans} (${frac.formatted})` : ans;
    });
  }, [settings.showFractionOutput, hasTextMode, textEval, display.solvedAnswers]);

  const formattedMain =
    activeMainValue === 'Error' || activeMainValue === '...'
      ? activeMainValue
      : formatNumberString(activeMainValue);

  const canExport =
    activeMainValue !== 'Error' &&
    activeMainValue !== '...' &&
    (Boolean(hasTextMode && textEval?.ok) ||
      !display.isMutedZero ||
      display.expressionTokens.length > 0);

  const triggerBurst = (kind: 'clear') => {
    if (settings.liteEffectsMode) return;
    burstCounterRef.current += 1;
    setBurstEvent({ id: burstCounterRef.current, kind });
    setClearPulse(true);
    window.setTimeout(() => setClearPulse(false), 320);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => {
      setBurstEvent(null);
      burstTimerRef.current = null;
    }, 390);
  };

  useEffect(() => {
    if (clearTick !== prevClearTickRef.current) {
      prevClearTickRef.current = clearTick;
      if (clearTick > 0) {
        triggerBurst('clear');
        setGraphVisible(true);
      }
    }
  }, [clearTick]);

  useEffect(() => {
    if (evaluateTick !== prevEvalTickRef.current) {
      prevEvalTickRef.current = evaluateTick;
      if (evaluateTick > 0 && !settings.liteEffectsMode) {
        setEvalPulse(true);
        const t = window.setTimeout(() => setEvalPulse(false), 350);
        return () => window.clearTimeout(t);
      }
    }
  }, [evaluateTick, settings.liteEffectsMode]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      if (pasteTimerRef.current) window.clearTimeout(pasteTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const startPasteHold = () => {
    if (display.expressionTokens.length > 0) return;
    if (pasteTimerRef.current) window.clearTimeout(pasteTimerRef.current);
    pasteTimerRef.current = window.setTimeout(() => {
      onPasteNumber();
      pasteTimerRef.current = null;
    }, 360);
  };

  const cancelPasteHold = () => {
    if (pasteTimerRef.current) {
      window.clearTimeout(pasteTimerRef.current);
      pasteTimerRef.current = null;
    }
  };

  const startCopyHold = () => {
    const copyVal = activeMainValue;
    if ((!hasTextMode && display.isMutedZero) || copyVal === 'Error' || copyVal === '...') return;
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      onCopyAnswer(copyVal);
      copyTimerRef.current = null;
    }, 360);
  };

  const cancelCopyHold = () => {
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  const hasKisiMiniCard = Boolean(kisiMiniResult?.matched);

  const showPasteTip =
    !detectiveBanner &&
    !hasKisiMiniCard &&
    !previewSkinId &&
    !tips.pasteTipDismissed &&
    !hasTextMode &&
    display.expressionTokens.length === 0 &&
    display.isMutedZero &&
    !sciOpen &&
    !showLaunchIntro;

  const showEditOperandTip =
    !detectiveBanner &&
    !hasKisiMiniCard &&
    !showGraph &&
    !tips.editOperandTipDismissed &&
    calcState.justEvaluated &&
    calcState.committedTokens.length > 1 &&
    display.hasEditableExpression &&
    !display.isMutedZero &&
    display.mainValue !== 'Error';

  const showCopyTip =
    !detectiveBanner &&
    !hasKisiMiniCard &&
    !showGraph &&
    !showEditOperandTip &&
    !tips.copyTipDismissed &&
    calcState.justEvaluated &&
    !display.isMutedZero &&
    display.mainValue !== 'Error';

  const isReckoning = skin.id === 'reckoning';
  const isMirage = skin.id === 'mirage';
  const isVice6 = skin.id === 'vice6';

  const activeWallpaper = getThemeWallpaper(
    skin.id,
    previewSkinId === skin.id && previewWallpaperId
      ? previewWallpaperId
      : settings.themeWallpapers?.[skin.id],
  );
  const hasPhotoWallpaper = Boolean(activeWallpaper?.src);

  const radialBackdrop = isVice6
    ? 'radial-gradient(circle at 50% 62%, rgba(255,70,162,0.22) 0%, rgba(147,51,234,0.16) 44%, #090314 100%)'
    : isReckoning
      ? 'radial-gradient(circle at 50% 40%, #143D25 0%, #091F12 58%, #040D07 100%)'
      : isMirage
        ? 'radial-gradient(circle at 50% 38%, #8F3B18 0%, #3D1508 60%, #1C0702 100%)'
        : skin.id === 'charcoal'
          ? 'radial-gradient(circle at 50% 36%, #232323 0%, #151515 58%, #0E0E0E 100%)'
        : skin.id === 'newsprint'
          ? 'radial-gradient(circle at 50% 36%, #FAF7EE 0%, #F4F0E6 65%, #ECE6D8 100%)'
          : skin.id === 'dynaprint'
            ? `radial-gradient(circle at 18% 12%, ${skin.accentSoft} 0%, transparent 54%), linear-gradient(165deg, ${skin.sheetBg} 0%, ${skin.canvasBg} 56%, ${skin.studioBg} 100%)`
            : skin.isBlueprint
              ? 'radial-gradient(circle at 50% 38%, rgba(255,255,255,0.06) 0%, transparent 56%, rgba(4,16,58,0.42) 100%)'
              : undefined;

  return (
    <div
      className={`relative flex flex-col h-full w-full select-none overflow-hidden ${
        skin.isBlueprint ? 'bg-blueprint-grid' : ''
      }`}
      style={{
        backgroundColor: skin.canvasBg,
        color: skin.ink,
      }}
      data-skin={skin.id}
    >
      {hasPhotoWallpaper && activeWallpaper?.src ? (
        <>
          <img
            src={activeWallpaper.src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 z-0 w-full h-full object-cover select-none"
            style={{ objectPosition: activeWallpaper.objectPosition || 'center center' }}
            data-testid="theme-wallpaper-bg"
          />
          <div
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background: isVice6
                ? 'linear-gradient(180deg, rgba(14,5,30,0.56) 0%, rgba(16,6,34,0.38) 38%, rgba(14,5,30,0.68) 65%, rgba(10,3,22,0.86) 100%)'
                : 'linear-gradient(180deg, rgba(4,12,7,0.54) 0%, rgba(5,16,9,0.38) 38%, rgba(4,13,8,0.68) 65%, rgba(3,9,5,0.86) 100%)',
            }}
            aria-hidden="true"
          />
        </>
      ) : (
        radialBackdrop && (
          <div
            className="pointer-events-none absolute inset-0 z-0"
            style={{ backgroundImage: radialBackdrop }}
            aria-hidden="true"
          />
        )
      )}

      {/* Top Action Bar */}
      <header className="relative flex items-center justify-between px-5 pt-[max(16px,env(safe-area-inset-top))] pb-1 shrink-0 z-20">
        {previewSkinId ? (
          <>
            <GlassButton
              size="md"
              material="clear"
              tint={0.22}
              glassDisabled={settings.liteEffectsMode}
              icon={<X className="w-4 h-4" />}
              onClick={onExitPreview}
              aria-label="Exit theme preview"
              className="!bg-black/35 !text-white/90"
            />

            <GlassButton
              size="sm"
              material="tinted"
              glassDisabled={settings.liteEffectsMode}
              onClick={onApplyPreview}
              className="font-condensed text-[12px] font-bold tracking-[0.08em] uppercase shadow-lg whitespace-nowrap"
              style={{ backgroundColor: skin.accent, color: skin.accentText }}
            >
              PREVIEWING {previewSkinId === 'vice6' ? 'VICE VI' : previewSkinId.toUpperCase()} • APPLY
            </GlassButton>

            <GlassButton
              size="md"
              material="clear"
              tint={0.06}
              glassDisabled={settings.liteEffectsMode}
              icon={<SlidersHorizontal className="w-[19px] h-[19px]" strokeWidth={1.8} />}
              onClick={onOpenSettings}
              aria-label="Skins and settings"
              className="!bg-transparent !border-transparent !shadow-none"
              style={{ color: skin.inkMuted }}
            />
          </>
        ) : (
          <>
            <GlassButtonGroup aria-label="Calculator tools">
              <GlassButtonGroup
                size="md"
                material="clear"
                tint={0.34}
                optics={{
                  tintColor: skin.isDark ? '#181922' : '#ffffff',
                  borderColor: skin.isDark ? '#ffffff' : '#0f172a',
                  borderAlpha: skin.isDark ? 0.14 : 0.08,
                  mirror: 0,
                  cursorLight: false,
                }}
                glassDisabled={settings.liteEffectsMode}
              >
                <GlassButtonGroupItem
                  reveal="History"
                  onClick={onOpenHistory}
                  aria-label="History"
                  style={{ color: skin.inkMuted }}
                >
                  <Clock className="w-[18px] h-[18px]" strokeWidth={1.85} />
                </GlassButtonGroupItem>

                {settings.scientificAndConverter && (
                  <GlassButtonGroupItem
                    reveal="Sci"
                    active={sciOpen}
                    activeStyle={{
                      backgroundColor: skin.accent,
                      color: skin.accentText,
                    }}
                    onClick={onToggleSci}
                    aria-label="Scientific functions and formula builder"
                    aria-expanded={sciOpen}
                    className="font-bold text-[17px]"
                    style={!sciOpen ? { color: skin.inkMuted } : undefined}
                    data-testid="toggle-sci-btn"
                  >
                    Σ
                  </GlassButtonGroupItem>
                )}

                <GlassButtonGroupItem
                  reveal="Vars"
                  active={varsOpen}
                  activeStyle={{
                    backgroundColor: skin.accent,
                    color: skin.accentText,
                  }}
                  onClick={onToggleVars}
                  aria-label="Variables and constants"
                  aria-expanded={varsOpen}
                  className="font-bold italic text-[16px]"
                  style={!varsOpen ? { color: skin.inkMuted } : undefined}
                >
                  x
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </GlassButtonGroup>

            <GlassButtonGroup
              aria-label="Utilities and settings"
              size="md"
              material="clear"
              tint={0.34}
              optics={{
                tintColor: skin.isDark ? '#181922' : '#ffffff',
                borderColor: skin.isDark ? '#ffffff' : '#0f172a',
                borderAlpha: skin.isDark ? 0.14 : 0.08,
                mirror: 0,
                cursorLight: false,
              }}
              glassDisabled={settings.liteEffectsMode}
            >
              {canExport && (
                <GlassButtonGroupItem
                  onClick={onOpenExport}
                  aria-label="Export expression and result"
                  style={{ color: skin.inkMuted }}
                  data-testid="open-export-btn"
                >
                  <Share className="w-[17px] h-[17px]" strokeWidth={1.85} />
                </GlassButtonGroupItem>
              )}

              {settings.scientificAndConverter && (
                <GlassButtonGroupItem
                  onClick={onOpenConverter}
                  aria-label="Unit converter"
                  style={{ color: skin.inkMuted }}
                >
                  <RulerIcon className="w-[20px] h-[20px]" />
                </GlassButtonGroupItem>
              )}

              <GlassButtonGroupItem
                onClick={onOpenSettings}
                aria-label="Skins and settings"
                style={{ color: skin.inkMuted }}
              >
                <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.9} />
              </GlassButtonGroupItem>
            </GlassButtonGroup>
          </>
        )}
      </header>

      {/* Detective Case Progress / Discovery Pill (anchored cleanly below header bar) */}
      <AnimatePresence mode="wait">
        {detectivePill && !previewSkinId && (
          <motion.div
            key={detectivePill}
            initial={settings.liteEffectsMode ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={settings.liteEffectsMode ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.92 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-1/2 -translate-x-1/2 top-[calc(max(16px,env(safe-area-inset-top))+48px)] z-30"
          >
            <GlassButton
              size="xs"
              material="tinted"
              glassDisabled={settings.liteEffectsMode}
              onClick={onOpenDetectiveCase}
              className="!h-7 !px-3.5 bg-[#C92D22] text-white font-condensed text-[10.5px] font-bold tracking-[0.11em] uppercase shadow-[0_6px_18px_rgba(201,45,34,0.4)] whitespace-nowrap"
              data-testid="detective-pill"
            >
              {detectivePill}
            </GlassButton>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Display Area */}
      <div className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col items-center px-5">
        {/* Theme Live Environments when no photographic wallpaper is selected */}
        {isReckoning && !hasPhotoWallpaper && (
          <ReckoningClockOverlay liteEffectsMode={settings.liteEffectsMode} />
        )}
        {isMirage && <MirageDunesOverlay liteEffectsMode={settings.liteEffectsMode} />}
        {isVice6 && !hasPhotoWallpaper && (
          <ViceMiamiOverlay liteEffectsMode={settings.liteEffectsMode} skyMood={viceSkyMood} />
        )}

        {/* Radial subtle spotlight glow during clear or steady state */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: clearPulse ? 0.65 : isReckoning || isMirage || isVice6 ? 0.25 : 0.18,
            background: `radial-gradient(circle at 50% 48%, ${
              isVice6
                ? 'rgba(255,70,162,0.26)'
                : isReckoning
                  ? 'rgba(60,232,122,0.22)'
                  : isMirage
                    ? 'rgba(255,146,46,0.24)'
                    : skin.isDark
                      ? 'rgba(255,255,255,0.14)'
                      : 'rgba(255,255,255,0.78)'
            } 0%, transparent 65%)`,
          }}
        />

        {/* Expanding Clear Wave Ring when Lite Effects Mode is OFF */}
        <AnimatePresence>
          {clearPulse && !settings.liteEffectsMode && (
            <motion.div
              key={`wave-${clearTick}`}
              initial={{ scale: 0.35, opacity: 0.45 }}
              animate={{ scale: 1.55, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute w-48 h-48 rounded-full border-2 z-10"
              style={{ borderColor: skin.accent }}
            />
          )}
        </AnimatePresence>

        {/* Zero-lag GPU Answer Ripple on '=' evaluation */}
        {evalPulse && !settings.liteEffectsMode && (
          <div
            key={`eval-ring-${evaluateTick}`}
            className="anim-equals-ring pointer-events-none absolute w-52 h-52 rounded-full border-2 z-10"
            style={{ borderColor: skin.accentSoft }}
          />
        )}

        {/* Starburst Rays on 'C' clear */}
        <AnimatePresence>
          {burstEvent && (
            <StarburstOverlay
              key={burstEvent.id}
              kind={burstEvent.kind}
              color={skin.isBlueprint ? '#FFFFFF' : skin.accent}
            />
          )}
        </AnimatePresence>

        {/* Compact interactive GTA VI Emblem when Vice VI theme is active */}
        {isVice6 && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => {
              e.stopPropagation();
              onFeedback('toggle');
              setViceSkyMood((m) => (m + 1) % 3);
            }}
            aria-label="GTA VI Vice City theme badge — tap to shift Miami sky"
            title="Tap to cycle Miami sky mood"
            className="absolute top-1.5 right-5 z-20 p-1 rounded-xl hover:bg-white/10 active:scale-90 transition-[transform,background-color] duration-150 cursor-pointer"
            data-testid="vice6-mini-logo"
          >
            <ViceLogoArt className="w-12 h-7 drop-shadow-[0_2px_8px_rgba(255,70,162,0.55)]" />
          </motion.button>
        )}

        {/* DEG / RAD Pill Toggle when Scientific Mode is Open */}
        <AnimatePresence>
          {sciOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: -4 }}
              transition={{ duration: 0.16 }}
              className="absolute top-2 left-5 z-20"
            >
              <GlassButton
                size="xs"
                material="clear"
                tint={0.28}
                optics={{ mirror: 0, cursorLight: false }}
                glassDisabled={settings.liteEffectsMode}
                onClick={onToggleAngleUnit}
                aria-label={`Angle unit ${settings.angleUnit}`}
                className="!h-6 !px-2.5 text-[11px] font-bold tracking-wider"
                style={{
                  color: skin.accent,
                  backgroundColor: skin.accentSoft,
                }}
              >
                {settings.angleUnit}
              </GlassButton>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Expression Line + Display + Graph Wrapper */}
        <div className="my-auto w-full flex flex-col items-center justify-center py-1">
        <div
          onPointerDown={startPasteHold}
          onPointerUp={cancelPasteHold}
          onPointerLeave={cancelPasteHold}
          onContextMenu={(e) => {
            e.preventDefault();
            onPasteNumber();
          }}
          className="relative z-30 w-full flex flex-col items-center justify-center min-h-[32px] mb-1 px-2"
        >
          {hasTextMode ? (
            <div
              className="max-w-full px-2 text-center font-mono-tabular text-[13.5px] font-medium leading-snug break-all"
              style={{ color: skin.inkMuted }}
              data-testid="top-expression-line"
            >
              {textExpr.trim()}
              {textEval?.ok && !textExpr.includes('=') && (
                <span style={{ color: skin.accent }}> =</span>
              )}
            </div>
          ) : display.expressionTokens.length > 0 ? (
            <div
              className="flex items-center justify-center flex-wrap gap-x-1.5 text-[22px] font-semibold tracking-tight tabular-nums leading-snug"
              data-testid="top-expression-line"
            >
              {display.expressionTokens.map((tok, idx) =>
                tok.isEditableNumber && tok.tokenIndex !== null ? (
                  <button
                    key={`expr-${idx}-${tok.tokenIndex}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectExpressionToken(tok.tokenIndex!);
                      onDismissEditTip();
                    }}
                    aria-label={`Edit number ${tok.text}`}
                    className={`px-1.5 py-0.5 -mx-0.5 rounded-md transition-colors cursor-pointer active:scale-95 ${
                      settings.liteEffectsMode ? '' : 'anim-expr-in'
                    }`}
                    style={{
                      color: tok.isEditing ? skin.accent : skin.ink,
                      backgroundColor: tok.isEditing ? skin.accentSoft : 'transparent',
                      borderBottom: tok.isEditing ? `2px solid ${skin.accent}` : '2px solid transparent',
                    }}
                  >
                    {tok.text}
                  </button>
                ) : (
                  <span
                    key={`expr-${idx}-${tok.text}`}
                    className={settings.liteEffectsMode ? '' : 'anim-expr-in'}
                    style={{ color: tok.isAccent ? skin.accent : skin.ink }}
                  >
                    {tok.text}
                  </span>
                ),
              )}
              {display.previewResult !== null && (
                <span
                  className={`flex items-center gap-1.5 ${
                    settings.liteEffectsMode ? '' : 'anim-expr-in'
                  }`}
                  data-testid="top-live-preview"
                >
                  <span style={{ color: skin.accent }}>=</span>
                  <span style={{ color: skin.inkMuted }}>
                    {formatNumberString(display.previewResult)}
                  </span>
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onPasteNumber}
              aria-label="Top expression line, tap or hold to paste a number"
              className="w-48 h-7 rounded-full opacity-0 hover:opacity-10 transition-opacity cursor-pointer"
              style={{ backgroundColor: skin.ink }}
            />
          )}

          {/* Contextual Tip: Hold top line to paste */}
          <AnimatePresence>
            {showPasteTip && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.94 }}
                transition={{ duration: 0.18 }}
                className="relative mt-1.5 mb-2 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-medium shadow-lg whitespace-nowrap"
                style={{ backgroundColor: skin.toastBg, color: skin.toastText }}
              >
                <span
                  className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45"
                  style={{ backgroundColor: skin.toastBg }}
                />
                <button
                  type="button"
                  onClick={onPasteNumber}
                  className="relative z-10 cursor-pointer hover:underline"
                >
                  Hold the top line to paste a number
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismissPasteTip();
                  }}
                  aria-label="Dismiss paste tip"
                  className="relative z-10 w-5 h-5 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Contextual Tip: Tap any number above to change it */}
          <AnimatePresence>
            {showEditOperandTip && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.94 }}
                transition={{ duration: 0.18 }}
                className="relative mt-2 mb-1 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-medium shadow-lg whitespace-nowrap"
                style={{ backgroundColor: skin.toastBg, color: skin.toastText }}
              >
                <span
                  className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45"
                  style={{ backgroundColor: skin.toastBg }}
                />
                <span className="relative z-10">Tap any number above to change it</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismissEditTip();
                  }}
                  aria-label="Dismiss edit number tip"
                  className="relative z-10 w-5 h-5 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Main Dot-Matrix / Condensed Halftone Display (Interactive 3D Tilt Stage) */}
        <div
          onDoubleClick={() => {
            if (
              detectiveBanner ||
              hasKisiMiniCard ||
              (!hasTextMode && display.isMutedZero) ||
              activeMainValue === 'Error' ||
              activeMainValue === '...'
            ) {
              return;
            }
            onCopyAnswer(activeMainValue);
          }}
          className="relative z-10 w-full flex flex-col items-center justify-center cursor-pointer"
          data-testid="calculator-main-display"
          data-value={
            detectiveBanner
              ? detectiveBanner.headline
              : hasKisiMiniCard
                ? kisiMiniResult?.headline
                : activeMainValue
          }
        >
          {hasKisiMiniCard && kisiMiniResult ? (
            <KisiMiniEasterEggCard
              result={kisiMiniResult}
              skin={skin}
              liteEffectsMode={settings.liteEffectsMode}
              onDismiss={() => onDismissKisiMini?.()}
            />
          ) : (
            <TiltDisplayStage
              liteEffectsMode={settings.liteEffectsMode}
              isMuted={!detectiveBanner && !hasTextMode && display.isMutedZero}
              isHeadline={Boolean(detectiveBanner)}
              onHoldStart={detectiveBanner ? undefined : startCopyHold}
              onHoldCancel={cancelCopyHold}
            >
              {detectiveBanner ? (
                <div
                  className="w-full flex flex-col items-center justify-center"
                  data-testid="detective-headline-banner"
                >
                  <DotMatrixDisplay
                    value={detectiveBanner.headline}
                    skin={skin}
                    legacyFont={settings.legacyFont}
                    liteEffectsMode={settings.liteEffectsMode}
                    isHeadline={true}
                    baseHeight={46}
                    maxWidth={334}
                    evaluateTick={evaluateTick}
                    isEvaluated={true}
                  />
                  {detectiveBanner.subNote && (
                    <div
                      className="mt-1 font-condensed text-[12.5px] font-bold tracking-wide"
                      style={{ color: skin.accent }}
                      data-testid="detective-banner-subnote"
                    >
                      {detectiveBanner.subNote}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={onOpenDetectiveCase}
                    className="mt-1.5 text-center text-[12px] font-medium leading-snug px-4 max-w-[330px] cursor-pointer hover:underline"
                    style={{ color: skin.inkMuted }}
                    data-testid="detective-banner-subtitle"
                  >
                    {detectiveBanner.subtitle}
                  </button>
                </div>
              ) : (
                <DotMatrixDisplay
                  value={formattedMain}
                  skin={skin}
                  legacyFont={settings.legacyFont}
                  liteEffectsMode={settings.liteEffectsMode}
                  isMuted={!hasTextMode && display.isMutedZero}
                  baseHeight={
                    showGraph
                      ? sciOpen || varsOpen
                        ? 56
                        : 82
                      : sciOpen && varsOpen
                        ? 72
                        : sciOpen || varsOpen
                          ? 88
                          : 132
                  }
                  maxWidth={326}
                  evaluateTick={evaluateTick}
                  clearTick={clearTick}
                  replaceTick={replaceTick}
                  isEvaluated={hasTextMode ? Boolean(textEval?.ok) : calcState.justEvaluated}
                />
              )}
            </TiltDisplayStage>
          )}

          {/* Dual Rational Fraction Output alongside messy decimals */}
          {!detectiveBanner && !hasKisiMiniCard && activeFraction && (
            <GlassButton
              size="xs"
              material="clear"
              tint={0.18}
              optics={{ mirror: 0, cursorLight: false }}
              glassDisabled={settings.liteEffectsMode}
              onClick={(e) => {
                e.stopPropagation();
                onCopyAnswer(activeFraction.formatted);
              }}
              aria-label={`Copy exact fraction ${activeFraction.formatted}`}
              className="mt-1 !h-7 !px-3 font-mono-tabular text-[13.5px] font-bold tracking-tight"
              style={{ color: skin.accent }}
              data-testid="dual-fraction-output"
            >
              <span className="opacity-70">=</span>
              <span>{activeFraction.formatted}</span>
            </GlassButton>
          )}

          {/* Error hint in text mode when explicitly submitted */}
          {!detectiveBanner && !hasKisiMiniCard && hasTextMode && textCommitted && !textEval?.ok && textEval?.error && (
            <span className="mt-1 text-[11px] font-medium" style={{ color: skin.inkMuted }}>
              {textEval.error}
            </span>
          )}

          {/* Multiple solutions list when equation yields more than one answer */}
          {!detectiveBanner && !hasKisiMiniCard && activeSolvedAnswers.length > 1 && (
            <div
              className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 px-3 max-w-[340px]"
              data-testid="multi-answer-list"
            >
              {activeSolvedAnswers.map((ans, idx) => (
                <GlassButton
                  key={`${idx}-${ans}`}
                  size="xs"
                  material="clear"
                  tint={0.22}
                  optics={{ mirror: 0, cursorLight: false }}
                  glassDisabled={settings.liteEffectsMode}
                  onClick={(e) => {
                    e.stopPropagation();
                    const copyPart = ans.includes('=') ? ans.split('=').slice(1).join('=').trim() : ans;
                    onCopyAnswer(copyPart);
                  }}
                  className="!h-6 !px-2.5 font-condensed text-[12px] font-bold tracking-wide"
                  style={{
                    backgroundColor: skin.accentSoft,
                    color: skin.accent,
                  }}
                >
                  {ans}
                </GlassButton>
              ))}
            </div>
          )}

          {/* Dynamic Recharts Equation Graph */}
          {showGraph && graphModel && (
            <EquationGraphPanel
              model={graphModel}
              skin={skin}
              liteEffectsMode={settings.liteEffectsMode}
              compact={sciOpen || varsOpen}
              onClose={() => setGraphVisible(false)}
            />
          )}

          {graphModel?.plottable && !graphVisible && (
            <GlassButton
              size="xs"
              material="clear"
              tint={0.24}
              optics={{ mirror: 0, cursorLight: false }}
              glassDisabled={settings.liteEffectsMode}
              icon={<LineChart className="w-3 h-3" />}
              onClick={(e) => {
                e.stopPropagation();
                setGraphVisible(true);
              }}
              aria-label="Show equation graph"
              className="mt-1.5 !h-7 !px-3 font-condensed text-[11px] font-bold tracking-wider uppercase"
              style={{
                backgroundColor: skin.accentSoft,
                color: skin.accent,
              }}
            >
              SHOW GRAPH
            </GlassButton>
          )}

          {/* Contextual Tip: Hold answer to copy */}
          <AnimatePresence>
            {showCopyTip && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.94 }}
                transition={{ duration: 0.18 }}
                className="mt-2 relative z-30 flex items-center gap-2 px-3.5 py-2 rounded-full text-[12px] font-medium shadow-lg whitespace-nowrap"
                style={{ backgroundColor: skin.toastBg, color: skin.toastText }}
              >
                <span
                  className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45"
                  style={{ backgroundColor: skin.toastBg }}
                />
                <button
                  type="button"
                  onClick={() => onCopyAnswer(display.mainValue)}
                  className="cursor-pointer hover:underline"
                >
                  Hold the answer to copy it
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismissCopyTip();
                  }}
                  aria-label="Dismiss copy tip"
                  className="w-4 h-4 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        </div>
      </div>

      {/* Curated Scientific & Formula Drawer (Merged under Σ) */}
      <ExpressionInputBar
        open={sciOpen && settings.scientificAndConverter && !previewSkinId}
        activeTab={sciTab}
        onTabChange={onChangeSciTab}
        hasActiveTextExpr={hasTextMode}
        value={textExpr}
        onChange={onTextExprChange}
        onSubmit={onTextExprSubmit}
        onClear={onTextExprClear}
        onLatexConverted={onLatexConverted}
        onFeedback={onFeedback}
        activeCalcVars={varsInKeypadExpr}
        savedVariables={savedVariables}
        lastAnswer={lastAnswer}
        angleUnit={settings.angleUnit}
        skin={skin}
        liteEffectsMode={settings.liteEffectsMode}
        sciKeypadNode={
          <div className="grid grid-cols-7 gap-y-0.5 py-0.5">
            {/* Row 1 */}
            {[
              {
                id: '2nd',
                ariaLabel: 'Toggle inverse scientific functions',
                onClick: () => {
                  onFeedback('toggle');
                  setSciSecond((v) => !v);
                },
                content: (
                  <motion.span
                    animate={settings.liteEffectsMode ? undefined : { rotate: sciSecond ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="inline-flex"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </motion.span>
                ),
                color: sciSecond ? skin.accent : skin.inkMuted,
              },
              {
                id: sciSecond ? 'x^2' : 'x^y',
                ariaLabel: sciSecond ? 'Square x squared' : 'Power x to the y',
                onClick: () => onScientific(sciSecond ? 'x^2' : 'x^y'),
                content: (
                  <motion.span
                    key={sciSecond ? 'x2' : 'xy'}
                    initial={settings.liteEffectsMode ? false : { rotateX: -75, opacity: 0 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex items-baseline"
                  >
                    <span>x</span>
                    <sup className="text-[10px] font-bold ml-0.5" style={{ color: skin.accent }}>
                      {sciSecond ? '2' : 'y'}
                    </sup>
                  </motion.span>
                ),
                color: skin.ink,
              },
              {
                id: sciSecond ? '³√' : '√',
                ariaLabel: sciSecond ? 'Cube root' : 'Square root',
                onClick: () => onScientific(sciSecond ? '³√' : '√'),
                content: (
                  <motion.span
                    key={sciSecond ? 'cbrt' : 'sqrt'}
                    initial={settings.liteEffectsMode ? false : { rotateX: -75, opacity: 0 }}
                    animate={{ rotateX: 0, opacity: 1 }}
                    transition={{ duration: 0.18 }}
                  >
                    {sciSecond ? '³√' : '√'}
                  </motion.span>
                ),
                color: skin.ink,
              },
              {
                id: '(',
                ariaLabel: 'Open parenthesis',
                onClick: () => onScientific('('),
                content: '(',
                color: skin.ink,
              },
              {
                id: ')',
                ariaLabel: 'Close parenthesis',
                onClick: () => onScientific(')'),
                content: ')',
                color: skin.ink,
              },
              {
                id: 'nPr',
                ariaLabel: 'Permutations nPr',
                onClick: () => onScientific('nPr'),
                content: (
                  <span className="font-condensed text-[14px] font-bold tracking-tight">nPr</span>
                ),
                color: skin.accent,
              },
              {
                id: 'π',
                ariaLabel: 'Pi',
                onClick: () => onScientific('π'),
                content: 'π',
                color: skin.ink,
              },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onPointerDown={() => setPressedSciKey(btn.id)}
                onPointerUp={() => setPressedSciKey(null)}
                onPointerLeave={() => setPressedSciKey(null)}
                onClick={btn.onClick}
                aria-label={btn.ariaLabel}
                className="relative h-9 rounded-xl flex items-center justify-center text-[15px] font-semibold transition-transform active:scale-90 cursor-pointer"
                style={{ color: btn.color }}
              >
                <span
                  className="pointer-events-none absolute inset-1 rounded-xl transition-opacity duration-150"
                  style={{
                    backgroundColor: skin.keyPressBg,
                    opacity: pressedSciKey === btn.id ? 1 : 0,
                  }}
                />
                <span className="relative z-10 flex items-center">{btn.content}</span>
              </button>
            ))}

            {/* Row 2 */}
            {[
              sciSecond ? { key: 'SIN⁻¹', label: 'SIN⁻¹' } : { key: 'SIN', label: 'SIN' },
              sciSecond ? { key: 'COS⁻¹', label: 'COS⁻¹' } : { key: 'COS', label: 'COS' },
              sciSecond ? { key: 'TAN⁻¹', label: 'TAN⁻¹' } : { key: 'TAN', label: 'TAN' },
              sciSecond ? { key: 'e^', label: 'eˣ' } : { key: 'LN', label: 'LN' },
              sciSecond ? { key: '10^', label: '10ˣ' } : { key: 'LOG', label: 'LOG' },
              { key: 'nCr', label: 'nCr', isAccent: true },
              sciSecond ? { key: 'e', label: 'e' } : { key: '!', label: '!' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onPointerDown={() => setPressedSciKey(item.key)}
                onPointerUp={() => setPressedSciKey(null)}
                onPointerLeave={() => setPressedSciKey(null)}
                onClick={() => onScientific(item.key)}
                aria-label={item.key === 'nCr' ? 'Combinations nCr' : item.label}
                className="relative h-9 rounded-xl flex items-center justify-center font-condensed text-[15px] font-semibold tracking-wide transition-transform active:scale-90 cursor-pointer"
                style={{ color: item.isAccent ? skin.accent : skin.ink }}
              >
                <span
                  className="pointer-events-none absolute inset-1 rounded-xl transition-opacity duration-150"
                  style={{
                    backgroundColor: skin.keyPressBg,
                    opacity: pressedSciKey === item.key ? 1 : 0,
                  }}
                />
                <motion.span
                  key={item.key}
                  initial={settings.liteEffectsMode ? false : { rotateX: -75, opacity: 0 }}
                  animate={{ rotateX: 0, opacity: 1 }}
                  transition={{ duration: 0.18 }}
                  className="relative z-10"
                >
                  {item.label}
                </motion.span>
              </button>
            ))}
          </div>
        }
      />

      {/* Expandable Variables & Constants Drawer */}
      <AnimatePresence initial={false}>
        {varsOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={settings.liteEffectsMode ? { duration: 0.1 } : SPRING_DRAWER}
            className="relative z-10 px-4 shrink-0 will-change-[transform,opacity]"
            data-testid="variables-constants-drawer"
          >
            <div
              className="flex flex-col gap-1.5 py-2 px-2 rounded-2xl mb-1"
              style={{ backgroundColor: skin.sciDrawerBg }}
            >
              {/* Compact header + graph & target variable selector */}
              <div className="flex items-center justify-between gap-2 px-1.5">
                <span
                  className="font-condensed text-[10px] font-bold tracking-[0.14em] uppercase"
                  style={{ color: skin.inkMuted }}
                >
                  VARIABLES & CONSTANTS
                </span>
                <GlassButtonGroup
                  size="xs"
                  material="clear"
                  tint={skin.isDark ? 0.42 : 0.68}
                  optics={{
                    tintColor: skin.isDark ? '#181922' : '#ffffff',
                    borderColor: skin.isDark ? '#ffffff' : '#0f172a',
                    borderAlpha: skin.isDark ? 0.14 : 0.08,
                    mirror: 0,
                    cursorLight: false,
                  }}
                  glassDisabled={settings.liteEffectsMode}
                  aria-label="Graph and solve variable options"
                >
                  <GlassButtonGroupItem
                    active={graphVisible}
                    activeStyle={{
                      backgroundColor: skin.accentSoft,
                      color: skin.accent,
                    }}
                    onClick={() => setGraphVisible((v) => !v)}
                    aria-label="Toggle equation graph"
                    className="gap-1 !px-2 font-condensed text-[10px] font-bold tracking-wider uppercase"
                    style={!graphVisible ? { color: skin.inkMuted } : undefined}
                  >
                    <LineChart className="w-2.5 h-2.5" />
                    <span>GRAPH</span>
                  </GlassButtonGroupItem>
                  <GlassButtonGroupItem
                    active={Boolean(solveTargetVar)}
                    activeStyle={{
                      backgroundColor: skin.accentSoft,
                      color: skin.accent,
                    }}
                    onClick={() => onCycleSolveTargetVar(varsInExpr)}
                    aria-label="Cycle variable to solve for"
                    className="!px-2 font-condensed text-[10px] font-bold tracking-wider uppercase"
                    style={!solveTargetVar ? { color: skin.inkMuted } : undefined}
                  >
                    SOLVE FOR: {solveTargetVar ?? 'AUTO'}
                  </GlassButtonGroupItem>
                </GlassButtonGroup>
              </div>

              {/* Row 1: 8 symbolic variables + equation '=' and system ',' */}
              <div className="grid grid-cols-10 gap-0.5">
                {EQUATION_VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onVariableOrConstant(v)}
                    aria-label={`Variable ${v}`}
                    className="h-8 rounded-lg flex items-center justify-center font-semibold italic text-[16px] cursor-pointer active:scale-90 transition-transform"
                    style={{
                      color: varsInExpr.includes(v) ? skin.accent : skin.ink,
                      backgroundColor: varsInExpr.includes(v) ? skin.accentSoft : 'transparent',
                    }}
                  >
                    {v}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onVariableOrConstant('=')}
                  aria-label="Equation equals sign"
                  className="h-8 rounded-lg flex items-center justify-center font-bold text-[16px] cursor-pointer active:scale-90 transition-transform"
                  style={{ color: skin.accent, backgroundColor: skin.accentSoft }}
                >
                  =
                </button>
                <button
                  type="button"
                  onClick={() => onVariableOrConstant(',')}
                  aria-label="System equation separator comma"
                  className="h-8 rounded-lg flex items-center justify-center font-bold text-[16px] cursor-pointer active:scale-90 transition-transform"
                  style={{ color: skin.accent, backgroundColor: skin.accentSoft }}
                >
                  ,
                </button>
              </div>

              {/* Row 2: 8 mathematical & scientific constants */}
              <div className="grid grid-cols-8 gap-0.5">
                {MATH_CONSTANTS.map((c) => (
                  <button
                    key={c.symbol}
                    type="button"
                    onClick={() => onVariableOrConstant(c.symbol)}
                    title={`${c.label} (${c.value})`}
                    aria-label={`Constant ${c.label}`}
                    className="h-9 rounded-lg flex flex-col items-center justify-center cursor-pointer active:scale-90 transition-transform leading-none"
                    style={{ color: skin.ink }}
                  >
                    <span className="text-[14px] font-bold">{c.symbol}</span>
                    <span className="text-[8px] opacity-55 mt-0.5 tabular-nums">{c.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 4 x 5 Keypad (memoized for zero typing lag) */}
      <motion.div
        initial={!launchIntroFromOpaque && showLaunchIntro ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.34,
          delay: !launchIntroFromOpaque && showLaunchIntro ? 0.14 : 0,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="relative z-10 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-1 shrink-0"
      >
        <MainKeypadGrid
          skin={skin}
          hasPhotoWallpaper={hasPhotoWallpaper}
          hasTextMode={hasTextMode}
          evaluateTick={evaluateTick}
          liteEffectsMode={settings.liteEffectsMode}
          onDigit={onDigit}
          onOperator={onOperator}
          onPercent={onPercent}
          onToggleSign={onToggleSign}
          onBackspace={onBackspace}
          onClear={onClear}
          onEquals={onEquals}
          onTextExprSubmit={onTextExprSubmit}
        />
      </motion.div>
    </div>
  );
};

interface MainKeypadGridProps {
  skin: SkinTheme;
  hasPhotoWallpaper: boolean;
  hasTextMode: boolean;
  evaluateTick: number;
  liteEffectsMode: boolean;
  onDigit: (d: string) => void;
  onOperator: (op: string) => void;
  onPercent: () => void;
  onToggleSign: () => void;
  onBackspace: () => void;
  onClear: () => void;
  onEquals: (triggerEl?: Element | null) => void;
  onTextExprSubmit: (triggerEl?: Element | null) => void;
}

const KEY_LAYOUT: Array<{ id: string; label: string; kind: 'fn' | 'num' | 'op'; ariaLabel: string }> = [
  { id: 'C', label: 'C', kind: 'fn', ariaLabel: 'Clear' },
  { id: '%', label: '%', kind: 'fn', ariaLabel: '%' },
  { id: 'BS', label: 'BS', kind: 'fn', ariaLabel: 'Backspace' },
  { id: '÷', label: '÷', kind: 'op', ariaLabel: '÷' },
  { id: '7', label: '7', kind: 'num', ariaLabel: '7' },
  { id: '8', label: '8', kind: 'num', ariaLabel: '8' },
  { id: '9', label: '9', kind: 'num', ariaLabel: '9' },
  { id: '×', label: '×', kind: 'op', ariaLabel: '×' },
  { id: '4', label: '4', kind: 'num', ariaLabel: '4' },
  { id: '5', label: '5', kind: 'num', ariaLabel: '5' },
  { id: '6', label: '6', kind: 'num', ariaLabel: '6' },
  { id: '-', label: '−', kind: 'op', ariaLabel: '−' },
  { id: '1', label: '1', kind: 'num', ariaLabel: '1' },
  { id: '2', label: '2', kind: 'num', ariaLabel: '2' },
  { id: '3', label: '3', kind: 'num', ariaLabel: '3' },
  { id: '+', label: '+', kind: 'op', ariaLabel: '+' },
  { id: '0', label: '0', kind: 'num', ariaLabel: '0' },
  { id: '.', label: '.', kind: 'num', ariaLabel: '.' },
  { id: '+/-', label: '+/-', kind: 'fn', ariaLabel: 'Toggle sign' },
  { id: '=', label: '=', kind: 'op', ariaLabel: 'Equals' },
];

const MainKeypadGrid: React.FC<MainKeypadGridProps> = React.memo(({
  skin,
  hasPhotoWallpaper,
  hasTextMode,
  evaluateTick,
  liteEffectsMode,
  onDigit,
  onOperator,
  onPercent,
  onToggleSign,
  onBackspace,
  onClear,
  onEquals,
  onTextExprSubmit,
}) => {
  const dispatchKey = (id: string, triggerEl?: Element | null) => {
    switch (id) {
      case 'C':
        onClear();
        break;
      case '%':
        onPercent();
        break;
      case 'BS':
        onBackspace();
        break;
      case '+/-':
        onToggleSign();
        break;
      case '=':
        if (hasTextMode) onTextExprSubmit(triggerEl);
        else onEquals(triggerEl);
        break;
      case '÷':
      case '×':
      case '-':
      case '+':
        onOperator(id);
        break;
      default:
        onDigit(id);
        break;
    }
  };

  return (
    <div className="grid grid-cols-4 gap-1 contain-card">
      {KEY_LAYOUT.map((k) => {
        const isOp = k.kind === 'op';
        const isFn = k.kind === 'fn';

        if (k.id === '=') {
          return (
            <button
              key={k.id}
              type="button"
              data-glass-host={liteEffectsMode ? undefined : ''}
              onPointerDown={(e) => {
                e.currentTarget.setAttribute('data-pressed', 'true');
              }}
              onPointerUp={(e) => {
                e.currentTarget.removeAttribute('data-pressed');
              }}
              onPointerCancel={(e) => {
                e.currentTarget.removeAttribute('data-pressed');
              }}
              onPointerLeave={(e) => {
                e.currentTarget.removeAttribute('data-pressed');
              }}
              onClick={(e) => dispatchKey(k.id, e.currentTarget)}
              aria-label={k.ariaLabel}
              className="calc-key relative h-[clamp(44px,6.6dvh,54px)] w-full max-w-[76px] mx-auto my-auto rounded-full flex items-center justify-center cursor-pointer shadow-sm"
              style={{
                backgroundColor: skin.accent,
                color: skin.accentText,
              }}
              data-testid="keypad-equals-btn"
            >
              {!liteEffectsMode && (
                <GlassLayer
                  material="tinted"
                  tint={0.88}
                  pulse={evaluateTick}
                  pulseHold={0.28}
                  ignoreGlobalDisable
                />
              )}
              <span
                className="relative z-10 font-condensed leading-none tabular-nums text-[30px] sm:text-[32px] font-bold"
                style={{ scale: 'var(--glass-bend, 1)' } as React.CSSProperties}
              >
                {k.label}
              </span>
            </button>
          );
        }

        return (
          <button
            key={k.id}
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setAttribute('data-pressed', 'true');
            }}
            onPointerUp={(e) => {
              e.currentTarget.removeAttribute('data-pressed');
            }}
            onPointerCancel={(e) => {
              e.currentTarget.removeAttribute('data-pressed');
            }}
            onPointerLeave={(e) => {
              e.currentTarget.removeAttribute('data-pressed');
            }}
            onClick={() => dispatchKey(k.id)}
            aria-label={k.ariaLabel}
            className="calc-key relative h-[clamp(46px,7.1dvh,60px)] flex items-center justify-center cursor-pointer"
          >
            {/* Tactile circular key press halo via zero-render GPU compositor */}
            <span
              className="calc-key-halo pointer-events-none absolute w-[52px] h-[52px] rounded-full"
              style={{
                backgroundColor: isOp ? skin.accentSoft : skin.keyPressBg,
              }}
            />
            {k.id === 'BS' ? (
              <BackspaceIcon color={skin.inkMuted} />
            ) : (
              <span
                className={`relative z-10 font-condensed leading-none tabular-nums ${
                  k.id === '+/-'
                    ? 'text-[23px] sm:text-[25px] tracking-tight'
                    : 'text-[30px] sm:text-[32px]'
                }`}
                style={{
                  color: isOp ? skin.accent : isFn ? skin.inkMuted : skin.ink,
                  fontWeight: isOp ? 700 : 600,
                  textShadow: hasPhotoWallpaper ? '0 2px 10px rgba(0,0,0,0.65)' : undefined,
                }}
              >
                {k.label}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
});

MainKeypadGrid.displayName = 'MainKeypadGrid';

interface TiltDisplayStageProps {
  liteEffectsMode: boolean;
  isMuted: boolean;
  isHeadline: boolean;
  onHoldStart?: () => void;
  onHoldCancel?: () => void;
  children: React.ReactNode;
}

const TiltDisplayStage: React.FC<TiltDisplayStageProps> = ({
  liteEffectsMode,
  isMuted,
  isHeadline,
  onHoldStart,
  onHoldCancel,
  children,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const pointerDownRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const pendingCoordsRef = useRef<{ clientX: number; clientY: number } | null>(null);

  const applyTiltStyles = (normX: number, normY: number, isTilting: boolean) => {
    const el = stageRef.current;
    if (!el) return;
    const baseShadowDx = isMuted ? 2.4 : isHeadline ? 3.8 : 3.6;
    const baseShadowDy = isMuted ? 3.0 : isHeadline ? 4.6 : 4.4;
    const effect = computeDisplayTiltEffect({
      normX,
      normY,
      isTilting,
      liteEffectsMode,
      baseShadowDx,
      baseShadowDy,
    });
    el.style.setProperty('--tilt-transform', effect.transform);
    el.style.setProperty('--tilt-shadow-tx', `${effect.shadowShiftX}px`);
    el.style.setProperty('--tilt-shadow-ty', `${effect.shadowShiftY}px`);
    el.style.setProperty('--tilt-bp-tx', `${effect.blueprintShiftX}px`);
    el.style.setProperty('--tilt-bp-ty', `${effect.blueprintShiftY}px`);
    el.setAttribute('data-tilt-active', !liteEffectsMode && isTilting ? 'true' : 'false');
  };

  useEffect(() => {
    if (liteEffectsMode) {
      applyTiltStyles(0, 0, false);
    }
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [liteEffectsMode]);

  const scheduleTiltFromPointer = (clientX: number, clientY: number) => {
    if (liteEffectsMode) return;
    pendingCoordsRef.current = { clientX, clientY };
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const el = stageRef.current;
      const coords = pendingCoordsRef.current;
      if (!el || !coords) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(-1, Math.min(1, ((coords.clientX - rect.left) / rect.width - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((coords.clientY - rect.top) / rect.height - 0.5) * 2));
      applyTiltStyles(nx, ny, true);
    });
  };

  const resetTilt = () => {
    startPtRef.current = null;
    pointerDownRef.current = false;
    pendingCoordsRef.current = null;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    onHoldCancel?.();
    applyTiltStyles(0, 0, false);
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={(e) => {
        startPtRef.current = { x: e.clientX, y: e.clientY };
        pointerDownRef.current = true;
        onHoldStart?.();
        if (!liteEffectsMode) {
          scheduleTiltFromPointer(e.clientX, e.clientY);
        }
      }}
      onPointerMove={(e) => {
        if (startPtRef.current) {
          const dist = Math.hypot(
            e.clientX - startPtRef.current.x,
            e.clientY - startPtRef.current.y,
          );
          if (dist > 8) {
            onHoldCancel?.();
          }
        }
        if (!liteEffectsMode && (pointerDownRef.current || e.buttons > 0 || e.pointerType === 'mouse')) {
          scheduleTiltFromPointer(e.clientX, e.clientY);
        }
      }}
      onPointerUp={resetTilt}
      onPointerCancel={resetTilt}
      onPointerLeave={resetTilt}
      className={`w-full flex flex-col items-center justify-center ${
        liteEffectsMode ? 'touch-pan-y' : 'touch-none'
      }`}
      data-testid="tilt-display-stage"
      data-tilt-active="false"
    >
      {children}
    </div>
  );
};

const StarburstOverlay: React.FC<{ kind: 'clear'; color: string }> = ({
  color,
}) => {
  const rays = BURST_RAYS_CLEAR;
  const travel = 92;
  const durMs = 360;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-visible"
      aria-hidden="true"
    >
      {rays.map((ray, i) => (
        <span
          key={i}
          className="anim-starburst-ray absolute left-1/2 top-1/2 origin-left rounded-full"
          style={
            {
              width: `${ray.length}px`,
              height: `${ray.width + 0.35}px`,
              backgroundColor: color,
              '--ray-angle': `${ray.angle}deg`,
              '--ray-start': `${ray.rStart}px`,
              '--ray-end': `${ray.rStart + travel}px`,
              '--ray-dur': `${durMs}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

export const BackspaceIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width="26" height="20" viewBox="0 0 26 20" fill="none" aria-hidden="true">
    <path
      d="M8.5 2.5H22C23.1046 2.5 24 3.39543 24 4.5V15.5C24 16.6046 23.1046 17.5 22 17.5H8.5L2 10L8.5 2.5Z"
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path
      d="M13 7.2L18.2 12.4M18.2 7.2L13 12.4"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

export const RulerIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="2.5"
      y="7"
      width="19"
      height="10"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path
      d="M7 7V11.5M10.5 7V10M14 7V11.5M17.5 7V10"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);
