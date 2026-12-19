import React, { useEffect, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { Heart, ShieldAlert, Sparkles, X } from 'lucide-react';
import { GlassButton, GlassCard } from '@/components/liquid-glass';
import { KisiMiniEasterEggResult } from '../logic/kisiMiniEasterEgg';
import { SkinTheme } from '../types/calculator';

interface KisiMiniEasterEggCardProps {
  result: KisiMiniEasterEggResult;
  skin: SkinTheme;
  liteEffectsMode: boolean;
  onDismiss: () => void;
}

const POSITIVE_PILL_COLOURS = ['#0a84ff', '#ff6b3d', '#30d158', '#ff375f', '#ffd60a', '#bf5af2'];
const NEGATIVE_PILL_COLOURS = ['#ff375f', '#ff6b3d', '#ffd60a', '#ef4444', '#f97316', '#bf5af2'];

const FADE_MASK_URL = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 1" preserveAspectRatio="none"><linearGradient id="f"><stop offset="0" stop-opacity="0"/><stop offset=".12"/><stop offset=".88"/><stop offset="1" stop-opacity="0"/></linearGradient><rect width="100" height="1" fill="url(#f)"/></svg>',
)}")`;

const FADE_STYLE: CSSProperties = {
  maskImage: FADE_MASK_URL,
  WebkitMaskImage: FADE_MASK_URL,
  maskSize: '100% 100%',
  WebkitMaskSize: '100% 100%',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  contain: 'layout style paint',
};

const PillMarqueeRow: React.FC<{
  palette: string[];
  shift: number;
  seconds: number;
  reverse?: boolean;
  liteEffectsMode: boolean;
}> = ({ palette, shift, seconds, reverse = false, liteEffectsMode }) => {
  const pills = palette.map((_, i) => palette[(i + shift) % palette.length]);

  if (liteEffectsMode) {
    return (
      <div className="flex justify-center gap-2.5 opacity-60">
        {pills.slice(0, 4).map((colour, i) => (
          <span
            key={i}
            className="h-9 w-16 shrink-0 rounded-full"
            style={{ backgroundColor: colour }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      data-glass-marquee
      className="flex w-max will-change-transform"
      style={
        {
          '--glass-marquee-duration': `${seconds}s`,
          animationDirection: reverse ? 'reverse' : undefined,
          backfaceVisibility: 'hidden',
        } as CSSProperties
      }
    >
      {[0, 1].map((half) => (
        <div key={half} className="flex gap-2.5 pr-2.5">
          {pills.map((colour, i) => (
            <span
              key={i}
              className="h-9 w-16 shrink-0 rounded-full"
              style={{ background: colour }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

export const KisiMiniEasterEggCard: React.FC<KisiMiniEasterEggCardProps> = ({
  result,
  skin,
  liteEffectsMode,
  onDismiss,
}) => {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    setToday(new Date());
  }, []);

  const isPositive = result.sentiment === 'positive';
  const isNegative = result.sentiment === 'negative';
  const palette = isNegative ? NEGATIVE_PILL_COLOURS : POSITIVE_PILL_COLOURS;
  const accentColour = isNegative ? '#FF375F' : isPositive ? '#FF6B9D' : skin.accent;
  const secondAccent = isNegative ? '#FF9F0A' : '#30D158';

  const sideNotes = isNegative
    ? [
        { title: 'Grammar Check', note: 'Parsed cleanly', colour: '#0a84ff' },
        { title: 'Ethics Guard', note: `Strike #${result.scoldId ?? 1} · Blocked`, colour: '#ff375f' },
      ]
    : isPositive
      ? [
          {
            title: result.target === 'both' ? 'Kisi🪷 & Mini🎐' : result.target === 'kisi' ? 'Kisi🪷 Mood' : 'Mini🎐 Mood',
            note: '100% Pure Cutie',
            colour: '#ff375f',
          },
          { title: 'Ethics Guard', note: 'Kindness verified', colour: '#30d158' },
        ]
      : [
          { title: 'Kindness Prompt', note: 'Add a sweet word', colour: '#0a84ff' },
          { title: 'Ethics Guard', note: 'Ready to listen', colour: '#ffd60a' },
        ];

  return (
    <motion.div
      key={`${result.sentiment}-${result.scoldId ?? result.headline}`}
      initial={liteEffectsMode ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 6 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      data-easter-backdrop=""
      data-testid="kisi-mini-easter-egg-stage"
      data-sentiment={result.sentiment ?? 'neutral'}
      className="@container relative isolate flex w-full items-center justify-center gap-3 py-3.5 px-1.5 overflow-hidden rounded-2xl"
      style={{ contain: 'layout style paint' }}
    >
      {/* Optimized SVG-masked pill marquee background scoped inside [data-easter-backdrop] */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-2.5 overflow-hidden"
        style={FADE_STYLE}
      >
        <PillMarqueeRow
          palette={palette}
          shift={0}
          seconds={34}
          liteEffectsMode={liteEffectsMode}
        />
        <PillMarqueeRow
          palette={palette}
          shift={3}
          seconds={42}
          reverse
          liteEffectsMode={liteEffectsMode}
        />
      </div>

      {/* Primary Liquid Glass Output Card */}
      <GlassCard
        live={!liteEffectsMode}
        backdrop="[data-easter-backdrop]"
        glassDisabled={liteEffectsMode}
        tint={skin.isDark ? 0.38 : 0.56}
        blur={liteEffectsMode ? 12 : 8}
        optics={{
          tintColor: skin.isDark ? '#14151c' : '#ffffff',
          borderColor: skin.isDark ? '#ffffff' : '#0f172a',
          borderAlpha: skin.isDark ? 0.16 : 0.08,
        }}
        className="relative z-10 flex min-h-[138px] flex-1 max-w-[260px] flex-col justify-between p-3.5 text-left"
        style={{
          color: skin.isDark ? '#FFFFFF' : '#111111',
          backgroundColor: skin.isDark ? 'rgba(20, 20, 26, 0.72)' : 'rgba(255, 255, 255, 0.84)',
          borderColor: skin.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
        }}
        data-testid="kisi-mini-output-card"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[11px] font-bold tracking-wider uppercase opacity-80">
              {isNegative ? (
                <ShieldAlert className="size-3.5 shrink-0" style={{ color: accentColour }} />
              ) : isPositive ? (
                <Heart className="size-3.5 shrink-0 fill-current" style={{ color: accentColour }} />
              ) : (
                <Sparkles className="size-3.5 shrink-0" style={{ color: accentColour }} />
              )}
              <span className="truncate">{result.badge}</span>
            </p>
          </div>
          <GlassButton
            size="xs"
            material="clear"
            tint={0.18}
            glassDisabled={liteEffectsMode}
            icon={<X className="w-3 h-3" />}
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            aria-label="Close easter egg card"
            className="!size-6 -mt-1 -mr-1 shrink-0 !bg-transparent !border-transparent !shadow-none opacity-70 hover:opacity-100"
            style={{ color: skin.isDark ? '#FFFFFF' : '#111111' }}
            data-testid="kisi-mini-dismiss-btn"
          />
        </div>

        <div
          className={`my-1.5 break-words ${
            isNegative
              ? 'text-[13px] font-semibold tracking-normal leading-[1.38]'
              : 'text-[20px] font-bold tracking-[-0.015em] leading-[1.15]'
          }`}
          data-testid="kisi-mini-headline"
        >
          {result.headline}
        </div>

        <p className="text-[10.5px] font-medium leading-tight opacity-70 line-clamp-2">
          {result.subtitle}
        </p>
      </GlassCard>

      {/* Secondary Companion Glass Card (visible when width allows, matching the 2-card reference) */}
      <GlassCard
        live={!liteEffectsMode}
        backdrop="[data-easter-backdrop]"
        glassDisabled={liteEffectsMode}
        tint={skin.isDark ? 0.38 : 0.56}
        blur={liteEffectsMode ? 12 : 8}
        optics={{
          tintColor: skin.isDark ? '#14151c' : '#ffffff',
          borderColor: skin.isDark ? '#ffffff' : '#0f172a',
          borderAlpha: skin.isDark ? 0.16 : 0.08,
        }}
        className="relative z-10 hidden min-h-[138px] w-[144px] shrink-0 flex-col justify-between p-3.5 text-left @min-[345px]:flex"
        style={{
          color: skin.isDark ? '#FFFFFF' : '#111111',
          backgroundColor: skin.isDark ? 'rgba(20, 20, 26, 0.72)' : 'rgba(255, 255, 255, 0.84)',
          borderColor: skin.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
        }}
        data-testid="kisi-mini-meta-card"
      >
        <div className="flex items-baseline justify-between gap-1">
          <p className="text-[11px] font-semibold truncate">
            {today ? today.toLocaleDateString(undefined, { weekday: 'short' }) : 'Today'}
          </p>
          <p
            className="text-[24px] leading-none font-semibold tracking-[-0.04em] tabular-nums"
            style={{ color: secondAccent }}
          >
            {today ? today.getDate() : ''}
          </p>
        </div>

        <ul className="flex flex-col gap-2">
          {sideNotes.map((item) => (
            <li key={item.title} className="flex items-stretch gap-2">
              <span
                className="w-1 shrink-0 rounded-full"
                style={{ backgroundColor: item.colour }}
              />
              <span className="min-w-0">
                <span className="block text-[11px] leading-tight font-semibold truncate">
                  {item.title}
                </span>
                <span className="block text-[10px] font-medium opacity-65 truncate">
                  {item.note}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </motion.div>
  );
};
