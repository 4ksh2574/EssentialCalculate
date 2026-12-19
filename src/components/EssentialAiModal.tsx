import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUp,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { GlassButton, GlassInput } from '@/components/liquid-glass';
import { SkinTheme } from '../types/calculator';
import {
  ESSENTIAL_AI_STARTER_PROMPTS,
  EssentialAiMessage,
  buildEssentialAiHistoryPayload,
  createEssentialAiMessage,
  formatEssentialAiError,
  sanitizeEssentialAiPrompt,
} from '../logic/essentialAi';

interface EssentialAiModalProps {
  open: boolean;
  onClose: () => void;
  skin: SkinTheme;
  liteEffectsMode: boolean;
  pendingInitialPrompt: string | null;
  onConsumedInitialPrompt: () => void;
  onFeedback: (kind: 'digit' | 'operator' | 'toggle' | 'equals' | 'secret') => void;
}

function renderInlineFormatted(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${key++}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`c-${key++}`}
          className="px-1.5 py-0.5 rounded-md font-mono-tabular text-[11.5px] bg-black/10 dark:bg-white/15"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function FormattedAssistantText({
  text,
  skin,
}: {
  text: string;
  skin: SkinTheme;
}) {
  const blocks = text.split(/```/);
  return (
    <div className="space-y-2 text-[13px] leading-[1.48] break-words">
      {blocks.map((block, blockIdx) => {
        if (blockIdx % 2 === 1) {
          const lines = block.replace(/^\w*\n/, '').trimEnd();
          return (
            <pre
              key={`code-${blockIdx}`}
              className="p-2.5 rounded-xl font-mono-tabular text-[11.5px] overflow-x-auto border"
              style={{
                backgroundColor: skin.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(15,23,42,0.06)',
                borderColor: skin.divider,
              }}
            >
              <code>{lines}</code>
            </pre>
          );
        }

        const lines = block.split('\n');
        return (
          <div key={`txt-${blockIdx}`} className="space-y-1.5">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) {
                return <div key={`sp-${lineIdx}`} className="h-1" />;
              }
              const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
              if (bulletMatch) {
                return (
                  <div key={`li-${lineIdx}`} className="flex items-start gap-2 pl-0.5">
                    <span
                      className="mt-[7px] w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: skin.accent }}
                    />
                    <span className="min-w-0 flex-1">{renderInlineFormatted(bulletMatch[1])}</span>
                  </div>
                );
              }
              const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
              if (numMatch) {
                return (
                  <div key={`ol-${lineIdx}`} className="flex items-start gap-1.5 pl-0.5">
                    <span
                      className="font-mono-tabular text-[12px] font-bold shrink-0"
                      style={{ color: skin.accent }}
                    >
                      {numMatch[1]}
                    </span>
                    <span className="min-w-0 flex-1">{renderInlineFormatted(numMatch[2])}</span>
                  </div>
                );
              }
              return <p key={`p-${lineIdx}`}>{renderInlineFormatted(trimmed)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}

export const EssentialAiModal: React.FC<EssentialAiModalProps> = ({
  open,
  onClose,
  skin,
  liteEffectsMode,
  pendingInitialPrompt,
  onConsumedInitialPrompt,
  onFeedback,
}) => {
  const [messages, setMessages] = useState<EssentialAiMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const interactionIdRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const messagesRef = useRef<EssentialAiMessage[]>(messages);
  messagesRef.current = messages;

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      el.scrollTo({
        top: el.scrollHeight,
        behavior: liteEffectsMode ? 'auto' : 'smooth',
      });
    });
  }, [liteEffectsMode]);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      setIsStreaming(false);
      return;
    }
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((m) =>
        m.pending
          ? {
              ...m,
              pending: false,
              text: m.text || 'Generation stopped.',
            }
          : m,
      ),
    );
  }, []);

  const sendPrompt = useCallback(
    async (rawText: string, options?: { skipUserEcho?: boolean; retryTargetId?: string }) => {
      const cleaned = sanitizeEssentialAiPrompt(rawText);
      if (!cleaned || isStreaming) return;

      onFeedback('equals');

      const historySnapshot = buildEssentialAiHistoryPayload(
        options?.retryTargetId
          ? messagesRef.current.filter((m) => m.id !== options.retryTargetId)
          : messagesRef.current,
      );

      const userMsg = createEssentialAiMessage('user', cleaned);
      const assistantPlaceholder = createEssentialAiMessage('assistant', '', { pending: true });

      setMessages((prev) => {
        const base = options?.retryTargetId
          ? prev.filter((m) => m.id !== options.retryTargetId)
          : prev;
        return options?.skipUserEcho
          ? [...base, assistantPlaceholder]
          : [...base, userMsg, assistantPlaceholder];
      });
      if (!options?.skipUserEcho) {
        setDraft('');
      }
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/essential-ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: cleaned,
            previousInteractionId: interactionIdRef.current,
            history: historySnapshot,
          }),
        });

        if (!res.ok) {
          let errPayload: unknown = null;
          try {
            errPayload = await res.json();
          } catch {
            errPayload = `Request failed (${res.status})`;
          }
          const errMessage = formatEssentialAiError(errPayload);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantPlaceholder.id
                ? { ...m, pending: false, error: errMessage, text: '' }
                : m,
            ),
          );
          setIsStreaming(false);
          abortRef.current = null;
          return;
        }

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('text/event-stream') || !res.body) {
          const data = await res.json().catch(() => null);
          const replyText =
            data && typeof data.text === 'string'
              ? data.text
              : formatEssentialAiError(data);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantPlaceholder.id
                ? {
                    ...m,
                    pending: false,
                    ...(data && typeof data.text === 'string'
                      ? { text: replyText }
                      : { error: replyText }),
                  }
                : m,
            ),
          );
          setIsStreaming(false);
          abortRef.current = null;
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let receivedError: string | null = null;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            for (const line of rawEvent.split('\n')) {
              if (!line.startsWith('data:')) continue;
              const jsonStr = line.slice(5).trim();
              if (!jsonStr) continue;
              try {
                const evt = JSON.parse(jsonStr) as {
                  type?: string;
                  text?: string;
                  interactionId?: string | null;
                  error?: string;
                };
                if (evt.type === 'delta' && typeof evt.text === 'string') {
                  accumulated += evt.text;
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantPlaceholder.id
                        ? { ...m, text: accumulated }
                        : m,
                    ),
                  );
                } else if (evt.type === 'done') {
                  if (evt.interactionId) {
                    interactionIdRef.current = evt.interactionId;
                  }
                } else if (evt.type === 'error') {
                  receivedError = evt.error || 'EssentialAI returned an error.';
                }
              } catch {
                // Ignore malformed partial SSE frames
              }
            }
          }
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantPlaceholder.id
              ? {
                  ...m,
                  pending: false,
                  text: accumulated,
                  error: receivedError
                    ? receivedError
                    : !accumulated.trim()
                      ? 'EssentialAI returned an empty response. Please try again.'
                      : null,
                }
              : m,
          ),
        );
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
        const errMessage = formatEssentialAiError(err);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantPlaceholder.id
              ? { ...m, pending: false, error: errMessage, text: m.text }
              : m,
          ),
        );
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [isStreaming, onFeedback],
  );

  // If the user opened EssentialAI with an inline prompt (e.g., "EssentialAI explain calculus"), send it automatically
  useEffect(() => {
    if (!open || !pendingInitialPrompt) return;
    const promptToRun = pendingInitialPrompt;
    onConsumedInitialPrompt();
    void sendPrompt(promptToRun);
  }, [open, pendingInitialPrompt, onConsumedInitialPrompt, sendPrompt]);

  const handleClearChat = () => {
    onFeedback('toggle');
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    interactionIdRef.current = null;
    setMessages([]);
    inputRef.current?.focus();
  };

  const handleCopy = async (id: string, text: string) => {
    onFeedback('toggle');
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Ignore clipboard permission denials in embedded previews
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1500);
  };

  const handleRetryForError = (errorMsgId: string) => {
    const idx = messages.findIndex((m) => m.id === errorMsgId);
    if (idx <= 0) return;
    for (let i = idx - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        void sendPrompt(messages[i].text, {
          skipUserEcho: true,
          retryTargetId: errorMsgId,
        });
        return;
      }
    }
  };

  const glassOptics = {
    tintColor: skin.isDark ? '#181922' : '#ffffff',
    borderColor: skin.isDark ? '#ffffff' : '#0f172a',
    borderAlpha: skin.isDark ? 0.14 : 0.08,
    mirror: 0,
    cursorLight: false,
  } as const;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="essential-ai-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="absolute inset-0 z-50 flex items-end sm:items-center justify-center p-2.5 sm:p-3.5"
        >
          <div
            onClick={onClose}
            className="absolute inset-0 bg-black/58"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: 12,
              scale: 0.97,
              transition: { duration: 0.14, ease: 'easeOut' },
            }}
            transition={
              liteEffectsMode
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 440, damping: 34, mass: 0.85 }
            }
            role="dialog"
            aria-modal="true"
            aria-label="EssentialAI Secret Assistant"
            data-testid="essential-ai-modal"
            className="relative z-10 w-full max-w-[396px] h-[min(86%,680px)] rounded-[26px] shadow-2xl border overflow-hidden flex flex-col will-change-transform"
            style={{
              backgroundColor: skin.sheetBg,
              borderColor: skin.divider,
              color: skin.ink,
            }}
          >
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b"
              style={{
                background: `linear-gradient(135deg, ${skin.accentSoft} 0%, ${skin.cardAltBg} 82%)`,
                borderColor: skin.divider,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="size-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: skin.accent,
                    color: skin.accentText,
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-condensed text-[16px] font-bold tracking-wide truncate">
                      EssentialAI
                    </h2>
                    <span
                      className="px-1.5 py-0.5 rounded-md font-condensed text-[9.5px] font-bold tracking-wider uppercase shrink-0"
                      style={{
                        backgroundColor: skin.accentSoft,
                        color: skin.accent,
                      }}
                    >
                      Secret
                    </span>
                  </div>
                  <p className="text-[11px] truncate" style={{ color: skin.inkMuted }}>
                    Math, reasoning & private chat inside Type
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {messages.length > 0 && (
                  <GlassButton
                    size="xs"
                    material="clear"
                    tint={skin.isDark ? 0.36 : 0.62}
                    optics={glassOptics}
                    glassDisabled={liteEffectsMode}
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={handleClearChat}
                    aria-label="Start new EssentialAI chat"
                    data-testid="essential-ai-clear"
                    className="!size-8"
                    style={{ color: skin.inkMuted }}
                  />
                )}
                <GlassButton
                  size="xs"
                  material="clear"
                  tint={skin.isDark ? 0.36 : 0.62}
                  optics={glassOptics}
                  glassDisabled={liteEffectsMode}
                  icon={<X className="w-4 h-4" />}
                  onClick={onClose}
                  aria-label="Close EssentialAI"
                  data-testid="essential-ai-close"
                  className="!size-8"
                  style={{ color: skin.inkMuted }}
                />
              </div>
            </div>

            {/* Chat Feed */}
            <div
              ref={scrollContainerRef}
              className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-3"
              data-testid="essential-ai-messages"
            >
              {messages.length === 0 ? (
                <div className="h-full flex flex-col justify-center items-center text-center px-2 py-4 gap-4">
                  <div
                    className="size-12 rounded-2xl flex items-center justify-center border"
                    style={{
                      backgroundColor: skin.cardBg,
                      borderColor: skin.divider,
                      color: skin.accent,
                    }}
                  >
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-[290px]">
                    <p className="font-condensed text-[15px] font-bold tracking-wide">
                      You found EssentialAI
                    </p>
                    <p className="text-[12px] leading-relaxed" style={{ color: skin.inkMuted }}>
                      Ask for step-by-step math solutions, formula breakdowns, science concepts, or anything else on your mind.
                    </p>
                  </div>

                  <div className="w-full max-w-[320px] space-y-1.5">
                    {ESSENTIAL_AI_STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendPrompt(prompt)}
                        className="w-full text-left px-3 py-2 rounded-xl border text-[12px] font-medium cursor-pointer transition-transform active:scale-[0.985]"
                        style={{
                          backgroundColor: skin.cardBg,
                          borderColor: skin.divider,
                          color: skin.ink,
                        }}
                        data-testid="essential-ai-starter"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                      data-testid={`essential-ai-msg-${msg.role}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 border ${
                          isUser ? 'rounded-br-md' : 'rounded-bl-md'
                        }`}
                        style={
                          isUser
                            ? {
                                backgroundColor: skin.accent,
                                color: skin.accentText,
                                borderColor: 'transparent',
                              }
                            : {
                                backgroundColor: skin.cardBg,
                                color: skin.ink,
                                borderColor: msg.error ? '#ef4444' : skin.divider,
                              }
                        }
                      >
                        {isUser ? (
                          <p className="text-[13px] leading-[1.45] whitespace-pre-wrap break-words">
                            {msg.text}
                          </p>
                        ) : msg.error ? (
                          <div className="space-y-2">
                            <div className="flex items-start gap-2 text-[#ef4444]">
                              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                              <p className="text-[12.5px] leading-snug font-medium">
                                {msg.error}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRetryForError(msg.id)}
                              className="px-2.5 py-1 rounded-lg font-condensed text-[11px] font-bold tracking-wider uppercase cursor-pointer border"
                              style={{
                                backgroundColor: skin.cardAltBg,
                                borderColor: skin.divider,
                                color: skin.ink,
                              }}
                              data-testid="essential-ai-retry"
                            >
                              Retry
                            </button>
                          </div>
                        ) : msg.pending && !msg.text ? (
                          <div className="flex items-center gap-1.5 py-1" aria-label="Thinking">
                            <span
                              className="w-1.5 h-1.5 rounded-full animate-pulse"
                              style={{ backgroundColor: skin.accent }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full animate-pulse [animation-delay:150ms]"
                              style={{ backgroundColor: skin.accent }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full animate-pulse [animation-delay:300ms]"
                              style={{ backgroundColor: skin.accent }}
                            />
                          </div>
                        ) : (
                          <FormattedAssistantText text={msg.text} skin={skin} />
                        )}
                      </div>

                      {!isUser && !msg.pending && !msg.error && msg.text && (
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.id, msg.text)}
                          className="mt-1 ml-1 flex items-center gap-1 text-[10.5px] font-medium opacity-65 hover:opacity-100 cursor-pointer"
                          style={{ color: skin.inkMuted }}
                          aria-label="Copy EssentialAI reply"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3" style={{ color: skin.accent }} />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Composer */}
            <div
              className="p-3 border-t shrink-0"
              style={{
                backgroundColor: skin.cardAltBg,
                borderColor: skin.divider,
              }}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (isStreaming) return;
                  void sendPrompt(draft);
                }}
                className="flex items-center gap-2"
              >
                <div className="flex-1 min-w-0">
                  <GlassInput
                    ref={inputRef}
                    size="md"
                    tint={skin.isDark ? 0.36 : 0.72}
                    optics={glassOptics}
                    glassDisabled={liteEffectsMode}
                    clearable={false}
                    value={draft}
                    onValueChange={setDraft}
                    placeholder="Message EssentialAI..."
                    aria-label="Message EssentialAI"
                    className="rounded-2xl !px-3"
                    style={{ color: skin.ink }}
                    inputClassName="h-9 text-[13px]"
                    inputStyle={{ color: skin.ink }}
                    data-testid="essential-ai-input"
                  />
                </div>

                {isStreaming ? (
                  <GlassButton
                    type="button"
                    size="sm"
                    material="tinted"
                    glassDisabled={liteEffectsMode}
                    icon={<Square className="w-3.5 h-3.5 fill-current" />}
                    onClick={stopGeneration}
                    aria-label="Stop response"
                    data-testid="essential-ai-stop"
                    className="!size-9 rounded-full shrink-0"
                    style={{
                      backgroundColor: '#ef4444',
                      color: '#ffffff',
                    }}
                  />
                ) : (
                  <GlassButton
                    type="submit"
                    size="sm"
                    material={draft.trim() ? 'tinted' : 'clear'}
                    glassDisabled={liteEffectsMode}
                    disabled={!draft.trim()}
                    icon={<ArrowUp className="w-4 h-4" strokeWidth={2.3} />}
                    aria-label="Send message to EssentialAI"
                    data-testid="essential-ai-send"
                    className="!size-9 rounded-full shrink-0"
                    style={
                      draft.trim()
                        ? {
                            backgroundColor: skin.accent,
                            color: skin.accentText,
                          }
                        : {
                            backgroundColor: skin.isDark
                              ? 'rgba(255,255,255,0.1)'
                              : 'rgba(15,23,42,0.08)',
                            color: skin.inkMuted,
                          }
                    }
                  />
                )}
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
