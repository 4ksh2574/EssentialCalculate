import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  ChevronRight,
  Divide,
  Download,
  Eye,
  Grid2x2,
  Lightbulb,
  Maximize,
  PlayCircle,
  RefreshCw,
  Sigma,
  Sparkles,
  Star,
  Type,
  Vibrate,
  Volume2,
  Zap,
} from 'lucide-react';
import { APP_ICONS, CORE_SKINS } from '../data/skins';
import {
  AppIconId,
  SettingsState,
  SkinId,
  SkinTheme,
  SoundProfile,
} from '../types/calculator';
import { SOUND_DESCRIPTIONS, SOUND_PROFILE_LABELS } from '../utils/sound';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
  settings: SettingsState;
  onSelectSkin: (skinId: SkinId) => void;
  onOpenStore: () => void;
  onOpenDunesday: () => void;
  onSelectAppIcon: (iconId: AppIconId) => void;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onVolumePreview: (volume: number, profileOverride?: SoundProfile) => void;
  onResetTips: () => void;
  onAddQuickTile: () => void;
  onOpenWidgets: () => void;
  onOpenRate: () => void;
  updateChecking: boolean;
  updateStatusText: string;
  hasAvailableUpdate: boolean;
  onCheckUpdates: () => void;
  onOpenUpdateModal: () => void;
}

const SOUND_PROFILES_LIST: SoundProfile[] = [
  'pop',
  'mellow',
  'typewriter',
  'reckoning',
  'mirage',
  'chrome',
  'glass',
  'wood',
  'neon',
  'mechanical',
];

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  open,
  onClose,
  skin,
  settings,
  onSelectSkin,
  onOpenStore,
  onOpenDunesday,
  onSelectAppIcon,
  onUpdateSettings,
  onVolumePreview,
  onResetTips,
  onAddQuickTile,
  onOpenWidgets,
  onOpenRate,
  updateChecking,
  updateStatusText,
  hasAvailableUpdate,
  onCheckUpdates,
  onOpenUpdateModal,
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
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={
              settings.liteEffectsMode
                ? { duration: 0.18, ease: 'easeOut' }
                : { type: 'spring', damping: 30, stiffness: 330 }
            }
            role="dialog"
            aria-label="Skins and settings"
            className={`relative z-10 w-full rounded-t-[26px] shadow-2xl flex flex-col max-h-[84%] transition-colors duration-300 ${
              skin.isBlueprint ? 'bg-blueprint-grid' : ''
            }`}
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            {/* Drag Handle */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close skins and settings"
              className="w-full pt-3 pb-1 flex justify-center cursor-pointer shrink-0"
            >
              <span
                className="w-10 h-1 rounded-full opacity-25"
                style={{ backgroundColor: skin.ink }}
              />
            </button>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 pb-[max(32px,env(safe-area-inset-bottom))] pt-2 no-scrollbar">
              {/* SKINS HEADER */}
              <h2 className="font-condensed text-[20px] font-bold tracking-wide uppercase mb-3">
                SKINS
              </h2>

              {/* 4 Core Skins Grid */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                {CORE_SKINS.map((s) => {
                  const active = settings.skin === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectSkin(s.id)}
                      aria-label={`Select ${s.name} skin`}
                      aria-pressed={active}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group active:scale-95 transition-transform"
                    >
                      <div className="relative flex items-center justify-center w-[64px] h-[64px]">
                        {/* Octagonal chamfered skin swatch */}
                        <svg viewBox="0 0 72 72" className="w-full h-full overflow-visible">
                          <polygon
                            points="22,3 50,3 69,22 69,50 50,69 22,69 3,50 3,22"
                            fill={s.badgeOctagonBg}
                            stroke={active ? skin.accent : 'rgba(128,128,128,0.22)'}
                            strokeWidth={active ? 2.8 : 1.2}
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
                            className="font-bold text-[24px] leading-none tracking-tight"
                            style={{
                              color: s.isBlueprint ? 'transparent' : s.badgeOctagonNum,
                              WebkitTextStroke: s.isBlueprint ? '1.5px #FFFFFF' : undefined,
                            }}
                          >
                            7
                          </span>
                          <span
                            className="w-2 h-2 rounded-full -mt-3 ml-0.5"
                            style={{ backgroundColor: s.badgeOctagonDot }}
                          />
                        </div>

                        <AnimatePresence>
                          {active && (
                            <motion.span
                              initial={{ scale: 0.3, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.3, opacity: 0 }}
                              transition={
                                settings.liteEffectsMode
                                  ? { duration: 0.1 }
                                  : { type: 'spring', stiffness: 520, damping: 24 }
                              }
                              className="absolute bottom-0 right-0 w-5 h-5 rounded-full flex items-center justify-center shadow-md"
                              style={{ backgroundColor: skin.accent, color: skin.accentText }}
                            >
                              <Check className="w-3 h-3" strokeWidth={3} />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <span
                        className="font-condensed text-[11px] font-bold tracking-wider uppercase"
                        style={{ color: active ? skin.ink : skin.inkMuted }}
                      >
                        {s.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* LIMITED EDITION DUNESDAY BANNER */}
              <button
                type="button"
                onClick={onOpenDunesday}
                className="w-full rounded-2xl p-3.5 mb-2.5 flex items-center justify-between overflow-hidden relative cursor-pointer active:scale-[0.985] transition-transform text-left"
                style={{
                  background: 'linear-gradient(125deg, #27130B 0%, #140B07 60%, #1B1712 100%)',
                  color: '#FFF6EB',
                }}
              >
                <div className="z-10">
                  <div className="text-[9px] font-bold tracking-[0.18em] uppercase text-amber-400">
                    LIMITED EDITION
                  </div>
                  <div className="font-condensed text-[22px] font-bold tracking-wider leading-tight mt-0.5">
                    DUNESDAY
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-amber-100/75">
                    Mirage & Reckoning
                  </div>
                </div>

                {/* Mini dual calculator previews */}
                <div className="flex items-center gap-1.5 pr-1 z-10">
                  <div className="w-11 h-16 rounded-lg bg-[#7A2B12] border border-amber-500/40 p-1 flex flex-col justify-between rotate-[-6deg] shadow-lg">
                    <span className="text-[11px] font-bold text-amber-200 text-right leading-none">
                      128
                    </span>
                    <div className="grid grid-cols-3 gap-0.5 opacity-60">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <span key={i} className="h-1.5 rounded-full bg-amber-100/60" />
                      ))}
                    </div>
                  </div>
                  <div className="w-11 h-16 rounded-lg bg-[#0D2E1D] border border-emerald-400/40 p-1 flex flex-col justify-between rotate-[5deg] shadow-lg -ml-2">
                    <span className="text-[11px] font-bold text-emerald-300 text-right leading-none">
                      128
                    </span>
                    <div className="grid grid-cols-3 gap-0.5 opacity-60">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <span key={i} className="h-1.5 rounded-full bg-emerald-200/60" />
                      ))}
                    </div>
                  </div>
                </div>
              </button>

              {/* SKIN STORE BANNER */}
              <button
                type="button"
                onClick={onOpenStore}
                className="w-full rounded-2xl p-3.5 mb-5 flex items-center justify-between cursor-pointer active:scale-[0.985] transition-transform text-left"
                style={{ backgroundColor: skin.cardBg }}
              >
                <div className="flex items-center gap-3">
                  {/* Mini stacked preview tiles */}
                  <div className="relative w-14 h-10 shrink-0">
                    <div className="absolute left-0 top-1 w-7 h-8 rounded-md bg-[#E6EDE0] border border-black/15 rotate-[-8deg] flex items-center justify-center text-[8px] font-bold text-[#1E2F1A]">
                      128
                    </div>
                    <div className="absolute left-3.5 top-0 w-7 h-8 rounded-md bg-[#1C2026] border border-white/15 flex items-center justify-center text-[8px] font-bold text-white z-10">
                      128
                    </div>
                    <div className="absolute left-7 top-1 w-7 h-8 rounded-md bg-[#2E1322] border border-rose-400/30 rotate-[8deg] flex items-center justify-center text-[8px] font-bold text-rose-200">
                      128
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-condensed text-[17px] font-bold tracking-wide uppercase">
                        SKIN STORE
                      </span>
                    </div>
                    <div className="text-[11px] font-medium" style={{ color: skin.inkMuted }}>
                      3 skins and 5 materials
                    </div>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: skin.inkMuted }} />
              </button>

              {/* LOOK SECTION */}
              <SectionLabel label="LOOK" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5"
                style={{ backgroundColor: skin.cardBg }}
              >
                <div className="font-condensed text-[12px] font-bold tracking-wider uppercase mb-3">
                  APP ICON
                </div>
                <div className="grid grid-cols-4 gap-2.5 mb-2.5">
                  {APP_ICONS.map((ic) => {
                    const selected = settings.appIcon === ic.id;
                    return (
                      <button
                        key={ic.id}
                        type="button"
                        onClick={() => onSelectAppIcon(ic.id)}
                        className="flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                      >
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center transition-all"
                          style={{
                            boxShadow: selected ? `0 0 0 2.5px ${skin.accent}` : undefined,
                          }}
                        >
                          <AppIconGlyph id={ic.id} />
                        </div>
                        <span
                          className="text-[10px] font-semibold"
                          style={{ color: selected ? skin.ink : skin.inkMuted }}
                        >
                          {ic.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] mb-4" style={{ color: skin.inkMuted }}>
                  Updates once you leave EssentialCalc
                </p>

                <div className="flex flex-col gap-3.5 pt-2" style={{ borderTop: `1px solid ${skin.divider}` }}>
                  <ToggleRow
                    icon={<Type className="w-4 h-4" />}
                    title="LEGACY FONT"
                    subtitle="Numbers from before 1.6.1"
                    checked={settings.legacyFont}
                    onChange={(v) => onUpdateSettings({ legacyFont: v })}
                    skin={skin}
                  />
                  <ToggleRow
                    icon={<PlayCircle className="w-4 h-4" />}
                    title="LAUNCH ANIMATION"
                    subtitle="The intro when EssentialCalc opens"
                    checked={settings.launchAnimation}
                    onChange={(v) => onUpdateSettings({ launchAnimation: v })}
                    skin={skin}
                  />
                  <ToggleRow
                    icon={<Maximize className="w-4 h-4" />}
                    title="FULLSCREEN MODE"
                    subtitle="Hide status & system navigation bars"
                    checked={settings.immersiveFullscreen}
                    onChange={(v) => onUpdateSettings({ immersiveFullscreen: v })}
                    skin={skin}
                  />
                </div>
              </div>

              {/* CALCULATOR SECTION */}
              <SectionLabel label="CALCULATOR" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 flex flex-col gap-3.5"
                style={{ backgroundColor: skin.cardBg }}
              >
                <ToggleRow
                  icon={<Sigma className="w-4 h-4" />}
                  title="SCIENTIFIC & CONVERTER"
                  subtitle="Scientific keys and converter"
                  checked={settings.scientificAndConverter}
                  onChange={(v) => onUpdateSettings({ scientificAndConverter: v })}
                  skin={skin}
                />
                <ToggleRow
                  icon={<Eye className="w-4 h-4" />}
                  title="LIVE PREVIEW ON TOP"
                  subtitle="Shows the answer as you type"
                  checked={settings.livePreviewOnTop}
                  onChange={(v) => onUpdateSettings({ livePreviewOnTop: v })}
                  skin={skin}
                />
                <ToggleRow
                  icon={<Divide className="w-4 h-4" />}
                  title="FRACTION OUTPUT"
                  subtitle="Show simplest fraction for decimal results"
                  checked={settings.showFractionOutput}
                  onChange={(v) => onUpdateSettings({ showFractionOutput: v })}
                  skin={skin}
                />
                <ActionRow
                  icon={<Grid2x2 className="w-4 h-4" />}
                  title="QUICK SETTINGS TILE"
                  subtitle="One tap from the pull-down panel"
                  actionLabel="ADD"
                  onAction={onAddQuickTile}
                  skin={skin}
                />
                <ActionRow
                  icon={<Sparkles className="w-4 h-4" />}
                  title="HOME SCREEN WIDGETS"
                  subtitle="Sums without opening the app"
                  actionLabel="SEE ALL"
                  onAction={onOpenWidgets}
                  skin={skin}
                />
              </div>

              {/* SOUND & TOUCH SECTION */}
              <SectionLabel label="SOUND & TOUCH" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 flex flex-col gap-4"
                style={{ backgroundColor: skin.cardBg }}
              >
                <div>
                  <ToggleRow
                    icon={<Volume2 className="w-4 h-4" />}
                    title="SOUND EFFECTS"
                    subtitle="Follows your media volume"
                    checked={settings.soundEffects}
                    onChange={(v) => onUpdateSettings({ soundEffects: v })}
                    skin={skin}
                  />
                  <div className="flex items-center gap-3 mt-3 pl-7">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={settings.soundVolume}
                      aria-label="Sound effects volume"
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onUpdateSettings({ soundVolume: val });
                        onVolumePreview(val);
                      }}
                      className="pop-slider flex-1"
                      style={
                        {
                          '--slider-accent': skin.accent,
                          '--slider-thumb-ring': skin.sheetBg,
                          background: `linear-gradient(to right, ${skin.accent} ${settings.soundVolume}%, ${skin.toggleOffBg} ${settings.soundVolume}%)`,
                        } as React.CSSProperties
                      }
                    />
                    <span
                      className="text-[11px] font-semibold tabular-nums w-9 text-right"
                      style={{ color: skin.inkMuted }}
                    >
                      {settings.soundVolume}%
                    </span>
                  </div>

                  {/* Sound Profile Pills (Core + Dunesday + Materials) */}
                  <div className="flex flex-wrap gap-1.5 mt-3 pl-1">
                    {SOUND_PROFILES_LIST.map((prof) => {
                      const active = settings.soundProfile === prof;
                      return (
                        <button
                          key={prof}
                          type="button"
                          onClick={() => {
                            onUpdateSettings({ soundProfile: prof });
                            onVolumePreview(settings.soundVolume, prof);
                          }}
                          className="py-1.5 px-2.5 rounded-xl font-condensed text-[11px] font-bold tracking-wider uppercase cursor-pointer transition-all active:scale-95"
                          style={{
                            backgroundColor: active ? skin.sheetBg : 'transparent',
                            color: active ? skin.accent : skin.inkMuted,
                            border: `1.5px solid ${active ? skin.accent : skin.divider}`,
                          }}
                        >
                          {SOUND_PROFILE_LABELS[prof]}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] mt-2 pl-1" style={{ color: skin.inkMuted }}>
                    {SOUND_DESCRIPTIONS[settings.soundProfile] || SOUND_DESCRIPTIONS.pop}
                  </p>
                </div>

                <div className="pt-3" style={{ borderTop: `1px solid ${skin.divider}` }}>
                  <ToggleRow
                    icon={<Vibrate className="w-4 h-4" />}
                    title="HAPTIC FEEDBACK"
                    checked={settings.hapticFeedback}
                    onChange={(v) => onUpdateSettings({ hapticFeedback: v })}
                    skin={skin}
                  />
                  <div className="flex items-center gap-3 mt-2.5 pl-7">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={settings.hapticIntensity}
                      aria-label="Haptic feedback intensity"
                      onChange={(e) =>
                        onUpdateSettings({ hapticIntensity: Number(e.target.value) })
                      }
                      className="pop-slider flex-1"
                      style={
                        {
                          '--slider-accent': skin.accent,
                          '--slider-thumb-ring': skin.sheetBg,
                          background: `linear-gradient(to right, ${skin.accent} ${settings.hapticIntensity}%, ${skin.toggleOffBg} ${settings.hapticIntensity}%)`,
                        } as React.CSSProperties
                      }
                    />
                    <span
                      className="text-[11px] font-semibold tabular-nums w-9 text-right"
                      style={{ color: skin.inkMuted }}
                    >
                      {settings.hapticIntensity}%
                    </span>
                  </div>
                </div>

                <div className="pt-3" style={{ borderTop: `1px solid ${skin.divider}` }}>
                  <ToggleRow
                    icon={<Zap className="w-4 h-4" />}
                    title="LITE EFFECTS MODE"
                    subtitle="Calmer motion, saves battery"
                    checked={settings.liteEffectsMode}
                    onChange={(v) => onUpdateSettings({ liteEffectsMode: v })}
                    skin={skin}
                  />
                </div>
              </div>

              {/* UPDATES SECTION */}
              <SectionLabel label="UPDATES" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 flex flex-col gap-3.5"
                style={{ backgroundColor: skin.cardBg }}
              >
                <ToggleRow
                  icon={<RefreshCw className={`w-4 h-4 ${updateChecking ? 'animate-spin' : ''}`} />}
                  title="AUTO-CHECK UPDATES"
                  subtitle="Notify when a newer release is available"
                  checked={settings.autoCheckUpdates}
                  onChange={(v) => onUpdateSettings({ autoCheckUpdates: v })}
                  skin={skin}
                />

                <ActionRow
                  icon={<Download className="w-4 h-4" />}
                  title="CHECK FOR UPDATES"
                  subtitle={updateStatusText}
                  actionLabel={
                    updateChecking ? 'CHECKING...' : hasAvailableUpdate ? 'DOWNLOAD' : 'CHECK'
                  }
                  onAction={
                    updateChecking
                      ? () => {}
                      : hasAvailableUpdate
                        ? onOpenUpdateModal
                        : onCheckUpdates
                  }
                  skin={skin}
                />
              </div>

              {/* ABOUT SECTION */}
              <SectionLabel label="ABOUT" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-6 flex flex-col gap-3.5"
                style={{ backgroundColor: skin.cardBg }}
              >
                <ActionRow
                  icon={<Lightbulb className="w-4 h-4" />}
                  title="SHOW TIPS AGAIN"
                  actionLabel="RESET"
                  onAction={onResetTips}
                  skin={skin}
                />
                <button
                  type="button"
                  onClick={onOpenRate}
                  className="w-full flex items-center justify-between cursor-pointer active:opacity-75"
                >
                  <div className="flex items-center gap-3">
                    <span style={{ color: skin.inkMuted }}>
                      <Star className="w-4 h-4" />
                    </span>
                    <span className="font-condensed text-[14px] font-bold tracking-wide uppercase">
                      RATE ESSENTIALCALC
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4" style={{ color: skin.inkMuted }} />
                </button>
              </div>

              {/* Handcrafted Signature Footer */}
              <div className="flex flex-col items-center text-center gap-1.5 pb-4">
                <span
                  className="text-[9px] font-bold tracking-[0.2em] uppercase"
                  style={{ color: skin.inkMuted }}
                >
                  HANDCRAFTED BY
                </span>
                {/* User Signature SVG: Aksh Sankhyaan */}
                <a
                  href="https://essential.oneapp.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Creator signature Aksh Sankhyaan — open essential.oneapp.dev"
                  className="inline-flex items-center justify-center rounded-xl px-2 py-0.5 transition-transform active:scale-95 hover:opacity-80 cursor-pointer"
                  data-testid="creator-signature-link"
                >
                  <svg
                    width="216"
                    height="52"
                    viewBox="0 0 266 64"
                    fill="none"
                    aria-hidden="true"
                  >
                    {/* Sweeping long crossbar through A and ksh */}
                    <path
                      d="M8 29C28 29 52 32 76 34"
                      stroke={skin.ink}
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.9"
                    />
                    {/* Capital A + cursive ksh */}
                    <path
                      d="M36 47C46 35 55 21 61 10C62 21 62 31 62 39C64 29 67 16 68 13C69 12 66 28 66 39C68 32 73 29 74 32C74 34 69 35 67 35C71 36 74 39 77 39C80 39 82 32 84 32C86 32 86 36 83 38C81 40 78 39 83 39C87 34 91 20 92 17C93 15 90 27 89 39C91 33 96 31 98 34C99 36 98 39 102 38"
                      stroke={skin.ink}
                      strokeWidth="1.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.9"
                    />
                    {/* Capital S + ankhyaan with deep y loop */}
                    <path
                      d="M130 22C128 16 121 15 117 20C114 25 123 28 128 33C131 37 125 42 117 40C113 39 112 35 115 33M131 37C133 33 139 32 140 35C141 38 135 40 133 38C132 35 137 33 140 35L141 39C143 34 147 32 149 35L150 39C152 34 156 32 158 36L159 39C162 29 166 16 167 15C168 14 165 27 164 39C166 33 171 31 172 33C172 35 167 35 165 36C168 37 172 40 175 39C177 30 181 17 182 16C183 15 180 27 179 39C181 33 186 31 188 35L189 39C191 35 194 39 197 38C200 37 202 33 202 33L202 52C202 58 196 58 195 52C194 46 202 41 210 38C212 34 217 32 218 36C219 39 213 40 211 38C210 35 215 33 219 35L220 39C222 34 227 32 228 36C229 39 223 40 221 38C220 35 225 33 229 35L230 39C232 34 236 32 238 36L239 39C241 34 245 32 247 36C249 39 253 38 258 34"
                      stroke={skin.ink}
                      strokeWidth="1.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.9"
                    />
                  </svg>
                </a>
                <span
                  className="text-[10px] font-semibold tracking-[0.16em] uppercase"
                  style={{ color: skin.inkMuted }}
                >
                  ESSENTIALCALC • VERSION {typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.1'}
                </span>
                <span
                  className="text-[10px] font-semibold tracking-[0.14em] opacity-80"
                  style={{ color: skin.inkMuted }}
                >
                  An Λlρηαχ product
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const SectionLabel: React.FC<{ label: string; color: string }> = ({ label, color }) => (
  <div
    className="font-condensed text-[12px] font-bold tracking-wider uppercase mb-2 px-1"
    style={{ color }}
  >
    {label}
  </div>
);

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  skin: SkinTheme;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  title,
  subtitle,
  checked,
  onChange,
  skin,
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-3 min-w-0">
      <span className="shrink-0" style={{ color: skin.inkMuted }}>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="font-condensed text-[14px] font-bold tracking-wide uppercase leading-tight">
          {title}
        </div>
        {subtitle && (
          <div className="text-[11px] truncate" style={{ color: skin.inkMuted }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>

    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={title}
      onClick={() => onChange(!checked)}
      className="relative w-11 h-6 rounded-full transition-colors duration-200 cursor-pointer shrink-0"
      style={{
        backgroundColor: checked ? skin.accent : skin.toggleOffBg,
      }}
    >
      <motion.span
        animate={{ x: checked ? 20 : 0 }}
        transition={{ type: 'spring', stiffness: 540, damping: 30 }}
        className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm"
      />
    </button>
  </div>
);

interface ActionRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  actionLabel: string;
  onAction: () => void;
  skin: SkinTheme;
}

const ActionRow: React.FC<ActionRowProps> = ({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
  skin,
}) => (
  <div className="flex items-center justify-between gap-3">
    <div className="flex items-center gap-3 min-w-0">
      <span className="shrink-0" style={{ color: skin.inkMuted }}>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="font-condensed text-[14px] font-bold tracking-wide uppercase leading-tight">
          {title}
        </div>
        {subtitle && (
          <div className="text-[11px] truncate" style={{ color: skin.inkMuted }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
    <button
      type="button"
      onClick={onAction}
      className="font-condensed text-[13px] font-bold tracking-wider uppercase cursor-pointer active:scale-95 transition-transform shrink-0"
      style={{ color: skin.accent }}
    >
      {actionLabel}
    </button>
  </div>
);

const AppIconGlyph: React.FC<{ id: AppIconId }> = ({ id }) => {
  switch (id) {
    case 'classic':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#181818] flex flex-col items-center justify-center gap-1 p-1.5">
          <span className="w-6 h-2 rounded-sm bg-[#FFB300]" />
          <span className="w-6 h-2 rounded-sm bg-[#FFB300]" />
        </div>
      );
    case 'keypad':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#181818] grid grid-cols-3 gap-0.5 p-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className="rounded-[2px] bg-[#FFB300]" />
          ))}
        </div>
      );
    case 'plus':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#FFB300] flex items-center justify-center text-[#181818] font-black text-[24px] leading-none">
          +
        </div>
      );
    case 'operators':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#181818] grid grid-cols-2 gap-1 p-1.5 text-[11px] font-bold leading-none">
          <span className="rounded bg-[#FFB300] text-[#181818] flex items-center justify-center">+</span>
          <span className="rounded bg-[#FFB300] text-[#181818] flex items-center justify-center">−</span>
          <span className="rounded bg-[#FFB300] text-[#181818] flex items-center justify-center">×</span>
          <span className="rounded bg-[#D93829] text-white flex items-center justify-center">÷</span>
        </div>
      );
    case 'plus-minus':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#F5F1E8] border border-black/15 flex items-center justify-center relative overflow-hidden">
          <div className="flex flex-col items-center leading-none font-black text-[15px] text-[#1A1917]">
            <span>+</span>
            <span className="-mt-1.5">−</span>
          </div>
        </div>
      );
    case 'percent':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#181818] flex items-center justify-center">
          <span className="w-7 h-7 rounded-full border-2 border-white text-white flex items-center justify-center text-[13px] font-bold">
            %
          </span>
        </div>
      );
    case 'root':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#FFB300] flex items-center justify-center text-[#181818] font-bold text-[20px]">
          √
        </div>
      );
    case 'ruler':
      return (
        <div className="w-10 h-10 rounded-xl bg-[#181818] flex items-center justify-center">
          <div className="w-7 h-3.5 bg-[#FFB300] rounded-sm rotate-[-35deg] flex items-start justify-around px-0.5">
            <span className="w-[1px] h-1.5 bg-[#181818]" />
            <span className="w-[1px] h-2 bg-[#181818]" />
            <span className="w-[1px] h-1.5 bg-[#181818]" />
          </div>
        </div>
      );
  }
};
