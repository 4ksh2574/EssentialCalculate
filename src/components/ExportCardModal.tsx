import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Download, FileCode2, Image as ImageIcon, Share2, X } from 'lucide-react';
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
              <button
                type="button"
                onClick={onClose}
                aria-label="Close export dialog"
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                style={{ color: skin.inkMuted }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Segmented Switcher */}
            <div className="px-5 pt-3">
              <div
                className="grid grid-cols-2 p-1 rounded-xl border"
                style={{ borderColor: skin.divider, backgroundColor: skin.canvasBg }}
              >
                <button
                  type="button"
                  onClick={() => setTab('image')}
                  className="py-2 rounded-lg font-condensed text-[12px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: tab === 'image' ? skin.accent : 'transparent',
                    color: tab === 'image' ? skin.accentText : skin.inkMuted,
                  }}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Card PNG
                </button>
                <button
                  type="button"
                  onClick={() => setTab('snippet')}
                  className="py-2 rounded-lg font-condensed text-[12px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: tab === 'snippet' ? skin.accent : 'transparent',
                    color: tab === 'snippet' ? skin.accentText : skin.inkMuted,
                  }}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  LaTeX & Snippet
                </button>
              </div>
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
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="h-11 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                      style={{
                        backgroundColor: skin.accent,
                        color: skin.accentText,
                      }}
                      data-testid="export-download-png"
                    >
                      <Download className="w-4 h-4" />
                      Download PNG
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyImage()}
                      className="h-11 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border cursor-pointer active:scale-95 transition-transform"
                      style={{
                        borderColor: skin.divider,
                        backgroundColor: skin.canvasBg,
                        color: skin.ink,
                      }}
                      data-testid="export-copy-image"
                    >
                      {copiedKind === 'image' ? (
                        <Check className="w-4 h-4" style={{ color: skin.accent }} />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      Copy Image
                    </button>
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
                      <button
                        type="button"
                        onClick={() => void handleCopyText(snippets.latex, 'latex', 'LATEX')}
                        className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                        style={{ color: skin.accent }}
                        data-testid="export-copy-latex"
                      >
                        {copiedKind === 'latex' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Copy LaTeX
                      </button>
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
                      <button
                        type="button"
                        onClick={() => void handleCopyText(snippets.markdown, 'markdown', 'MARKDOWN')}
                        className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                        style={{ color: skin.accent }}
                        data-testid="export-copy-markdown"
                      >
                        {copiedKind === 'markdown' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Copy Markdown
                      </button>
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

              <button
                type="button"
                onClick={() => void handleShare()}
                className="w-full h-11 rounded-xl font-condensed text-[13px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 border cursor-pointer active:scale-95 transition-transform"
                style={{
                  borderColor: skin.divider,
                  color: skin.ink,
                }}
              >
                <Share2 className="w-4 h-4" />
                Share Snippet / Card
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
