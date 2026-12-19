import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Field } from '@ui-sdk/react/field';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, ClipboardPaste, CornerDownLeft, Sparkles, X } from 'lucide-react';
import {
  GlassActionButton,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassInput,
  GlassInputError,
  followGlass,
} from '@/components/liquid-glass';
import { AngleUnit, SkinTheme } from '../types/calculator';
import { SPRING_DRAWER } from '../logic/motionPhysics';
import { parseEssentialAiTrigger } from '../logic/essentialAi';
import { analyzeKisiMiniSentiment, detectKisiMiniTarget } from '../logic/kisiMiniEasterEgg';
import { convertLatexToExpression, looksLikeLatex } from '../logic/latex';
import {
  AutoSuggestionItem,
  HighlightTokenKind,
  extractDefinedVariablesForSuggest,
  getAutoSuggestions,
  tokenizeHighlightedMath,
} from '../logic/mathText';

export type SciDrawerTab =
  | 'sci'
  | 'equation'
  | 'fraction'
  | 'sum'
  | 'integral'
  | 'derivative'
  | 'product';

export type ComposerMode = Exclude<SciDrawerTab, 'sci'>;

interface ExpressionInputBarProps {
  open: boolean;
  activeTab: SciDrawerTab;
  onTabChange: (tab: SciDrawerTab) => void;
  sciKeypadNode: React.ReactNode;
  hasActiveTextExpr: boolean;
  value: string;
  onChange: (next: string) => void;
  onSubmit: (triggerEl?: Element | null, opts?: { skipSweep?: boolean; noFlush?: boolean }) => void;
  onClear: () => void;
  onLatexConverted: (converted: string) => void;
  onFeedback: (kind: 'digit' | 'operator' | 'toggle') => void;
  activeCalcVars: string[];
  savedVariables?: Record<string, number>;
  lastAnswer: string | null;
  angleUnit: AngleUnit;
  skin: SkinTheme;
  liteEffectsMode: boolean;
}

const STUDENT_EXAMPLES = [
  { label: '2x + 5 = 13', desc: 'Linear' },
  { label: 'x² - 5x + 6 = 0', desc: 'Quadratic' },
  { label: '2x + y = 7, x - y = 2', desc: 'System' },
  { label: 'a = 3; b = 4; √(a² + b²)', desc: 'Multi-step' },
];

const QUICK_MATH_KEYS = [
  { label: 'x', insert: 'x' },
  { label: 'y', insert: 'y' },
  { label: '=', insert: ' = ' },
  { label: '(', insert: '(' },
  { label: ')', insert: ')' },
  { label: 'x²', insert: '²' },
  { label: '√', insert: '√(' },
  { label: '/', insert: ' / ' },
  { label: ';', insert: '; ' },
];

const SOLVE_SWEEP_GREEN = ['#009646', '#35ba00', '#8ceb5a', '#c4ff78'] as const;

export const ExpressionInputBar: React.FC<ExpressionInputBarProps> = ({
  open,
  activeTab,
  onTabChange,
  sciKeypadNode,
  hasActiveTextExpr,
  value,
  onChange,
  onSubmit,
  onClear,
  onLatexConverted,
  onFeedback,
  activeCalcVars,
  savedVariables = {},
  lastAnswer,
  angleUnit,
  skin,
  liteEffectsMode,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const latexFieldRef = useRef<HTMLDivElement | null>(null);
  const exprFieldRef = useRef<HTMLDivElement | null>(null);

  const [latexOpen, setLatexOpen] = useState(false);
  const [latexDraft, setLatexDraft] = useState('');
  const [latexError, setLatexError] = useState(false);
  const [exprError, setExprError] = useState(false);

  // Visual Fraction Builder State
  const [fracNum, setFracNum] = useState('3x + 1');
  const [fracDen, setFracDen] = useState('2');
  const [fracEq, setFracEq] = useState('5');

  // Visual Sum / Product Builder State
  const [loopFormula, setLoopFormula] = useState('k²');
  const [loopVar, setLoopVar] = useState('k');
  const [loopFrom, setLoopFrom] = useState('1');
  const [loopTo, setLoopTo] = useState('10');

  // Visual Integral Builder State
  const [intFormula, setIntFormula] = useState('x²');
  const [intVar, setIntVar] = useState('x');
  const [intFrom, setIntFrom] = useState('0');
  const [intTo, setIntTo] = useState('3');

  // Visual Derivative Builder State
  const [derivFormula, setDerivFormula] = useState('x³ + 2x');
  const [derivVar, setDerivVar] = useState('x');
  const [derivAt, setDerivAt] = useState('2');

  const [isFocused, setIsFocused] = useState(false);
  const [cursorPos, setCursorPos] = useState(0);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [typeTick, setTypeTick] = useState(0);
  const [typingActive, setTypingActive] = useState(false);
  const typingTimerRef = useRef<number | null>(null);

  const getSubmitAnchorEl = () =>
    typeof document !== 'undefined'
      ? document.querySelector(
          '[data-testid="equation-solve-glass-btn"], [data-testid="text-expr-submit"], [data-testid="fraction-solve-glass-btn"], [data-testid="loop-solve-glass-btn"], [data-testid="integral-solve-glass-btn"], [data-testid="derivative-solve-glass-btn"]',
        )
      : null;

  const renderSolveButton = (ariaLabel: string, testId?: string) => {
    if (liteEffectsMode) {
      return (
        <GlassButton
          size="sm"
          material="tinted"
          glassDisabled
          onClick={(e) => onSubmit(e.currentTarget)}
          aria-label={ariaLabel}
          className="font-condensed text-[12px] font-bold tracking-wider uppercase shrink-0"
          style={{ backgroundColor: skin.accent, color: skin.accentText }}
          data-testid={testId}
        >
          Solve
        </GlassButton>
      );
    }

    const aiMatched = activeTab === 'equation' && parseEssentialAiTrigger(value).triggered;
    const targetKind = activeTab === 'equation' && !aiMatched ? detectKisiMiniTarget(value) : null;
    const sentimentKind = targetKind ? analyzeKisiMiniSentiment(value) : null;
    const solveSweepColors = aiMatched
      ? (['#4f46e5', '#6366f1', '#38bdf8', '#c7d2fe'] as const)
      : sentimentKind === 'negative'
        ? (['#dc2626', '#f97316', '#facc15', '#fef08a'] as const)
        : sentimentKind === 'positive'
          ? (['#ec4899', '#f472b6', '#fbbf24', '#fde68a'] as const)
          : SOLVE_SWEEP_GREEN;

    return (
      <GlassActionButton
        resetAfter={1200}
        resetKey={`${activeTab}:${value}`}
        size="sm"
        material="tinted"
        aria-label={ariaLabel}
        className="bg-neutral-900 text-white data-[state=success]:bg-[#30d158] data-[state=success]:text-neutral-950 dark:bg-white dark:text-neutral-900 dark:data-[state=success]:bg-[#30d158] dark:data-[state=success]:text-neutral-950"
        pendingLabel="Solving"
        successLabel="Solved"
        onAction={() => new Promise((done) => setTimeout(done, 40))}
        icon={<ArrowUp strokeWidth={2.2} />}
        sweep={{
          from: 'center',
          surface: 'dark',
          colors: solveSweepColors,
          tune: {
            gather: 0,
            snap: 0,
            letGo: 180,
            wave: {
              anticipation: 0.03,
              travel: 0.92,
              easeX1: 0.22,
              easeY1: 0.7,
              easeX2: 0.34,
              easeY2: 1,
              rimFade: 0.78,
              hairlineLinger: 0.14,
              hairlineFade: 0.62,
              particleLife: 0.85,
              particleCount: 38,
              strength: 0.74,
              blur: 7,
              blurAhead: 34,
              blurBehind: 54,
              amplitude: 16,
              lensWidth: 76,
              swell: 11,
            },
          },
          change: () => onSubmit(undefined, { skipSweep: true, noFlush: true }),
        }}
        data-testid={testId}
      >
        Solve
      </GlassActionButton>
    );
  };

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!latexError) return;
    const t = window.setTimeout(() => setLatexError(false), 2000);
    return () => window.clearTimeout(t);
  }, [latexError]);

  useEffect(() => {
    if (!exprError) return;
    const t = window.setTimeout(() => setExprError(false), 2000);
    return () => window.clearTimeout(t);
  }, [exprError]);

  const triggerTypingGlow = () => {
    setTypeTick((t) => t + 1);
    if (liteEffectsMode) return;
    setTypingActive(true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      setTypingActive(false);
      typingTimerRef.current = null;
    }, 220);
  };

  const buildGuidedExpr = (
    targetMode: ComposerMode,
    overrides?: Partial<{
      fracNum: string;
      fracDen: string;
      fracEq: string;
      loopFormula: string;
      loopVar: string;
      loopFrom: string;
      loopTo: string;
      intFormula: string;
      intVar: string;
      intFrom: string;
      intTo: string;
      derivFormula: string;
      derivVar: string;
      derivAt: string;
    }>,
  ): string => {
    const fn = overrides?.fracNum ?? fracNum;
    const fd = overrides?.fracDen ?? fracDen;
    const fe = overrides?.fracEq ?? fracEq;
    const lf = overrides?.loopFormula ?? loopFormula;
    const lv = overrides?.loopVar ?? loopVar;
    const lfrom = overrides?.loopFrom ?? loopFrom;
    const lto = overrides?.loopTo ?? loopTo;
    const inf = overrides?.intFormula ?? intFormula;
    const inv = overrides?.intVar ?? intVar;
    const infrom = overrides?.intFrom ?? intFrom;
    const into = overrides?.intTo ?? intTo;
    const df = overrides?.derivFormula ?? derivFormula;
    const dv = overrides?.derivVar ?? derivVar;
    const da = overrides?.derivAt ?? derivAt;

    if (targetMode === 'fraction') {
      const top = fn.trim();
      const bot = fd.trim();
      if (!top || !bot) return '';
      const wrappedTop = /^[A-Za-z0-9_.]+$/.test(top) ? top : `(${top})`;
      const wrappedBot = /^[A-Za-z0-9_.]+$/.test(bot) ? bot : `(${bot})`;
      return fe.trim() ? `${wrappedTop} / ${wrappedBot} = ${fe.trim()}` : `${wrappedTop} / ${wrappedBot}`;
    }
    if (targetMode === 'sum') {
      if (!lf.trim() || !lv.trim() || !lfrom.trim() || !lto.trim()) return '';
      return `Σ(${lf.trim()}, ${lv.trim()}, ${lfrom.trim()}, ${lto.trim()})`;
    }
    if (targetMode === 'product') {
      if (!lf.trim() || !lv.trim() || !lfrom.trim() || !lto.trim()) return '';
      return `Π(${lf.trim()}, ${lv.trim()}, ${lfrom.trim()}, ${lto.trim()})`;
    }
    if (targetMode === 'integral') {
      if (!inf.trim() || !inv.trim() || !infrom.trim() || !into.trim()) return '';
      return `∫(${inf.trim()}, ${inv.trim()}, ${infrom.trim()}, ${into.trim()})`;
    }
    if (targetMode === 'derivative') {
      if (!df.trim() || !dv.trim() || !da.trim()) return '';
      return `d/dx(${df.trim()}, ${dv.trim()}, ${da.trim()})`;
    }
    return value;
  };

  const switchMode = (nextMode: SciDrawerTab) => {
    onFeedback('toggle');
    onTabChange(nextMode);
    setLatexOpen(false);
    if (nextMode !== 'sci' && nextMode !== 'equation') {
      const generated = buildGuidedExpr(nextMode);
      if (generated) onChange(generated);
    }
  };

  const definedVarNames = useMemo(
    () =>
      extractDefinedVariablesForSuggest(
        value,
        activeCalcVars,
        lastAnswer,
        angleUnit,
        savedVariables,
      ).map((d) => d.name),
    [value, activeCalcVars, lastAnswer, angleUnit, savedVariables],
  );

  const highlightedSegments = useMemo(
    () => tokenizeHighlightedMath(value, definedVarNames),
    [value, definedVarNames],
  );

  const suggestions = useMemo(
    () =>
      isFocused && activeTab === 'equation' && !latexOpen
        ? getAutoSuggestions(
            value,
            cursorPos,
            activeCalcVars,
            lastAnswer,
            angleUnit,
            savedVariables,
          )
        : { prefix: '', replaceStart: cursorPos, items: [] },
    [isFocused, activeTab, latexOpen, value, cursorPos, activeCalcVars, lastAnswer, angleUnit, savedVariables],
  );

  useEffect(() => {
    setActiveSuggestionIdx(-1);
  }, [suggestions.prefix, suggestions.items.length]);

  const syncScroll = () => {
    if (inputRef.current && highlightRef.current) {
      highlightRef.current.scrollLeft = inputRef.current.scrollLeft;
    }
  };

  const updateCursor = () => {
    if (inputRef.current) {
      setCursorPos(inputRef.current.selectionStart ?? value.length);
      syncScroll();
    }
  };

  const insertAtCursor = (snippet: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    triggerTypingGlow();
    onFeedback('operator');

    requestAnimationFrame(() => {
      if (!inputRef.current) return;
      inputRef.current.focus();
      const pos = start + snippet.length;
      inputRef.current.setSelectionRange(pos, pos);
      setCursorPos(pos);
      syncScroll();
    });
  };

  const applySuggestion = (item: AutoSuggestionItem) => {
    const before = value.slice(0, suggestions.replaceStart);
    const after = value.slice(cursorPos);
    const next = before + item.insertText + after;
    const nextCursor = before.length + item.insertText.length;
    onChange(next);
    triggerTypingGlow();
    onFeedback('toggle');
    setActiveSuggestionIdx(-1);

    requestAnimationFrame(() => {
      if (!inputRef.current) return;
      inputRef.current.focus();
      inputRef.current.setSelectionRange(nextCursor, nextCursor);
      setCursorPos(nextCursor);
      syncScroll();
    });
  };

  const applyLatexString = (rawLatex: string) => {
    const trimmed = rawLatex.trim();
    if (!trimmed) {
      setLatexError(true);
      onLatexConverted('');
      return;
    }
    setLatexError(false);
    const converted = looksLikeLatex(trimmed) ? convertLatexToExpression(trimmed) : trimmed;
    onChange(converted);
    onTabChange('equation');
    setLatexOpen(false);
    setLatexDraft('');
    triggerTypingGlow();
    if (looksLikeLatex(trimmed)) {
      onLatexConverted(converted);
    }
    requestAnimationFrame(() => {
      if (!inputRef.current) return;
      inputRef.current.focus();
      inputRef.current.setSelectionRange(converted.length, converted.length);
      setCursorPos(converted.length);
    });
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    if (looksLikeLatex(pasted)) {
      e.preventDefault();
      const converted = convertLatexToExpression(pasted);
      if (converted) {
        insertAtCursor(converted);
        onLatexConverted(converted);
      }
    }
  };

  const handleClipboardLatexBtn = async () => {
    onFeedback('toggle');
    let clip = '';
    try {
      if (navigator.clipboard?.readText) {
        clip = (await navigator.clipboard.readText()) || '';
      }
    } catch {
      clip = '';
    }
    if (clip.trim()) {
      applyLatexString(clip);
    } else {
      setLatexOpen((v) => !v);
    }
  };

  const getSegmentStyle = (kind: HighlightTokenKind): React.CSSProperties => {
    switch (kind) {
      case 'structure':
        return { color: skin.accent, fontWeight: 700 };
      case 'operator':
        return { color: skin.accent, fontWeight: 600 };
      case 'function':
        return { color: skin.isDark ? '#7DD3FC' : '#0369A1', fontWeight: 600 };
      case 'variable':
        return {
          color: skin.isDark ? '#FDE047' : '#92400E',
          fontStyle: 'italic',
          fontWeight: 600,
        };
      case 'constant':
        return { color: skin.isDark ? '#C4B5FD' : '#6D28D9', fontWeight: 600 };
      case 'paren':
      case 'separator':
        return { color: skin.inkMuted };
      case 'number':
      case 'text':
      default:
        return { color: skin.ink };
    }
  };

  const drawerGlassTint = skin.isDark ? 0.42 : 0.68;
  const drawerGlassOptics = {
    tintColor: skin.isDark ? '#181922' : '#ffffff',
    borderColor: skin.isDark ? '#ffffff' : '#0f172a',
    borderAlpha: skin.isDark ? 0.14 : 0.08,
    mirror: 0,
    cursorLight: false,
  } as const;

  const boxStyle: React.CSSProperties = {
    backgroundColor: skin.canvasBg,
    color: skin.ink,
    borderColor: skin.divider,
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.985 }}
          transition={liteEffectsMode ? { duration: 0.1 } : SPRING_DRAWER}
          className="relative z-20 px-4 shrink-0 will-change-[transform,opacity]"
          data-testid="sci-and-formula-drawer"
        >
          {/* Variable & Function Auto-Suggestion Popover */}
          <AnimatePresence>
            {isFocused && activeTab === 'equation' && !latexOpen && suggestions.items.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 5, scale: 0.98 }}
                transition={liteEffectsMode ? { duration: 0.1 } : SPRING_DRAWER}
                className="absolute bottom-full left-4 right-4 mb-1.5 rounded-xl border shadow-xl overflow-hidden z-40"
                style={{
                  backgroundColor: skin.cardBg,
                  borderColor: skin.divider,
                }}
                data-testid="expr-autosuggest-popover"
                role="listbox"
                aria-label="Variable and math suggestions"
              >
                <div className="divide-y" style={{ borderColor: skin.divider }}>
                  {suggestions.items.map((item, idx) => {
                    const isSelected = idx === activeSuggestionIdx;
                    return (
                      <button
                        key={`${item.category}-${item.label}-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applySuggestion(item);
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                        style={{
                          backgroundColor: isSelected ? skin.accentSoft : 'transparent',
                          borderColor: skin.divider,
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="font-mono-tabular text-[13px] font-bold truncate"
                            style={{
                              color: item.category === 'variable' ? skin.accent : skin.ink,
                            }}
                          >
                            {item.label}
                          </span>
                          <span className="text-[11px] truncate" style={{ color: skin.inkMuted }}>
                            {item.detail}
                          </span>
                        </div>
                        <span
                          className="font-condensed text-[10px] font-bold tracking-wider uppercase shrink-0"
                          style={{ color: skin.inkMuted }}
                        >
                          {item.category === 'variable'
                            ? 'VAR'
                            : item.category === 'constant'
                              ? 'CONST'
                              : item.category === 'structure'
                                ? 'STRUCT'
                                : 'FN'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className="flex flex-col gap-2 p-2 rounded-2xl mb-1.5"
            style={{ backgroundColor: skin.sciDrawerBg }}
          >
            {/* Curated Mode Selector: Sci Keys | Formula & Equation Builders | LaTeX */}
            <GlassButtonGroup
              aria-label="Math input modes"
              className="w-full justify-between pb-1.5 border-b"
              style={{ borderColor: skin.divider }}
            >
              <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar py-0.5">
                <GlassButtonGroup
                  size="xs"
                  material="clear"
                  tint={drawerGlassTint}
                  optics={drawerGlassOptics}
                  glassDisabled={liteEffectsMode}
                >
                  {(
                    [
                      { id: 'sci', label: 'Sci', aria: 'Scientific keys' },
                      { id: 'equation', label: 'Type', aria: 'Type equation or expression' },
                      { id: 'fraction', label: 'a/b', aria: 'Visual fraction builder' },
                      { id: 'sum', label: 'Σ', aria: 'Summation builder' },
                      { id: 'integral', label: '∫', aria: 'Integral builder' },
                      { id: 'derivative', label: 'd/dx', aria: 'Derivative builder' },
                      { id: 'product', label: 'Π', aria: 'Product builder' },
                    ] as Array<{ id: SciDrawerTab; label: string; aria: string }>
                  ).map((tab, idx) => {
                    const active = activeTab === tab.id && !latexOpen;
                    const showTextDot =
                      tab.id === 'equation' && hasActiveTextExpr && activeTab !== 'equation';
                    return (
                      <React.Fragment key={tab.id}>
                        {idx === 1 && (
                          <span
                            className="mx-0.5 h-3.5 w-[1px] shrink-0"
                            style={{ backgroundColor: skin.divider }}
                            aria-hidden="true"
                          />
                        )}
                        <GlassButtonGroupItem
                          active={active}
                          activeStyle={{
                            backgroundColor: skin.accent,
                            color: skin.accentText,
                          }}
                          onClick={() => switchMode(tab.id)}
                          aria-label={tab.aria}
                          className={`relative font-condensed text-[12px] font-bold tracking-wide ${
                            showTextDot ? '!pl-2 !pr-3' : '!px-2'
                          }`}
                          style={!active ? { color: skin.inkMuted } : undefined}
                          data-testid={`composer-mode-${tab.id}`}
                        >
                          {tab.label}
                          {showTextDot && (
                            <span
                              className="absolute top-1.5 right-1 w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: skin.accent }}
                              aria-hidden="true"
                            />
                          )}
                        </GlassButtonGroupItem>
                      </React.Fragment>
                    );
                  })}
                </GlassButtonGroup>
              </div>

              <GlassButtonGroup
                size="xs"
                material="clear"
                tint={drawerGlassTint}
                optics={drawerGlassOptics}
                glassDisabled={liteEffectsMode}
                className="shrink-0"
              >
                <GlassButtonGroupItem
                  active={latexOpen}
                  activeStyle={{
                    backgroundColor: skin.accentSoft,
                    color: skin.accent,
                  }}
                  onClick={() => {
                    onFeedback('toggle');
                    setLatexOpen((v) => !v);
                  }}
                  title="Paste or convert LaTeX code"
                  className="gap-1 !px-2.5 font-condensed text-[11px] font-bold tracking-wider uppercase"
                  style={!latexOpen ? { color: skin.inkMuted } : undefined}
                  data-testid="toggle-latex-helper-btn"
                >
                  <ClipboardPaste className="w-3 h-3" />
                  <span>LaTeX</span>
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </GlassButtonGroup>

            {/* Curated Drawer Body */}
            {latexOpen ? (
              <Field
                ref={latexFieldRef}
                invalid={latexError}
                className="space-y-1.5"
                data-testid="latex-converter-panel"
              >
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 min-w-0">
                    <GlassInput
                      size="sm"
                      tint={drawerGlassTint}
                      optics={drawerGlassOptics}
                      glassDisabled={liteEffectsMode}
                      value={latexDraft}
                      onValueChange={(next) => {
                        setLatexDraft(next);
                        if (latexError) setLatexError(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyLatexString(latexDraft);
                        }
                      }}
                      placeholder="Paste LaTeX, e.g. \frac{3x+1}{2}=5"
                      aria-label="Paste LaTeX expression to convert"
                      className="rounded-xl"
                      style={{ color: skin.ink }}
                      inputClassName="font-mono-tabular text-[12.5px]"
                      inputStyle={{ color: skin.ink }}
                      data-testid="latex-paste-input"
                    />
                  </div>
                  <GlassButton
                    size="sm"
                    material="clear"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    glassDisabled={liteEffectsMode}
                    onClick={() => void handleClipboardLatexBtn()}
                    className="!h-8 !px-3 rounded-xl font-condensed text-[11px] font-bold tracking-wider uppercase"
                    style={{ color: skin.ink }}
                  >
                    Paste
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    material="tinted"
                    glassDisabled={liteEffectsMode}
                    onClick={() => applyLatexString(latexDraft)}
                    className="!h-8 !px-3 rounded-xl font-condensed text-[11px] font-bold tracking-wider uppercase"
                    style={{ backgroundColor: skin.accent, color: skin.accentText }}
                    data-testid="latex-convert-apply"
                  >
                    Convert
                  </GlassButton>
                </div>
                <GlassInputError
                  onShownChange={() => {
                    if (latexFieldRef.current) followGlass(latexFieldRef.current);
                  }}
                >
                  Enter or paste LaTeX first
                </GlassInputError>
                <p className="text-[10.5px] px-0.5" style={{ color: skin.inkMuted }}>
                  Converts LaTeX into simple readable math ready to edit and solve.
                </p>
              </Field>
            ) : activeTab === 'sci' ? (
              sciKeypadNode
            ) : activeTab === 'equation' ? (
              <div className="space-y-1.5">
                {/* Free-Form Syntax-Highlighted GlassInput */}
                <Field ref={exprFieldRef} invalid={exprError}>
                  <GlassInput
                    size="md"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    glassDisabled={liteEffectsMode}
                    clearable={false}
                    className="rounded-2xl !px-3"
                    style={{
                      color: skin.ink,
                      boxShadow:
                        typingActive && !liteEffectsMode ? `0 0 0 2px ${skin.accentSoft}` : undefined,
                    }}
                    ref={inputRef}
                    type="text"
                    value={value}
                    onValueChange={(next) => {
                      onChange(next);
                      if (exprError) setExprError(false);
                    }}
                    onChange={(e) => {
                      setCursorPos(e.target.selectionStart ?? e.target.value.length);
                      triggerTypingGlow();
                      onFeedback('digit');
                      requestAnimationFrame(syncScroll);
                    }}
                    onFocus={() => {
                      setIsFocused(true);
                      updateCursor();
                    }}
                    onBlur={() => {
                      window.setTimeout(() => setIsFocused(false), 120);
                    }}
                    onClick={updateCursor}
                    onKeyUp={updateCursor}
                    onScroll={syncScroll}
                    onPaste={handlePaste}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab' && suggestions.items.length > 0) {
                        e.preventDefault();
                        const target =
                          activeSuggestionIdx >= 0
                            ? suggestions.items[activeSuggestionIdx]
                            : suggestions.items[0];
                        applySuggestion(target);
                        return;
                      }
                      if (e.key === 'ArrowDown' && suggestions.items.length > 0) {
                        e.preventDefault();
                        setActiveSuggestionIdx((i) => (i + 1) % suggestions.items.length);
                        return;
                      }
                      if (e.key === 'ArrowUp' && suggestions.items.length > 0) {
                        e.preventDefault();
                        setActiveSuggestionIdx((i) =>
                          i <= 0 ? suggestions.items.length - 1 : i - 1,
                        );
                        return;
                      }
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (activeSuggestionIdx >= 0 && suggestions.items[activeSuggestionIdx]) {
                          applySuggestion(suggestions.items[activeSuggestionIdx]);
                        } else if (!value.trim()) {
                          setExprError(true);
                        } else {
                          onSubmit(getSubmitAnchorEl());
                        }
                        return;
                      }
                      if (e.key === 'Escape') {
                        setActiveSuggestionIdx(-1);
                      }
                    }}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    aria-label="Equation and multi-step math input"
                    data-testid="text-expression-input"
                    inputClassName="h-10 font-mono-tabular text-[13.5px] font-medium leading-[22px] tracking-normal text-transparent p-0 m-0"
                    inputStyle={{ caretColor: skin.accent }}
                    overlay={
                      <div
                        ref={highlightRef}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre font-mono-tabular text-[13.5px] font-medium leading-[22px] tracking-normal"
                      >
                        {value.length === 0 ? (
                          <span className="truncate opacity-55" style={{ color: skin.inkMuted }}>
                            e.g. 2x + 5 = 13 or a=3; b=4; √(a²+b²)
                          </span>
                        ) : (
                          highlightedSegments.map((seg, idx) => {
                            const isTrailing = idx === highlightedSegments.length - 1;
                            return (
                              <span
                                key={
                                  isTrailing
                                    ? `trail-${idx}-${typeTick}`
                                    : `seg-${idx}-${seg.text}`
                                }
                                className={
                                  isTrailing && !liteEffectsMode && typeTick > 0
                                    ? 'anim-expr-type'
                                    : undefined
                                }
                                style={getSegmentStyle(seg.kind)}
                              >
                                {seg.text}
                              </span>
                            );
                          })
                        )}
                      </div>
                    }
                    end={
                      value.length > 0 ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <GlassButton
                            size="xs"
                            material="clear"
                            tint={drawerGlassTint}
                            optics={drawerGlassOptics}
                            glassDisabled={liteEffectsMode}
                            icon={<X className="w-3.5 h-3.5" />}
                            onClick={() => {
                              onFeedback('toggle');
                              onClear();
                              inputRef.current?.focus();
                            }}
                            aria-label="Clear expression"
                            className="!size-7 rounded-full"
                            style={{ color: skin.inkMuted }}
                            data-testid="text-expr-clear"
                          />
                          <GlassButton
                            size="xs"
                            material="tinted"
                            glassDisabled={liteEffectsMode}
                            icon={<CornerDownLeft className="w-3.5 h-3.5" />}
                            onClick={(e) => onSubmit(e.currentTarget)}
                            aria-label="Solve expression"
                            className="!size-7 rounded-full"
                            style={{ backgroundColor: skin.accent, color: skin.accentText }}
                            data-testid="text-expr-submit"
                          />
                        </div>
                      ) : undefined
                    }
                  />
                  <GlassInputError
                    onShownChange={() => {
                      if (exprFieldRef.current) followGlass(exprFieldRef.current);
                    }}
                  >
                    Type an expression or equation first
                  </GlassInputError>
                </Field>

                {/* Quick Student Math Symbol Strip */}
                <div className="max-w-full overflow-x-auto no-scrollbar py-0.5">
                  <GlassButtonGroup
                    size="xs"
                    material="clear"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    glassDisabled={liteEffectsMode}
                    aria-label="Quick math symbols"
                  >
                    {QUICK_MATH_KEYS.map((k) => (
                      <GlassButtonGroupItem
                        key={k.label}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => insertAtCursor(k.insert)}
                        className="!min-w-[30px] !px-2 font-mono-tabular text-[12px] font-bold"
                        style={{
                          color:
                            k.label === '=' || k.label === 'x' || k.label === 'y'
                              ? skin.accent
                              : skin.ink,
                        }}
                      >
                        {k.label}
                      </GlassButtonGroupItem>
                    ))}
                  </GlassButtonGroup>
                </div>

                {/* 1-Tap Friendly Examples When Empty, or GlassActionButton Solve Bar When Typed */}
                {value.trim().length === 0 ? (
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-0.5">
                    <span
                      className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider shrink-0 pr-0.5"
                      style={{ color: skin.inkMuted }}
                    >
                      <Sparkles className="w-3 h-3" style={{ color: skin.accent }} />
                      Try:
                    </span>
                    {STUDENT_EXAMPLES.map((ex) => (
                      <button
                        key={ex.desc}
                        type="button"
                        onClick={() => {
                          onFeedback('toggle');
                          onChange(ex.label);
                          setExprError(false);
                          triggerTypingGlow();
                        }}
                        className="h-6 px-2.5 rounded-full border text-[11px] font-medium shrink-0 cursor-pointer transition-[transform,background-color] duration-150 hover:bg-black/8 dark:hover:bg-white/12 active:scale-95"
                        style={{
                          color: skin.ink,
                          borderColor: skin.divider,
                          backgroundColor: skin.canvasBg,
                        }}
                        data-testid={`example-${ex.desc.toLowerCase()}`}
                      >
                        {ex.desc}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10.5px] font-medium truncate" style={{ color: skin.inkMuted }}>
                      Press Enter or Solve for final answer wave
                    </span>
                    {renderSolveButton('Solve typed expression', 'equation-solve-glass-btn')}
                  </div>
                )}
              </div>
            ) : activeTab === 'fraction' ? (
              /* Textbook Visual Stacked Fraction Builder */
              <div className="flex items-center gap-2.5" data-testid="visual-fraction-builder">
                <div className="flex-1 flex flex-col items-center gap-1">
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={fracNum}
                    onValueChange={(next) => {
                      setFracNum(next);
                      onChange(buildGuidedExpr('fraction', { fracNum: next }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSubmit(getSubmitAnchorEl());
                    }}
                    placeholder="Top (e.g. 3x + 1)"
                    aria-label="Fraction numerator"
                    className="rounded-xl"
                    style={{ color: skin.ink }}
                    inputClassName="text-center font-mono-tabular text-[13px]"
                    inputStyle={{ color: skin.ink }}
                  />
                  <div className="w-full h-[2px] rounded-full" style={{ backgroundColor: skin.ink }} />
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={fracDen}
                    onValueChange={(next) => {
                      setFracDen(next);
                      onChange(buildGuidedExpr('fraction', { fracDen: next }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSubmit(getSubmitAnchorEl());
                    }}
                    placeholder="Bottom (e.g. 2)"
                    aria-label="Fraction denominator"
                    className="rounded-xl"
                    style={{ color: skin.ink }}
                    inputClassName="text-center font-mono-tabular text-[13px]"
                    inputStyle={{ color: skin.ink }}
                  />
                </div>

                <span className="font-bold text-[18px]" style={{ color: skin.accent }}>
                  =
                </span>

                <GlassInput
                  size="sm"
                  tint={drawerGlassTint}
                  optics={drawerGlassOptics}
                  clearable={false}
                  glassDisabled={liteEffectsMode}
                  type="text"
                  value={fracEq}
                  onValueChange={(next) => {
                    setFracEq(next);
                    onChange(buildGuidedExpr('fraction', { fracEq: next }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onSubmit(getSubmitAnchorEl());
                  }}
                  placeholder="Optional"
                  aria-label="Equals right hand side"
                  className="!w-20 !h-9 !px-2 rounded-xl shrink-0"
                  style={{ color: skin.ink }}
                  inputClassName="text-center font-mono-tabular text-[13px]"
                  inputStyle={{ color: skin.ink }}
                />

                {renderSolveButton('Solve fraction', 'fraction-solve-glass-btn')}
              </div>
            ) : activeTab === 'sum' || activeTab === 'product' ? (
              /* Textbook Visual Summation / Product Builder */
              <div className="flex items-center gap-2" data-testid="visual-loop-builder">
                <div className="flex flex-col items-center gap-0.5 shrink-0">
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={loopTo}
                    onValueChange={(next) => {
                      setLoopTo(next);
                      onChange(buildGuidedExpr(activeTab, { loopTo: next }));
                    }}
                    placeholder="To"
                    aria-label="Upper bound"
                    className="!w-14 !h-6 !px-1 rounded-lg"
                    style={{ color: skin.ink }}
                    inputClassName="text-center font-mono-tabular text-[11px]"
                    inputStyle={{ color: skin.ink }}
                  />
                  <span
                    className="text-[22px] font-bold leading-none select-none"
                    style={{ color: skin.accent }}
                  >
                    {activeTab === 'sum' ? 'Σ' : 'Π'}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <GlassInput
                      size="sm"
                      tint={drawerGlassTint}
                      optics={drawerGlassOptics}
                      clearable={false}
                      glassDisabled={liteEffectsMode}
                      type="text"
                      value={loopVar}
                      onValueChange={(next) => {
                        setLoopVar(next);
                        onChange(buildGuidedExpr(activeTab, { loopVar: next }));
                      }}
                      aria-label="Loop variable"
                      className="!w-7 !h-6 !px-0.5 rounded-lg"
                      style={{ color: skin.ink }}
                      inputClassName="text-center font-mono-tabular text-[11px]"
                      inputStyle={{ color: skin.ink }}
                    />
                    <span className="text-[11px] font-bold" style={{ color: skin.inkMuted }}>
                      =
                    </span>
                    <GlassInput
                      size="sm"
                      tint={drawerGlassTint}
                      optics={drawerGlassOptics}
                      clearable={false}
                      glassDisabled={liteEffectsMode}
                      type="text"
                      value={loopFrom}
                      onValueChange={(next) => {
                        setLoopFrom(next);
                        onChange(buildGuidedExpr(activeTab, { loopFrom: next }));
                      }}
                      aria-label="Start value"
                      className="!w-9 !h-6 !px-0.5 rounded-lg"
                      style={{ color: skin.ink }}
                      inputClassName="text-center font-mono-tabular text-[11px]"
                      inputStyle={{ color: skin.ink }}
                    />
                  </div>
                </div>

                <div className="flex-1 space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider" style={{ color: skin.inkMuted }}>
                    Formula ({activeTab === 'sum' ? 'Sum' : 'Product'} term)
                  </label>
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={loopFormula}
                    onValueChange={(next) => {
                      setLoopFormula(next);
                      onChange(buildGuidedExpr(activeTab, { loopFormula: next }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSubmit(getSubmitAnchorEl());
                    }}
                    placeholder="e.g. k²"
                    aria-label="Formula expression"
                    className="!h-9 rounded-xl"
                    style={{ color: skin.ink }}
                    inputClassName="font-mono-tabular text-[13px]"
                    inputStyle={{ color: skin.ink }}
                  />
                </div>

                <div className="self-end">
                  {renderSolveButton(
                    activeTab === 'sum' ? 'Solve summation' : 'Solve product',
                    'loop-solve-glass-btn',
                  )}
                </div>
              </div>
            ) : activeTab === 'integral' ? (
              /* Textbook Visual Definite Integral Builder */
              <div className="flex items-center gap-2" data-testid="visual-integral-builder">
                <div className="flex flex-col items-center gap-0.5 shrink-0">
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={intTo}
                    onValueChange={(next) => {
                      setIntTo(next);
                      onChange(buildGuidedExpr('integral', { intTo: next }));
                    }}
                    placeholder="b"
                    aria-label="Upper limit"
                    className="!w-12 !h-6 !px-1 rounded-lg"
                    style={{ color: skin.ink }}
                    inputClassName="text-center font-mono-tabular text-[11px]"
                    inputStyle={{ color: skin.ink }}
                  />
                  <span
                    className="text-[24px] font-bold leading-none select-none"
                    style={{ color: skin.accent }}
                  >
                    ∫
                  </span>
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={intFrom}
                    onValueChange={(next) => {
                      setIntFrom(next);
                      onChange(buildGuidedExpr('integral', { intFrom: next }));
                    }}
                    placeholder="a"
                    aria-label="Lower limit"
                    className="!w-12 !h-6 !px-1 rounded-lg"
                    style={{ color: skin.ink }}
                    inputClassName="text-center font-mono-tabular text-[11px]"
                    inputStyle={{ color: skin.ink }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={intFormula}
                    onValueChange={(next) => {
                      setIntFormula(next);
                      onChange(buildGuidedExpr('integral', { intFormula: next }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSubmit(getSubmitAnchorEl());
                    }}
                    placeholder="e.g. x²"
                    aria-label="Integrand expression"
                    className="!h-9 rounded-xl"
                    style={{ color: skin.ink }}
                    inputClassName="font-mono-tabular text-[13px]"
                    inputStyle={{ color: skin.ink }}
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono-tabular text-[13px] font-bold" style={{ color: skin.inkMuted }}>
                    d
                  </span>
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={intVar}
                    onValueChange={(next) => {
                      setIntVar(next);
                      onChange(buildGuidedExpr('integral', { intVar: next }));
                    }}
                    aria-label="Integration variable"
                    className="!w-8 !h-9 !px-1 rounded-xl"
                    style={{ color: skin.ink }}
                    inputClassName="text-center font-mono-tabular text-[13px]"
                    inputStyle={{ color: skin.ink }}
                  />
                </div>

                {renderSolveButton('Solve integral', 'integral-solve-glass-btn')}
              </div>
            ) : (
              /* Textbook Visual Derivative Builder */
              <div className="flex items-center gap-2" data-testid="visual-derivative-builder">
                <div className="flex flex-col items-center shrink-0 font-mono-tabular text-[12px] font-bold">
                  <span style={{ color: skin.accent }}>d</span>
                  <div className="w-9 h-[1.5px] my-0.5" style={{ backgroundColor: skin.ink }} />
                  <div className="flex items-center gap-0.5">
                    <span style={{ color: skin.accent }}>d</span>
                    <GlassInput
                      size="sm"
                      tint={drawerGlassTint}
                      optics={drawerGlassOptics}
                      clearable={false}
                      glassDisabled={liteEffectsMode}
                      type="text"
                      value={derivVar}
                      onValueChange={(next) => {
                        setDerivVar(next);
                        onChange(buildGuidedExpr('derivative', { derivVar: next }));
                      }}
                      aria-label="Derivative variable"
                      className="!w-7 !h-6 !px-0.5 rounded-lg"
                      style={{ color: skin.ink }}
                      inputClassName="text-center font-mono-tabular text-[11px]"
                      inputStyle={{ color: skin.ink }}
                    />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={derivFormula}
                    onValueChange={(next) => {
                      setDerivFormula(next);
                      onChange(buildGuidedExpr('derivative', { derivFormula: next }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSubmit(getSubmitAnchorEl());
                    }}
                    placeholder="e.g. x³ + 2x"
                    aria-label="Function to differentiate"
                    className="!h-9 rounded-xl"
                    style={{ color: skin.ink }}
                    inputClassName="font-mono-tabular text-[13px]"
                    inputStyle={{ color: skin.ink }}
                  />
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-[11px] font-bold" style={{ color: skin.inkMuted }}>
                    at
                  </span>
                  <GlassInput
                    size="sm"
                    tint={drawerGlassTint}
                    optics={drawerGlassOptics}
                    clearable={false}
                    glassDisabled={liteEffectsMode}
                    type="text"
                    value={derivAt}
                    onValueChange={(next) => {
                      setDerivAt(next);
                      onChange(buildGuidedExpr('derivative', { derivAt: next }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onSubmit(getSubmitAnchorEl());
                    }}
                    aria-label="Evaluate derivative at point"
                    className="!w-11 !h-9 !px-1 rounded-xl"
                    style={{ color: skin.ink }}
                    inputClassName="text-center font-mono-tabular text-[13px]"
                    inputStyle={{ color: skin.ink }}
                  />
                </div>

                {renderSolveButton('Solve derivative', 'derivative-solve-glass-btn')}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
