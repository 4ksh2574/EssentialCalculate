import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Newspaper } from 'lucide-react';
import { HistoryItem, SkinTheme } from '../types/calculator';
import { formatNumberString } from '../logic/calculator';

interface HistorySheetProps {
  open: boolean;
  onClose: () => void;
  items: HistoryItem[];
  skin: SkinTheme;
  liteEffectsMode: boolean;
  onClearAll: () => void;
  onSelectItem: (item: HistoryItem) => void;
  showTodaysEdition?: boolean;
  onOpenTodaysEdition?: () => void;
}

export const HistorySheet: React.FC<HistorySheetProps> = ({
  open,
  onClose,
  items,
  skin,
  liteEffectsMode,
  onClearAll,
  onSelectItem,
  showTodaysEdition = false,
  onOpenTodaysEdition,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-40 flex flex-col justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={
              liteEffectsMode
                ? { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
                : { type: 'spring', damping: 38, stiffness: 460, mass: 0.85 }
            }
            role="dialog"
            aria-label="Calculation history"
            className={`relative z-10 w-full rounded-t-[26px] shadow-2xl flex flex-col max-h-[62%] min-h-[340px] will-change-transform ${
              skin.isBlueprint ? 'bg-blueprint-grid' : ''
            }`}
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            {/* Drag Handle */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="w-full pt-3 pb-1 flex justify-center cursor-pointer shrink-0"
            >
              <span
                className="w-10 h-1 rounded-full opacity-25"
                style={{ backgroundColor: skin.ink }}
              />
            </button>

            {/* Header */}
            <div
              className="flex items-center justify-between px-6 pt-2 pb-3.5 shrink-0"
              style={{ borderBottom: `1px solid ${skin.divider}` }}
            >
              <h2 className="font-condensed text-[20px] font-bold tracking-wide uppercase">
                HISTORY
              </h2>
              <button
                type="button"
                onClick={onClearAll}
                disabled={items.length === 0}
                className="font-condensed text-[14px] font-bold tracking-wider uppercase cursor-pointer transition-opacity disabled:opacity-35 active:scale-95"
                style={{ color: skin.accent }}
              >
                CLEAR ALL
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 no-scrollbar">
              {showTodaysEdition && onOpenTodaysEdition && (
                <button
                  type="button"
                  onClick={onOpenTodaysEdition}
                  className="w-full mb-5 rounded-2xl p-3.5 flex items-center gap-3.5 text-left cursor-pointer active:scale-[0.985] transition-transform shadow-md"
                  style={{
                    backgroundColor: skin.isDark ? skin.cardBg : '#1A1815',
                    color: skin.isDark ? skin.ink : '#FAF7F0',
                    border: `1px solid ${skin.divider}`,
                  }}
                  data-testid="todays-edition-btn"
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: skin.accent, color: skin.accentText }}
                  >
                    <Newspaper className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-condensed text-[16px] font-bold tracking-wider uppercase leading-tight">
                      TODAY&apos;S EDITION
                    </div>
                    <div className="text-[11.5px] opacity-75 mt-0.5 truncate">
                      Hot off the press. Tap to read.
                    </div>
                  </div>
                </button>
              )}

              {items.length === 0 && !showTodaysEdition ? (
                <div className="h-full min-h-[200px] flex items-center justify-center">
                  <p
                    className="font-condensed text-[16px] font-bold tracking-wider uppercase"
                    style={{ color: skin.inkMuted }}
                  >
                    NO CALCULATIONS YET
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-5 pb-4">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="w-full text-right flex flex-col items-end gap-0.5 py-1 rounded-xl transition-opacity hover:opacity-75 active:scale-[0.99] cursor-pointer"
                    >
                      <span
                        className="text-[14px] font-medium tabular-nums"
                        style={{ color: skin.inkMuted }}
                      >
                        {item.expression}
                      </span>
                      <span
                        className="text-[24px] font-bold tabular-nums tracking-tight leading-tight"
                        style={{ color: skin.ink }}
                      >
                        = {formatNumberString(item.result)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
