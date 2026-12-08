import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Contrast,
  Divide,
  Download,
  Eye,
  FileSearch,
  Lightbulb,
  Maximize,
  PlayCircle,
  RefreshCw,
  Sigma,
  Type,
  Vibrate,
  Volume2,
  Zap,
} from 'lucide-react';
import { APP_ICON_BY_ID, APP_ICON_REGISTRY } from '../data/appIconsRegistry';
import { CORE_SKINS } from '../data/skins';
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
  dynaprintSkin: SkinTheme;
  settings: SettingsState;
  onSelectSkin: (skinId: SkinId) => void;
  onSelectAppIcon: (iconId: AppIconId) => void;
  onOpenStore: () => void;
  onUpdateSettings: (patch: Partial<SettingsState>) => void;
  onVolumePreview: (volume: number, profileOverride?: SoundProfile) => void;
  onResetTips: () => void;
  updateChecking: boolean;
  updateStatusText: string;
  hasAvailableUpdate: boolean;
  onCheckUpdates: () => void;
  onOpenUpdateModal: () => void;
  newsprintUnlocked: boolean;
  crackedLeadsCount: number;
  onOpenDetectiveCase: () => void;
}

const SOUND_PROFILES_LIST: SoundProfile[] = [
  'pop',
  'mellow',
  'typewriter',
  'vice6',
  'reckoning',
  'mirage',
];

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  open,
  onClose,
  skin,
  dynaprintSkin,
  settings,
  onSelectSkin,
  onSelectAppIcon,
  onOpenStore,
  onUpdateSettings,
  onVolumePreview,
  onResetTips,
  updateChecking,
  updateStatusText,
  hasAvailableUpdate,
  onCheckUpdates,
  onOpenUpdateModal,
  newsprintUnlocked,
  crackedLeadsCount,
  onOpenDetectiveCase,
}) => {
  const [showAllIcons, setShowAllIcons] = useState(false);
  const activeIcon = APP_ICON_BY_ID[settings.appIcon] ?? APP_ICON_BY_ID.operators;
  const visibleIcons = showAllIcons ? APP_ICON_REGISTRY : APP_ICON_REGISTRY.slice(0, 8);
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
              settings.liteEffectsMode
                ? { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
                : { type: 'spring', damping: 38, stiffness: 460, mass: 0.85 }
            }
            role="dialog"
            aria-label="Skins and settings"
            className={`relative z-10 w-full rounded-t-[26px] shadow-2xl flex flex-col max-h-[84%] transition-colors duration-200 will-change-transform ${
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

              {/* 5 Core Skins Grid (SYSTEM + 4 Originals) */}
              <div className="grid grid-cols-5 gap-1.5 mb-4">
                {CORE_SKINS.map((rawCore) => {
                  const s = rawCore.id === 'dynaprint' ? dynaprintSkin : rawCore;
                  const isLockedNewsprint = s.id === 'newsprint' && !newsprintUnlocked;
                  const active = !isLockedNewsprint && settings.skin === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => (isLockedNewsprint ? onOpenDetectiveCase() : onSelectSkin(s.id))}
                      aria-label={
                        isLockedNewsprint
                          ? "Open The Editor's Case File to unlock Aksh's Favourite Theme"
                          : `Select ${s.name} skin`
                      }
                      aria-pressed={active}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group active:scale-95 transition-transform"
                      data-testid={isLockedNewsprint ? 'skin-swatch-newsprint-locked' : `skin-swatch-${s.id}`}
                    >
                      <div className="relative flex items-center justify-center w-[54px] h-[54px]">
                        {/* Octagonal chamfered skin swatch */}
                        <svg viewBox="0 0 72 72" className="w-full h-full overflow-visible">
                          <polygon
                            points="22,3 50,3 69,22 69,50 50,69 22,69 3,50 3,22"
                            fill={isLockedNewsprint ? skin.accentSoft : s.badgeOctagonBg}
                            stroke={
                              isLockedNewsprint
                                ? skin.accent
                                : active
                                  ? skin.accent
                                  : 'rgba(128,128,128,0.22)'
                            }
                            strokeWidth={isLockedNewsprint ? 1.8 : active ? 2.8 : 1.2}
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
                            className="font-bold text-[20px] leading-none tracking-tight"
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
                              transition={
                                settings.liteEffectsMode
                                  ? { duration: 0.1 }
                                  : { type: 'spring', stiffness: 520, damping: 24 }
                              }
                              className="absolute bottom-0 right-0 w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-md"
                              style={{ backgroundColor: skin.accent, color: skin.accentText }}
                            >
                              <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <span
                        className="font-condensed text-[10px] font-bold tracking-wider uppercase"
                        style={{ color: isLockedNewsprint ? skin.accent : active ? skin.ink : skin.inkMuted }}
                      >
                        {isLockedNewsprint ? '???' : s.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* SKIN STORE BANNER */}
              <button
                type="button"
                onClick={onOpenStore}
                className="w-full rounded-2xl p-3.5 mb-5 flex items-center justify-between cursor-pointer active:scale-[0.985] transition-transform text-left"
                style={{ backgroundColor: skin.cardBg }}
                data-testid="open-skin-store-btn"
              >
                <div className="flex items-center gap-3">
                  {/* Mini stacked preview tiles (Vice VI, Reckoning, Mirage) */}
                  <div className="relative w-14 h-10 shrink-0">
                    <div className="absolute left-0 top-1 w-7 h-8 rounded-md bg-[#3D1508] border border-amber-400/35 rotate-[-8deg] flex items-center justify-center text-[8px] font-bold text-[#FF922E]">
                      128
                    </div>
                    <div className="absolute left-3.5 top-0 w-7 h-8 rounded-md bg-[#240B47] border border-pink-400/45 flex items-center justify-center text-[8px] font-bold text-[#FF7EC3] z-10">
                      VI
                    </div>
                    <div className="absolute left-7 top-1 w-7 h-8 rounded-md bg-[#07160E] border border-emerald-400/35 rotate-[8deg] flex items-center justify-center text-[8px] font-bold text-[#3CE87A]">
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
                      Core, System Wallpaper, Vice VI & Editions
                    </div>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: skin.inkMuted }} />
              </button>

              {/* DEDICATED APP ICON / LAUNCHER LOGO SECTION */}
              <SectionLabel label="APP ICON" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 contain-card"
                style={{ backgroundColor: skin.cardBg }}
                data-testid="settings-logo-picker"
              >
                <div className="flex items-center justify-between gap-3 pb-3.5 mb-3.5" style={{ borderBottom: `1px solid ${skin.divider}` }}>
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={`./icons/${activeIcon.id}.svg`}
                      alt={activeIcon.label}
                      decoding="async"
                      className="w-12 h-12 rounded-[14px] shadow-md shrink-0 object-cover"
                      data-testid="settings-active-icon-preview"
                    />
                    <div className="min-w-0">
                      <div className="font-condensed text-[15px] font-bold tracking-wide uppercase leading-tight truncate">
                        {activeIcon.label}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: skin.inkMuted }}>
                        Shown on your home screen & launcher
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAllIcons((v) => !v)}
                    className="min-h-[36px] px-2.5 py-1.5 rounded-xl font-condensed text-[11px] font-bold tracking-wider uppercase flex items-center gap-1 cursor-pointer shrink-0 active:scale-95 transition-transform"
                    style={{
                      backgroundColor: skin.accentSoft,
                      color: skin.accent,
                    }}
                    data-testid="toggle-more-icons-btn"
                  >
                    <span>{showAllIcons ? 'LESS' : `ALL ${APP_ICON_REGISTRY.length}`}</span>
                    {showAllIcons ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {visibleIcons.map((entry) => {
                    const active = settings.appIcon === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => onSelectAppIcon(entry.id)}
                        aria-label={`Select ${entry.label} app icon`}
                        aria-pressed={active}
                        className="relative flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl cursor-pointer active:scale-95 transition-[transform,background-color,border-color] duration-150 min-h-[76px]"
                        style={{
                          backgroundColor: active ? skin.accentSoft : 'transparent',
                          border: `1.5px solid ${active ? skin.accent : 'transparent'}`,
                        }}
                        data-testid={`logo-option-${entry.id}`}
                      >
                        <div className="relative w-11 h-11">
                          <img
                            src={`./icons/${entry.id}.svg`}
                            alt={entry.label}
                            decoding="async"
                            className="w-full h-full rounded-[13px] shadow-sm object-cover"
                          />
                          {active && (
                            <span
                              className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-md"
                              style={{ backgroundColor: skin.accent, color: skin.accentText }}
                            >
                              <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <span
                          className="font-condensed text-[9.5px] font-bold tracking-wider uppercase leading-none text-center truncate w-full"
                          style={{ color: active ? skin.ink : skin.inkMuted }}
                        >
                          {entry.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* LOOK SECTION */}
              <SectionLabel label="LOOK" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 flex flex-col gap-3.5"
                style={{ backgroundColor: skin.cardBg }}
              >
                <ToggleRow
                  icon={<Contrast className="w-4 h-4" />}
                  title="SYNC OS DARK MODE"
                  subtitle="Match Material 3 palette to system theme"
                  checked={settings.syncSystemColorMode}
                  onChange={(v) => onUpdateSettings({ syncSystemColorMode: v })}
                  skin={skin}
                />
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

                  {/* Sound Profile Pills (Core + Vice VI + Dunesday) */}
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
                          className="min-h-[34px] py-1.5 px-2.5 rounded-xl font-condensed text-[11px] font-bold tracking-wider uppercase cursor-pointer transition-[transform,background-color,border-color,color] duration-150 active:scale-95"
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
                  icon={<FileSearch className="w-4 h-4" />}
                  title="THE EDITOR'S CASE FILE"
                  subtitle={
                    newsprintUnlocked
                      ? "Aksh's Favourite Theme unlocked (5/5)"
                      : `Leads ${crackedLeadsCount}/5 · Unlock Aksh's Favourite Theme`
                  }
                  actionLabel={newsprintUnlocked ? 'VIEW' : 'OPEN'}
                  onAction={onOpenDetectiveCase}
                  skin={skin}
                />
                <ActionRow
                  icon={<Lightbulb className="w-4 h-4" />}
                  title="SHOW TIPS AGAIN"
                  actionLabel="RESET"
                  onAction={onResetTips}
                  skin={skin}
                />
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
        transition={{ type: 'spring', stiffness: 620, damping: 32, mass: 0.7 }}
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
      className="min-h-[36px] px-2 -mr-2 font-condensed text-[13px] font-bold tracking-wider uppercase cursor-pointer active:scale-95 transition-transform shrink-0"
      style={{ color: skin.accent }}
    >
      {actionLabel}
    </button>
  </div>
);
