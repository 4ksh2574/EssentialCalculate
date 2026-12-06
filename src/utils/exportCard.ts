import { AngleUnit, SkinTheme } from '../types/calculator';
import { FractionRepresentation } from '../logic/fractions';
import { expressionToLatex } from '../logic/latex';

export interface AcademicExportPayload {
  expression: string;
  result: string;
  fraction: FractionRepresentation | null;
  solvedAnswers: string[];
  angleUnit: AngleUnit;
}

export interface AcademicSnippets {
  plainText: string;
  markdown: string;
  latex: string;
}

export function buildAcademicSnippets(payload: AcademicExportPayload): AcademicSnippets {
  const expr = payload.expression.trim() || payload.result;
  const fracSuffix = payload.fraction ? ` (${payload.fraction.formatted})` : '';
  const resultLine = `${payload.result}${fracSuffix}`;

  const latexExpr = expressionToLatex(expr);
  const latexResult = payload.fraction
    ? `${payload.result} = \\frac{${payload.fraction.num}}{${payload.fraction.den}}`
    : payload.result;

  const latex = payload.solvedAnswers.length > 1
    ? `$$${latexExpr} \\implies ${payload.solvedAnswers.join(',\\; ')}$$`
    : expr.includes('=')
      ? `$$${latexExpr} \\implies ${latexResult}$$`
      : `$$${latexExpr} = ${latexResult}$$`;

  const plainText =
    payload.solvedAnswers.length > 1
      ? `${expr}\n=> ${payload.solvedAnswers.join(' | ')} [${payload.angleUnit}]`
      : `${expr} = ${resultLine} [${payload.angleUnit}]`;

  const markdown = [
    `**EssentialCalc Solution** (${payload.angleUnit})`,
    '',
    '```math',
    `${expr} = ${resultLine}`,
    '```',
    ...(payload.solvedAnswers.length > 1
      ? ['', `Solutions: ${payload.solvedAnswers.map((s) => `\`${s}\``).join(', ')}`]
      : []),
    '',
    `LaTeX: \`${latex}\``,
  ].join('\n');

  return { plainText, markdown, latex };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/(\s+)/);
  const lines: string[] = [];
  let current = '';

  for (const part of words) {
    const candidate = current + part;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (current.trim().length > 0) {
      lines.push(current.trim());
      current = part.trimStart();
      if (lines.length >= maxLines) break;
    } else {
      // Single long token without spaces: hard truncate safely
      let chunk = '';
      for (const ch of part) {
        if (ctx.measureText(chunk + ch).width > maxWidth) {
          lines.push(chunk);
          chunk = ch;
          if (lines.length >= maxLines) break;
        } else {
          chunk += ch;
        }
      }
      current = chunk;
    }
    if (lines.length >= maxLines) break;
  }

  if (current.trim() && lines.length < maxLines) {
    lines.push(current.trim());
  }

  if (lines.length === maxLines && words.join('').length > lines.join('').length + 3) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1)}…` : last;
  }
  return lines.length > 0 ? lines : [text];
}

/**
 * Generates a high-resolution PNG card of the current math expression & result
 * styled with the active EssentialCalc skin.
 */
export function renderSolutionCardDataUrl(
  payload: AcademicExportPayload,
  skin: SkinTheme,
): string {
  const width = 960;
  const height = 560;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(scale, scale);

  // Outer studio/theme backdrop
  ctx.fillStyle = skin.canvasBg;
  ctx.fillRect(0, 0, width, height);

  // Subtle blueprint grid if blueprint theme
  if (skin.isBlueprint) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // Main editorial card frame
  const pad = 36;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = skin.cardBg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = skin.divider;
  ctx.stroke();

  // Top Header Row: Branding & Angle Unit Tag
  ctx.fillStyle = skin.accent;
  ctx.font = '700 15px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('ESSENTIALCALC  •  MATH SOLUTION', cardX + 36, cardY + 42);

  // Angle pill on top right
  const badgeText = payload.angleUnit;
  const badgeW = 68;
  const badgeH = 28;
  const badgeX = cardX + cardW - 36 - badgeW;
  const badgeY = cardY + 28;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 14);
  ctx.fillStyle = skin.accentSoft;
  ctx.fill();
  ctx.strokeStyle = skin.accent;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = skin.accent;
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);
  ctx.textAlign = 'left';

  // Top Divider
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 72);
  ctx.lineTo(cardX + cardW - 36, cardY + 72);
  ctx.strokeStyle = skin.divider;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Expression Section
  const expr = payload.expression.trim() || payload.result;
  ctx.fillStyle = skin.inkMuted;
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EXPRESSION', cardX + 36, cardY + 104);

  ctx.fillStyle = skin.ink;
  ctx.font = '600 28px "JetBrains Mono", monospace';
  const exprLines = wrapLines(ctx, expr, cardW - 72, 3);
  exprLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + 36, cardY + 144 + idx * 38);
  });

  // Result Section
  const resultSectionY = cardY + 278;
  ctx.fillStyle = skin.inkMuted;
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('RESULT', cardX + 36, resultSectionY);

  // Dynamic font size so long answers never clip
  const mainResult = payload.result || '0';
  let resultFontSize = 68;
  while (resultFontSize > 30) {
    ctx.font = `700 ${resultFontSize}px "Barlow Condensed", "Plus Jakarta Sans", sans-serif`;
    if (ctx.measureText(mainResult).width <= cardW - 72) break;
    resultFontSize -= 4;
  }
  ctx.fillStyle = skin.ink;
  ctx.fillText(mainResult, cardX + 36, resultSectionY + 48);

  // Dual Fraction / Multi-root Readout
  if (payload.fraction) {
    ctx.fillStyle = skin.accent;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(`= ${payload.fraction.formatted}   (exact rational)`, cardX + 36, resultSectionY + 102);
  } else if (payload.solvedAnswers.length > 1) {
    ctx.fillStyle = skin.accent;
    ctx.font = '600 20px "JetBrains Mono", monospace';
    const rootLine = wrapLines(ctx, payload.solvedAnswers.join('   •   '), cardW - 72, 1)[0];
    ctx.fillText(rootLine, cardX + 36, resultSectionY + 102);
  }

  // Bottom Divider & Footer Metadata
  const footerY = cardY + cardH - 46;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, footerY - 22);
  ctx.lineTo(cardX + cardW - 36, footerY - 22);
  ctx.strokeStyle = skin.divider;
  ctx.lineWidth = 1;
  ctx.stroke();

  const snippets = buildAcademicSnippets(payload);
  ctx.fillStyle = skin.inkMuted;
  ctx.font = '500 14px "JetBrains Mono", monospace';
  const latexFooter = wrapLines(ctx, snippets.latex, cardW - 240, 1)[0];
  ctx.fillText(latexFooter, cardX + 36, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = skin.inkMuted;
  ctx.font = '700 13px "Barlow Condensed", sans-serif';
  ctx.fillText('essential.oneapp.dev', cardX + cardW - 36, footerY);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
  const binary = atob(parts[1] || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}
