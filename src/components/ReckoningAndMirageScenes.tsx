import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { SkinTheme } from '../types/calculator';
import { getClockAngles } from '../logic/themeEffects';

const CLOCK_TICKS = Array.from({ length: 60 }, (_, i) => {
  const angle = (i * 6 * Math.PI) / 180;
  const isHour = i % 5 === 0;
  const rOuter = 132;
  const rInner = isHour ? 120 : 126;
  return {
    x1: Number((Math.sin(angle) * rInner).toFixed(2)),
    y1: Number((-Math.cos(angle) * rInner).toFixed(2)),
    x2: Number((Math.sin(angle) * rOuter).toFixed(2)),
    y2: Number((-Math.cos(angle) * rOuter).toFixed(2)),
    isHour,
  };
});

/**
 * High-craft SVG artwork of the Reckoning (Doomsday) masked hood emblem
 * from the Limited Edition showcase.
 */
export const ReckoningMaskArt: React.FC<{ className?: string }> = ({
  className = 'w-28 h-32',
}) => (
  <svg viewBox="0 0 120 140" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="reckonHoodGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1B3D29" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#07150D" stopOpacity="0.98" />
      </linearGradient>
      <linearGradient id="reckonVisorGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#A9B8AF" stopOpacity="0.95" />
        <stop offset="48%" stopColor="#5D6F65" stopOpacity="0.92" />
        <stop offset="100%" stopColor="#26372E" stopOpacity="0.95" />
      </linearGradient>
    </defs>

    {/* Outer hood silhouette */}
    <path
      d="M60 10C32 10 14 34 10 82L10 126C32 132 88 132 110 126L110 82C106 34 88 10 60 10Z"
      fill="url(#reckonHoodGrad)"
      stroke="#3CE87A"
      strokeOpacity="0.45"
      strokeWidth="1.6"
    />
    {/* Inner hood cowl fold */}
    <path
      d="M60 20C39 20 26 39 24 76L28 112C45 120 75 120 92 112L96 76C94 39 81 20 60 20Z"
      fill="#091B10"
      stroke="#3CE87A"
      strokeOpacity="0.22"
      strokeWidth="1.2"
    />

    {/* Faceted metallic mask faceplate */}
    <path
      d="M36 42L60 32L84 42L80 90L60 108L40 90Z"
      fill="url(#reckonVisorGrad)"
      stroke="#DDFBE6"
      strokeOpacity="0.35"
      strokeWidth="1.2"
    />
    {/* Eye brow & cheek armor contours */}
    <path
      d="M39 58L55 62L42 74Z"
      fill="#0D1F15"
      stroke="#3CE87A"
      strokeOpacity="0.45"
      strokeWidth="0.9"
    />
    <path
      d="M81 58L65 62L78 74Z"
      fill="#0D1F15"
      stroke="#3CE87A"
      strokeOpacity="0.45"
      strokeWidth="0.9"
    />
    <path
      d="M44 78L57 86L57 100L44 88Z"
      fill="#1A2C22"
      opacity="0.7"
    />
    <path
      d="M76 78L63 86L63 100L76 88Z"
      fill="#122119"
      opacity="0.85"
    />

    {/* Signature glowing emerald vertical centerline */}
    <line
      x1="60"
      y1="14"
      x2="60"
      y2="128"
      stroke="#3CE87A"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <line
      x1="60"
      y1="14"
      x2="60"
      y2="128"
      stroke="#B7FFD0"
      strokeWidth="0.8"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Artistic Mirage Desert Sandworm emerging from layered dunes SVG.
 */
export const MirageSandwormArt: React.FC<{ className?: string }> = ({
  className = 'w-28 h-32',
}) => (
  <svg viewBox="0 0 120 140" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="wormMaw" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#1A0602" />
        <stop offset="70%" stopColor="#5C1F0A" />
        <stop offset="100%" stopColor="#FF9E44" />
      </radialGradient>
      <linearGradient id="duneBack" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#C4621D" />
        <stop offset="100%" stopColor="#4A1A09" />
      </linearGradient>
    </defs>

    {/* Distant golden dunes */}
    <path d="M0 98Q32 82 65 96T120 90V140H0Z" fill="url(#duneBack)" opacity="0.65" />
    <path d="M0 112Q45 96 86 112T120 108V140H0Z" fill="#7D2F12" opacity="0.85" />

    {/* Segmented sandworm body curving from dune */}
    <path
      d="M42 132C40 105 46 80 56 58C63 44 82 46 86 64C88 86 76 112 78 134"
      fill="#8A4B23"
      stroke="#F7B36B"
      strokeOpacity="0.4"
      strokeWidth="1.5"
    />
    {/* Armored ring segments */}
    {[76, 90, 104, 118].map((y, idx) => (
      <path
        key={y}
        d={`M${43 + idx * 1} ${y}Q62 ${y - 7} ${82 - idx * 1} ${y + 2}`}
        stroke="#461D09"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    ))}

    {/* Worm circular toothed maw */}
    <circle cx="67" cy="46" r="24" fill="url(#wormMaw)" stroke="#FFBA72" strokeWidth="2" />
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i * Math.PI * 2) / 14;
      const x1 = 67 + Math.cos(a) * 21;
      const y1 = 46 + Math.sin(a) * 21;
      const x2 = 67 + Math.cos(a) * 11;
      const y2 = 46 + Math.sin(a) * 11;
      return (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="#FFE6C2"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      );
    })}

    {/* Foreground sand crest */}
    <path d="M0 124Q38 110 72 126T120 120V140H0Z" fill="#4A1A09" />
  </svg>
);

/**
 * Live ticking analog clock overlay for the RECKONING (Doomsday) theme.
 * Updates SVG hand transforms smoothly via requestAnimationFrame directly on DOM refs
 * so React never re-renders at 60fps and typing stays 100% lag-free.
 */
export const ReckoningClockOverlay: React.FC<{ liteEffectsMode: boolean }> = ({
  liteEffectsMode,
}) => {
  const hourRef = useRef<SVGGElement | null>(null);
  const minuteRef = useRef<SVGGElement | null>(null);
  const secondRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let lastTick = 0;

    const applyAngles = () => {
      const { hourDeg, minuteDeg, secondDeg } = getClockAngles(new Date());
      hourRef.current?.setAttribute('transform', `rotate(${hourDeg})`);
      minuteRef.current?.setAttribute('transform', `rotate(${minuteDeg})`);
      secondRef.current?.setAttribute('transform', `rotate(${secondDeg})`);
    };

    applyAngles();

    if (liteEffectsMode) {
      const interval = window.setInterval(applyAngles, 1000);
      return () => window.clearInterval(interval);
    }

    const loop = (ts: number) => {
      // ~30fps gives velvety sweep without burning CPU in headless/mobile browsers
      if (ts - lastTick >= 32) {
        lastTick = ts;
        applyAngles();
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [liteEffectsMode]);

  return (
    <svg
      viewBox="-150 -150 300 300"
      className="pointer-events-none absolute inset-0 m-auto w-[312px] h-[312px] overflow-visible"
      aria-hidden="true"
      data-testid="reckoning-clock-dial"
    >
      {/* Subtle outer dial ring */}
      <circle
        cx="0"
        cy="0"
        r="132"
        fill="none"
        stroke="#3CE87A"
        strokeOpacity="0.14"
        strokeWidth="1"
      />
      <circle
        cx="0"
        cy="0"
        r="96"
        fill="none"
        stroke="#3CE87A"
        strokeOpacity="0.09"
        strokeWidth="1"
      />

      {/* 60 precision tick marks */}
      {CLOCK_TICKS.map((t, idx) => (
        <line
          key={idx}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke="#3CE87A"
          strokeOpacity={t.isHour ? 0.45 : 0.18}
          strokeWidth={t.isHour ? 1.8 : 1}
          strokeLinecap="round"
        />
      ))}

      {/* Hour hand */}
      <g ref={hourRef}>
        <line
          x1="0"
          y1="14"
          x2="0"
          y2="-68"
          stroke="#3CE87A"
          strokeOpacity="0.38"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      </g>

      {/* Minute hand */}
      <g ref={minuteRef}>
        <line
          x1="0"
          y1="20"
          x2="0"
          y2="-106"
          stroke="#3CE87A"
          strokeOpacity="0.58"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </g>

      {/* Sweeping Doomsday Second hand (runs long across the bezel like the video) */}
      <g ref={secondRef}>
        <line
          x1="0"
          y1="38"
          x2="0"
          y2="-155"
          stroke="#3CE87A"
          strokeOpacity="0.88"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>

      {/* Translucent center reticle hub */}
      <circle
        cx="0"
        cy="0"
        r="24"
        fill="#133822"
        fillOpacity="0.45"
        stroke="#3CE87A"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <circle cx="0" cy="0" r="4" fill="#3CE87A" fillOpacity="0.85" />
    </svg>
  );
};

/**
 * Layered animated sand dunes backdrop for the MIRAGE theme.
 */
export const MirageDunesOverlay: React.FC = () => (
  <svg
    viewBox="0 0 400 220"
    preserveAspectRatio="none"
    className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-[180px] opacity-35"
    aria-hidden="true"
  >
    <path
      d="M0 120 Q95 75 200 115 T400 105 L400 220 L0 220 Z"
      fill="#FF8A2B"
      fillOpacity="0.18"
    />
    <path
      d="M0 155 Q130 118 250 154 T400 142 L400 220 L0 220 Z"
      fill="#8C3612"
      fillOpacity="0.34"
    />
    <path
      d="M0 185 Q110 165 230 186 T400 176 L400 220 L0 220 Z"
      fill="#381205"
      fillOpacity="0.45"
    />
  </svg>
);

/**
 * Theme-specific App Launch Intro animation overlay.
 */
export const ThemeLaunchSplash: React.FC<{ skin: SkinTheme }> = ({ skin }) => {
  if (skin.id === 'reckoning') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.95, times: [0, 0.22, 0.72, 1], ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-40 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, #16442A 0%, #091E12 58%, #040D07 100%)',
        }}
        data-testid="launch-splash-reckoning"
      >
        {/* Rapid rotating radar sweep ring */}
        <motion.div
          initial={{ rotate: -140, scale: 0.75, opacity: 0 }}
          animate={{ rotate: 0, scale: 1.05, opacity: [0, 0.9, 0.4] }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-64 h-64 rounded-full border border-[#3CE87A]/35"
        />
        <motion.div
          initial={{ scale: 0.82, opacity: 0 }}
          animate={{ scale: [0.82, 1.04, 1], opacity: [0, 1, 1] }}
          transition={{ duration: 0.7 }}
          className="flex flex-col items-center gap-3"
        >
          <ReckoningMaskArt className="w-24 h-28 drop-shadow-[0_0_24px_rgba(60,232,122,0.45)]" />
          <span className="font-condensed text-[15px] font-bold tracking-[0.28em] uppercase text-[#3CE87A]">
            RECKONING
          </span>
        </motion.div>
      </motion.div>
    );
  }

  if (skin.id === 'mirage') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.95, times: [0, 0.22, 0.72, 1], ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-40 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, #8F3B18 0%, #4E1D0C 55%, #270D04 100%)',
        }}
        data-testid="launch-splash-mirage"
      >
        <motion.div
          initial={{ y: 28, opacity: 0, scale: 0.88 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-3"
        >
          <MirageSandwormArt className="w-24 h-28 drop-shadow-[0_0_22px_rgba(255,138,43,0.4)]" />
          <span className="font-condensed text-[15px] font-bold tracking-[0.28em] uppercase text-[#FFAE5C]">
            MIRAGE
          </span>
        </motion.div>
      </motion.div>
    );
  }

  if (skin.isBlueprint) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.9, times: [0, 0.24, 0.74, 1], ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-40 bg-blueprint-grid"
        style={{ backgroundColor: skin.canvasBg }}
        data-testid="launch-splash-blueprint"
      >
        <motion.div
          initial={{ scale: 0.72, rotate: -8 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-24 h-24 rounded-2xl border-2 border-dashed border-white/60 flex items-center justify-center"
        >
          <span className="font-condensed text-[44px] font-bold text-white leading-none">7</span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#FFC72C] ml-1 -mt-5" />
        </motion.div>
        <span className="font-condensed text-[14px] font-bold tracking-[0.28em] uppercase text-white">
          BLUEPRINT • ESSENTIAL
        </span>
      </motion.div>
    );
  }

  // Charcoal / Matcha / Frost / Velvet / Marigold / Newsprint tailored color-matched splash
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [0.88, 1.03, 1, 1.08] }}
      exit={{ opacity: 0, scale: 1.08 }}
      transition={{ duration: 0.9, times: [0, 0.26, 0.72, 1], ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-40"
      style={{
        background: skin.isDark
          ? `radial-gradient(circle at 50% 45%, ${skin.cardBg} 0%, ${skin.canvasBg} 75%)`
          : `radial-gradient(circle at 50% 45%, ${skin.sheetBg} 0%, ${skin.canvasBg} 75%)`,
      }}
      data-testid={`launch-splash-${skin.id}`}
    >
      <motion.div
        initial={{ rotate: -10, scale: 0.8 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-2 gap-1.5 p-2.5 rounded-2xl shadow-xl"
        style={{
          backgroundColor: skin.isDark ? skin.cardAltBg : '#181818',
          border: `1.5px solid ${skin.accentSoft}`,
        }}
      >
        <span
          className="w-5 h-5 rounded-md flex items-center justify-center text-[14px] font-black leading-none"
          style={{
            backgroundColor: skin.id === 'frost' ? '#60A5FA' : skin.id === 'matcha' ? '#84A96C' : '#FFB300',
            color: '#181818',
          }}
        >
          +
        </span>
        <span
          className="w-5 h-5 rounded-md flex items-center justify-center text-[14px] font-black leading-none"
          style={{
            backgroundColor: skin.id === 'frost' ? '#60A5FA' : skin.id === 'matcha' ? '#84A96C' : '#FFB300',
            color: '#181818',
          }}
        >
          −
        </span>
        <span
          className="w-5 h-5 rounded-md flex items-center justify-center text-[14px] font-black leading-none"
          style={{
            backgroundColor: skin.id === 'frost' ? '#60A5FA' : skin.id === 'matcha' ? '#84A96C' : '#FFB300',
            color: '#181818',
          }}
        >
          ×
        </span>
        <span
          className="w-5 h-5 rounded-md flex items-center justify-center text-[14px] font-black leading-none"
          style={{ backgroundColor: skin.accent, color: skin.accentText }}
        >
          ÷
        </span>
      </motion.div>
      <span
        className="font-condensed text-[14px] font-bold tracking-[0.26em] uppercase"
        style={{ color: skin.ink }}
      >
        {skin.id === 'newsprint' || skin.id === 'marigold'
          ? 'ESSENTIAL CALC'
          : `${skin.name} • ESSENTIAL`}
      </span>
    </motion.div>
  );
};
