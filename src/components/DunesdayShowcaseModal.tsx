import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Clock,
  Eye,
  Image as ImageIcon,
  Sparkles,
  Sun,
  Vibrate,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import { ALL_SKINS, DEFAULT_THEME_WALLPAPERS, THEME_WALLPAPERS, getThemeWallpaper } from '../data/skins';
import { SkinId } from '../types/calculator';
import { playCalcSound, SoundKind, triggerHaptic } from '../utils/sound';
import { GlassButton } from '@/components/liquid-glass';
import {
  MirageSandwormArt,
  ReckoningMaskArt,
  ViceLogoArt,
  ViceMiamiOverlay,
} from './ReckoningAndMirageScenes';

export type DunesdayModalView = 'hub' | 'reckoning' | 'mirage' | 'vice6';

interface DunesdayShowcaseModalProps {
  open: boolean;
  view: DunesdayModalView;
  onChangeView: (view: DunesdayModalView) => void;
  onClose: () => void;
  selectedWallpapers?: Partial<Record<SkinId, string>>;
  onStartLivePreview: (skinId: 'reckoning' | 'mirage' | 'vice6', wallpaperId?: string) => void;
  onApplySkin: (skinId: 'reckoning' | 'mirage' | 'vice6', wallpaperId?: string) => void;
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
  selectedWallpapers,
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
  const [chosenWallpaperId, setChosenWallpaperId] = useState<string | undefined>(undefined);
  const soundCycleRef = useRef(0);

  useEffect(() => {
    if (!open || view === 'hub') return;
    setShowMaskSide(true);
    const defaultId = selectedWallpapers?.[view] ?? DEFAULT_THEME_WALLPAPERS[view];
    setChosenWallpaperId(defaultId);
    const interval = window.setInterval(() => {
      setShowMaskSide((v) => !v);
    }, 2800);
    return () => window.clearInterval(interval);
  }, [open, view, selectedWallpapers]);

  if (!open) return null;

  const isVice6 = view === 'vice6';
  const isReckoning = view === 'reckoning';
  const profile = isVice6 ? 'vice6' : isReckoning ? 'reckoning' : 'mirage';
  const accent = isVice6 ? '#FF46A2' : isReckoning ? '#3CE87A' : '#FF922E';
  const accentText = isVice6 ? '#FFFFFF' : isReckoning ? '#051A0D' : '#230A02';
  const theme = isVice6
    ? ALL_SKINS.vice6
    : isReckoning
      ? ALL_SKINS.reckoning
      : ALL_SKINS.mirage;
  const wallpaperOptions = view === 'hub' ? undefined : THEME_WALLPAPERS[view];
  const activeWallpaper =
    view === 'hub' ? null : getThemeWallpaper(view, chosenWallpaperId);

  const handlePressTestKey = () => {
    const kind = KEY_SOUNDS[soundCycleRef.current % KEY_SOUNDS.length];
    soundCycleRef.current += 1;
    playCalcSound(soundEnabled, Math.max(soundVolume, 45), profile, kind);
    triggerHaptic(hapticEnabled, hapticIntensity, kind === 'equals');
    setKeyPressPulse((n) => n + 1);
  };

  const handleStartPreview = () => {
    if (view === 'hub') return;
    playCalcSound(soundEnabled, Math.max(soundVolume, 45), profile, 'secret');
    triggerHaptic(hapticEnabled, hapticIntensity, true);
    onStartLivePreview(view, activeWallpaper?.id);
  };

  return (
    <AnimatePresence>
      <div className="absolute inset-0 z-50 flex items-center justify-center p-3.5 sm:p-4 bg-black/72">
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-label={
            view === 'hub'
              ? 'Dunesday Limited Edition'
              : isVice6
                ? 'Vice VI Showcase'
                : `${view.toUpperCase()} Showcase`
          }
          className="relative w-full max-h-[92%] overflow-y-auto no-scrollbar rounded-[28px] p-5 shadow-2xl border border-white/10"
          style={{
            background:
              view === 'hub'
                ? 'linear-gradient(175deg, #161514 0%, #0D0D0C 100%)'
                : isVice6
                  ? 'linear-gradient(175deg, #240B47 0%, #140626 100%)'
                  : isReckoning
                    ? 'linear-gradient(175deg, #0E1F15 0%, #060E09 100%)'
                    : 'linear-gradient(175deg, #271007 0%, #140703 100%)',
            color: '#F5F5F4',
          }}
        >
          {/* Top Navigation Row */}
          <div className="flex items-center justify-between mb-1">
            {view === 'reckoning' || view === 'mirage' ? (
              <GlassButton
                size="sm"
                material="clear"
                tint={0.22}
                icon={<ArrowLeft className="w-4 h-4 text-white/85" />}
                onClick={() => onChangeView('hub')}
                aria-label="Back to Dunesday hub"
                className="!size-9 bg-white/10 hover:bg-white/15 text-white/85"
              />
            ) : (
              <span />
            )}

            <GlassButton
              size="sm"
              material="clear"
              tint={0.22}
              icon={<X className="w-4 h-4 text-white/85" />}
              onClick={onClose}
              aria-label="Close theme showcase"
              className="!size-9 bg-white/10 hover:bg-white/15 text-white/85"
            />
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

              {/* Clean typographic feature row */}
              <div className="flex items-center justify-center gap-3 mt-3 mb-5 text-[9.5px] font-bold tracking-[0.12em] uppercase text-white/65">
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3 h-3 text-amber-300" /> SCENE
                </span>
                <span className="opacity-35">·</span>
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="w-3 h-3 text-emerald-300" /> AUDIO
                </span>
                <span className="opacity-35">·</span>
                <span className="inline-flex items-center gap-1">
                  <Vibrate className="w-3 h-3 text-amber-300" /> HAPTICS
                </span>
              </div>

              {/* Dual Feature Cards: MIRAGE & RECKONING */}
              <div className="grid grid-cols-2 gap-3 w-full mb-5 text-left">
                {/* MIRAGE CARD (Dune Movie Inspired) */}
                <button
                  type="button"
                  onClick={() => {
                    playCalcSound(soundEnabled, Math.max(soundVolume, 45), 'mirage', 'digit');
                    onChangeView('mirage');
                  }}
                  className="group rounded-2xl p-2.5 bg-[#1F0D05] border border-amber-500/25 hover:border-amber-400/60 transition-[transform,border-color] duration-150 cursor-pointer active:scale-[0.98] flex flex-col"
                >
                  <div className="relative h-36 rounded-xl overflow-hidden bg-gradient-to-b from-[#7D2B0D] via-[#481B0B] to-[#230A02] flex items-center justify-center mb-2.5">
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[8px] font-bold tracking-wider uppercase bg-[#FF922E] text-[#230A02]">
                      ARRAKIS
                    </span>
                    <MirageSandwormArt className="w-24 h-28 group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="font-condensed text-[16px] font-bold tracking-wider uppercase text-amber-200">
                    MIRAGE
                  </div>
                  <p className="text-[11px] leading-snug text-white/60 mt-0.5">
                    Arrakis dunes, Ornithopters & Shai-Hulud below.
                  </p>
                </button>

                {/* RECKONING CARD (Doomsday Movie Inspired) */}
                <button
                  type="button"
                  onClick={() => {
                    playCalcSound(soundEnabled, Math.max(soundVolume, 45), 'reckoning', 'digit');
                    onChangeView('reckoning');
                  }}
                  className="group rounded-2xl p-2.5 bg-[#09180F] border border-emerald-500/25 hover:border-emerald-400/60 transition-[transform,border-color] duration-150 cursor-pointer active:scale-[0.98] flex flex-col"
                >
                  <div className="relative h-36 rounded-xl overflow-hidden bg-gradient-to-b from-[#16442A] via-[#0B2214] to-[#040D07] flex items-center justify-center mb-2.5">
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[8px] font-bold tracking-wider uppercase bg-[#3CE87A] text-[#051A0D]">
                      DOOMSDAY
                    </span>
                    <ReckoningMaskArt className="w-24 h-28 group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="font-condensed text-[16px] font-bold tracking-wider uppercase text-[#3CE87A]">
                    RECKONING
                  </div>
                  <p className="text-[11px] leading-snug text-white/60 mt-0.5">
                    Latverian armor, astrolabe dial & final hour.
                  </p>
                </button>
              </div>

              <GlassButton
                size="lg"
                material="tinted"
                onClick={() => {
                  playCalcSound(soundEnabled, Math.max(soundVolume, 45), 'reckoning', 'equals');
                  onEnableBoth();
                }}
                className="w-full !h-12 font-condensed text-[15px] font-bold tracking-wider uppercase bg-[#3CE87A] text-[#051B0D] shadow-lg"
              >
                ENABLE BOTH THEMES
              </GlassButton>
            </div>
          ) : (
            /* ================= VICE VI / RECKONING / MIRAGE DETAIL SHOWCASE ================= */
            <div className="flex flex-col items-center text-center">
              {/* Interactive Flipping Hero Card */}
              <button
                type="button"
                onClick={() => setShowMaskSide((v) => !v)}
                aria-label="Toggle theme preview card"
                className="relative w-[136px] h-[172px] rounded-[22px] p-3 mb-4 flex flex-col justify-between overflow-hidden cursor-pointer shadow-2xl border transition-transform active:scale-95"
                style={{
                  background: isVice6
                    ? 'linear-gradient(165deg, #5B145C 0%, #2B1250 56%, #16092B 100%)'
                    : isReckoning
                      ? 'radial-gradient(circle at 50% 45%, #16442A 0%, #091F12 70%, #040D07 100%)'
                      : 'radial-gradient(circle at 50% 45%, #8F3B18 0%, #4E1D0C 70%, #260C04 100%)',
                  borderColor: `${accent}66`,
                }}
              >
                {activeWallpaper?.src ? (
                  <>
                    <img
                      src={activeWallpaper.src}
                      alt={activeWallpaper.label}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                      style={{ objectPosition: activeWallpaper.objectPosition || 'center center' }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.28) 45%, rgba(0,0,0,0.72) 100%)',
                      }}
                    />
                  </>
                ) : (
                  isVice6 && <ViceMiamiOverlay liteEffectsMode={true} />
                )}
                <AnimatePresence mode="wait">
                  {showMaskSide ? (
                    <motion.div
                      key="secret-side"
                      initial={{ opacity: 0, rotateY: -70, scale: 0.92 }}
                      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateY: 70, scale: 0.92 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="relative z-10 flex flex-col items-center justify-center h-full w-full"
                    >
                      <span
                        className="self-start px-2 py-0.5 rounded text-[8px] font-bold tracking-wider uppercase mb-auto"
                        style={{ backgroundColor: accent, color: accentText }}
                      >
                        {isVice6 ? 'MIAMI' : 'SECRET'}
                      </span>
                      <div className="my-auto flex items-center justify-center">
                        {isVice6 ? (
                          <ViceLogoArt className="w-24 h-16 drop-shadow-[0_4px_14px_rgba(255,70,162,0.55)]" />
                        ) : isReckoning ? (
                          <ReckoningMaskArt className="w-24 h-28" />
                        ) : (
                          <MirageSandwormArt className="w-24 h-28" />
                        )}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="calc-side"
                      initial={{ opacity: 0, rotateY: -70, scale: 0.92 }}
                      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateY: 70, scale: 0.92 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="relative z-10 flex flex-col justify-between h-full w-full text-left"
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

              <div
                className="text-[10px] font-bold tracking-[0.2em] uppercase"
                style={{ color: accent }}
              >
                {isVice6
                  ? 'SPECIAL EDITION · LTD-GT6'
                  : isReckoning
                    ? 'LIMITED EDITION · LTD-RCK'
                    : 'LIMITED EDITION · LTD-MRG'}
              </div>

              <h2
                className="font-condensed text-[34px] font-bold tracking-[0.06em] uppercase leading-tight mt-0.5"
                style={{ color: '#FFF8FC' }}
              >
                {isVice6 ? 'VICE VI' : isReckoning ? 'RECKONING' : 'MIRAGE'}
              </h2>
              <p className="text-[13px] text-white/70 mb-4 max-w-[260px]">
                {isVice6
                  ? 'Pink & purple Miami palms, analog synth keys & 5-star Vice nights.'
                  : isReckoning
                    ? 'Latverian armor, multiverse astrolabe & the final hour.'
                    : 'Arrakis twin moons, Ornithopters & Shai-Hulud below.'}
              </p>

              {/* 4 Spec Tiles */}
              <div className="grid grid-cols-2 gap-2 w-full mb-5">
                {(isVice6
                  ? [
                      { icon: <ImageIcon className="w-3.5 h-3.5" />, label: '9 WALLPAPERS' },
                      { icon: <Sun className="w-3.5 h-3.5" />, label: 'PALM SKYLINE' },
                      { icon: <Volume2 className="w-3.5 h-3.5" />, label: 'SYNTH KEYS' },
                      { icon: <Sparkles className="w-3.5 h-3.5" />, label: 'MIAMI MOODS' },
                    ]
                  : [
                      {
                        icon: isReckoning ? <ImageIcon className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />,
                        label: isReckoning ? '6 WALLPAPERS' : 'ARRAKIS SCENE',
                      },
                      {
                        icon: isReckoning ? <Clock className="w-3.5 h-3.5" /> : <Waves className="w-3.5 h-3.5" />,
                        label: isReckoning ? 'ASTROLABE DIAL' : 'ARRAKIS DUNES',
                      },
                      {
                        icon: <Volume2 className="w-3.5 h-3.5" />,
                        label: isReckoning ? 'DOOMSDAY CHIME' : 'THUMPER PULSE',
                      },
                      { icon: <Vibrate className="w-3.5 h-3.5" />, label: 'OWN HAPTICS' },
                    ]
                ).map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-[10px] font-bold tracking-wider uppercase"
                    style={{
                      borderColor: `${accent}35`,
                      backgroundColor: `${accent}12`,
                      color: '#F3F4F6',
                    }}
                  >
                    <span style={{ color: accent }}>{spec.icon}</span>
                    <span>{spec.label}</span>
                  </div>
                ))}
              </div>

              {/* Selectable Theme Wallpaper Strip alongside Apply Theme */}
              {wallpaperOptions && wallpaperOptions.length > 0 && (
                <div className="w-full mb-4 text-left" data-testid={`showcase-wallpapers-${view}`}>
                  <div className="flex items-center justify-between mb-2 px-0.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] uppercase text-white/75">
                      <ImageIcon className="w-3 h-3" style={{ color: accent }} />
                      CHOOSE WALLPAPER
                    </span>
                    <span className="text-[10px] font-semibold" style={{ color: accent }}>
                      {activeWallpaper?.label}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 overflow-x-auto no-scrollbar pb-1">
                    {wallpaperOptions.map((wp) => {
                      const selected = activeWallpaper?.id === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => {
                            playCalcSound(soundEnabled, Math.max(soundVolume, 40), profile, 'digit');
                            setChosenWallpaperId(wp.id);
                          }}
                          aria-label={`Select ${wp.label} wallpaper`}
                          aria-pressed={selected}
                          className="shrink-0 w-[60px] flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                          data-testid={`wallpaper-opt-${wp.id}`}
                        >
                          <div
                            className="relative w-[60px] h-[84px] rounded-xl overflow-hidden flex items-center justify-center"
                            style={{
                              background: isVice6
                                ? 'linear-gradient(165deg, #5B145C 0%, #16092B 100%)'
                                : 'radial-gradient(circle at 50% 40%, #16442A 0%, #040D07 100%)',
                              border: selected
                                ? `2px solid ${accent}`
                                : '1px solid rgba(255,255,255,0.16)',
                              boxShadow: selected ? `0 0 12px ${accent}55` : undefined,
                            }}
                          >
                            {wp.src ? (
                              <img
                                src={wp.src}
                                alt={wp.label}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                                style={{ objectPosition: wp.objectPosition || 'center center' }}
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center px-1 text-center">
                                <Sparkles className="w-4 h-4 mb-1" style={{ color: accent }} />
                                <span className="text-[8px] font-bold uppercase tracking-wider text-white/80">
                                  LIVE
                                </span>
                              </div>
                            )}
                            {selected && (
                              <span
                                className="absolute bottom-1 right-1 w-4 h-4 rounded-full flex items-center justify-center shadow"
                                style={{ backgroundColor: accent, color: accentText }}
                              >
                                <Check className="w-2.5 h-2.5" strokeWidth={3} />
                              </span>
                            )}
                          </div>
                          <span
                            className="w-full truncate text-center text-[9px] font-semibold"
                            style={{ color: selected ? '#FFFFFF' : 'rgba(255,255,255,0.58)' }}
                          >
                            {wp.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Interactive Sound & Haptic Audition & Live Preview */}
              <div className="grid grid-cols-2 gap-2.5 w-full mb-2.5">
                <motion.div
                  key={keyPressPulse}
                  initial={keyPressPulse > 0 ? { scale: 0.96 } : false}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.16 }}
                  className="w-full"
                >
                  <GlassButton
                    size="md"
                    material="clear"
                    tint={0.22}
                    onClick={handlePressTestKey}
                    className="w-full !h-11 font-condensed text-[13px] font-bold tracking-[0.12em] uppercase"
                    style={{
                      borderColor: accent,
                      color: accent,
                      backgroundColor: `${accent}18`,
                    }}
                  >
                    SOUND TEST
                  </GlassButton>
                </motion.div>

                <GlassButton
                  size="md"
                  material="clear"
                  tint={0.2}
                  icon={<Eye className="w-3.5 h-3.5" style={{ color: accent }} />}
                  onClick={handleStartPreview}
                  className="w-full !h-11 font-condensed text-[13px] font-bold tracking-[0.12em] uppercase"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    color: '#FFFFFF',
                    borderColor: 'rgba(255,255,255,0.18)',
                  }}
                >
                  LIVE PREVIEW
                </GlassButton>
              </div>

              {/* Primary Apply CTA */}
              <GlassButton
                size="lg"
                material="tinted"
                onClick={() => {
                  playCalcSound(soundEnabled, Math.max(soundVolume, 45), profile, 'equals');
                  triggerHaptic(hapticEnabled, hapticIntensity, true);
                  onApplySkin(view, activeWallpaper?.id);
                }}
                className="w-full !h-12 font-condensed text-[16px] font-bold tracking-[0.12em] uppercase shadow-xl"
                style={{
                  backgroundColor: accent,
                  color: accentText,
                }}
                data-testid={`apply-theme-btn-${view}`}
              >
                APPLY {isVice6 ? 'VICE VI' : isReckoning ? 'RECKONING' : 'MIRAGE'}
              </GlassButton>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
