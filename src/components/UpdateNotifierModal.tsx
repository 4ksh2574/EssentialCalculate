import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Download, Sparkles, X } from 'lucide-react';
import { SkinTheme } from '../types/calculator';
import { UpdateReleaseInfo, formatBytes } from '../logic/updates';

interface UpdateNotifierModalProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
  currentVersion: string;
  release: UpdateReleaseInfo | null;
  onConfirmDownload: (release: UpdateReleaseInfo) => void;
}

export const UpdateNotifierModal: React.FC<UpdateNotifierModalProps> = ({
  open,
  onClose,
  skin,
  currentVersion,
  release,
  onConfirmDownload,
}) => {
  const sizeLabel = release ? formatBytes(release.assetSizeBytes) : null;

  return (
    <AnimatePresence>
      {open && release && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="App Update Available"
            className="w-full rounded-3xl p-5 shadow-2xl will-change-transform"
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: skin.accentSoft, color: skin.accent }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-condensed text-[20px] font-bold tracking-wide uppercase leading-none">
                    UPDATE AVAILABLE
                  </h3>
                  <div className="text-[11px] font-medium mt-0.5" style={{ color: skin.inkMuted }}>
                    {release.name}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Dismiss update notification"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0"
                style={{ backgroundColor: skin.cardBg }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Version transition strip */}
            <div
              className="rounded-2xl px-3.5 py-2.5 mb-3 flex items-center justify-between gap-2"
              style={{ backgroundColor: skin.cardBg, border: `1px solid ${skin.divider}` }}
            >
              <div className="flex items-center gap-2 font-condensed text-[15px] font-bold tracking-wider uppercase">
                <span style={{ color: skin.inkMuted }}>v{currentVersion}</span>
                <ArrowRight className="w-4 h-4" style={{ color: skin.accent }} />
                <span style={{ color: skin.accent }}>{release.tag}</span>
              </div>
              <span
                className="px-2 py-0.5 rounded-md font-condensed text-[11px] font-bold tracking-wider uppercase"
                style={{ backgroundColor: skin.accentSoft, color: skin.accent }}
              >
                {release.isDirectApk ? (sizeLabel ? `APK • ${sizeLabel}` : 'DIRECT APK') : 'RELEASE'}
              </span>
            </div>

            {/* Release notes */}
            <div
              className="rounded-2xl p-3.5 mb-4 max-h-40 overflow-y-auto no-scrollbar text-[12px] leading-relaxed whitespace-pre-line"
              style={{
                backgroundColor: skin.canvasBg,
                color: skin.ink,
                border: `1px solid ${skin.divider}`,
              }}
            >
              {release.notes}
            </div>

            {/* Confirm / Dismiss actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onConfirmDownload(release)}
                data-testid="confirm-update-download"
                className="flex-1 py-3 px-4 rounded-xl font-condensed text-[15px] font-bold tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform"
                style={{ backgroundColor: skin.accent, color: skin.accentText }}
              >
                <Download className="w-4 h-4" />
                <span>DOWNLOAD {release.tag}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-3 rounded-xl font-condensed text-[14px] font-bold tracking-wider uppercase cursor-pointer active:scale-[0.98] transition-transform"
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
