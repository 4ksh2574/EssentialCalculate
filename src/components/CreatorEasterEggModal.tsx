import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Lock, RotateCw, X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { SkinTheme } from '../types/calculator';

interface CreatorEasterEggModalProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
  liteEffectsMode: boolean;
}

const SITE_URL = 'https://essential.oneapp.dev';

export const CreatorEasterEggModal: React.FC<CreatorEasterEggModalProps> = ({
  open,
  onClose,
  skin,
  liteEffectsMode,
}) => {
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeError, setIframeError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [wavePhase, setWavePhase] = useState<'waving' | 'settling' | 'static'>('waving');

  const baseUrl =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const portraitSrc = `${normalizedBase}assets/easter-egg-2574.png`;
  const wavePortraitSrc = `${normalizedBase}assets/easter-egg-2574-wave.png`;

  useEffect(() => {
    if (!open) return;
    setIframeLoaded(false);
    setIframeError(typeof navigator !== 'undefined' && navigator.onLine === false);
    setWavePhase('waving');

    const settleTimer = window.setTimeout(
      () => setWavePhase('settling'),
      liteEffectsMode ? 900 : 1380,
    );
    const staticTimer = window.setTimeout(
      () => setWavePhase('static'),
      liteEffectsMode ? 1220 : 1760,
    );

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(settleTimer);
      window.clearTimeout(staticTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, liteEffectsMode]);

  const handleReload = () => {
    setIframeLoaded(false);
    setIframeError(typeof navigator !== 'undefined' && navigator.onLine === false);
    setReloadNonce((n) => n + 1);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="easter-egg-backdrop-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="absolute inset-0 z-50 flex items-center justify-center p-3.5"
        >
          <div
            onClick={onClose}
            className="absolute inset-0 bg-black/62"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.96,
              y: 8,
              transition: { duration: 0.14, ease: 'easeOut' },
            }}
            transition={
              liteEffectsMode
                ? { duration: 0.16 }
                : { type: 'spring', stiffness: 460, damping: 34, mass: 0.85 }
            }
            role="dialog"
            aria-modal="true"
            aria-label="Creator Easter Egg 2574"
            data-testid="easter-egg-modal"
            className="relative z-10 w-full max-w-[376px] max-h-[92%] rounded-[26px] shadow-2xl border overflow-hidden flex flex-col will-change-transform"
            style={{
              backgroundColor: skin.sheetBg,
              borderColor: skin.divider,
              color: skin.ink,
            }}
          >
            {/* Top Cutout Portrait Stage (Waving Hi on open -> Static Portrait) */}
            <div
              className="relative pt-2.5 px-4 flex flex-col items-center shrink-0 overflow-hidden"
              style={{
                background: `radial-gradient(circle at 50% 62%, ${skin.accentSoft} 0%, ${skin.cardAltBg} 72%)`,
                borderBottom: `1px solid ${skin.divider}`,
              }}
            >
              <div className="w-full flex items-center justify-between z-20">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: skin.accent }}
                  />
                  <span
                    className="font-mono-tabular text-[11px] font-bold tracking-[0.16em] uppercase"
                    style={{ color: skin.inkMuted }}
                  >
                    2574 • CREATOR
                  </span>
                </div>

                <GlassButton
                  size="sm"
                  material="clear"
                  tint={0.24}
                  glassDisabled={liteEffectsMode}
                  icon={<X className="w-4 h-4" />}
                  onClick={onClose}
                  aria-label="Close creator window"
                  data-testid="easter-egg-close"
                  className="!size-8"
                  style={{
                    backgroundColor: skin.cardBg,
                    color: skin.inkMuted,
                    borderColor: skin.divider,
                  }}
                />
              </div>

              <motion.div
                initial={liteEffectsMode ? false : { opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="relative -mt-1 flex justify-center pointer-events-none select-none"
              >
                <div className="relative h-[168px] aspect-square flex items-end justify-center drop-shadow-[0_12px_22px_rgba(0,0,0,0.22)]">
                  {/* Static portrait (final resting state) */}
                  <img
                    src={portraitSrc}
                    alt="Creator portrait cutout"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    data-testid="easter-egg-portrait"
                    className="h-full w-full object-contain object-bottom transition-opacity duration-300"
                    style={{
                      opacity: wavePhase === 'waving' ? 0 : 1,
                    }}
                  />

                  {/* Minimal waving-hi portrait overlay on initial open, then fades cleanly into static portrait */}
                  {wavePhase !== 'static' && (
                    <div
                      data-testid="easter-egg-wave-layer"
                      className="absolute inset-0 transition-opacity duration-300"
                      style={{
                        opacity: wavePhase === 'waving' ? 1 : 0,
                      }}
                    >
                      {/* Stationary torso, face, glasses & chin hand */}
                      <img
                        src={wavePortraitSrc}
                        alt=""
                        aria-hidden="true"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain object-bottom"
                        style={{
                          clipPath:
                            'polygon(0% 59.5%, 29% 59.5%, 29% 0%, 100% 0%, 100% 100%, 0% 100%)',
                        }}
                      />
                      {/* Only the raised right hand rocks gently around the wrist */}
                      <motion.img
                        src={wavePortraitSrc}
                        alt=""
                        aria-hidden="true"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        initial={{ rotate: 0 }}
                        animate={
                          liteEffectsMode
                            ? { rotate: [0, -7, 6, 0] }
                            : { rotate: [0, -10, 9, -8, 6, 0] }
                        }
                        transition={{
                          duration: liteEffectsMode ? 0.85 : 1.28,
                          ease: 'easeInOut',
                        }}
                        className="absolute inset-0 h-full w-full object-contain object-bottom"
                        style={{
                          clipPath: 'polygon(0% 0%, 29.5% 0%, 29.5% 61.5%, 0% 61.5%)',
                          transformOrigin: '15.5% 60.5%',
                        }}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Curated Small In-App Window for essential.oneapp.dev */}
            <div className="p-3 flex-1 min-h-0 flex flex-col">
              <div
                className="rounded-2xl border overflow-hidden flex flex-col flex-1 min-h-0 shadow-sm"
                style={{
                  backgroundColor: skin.cardBg,
                  borderColor: skin.divider,
                }}
              >
                {/* Compact Curated Mini-Browser Chrome */}
                <div
                  className="h-9 px-3 flex items-center justify-between gap-2 shrink-0 border-b"
                  style={{
                    backgroundColor: skin.cardAltBg,
                    borderColor: skin.divider,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                      <span className="w-2 h-2 rounded-full bg-[#FF5F57]/80" />
                      <span className="w-2 h-2 rounded-full bg-[#FEBC2E]/80" />
                      <span className="w-2 h-2 rounded-full bg-[#28C840]/80" />
                    </div>
                    <div className="flex items-center gap-1 min-w-0">
                      <Lock className="w-3 h-3 shrink-0" style={{ color: skin.accent }} />
                      <span
                        className="font-mono-tabular text-[11px] font-semibold truncate"
                        style={{ color: skin.ink }}
                      >
                        essential.oneapp.dev
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <GlassButton
                      size="xs"
                      material="clear"
                      tint={0.14}
                      glassDisabled={liteEffectsMode}
                      icon={<RotateCw className={`w-3.5 h-3.5 ${!iframeLoaded && !iframeError ? 'animate-spin' : ''}`} />}
                      onClick={handleReload}
                      aria-label="Reload essential.oneapp.dev"
                      className="!size-7 rounded-lg !bg-transparent !border-transparent !shadow-none"
                      style={{ color: skin.inkMuted }}
                    />
                    <a
                      href={SITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open essential.oneapp.dev in external browser"
                      className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                      style={{ color: skin.accent }}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Live Embedded Small Window */}
                <div className="relative w-full h-[304px] bg-[#f4f5f2] overflow-hidden">
                  {!iframeLoaded && !iframeError && (
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center z-10"
                      style={{ backgroundColor: skin.cardBg, color: skin.inkMuted }}
                    >
                      <span className="font-condensed text-[12px] font-bold tracking-wider uppercase">
                        LOADING ESSENTIAL.ONEAPP.DEV...
                      </span>
                    </div>
                  )}

                  {iframeError ? (
                    <div
                      className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-5 text-center"
                      style={{ backgroundColor: skin.cardBg, color: skin.ink }}
                    >
                      <div className="font-condensed text-[16px] font-bold tracking-wide">
                        Λκsη Sηαrmα
                      </div>
                      <p className="text-[12px] leading-snug" style={{ color: skin.inkMuted }}>
                        Connect to the internet to browse essential.oneapp.dev inside the app.
                      </p>
                      <a
                        href={SITE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-xl font-condensed text-[12px] font-bold tracking-wider uppercase"
                        style={{ backgroundColor: skin.accent, color: skin.accentText }}
                      >
                        OPEN IN BROWSER
                      </a>
                    </div>
                  ) : (
                    <iframe
                      key={reloadNonce}
                      src={SITE_URL}
                      title="essential.oneapp.dev"
                      data-testid="easter-egg-iframe"
                      onLoad={() => setIframeLoaded(true)}
                      onError={() => setIframeError(true)}
                      className="w-full h-full border-0 block"
                      sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                    />
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
