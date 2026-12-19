import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Check, ImagePlus, RefreshCw, Sparkles } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import {
  ALL_SKINS,
  CORE_SKINS,
  STORE_SKIN_CARDS,
  THEME_WALLPAPERS,
  getThemeWallpaper,
} from '../data/skins';
import { SettingsState, SkinId, SkinTheme } from '../types/calculator';
import {
  MirageSandwormArt,
  ReckoningMaskArt,
  ViceLogoArt,
  ViceMiamiOverlay,
} from './ReckoningAndMirageScenes';
import { SPRING_SCREEN, shouldDismissHorizontalSwipe } from '../logic/motionPhysics';

interface SkinStoreViewProps {
  skin: SkinTheme;
  settings: SettingsState;
  dynaprintSkin: SkinTheme;
  wallpaperSeedColor: string;
  wallpaperSourceLabel: string;
  onSyncDeviceWallpaper: () => void;
  onSampleWallpaperFile: (file: File) => void;
  onPickCustomWallpaperColor: (hex: string) => void;
  onBack: () => void;
  onOpenDunesday: (view: 'hub' | 'reckoning' | 'mirage' | 'vice6') => void;
  onUnlockAndApplySkin: (skinId: SkinId, wallpaperId?: string) => void;
  onSelectThemeWallpaper: (skinId: SkinId, wallpaperId: string) => void;
  newsprintUnlocked: boolean;
  onOpenDetectiveCase: () => void;
}

export const SkinStoreView: React.FC<SkinStoreViewProps> = ({
  skin,
  settings,
  dynaprintSkin,
  wallpaperSeedColor,
  wallpaperSourceLabel,
  onSyncDeviceWallpaper,
  onSampleWallpaperFile,
  onPickCustomWallpaperColor,
  onBack,
  onOpenDunesday,
  onUnlockAndApplySkin,
  onSelectThemeWallpaper,
  newsprintUnlocked,
  onOpenDetectiveCase,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const viceActive = settings.skin === 'vice6';
  const viceWallpaper = getThemeWallpaper('vice6', settings.themeWallpapers?.vice6);
  const reckoningWallpaper = getThemeWallpaper('reckoning', settings.themeWallpapers?.reckoning);
  const viceWallpapers = THEME_WALLPAPERS.vice6 ?? [];
  const reckoningWallpapers = THEME_WALLPAPERS.reckoning ?? [];

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{
        x: '100%',
        transition: { duration: settings.liteEffectsMode ? 0.14 : 0.24, ease: [0.32, 0.72, 0, 1] },
      }}
      transition={settings.liteEffectsMode ? { duration: 0.14 } : SPRING_SCREEN}
      drag={settings.liteEffectsMode ? false : 'x'}
      dragDirectionLock
      dragConstraints={{ left: 0, right: 320 }}
      dragSnapToOrigin
      dragElastic={{ left: 0, right: 0.25 }}
      onDragEnd={(_, info) => {
        if (shouldDismissHorizontalSwipe(info.offset.x, info.velocity.x)) {
          onBack();
        }
      }}
      className={`absolute inset-0 z-50 flex flex-col h-full w-full select-none will-change-transform ${
        skin.isBlueprint ? 'bg-blueprint-grid' : ''
      }`}
      style={{ backgroundColor: skin.canvasBg, color: skin.ink }}
    >
      {/* Header */}
      <header className="relative flex items-center justify-center px-5 pt-[max(16px,env(safe-area-inset-top))] pb-3 shrink-0">
        <GlassButton
          size="md"
          material="clear"
          tint={0.12}
          optics={{ mirror: 0, cursorLight: false }}
          glassDisabled={settings.liteEffectsMode}
          icon={<ArrowLeft className="w-5 h-5" strokeWidth={2.1} />}
          onClick={onBack}
          aria-label="Back from skin store"
          className="!absolute left-4 !size-11"
          style={{ color: skin.ink }}
        />
        <h1 className="font-condensed text-[21px] font-bold tracking-wider uppercase">
          SKIN STORE
        </h1>
      </header>

      {/* Scrollable Store Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(40px,env(safe-area-inset-bottom))] no-scrollbar">
        {/* CURATED TOP PEDESTAL: SYSTEM + MAIN 4 CORE ORIGINALS */}
        <section
          className="rounded-2xl p-4 mb-4 border contain-card"
          style={{
            backgroundColor: skin.cardBg,
            borderColor: skin.divider,
          }}
          data-testid="store-core-section"
        >
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div
                className="text-[9px] font-bold tracking-[0.2em] uppercase"
                style={{ color: skin.accent }}
              >
                ESSENTIAL COLLECTION
              </div>
              <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase leading-tight">
                CORE ORIGINALS
              </h2>
            </div>
            <span className="text-[11px] font-medium" style={{ color: skin.inkMuted }}>
              Core 5
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {CORE_SKINS.map((rawCore) => {
              const s = rawCore.id === 'dynaprint' ? dynaprintSkin : rawCore;
              const isLockedNewsprint = s.id === 'newsprint' && !newsprintUnlocked;
              const active = !isLockedNewsprint && settings.skin === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => (isLockedNewsprint ? onOpenDetectiveCase() : onUnlockAndApplySkin(s.id))}
                  aria-label={
                    isLockedNewsprint
                      ? "Open The Editor's Case File to unlock Aksh's Favourite Theme"
                      : `Select ${s.name} skin`
                  }
                  aria-pressed={active}
                  className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl cursor-pointer group active:scale-95 transition-transform"
                  style={{
                    backgroundColor: active ? skin.accentSoft : 'transparent',
                  }}
                  data-testid={isLockedNewsprint ? 'store-swatch-newsprint-locked' : `store-swatch-${s.id}`}
                >
                  <div className="relative flex items-center justify-center w-[52px] h-[52px]">
                    <svg viewBox="0 0 72 72" className="w-full h-full overflow-visible">
                      <polygon
                        points="22,3 50,3 69,22 69,50 50,69 22,69 3,50 3,22"
                        fill={isLockedNewsprint ? skin.accentSoft : s.badgeOctagonBg}
                        stroke={
                          isLockedNewsprint
                            ? skin.accent
                            : active
                              ? skin.accent
                              : 'rgba(128,128,128,0.28)'
                        }
                        strokeWidth={isLockedNewsprint ? 1.8 : active ? 3 : 1.3}
                        strokeDasharray={isLockedNewsprint ? '6 4' : undefined}
                      />
                      {s.isBlueprint && (
                        <polygon
                          points="24,8 48,8 64,24 64,48 48,64 24,64 8,48 8,24"
                          fill="none"
                          stroke="rgba(255,255,255,0.28)"
                          strokeWidth="1"
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span
                        className="font-bold text-[19px] leading-none tracking-tight"
                        style={{
                          color: isLockedNewsprint
                            ? skin.ink
                            : s.isBlueprint
                              ? 'transparent'
                              : s.badgeOctagonNum,
                          WebkitTextStroke:
                            !isLockedNewsprint && s.isBlueprint ? '1.5px #FFFFFF' : undefined,
                        }}
                      >
                        {isLockedNewsprint ? '?' : '7'}
                      </span>
                      <span
                        className="w-1.5 h-1.5 rounded-full -mt-2.5 ml-0.5"
                        style={{
                          backgroundColor: isLockedNewsprint ? skin.accent : s.badgeOctagonDot,
                        }}
                      />
                    </div>

                    <AnimatePresence>
                      {active && (
                        <motion.span
                          initial={{ scale: 0.3, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.3, opacity: 0 }}
                          transition={{ duration: 0.14 }}
                          className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-md"
                          style={{ backgroundColor: skin.accent, color: skin.accentText }}
                        >
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <span
                    className="font-condensed text-[9.5px] font-bold tracking-wider uppercase"
                    style={{ color: isLockedNewsprint || active ? skin.accent : skin.inkMuted }}
                  >
                    {isLockedNewsprint ? '???' : s.name}
                  </span>
                </button>
              );
            })}
          </div>
          {!newsprintUnlocked && (
            <p className="text-[11px] font-medium mt-2.5 text-center" style={{ color: skin.inkMuted }}>
              Tap <strong style={{ color: skin.accent }}>???</strong> to crack The Editor&apos;s Case File &amp; unlock Aksh&apos;s Favourite Theme.
            </p>
          )}
        </section>

        {/* SYSTEM WALLPAPER MATERIAL 3 COLOR SOURCE */}
        <section
          className="rounded-2xl p-3.5 mb-5 border contain-card"
          style={{
            backgroundColor: skin.cardBg,
            borderColor: skin.divider,
          }}
          data-testid="dynaprint-wallpaper-studio"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-7 h-7 rounded-full shrink-0 border"
                style={{
                  backgroundColor: dynaprintSkin.accent,
                  borderColor: skin.divider,
                }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="font-condensed text-[14px] font-bold tracking-wide uppercase leading-tight">
                  SYSTEM MATERIAL 3 SOURCE
                </div>
                <div className="text-[10.5px] truncate" style={{ color: skin.inkMuted }}>
                  {wallpaperSourceLabel} · {wallpaperSeedColor}
                </div>
              </div>
            </div>

            <label
              aria-label="Pick custom system wallpaper color"
              className="relative w-11 h-11 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform shrink-0 border"
              style={{
                backgroundColor: dynaprintSkin.canvasBg,
                borderColor: dynaprintSkin.accent,
              }}
              title="Fine-tune system color"
            >
              <span
                className="w-5 h-5 rounded-full"
                style={{ backgroundColor: dynaprintSkin.accent }}
              />
              <input
                type="color"
                value={wallpaperSeedColor}
                onChange={(e) => onPickCustomWallpaperColor(e.target.value)}
                className="sr-only"
                data-testid="dynaprint-color-input"
              />
            </label>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onSampleWallpaperFile(file);
              }
              e.target.value = '';
            }}
            className="hidden"
            data-testid="dynaprint-file-input"
          />

          <div className="grid grid-cols-2 gap-2">
            <GlassButton
              size="md"
              material="tinted"
              glassDisabled={settings.liteEffectsMode}
              icon={<ImagePlus className="w-3.5 h-3.5" />}
              onClick={() => fileInputRef.current?.click()}
              className="!h-11 !px-3 rounded-xl font-condensed text-[12px] font-bold tracking-wider uppercase"
              style={{
                backgroundColor: skin.accent,
                color: skin.accentText,
              }}
              data-testid="dynaprint-pick-image-btn"
            >
              PICK WALLPAPER
            </GlassButton>

            <GlassButton
              size="md"
              material="clear"
              tint={0.2}
              optics={{ mirror: 0, cursorLight: false }}
              glassDisabled={settings.liteEffectsMode}
              icon={<RefreshCw className="w-3.5 h-3.5" style={{ color: skin.accent }} />}
              onClick={onSyncDeviceWallpaper}
              className="!h-11 !px-3 rounded-xl font-condensed text-[12px] font-bold tracking-wider uppercase"
              style={{
                color: skin.ink,
              }}
              data-testid="dynaprint-sync-device-btn"
            >
              SYNC DEVICE
            </GlassButton>
          </div>
        </section>

        {/* SPECIAL EDITION: GTA VI (VICE VI) FEATURED HERO */}
        <div
          className="relative rounded-2xl p-4 mb-5 overflow-hidden border"
          style={{
            background: 'linear-gradient(145deg, #4C1D95 0%, #240B47 52%, #16092B 100%)',
            borderColor: viceActive ? '#FF46A2' : 'rgba(255, 70, 162, 0.35)',
            color: '#FFF5FB',
          }}
          data-testid="store-vice6-card"
        >
          {viceWallpaper?.src ? (
            <>
              <img
                src={viceWallpaper.src}
                alt={viceWallpaper.label}
                decoding="async"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                style={{ objectPosition: viceWallpaper.objectPosition || 'center center' }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16,6,34,0.62) 0%, rgba(18,7,38,0.52) 48%, rgba(14,5,30,0.88) 100%)',
                }}
              />
            </>
          ) : (
            <ViceMiamiOverlay liteEffectsMode={true} />
          )}

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[9px] font-bold tracking-[0.2em] uppercase text-[#FF7EC3]">
                SPECIAL EDITION · LTD-GT6
              </div>
              <div className="font-condensed text-[24px] font-bold tracking-wider leading-tight mt-0.5">
                VICE VI
              </div>
              <p className="text-[11px] font-medium text-pink-100/85 mt-0.5 leading-snug">
                Miami pink & purple palms, analog synth & wallpapers
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenDunesday('vice6')}
              aria-label="Preview Vice VI showcase"
              className="shrink-0 w-[86px] h-[68px] rounded-xl bg-black/35 border border-pink-300/30 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <ViceLogoArt className="w-16 h-10 drop-shadow-[0_2px_10px_rgba(255,70,162,0.55)]" />
            </button>
          </div>

          {/* Inline Wallpaper Selector for Vice VI */}
          <div className="relative z-10 mt-3 pt-2.5 border-t border-white/10">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[9px] font-bold tracking-[0.16em] uppercase text-pink-200/80">
                WALLPAPER
              </span>
              <span className="text-[9.5px] font-semibold text-[#FF7EC3]">
                {viceWallpaper?.label}
              </span>
            </div>
            <div
              onPointerDownCapture={(e) => e.stopPropagation()}
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
            >
              {viceWallpapers.map((wp) => {
                const selected = viceWallpaper?.id === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onSelectThemeWallpaper('vice6', wp.id)}
                    aria-label={`Choose ${wp.label} wallpaper for Vice VI`}
                    aria-pressed={selected}
                    className="relative shrink-0 w-10 h-14 rounded-lg overflow-hidden cursor-pointer active:scale-95 transition-transform flex items-center justify-center"
                    style={{
                      background: 'linear-gradient(165deg, #5B145C 0%, #16092B 100%)',
                      border: selected ? '2px solid #FF46A2' : '1px solid rgba(255,255,255,0.22)',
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
                      <Sparkles className="w-3.5 h-3.5 text-[#FF7EC3]" />
                    )}
                    {selected && (
                      <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#FF46A2] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 mt-3">
            <GlassButton
              size="xs"
              material="clear"
              tint={0.28}
              optics={{ mirror: 0, cursorLight: false }}
              glassDisabled={settings.liteEffectsMode}
              onClick={() => onOpenDunesday('vice6')}
              className="!h-8 !px-3.5 text-[11px] font-bold tracking-wider uppercase bg-black/30 text-white"
            >
              INSPECT
            </GlassButton>
            <GlassButton
              size="xs"
              material="tinted"
              glassDisabled={settings.liteEffectsMode}
              icon={viceActive ? <Check className="w-3 h-3" /> : undefined}
              onClick={() => onUnlockAndApplySkin('vice6', viceWallpaper?.id)}
              className="!h-8 !px-4 text-[11px] font-bold tracking-wider uppercase shadow-md"
              style={{
                backgroundColor: viceActive ? '#FFF5FB' : '#FF46A2',
                color: viceActive ? '#240B47' : '#FFFFFF',
              }}
            >
              {viceActive ? 'ACTIVE' : 'APPLY THEME'}
            </GlassButton>
          </div>
        </div>

        {/* DUNESDAY LIMITED EDITION HUB BANNER */}
        <button
          type="button"
          onClick={() => onOpenDunesday('hub')}
          className="w-full rounded-2xl p-4 mb-5 flex items-center justify-between text-left cursor-pointer active:scale-[0.985] transition-transform border border-amber-500/20"
          style={{
            background: 'linear-gradient(125deg, #2B1107 0%, #140B07 55%, #091B10 100%)',
            color: '#FFF6EB',
          }}
        >
          <div>
            <div className="text-[9px] font-bold tracking-[0.18em] uppercase text-amber-400">
              LIMITED EDITION
            </div>
            <div className="font-condensed text-[23px] font-bold tracking-wider leading-tight">
              DUNESDAY
            </div>
            <div className="mt-1 text-[11px] font-medium text-amber-100/75">
              Arrakis Mirage & Latverian Reckoning
            </div>
          </div>

          <div className="flex items-center gap-1.5 pr-1">
            <div className="w-11 h-16 rounded-lg bg-[#63220B] border border-amber-500/40 p-1 flex flex-col justify-between rotate-[-6deg]">
              <span className="text-[11px] font-bold text-amber-200 text-right">128</span>
              <div className="grid grid-cols-3 gap-0.5 opacity-60">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-1 rounded-full bg-amber-100/60" />
                ))}
              </div>
            </div>
            <div className="w-11 h-16 rounded-lg bg-[#092113] border border-emerald-400/40 p-1 flex flex-col justify-between rotate-[5deg] -ml-2">
              <span className="text-[11px] font-bold text-emerald-300 text-right">128</span>
              <div className="grid grid-cols-3 gap-0.5 opacity-60">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-1 rounded-full bg-emerald-200/60" />
                ))}
              </div>
            </div>
          </div>
        </button>

        {/* LIMITED DROP */}
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase">
            LIMITED DROP
          </h2>
          <span className="text-[11px] font-medium" style={{ color: skin.inkMuted }}>
            Cinema editions
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          {(['mirage', 'reckoning'] as const).map((id) => {
            const s = ALL_SKINS[id];
            const active = settings.skin === id;
            const code = id === 'mirage' ? 'LTD-MRG' : 'LTD-RCK';
            const tag = id === 'mirage' ? 'ARRAKIS' : 'DOOMSDAY';
            const cardWallpaper = id === 'reckoning' ? reckoningWallpaper : null;
            return (
              <div key={id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onOpenDunesday(id)}
                  className="relative rounded-2xl p-3 h-[196px] flex flex-col justify-between overflow-hidden cursor-pointer active:scale-[0.98] transition-transform text-left"
                  style={{
                    background:
                      id === 'mirage'
                        ? 'linear-gradient(165deg, #6F2910 0%, #3D1508 65%, #230A02 100%)'
                        : 'linear-gradient(165deg, #133822 0%, #07160E 65%, #030A06 100%)',
                    color: s.ink,
                    border: active
                      ? `2.5px solid ${skin.accent}`
                      : '1px solid rgba(255,255,255,0.14)',
                  }}
                >
                  {cardWallpaper?.src && (
                    <>
                      <img
                        src={cardWallpaper.src}
                        alt={cardWallpaper.label}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                        style={{ objectPosition: cardWallpaper.objectPosition || 'center center' }}
                      />
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(4,12,7,0.58) 0%, rgba(4,12,7,0.34) 48%, rgba(4,12,7,0.80) 100%)',
                        }}
                      />
                    </>
                  )}
                  <span
                    className="relative z-10 text-[8.5px] font-bold tracking-[0.16em] uppercase"
                    style={{ color: s.accent }}
                  >
                    {tag}
                  </span>
                  <div className="relative z-10 my-auto flex items-center justify-center">
                    {id === 'mirage' ? (
                      <MirageSandwormArt className="w-20 h-24" />
                    ) : (
                      !cardWallpaper?.src && <ReckoningMaskArt className="w-20 h-24" />
                    )}
                  </div>
                  <div className="relative z-10 grid grid-cols-4 gap-1 text-[9px] font-semibold text-center opacity-85">
                    <span>C</span><span>%</span><span>⌫</span><span style={{ color: s.accent }}>÷</span>
                    <span>7</span><span>8</span><span>9</span><span style={{ color: s.accent }}>×</span>
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2 px-0.5">
                  <div>
                    <div className="font-condensed text-[15px] font-bold tracking-wide uppercase">
                      {s.name}
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: skin.inkMuted }}>
                      {code}
                    </div>
                  </div>
                  <GlassButton
                    size="xs"
                    material="tinted"
                    glassDisabled={settings.liteEffectsMode}
                    icon={active ? <Check className="w-3 h-3" /> : undefined}
                    onClick={() =>
                      onUnlockAndApplySkin(id, id === 'reckoning' ? reckoningWallpaper?.id : undefined)
                    }
                    className="!h-7 !px-3 text-[11px] font-bold"
                    style={{
                      backgroundColor: active ? skin.accent : skin.accentSoft,
                      color: active ? skin.accentText : skin.accent,
                    }}
                  >
                    {active ? 'ACTIVE' : 'APPLY'}
                  </GlassButton>
                </div>
              </div>
            );
          })}
        </div>

        {/* Inline Wallpaper Selector for Doomsday / Reckoning */}
        <div
          className="rounded-2xl p-3 mb-7 border"
          style={{
            backgroundColor: '#07160E',
            borderColor: 'rgba(60, 232, 122, 0.25)',
            color: '#E8F7ED',
          }}
          data-testid="store-reckoning-wallpapers"
        >
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-[9px] font-bold tracking-[0.16em] uppercase text-[#3CE87A]">
                RECKONING WALLPAPERS
              </div>
              <div className="text-[10px] text-emerald-100/70">
                {reckoningWallpaper?.label}
              </div>
            </div>
            <GlassButton
              size="xs"
              material="tinted"
              glassDisabled={settings.liteEffectsMode}
              onClick={() => onUnlockAndApplySkin('reckoning', reckoningWallpaper?.id)}
              className="!h-7 !px-3 text-[10px] font-bold tracking-wider uppercase"
              style={{
                backgroundColor: settings.skin === 'reckoning' ? '#E8F7ED' : '#3CE87A',
                color: '#051A0D',
              }}
            >
              {settings.skin === 'reckoning' ? 'ACTIVE' : 'APPLY WITH WALLPAPER'}
            </GlassButton>
          </div>
          <div
            onPointerDownCapture={(e) => e.stopPropagation()}
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {reckoningWallpapers.map((wp) => {
              const selected = reckoningWallpaper?.id === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onSelectThemeWallpaper('reckoning', wp.id)}
                  aria-label={`Choose ${wp.label} wallpaper for Reckoning`}
                  aria-pressed={selected}
                  className="relative shrink-0 w-10 h-14 rounded-lg overflow-hidden cursor-pointer active:scale-95 transition-transform flex items-center justify-center"
                  style={{
                    background: 'radial-gradient(circle at 50% 40%, #16442A 0%, #040D07 100%)',
                    border: selected ? '2px solid #3CE87A' : '1px solid rgba(255,255,255,0.18)',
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
                    <Sparkles className="w-3.5 h-3.5 text-[#3CE87A]" />
                  )}
                  {selected && (
                    <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#3CE87A] text-[#051A0D] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* SKINS */}
        <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase">
          SKINS
        </h2>
        <p className="text-[11px] mb-3" style={{ color: skin.inkMuted }}>
          A new face for every numeral and key.
        </p>

        <div className="grid grid-cols-3 gap-2.5 mb-5">
          {STORE_SKIN_CARDS.map((card) => {
            const s = ALL_SKINS[card.id];
            const active = settings.skin === card.id;
            return (
              <div key={card.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onUnlockAndApplySkin(card.id)}
                  className="rounded-2xl p-2.5 h-[146px] flex flex-col justify-between cursor-pointer active:scale-[0.98] transition-transform text-left"
                  style={{
                    backgroundColor: s.canvasBg,
                    color: s.ink,
                    border: active ? `2.5px solid ${skin.accent}` : '1px solid rgba(128,128,128,0.2)',
                  }}
                  data-testid={`store-skin-card-${card.id}`}
                >
                  <div className="text-center mt-1">
                    <div className="text-[8px] opacity-60 tabular-nums">32 ÷ 4</div>
                    <div className="text-[26px] font-bold leading-none">128</div>
                  </div>
                  <div className="grid grid-cols-4 gap-0.5 text-[8px] font-semibold text-center opacity-75">
                    <span>C</span><span>%</span><span>⌫</span><span style={{ color: s.accent }}>÷</span>
                    <span>7</span><span>8</span><span>9</span><span style={{ color: s.accent }}>×</span>
                    <span>4</span><span>5</span><span>6</span><span style={{ color: s.accent }}>−</span>
                    <span>1</span><span>2</span><span>3</span><span style={{ color: s.accent }}>+</span>
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2 px-0.5 gap-1">
                  <div className="min-w-0">
                    <div className="font-condensed text-[13px] font-bold tracking-wide uppercase truncate">
                      {card.name}
                    </div>
                    <div className="text-[9.5px] font-medium" style={{ color: skin.inkMuted }}>
                      {card.code}
                    </div>
                  </div>
                  <GlassButton
                    size="xs"
                    material="tinted"
                    glassDisabled={settings.liteEffectsMode || !active}
                    icon={active ? <Check className="w-2.5 h-2.5" /> : undefined}
                    onClick={() => onUnlockAndApplySkin(card.id)}
                    className="!h-6 !px-2 text-[10px] font-bold shrink-0"
                    style={{
                      backgroundColor: active ? skin.accent : skin.accentSoft,
                      color: active ? skin.accentText : skin.accent,
                    }}
                    data-testid={`apply-skin-btn-${card.id}`}
                  >
                    {active ? 'ON' : 'APPLY'}
                  </GlassButton>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
