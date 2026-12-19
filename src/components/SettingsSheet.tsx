import React, { useRef, useState } from 'react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import {
  SPRING_SHEET,
  shouldDismissSheetDrag,
} from '../logic/motionPhysics';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Contrast,
  Divide,
  Download,
  Droplets,
  Eye,
  FileSearch,
  Lightbulb,
  Maximize,
  Moon,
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
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { Switch } from '@/components/liquid-glass/controls/Switch';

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
  onToggleColorMode: (triggerEl?: Element | null) => void;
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
  onToggleColorMode,
}) => {
  const [showAllIcons, setShowAllIcons] = useState(false);
  const lastSoundPreviewAtRef = useRef(0);
  const darkSwitchRef = useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();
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
            exit={{
              y: '100%',
              transition: {
                duration: settings.liteEffectsMode ? 0.14 : 0.22,
                ease: [0.32, 0.72, 0, 1],
              },
            }}
            transition={
              settings.liteEffectsMode
                ? { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
                : SPRING_SHEET
            }
            drag={settings.liteEffectsMode ? false : 'y'}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 360 }}
            dragSnapToOrigin
            dragElastic={{ top: 0.04, bottom: 0.2 }}
            onDragEnd={(_, info) => {
              if (shouldDismissSheetDrag(info.offset.y, info.velocity.y)) {
                onClose();
              }
            }}
            role="dialog"
            aria-label="Skins and settings"
            className={`relative z-10 w-full rounded-t-[26px] shadow-2xl flex flex-col max-h-[84%] will-change-transform ${
              skin.isBlueprint ? 'bg-blueprint-grid' : ''
            }`}
            style={{ backgroundColor: skin.sheetBg, color: skin.ink }}
          >
            {/* Drag Handle + Header */}
            <div
              onPointerDown={(e) => {
                if (!settings.liteEffectsMode) dragControls.start(e);
              }}
              className="touch-none shrink-0"
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close skins and settings"
                className="w-full pt-3 pb-1.5 flex justify-center cursor-pointer shrink-0"
              >
                <span
                  className="w-10 h-1 rounded-full opacity-25"
                  style={{ backgroundColor: skin.ink }}
                />
              </button>

              <div className="px-5 pt-1 pb-2.5">
                <h2 className="font-condensed text-[20px] font-bold tracking-wide uppercase">
                  SKINS
                </h2>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(32px,env(safe-area-inset-bottom))] pt-1 no-scrollbar">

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
              <GlassButton
                size="lg"
                material="tinted"
                optics={{ mirror: 0, cursorLight: false }}
                glassDisabled={settings.liteEffectsMode}
                onClick={onOpenStore}
                className="w-full !h-auto !rounded-2xl !p-3.5 mb-5 flex items-center !justify-between text-left"
                style={{ backgroundColor: skin.cardBg, color: skin.ink }}
                data-testid="open-skin-store-btn"
              >
                <div className="flex items-center gap-3 min-w-0">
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

                  <div className="min-w-0 text-left">
                    <div className="flex items-center gap-2">
                      <span className="font-condensed text-[17px] font-bold tracking-wide uppercase">
                        SKIN STORE
                      </span>
                    </div>
                    <div className="text-[11px] font-medium truncate" style={{ color: skin.inkMuted }}>
                      Core, System Wallpaper, Vice VI & Editions
                    </div>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: skin.inkMuted }} />
              </GlassButton>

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

                  <GlassButton
                    size="sm"
                    material="clear"
                    tint={skin.isDark ? 0.45 : 0.65}
                    optics={{
                      tintColor: skin.isDark ? '#1e293b' : '#e8f0fe',
                      refraction: 0.3,
                      borderColor: skin.accent,
                      borderAlpha: 0.25,
                      mirror: 0,
                      cursorLight: false,
                    }}
                    glassDisabled={settings.liteEffectsMode}
                    icon={
                      showAllIcons ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )
                    }
                    iconPosition="end"
                    onClick={() => setShowAllIcons((v) => !v)}
                    className="!h-9 !px-3 rounded-xl font-condensed text-[11px] font-bold tracking-wider uppercase shrink-0"
                    style={{
                      backgroundColor: skin.accentSoft,
                      color: skin.accent,
                    }}
                    data-testid="toggle-more-icons-btn"
                  >
                    {showAllIcons ? 'LESS' : `ALL ${APP_ICON_REGISTRY.length}`}
                  </GlassButton>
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
                className="rounded-2xl p-4 mb-5 flex flex-col gap-2 contain-card"
                style={
                  {
                    backgroundColor: skin.cardBg,
                    '--glass-surface': skin.cardBg,
                  } as React.CSSProperties
                }
              >
                <div ref={darkSwitchRef}>
                  <SettingToggleRow
                    icon={<Moon className="w-4 h-4" />}
                    label="DARK MODE"
                    description={skin.isDark ? 'Deep obsidian palette active' : 'Crisp daylight palette active'}
                    checked={skin.isDark}
                    onChange={() => {
                      const switchEl =
                        darkSwitchRef.current?.querySelector('[role="switch"]') ??
                        darkSwitchRef.current;
                      onToggleColorMode(switchEl);
                    }}
                    skin={skin}
                    testId="toggle-dark-mode"
                  />
                </div>
                <SettingToggleRow
                  icon={<Contrast className="w-4 h-4" />}
                  label="SYNC OS DARK MODE"
                  description="Match Material 3 palette to system theme"
                  checked={settings.syncSystemColorMode}
                  onChange={(v) => onUpdateSettings({ syncSystemColorMode: v })}
                  skin={skin}
                  testId="toggle-sync-os-dark-mode"
                />
                <SettingToggleRow
                  icon={<Droplets className="w-4 h-4" />}
                  label="LIQUID GLASS"
                  description="Glass surfaces (toggles, sliders & = stay glass)"
                  checked={settings.liquidGlass}
                  onChange={(v) => onUpdateSettings({ liquidGlass: v })}
                  skin={skin}
                  testId="toggle-liquid-glass"
                />
                <SettingToggleRow
                  icon={<Type className="w-4 h-4" />}
                  label="LEGACY FONT"
                  description="Numbers from before 1.6.1"
                  checked={settings.legacyFont}
                  onChange={(v) => onUpdateSettings({ legacyFont: v })}
                  skin={skin}
                  testId="toggle-legacy-font"
                />
                <SettingToggleRow
                  icon={<PlayCircle className="w-4 h-4" />}
                  label="LAUNCH ANIMATION"
                  description="The intro when EssentialCalc opens"
                  checked={settings.launchAnimation}
                  onChange={(v) => onUpdateSettings({ launchAnimation: v })}
                  skin={skin}
                  testId="toggle-launch-animation"
                />
                <SettingToggleRow
                  icon={<Maximize className="w-4 h-4" />}
                  label="FULLSCREEN MODE"
                  description="Hide status & system navigation bars"
                  checked={settings.immersiveFullscreen}
                  onChange={(v) => onUpdateSettings({ immersiveFullscreen: v })}
                  skin={skin}
                  testId="toggle-fullscreen-mode"
                />
              </div>

              {/* CALCULATOR SECTION */}
              <SectionLabel label="CALCULATOR" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 flex flex-col gap-2 contain-card"
                style={
                  {
                    backgroundColor: skin.cardBg,
                    '--glass-surface': skin.cardBg,
                  } as React.CSSProperties
                }
              >
                <SettingToggleRow
                  icon={<Sigma className="w-4 h-4" />}
                  label="SCIENTIFIC & CONVERTER"
                  description="Scientific keys and converter"
                  checked={settings.scientificAndConverter}
                  onChange={(v) => onUpdateSettings({ scientificAndConverter: v })}
                  skin={skin}
                  testId="toggle-sci-converter"
                />
                <SettingToggleRow
                  icon={<Eye className="w-4 h-4" />}
                  label="LIVE PREVIEW ON TOP"
                  description="Shows the answer as you type"
                  checked={settings.livePreviewOnTop}
                  onChange={(v) => onUpdateSettings({ livePreviewOnTop: v })}
                  skin={skin}
                  testId="toggle-live-preview"
                />
                <SettingToggleRow
                  icon={<Divide className="w-4 h-4" />}
                  label="FRACTION OUTPUT"
                  description="Show simplest fraction for decimal results"
                  checked={settings.showFractionOutput}
                  onChange={(v) => onUpdateSettings({ showFractionOutput: v })}
                  skin={skin}
                  testId="toggle-fraction-output"
                />
              </div>

              {/* SOUND & TOUCH SECTION */}
              <SectionLabel label="SOUND & TOUCH" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 flex flex-col gap-3.5 contain-card"
                style={
                  {
                    backgroundColor: skin.cardBg,
                    '--glass-surface': skin.cardBg,
                  } as React.CSSProperties
                }
              >
                <div>
                  <SettingToggleRow
                    icon={<Volume2 className="w-4 h-4" />}
                    label="SOUND EFFECTS"
                    description="Follows your media volume"
                    checked={settings.soundEffects}
                    onChange={(v) => onUpdateSettings({ soundEffects: v })}
                    skin={skin}
                    testId="toggle-sound-effects"
                  />
                  <div className="mt-2.5 pl-7" data-testid="slider-sound-volume">
                    <SettingSliderRow skin={skin}>
                      <RangeSlider
                        label="SOUND VOLUME"
                        value={settings.soundVolume}
                        min={0}
                        max={100}
                        step={1}
                        onChange={(val) => {
                          onUpdateSettings({ soundVolume: val });
                          const now = performance.now();
                          if (now - lastSoundPreviewAtRef.current >= 70) {
                            lastSoundPreviewAtRef.current = now;
                            onVolumePreview(val);
                          }
                        }}
                        theme={skin.isDark ? 'dark' : 'light'}
                        color={skin.accent}
                        startIcon="minus"
                        endIcon="volume"
                      />
                    </SettingSliderRow>
                  </div>

                  {/* Sound Profile GlassButtonGroups (Core + Theme Editions) */}
                  <div className="mt-3 pl-1">
                    <GlassButtonGroup
                      aria-label="Sound profiles"
                      className="flex-wrap gap-1.5"
                    >
                      <GlassButtonGroup
                        size="xs"
                        material="clear"
                        tint={skin.isDark ? 0.4 : 0.62}
                        optics={{
                          tintColor: skin.isDark ? '#181922' : '#ffffff',
                          borderColor: skin.isDark ? '#ffffff' : '#0f172a',
                          borderAlpha: skin.isDark ? 0.14 : 0.08,
                          mirror: 0,
                          cursorLight: false,
                        }}
                        glassDisabled={settings.liteEffectsMode}
                      >
                        {(['pop', 'mellow', 'typewriter'] as SoundProfile[]).map((prof) => {
                          const active = settings.soundProfile === prof;
                          return (
                            <GlassButtonGroupItem
                              key={prof}
                              active={active}
                              activeStyle={{
                                backgroundColor: skin.sheetBg,
                                color: skin.accent,
                              }}
                              onClick={() => {
                                onUpdateSettings({ soundProfile: prof });
                                onVolumePreview(settings.soundVolume, prof);
                              }}
                              className="!px-2.5 font-condensed text-[11px] font-bold tracking-wider uppercase"
                              style={!active ? { color: skin.inkMuted } : undefined}
                            >
                              {SOUND_PROFILE_LABELS[prof]}
                            </GlassButtonGroupItem>
                          );
                        })}
                      </GlassButtonGroup>

                      <GlassButtonGroup
                        size="xs"
                        material="clear"
                        tint={skin.isDark ? 0.4 : 0.62}
                        optics={{
                          tintColor: skin.isDark ? '#181922' : '#ffffff',
                          borderColor: skin.isDark ? '#ffffff' : '#0f172a',
                          borderAlpha: skin.isDark ? 0.14 : 0.08,
                          mirror: 0,
                          cursorLight: false,
                        }}
                        glassDisabled={settings.liteEffectsMode}
                      >
                        {(['vice6', 'reckoning', 'mirage'] as SoundProfile[]).map((prof) => {
                          const active = settings.soundProfile === prof;
                          return (
                            <GlassButtonGroupItem
                              key={prof}
                              active={active}
                              activeStyle={{
                                backgroundColor: skin.sheetBg,
                                color: skin.accent,
                              }}
                              onClick={() => {
                                onUpdateSettings({ soundProfile: prof });
                                onVolumePreview(settings.soundVolume, prof);
                              }}
                              className="!px-2.5 font-condensed text-[11px] font-bold tracking-wider uppercase"
                              style={!active ? { color: skin.inkMuted } : undefined}
                            >
                              {SOUND_PROFILE_LABELS[prof]}
                            </GlassButtonGroupItem>
                          );
                        })}
                      </GlassButtonGroup>
                    </GlassButtonGroup>
                  </div>
                  <p className="text-[11px] mt-2 pl-1" style={{ color: skin.inkMuted }}>
                    {SOUND_DESCRIPTIONS[settings.soundProfile] || SOUND_DESCRIPTIONS.pop}
                  </p>
                </div>

                <div className="pt-2.5" style={{ borderTop: `1px solid ${skin.divider}` }}>
                  <SettingToggleRow
                    icon={<Vibrate className="w-4 h-4" />}
                    label="HAPTIC FEEDBACK"
                    checked={settings.hapticFeedback}
                    onChange={(v) => onUpdateSettings({ hapticFeedback: v })}
                    skin={skin}
                    testId="toggle-haptic-feedback"
                  />
                  <div className="mt-2 pl-7" data-testid="slider-haptic-intensity">
                    <SettingSliderRow skin={skin}>
                      <RangeSlider
                        label="HAPTIC INTENSITY"
                        value={settings.hapticIntensity}
                        min={0}
                        max={100}
                        step={1}
                        onChange={(val) => onUpdateSettings({ hapticIntensity: val })}
                        theme={skin.isDark ? 'dark' : 'light'}
                        color={skin.accent}
                        startIcon="minus"
                        endIcon="plus"
                      />
                    </SettingSliderRow>
                  </div>
                </div>

                <div className="pt-2.5" style={{ borderTop: `1px solid ${skin.divider}` }}>
                  <SettingToggleRow
                    icon={<Zap className="w-4 h-4" />}
                    label="LITE EFFECTS MODE"
                    description="Calmer motion, saves battery"
                    checked={settings.liteEffectsMode}
                    onChange={(v) => onUpdateSettings({ liteEffectsMode: v })}
                    skin={skin}
                    testId="toggle-lite-effects"
                  />
                </div>
              </div>

              {/* UPDATES SECTION */}
              <SectionLabel label="UPDATES" color={skin.inkMuted} />
              <div
                className="rounded-2xl p-4 mb-5 flex flex-col gap-2.5 contain-card"
                style={
                  {
                    backgroundColor: skin.cardBg,
                    '--glass-surface': skin.cardBg,
                  } as React.CSSProperties
                }
              >
                <SettingToggleRow
                  icon={<RefreshCw className={`w-4 h-4 ${updateChecking ? 'animate-spin' : ''}`} />}
                  label="AUTO-CHECK UPDATES"
                  description="Notify when a newer release is available"
                  checked={settings.autoCheckUpdates}
                  onChange={(v) => onUpdateSettings({ autoCheckUpdates: v })}
                  skin={skin}
                  testId="toggle-auto-updates"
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
                  liteEffectsMode={settings.liteEffectsMode}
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
                  liteEffectsMode={settings.liteEffectsMode}
                />
                <ActionRow
                  icon={<Lightbulb className="w-4 h-4" />}
                  title="SHOW TIPS AGAIN"
                  actionLabel="RESET"
                  onAction={onResetTips}
                  skin={skin}
                  liteEffectsMode={settings.liteEffectsMode}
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

interface SettingToggleRowProps {
  icon: React.ReactNode;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  skin: SkinTheme;
  testId: string;
}

const SettingToggleRow: React.FC<SettingToggleRowProps> = ({
  icon,
  label,
  description,
  checked,
  onChange,
  skin,
  testId,
}) => (
  <div
    className="flex items-center gap-3 w-full min-h-[44px] [&>div]:flex-1 [&>div]:min-w-0 [&>div]:justify-between [&>div>label]:min-w-0 [&>div>label]:flex-1 [&>div>label>span:first-child]:font-condensed [&>div>label>span:first-child]:text-[14px] [&>div>label>span:first-child]:font-bold [&>div>label>span:first-child]:tracking-wide [&>div>label>span:first-child]:uppercase [&>div>label>span:first-child]:leading-tight [&>div>label>span:first-child]:text-(--lg-ink) [&>div>label>span:nth-child(2)]:text-[11px] [&>div>label>span:nth-child(2)]:leading-snug [&>div>label>span:nth-child(2)]:text-(--lg-muted)"
    style={
      {
        '--lg-ink': skin.ink,
        '--lg-muted': skin.inkMuted,
      } as React.CSSProperties
    }
    data-testid={testId}
  >
    <span className="shrink-0" style={{ color: skin.inkMuted }}>
      {icon}
    </span>
    <Switch
      label={label}
      description={description}
      labelSide="left"
      checked={checked}
      onChange={onChange}
      theme={skin.isDark ? 'dark' : 'light'}
      color={skin.accent}
    />
  </div>
);

const SettingSliderRow: React.FC<{
  skin: SkinTheme;
  children: React.ReactNode;
}> = ({ skin, children }) => (
  <div
    className="w-full [&>div]:max-w-none [&>div>div:first-child>label]:font-condensed [&>div>div:first-child>label]:text-[11px] [&>div>div:first-child>label]:font-bold [&>div>div:first-child>label]:tracking-wider [&>div>div:first-child>label]:uppercase [&>div>div:first-child>label]:text-(--lg-muted) [&>div>div:first-child>span]:text-[11px] [&>div>div:first-child>span]:font-semibold [&>div>div:first-child>span]:tabular-nums [&>div>div:first-child>span]:text-(--lg-muted) [&>div>div:last-child]:text-(--lg-muted)"
    style={
      {
        '--lg-muted': skin.inkMuted,
      } as React.CSSProperties
    }
  >
    {children}
  </div>
);

interface ActionRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  actionLabel: string;
  onAction: () => void;
  skin: SkinTheme;
  liteEffectsMode?: boolean;
}

const ActionRow: React.FC<ActionRowProps> = ({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
  skin,
  liteEffectsMode = false,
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
    <GlassButton
      size="sm"
      material="clear"
      tint={0.2}
      optics={{ mirror: 0, cursorLight: false }}
      glassDisabled={liteEffectsMode}
      onClick={onAction}
      className="!h-9 !px-3 -mr-1 font-condensed text-[12px] font-bold tracking-wider uppercase shrink-0"
      style={{ color: skin.accent }}
    >
      {actionLabel}
    </GlassButton>
  </div>
);
