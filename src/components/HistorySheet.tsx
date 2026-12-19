import React from 'react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { Newspaper } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { HistoryItem, SkinTheme } from '../types/calculator';
import { formatNumberString } from '../logic/calculator';
import { SPRING_SHEET, shouldDismissSheetDrag } from '../logic/motionPhysics';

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
  const dragControls = useDragControls();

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
            exit={{
              y: '100%',
              transition: { duration: liteEffectsMode ? 0.14 : 0.22, ease: [0.32, 0.72, 0, 1] },
            }}
            transition={
              liteEffectsMode
                ? { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
                : SPRING_SHEET
            }
            drag={liteEffectsMode ? false : 'y'}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 320 }}
            dragSnapToOrigin
            dragElastic={{ top: 0.04, bottom: 0.2 }}
            onDragEnd={(_, info) => {
              if (shouldDismissSheetDrag(info.offset.y, info.velocity.y)) {
                onClose();
              }
            }}
            role="dialog"
            aria-label="Calculation history"
            className={`relative z-10 w-full rounded-t-[26px] shadow-2xl flex flex-col max-h-[62%] min-h-[340px] will-change-transform ${
              skin.isBlueprint ? 'bg-blueprint-grid' : ''
            }`}
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            {/* Drag Handle + Header */}
            <div
              onPointerDown={(e) => {
                if (!liteEffectsMode) dragControls.start(e);
              }}
              className="touch-none shrink-0"
            >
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

              <div
                className="flex items-center justify-between px-6 pt-2 pb-3.5 shrink-0"
                style={{ borderBottom: `1px solid ${skin.divider}` }}
              >
                <h2 className="font-condensed text-[20px] font-bold tracking-wide uppercase">
                  HISTORY
                </h2>
                <GlassButton
                  size="sm"
                  material="clear"
                  tint={0.18}
                  optics={{ mirror: 0, cursorLight: false }}
                  glassDisabled={liteEffectsMode}
                  onClick={onClearAll}
                  disabled={items.length === 0}
                  className="!h-8 !px-3 font-condensed text-[13px] font-bold tracking-wider uppercase"
                  style={{ color: skin.accent }}
                >
                  CLEAR ALL
                </GlassButton>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 no-scrollbar">
              {showTodaysEdition && onOpenTodaysEdition && (
                <GlassButton
                  size="lg"
                  material="tinted"
                  optics={{ mirror: 0, cursorLight: false }}
                  glassDisabled={liteEffectsMode}
                  onClick={onOpenTodaysEdition}
                  className="w-full !h-auto !rounded-2xl !p-3.5 mb-5 flex items-center !justify-start gap-3.5 text-left shadow-md"
                  style={{
                    backgroundColor: skin.isDark ? skin.cardBg : '#1A1815',
                    color: skin.isDark ? skin.ink : '#FAF7F0',
                  }}
                  data-testid="todays-edition-btn"
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: skin.accent, color: skin.accentText }}
                  >
                    <Newspaper className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 text-left">
                    <div className="font-condensed text-[16px] font-bold tracking-wider uppercase leading-tight">
                      TODAY&apos;S EDITION
                    </div>
                    <div className="text-[11.5px] opacity-75 mt-0.5 truncate">
                      Hot off the press. Tap to read.
                    </div>
                  </div>
                </GlassButton>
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
