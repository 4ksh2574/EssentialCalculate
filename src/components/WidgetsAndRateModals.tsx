import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Star, X } from 'lucide-react';
import { SkinTheme } from '../types/calculator';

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
      try {
        const sanitized = miniExpr.replace(/[^0-9+\-*/.]/g, '');
        // Simple arithmetic eval for widget preview
        const fn = new Function(`return (${sanitized || '0'})`) as () => number;
        const res = fn();
        setMiniVal(Number.isFinite(res) ? String(Number(res.toFixed(6))) : 'Error');
      } catch {
        setMiniVal('Error');
      }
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
              <button
                type="button"
                onClick={onClose}
                aria-label="Close widgets modal"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: skin.cardBg }}
              >
                <X className="w-4 h-4" />
              </button>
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
                {['7', '8', '9', '+', '4', '5', '6', '-', '1', '2', '3', '=', 'C', '0', '.', '*'].map(
                  (btn) => (
                    <button
                      key={btn}
                      type="button"
                      onClick={() => pressMini(btn)}
                      className="h-8 rounded-lg text-[13px] font-bold cursor-pointer active:scale-95 transition-transform"
                      style={{
                        backgroundColor:
                          btn === '=' ? skin.accent : skin.cardBg,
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
              <button
                type="button"
                onClick={() => {
                  onSubmitRating(stars);
                  onClose();
                }}
                className="flex-1 py-2.5 rounded-xl font-condensed text-[15px] font-bold uppercase cursor-pointer"
                style={{ backgroundColor: skin.accent, color: skin.accentText }}
              >
                SUBMIT
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl font-condensed text-[14px] font-bold uppercase cursor-pointer"
                style={{ backgroundColor: skin.cardBg, color: skin.ink }}
              >
                LATER
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
