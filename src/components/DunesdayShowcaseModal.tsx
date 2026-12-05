import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Clock,
  Eye,
  Hand,
  Sparkles,
  Vibrate,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import { ALL_SKINS } from '../data/skins';
import { playCalcSound, SoundKind, triggerHaptic } from '../utils/sound';
import { MirageSandwormArt, ReckoningMaskArt } from './ReckoningAndMirageScenes';

export type DunesdayModalView = 'hub' | 'reckoning' | 'mirage';

interface DunesdayShowcaseModalProps {
  open: boolean;
  view: DunesdayModalView;
  onChangeView: (view: DunesdayModalView) => void;
  onClose: () => void;
  onStartLivePreview: (skinId: 'reckoning' | 'mirage') => void;
  onApplySkin: (skinId: 'reckoning' | 'mirage') => void;
  onEnableBoth: () => void;
  soundEnabled: boolean;
  soundVolume: number;
  hapticEnabled: boolean;
  hapticIntensity: number;
}

const KEY_SOUNDS: SoundKind[] = ['digit', 'operator', 'digit', 'equals'];

export const DunesdayShowcaseModal: React.FC<DunesdayShowcaseModalProps> = ({
  open,
  view,
  onChangeView,
  onClose,
  onStartLivePreview,
  onApplySkin,
  onEnableBoth,
  soundEnabled,
  soundVolume,
  hapticEnabled,
  hapticIntensity,
}) => {
  const [showMaskSide, setShowMaskSide] = useState(true);
  const [keyPressPulse, setKeyPressPulse] = useState(0);
  const [holdProgress, setHoldProgress] = useState(false);
  const soundCycleRef = useRef(0);
  const holdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open || view === 'hub') return;
    setShowMaskSide(true);
    const interval = window.setInterval(() => {
      setShowMaskSide((v) => !v);
    }, 2800);
    return () => window.clearInterval(interval);
  }, [open, view]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const isReckoning = view === 'reckoning';
  const accent = isReckoning ? '#3CE87A' : '#FF8A2B';
  const accentText = isReckoning ? '#051A0D' : '#260C03';
  const theme = isReckoning ? ALL_SKINS.reckoning : ALL_SKINS.mirage;

  const handlePressTestKey = () => {
    const profile = isReckoning ? 'reckoning' : 'mirage';
    const kind = KEY_SOUNDS[soundCycleRef.current % KEY_SOUNDS.length];
    soundCycleRef.current += 1;
    playCalcSound(soundEnabled, Math.max(soundVolume, 45), profile, kind);
    triggerHaptic(hapticEnabled, hapticIntensity, kind === 'equals');
    setKeyPressPulse((n) => n + 1);
  };

  const handleStartPreview = () => {
    if (view === 'hub') return;
    playCalcSound(
      soundEnabled,
      Math.max(soundVolume, 45),
      isReckoning ? 'reckoning' : 'mirage',
      'secret',
    );
    triggerHaptic(hapticEnabled, hapticIntensity, true);
    onStartLivePreview(view);
  };

  return (
    <AnimatePresence>
      <div className="absolute inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-black/70 backdrop-blur-[2px]">
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 18 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 14 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-label={
            view === 'hub'
              ? 'Dunesday Limited Edition'
              : `${view.toUpperCase()} Showcase`
          }
          className="relative w-full max-h-[92%] overflow-y-auto no-scrollbar rounded-[28px] p-5 shadow-2xl border border-white/10"
          style={{
            background:
              view === 'hub'
                ? 'linear-gradient(175deg, #161514 0%, #0D0D0C 100%)'
                : isReckoning
                  ? 'linear-gradient(175deg, #101A13 0%, #0A100C 100%)'
                  : 'linear-gradient(175deg, #1D110C 0%, #110A07 100%)',
            color: '#F5F5F4',
          }}
        >
          {/* Top Navigation Row */}
          <div className="flex items-center justify-between mb-1">
            {view !== 'hub' ? (
              <button
                type="button"
                onClick={() => onChangeView('hub')}
                aria-label="Back to Dunesday hub"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
              >
                <ArrowLeft className="w-4 h-4 text-white/80" />
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Dunesday showcase"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <X className="w-4 h-4 text-white/80" />
            </button>
          </div>

          {view === 'hub' ? (
            /* ================= DUNESDAY HUB VIEW ================= */
            <div className="flex flex-col items-center text-center pt-1">
              <span className="text-[10px] font-bold tracking-[0.22em] uppercase text-amber-400/90">
                LIMITED EDITION
              </span>
              <h2 className="font-condensed text-[36px] font-bold tracking-[0.06em] uppercase leading-none mt-1 text-amber-100">
                DUNESDAY
              </h2>

              {/* 4 Feature Pills */}
              <div className="flex items-center justify-center gap-1 mt-3.5 mb-5 flex-nowrap">
                {[
                  { icon: <Eye className="w-2.5 h-2.5" />, label: 'HIDDEN SCENE' },
                  { icon: <Volume2 className="w-2.5 h-2.5" />, label: 'SOUNDS' },
                  { icon: <Vibrate className="w-2.5 h-2.5" />, label: 'HAPTICS' },
                  { icon: <Sparkles className="w-2.5 h-2.5" />, label: 'ALIVE' },
                ].map((chip) => (
                  <span
                    key={chip.label}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8.5px] font-bold tracking-wider uppercase border border-white/15 bg-white/[0.04] text-white/75 whitespace-nowrap"
                  >
                    {chip.icon}
                    {chip.label}
                  </span>
                ))}
              </div>

              {/* Dual Feature Cards: MIRAGE & RECKONING */}
              <div className="grid grid-cols-2 gap-3 w-full mb-5 text-left">
                {/* MIRAGE CARD */}
                <button
                  type="button"
                  onClick={() => {
                    playCalcSound(soundEnabled, Math.max(soundVolume, 45), 'mirage', 'digit');
                    onChangeView('mirage');
                  }}
                  className="group rounded-2xl p-2.5 bg-[#1B130F] border border-amber-500/25 hover:border-amber-400/60 transition-all cursor-pointer active:scale-[0.98] flex flex-col"
                >
                  <div className="relative h-36 rounded-xl overflow-hidden bg-gradient-to-b from-[#6A2A12] via-[#481B0B] to-[#270D04] flex items-center justify-center mb-2.5">
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[8px] font-bold tracking-wider uppercase bg-[#FF8A2B] text-[#280D03]">
                      SECRET
                    </span>
                    <MirageSandwormArt className="w-24 h-28 group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="font-condensed text-[16px] font-bold tracking-wider uppercase text-amber-200">
                    MIRAGE
                  </div>
                  <p className="text-[11px] leading-snug text-white/60 mt-0.5">
                    Living dunes. Something sleeps below.
                  </p>
                </button>

                {/* RECKONING CARD */}
                <button
                  type="button"
                  onClick={() => {
                    playCalcSound(soundEnabled, Math.max(soundVolume, 45), 'reckoning', 'digit');
                    onChangeView('reckoning');
                  }}
                  className="group rounded-2xl p-2.5 bg-[#0F1812] border border-emerald-500/25 hover:border-emerald-400/60 transition-all cursor-pointer active:scale-[0.98] flex flex-col"
                >
                  <div className="relative h-36 rounded-xl overflow-hidden bg-gradient-to-b from-[#174028] via-[#0E2618] to-[#06120B] flex flex-col justify-between p-2.5 mb-2.5">
                    <div className="text-right mt-1">
                      <div className="text-[8px] text-emerald-200/65 tabular-nums">32 ÷ 4</div>
                      <div className="font-condensed text-[28px] font-bold leading-none text-emerald-100">
                        128
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-[8px] font-bold text-center text-emerald-100/75">
                      <span>C</span><span>%</span><span>⌫</span><span className="text-[#3CE87A]">÷</span>
                      <span>7</span><span>8</span><span>9</span><span className="text-[#3CE87A]">×</span>
                      <span>4</span><span>5</span><span>6</span><span className="text-[#3CE87A]">−</span>
                    </div>
                  </div>
                  <div className="font-condensed text-[16px] font-bold tracking-wider uppercase text-[#3CE87A]">
                    RECKONING
                  </div>
                  <p className="text-[11px] leading-snug text-white/60 mt-0.5">
                    A clock on your time. Someone is waiting.
                  </p>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  playCalcSound(soundEnabled, Math.max(soundVolume, 45), 'reckoning', 'equals');
                  onEnableBoth();
                }}
                className="w-full py-3.5 rounded-full font-condensed text-[15px] font-bold tracking-wider uppercase bg-[#3CE87A] text-[#051B0D] shadow-lg cursor-pointer active:scale-[0.98] transition-transform"
              >
                ENABLE BOTH THEMES
              </button>
            </div>
          ) : (
            /* ================= RECKONING / MIRAGE DETAIL SHOWCASE ================= */
            <div className="flex flex-col items-center text-center">
              {/* Interactive Flipping Hero Card */}
              <button
                type="button"
                onClick={() => setShowMaskSide((v) => !v)}
                aria-label="Toggle theme preview card"
                className="relative w-[132px] h-[168px] rounded-[22px] p-3 mb-4 flex flex-col justify-between overflow-hidden cursor-pointer shadow-2xl border transition-transform active:scale-95"
                style={{
                  background: isReckoning
                    ? 'radial-gradient(circle at 50% 45%, #1A442C 0%, #0A2013 70%, #050E08 100%)'
                    : 'radial-gradient(circle at 50% 45%, #843314 0%, #4E1D0C 70%, #260C04 100%)',
                  borderColor: `${accent}55`,
                }}
              >
                <AnimatePresence mode="wait">
                  {showMaskSide ? (
                    <motion.div
                      key="secret-side"
                      initial={{ opacity: 0, rotateY: -70, scale: 0.92 }}
                      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateY: 70, scale: 0.92 }}
                      transition={{ duration: 0.28 }}
                      className="flex flex-col items-center justify-center h-full w-full"
                    >
                      <span
                        className="self-start px-2 py-0.5 rounded-full text-[8px] font-bold tracking-wider uppercase mb-1"
                        style={{ backgroundColor: accent, color: accentText }}
                      >
                        SECRET
                      </span>
                      {isReckoning ? (
                        <ReckoningMaskArt className="w-24 h-28" />
                      ) : (
                        <MirageSandwormArt className="w-24 h-28" />
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="calc-side"
                      initial={{ opacity: 0, rotateY: -70, scale: 0.92 }}
                      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateY: 70, scale: 0.92 }}
                      transition={{ duration: 0.28 }}
                      className="flex flex-col justify-between h-full w-full text-left"
                    >
                      <div className="text-center mt-2">
                        <div className="text-[9px] tabular-nums opacity-70" style={{ color: theme.ink }}>
                          32 ÷ 4
                        </div>
                        <div
                          className="font-condensed text-[36px] font-bold leading-none"
                          style={{ color: theme.ink }}
                        >
                          128
                        </div>
                      </div>
                      <div
                        className="grid grid-cols-4 gap-1 text-[9px] font-bold text-center opacity-85"
                        style={{ color: theme.ink }}
                      >
                        <span>C</span><span>%</span><span>⌫</span><span style={{ color: accent }}>÷</span>
                        <span>7</span><span>8</span><span>9</span><span style={{ color: accent }}>×</span>
                        <span>4</span><span>5</span><span>6</span><span style={{ color: accent }}>−</span>
                        <span>1</span><span>2</span><span>3</span><span style={{ color: accent }}>+</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>

              <span
                className="px-3 py-1 rounded-full text-[9px] font-bold tracking-[0.16em] uppercase"
                style={{ backgroundColor: accent, color: accentText }}
              >
                LIMITED EDITION
              </span>

              <div className="text-[10px] font-bold tracking-[0.16em] uppercase text-white/45 mt-2">
                {isReckoning ? 'MODEL LTD-RCK' : 'MODEL LTD-MRG'}
              </div>

              <h2
                className="font-condensed text-[34px] font-bold tracking-[0.06em] uppercase leading-tight mt-0.5"
                style={{ color: accent }}
              >
                {isReckoning ? 'RECKONING' : 'MIRAGE'}
              </h2>
              <p className="text-[13px] text-white/65 mb-4">
                {isReckoning ? 'The final hour.' : 'Living dunes. Something sleeps below.'}
              </p>

              {/* 4 Spec Pills Grid */}
              <div className="grid grid-cols-2 gap-2 w-full mb-5">
                {[
                  { icon: <Eye className="w-3.5 h-3.5" />, label: 'SECRET SCENE' },
                  {
                    icon: isReckoning ? <Clock className="w-3.5 h-3.5" /> : <Waves className="w-3.5 h-3.5" />,
                    label: isReckoning ? 'REAL CLOCK' : 'LIVING DUNES',
                  },
                  {
                    icon: <Volume2 className="w-3.5 h-3.5" />,
                    label: isReckoning ? 'FILM SOUNDS' : 'DESERT SOUNDS',
                  },
                  { icon: <Vibrate className="w-3.5 h-3.5" />, label: 'OWN HAPTICS' },
                ].map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-full border text-[10px] font-bold tracking-wider uppercase"
                    style={{
                      borderColor: `${accent}35`,
                      backgroundColor: `${accent}0D`,
                      color: '#E5E7EB',
                    }}
                  >
                    <span style={{ color: accent }}>{spec.icon}</span>
                    <span>{spec.label}</span>
                  </div>
                ))}
              </div>

              <div className="text-[10px] font-bold tracking-[0.18em] uppercase text-white/45 mb-2.5">
                TAP TO HEAR AND FEEL IT
              </div>

              {/* Interactive Sound & Haptic Audition Button */}
              <motion.button
                key={keyPressPulse}
                type="button"
                onClick={handlePressTestKey}
                initial={keyPressPulse > 0 ? { scale: 0.96 } : false}
                animate={{ scale: 1 }}
                transition={{ duration: 0.16 }}
                className="w-full py-3 rounded-full border font-condensed text-[14px] font-bold tracking-[0.14em] uppercase mb-2.5 cursor-pointer active:scale-[0.98] transition-colors"
                style={{
                  borderColor: accent,
                  color: accent,
                  backgroundColor: `${accent}14`,
                }}
              >
                PRESS A KEY
              </motion.button>

              {/* Hold / Tap to Live Preview */}
              <button
                type="button"
                onPointerDown={() => {
                  setHoldProgress(true);
                  if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
                  holdTimerRef.current = window.setTimeout(() => {
                    setHoldProgress(false);
                    handleStartPreview();
                  }, 260);
                }}
                onPointerUp={() => {
                  if (holdTimerRef.current) {
                    window.clearTimeout(holdTimerRef.current);
                    holdTimerRef.current = null;
                  }
                  setHoldProgress(false);
                }}
                onPointerLeave={() => {
                  if (holdTimerRef.current) {
                    window.clearTimeout(holdTimerRef.current);
                    holdTimerRef.current = null;
                  }
                  setHoldProgress(false);
                }}
                onClick={handleStartPreview}
                className="w-full py-3 rounded-full font-condensed text-[14px] font-bold tracking-[0.12em] uppercase mb-3 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-all"
                style={{
                  backgroundColor: holdProgress ? `${accent}26` : 'rgba(255,255,255,0.06)',
                  color: '#FFFFFF',
                  border: `1px solid ${holdProgress ? accent : 'rgba(255,255,255,0.14)'}`,
                }}
              >
                <Hand className="w-4 h-4" style={{ color: accent }} />
                <span>HOLD TO PREVIEW</span>
              </button>

              {/* Price-free Primary Apply CTA */}
              <button
                type="button"
                onClick={() => {
                  playCalcSound(
                    soundEnabled,
                    Math.max(soundVolume, 45),
                    isReckoning ? 'reckoning' : 'mirage',
                    'equals',
                  );
                  triggerHaptic(hapticEnabled, hapticIntensity, true);
                  onApplySkin(view);
                }}
                className="w-full py-3.5 rounded-full font-condensed text-[16px] font-bold tracking-[0.12em] uppercase shadow-xl cursor-pointer active:scale-[0.98] transition-transform"
                style={{
                  backgroundColor: accent,
                  color: accentText,
                }}
              >
                APPLY {isReckoning ? 'RECKONING' : 'MIRAGE'}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
