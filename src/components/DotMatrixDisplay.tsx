import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { SkinTheme } from '../types/calculator';
import { computeDisplayTiltEffect } from '../logic/themeEffects';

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
  isHeadline?: boolean;
  tiltX?: number;
  tiltY?: number;
  isTilting?: boolean;
}

interface CharSlot {
  ch: string;
  cx: number;
  width: number;
  stableKey: string;
}

const SYMBOL_CHARS = new Set([
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '.', ',', '-', '+', '%', 'e', 'E', 'π', '!', '$', '€', '£', '₹', '৳',
]);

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

function estimateHeadlineWidth(text: string, legacyFont: boolean): number {
  let width = 0;
  for (const ch of text) {
    if (ch === ' ') width += legacyFont ? 24 : 20;
    else if (ch === 'I' || ch === '!' || ch === "'" || ch === '.') width += legacyFont ? 28 : 22;
    else if (ch === 'W' || ch === 'M') width += legacyFont ? 68 : 54;
    else width += legacyFont ? 54 : 43;
  }
  return Math.max(60, width);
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
  isHeadline = false,
  tiltX = 0,
  tiltY = 0,
  isTilting = false,
}) => {
  const rawUid = useId().replace(/:/g, '');
  const patternId = `dot-pat-${rawUid}`;

  const fillColor = colorOverride ?? (isMuted ? skin.inkZero : skin.ink);
  const useHalftone =
    !legacyFont &&
    !skin.isBlueprint &&
    skin.id !== 'charcoal' &&
    skin.id !== 'reckoning' &&
    skin.id !== 'mirage';
  const show3DShadow = !liteEffectsMode && !skin.isBlueprint;
  const fontFamily = legacyFont ? 'var(--font-legacy), sans-serif' : 'var(--font-display), sans-serif';
  const containerH = isHeadline ? Math.round(baseHeight * 0.72) : Math.round(baseHeight * 1.14);

  const isSymbolic = useMemo(
    () => !isHeadline && value.length > 0 && Array.from(value).every((ch) => SYMBOL_CHARS.has(ch)),
    [value, isHeadline],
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
    if (isHeadline) {
      return Math.round(baseHeight * 0.56);
    }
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
  }, [charCount, baseHeight, legacyFont, isHeadline]);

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

  // Fine crisp halftone dot grid matching the perforated Print reference
  const patStep = isHeadline ? 3.4 : legacyFont ? 4.0 : 3.7;
  const patRadius = isHeadline ? 0.76 : legacyFont ? 0.92 : 0.86;

  // Static base 3D extruded shadow offset (interactive parallax shifts via GPU CSS vars)
  const baseShadowDx = isMuted ? 2.4 : isHeadline ? 3.8 : 3.6;
  const baseShadowDy = isMuted ? 3.0 : isHeadline ? 4.6 : 4.4;
  const fallbackTilt =
    tiltX !== 0 || tiltY !== 0 || isTilting
      ? computeDisplayTiltEffect({
          normX: tiltX,
          normY: tiltY,
          isTilting,
          liteEffectsMode,
          baseShadowDx,
          baseShadowDy,
        })
      : null;

  // Rich crisp block shadow color matching the Pop-Art extruded outline look
  const extrudedShadowColor = isMuted
    ? skin.shadowDot
    : skin.isDark
      ? 'rgba(0, 0, 0, 0.72)'
      : skin.ink;
  const extrudedShadowOpacity = isMuted ? 0.62 : skin.isDark ? 0.9 : 0.86;

  // Trigger clean CSS answer impact on '='; regular typing animates only newly entering digits
  const showEvalImpact = !liteEffectsMode && isEvaluated && evaluateTick > 0 && !isMuted;
  const impactKey = showEvalImpact ? `eval-${evaluateTick}` : 'active';
  const impactClass = isHeadline
    ? liteEffectsMode
      ? ''
      : 'anim-headline-pop'
    : showEvalImpact
      ? 'anim-answer-impact'
      : '';

  const fallbackStyle = fallbackTilt
    ? ({
        '--tilt-transform': fallbackTilt.transform,
        '--tilt-shadow-tx': `${fallbackTilt.shadowShiftX}px`,
        '--tilt-shadow-ty': `${fallbackTilt.shadowShiftY}px`,
        '--tilt-bp-tx': `${fallbackTilt.blueprintShiftX}px`,
        '--tilt-bp-ty': `${fallbackTilt.blueprintShiftY}px`,
      } as React.CSSProperties)
    : undefined;

  // Headline SVG mode (e.g. "NOW THAT'S A STORY", "SOURCE CONFIRMED", "THAT'S TOO LONG", "EXTRA! EXTRA!")
  if (isHeadline) {
    const estW = estimateHeadlineWidth(value, legacyFont);
    const hlScale = Math.min(targetHeight / 78, maxWidth / (estW + 18));
    const hlW = estW * hlScale;
    const hlX = (maxWidth - hlW) / 2;
    const hlY = (containerH - 96 * hlScale) / 2;
    const blueprintStroke = colorOverride ?? '#FFFFFF';

    return (
      <div
        className={`relative flex items-center justify-center select-none w-full ${
          liteEffectsMode ? '' : 'tilt-stage-target'
        } ${className}`}
        style={{
          height: containerH,
          ...fallbackStyle,
        }}
        data-testid="detective-headline-display"
      >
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
                  opacity={0.84}
                />
              </pattern>
            </defs>
          )}

          <g
            style={{
              transform: `translate3d(${hlX}px, ${hlY}px, 0) scale(${hlScale})`,
              transformOrigin: '0 0',
            }}
          >
            <g
              key={value}
              className={impactClass}
              style={{ transformOrigin: `${estW / 2}px 44px` }}
            >
              {show3DShadow && (
                <text
                  x={estW / 2 + baseShadowDx}
                  y={baselineY + baseShadowDy}
                  textAnchor="middle"
                  fontFamily={fontFamily}
                  fontWeight={800}
                  fontSize={svgFontSize}
                  letterSpacing={legacyFont ? '-1' : '1.5'}
                  fill={extrudedShadowColor}
                  opacity={extrudedShadowOpacity}
                  className="tilt-shadow-layer"
                >
                  {value}
                </text>
              )}

              <text
                x={estW / 2}
                y={baselineY}
                textAnchor="middle"
                fontFamily={fontFamily}
                fontWeight={800}
                fontSize={svgFontSize}
                letterSpacing={legacyFont ? '-1' : '1.5'}
                fill={
                  skin.isBlueprint
                    ? 'none'
                    : useHalftone
                      ? `url(#${patternId})`
                      : fillColor
                }
                stroke={
                  skin.isBlueprint
                    ? blueprintStroke
                    : show3DShadow
                      ? skin.canvasBg
                      : 'none'
                }
                strokeWidth={skin.isBlueprint ? 1.8 : show3DShadow ? 3.2 : 0}
                strokeLinejoin="round"
                style={{ paintOrder: 'stroke fill' }}
              >
                {value}
              </text>
            </g>
          </g>
        </svg>
      </div>
    );
  }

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
    const wordDx = (baseShadowDx * 0.72).toFixed(1);
    const wordDy = (baseShadowDy * 0.72).toFixed(1);
    const shadowOffset = `${wordDx}px ${wordDy}px 0px`;
    const wordImpactClass = showEvalImpact
      ? 'anim-answer-impact'
      : !liteEffectsMode && replaceTick > 0 && !isMuted
        ? 'anim-digit-pop'
        : '';
    return (
      <div
        className={`flex items-center justify-center select-none overflow-hidden px-2 ${
          shouldWrap ? 'whitespace-normal' : 'whitespace-nowrap'
        } ${liteEffectsMode ? '' : 'tilt-stage-target'} ${className}`}
        style={{
          minHeight: containerH,
          maxWidth: maxWidth + 24,
          ...fallbackStyle,
        }}
      >
        <span
          key={showEvalImpact ? `eval-${evaluateTick}` : `word-${replaceTick}`}
          className={`tabular-nums font-bold tracking-tight leading-tight inline-block text-center break-words ${wordImpactClass}`}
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
  const replacePrefix = !showEvalImpact && replaceTick > 0 && !isMuted ? `r${replaceTick}-` : '';

  return (
    <div
      className={`relative flex items-center justify-center select-none w-full ${
        liteEffectsMode ? '' : 'tilt-stage-target'
      } ${className}`}
      style={{
        height: containerH,
        ...fallbackStyle,
      }}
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
                opacity={isMuted ? 0.72 : 0.86}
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
              ? 'transform 60ms linear'
              : 'transform 105ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Result impact wrapper */}
          <g
            key={impactKey}
            className={impactClass}
            style={{
              transformOrigin: `${totalWidth / 2}px ${baselineY - glyphVisualH / 2}px`,
            }}
          >
            {slots.map((slot) => (
              <g
                key={`${legacyFont ? 'L' : 'C'}-${replacePrefix}${slot.stableKey}`}
                style={{
                  transform: `translate3d(${slot.cx}px, 0, 0)`,
                  transition: liteEffectsMode
                    ? 'transform 60ms linear'
                    : 'transform 105ms cubic-bezier(0.22, 1, 0.36, 1)',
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
                      x={2.4}
                      y={baselineY + 3.0}
                      textAnchor="middle"
                      fontFamily={fontFamily}
                      fontWeight={700}
                      fontSize={svgFontSize}
                      fill="none"
                      stroke="rgba(4, 15, 48, 0.35)"
                      strokeWidth={1.6}
                      className="tilt-blueprint-layer"
                    >
                      {slot.ch}
                    </text>
                  )}

                  {/* Solid / Crisp Extruded 3D Cast Block Shadow */}
                  {show3DShadow && (
                    <text
                      x={baseShadowDx}
                      y={baselineY + baseShadowDy}
                      textAnchor="middle"
                      fontFamily={fontFamily}
                      fontWeight={700}
                      fontSize={svgFontSize}
                      fill={extrudedShadowColor}
                      opacity={extrudedShadowOpacity}
                      className="tilt-shadow-layer"
                    >
                      {slot.ch}
                    </text>
                  )}

                  {/* Foreground Numeral Glyph with thin canvasBg rim separating face from 3D extrusion */}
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
                    stroke={
                      skin.isBlueprint
                        ? blueprintStroke
                        : show3DShadow
                          ? skin.canvasBg
                          : 'none'
                    }
                    strokeWidth={
                      skin.isBlueprint
                        ? isMuted
                          ? 1.45
                          : 1.7
                        : show3DShadow
                          ? isMuted
                            ? 2.1
                            : 3.1
                          : 0
                    }
                    strokeLinejoin="round"
                    style={{ paintOrder: 'stroke fill' }}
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
