import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, FileCode2, Image as ImageIcon, Share2, X } from 'lucide-react';
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass';
import { SkinTheme } from '../types/calculator';
import {
  AcademicExportPayload,
  buildAcademicSnippets,
  dataUrlToBlob,
  renderSolutionCardDataUrl,
} from '../utils/exportCard';

interface ExportCardModalProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
  payload: AcademicExportPayload;
  onNotify: (msg: string) => void;
}

export const ExportCardModal: React.FC<ExportCardModalProps> = ({
  open,
  onClose,
  skin,
  payload,
  onNotify,
}) => {
  const [tab, setTab] = useState<'image' | 'snippet'>('image');
  const [cardUrl, setCardUrl] = useState<string>('');
  const [copiedKind, setCopiedKind] = useState<string | null>(null);

  const snippets = useMemo(() => buildAcademicSnippets(payload), [payload]);

  useEffect(() => {
    if (!open) return;
    setCopiedKind(null);
    const url = renderSolutionCardDataUrl(payload, skin);
    setCardUrl(url);
  }, [open, payload, skin]);

  const markCopied = (kind: string, toastText: string) => {
    setCopiedKind(kind);
    onNotify(toastText);
    window.setTimeout(() => {
      setCopiedKind((curr) => (curr === kind ? null : curr));
    }, 1800);
  };

  const handleDownloadPng = () => {
    if (!cardUrl) return;
    const anchor = document.createElement('a');
    anchor.href = cardUrl;
    anchor.download = `essentialcalc-${Date.now()}.png`;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    onNotify('DOWNLOADED SOLUTION PNG');
  };

  const handleCopyText = async (text: string, kind: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      markCopied(kind, `COPIED ${label}`);
    } catch {
      onNotify(`${label} READY IN VIEW`);
    }
  };

  const handleCopyImage = async () => {
    if (!cardUrl) return;
    try {
      const blob = dataUrlToBlob(cardUrl);
      if (navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        markCopied('image', 'COPIED CARD IMAGE');
        return;
      }
    } catch {
      // Fallback to downloading PNG cleanly if ClipboardItem is blocked
    }
    handleDownloadPng();
  };

  const handleShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        const blob = cardUrl ? dataUrlToBlob(cardUrl) : null;
        const file = blob ? new File([blob], 'essentialcalc-solution.png', { type: 'image/png' }) : null;
        if (file && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: 'EssentialCalc Solution',
            text: snippets.plainText,
            files: [file],
          });
          return;
        }
        await navigator.share({
          title: 'EssentialCalc Solution',
          text: snippets.plainText,
        });
        return;
      }
    } catch {
      // Fall back to copying snippet
    }
    void handleCopyText(snippets.plainText, 'plain', 'SHARE SNIPPET');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60"
          onClick={onClose}
          data-testid="export-card-modal"
        >
          <motion.div
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-t-[26px] sm:rounded-[26px] overflow-hidden shadow-2xl border will-change-transform"
            style={{
              backgroundColor: skin.cardBg,
              color: skin.ink,
              borderColor: skin.divider,
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-3.5 border-b"
              style={{ borderColor: skin.divider }}
            >
              <div>
                <h2 className="font-condensed text-[18px] font-bold tracking-wider uppercase leading-tight">
                  Export Solution
                </h2>
                <p className="text-[11px]" style={{ color: skin.inkMuted }}>
                  Formatted card image, LaTeX & academic snippet
                </p>
              </div>
              <GlassButton
                size="sm"
                material="clear"
                tint={0.16}
                icon={<X className="w-4 h-4" />}
                onClick={onClose}
                aria-label="Close export dialog"
                className="!size-9"
                style={{ color: skin.inkMuted }}
              />
            </div>

            {/* Segmented Switcher */}
            <div className="px-5 pt-3">
              <GlassButtonGroup
                size="md"
                material="clear"
                tint={skin.isDark ? 0.42 : 0.68}
                optics={{
                  tintColor: skin.isDark ? '#181922' : '#ffffff',
                  borderColor: skin.isDark ? '#ffffff' : '#0f172a',
                  borderAlpha: skin.isDark ? 0.14 : 0.08,
                  mirror: 0,
                  cursorLight: false,
                }}
                aria-label="Export format"
                className="w-full"
              >
                <GlassButtonGroupItem
                  active={tab === 'image'}
                  activeStyle={{
                    backgroundColor: skin.accent,
                    color: skin.accentText,
                  }}
                  onClick={() => setTab('image')}
                  className="flex-1 gap-1.5 font-condensed text-[12px] font-bold tracking-wider uppercase"
                  style={tab !== 'image' ? { color: skin.inkMuted } : undefined}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Card PNG</span>
                </GlassButtonGroupItem>
                <GlassButtonGroupItem
                  active={tab === 'snippet'}
                  activeStyle={{
                    backgroundColor: skin.accent,
                    color: skin.accentText,
                  }}
                  onClick={() => setTab('snippet')}
                  className="flex-1 gap-1.5 font-condensed text-[12px] font-bold tracking-wider uppercase"
                  style={tab !== 'snippet' ? { color: skin.inkMuted } : undefined}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>LaTeX & Snippet</span>
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </div>

            {/* Body */}
            <div className="p-5 space-y-3.5">
              {tab === 'image' ? (
                <>
                  <div
                    className="rounded-xl overflow-hidden border"
                    style={{ borderColor: skin.divider }}
                  >
                    {cardUrl && (
                      <img
                        src={cardUrl}
                        alt="Formatted math solution card preview"
                        className="w-full h-auto block"
                        data-testid="export-card-preview"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <GlassButton
                      size="md"
                      material="tinted"
                      icon={<Download className="w-4 h-4" />}
                      onClick={handleDownloadPng}
                      className="!h-11 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase"
                      style={{
                        backgroundColor: skin.accent,
                        color: skin.accentText,
                      }}
                      data-testid="export-download-png"
                    >
                      Download PNG
                    </GlassButton>

                    <GlassButton
                      size="md"
                      material="clear"
                      tint={0.22}
                      icon={
                        copiedKind === 'image' ? (
                          <Check className="w-4 h-4" style={{ color: skin.accent }} />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )
                      }
                      onClick={() => void handleCopyImage()}
                      className="!h-11 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase"
                      style={{
                        color: skin.ink,
                      }}
                      data-testid="export-copy-image"
                    >
                      Copy Image
                    </GlassButton>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="font-condensed text-[11px] font-bold tracking-wider uppercase"
                        style={{ color: skin.inkMuted }}
                      >
                        LaTeX Equation
                      </span>
                      <GlassButton
                        size="xs"
                        material="clear"
                        tint={0.14}
                        icon={
                          copiedKind === 'latex' ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )
                        }
                        onClick={() => void handleCopyText(snippets.latex, 'latex', 'LATEX')}
                        className="!h-7 !px-2.5 text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: skin.accent }}
                        data-testid="export-copy-latex"
                      >
                        Copy LaTeX
                      </GlassButton>
                    </div>
                    <pre
                      className="p-3 rounded-xl border text-[12px] font-mono-tabular overflow-x-auto whitespace-pre-wrap break-all"
                      style={{
                        borderColor: skin.divider,
                        backgroundColor: skin.canvasBg,
                      }}
                    >
                      {snippets.latex}
                    </pre>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="font-condensed text-[11px] font-bold tracking-wider uppercase"
                        style={{ color: skin.inkMuted }}
                      >
                        Academic Markdown Snippet
                      </span>
                      <GlassButton
                        size="xs"
                        material="clear"
                        tint={0.14}
                        icon={
                          copiedKind === 'markdown' ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )
                        }
                        onClick={() => void handleCopyText(snippets.markdown, 'markdown', 'MARKDOWN')}
                        className="!h-7 !px-2.5 text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: skin.accent }}
                        data-testid="export-copy-markdown"
                      >
                        Copy Markdown
                      </GlassButton>
                    </div>
                    <pre
                      className="p-3 rounded-xl border text-[11.5px] font-mono-tabular overflow-x-auto whitespace-pre-wrap break-all"
                      style={{
                        borderColor: skin.divider,
                        backgroundColor: skin.canvasBg,
                      }}
                    >
                      {snippets.markdown}
                    </pre>
                  </div>
                </div>
              )}

              <GlassButton
                size="md"
                material="clear"
                tint={0.2}
                icon={<Share2 className="w-4 h-4" />}
                onClick={() => void handleShare()}
                className="w-full !h-11 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase"
                style={{
                  color: skin.ink,
                }}
              >
                Share Snippet / Card
              </GlassButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
