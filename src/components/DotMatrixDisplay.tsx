import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SkinTheme } from '../types/calculator';

// Exact 7x12 (or narrower for punctuation/1) dot-matrix bitmap definitions
// '#' = dot, '.' = empty
const GLYPHS: Record<string, string[]> = {
  '0': [
    '..###..',
    '.#####.',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '.#####.',
    '..###..',
  ],
  '1': [
    '..###',
    '.####',
    '##.##',
    '...##',
    '...##',
    '...##',
    '...##',
    '...##',
    '...##',
    '...##',
    '...##',
    '...##',
  ],
  '2': [
    '.#####.',
    '#######',
    '##...##',
    '.....##',
    '....##.',
    '...##..',
    '..##...',
    '.##....',
    '##.....',
    '##.....',
    '#######',
    '#######',
  ],
  '3': [
    '.#####.',
    '#######',
    '##...##',
    '.....##',
    '....##.',
    '..####.',
    '..####.',
    '....##.',
    '.....##',
    '##...##',
    '#######',
    '.#####.',
  ],
  '4': [
    '....##.',
    '...###.',
    '..####.',
    '.##.##.',
    '##..##.',
    '##..##.',
    '##..##.',
    '#######',
    '#######',
    '....##.',
    '....##.',
    '....##.',
  ],
  '5': [
    '#######',
    '#######',
    '##.....',
    '##.....',
    '######.',
    '#######',
    '.....##',
    '.....##',
    '.....##',
    '##...##',
    '#######',
    '.#####.',
  ],
  '6': [
    '..####.',
    '.######',
    '##.....',
    '##.....',
    '######.',
    '#######',
    '##...##',
    '##...##',
    '##...##',
    '##...##',
    '#######',
    '.#####.',
  ],
  '7': [
    '#######',
    '#######',
    '.....##',
    '....##.',
    '....##.',
    '...##..',
    '...##..',
    '..##...',
    '..##...',
    '.##....',
    '.##....',
    '.##....',
  ],
  '8': [
    '.#####.',
    '#######',
    '##...##',
    '##...##',
    '.#####.',
    '..###..',
    '.#####.',
    '##...##',
    '##...##',
    '##...##',
    '#######',
    '.#####.',
  ],
  '9': [
    '.#####.',
    '#######',
    '##...##',
    '##...##',
    '##...##',
    '#######',
    '.######',
    '.....##',
    '.....##',
    '....##.',
    '.#####.',
    '.####..',
  ],
  '.': [
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '##.',
    '##.',
  ],
  ',': [
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '...',
    '.##',
    '.##',
    '##.',
  ],
  '-': [
    '.....',
    '.....',
    '.....',
    '.....',
    '.....',
    '#####',
    '#####',
    '.....',
    '.....',
    '.....',
    '.....',
    '.....',
  ],
  '+': [
    '.....',
    '.....',
    '..#..',
    '..#..',
    '..#..',
    '#####',
    '..#..',
    '..#..',
    '..#..',
    '.....',
    '.....',
    '.....',
  ],
  '%': [
    '.##...#',
    '####.##',
    '##.#.#.',
    '.##.##.',
    '....#..',
    '...#...',
    '..#....',
    '.##.##.',
    '.#.#.##',
    '##.####',
    '#...##.',
    '.......',
  ],
  e: [
    '......',
    '......',
    '......',
    '.####.',
    '######',
    '##..##',
    '######',
    '##....',
    '##..##',
    '.####.',
    '......',
    '......',
  ],
  E: [
    '#####',
    '#####',
    '##...',
    '##...',
    '####.',
    '####.',
    '##...',
    '##...',
    '##...',
    '##...',
    '#####',
    '#####',
  ],
  π: [
    '.......',
    '.......',
    '#######',
    '#######',
    '.##.##.',
    '.##.##.',
    '.##.##.',
    '.##.##.',
    '.##.##.',
    '.##.##.',
    '.##..##',
    '.......',
  ],
  '!': [
    '##',
    '##',
    '##',
    '##',
    '##',
    '##',
    '##',
    '##',
    '..',
    '..',
    '##',
    '##',
  ],
  '৳': [
    '.##....',
    '.####..',
    '..##...',
    '..##.##',
    '#######',
    '..##...',
    '..##.##',
    '..##.##',
    '..##.##',
    '..##.##',
    '..#####',
    '...###.',
  ],
  $: [
    '...#...',
    '.#####.',
    '##.#.##',
    '##.#...',
    '.####..',
    '..####.',
    '...#.##',
    '##.#.##',
    '.#####.',
    '...#...',
    '.......',
    '.......',
  ],
  '€': [
    '..####.',
    '.##..##',
    '##.....',
    '#####..',
    '##.....',
    '#####..',
    '##.....',
    '.##..##',
    '..####.',
    '.......',
    '.......',
    '.......',
  ],
  '£': [
    '..####.',
    '.##..##',
    '.##....',
    '####...',
    '.##....',
    '.##....',
    '.##....',
    '#######',
    '#######',
    '.......',
    '.......',
    '.......',
  ],
  '₹': [
    '######',
    '######',
    '...##.',
    '######',
    '...##.',
    '.####.',
    '##....',
    '.##...',
    '..##..',
    '...##.',
    '....##',
    '......',
  ],
};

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
}

export const DotMatrixDisplay: React.FC<DotMatrixDisplayProps> = ({
  value,
  skin,
  legacyFont,
  liteEffectsMode,
  isMuted = false,
  colorOverride,
  baseHeight = 112,
  maxWidth = 340,
  className = '',
}) => {
  const fillColor = colorOverride ?? (isMuted ? skin.inkZero : skin.ink);
  const show3DShadow = !liteEffectsMode && !isMuted && !skin.isBlueprint;

  // Check if all characters have dot-matrix glyphs
  const allHaveGlyphs = useMemo(
    () => Array.from(value).every((ch) => Boolean(GLYPHS[ch])),
    [value],
  );

  // Compute responsive height so long strings stay single-line
  const charCount = value.length;
  const targetHeight = useMemo(() => {
    if (charCount <= 4) return baseHeight;
    if (charCount <= 6) return Math.round(baseHeight * 0.82);
    if (charCount <= 9) return Math.round(baseHeight * 0.62);
    if (charCount <= 12) return Math.round(baseHeight * 0.45);
    if (charCount <= 16) return Math.round(baseHeight * 0.34);
    return Math.round(baseHeight * 0.27);
  }, [charCount, baseHeight]);

  // If Blueprint or Legacy Font is OFF or contains non-glyph text like "Error", render crisp typographic/blueprint display
  if (!legacyFont || skin.isBlueprint || !allHaveGlyphs) {
    const fontSize = Math.round(targetHeight * 1.02);
    const isBlueprint = skin.isBlueprint;
    return (
      <div
        className={`flex items-center justify-center select-none overflow-hidden whitespace-nowrap ${className}`}
        style={{ minHeight: baseHeight }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={liteEffectsMode ? { opacity: 0.7 } : { scale: 0.94, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: liteEffectsMode ? 0.08 : 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="tabular-nums font-bold tracking-tight leading-none inline-block text-center"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: `${Math.min(fontSize, Math.floor((maxWidth / Math.max(1, charCount * 0.62))))}px`,
              color: isBlueprint ? 'transparent' : fillColor,
              WebkitTextStroke: isBlueprint
                ? `2px ${colorOverride ?? (isMuted ? 'rgba(255,255,255,0.4)' : '#FFFFFF')}`
                : undefined,
              textShadow: show3DShadow
                ? `4px 5px 0px ${skin.shadowDot}`
                : undefined,
            }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>
    );
  }

  // Render true dot-matrix SVG
  const dotPitch = 10; // grid units per cell
  const dotRadius = 4.2;
  const charGap = 13; // horizontal gap between glyphs in SVG units

  let cursorX = 0;
  const glyphsLayout: { ch: string; x: number; rows: string[] }[] = [];
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    const rows = GLYPHS[ch];
    const cols = rows[0].length;
    glyphsLayout.push({ ch, x: cursorX, rows });
    cursorX += cols * dotPitch + (i < value.length - 1 ? charGap : 0);
  }

  const totalUnitsW = Math.max(1, cursorX);
  const totalUnitsH = 12 * dotPitch;

  // Scale to fit both targetHeight and maxWidth
  const scaleByH = targetHeight / totalUnitsH;
  const scaleByW = maxWidth / totalUnitsW;
  const scale = Math.min(scaleByH, scaleByW);

  const pixelW = Math.max(16, totalUnitsW * scale);
  const pixelH = Math.max(18, totalUnitsH * scale);

  const shadowOffsetX = show3DShadow ? 5.5 : 0;
  const shadowOffsetY = show3DShadow ? 7 : 0;

  return (
    <div
      className={`flex items-center justify-center select-none ${className}`}
      style={{ minHeight: baseHeight }}
    >
      <motion.svg
        width={pixelW}
        height={pixelH}
        viewBox={`-2 -2 ${totalUnitsW + 10} ${totalUnitsH + 12}`}
        className="overflow-visible"
        initial={liteEffectsMode ? false : { scale: 0.97 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
        aria-label={value}
        role="img"
      >
        {/* 3D stepped shadow layer when Lite Effects Mode is OFF */}
        {show3DShadow && (
          <g fill={skin.shadowDot}>
            {glyphsLayout.map((g, gi) =>
              g.rows.map((row, ry) =>
                Array.from(row).map((cell, cx) =>
                  cell === '#' ? (
                    <circle
                      key={`s-${gi}-${ry}-${cx}`}
                      cx={g.x + cx * dotPitch + dotPitch / 2 + shadowOffsetX}
                      cy={ry * dotPitch + dotPitch / 2 + shadowOffsetY}
                      r={dotRadius}
                    />
                  ) : null,
                ),
              ),
            )}
          </g>
        )}

        {/* Foreground crisp dot-matrix dots */}
        <g fill={fillColor}>
          {glyphsLayout.map((g, gi) =>
            g.rows.map((row, ry) =>
              Array.from(row).map((cell, cx) =>
                cell === '#' ? (
                  <circle
                    key={`f-${gi}-${ry}-${cx}`}
                    cx={g.x + cx * dotPitch + dotPitch / 2}
                    cy={ry * dotPitch + dotPitch / 2}
                    r={dotRadius}
                  />
                ) : null,
              ),
            ),
          )}
        </g>
      </motion.svg>
    </div>
  );
};
