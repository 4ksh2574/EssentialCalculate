import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { SkinTheme } from '../types/calculator';
import { getClockAngles } from '../logic/themeEffects';

const CLOCK_TICKS = Array.from({ length: 60 }, (_, i) => {
  const angle = (i * 6 * Math.PI) / 180;
  const isHour = i % 5 === 0;
  const rOuter = 132;
  const rInner = isHour ? 119 : 126;
  return {
    x1: Number((Math.sin(angle) * rInner).toFixed(2)),
    y1: Number((-Math.cos(angle) * rInner).toFixed(2)),
    x2: Number((Math.sin(angle) * rOuter).toFixed(2)),
    y2: Number((-Math.cos(angle) * rOuter).toFixed(2)),
    isHour,
  };
});

const SHAI_HULUD_TEETH = Array.from({ length: 24 }, (_, i) => {
  const a = (i * Math.PI * 2) / 24;
  const x1 = Number((60 + Math.cos(a) * 21.5).toFixed(2));
  const y1 = Number((54 + Math.sin(a) * 21.5).toFixed(2));
  const x2 = Number((60 + Math.cos(a) * 9.5).toFixed(2));
  const y2 = Number((54 + Math.sin(a) * 9.5).toFixed(2));
  return { x1, y1, x2, y2 };
});

const SPICE_MOTES = [
  { x: '14%', y: '72%', delay: 0, dur: 4.6, spiceBlue: true, size: 2.5 },
  { x: '26%', y: '84%', delay: 1.1, dur: 5.2, spiceBlue: false, size: 2 },
  { x: '41%', y: '76%', delay: 0.6, dur: 4.1, spiceBlue: true, size: 2 },
  { x: '58%', y: '88%', delay: 1.8, dur: 5.4, spiceBlue: false, size: 2.5 },
  { x: '74%', y: '74%', delay: 0.4, dur: 4.8, spiceBlue: true, size: 2.5 },
  { x: '86%', y: '82%', delay: 1.4, dur: 4.3, spiceBlue: false, size: 2 },
];

/**
 * Movie-inspired Doomsday / Latverian Sovereign armored mask & emerald hood SVG.
 */
export const ReckoningMaskArt: React.FC<{ className?: string }> = ({
  className = 'w-28 h-32',
}) => (
  <svg viewBox="0 0 120 140" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="doomCloak" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#19452C" />
        <stop offset="55%" stopColor="#0C2617" />
        <stop offset="100%" stopColor="#040D08" />
      </linearGradient>
      <linearGradient id="doomSteel" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stopColor="#CFDCD5" />
        <stop offset="38%" stopColor="#7C8E85" />
        <stop offset="72%" stopColor="#43524A" />
        <stop offset="100%" stopColor="#1B2620" />
      </linearGradient>
      <linearGradient id="doomBrass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E6C988" />
        <stop offset="100%" stopColor="#856A33" />
      </linearGradient>
    </defs>

    {/* Draped heavy Latverian shoulder cloak */}
    <path
      d="M8 134L14 82C18 32 36 8 60 8C84 8 102 32 106 82L112 134C88 138 32 138 8 134Z"
      fill="url(#doomCloak)"
      stroke="#3CE87A"
      strokeOpacity="0.4"
      strokeWidth="1.4"
    />
    {/* Cowl draped folds */}
    <path
      d="M60 15C38 15 24 37 22 79L26 116C44 123 76 123 94 116L98 79C96 37 82 15 60 15Z"
      fill="#06140C"
      stroke="#3CE87A"
      strokeOpacity="0.22"
      strokeWidth="1.1"
    />
    <path d="M24 38Q32 62 28 110" stroke="#2D6A46" strokeOpacity="0.45" strokeWidth="1.5" />
    <path d="M96 38Q88 62 92 110" stroke="#2D6A46" strokeOpacity="0.45" strokeWidth="1.5" />

    {/* Gold-brass cloak clasps on shoulders */}
    <circle cx="24" cy="116" r="6" fill="url(#doomBrass)" stroke="#1C1406" strokeWidth="1" />
    <circle cx="96" cy="116" r="6" fill="url(#doomBrass)" stroke="#1C1406" strokeWidth="1" />
    <path
      d="M30 118Q60 129 90 118"
      stroke="url(#doomBrass)"
      strokeWidth="1.8"
      strokeDasharray="3 2"
      strokeOpacity="0.7"
    />

    {/* Sculpted brushed-titanium faceplate */}
    <path
      d="M34 40L60 28L86 40L84 68L78 96L60 111L42 96L36 68Z"
      fill="url(#doomSteel)"
      stroke="#E8F7ED"
      strokeOpacity="0.45"
      strokeWidth="1.2"
    />
    {/* Angular brow plate & central nose bridge */}
    <path
      d="M36 45L60 54L84 45L81 56L60 62L39 56Z"
      fill="#26332D"
      opacity="0.85"
    />
    <path d="M60 29V92" stroke="#DDFBE6" strokeOpacity="0.28" strokeWidth="1" />

    {/* Piercing emerald Doomsday ocular slits */}
    <path d="M40 56L55 60L51 66L39 63Z" fill="#06120B" />
    <path d="M80 56L65 60L69 66L81 63Z" fill="#06120B" />
    <path d="M42 58.5L53 61L49.5 64L41.5 62Z" fill="#3CE87A" />
    <path d="M78 58.5L67 61L70.5 64L78.5 62Z" fill="#3CE87A" />

    {/* Riveted jaw & breather grille */}
    <path
      d="M47 84H73L70 100L60 106L50 100Z"
      fill="#1A2620"
      stroke="#9BB0A5"
      strokeOpacity="0.35"
      strokeWidth="0.9"
    />
    {[52, 56, 60, 64, 68].map((x) => (
      <line
        key={x}
        x1={x}
        y1="86"
        x2={x}
        y2="98"
        stroke="#0A130E"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    ))}
    {/* Corner rivets */}
    {[
      [39, 44],
      [81, 44],
      [40, 74],
      [80, 74],
    ].map(([cx, cy], idx) => (
      <circle key={idx} cx={cx} cy={cy} r="1.4" fill="#E8F7ED" fillOpacity="0.65" />
    ))}

    {/* Temporal emerald centerline fracture */}
    <line
      x1="60"
      y1="10"
      x2="60"
      y2="28"
      stroke="#3CE87A"
      strokeWidth="2"
      strokeLinecap="round"
      strokeOpacity="0.85"
    />
    <line
      x1="60"
      y1="111"
      x2="60"
      y2="132"
      stroke="#3CE87A"
      strokeWidth="2"
      strokeLinecap="round"
      strokeOpacity="0.7"
    />
  </svg>
);

/**
 * Movie-inspired Dune (Arrakis) Shai-Hulud emerging beneath the twin moons & razor dunes.
 */
export const MirageSandwormArt: React.FC<{ className?: string }> = ({
  className = 'w-28 h-32',
}) => (
  <svg viewBox="0 0 120 140" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="arrakisSun" cx="50%" cy="32%" r="48%">
        <stop offset="0%" stopColor="#FFF0C8" stopOpacity="0.9" />
        <stop offset="55%" stopColor="#FF922E" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#FF922E" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="shaiMaw" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#090201" />
        <stop offset="58%" stopColor="#2E0E04" />
        <stop offset="88%" stopColor="#A64B18" />
        <stop offset="100%" stopColor="#FFC078" />
      </radialGradient>
      <linearGradient id="duneLit" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F59E42" />
        <stop offset="100%" stopColor="#853010" />
      </linearGradient>
    </defs>

    {/* Arrakis blinding sun halo & Muad'Dib second moon */}
    <circle cx="60" cy="36" r="36" fill="url(#arrakisSun)" />
    <circle cx="96" cy="24" r="7" fill="#FFE8C2" fillOpacity="0.28" />

    {/* Knife-edge Arrakis dunes */}
    <path d="M0 95L48 84L120 96V140H0Z" fill="#7D2B0D" opacity="0.72" />
    <path d="M0 110L38 98L120 114V140H0Z" fill="url(#duneLit)" opacity="0.88" />

    {/* Massive segmented Shai-Hulud torso */}
    <path
      d="M31 134C29 102 35 74 44 54C52 38 68 38 76 54C85 74 91 102 89 134"
      fill="#592A14"
      stroke="#F7A95C"
      strokeOpacity="0.45"
      strokeWidth="1.4"
    />
    {[76, 90, 104, 118].map((y, idx) => (
      <path
        key={y}
        d={`M${34 - idx} ${y}Q60 ${y - 8} ${86 + idx} ${y}`}
        stroke="#2B0E04"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    ))}

    {/* Three-lobe radial crysknife-teeth maw */}
    <circle cx="60" cy="54" r="24" fill="url(#shaiMaw)" stroke="#FFB56B" strokeWidth="1.8" />
    <circle cx="60" cy="54" r="10.5" fill="#0B0301" />
    {SHAI_HULUD_TEETH.map((t, i) => (
      <line
        key={i}
        x1={t.x1}
        y1={t.y1}
        x2={t.x2}
        y2={t.y2}
        stroke="#FFEAD0"
        strokeWidth={i % 2 === 0 ? '1.35' : '0.85'}
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
    ))}

    {/* Razor-shadow foreground sand ridge */}
    <path d="M0 124L54 114L120 128V140H0Z" fill="#2A0B03" />
    <path d="M0 124L54 114L120 128" stroke="#FFAC5C" strokeOpacity="0.45" strokeWidth="1.2" />

    {/* Blue Spice Melange specks */}
    <circle cx="24" cy="68" r="1.4" fill="#38BDF8" fillOpacity="0.8" />
    <circle cx="94" cy="60" r="1.6" fill="#38BDF8" fillOpacity="0.75" />
    <circle cx="32" cy="40" r="1.1" fill="#7DD3FC" fillOpacity="0.7" />
  </svg>
);

/**
 * Compact authentic GTA VI Vice City emblem SVG.
 */
export const ViceLogoArt: React.FC<{ className?: string }> = ({ className = 'w-11 h-7' }) => (
  <svg viewBox="0 0 92 50" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="viceViGrad" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stopColor="#FFE17D" />
        <stop offset="38%" stopColor="#FF5BA7" />
        <stop offset="76%" stopColor="#C026D3" />
        <stop offset="100%" stopColor="#7E22CE" />
      </linearGradient>
    </defs>

    {/* Subtle palm frond silhouette behind Roman numeral VI */}
    <path
      d="M52 24C56 14 66 8 76 11C67 13 61 17 58 24C66 19 75 18 82 23C73 22 65 24 58 29C65 27 71 29 76 34C68 31 61 31 55 34Z"
      fill="#C084FC"
      fillOpacity="0.45"
    />

    {/* Bold overlapping Roman numeral VI */}
    <path
      d="M14 9H27L35 30L43 9H56L41 42H29L14 9Z"
      fill="url(#viceViGrad)"
      stroke="#FFF4FA"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M56 9H69V42H56V9Z"
      fill="url(#viceViGrad)"
      stroke="#FFF4FA"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />

    {/* Script-sans GTA banner ribbon */}
    <rect
      x="18"
      y="29"
      width="56"
      height="14"
      rx="4"
      fill="#16092B"
      fillOpacity="0.92"
      stroke="#FF46A2"
      strokeWidth="1.2"
    />
    <text
      x="46"
      y="39.5"
      textAnchor="middle"
      fill="#FFF5FB"
      fontSize="9.5"
      fontWeight="900"
      fontStyle="italic"
      letterSpacing="2.2"
      fontFamily="sans-serif"
    >
      GTA VI
    </text>
  </svg>
);

/**
 * Movie-inspired Doomsday temporal astrolabe clockwork dial overlay for RECKONING.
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
      if (!document.hidden && ts - lastTick >= 48) {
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
      className="pointer-events-none absolute inset-0 m-auto w-[318px] h-[318px] overflow-visible"
      aria-hidden="true"
      data-testid="reckoning-clock-dial"
    >
      {/* Multiverse astrolabe outer incursion rings */}
      <circle
        cx="0"
        cy="0"
        r="142"
        fill="none"
        stroke="#3CE87A"
        strokeOpacity="0.11"
        strokeWidth="1"
        strokeDasharray="10 6 2 6"
      />
      <circle
        cx="0"
        cy="0"
        r="132"
        fill="none"
        stroke="#3CE87A"
        strokeOpacity="0.18"
        strokeWidth="1.1"
      />
      <circle
        cx="0"
        cy="0"
        r="96"
        fill="none"
        stroke="#86EFAC"
        strokeOpacity="0.11"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <circle
        cx="0"
        cy="0"
        r="58"
        fill="none"
        stroke="#3CE87A"
        strokeOpacity="0.12"
        strokeWidth="0.9"
      />

      {/* Cardinal Roman numerals (XII, III, VI, IX) */}
      <text x="0" y="-104" textAnchor="middle" fill="#3CE87A" fillOpacity="0.34" fontSize="9" fontWeight="700" letterSpacing="1">
        XII
      </text>
      <text x="108" y="3" textAnchor="middle" fill="#3CE87A" fillOpacity="0.34" fontSize="9" fontWeight="700">
        III
      </text>
      <text x="0" y="112" textAnchor="middle" fill="#3CE87A" fillOpacity="0.34" fontSize="9" fontWeight="700">
        VI
      </text>
      <text x="-108" y="3" textAnchor="middle" fill="#3CE87A" fillOpacity="0.34" fontSize="9" fontWeight="700">
        IX
      </text>

      {/* 60 precision tick marks */}
      {CLOCK_TICKS.map((t, idx) => (
        <line
          key={idx}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke="#3CE87A"
          strokeOpacity={t.isHour ? 0.48 : 0.18}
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
          strokeOpacity="0.60"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </g>

      {/* Sweeping Doomsday Second hand */}
      <g ref={secondRef}>
        <line
          x1="0"
          y1="38"
          x2="0"
          y2="-155"
          stroke="#3CE87A"
          strokeOpacity="0.90"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>

      {/* Brushed steel & emerald timepiece hub */}
      <circle
        cx="0"
        cy="0"
        r="24"
        fill="#0A2415"
        fillOpacity="0.52"
        stroke="#3CE87A"
        strokeOpacity="0.38"
        strokeWidth="1.2"
      />
      <circle cx="0" cy="0" r="4.2" fill="#3CE87A" fillOpacity="0.9" />
    </svg>
  );
};

/**
 * Movie-inspired Dune (Arrakis) horizon with twin moons, Ornithopter silhouette, knife-edge dunes & Spice particles.
 */
export const MirageDunesOverlay: React.FC<{ liteEffectsMode?: boolean }> = ({
  liteEffectsMode = false,
}) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    {/* Arrakis solar glow & second moon (Muad'Dib) */}
    <svg
      viewBox="0 0 400 320"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 w-full h-full opacity-50"
    >
      <defs>
        <radialGradient id="arrakisSkyOrb" cx="50%" cy="32%" r="36%">
          <stop offset="0%" stopColor="#FFE7B8" stopOpacity="0.45" />
          <stop offset="48%" stopColor="#FF922E" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FF922E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="duneFaceWarm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C85B1C" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#421506" stopOpacity="0.55" />
        </linearGradient>
      </defs>

      <circle cx="200" cy="96" r="115" fill="url(#arrakisSkyOrb)" />
      {/* Massive pale desert sun disc */}
      <circle cx="200" cy="86" r="34" fill="#FFD194" fillOpacity="0.12" stroke="#FFB86C" strokeOpacity="0.18" strokeWidth="1" />
      {/* Eclipsed second moon */}
      <circle cx="298" cy="54" r="11" fill="#FFE6C4" fillOpacity="0.16" />
      <circle cx="301" cy="52" r="9.5" fill="#3D1508" fillOpacity="0.7" />

      {/* Tiny Ornithopter soaring across desert sun */}
      <g transform="translate(132 76) scale(0.9)" opacity="0.45">
        <ellipse cx="10" cy="6" rx="6" ry="2.2" fill="#2A0B03" />
        <line x1="10" y1="5" x2="0" y2="1" stroke="#2A0B03" strokeWidth="1.2" />
        <line x1="10" y1="5" x2="20" y2="1" stroke="#2A0B03" strokeWidth="1.2" />
        <line x1="10" y1="6" x2="1" y2="9" stroke="#2A0B03" strokeWidth="1" />
        <line x1="10" y1="6" x2="19" y2="9" stroke="#2A0B03" strokeWidth="1" />
      </g>

      {/* Layered knife-edge Arrakis sand ridges */}
      <path d="M0 218 L145 186 L400 226 L400 320 L0 320 Z" fill="#9E3C12" fillOpacity="0.28" />
      <path d="M0 218 L145 186 L400 226" stroke="#FFB36B" strokeOpacity="0.32" strokeWidth="1.1" fill="none" />

      <path d="M0 256 L265 212 L400 248 L400 320 L0 320 Z" fill="url(#duneFaceWarm)" />
      <path d="M0 256 L265 212 L400 248" stroke="#FF922E" strokeOpacity="0.38" strokeWidth="1.2" fill="none" />

      <path d="M0 286 L120 264 L400 296 L400 320 L0 320 Z" fill="#250902" fillOpacity="0.62" />
    </svg>

    {/* Drifting golden & Spice-blue atmospheric flecks (compositor-only CSS) */}
    {!liteEffectsMode &&
      SPICE_MOTES.map((m, idx) => (
        <span
          key={idx}
          className="absolute rounded-full anim-spice-mote"
          style={
            {
              left: m.x,
              top: m.y,
              width: `${m.size}px`,
              height: `${m.size}px`,
              backgroundColor: m.spiceBlue ? '#38BDF8' : '#FFB86C',
              boxShadow: m.spiceBlue ? '0 0 6px rgba(56,189,248,0.65)' : undefined,
              '--spice-dur': `${m.dur}s`,
              '--spice-delay': `${m.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
  </div>
);

/**
 * Miami Sunset pink/purple palm trees & skyline backdrop for the GTA VI (vice6) theme.
 */
export const ViceMiamiOverlay: React.FC<{
  liteEffectsMode: boolean;
  skyMood?: number;
}> = ({ liteEffectsMode, skyMood = 0 }) => {
  const moodColors =
    skyMood % 3 === 1
      ? { top: '#581C87', mid: '#DB2777', palmFront: '#F472B6', palmBack: '#7E22CE' }
      : skyMood % 3 === 2
        ? { top: '#1E1B4B', mid: '#0EA5E9', palmFront: '#E879F9', palmBack: '#6D28D9' }
        : { top: '#4C1D95', mid: '#EC4899', palmFront: '#FF46A2', palmBack: '#9333EA' };

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
      data-testid="vice6-palm-backdrop"
    >
      {/* Miami sunset horizon wash */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 50% 62%, ${moodColors.mid}33 0%, ${moodColors.top}24 48%, transparent 78%)`,
        }}
      />

      <svg
        viewBox="0 0 400 340"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 w-full h-full"
      >
        <defs>
          <linearGradient id="viceSunOrb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDE047" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#FF46A2" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#9333EA" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Retro Miami sunset horizon sun disc */}
        <circle cx="200" cy="245" r="76" fill="url(#viceSunOrb)" />

        {/* Distant Ocean Drive skyline silhouettes */}
        <path
          d="M0 340V304H26V282H46V304H64V272H88V304H118V292H138V304H260V288H282V304H306V268H332V304H352V284H376V304H400V340Z"
          fill="#2E1065"
          fillOpacity="0.48"
        />

        {/* Purple Background Palm Cluster (Left) */}
        <g
          className={liteEffectsMode ? undefined : 'anim-palm-sway'}
          style={{ transformOrigin: '36px 340px', '--palm-dur': '6.2s' } as React.CSSProperties}
          opacity="0.56"
        >
          <path d="M24 340Q36 250 56 176" stroke={moodColors.palmBack} strokeWidth="6" strokeLinecap="round" fill="none" />
          <path
            d="M56 176C38 156 14 156 2 168C20 167 36 172 52 180C32 180 12 188 0 202C20 194 36 190 54 184C38 196 28 212 24 228C36 212 46 198 56 184C68 196 76 210 80 226C76 206 68 190 58 180C76 182 94 190 108 202C92 184 74 176 58 176C74 162 94 156 112 162C90 152 70 158 56 176Z"
            fill={moodColors.palmBack}
          />
        </g>

        {/* Pink Foreground Leaning Royal Palm (Left) */}
        <g
          className={liteEffectsMode ? undefined : 'anim-palm-sway'}
          style={{ transformOrigin: '10px 340px', '--palm-dur': '5.4s', animationDirection: 'reverse' } as React.CSSProperties}
          opacity="0.62"
        >
          <path d="M8 340Q20 272 34 218" stroke={moodColors.palmFront} strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path
            d="M34 218C18 202 2 204 -8 216C8 214 20 216 32 222C14 226 0 236 -6 250C10 238 22 232 34 226C24 238 18 252 16 266C26 250 32 238 36 226C48 236 56 248 60 260C56 244 48 232 38 222C54 222 70 228 82 240C68 222 52 216 38 216C52 204 68 200 84 206C64 198 46 204 34 218Z"
            fill={moodColors.palmFront}
          />
        </g>

        {/* Purple Background Palm Cluster (Right) */}
        <g
          className={liteEffectsMode ? undefined : 'anim-palm-sway'}
          style={{ transformOrigin: '368px 340px', '--palm-dur': '6.8s', animationDirection: 'reverse' } as React.CSSProperties}
          opacity="0.56"
        >
          <path d="M376 340Q362 244 340 166" stroke={moodColors.palmBack} strokeWidth="6" strokeLinecap="round" fill="none" />
          <path
            d="M340 166C358 146 384 146 398 160C378 158 360 162 344 172C364 172 386 182 400 198C380 188 362 182 342 176C358 190 368 206 372 224C360 206 350 192 340 176C328 190 320 204 316 220C320 200 328 182 338 172C320 174 302 182 288 196C304 176 322 168 338 168C322 152 302 148 282 154C306 144 326 150 340 166Z"
            fill={moodColors.palmBack}
          />
        </g>

        {/* Pink Foreground Miami Palm (Right) */}
        <g
          className={liteEffectsMode ? undefined : 'anim-palm-sway'}
          style={{ transformOrigin: '390px 340px', '--palm-dur': '5.1s' } as React.CSSProperties}
          opacity="0.62"
        >
          <path d="M392 340Q382 276 364 226" stroke={moodColors.palmFront} strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path
            d="M364 226C380 210 396 212 406 222C390 220 378 224 366 230C384 234 398 242 404 256C388 246 376 240 364 234C374 246 380 258 382 272C372 256 366 244 362 234C350 242 342 254 338 266C342 250 350 238 360 230C344 230 328 236 316 246C330 230 346 224 360 224C346 212 330 208 314 214C334 206 352 212 364 226Z"
            fill={moodColors.palmFront}
          />
        </g>
      </svg>
    </div>
  );
};

/**
 * Theme-specific App Launch Intro animation overlay.
 * Every theme has its own bespoke, compositor-only (transform / opacity / SVG pathLength)
 * launch signature.
 * On cold open (fromOpaque = true), starts solid opacity: 1 from frame 0 and dissolves cleanly
 * into the calculator underneath so the app never flashes calculator -> splash -> calculator.
 */
export const ThemeLaunchSplash: React.FC<{ skin: SkinTheme; fromOpaque?: boolean }> = ({
  skin,
  fromOpaque = true,
}) => {
  const backdropInitial = fromOpaque ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.02 };
  const backdropAnimate = fromOpaque
    ? { opacity: [1, 1, 0], scale: [1, 1, 1.035] }
    : { opacity: [0, 1, 1, 0], scale: [1.02, 1, 1, 1.035] };
  const backdropTransition = fromOpaque
    ? { duration: 0.86, times: [0, 0.62, 1], ease: [0.16, 1, 0.3, 1] as const }
    : { duration: 0.9, times: [0, 0.14, 0.66, 1], ease: [0.16, 1, 0.3, 1] as const };

  if (skin.id === 'vice6') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background:
            'linear-gradient(165deg, #240B47 0%, #5B145C 52%, #16092B 100%)',
        }}
        data-testid="launch-splash-vice6"
      >
        <ViceMiamiOverlay liteEffectsMode={false} />
        {/* Expanding synthwave neon aura ring */}
        <motion.div
          initial={{ scale: 0.55, opacity: 0.9 }}
          animate={{ scale: 1.35, opacity: 0 }}
          transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-44 h-44 rounded-full border-2 border-[#FF46A2]"
        />
        <motion.div
          initial={{ y: 14, scale: 0.88, opacity: 0.15 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex flex-col items-center gap-2.5"
        >
          <ViceLogoArt className="w-28 h-16 drop-shadow-[0_0_24px_rgba(255,70,162,0.6)]" />
          <motion.div
            initial={{ scaleX: 0, opacity: 0.3 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.32, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="h-[2px] w-28 rounded-full"
            style={{ background: 'linear-gradient(90deg, #FFE17D, #FF46A2, #C026D3)' }}
          />
          <span className="font-condensed text-[14px] font-bold tracking-[0.28em] uppercase text-[#FFF5FB]">
            VICE CITY • VI
          </span>
        </motion.div>
      </motion.div>
    );
  }

  if (skin.id === 'reckoning') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, #16442A 0%, #07160E 60%, #020804 100%)',
        }}
        data-testid="launch-splash-reckoning"
      >
        {/* Outer rotating temporal incursion dial */}
        <motion.div
          initial={{ rotate: -95, scale: 0.78, opacity: 0.2 }}
          animate={{ rotate: 0, scale: 1.08, opacity: [0.2, 0.85, 0.35] }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-64 h-64 rounded-full border border-dashed border-[#3CE87A]/45"
        />
        <motion.div
          initial={{ rotate: 65, scale: 0.9, opacity: 0.25 }}
          animate={{ rotate: 0, scale: 1, opacity: 0.65 }}
          transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-48 h-48 rounded-full border border-[#3CE87A]/35"
        />
        <motion.div
          initial={{ scale: 0.86, opacity: 0.25 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex flex-col items-center gap-3"
        >
          <ReckoningMaskArt className="w-24 h-28 drop-shadow-[0_0_24px_rgba(60,232,122,0.5)]" />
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
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, #8F3B18 0%, #3D1508 58%, #1E0802 100%)',
        }}
        data-testid="launch-splash-mirage"
      >
        {/* Arrakis twin-sun solar eclipse corona */}
        <motion.div
          initial={{ scale: 0.68, opacity: 0.25 }}
          animate={{ scale: 1.18, opacity: [0.25, 0.75, 0.25] }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-52 h-52 rounded-full border border-[#38BDF8]/35"
        />
        <motion.div
          initial={{ y: 16, opacity: 0.2, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex flex-col items-center gap-3"
        >
          <MirageSandwormArt className="w-24 h-28 drop-shadow-[0_0_22px_rgba(255,146,46,0.48)]" />
          <motion.div
            initial={{ scaleX: 0.2, opacity: 0.3 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="h-px w-24 bg-[#38BDF8]/70"
          />
          <span className="font-condensed text-[15px] font-bold tracking-[0.28em] uppercase text-[#FFAE5C]">
            ARRAKIS • MIRAGE
          </span>
        </motion.div>
      </motion.div>
    );
  }

  if (skin.isBlueprint || skin.id === 'blueprint') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-[55] overflow-hidden bg-blueprint-grid will-change-[transform,opacity]"
        style={{ backgroundColor: skin.canvasBg }}
        data-testid="launch-splash-blueprint"
      >
        {/* CAD axis construction crosshairs */}
        <motion.div
          initial={{ scaleX: 0.1, opacity: 0.2 }}
          animate={{ scaleX: 1, opacity: 0.45 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-8 h-px bg-white/45"
        />
        <motion.div
          initial={{ scaleY: 0.1, opacity: 0.2 }}
          animate={{ scaleY: 1, opacity: 0.45 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-y-24 w-px bg-white/45"
        />

        <motion.div
          initial={{ scale: 0.84, rotate: -8 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-28 h-28 flex items-center justify-center"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" fill="none">
            <motion.polygon
              points="30,6 70,6 94,30 94,70 70,94 30,94 6,70 6,30"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeDasharray="6 4"
              initial={{ pathLength: 0.15, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 0.92 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
            <circle cx="50" cy="50" r="30" stroke="#FFC72C" strokeOpacity="0.45" strokeWidth="1" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="font-condensed text-[44px] font-bold text-white leading-none">7</span>
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.24, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="w-2.5 h-2.5 rounded-full bg-[#FFC72C] ml-1 -mt-5"
            />
          </div>
        </motion.div>
        <span className="relative z-10 font-condensed text-[14px] font-bold tracking-[0.28em] uppercase text-white">
          BLUEPRINT • SPEC 04
        </span>
      </motion.div>
    );
  }

  if (skin.id === 'marigold') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background: `radial-gradient(circle at 50% 45%, #FFCA4B 0%, ${skin.canvasBg} 72%)`,
        }}
        data-testid="launch-splash-marigold"
      >
        <motion.div
          initial={{ rotate: -40, scale: 0.72, opacity: 0.35 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex items-center justify-center w-28 h-28"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
            {[0, 45, 90, 135].map((deg) => (
              <rect
                key={deg}
                x="35"
                y="12"
                width="30"
                height="76"
                rx="15"
                fill="#1A160E"
                fillOpacity="0.12"
                stroke="#1A160E"
                strokeOpacity="0.28"
                strokeWidth="1.2"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
            <circle cx="50" cy="50" r="22" fill="#D93426" />
          </svg>
          <span className="absolute font-condensed text-[28px] font-bold text-white leading-none">
            =
          </span>
        </motion.div>
        <span
          className="font-condensed text-[14px] font-bold tracking-[0.26em] uppercase"
          style={{ color: skin.ink }}
        >
          MARIGOLD • ESSENTIAL
        </span>
      </motion.div>
    );
  }

  if (skin.id === 'newsprint') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background: `radial-gradient(circle at 50% 45%, #FAF7F0 0%, ${skin.canvasBg} 76%)`,
        }}
        data-testid="launch-splash-newsprint"
      >
        <motion.div
          initial={{ scaleX: 0.25, opacity: 0.35 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="w-56 border-t-2 border-b py-3 flex flex-col items-center gap-1"
          style={{ borderColor: skin.ink }}
        >
          <span
            className="text-[9px] font-bold tracking-[0.3em] uppercase"
            style={{ color: skin.inkMuted }}
          >
            NO. 07 • PRINT EDITION
          </span>
          <motion.div
            initial={{ scale: 1.32, rotate: -10, opacity: 0.2 }}
            animate={{ scale: 1, rotate: -3, opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mt-1 px-4 py-1.5 border-2 rounded-sm font-condensed text-[22px] font-bold tracking-[0.18em] uppercase"
            style={{ borderColor: skin.accent, color: skin.accent }}
          >
            ESSENTIAL CALC
          </motion.div>
        </motion.div>
      </motion.div>
    );
  }

  if (skin.id === 'charcoal') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3.5 z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background: 'radial-gradient(circle at 50% 45%, #232323 0%, #111111 76%)',
        }}
        data-testid="launch-splash-charcoal"
      >
        <motion.div
          initial={{ scale: 0.88, opacity: 0.3 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-24 h-24 rounded-full border flex items-center justify-center shadow-2xl"
          style={{
            backgroundColor: '#1B1B1B',
            borderColor: 'rgba(255,255,255,0.12)',
          }}
        >
          {/* Rotary vernier needle sweeping to amber notch */}
          <motion.div
            initial={{ rotate: -85 }}
            animate={{ rotate: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex items-start justify-center pt-2.5"
          >
            <span className="w-1 h-5 rounded-full bg-[#F5931E]" />
          </motion.div>
          <span className="w-3 h-3 rounded-full bg-[#F5931E] shadow-[0_0_12px_rgba(245,147,30,0.85)]" />
        </motion.div>
        <span className="font-condensed text-[13px] font-bold tracking-[0.3em] uppercase text-[#F2F1ED]">
          CHARCOAL • STUDIO
        </span>
      </motion.div>
    );
  }

  if (skin.id === 'matcha') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background: `radial-gradient(circle at 50% 45%, #EBF2E4 0%, ${skin.canvasBg} 76%)`,
        }}
        data-testid="launch-splash-matcha"
      >
        {/* Expanding zen water ripple rings */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0.7 }}
          animate={{ scale: 1.35, opacity: 0 }}
          transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
          className="absolute w-36 h-36 rounded-full border border-[#4F772D]/45"
        />
        <motion.div
          initial={{ scale: 0.78, rotate: -14 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-22 h-22 rounded-full flex items-center justify-center border"
          style={{
            backgroundColor: '#C8D6BC',
            borderColor: 'rgba(79, 119, 45, 0.35)',
          }}
        >
          <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none">
            <path
              d="M18 44C18 27 31 16 48 16C48 33 37 46 20 46"
              stroke="#4F772D"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M20 44L42 22"
              stroke="#1E2F1A"
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>
        <span
          className="relative z-10 font-condensed text-[14px] font-bold tracking-[0.26em] uppercase"
          style={{ color: skin.ink }}
        >
          MATCHA • CEREMONIAL
        </span>
      </motion.div>
    );
  }

  if (skin.id === 'frost') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background: 'radial-gradient(circle at 50% 45%, #F6FBFF 0%, #DCEAF5 74%)',
        }}
        data-testid="launch-splash-frost"
      >
        <motion.div
          initial={{ rotate: -25, scale: 0.78, opacity: 0.3 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-24 h-24 flex items-center justify-center"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full" fill="none">
            {[0, 60, 120].map((deg) => (
              <motion.line
                key={deg}
                x1="50"
                y1="14"
                x2="50"
                y2="86"
                stroke="#2563EB"
                strokeWidth="3.2"
                strokeLinecap="round"
                transform={`rotate(${deg} 50 50)`}
                initial={{ pathLength: 0.2 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              />
            ))}
            <polygon
              points="50,28 69,39 69,61 50,72 31,61 31,39"
              stroke="#0F2740"
              strokeOpacity="0.35"
              strokeWidth="2"
              fill="#FFFFFF"
              fillOpacity="0.45"
            />
          </svg>
        </motion.div>
        <span
          className="font-condensed text-[14px] font-bold tracking-[0.28em] uppercase"
          style={{ color: skin.ink }}
        >
          FROST • PRISM
        </span>
      </motion.div>
    );
  }

  if (skin.id === 'velvet') {
    return (
      <motion.div
        initial={backdropInitial}
        animate={backdropAnimate}
        exit={{ opacity: 0 }}
        transition={backdropTransition}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-[55] overflow-hidden will-change-[transform,opacity]"
        style={{
          background: 'radial-gradient(circle at 50% 45%, #4A1E37 0%, #240D1A 74%)',
        }}
        data-testid="launch-splash-velvet"
      >
        <motion.div
          initial={{ scale: 0.72, rotate: 28, opacity: 0.35 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-2xl border border-[#F43F5E]/45"
          style={{ background: 'linear-gradient(135deg, #F43F5E 0%, #9F1239 100%)' }}
        >
          <span className="font-condensed text-[32px] font-bold text-white leading-none">
            =
          </span>
        </motion.div>
        <span className="font-condensed text-[14px] font-bold tracking-[0.28em] uppercase text-[#FCE8F2]">
          VELVET • NOIR
        </span>
      </motion.div>
    );
  }

  // Default / Dynamic System Material 3 (`dynaprint` & any custom dynamic seed)
  return (
    <motion.div
      initial={backdropInitial}
      animate={backdropAnimate}
      exit={{ opacity: 0 }}
      transition={backdropTransition}
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 z-[55] overflow-hidden will-change-[transform,opacity]"
      style={{
        background: skin.isDark
          ? `radial-gradient(circle at 50% 45%, ${skin.cardBg} 0%, ${skin.canvasBg} 75%)`
          : `radial-gradient(circle at 50% 45%, ${skin.sheetBg} 0%, ${skin.canvasBg} 75%)`,
      }}
      data-testid={`launch-splash-${skin.id}`}
    >
      {/* Dynamic Material 3 tonal bloom ring */}
      <motion.div
        initial={{ scale: 0.62, opacity: 0.65 }}
        animate={{ scale: 1.32, opacity: 0 }}
        transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
        className="absolute w-32 h-32 rounded-full border-2"
        style={{ borderColor: skin.accent }}
      />
      <motion.div
        initial={{ rotate: -18, scale: 0.82 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-24 h-24 rounded-[28px] flex items-center justify-center shadow-xl border"
        style={{
          backgroundColor: skin.cardBg,
          borderColor: skin.accentSoft,
        }}
      >
        <div className="grid grid-cols-2 gap-1.5">
          {['+', '−', '×'].map((sym) => (
            <span
              key={sym}
              className="w-6 h-6 rounded-lg flex items-center justify-center text-[15px] font-bold leading-none"
              style={{ backgroundColor: skin.cardAltBg, color: skin.ink }}
            >
              {sym}
            </span>
          ))}
          <span
            className="w-6 h-6 rounded-lg flex items-center justify-center text-[15px] font-bold leading-none"
            style={{ backgroundColor: skin.accent, color: skin.accentText }}
          >
            ÷
          </span>
        </div>
      </motion.div>
      <span
        className="relative z-10 font-condensed text-[14px] font-bold tracking-[0.26em] uppercase"
        style={{ color: skin.ink }}
      >
        {skin.name} • ESSENTIAL
      </span>
    </motion.div>
  );
};
