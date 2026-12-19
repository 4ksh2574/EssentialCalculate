import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Copy, Download, ExternalLink, Grid2x2, Maximize2, Star, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { AppIconId, SkinTheme } from '../types/calculator';
import { evaluateExpressionString } from '../logic/calculator';
import { getQuickTileLaunchUrl } from '../utils/appShortcuts';

interface WidgetsModalProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
}

export const WidgetsModal: React.FC<WidgetsModalProps> = ({ open, onClose, skin }) => {
  const [miniExpr, setMiniExpr] = useState('24+18');
  const [miniVal, setMiniVal] = useState('42');

  const pressMini = (ch: string) => {
    if (ch === 'C') {
      setMiniExpr('0');
      setMiniVal('0');
      return;
    }
    if (ch === '=') {
      const res = evaluateExpressionString(miniExpr, 'DEG');
      setMiniVal(res ?? 'Error');
      return;
    }
    setMiniExpr((prev) => (prev === '0' ? ch : prev + ch));
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-black/50">
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            className="w-full rounded-3xl p-5 shadow-2xl"
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-condensed text-[20px] font-bold tracking-wide uppercase">
                HOME SCREEN WIDGETS
              </h3>
              <GlassButton
                size="sm"
                material="clear"
                tint={0.24}
                icon={<X className="w-4 h-4" />}
                onClick={onClose}
                aria-label="Close widgets modal"
                className="!size-8"
                style={{ backgroundColor: skin.cardBg, color: skin.ink }}
              />
            </div>
            <p className="text-[12px] mb-4" style={{ color: skin.inkMuted }}>
              Interactive preview of the 2×2 compact widget:
            </p>

            <div
              className="rounded-2xl p-4 mb-3"
              style={{ backgroundColor: skin.canvasBg, border: `1px solid ${skin.divider}` }}
            >
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-[12px] font-mono-tabular" style={{ color: skin.inkMuted }}>
                  {miniExpr}
                </span>
                <span className="text-[24px] font-bold tabular-nums">{miniVal}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {['7', '8', '9', '+', '4', '5', '6', '-', '1', '2', '3', '=', 'C', '0', '.', '×'].map(
                  (btn) => (
                    <button
                      key={btn}
                      type="button"
                      onClick={() => pressMini(btn)}
                      className="h-8 rounded-lg text-[13px] font-bold cursor-pointer active:scale-95 transition-transform"
                      style={{
                        backgroundColor: btn === '=' ? skin.accent : skin.cardBg,
                        color: btn === '=' ? skin.accentText : skin.ink,
                      }}
                    >
                      {btn}
                    </button>
                  ),
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface QuickTileModalProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
  appIcon: AppIconId;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => Promise<boolean>;
  onOpenQuickTileOverlay: () => void;
  onNotify: (msg: string) => void;
}

export const QuickTileModal: React.FC<QuickTileModalProps> = ({
  open,
  onClose,
  skin,
  appIcon,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallApp,
  onOpenQuickTileOverlay,
  onNotify,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyQuickUrl = async () => {
    const url = getQuickTileLaunchUrl();
    try {
      await navigator.clipboard?.writeText(url);
    } catch {
      // Fallback still notifies
    }
    setCopiedUrl(true);
    onNotify('COPIED QUICK TILE SHORTCUT URL');
    window.setTimeout(() => setCopiedUrl(false), 1800);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Quick Settings Tile & App Shortcut"
            className="w-full rounded-3xl p-5 shadow-2xl will-change-transform"
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Grid2x2 className="w-5 h-5" style={{ color: skin.accent }} />
                <h3 className="font-condensed text-[20px] font-bold tracking-wide uppercase">
                  QUICK SETTINGS TILE
                </h3>
              </div>
              <GlassButton
                size="sm"
                material="clear"
                tint={0.24}
                icon={<X className="w-4 h-4" />}
                onClick={onClose}
                aria-label="Close quick tile setup"
                className="!size-8"
                style={{ backgroundColor: skin.cardBg, color: skin.ink }}
              />
            </div>

            <p className="text-[12px] leading-relaxed mb-4" style={{ color: skin.inkMuted }}>
              Launch EssentialCalc instantly in compact Quick Tile overlay mode from your device shortcut, Home Screen, or pull-down panel.
            </p>

            {/* Live Tile Preview Pill */}
            <div
              className="rounded-2xl p-3.5 mb-4 flex items-center justify-between"
              style={{ backgroundColor: skin.cardBg, border: `1px solid ${skin.divider}` }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center shadow-sm font-black text-[18px]"
                  style={{ backgroundColor: skin.accent, color: skin.accentText }}
                >
                  ÷
                </div>
                <div>
                  <div className="font-condensed text-[15px] font-bold tracking-wide uppercase">
                    ESSENTIALCALC TILE
                  </div>
                  <div className="text-[11px]" style={{ color: skin.inkMuted }}>
                    Icon: {appIcon.toUpperCase()} • Direct ?quick=1 launch
                  </div>
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase"
                style={{ backgroundColor: skin.accentSoft, color: skin.accent }}
              >
                ACTIVE
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Immediate Test / Launch Quick Tile */}
              <GlassButton
                size="lg"
                material="tinted"
                icon={<ExternalLink className="w-4 h-4" />}
                onClick={() => {
                  onClose();
                  onOpenQuickTileOverlay();
                }}
                className="w-full !h-11 rounded-xl font-condensed text-[14px] font-bold tracking-wider uppercase"
                style={{ backgroundColor: skin.accent, color: skin.accentText }}
              >
                OPEN QUICK TILE NOW
              </GlassButton>

              {/* Install PWA / Add to Home Screen if supported */}
              {isInstallable && !isInstalled && (
                <GlassButton
                  size="md"
                  material="clear"
                  tint={0.26}
                  icon={<Download className="w-4 h-4" style={{ color: skin.accent }} />}
                  onClick={async () => {
                    const accepted = await onInstallApp();
                    if (accepted) {
                      onNotify('APP & QUICK SHORTCUT INSTALLED');
                    }
                  }}
                  className="w-full !h-10 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase"
                  style={{
                    backgroundColor: skin.cardBg,
                    color: skin.ink,
                    borderColor: skin.accent,
                  }}
                >
                  INSTALL APP & SHORTCUTS
                </GlassButton>
              )}

              {/* Copy direct ?quick=1 deep-link */}
              <GlassButton
                size="md"
                material="clear"
                tint={0.22}
                icon={copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                onClick={handleCopyQuickUrl}
                className="w-full !h-10 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase"
                style={{ backgroundColor: skin.cardBg, color: skin.ink }}
              >
                {copiedUrl ? 'COPIED QUICK LINK' : 'COPY QUICK TILE LINK (?quick=1)'}
              </GlassButton>
            </div>

            <p className="text-[11px] mt-3 leading-snug" style={{ color: skin.inkMuted }}>
              {isIOS
                ? 'On iPhone/iPad: tap Share -> Add to Home Screen with your active App Icon.'
                : 'Long-press the installed app icon or pin the ?quick=1 link to your Quick Settings / Taskbar for 1-tap calculations.'}
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface QuickTileOverlayProps {
  open: boolean;
  skin: SkinTheme;
  onExpandFull: () => void;
  onCopy: (val: string) => void;
  onPlaySound: (kind: 'digit' | 'operator' | 'equals' | 'clear') => void;
}

/**
 * Functional Quick Settings Tile compact popup calculator (?quick=1 or "OPEN QUICK TILE NOW").
 */
export const QuickTileOverlay: React.FC<QuickTileOverlayProps> = ({
  open,
  skin,
  onExpandFull,
  onCopy,
  onPlaySound,
}) => {
  const [expr, setExpr] = useState('');
  const [value, setValue] = useState('0');
  const [justEval, setJustEval] = useState(false);

  const tap = (btn: string) => {
    if (btn === 'C') {
      onPlaySound('clear');
      setExpr('');
      setValue('0');
      setJustEval(false);
      return;
    }
    if (btn === '⌫') {
      onPlaySound('digit');
      if (justEval) {
        setValue('0');
        setExpr('');
        setJustEval(false);
        return;
      }
      setExpr((prev) => {
        const next = prev.slice(0, -1);
        setValue(next || '0');
        return next;
      });
      return;
    }
    if (btn === '=') {
      onPlaySound('equals');
      const res = evaluateExpressionString(expr || value, 'DEG');
      setValue(res ?? 'Error');
      setJustEval(true);
      return;
    }
    const isOp = ['+', '-', '×', '÷'].includes(btn);
    onPlaySound(isOp ? 'operator' : 'digit');

    if (justEval && !isOp) {
      setExpr(btn);
      setValue(btn);
      setJustEval(false);
      return;
    }

    const base = justEval && isOp ? value : expr;
    const next = base === '0' && !isOp && btn !== '.' ? btn : base + btn;
    setExpr(next);
    setValue(next);
    setJustEval(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-start pt-5 px-4 bg-black/65">
          <motion.div
            initial={{ y: -24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Quick Tile Calculator"
            className="w-full rounded-[28px] p-4 shadow-2xl border will-change-transform"
            style={{
              backgroundColor: skin.canvasBg,
              color: skin.ink,
              borderColor: skin.divider,
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className="px-2.5 py-0.5 rounded-full font-condensed text-[10px] font-bold tracking-wider uppercase"
                style={{ backgroundColor: skin.accentSoft, color: skin.accent }}
              >
                QUICK TILE MODE
              </span>
              <GlassButton
                size="xs"
                material="clear"
                tint={0.24}
                icon={<Maximize2 className="w-3 h-3" />}
                onClick={onExpandFull}
                className="!h-7 !px-2.5 text-[11px] font-condensed font-bold tracking-wider uppercase"
                style={{ backgroundColor: skin.cardBg, color: skin.ink }}
              >
                FULL APP
              </GlassButton>
            </div>

            <div
              className="rounded-2xl px-4 py-3 mb-3 text-right"
              style={{ backgroundColor: skin.cardBg }}
            >
              <div className="text-[12px] min-h-[18px] truncate tabular-nums" style={{ color: skin.inkMuted }}>
                {expr || ' '}
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <GlassButton
                  size="xs"
                  material="clear"
                  tint={0.12}
                  icon={<Copy className="w-3.5 h-3.5" />}
                  onClick={() => onCopy(value)}
                  aria-label="Copy quick tile result"
                  className="!size-7 rounded-lg !bg-transparent !border-transparent !shadow-none opacity-65 hover:opacity-100"
                  style={{ color: skin.ink }}
                />
                <div
                  className="font-condensed text-[38px] font-bold leading-none tabular-nums truncate"
                  data-testid="quick-tile-value"
                >
                  {value}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[
                'C', '⌫', '÷', '×',
                '7', '8', '9', '-',
                '4', '5', '6', '+',
                '1', '2', '3', '=',
                '0', '.',
              ].map((btn) => {
                const isOp = ['+', '-', '×', '÷', '='].includes(btn);
                const spanTwo = btn === '0';
                return (
                  <button
                    key={btn}
                    type="button"
                    onClick={() => tap(btn)}
                    className={`h-11 rounded-xl font-bold text-[18px] flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${
                      spanTwo ? 'col-span-2' : ''
                    } ${btn === '=' ? 'row-span-2 h-full' : ''}`}
                    style={{
                      backgroundColor:
                        btn === '='
                          ? skin.accent
                          : isOp
                            ? skin.accentSoft
                            : skin.cardBg,
                      color:
                        btn === '='
                          ? skin.accentText
                          : isOp
                            ? skin.accent
                            : skin.ink,
                    }}
                  >
                    {btn}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface RateModalProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
  onSubmitRating: (stars: number) => void;
}

export const RateModal: React.FC<RateModalProps> = ({
  open,
  onClose,
  skin,
  onSubmitRating,
}) => {
  const [stars, setStars] = useState(5);

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-5 bg-black/50">
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            className="w-full rounded-3xl p-5 shadow-2xl text-center"
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            <h3 className="font-condensed text-[21px] font-bold tracking-wide uppercase">
              RATE ESSENTIALCALC
            </h3>
            <p className="text-[12px] mt-1 mb-4" style={{ color: skin.inkMuted }}>
              Enjoying the tactile keypad and skins?
            </p>
            <div className="flex items-center justify-center gap-2 mb-5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  aria-label={`Rate ${n} stars`}
                  className="p-1 cursor-pointer active:scale-90 transition-transform"
                >
                  <Star
                    className="w-7 h-7"
                    fill={n <= stars ? skin.accent : 'none'}
                    style={{ color: n <= stars ? skin.accent : skin.inkMuted }}
                  />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <GlassButton
                size="md"
                material="tinted"
                onClick={() => {
                  onSubmitRating(stars);
                  onClose();
                }}
                className="flex-1 !h-10 rounded-xl font-condensed text-[15px] font-bold uppercase"
                style={{ backgroundColor: skin.accent, color: skin.accentText }}
              >
                SUBMIT
              </GlassButton>
              <GlassButton
                size="md"
                material="clear"
                tint={0.22}
                onClick={onClose}
                className="!h-10 !px-4 rounded-xl font-condensed text-[14px] font-bold uppercase"
                style={{ backgroundColor: skin.cardBg, color: skin.ink }}
              >
                LATER
              </GlassButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
