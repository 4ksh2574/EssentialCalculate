import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { History, SlidersHorizontal, X, ArrowLeftRight } from 'lucide-react';
import {
  AngleUnit,
  SettingsState,
  SkinTheme,
  TipsState,
} from '../types/calculator';
import { CalcState, formatNumberString, getDisplayParts } from '../logic/calculator';
import { DotMatrixDisplay } from './DotMatrixDisplay';

interface CalculatorViewProps {
  calcState: CalcState;
  skin: SkinTheme;
  settings: SettingsState;
  tips: TipsState;
  showLaunchIntro: boolean;
  sciOpen: boolean;
  onToggleSci: () => void;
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
  onEquals: () => void;
  onScientific: (key: string) => void;
  onPasteNumber: () => void;
  onCopyAnswer: (val: string) => void;
  onDismissPasteTip: () => void;
  onDismissCopyTip: () => void;
}

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  calcState,
  skin,
  settings,
  tips,
  showLaunchIntro,
  sciOpen,
  onToggleSci,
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
  onPasteNumber,
  onCopyAnswer,
  onDismissPasteTip,
  onDismissCopyTip,
}) => {
  const [sciSecond, setSciSecond] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [clearPulse, setClearPulse] = useState(false);

  const pasteTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const display = getDisplayParts(calcState, settings.angleUnit, settings.livePreviewOnTop);
  const formattedMain =
    display.mainValue === 'Error' ? 'Error' : formatNumberString(display.mainValue);

  const handleKeyPress = (id: string, action: () => void) => {
    setPressedKey(id);
    window.setTimeout(() => setPressedKey((prev) => (prev === id ? null : prev)), 130);
    action();
  };

  const handleClearAction = () => {
    if (!settings.liteEffectsMode) {
      setClearPulse(true);
      window.setTimeout(() => setClearPulse(false), 260);
    }
    handleKeyPress('C', onClear);
  };

  const startPasteHold = () => {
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
    if (display.isMutedZero || display.mainValue === 'Error') return;
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      onCopyAnswer(display.mainValue);
      copyTimerRef.current = null;
    }, 360);
  };

  const cancelCopyHold = () => {
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  const mainKeys = [
    [
      { id: 'C', label: 'C', kind: 'fn', onClick: handleClearAction },
      { id: '%', label: '%', kind: 'fn', onClick: () => handleKeyPress('%', onPercent) },
      { id: 'BS', label: 'BS', kind: 'fn', onClick: () => handleKeyPress('BS', onBackspace) },
      { id: '÷', label: '÷', kind: 'op', onClick: () => handleKeyPress('÷', () => onOperator('÷')) },
    ],
    [
      { id: '7', label: '7', kind: 'num', onClick: () => handleKeyPress('7', () => onDigit('7')) },
      { id: '8', label: '8', kind: 'num', onClick: () => handleKeyPress('8', () => onDigit('8')) },
      { id: '9', label: '9', kind: 'num', onClick: () => handleKeyPress('9', () => onDigit('9')) },
      { id: '×', label: '×', kind: 'op', onClick: () => handleKeyPress('×', () => onOperator('×')) },
    ],
    [
      { id: '4', label: '4', kind: 'num', onClick: () => handleKeyPress('4', () => onDigit('4')) },
      { id: '5', label: '5', kind: 'num', onClick: () => handleKeyPress('5', () => onDigit('5')) },
      { id: '6', label: '6', kind: 'num', onClick: () => handleKeyPress('6', () => onDigit('6')) },
      { id: '-', label: '−', kind: 'op', onClick: () => handleKeyPress('-', () => onOperator('-')) },
    ],
    [
      { id: '1', label: '1', kind: 'num', onClick: () => handleKeyPress('1', () => onDigit('1')) },
      { id: '2', label: '2', kind: 'num', onClick: () => handleKeyPress('2', () => onDigit('2')) },
      { id: '3', label: '3', kind: 'num', onClick: () => handleKeyPress('3', () => onDigit('3')) },
      { id: '+', label: '+', kind: 'op', onClick: () => handleKeyPress('+', () => onOperator('+')) },
    ],
    [
      { id: '0', label: '0', kind: 'num', onClick: () => handleKeyPress('0', () => onDigit('0')) },
      { id: '.', label: '.', kind: 'num', onClick: () => handleKeyPress('.', () => onDigit('.')) },
      { id: '+/-', label: '+/-', kind: 'fn', onClick: () => handleKeyPress('+/-', onToggleSign) },
      { id: '=', label: '=', kind: 'op', onClick: () => handleKeyPress('=', onEquals) },
    ],
  ];

  const showPasteTip = !tips.pasteTipDismissed && display.expressionTokens.length === 0 && display.isMutedZero && !sciOpen;
  const showCopyTip =
    !tips.copyTipDismissed &&
    calcState.justEvaluated &&
    !display.isMutedZero &&
    display.mainValue !== 'Error';

  return (
    <div
      className={`relative flex flex-col h-full w-full select-none transition-colors duration-300 ${
        skin.isBlueprint ? 'bg-blueprint-grid' : ''
      }`}
      style={{ backgroundColor: skin.canvasBg, color: skin.ink }}
    >
      {/* Top Action Bar */}
      <header className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0 z-20">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenHistory}
            aria-label="History"
            className="w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{ color: skin.inkMuted }}
          >
            <History className="w-[21px] h-[21px]" strokeWidth={1.9} />
          </button>

          {settings.scientificAndConverter && (
            <button
              type="button"
              onClick={onToggleSci}
              aria-label="Scientific mode"
              aria-expanded={sciOpen}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer font-bold text-[18px]"
              style={{
                backgroundColor: sciOpen ? skin.accent : 'transparent',
                color: sciOpen ? skin.accentText : skin.inkMuted,
              }}
            >
              Σ
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          {settings.scientificAndConverter && (
            <button
              type="button"
              onClick={onOpenConverter}
              aria-label="Unit converter"
              className="w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
              style={{ color: skin.inkMuted }}
            >
              <RulerIcon className="w-[22px] h-[22px]" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Skins and settings"
            className="w-11 h-11 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
            style={{ color: skin.inkMuted }}
          >
            <SlidersHorizontal className="w-[20px] h-[20px]" strokeWidth={1.9} />
          </button>
        </div>
      </header>

      {/* Display Area */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-5 min-h-[175px]">
        {/* Radial subtle spotlight glow during clear or initial launch */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: clearPulse ? 0.55 : 0.18,
            background: `radial-gradient(circle at 50% 48%, ${
              skin.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.72)'
            } 0%, transparent 65%)`,
          }}
        />

        {/* DEG / RAD Pill Toggle when Scientific Mode is Open */}
        <AnimatePresence>
          {sciOpen && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.85, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: -4 }}
              transition={{ duration: 0.16 }}
              onClick={onToggleAngleUnit}
              aria-label={`Angle unit ${settings.angleUnit}`}
              className="absolute top-2 left-6 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider cursor-pointer active:scale-95 transition-transform"
              style={{
                border: `1.5px solid ${skin.accent}`,
                color: skin.accent,
                backgroundColor: skin.accentSoft,
              }}
            >
              {settings.angleUnit}
            </motion.button>
          )}
        </AnimatePresence>

        {/* Top Expression Line (Hold or click to paste) */}
        <div
          onPointerDown={startPasteHold}
          onPointerUp={cancelPasteHold}
          onPointerLeave={cancelPasteHold}
          onContextMenu={(e) => {
            e.preventDefault();
            onPasteNumber();
          }}
          className="relative z-30 w-full flex flex-col items-center justify-center min-h-[34px] mb-2 px-2"
        >
          {display.expressionTokens.length > 0 ? (
            <div className="flex items-center justify-center flex-wrap gap-x-1.5 text-[20px] font-semibold tracking-tight tabular-nums leading-snug">
              {display.expressionTokens.map((tok, idx) => (
                <span
                  key={`${tok.text}-${idx}`}
                  style={{ color: tok.isAccent ? skin.accent : skin.ink }}
                >
                  {tok.text}
                </span>
              ))}
              {display.previewResult !== null && (
                <span className="flex items-center gap-1.5">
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
                {/* Upward triangle caret */}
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
        </div>

        {/* Main Dot-Matrix / Geometric Number Display */}
        <div
          onPointerDown={startCopyHold}
          onPointerUp={cancelCopyHold}
          onPointerLeave={cancelCopyHold}
          onDoubleClick={() => {
            if (!display.isMutedZero && display.mainValue !== 'Error') {
              onCopyAnswer(display.mainValue);
            }
          }}
          className="relative z-10 w-full flex flex-col items-center justify-center cursor-pointer"
          data-testid="calculator-main-display"
          data-value={display.mainValue}
        >
          <DotMatrixDisplay
            value={formattedMain}
            skin={skin}
            legacyFont={settings.legacyFont}
            liteEffectsMode={settings.liteEffectsMode}
            isMuted={display.isMutedZero}
            baseHeight={sciOpen ? 92 : 114}
            maxWidth={340}
          />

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

        {/* Launch Intro Watermark (fades out cleanly after launch) */}
        <AnimatePresence>
          {showLaunchIntro && (
            <motion.div
              initial={{ opacity: 0.9, scale: 0.92 }}
              animate={{ opacity: 0, scale: 1.05 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center justify-center gap-1.5 z-0"
            >
              <div className="grid grid-cols-2 gap-1 opacity-30">
                {['+', '−', '×', '÷'].map((sym) => (
                  <div
                    key={sym}
                    className="w-5 h-5 rounded-[4px] flex items-center justify-center text-[11px] font-bold"
                    style={{
                      backgroundColor: skin.cardAltBg,
                      color: skin.inkMuted,
                    }}
                  >
                    {sym}
                  </div>
                ))}
              </div>
              <span
                className="font-condensed text-[11px] font-bold tracking-[0.22em] opacity-30"
                style={{ color: skin.inkMuted }}
              >
                ESSENTIAL CALC
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Expandable Scientific Drawer (2 x 6) */}
      <AnimatePresence initial={false}>
        {sciOpen && settings.scientificAndConverter && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: settings.liteEffectsMode ? 0.14 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden px-4 shrink-0"
          >
            <div
              className="grid grid-cols-6 gap-y-1 py-2.5 px-2 rounded-2xl mb-1"
              style={{ backgroundColor: skin.sciDrawerBg }}
            >
              {/* Row 1 */}
              <button
                type="button"
                onClick={() => setSciSecond((v) => !v)}
                aria-label="Toggle inverse scientific functions"
                className="h-10 rounded-xl flex items-center justify-center text-[15px] font-semibold transition-transform active:scale-90 cursor-pointer"
                style={{ color: sciSecond ? skin.accent : skin.inkMuted }}
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onScientific('x^y')}
                aria-label="Power x to the y"
                className="h-10 rounded-xl flex items-center justify-center text-[15px] font-semibold transition-transform active:scale-90 cursor-pointer"
                style={{ color: skin.ink }}
              >
                <span>x</span>
                <sup className="text-[10px] font-bold ml-0.5" style={{ color: skin.accent }}>
                  y
                </sup>
              </button>
              <button
                type="button"
                onClick={() => onScientific('√')}
                aria-label="Square root"
                className="h-10 rounded-xl flex items-center justify-center text-[16px] font-semibold transition-transform active:scale-90 cursor-pointer"
                style={{ color: skin.ink }}
              >
                √
              </button>
              <button
                type="button"
                onClick={() => onScientific('(')}
                aria-label="Open parenthesis"
                className="h-10 rounded-xl flex items-center justify-center text-[16px] font-semibold transition-transform active:scale-90 cursor-pointer"
                style={{ color: skin.ink }}
              >
                (
              </button>
              <button
                type="button"
                onClick={() => onScientific(')')}
                aria-label="Close parenthesis"
                className="h-10 rounded-xl flex items-center justify-center text-[16px] font-semibold transition-transform active:scale-90 cursor-pointer"
                style={{ color: skin.ink }}
              >
                )
              </button>
              <button
                type="button"
                onClick={() => onScientific('π')}
                aria-label="Pi"
                className="h-10 rounded-xl flex items-center justify-center text-[16px] font-semibold transition-transform active:scale-90 cursor-pointer"
                style={{ color: skin.ink }}
              >
                π
              </button>

              {/* Row 2 */}
              {[
                sciSecond ? { key: 'SIN⁻¹', label: 'SIN⁻¹' } : { key: 'SIN', label: 'SIN' },
                sciSecond ? { key: 'COS⁻¹', label: 'COS⁻¹' } : { key: 'COS', label: 'COS' },
                sciSecond ? { key: 'TAN⁻¹', label: 'TAN⁻¹' } : { key: 'TAN', label: 'TAN' },
                sciSecond ? { key: 'e^', label: 'eˣ' } : { key: 'LN', label: 'LN' },
                sciSecond ? { key: '10^', label: '10ˣ' } : { key: 'LOG', label: 'LOG' },
                sciSecond ? { key: 'e', label: 'e' } : { key: '!', label: '!' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onScientific(item.key)}
                  className="h-10 rounded-xl flex items-center justify-center font-condensed text-[16px] font-semibold tracking-wide transition-transform active:scale-90 cursor-pointer"
                  style={{ color: skin.ink }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 4 x 5 Keypad */}
      <div className="px-4 pb-5 pt-2 shrink-0">
        <div className="grid grid-cols-4 gap-y-1.5">
          {mainKeys.flat().map((k) => {
            const isPressed = pressedKey === k.id;
            const isOp = k.kind === 'op';
            return (
              <button
                key={k.id}
                type="button"
                onClick={k.onClick}
                aria-label={
                  k.id === 'BS'
                    ? 'Backspace'
                    : k.id === 'C'
                      ? 'Clear'
                      : k.id === '+/-'
                        ? 'Toggle sign'
                        : k.id === '='
                          ? 'Equals'
                          : k.label
                }
                className="relative h-[58px] sm:h-[62px] flex items-center justify-center cursor-pointer active:scale-90 transition-transform duration-100"
              >
                {/* Tactile circular key press feedback */}
                <span
                  className="pointer-events-none absolute w-[54px] h-[54px] rounded-full transition-opacity duration-150"
                  style={{
                    backgroundColor: skin.keyPressBg,
                    opacity: isPressed ? 1 : 0,
                  }}
                />
                {k.id === 'BS' ? (
                  <BackspaceIcon color={skin.ink} />
                ) : (
                  <span
                    className="relative z-10 text-[27px] leading-none font-medium tabular-nums"
                    style={{
                      color: isOp ? skin.accent : skin.ink,
                      fontWeight: isOp ? 600 : 500,
                    }}
                  >
                    {k.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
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
