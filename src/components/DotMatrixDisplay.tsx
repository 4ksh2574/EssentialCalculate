import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { SkinTheme } from '../types/calculator';

interface DotMatrixDisplayProps {
  value: string;
  skin: SkinTheme;
  legacyFont: boolean;
  liteEffectsMode: boolean;
  isMuted?: boolean;
  colorOverride?: string;
  baseHeight?: number;
  maxWidth?: number;
  className?: string;
  evaluateTick?: number;
  clearTick?: number;
  replaceTick?: number;
  isEvaluated?: boolean;
}

interface CharSlot {
  ch: string;
  cx: number;
  width: number;
  stableKey: string;
}

const SYMBOL_CHARS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', ',', '-', '+', '%', 'e', 'E', 'π', '!', '$', '€', '£', '₹', '৳']);

function getCharAdvance(ch: string, legacyFont: boolean): number {
  if (legacyFont) {
    if (ch === '1') return 45;
    if (ch === ',' || ch === '.') return 28;
    if (ch === '!') return 30;
    if (ch === '-') return 42;
    if (ch === '+') return 52;
    if (ch === '%') return 78;
    if (ch === 'e' || ch === 'E') return 55;
    if (ch === 'π') return 58;
    if (ch >= '0' && ch <= '9') return 58;
    return 60;
  }
  // Barlow Condensed
  if (ch === '1') return 35;
  if (ch === ',' || ch === '.') return 23;
  if (ch === '!') return 26;
  if (ch === '-') return 34;
  if (ch === '+') return 44;
  if (ch === '%') return 62;
  if (ch === 'e' || ch === 'E') return 44;
  if (ch === 'π') return 48;
  if (ch >= '0' && ch <= '9') return 46;
  return 48;
}

function buildCharSlots(value: string, legacyFont: boolean): { slots: CharSlot[]; totalWidth: number } {
  const chars = Array.from(value);
  let cursor = 0;
  let digitIdx = 0;
  const slots: CharSlot[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const w = getCharAdvance(ch, legacyFont);
    let stableKey: string;
    if (i === 0 && ch === '-') {
      stableKey = 'sign-neg';
    } else if (ch === ',') {
      const remainingNonCommas = chars.slice(i + 1).filter((c) => c !== ',').length;
      stableKey = `comma-${remainingNonCommas}`;
    } else {
      stableKey = `char-${digitIdx}`;
      digitIdx += 1;
    }

    slots.push({
      ch,
      cx: cursor + w / 2,
      width: w,
      stableKey,
    });
    cursor += w;
  }

  return { slots, totalWidth: Math.max(1, cursor) };
}

export const DotMatrixDisplay: React.FC<DotMatrixDisplayProps> = React.memo(({
  value,
  skin,
  legacyFont,
  liteEffectsMode,
  isMuted = false,
  colorOverride,
  baseHeight = 134,
  maxWidth = 340,
  className = '',
  evaluateTick = 0,
  clearTick = 0,
  replaceTick = 0,
  isEvaluated = false,
}) => {
  const rawUid = useId().replace(/:/g, '');
  const patternId = `dot-pat-${rawUid}`;

  const fillColor = colorOverride ?? (isMuted ? skin.inkZero : skin.ink);
  const useHalftone =
    !skin.isBlueprint &&
    skin.id !== 'charcoal' &&
    skin.id !== 'reckoning' &&
    skin.id !== 'mirage';
  const show3DShadow = !liteEffectsMode && !skin.isBlueprint;
  const fontFamily = legacyFont ? 'var(--font-legacy), sans-serif' : 'var(--font-display), sans-serif';
  const containerH = Math.round(baseHeight * 1.14);

  const isSymbolic = useMemo(
    () => value.length > 0 && Array.from(value).every((ch) => SYMBOL_CHARS.has(ch)),
    [value],
  );

  // Track last active display for upward clear swoosh without blocking typing
  const lastDisplayRef = useRef<{ value: string; legacyFont: boolean }>({ value, legacyFont });
  const prevClearRef = useRef(clearTick);
  const [swooshGhost, setSwooshGhost] = useState<{ key: number; text: string; legacyFont: boolean } | null>(null);

  useEffect(() => {
    if (clearTick !== prevClearRef.current) {
      prevClearRef.current = clearTick;
      if (!liteEffectsMode && clearTick > 0 && lastDisplayRef.current.value !== '0') {
        setSwooshGhost({
          key: clearTick,
          text: lastDisplayRef.current.value,
          legacyFont: lastDisplayRef.current.legacyFont,
        });
        const t = window.setTimeout(() => setSwooshGhost(null), 210);
        return () => window.clearTimeout(t);
      }
    }
  }, [clearTick, liteEffectsMode]);

  useEffect(() => {
    lastDisplayRef.current = { value, legacyFont };
  }, [value, legacyFont]);

  const charCount = value.length;
  const targetHeight = useMemo(() => {
    if (legacyFont) {
      if (charCount <= 4) return Math.round(baseHeight * 0.94);
      if (charCount <= 6) return Math.round(baseHeight * 0.8);
      if (charCount <= 9) return Math.round(baseHeight * 0.64);
      if (charCount <= 12) return Math.round(baseHeight * 0.5);
      if (charCount <= 16) return Math.round(baseHeight * 0.38);
      return Math.round(baseHeight * 0.3);
    }
    if (charCount <= 5) return Math.round(baseHeight * 1.04);
    if (charCount <= 8) return Math.round(baseHeight * 0.88);
    if (charCount <= 11) return Math.round(baseHeight * 0.72);
    if (charCount <= 15) return Math.round(baseHeight * 0.55);
    return Math.round(baseHeight * 0.42);
  }, [charCount, baseHeight, legacyFont]);

  // SVG internal coordinate system at fixed fontSize = 100
  const svgFontSize = 100;
  const glyphVisualH = legacyFont ? 76 : 82;
  const baselineY = 82;

  const { slots, totalWidth } = useMemo(
    () => (isSymbolic ? buildCharSlots(value, legacyFont) : { slots: [], totalWidth: maxWidth }),
    [value, legacyFont, isSymbolic, maxWidth],
  );

  const scale = useMemo(() => {
    if (!isSymbolic) return 1;
    const scaleByH = targetHeight / glyphVisualH;
    const scaleByW = maxWidth / (totalWidth + 14);
    return Math.min(scaleByH, scaleByW);
  }, [isSymbolic, targetHeight, glyphVisualH, maxWidth, totalWidth]);

  const centeredX = (maxWidth - totalWidth * scale) / 2;
  const centeredY = (containerH - 100 * scale) / 2;

  // Fine crisp halftone dot grid matching the perforated Newsprint reference
  const patStep = legacyFont ? 4.0 : 3.85;
  const patRadius = legacyFont ? 0.92 : 0.88;
  const shadowDx = isMuted ? 3.2 : legacyFont ? 4.6 : 4.2;
  const shadowDy = isMuted ? 4.0 : legacyFont ? 5.6 : 5.0;

  // Trigger clean CSS answer impact on '=' and fresh pop on replace
  const showEvalImpact = !liteEffectsMode && isEvaluated && evaluateTick > 0 && !isMuted;
  const impactKey = showEvalImpact ? `eval-${evaluateTick}` : `input-${replaceTick}`;
  const impactClass = showEvalImpact
    ? 'anim-answer-impact'
    : !liteEffectsMode && replaceTick > 0 && !isMuted
      ? 'anim-digit-pop'
      : '';

  if (!isSymbolic) {
    const effectiveChars = Math.max(1, Math.min(charCount, 18));
    const wordSize = Math.max(
      20,
      Math.min(
        Math.round(targetHeight * 0.82),
        Math.floor(maxWidth / (effectiveChars * 0.52)),
      ),
    );
    const shouldWrap = charCount > 18;
    const shadowOffset = wordSize < 42 ? '2px 2.5px 0px' : '3px 4px 0px';
    return (
      <div
        className={`flex items-center justify-center select-none overflow-hidden px-2 ${
          shouldWrap ? 'whitespace-normal' : 'whitespace-nowrap'
        } ${className}`}
        style={{ minHeight: containerH, maxWidth: maxWidth + 24 }}
      >
        <span
          key={impactKey}
          className={`tabular-nums font-bold tracking-tight leading-tight inline-block text-center break-words ${impactClass}`}
          style={{
            fontFamily,
            fontSize: `${wordSize}px`,
            color: skin.isBlueprint ? 'transparent' : fillColor,
            WebkitTextStroke: skin.isBlueprint
              ? `${wordSize < 42 ? 1.3 : 1.8}px ${colorOverride ?? (isMuted ? 'rgba(255,255,255,0.4)' : '#FFFFFF')}`
              : undefined,
            textShadow: show3DShadow && !isMuted ? `${shadowOffset} ${skin.shadowDot}` : undefined,
          }}
        >
          {value}
        </span>
      </div>
    );
  }

  const blueprintStroke = colorOverride ?? (isMuted ? 'rgba(255,255,255,0.44)' : '#FFFFFF');

  return (
    <div
      className={`relative flex items-center justify-center select-none w-full ${className}`}
      style={{ height: containerH }}
    >
      {/* Outgoing upward clear swoosh ghost */}
      {swooshGhost && (
        <div
          key={`ghost-${swooshGhost.key}`}
          className="pointer-events-none absolute inset-0 flex items-center justify-center anim-clear-swoosh"
          aria-hidden="true"
        >
          <span
            className="font-bold leading-none tabular-nums"
            style={{
              fontFamily: swooshGhost.legacyFont ? 'var(--font-legacy), sans-serif' : 'var(--font-display), sans-serif',
              fontSize: `${Math.min(82, Math.round(baseHeight * 0.78))}px`,
              color: skin.ink,
              opacity: 0.55,
            }}
          >
            {swooshGhost.text}
          </span>
        </div>
      )}

      <svg
        width={maxWidth}
        height={containerH}
        viewBox={`0 0 ${maxWidth} ${containerH}`}
        className="overflow-visible max-w-full"
        aria-label={value}
        role="img"
      >
        {useHalftone && (
          <defs>
            <pattern
              id={patternId}
              width={patStep}
              height={patStep}
              patternUnits="userSpaceOnUse"
            >
              <rect width={patStep} height={patStep} fill={fillColor} />
              <circle
                cx={patStep / 2}
                cy={patStep / 2}
                r={patRadius}
                fill={skin.canvasBg}
                opacity={isMuted ? 0.72 : 0.88}
              />
            </pattern>
          </defs>
        )}

        {/* Smooth GPU-composited centering + auto-scale transform */}
        <g
          style={{
            transform: `translate3d(${centeredX}px, ${centeredY}px, 0) scale(${scale})`,
            transformOrigin: '0 0',
            transition: liteEffectsMode
              ? 'transform 70ms linear'
              : 'transform 115ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Result impact / replace wrapper */}
          <g
            key={impactKey}
            className={impactClass}
            style={{
              transformOrigin: `${totalWidth / 2}px ${baselineY - glyphVisualH / 2}px`,
            }}
          >
            {slots.map((slot) => (
              <g
                key={`${legacyFont ? 'L' : 'C'}-${slot.stableKey}`}
                style={{
                  transform: `translate3d(${slot.cx}px, 0, 0)`,
                  transition: liteEffectsMode
                    ? 'transform 70ms linear'
                    : 'transform 115ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <g
                  className={liteEffectsMode || isMuted ? undefined : 'anim-digit-pop'}
                  style={{
                    transformOrigin: `0px ${baselineY - glyphVisualH / 2}px`,
                  }}
                >
                  {/* Blueprint Wireframe Shadow */}
                  {skin.isBlueprint && !liteEffectsMode && (
                    <text
                      x={2.6}
                      y={baselineY + 3.2}
                      textAnchor="middle"
                      fontFamily={fontFamily}
                      fontWeight={700}
                      fontSize={svgFontSize}
                      fill="none"
                      stroke="rgba(4, 15, 48, 0.35)"
                      strokeWidth={1.6}
                    >
                      {slot.ch}
                    </text>
                  )}

                  {/* Solid / Halftone Offset Cast Shadow */}
                  {show3DShadow && (
                    <text
                      x={shadowDx}
                      y={baselineY + shadowDy}
                      textAnchor="middle"
                      fontFamily={fontFamily}
                      fontWeight={700}
                      fontSize={svgFontSize}
                      fill={skin.shadowDot}
                      opacity={isMuted ? 0.55 : 1}
                    >
                      {slot.ch}
                    </text>
                  )}

                  {/* Foreground Numeral Glyph */}
                  <text
                    x={0}
                    y={baselineY}
                    textAnchor="middle"
                    fontFamily={fontFamily}
                    fontWeight={700}
                    fontSize={svgFontSize}
                    fill={
                      skin.isBlueprint
                        ? 'none'
                        : useHalftone
                          ? `url(#${patternId})`
                          : fillColor
                    }
                    stroke={skin.isBlueprint ? blueprintStroke : 'none'}
                    strokeWidth={skin.isBlueprint ? (isMuted ? 1.45 : 1.7) : 0}
                  >
                    {slot.ch}
                  </text>
                </g>
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
});

DotMatrixDisplay.displayName = 'DotMatrixDisplay';
