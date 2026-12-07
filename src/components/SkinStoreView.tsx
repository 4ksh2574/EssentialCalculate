import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import {
  ALL_SKINS,
  CORE_SKINS,
  STORE_MATERIALS,
  STORE_SKIN_CARDS,
  THEME_WALLPAPERS,
  getThemeWallpaper,
} from '../data/skins';
import { MaterialId, SettingsState, SkinId, SkinTheme } from '../types/calculator';
import {
  MirageSandwormArt,
  ReckoningMaskArt,
  ViceLogoArt,
  ViceMiamiOverlay,
} from './ReckoningAndMirageScenes';

interface SkinStoreViewProps {
  skin: SkinTheme;
  settings: SettingsState;
  onBack: () => void;
  onOpenDunesday: (view: 'hub' | 'reckoning' | 'mirage' | 'vice6') => void;
  onUnlockAndApplySkin: (skinId: SkinId, wallpaperId?: string) => void;
  onSelectThemeWallpaper: (skinId: SkinId, wallpaperId: string) => void;
  onUnlockMaterial: (materialId: MaterialId) => void;
}

export const SkinStoreView: React.FC<SkinStoreViewProps> = ({
  skin,
  settings,
  onBack,
  onOpenDunesday,
  onUnlockAndApplySkin,
  onSelectThemeWallpaper,
  onUnlockMaterial,
}) => {
  const viceActive = settings.skin === 'vice6';
  const viceWallpaper = getThemeWallpaper('vice6', settings.themeWallpapers?.vice6);
  const reckoningWallpaper = getThemeWallpaper('reckoning', settings.themeWallpapers?.reckoning);
  const viceWallpapers = THEME_WALLPAPERS.vice6 ?? [];
  const reckoningWallpapers = THEME_WALLPAPERS.reckoning ?? [];

  return (
    <motion.div
      initial={{ x: '24%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '24%', opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={`relative flex flex-col h-full w-full select-none ${
        skin.isBlueprint ? 'bg-blueprint-grid' : ''
      }`}
      style={{ backgroundColor: skin.canvasBg, color: skin.ink }}
    >
      {/* Header */}
      <header className="relative flex items-center justify-center px-5 pt-[max(16px,env(safe-area-inset-top))] pb-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back from skin store"
          className="absolute left-4 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90"
          style={{ color: skin.ink }}
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={2.1} />
        </button>
        <h1 className="font-condensed text-[21px] font-bold tracking-wider uppercase">
          SKIN STORE
        </h1>
      </header>

      {/* Scrollable Store Content */}
      <div className="flex-1 overflow-y-auto px-5 pb-[max(40px,env(safe-area-inset-bottom))] no-scrollbar">
        {/* CURATED TOP PEDESTAL: MAIN 4 CORE ORIGINALS */}
        <section
          className="rounded-2xl p-4 mb-5 border"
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
                ESSENTIAL QUARTET
              </div>
              <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase leading-tight">
                CORE ORIGINALS
              </h2>
            </div>
            <span className="text-[11px] font-medium" style={{ color: skin.inkMuted }}>
              Signature 4
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {CORE_SKINS.map((s) => {
              const active = settings.skin === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onUnlockAndApplySkin(s.id)}
                  aria-label={`Select ${s.name} skin`}
                  aria-pressed={active}
                  className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl cursor-pointer group active:scale-95 transition-transform"
                  style={{
                    backgroundColor: active ? skin.accentSoft : 'transparent',
                  }}
                >
                  <div className="relative flex items-center justify-center w-[58px] h-[58px]">
                    <svg viewBox="0 0 72 72" className="w-full h-full overflow-visible">
                      <polygon
                        points="22,3 50,3 69,22 69,50 50,69 22,69 3,50 3,22"
                        fill={s.badgeOctagonBg}
                        stroke={active ? skin.accent : 'rgba(128,128,128,0.28)'}
                        strokeWidth={active ? 3 : 1.3}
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
                        className="font-bold text-[22px] leading-none tracking-tight"
                        style={{
                          color: s.isBlueprint ? 'transparent' : s.badgeOctagonNum,
                          WebkitTextStroke: s.isBlueprint ? '1.5px #FFFFFF' : undefined,
                        }}
                      >
                        7
                      </span>
                      <span
                        className="w-1.5 h-1.5 rounded-full -mt-3 ml-0.5"
                        style={{ backgroundColor: s.badgeOctagonDot }}
                      />
                    </div>

                    <AnimatePresence>
                      {active && (
                        <motion.span
                          initial={{ scale: 0.3, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.3, opacity: 0 }}
                          transition={{ duration: 0.14 }}
                          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center shadow-md"
                          style={{ backgroundColor: skin.accent, color: skin.accentText }}
                        >
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <span
                    className="font-condensed text-[10.5px] font-bold tracking-wider uppercase"
                    style={{ color: active ? skin.accent : skin.inkMuted }}
                  >
                    {s.name}
                  </span>
                </button>
              );
            })}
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
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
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
            <button
              type="button"
              onClick={() => onOpenDunesday('vice6')}
              className="px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-wider uppercase border border-white/25 bg-black/30 text-white cursor-pointer active:scale-95 transition-transform"
            >
              INSPECT
            </button>
            <button
              type="button"
              onClick={() => onUnlockAndApplySkin('vice6', viceWallpaper?.id)}
              className="flex items-center gap-1 px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wider uppercase cursor-pointer active:scale-95 transition-transform shadow-md"
              style={{
                backgroundColor: viceActive ? '#FFF5FB' : '#FF46A2',
                color: viceActive ? '#240B47' : '#FFFFFF',
              }}
            >
              {viceActive ? (
                <>
                  <Check className="w-3 h-3" /> ACTIVE
                </>
              ) : (
                'APPLY THEME'
              )}
            </button>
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
                  <button
                    type="button"
                    onClick={() =>
                      onUnlockAndApplySkin(id, id === 'reckoning' ? reckoningWallpaper?.id : undefined)
                    }
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: active ? skin.accent : skin.accentSoft,
                      color: active ? skin.accentText : skin.accent,
                    }}
                  >
                    {active ? (
                      <>
                        <Check className="w-3 h-3" /> ACTIVE
                      </>
                    ) : (
                      'APPLY'
                    )}
                  </button>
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
            <button
              type="button"
              onClick={() => onUnlockAndApplySkin('reckoning', reckoningWallpaper?.id)}
              className="px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase cursor-pointer active:scale-95 transition-transform"
              style={{
                backgroundColor: settings.skin === 'reckoning' ? '#E8F7ED' : '#3CE87A',
                color: '#051A0D',
              }}
            >
              {settings.skin === 'reckoning' ? 'ACTIVE' : 'APPLY WITH WALLPAPER'}
            </button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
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

        {/* MATERIALS */}
        <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase">
          MATERIALS
        </h2>
        <p className="text-[11px] mb-3" style={{ color: skin.inkMuted }}>
          Look, sound and haptics, made as one set.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-7">
          {STORE_MATERIALS.map((mat) => {
            const active = settings.material === mat.id;
            return (
              <div key={mat.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onUnlockMaterial(mat.id)}
                  className="rounded-2xl p-3 h-[176px] flex flex-col justify-between cursor-pointer active:scale-[0.98] transition-transform text-left"
                  style={{
                    background: mat.bg,
                    color: mat.numColor,
                    border: active ? `2.5px solid ${skin.accent}` : '1px solid rgba(255,255,255,0.10)',
                  }}
                >
                  <div className="text-center mt-2">
                    <div className="text-[9px] opacity-60 tabular-nums">32 ÷ 4</div>
                    <div className="text-[32px] font-bold leading-none">128</div>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <span
                        key={i}
                        className="h-4 rounded-[4px]"
                        style={{
                          backgroundColor: (i + 1) % 4 === 0 ? mat.accentColor : mat.keyBg,
                          opacity: (i + 1) % 4 === 0 ? 0.85 : 1,
                        }}
                      />
                    ))}
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2 px-0.5">
                  <div>
                    <div className="font-condensed text-[15px] font-bold tracking-wide uppercase">
                      {mat.name}
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: skin.inkMuted }}>
                      {mat.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnlockMaterial(mat.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: active ? skin.accent : skin.accentSoft,
                      color: active ? skin.accentText : skin.accent,
                    }}
                  >
                    {active ? (
                      <>
                        <Check className="w-3 h-3" /> ON
                      </>
                    ) : (
                      'USE'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* SKINS */}
        <h2 className="font-condensed text-[19px] font-bold tracking-wide uppercase">
          SKINS
        </h2>
        <p className="text-[11px] mb-3" style={{ color: skin.inkMuted }}>
          A new face for every numeral and key.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          {STORE_SKIN_CARDS.map((card) => {
            const s = ALL_SKINS[card.id];
            const active = settings.skin === card.id;
            return (
              <div key={card.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onUnlockAndApplySkin(card.id)}
                  className="rounded-2xl p-3 h-[176px] flex flex-col justify-between cursor-pointer active:scale-[0.98] transition-transform text-left"
                  style={{
                    backgroundColor: s.canvasBg,
                    color: s.ink,
                    border: active ? `2.5px solid ${skin.accent}` : '1px solid rgba(128,128,128,0.2)',
                  }}
                >
                  <div className="text-center mt-2">
                    <div className="text-[9px] opacity-60 tabular-nums">32 ÷ 4</div>
                    <div className="text-[32px] font-bold leading-none">128</div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[9px] font-semibold text-center opacity-75">
                    <span>C</span><span>%</span><span>⌫</span><span style={{ color: s.accent }}>÷</span>
                    <span>7</span><span>8</span><span>9</span><span style={{ color: s.accent }}>×</span>
                    <span>4</span><span>5</span><span>6</span><span style={{ color: s.accent }}>−</span>
                    <span>1</span><span>2</span><span>3</span><span style={{ color: s.accent }}>+</span>
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2 px-0.5">
                  <div>
                    <div className="font-condensed text-[15px] font-bold tracking-wide uppercase">
                      {card.name}
                    </div>
                    <div className="text-[10px] font-medium" style={{ color: skin.inkMuted }}>
                      {card.code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnlockAndApplySkin(card.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: active ? skin.accent : skin.accentSoft,
                      color: active ? skin.accentText : skin.accent,
                    }}
                  >
                    {active ? (
                      <>
                        <Check className="w-3 h-3" /> ACTIVE
                      </>
                    ) : (
                      'APPLY'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
