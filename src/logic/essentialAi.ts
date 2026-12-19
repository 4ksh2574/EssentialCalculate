export interface EssentialAiTriggerResult {
  triggered: boolean;
  initialPrompt: string | null;
}

export type EssentialAiRole = 'user' | 'assistant';

export interface EssentialAiMessage {
  id: string;
  role: EssentialAiRole;
  text: string;
  timestamp: number;
  error?: string | null;
  pending?: boolean;
}

export const ESSENTIAL_AI_MAX_PROMPT_CHARS = 4000;

const TRIGGER_PREFIX_RE =
  /^(?:[/@]?\s*)?(?:(?:hey|hi|hello|yo|ask|open|launch|start|unlock|call|talk\s+to)\s+)?essential\s*ai\b[\s:,.\-!?—]*(.*)$/i;

/**
 * Parses text typed into the calculator's Type input to see if the user
 * invoked the secret EssentialAI assistant (optionally with an initial prompt).
 */
export function parseEssentialAiTrigger(rawInput: string): EssentialAiTriggerResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { triggered: false, initialPrompt: null };
  }

  // Avoid stealing genuine assignment/equation syntax if someone happened to write an equation
  if (/^\s*essential\s*ai\s*=/i.test(trimmed)) {
    return { triggered: false, initialPrompt: null };
  }

  const match = trimmed.match(TRIGGER_PREFIX_RE);
  if (!match) {
    return { triggered: false, initialPrompt: null };
  }

  const remainder = (match[1] ?? '').trim();
  return {
    triggered: true,
    initialPrompt: remainder.length > 0 ? sanitizeEssentialAiPrompt(remainder) : null,
  };
}

export function sanitizeEssentialAiPrompt(rawPrompt: string): string {
  return rawPrompt.trim().slice(0, ESSENTIAL_AI_MAX_PROMPT_CHARS);
}

export function createEssentialAiMessage(
  role: EssentialAiRole,
  text: string,
  extra?: Partial<Pick<EssentialAiMessage, 'error' | 'pending'>>,
): EssentialAiMessage {
  return {
    id: `eai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role,
    text,
    timestamp: Date.now(),
    ...extra,
  };
}

export function buildEssentialAiHistoryPayload(
  messages: EssentialAiMessage[],
  maxTurns = 16,
): Array<{ role: 'user' | 'model'; text: string }> {
  return messages
    .filter((m) => !m.pending && !m.error && m.text.trim().length > 0)
    .slice(-maxTurns)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      text: m.text.trim(),
    }));
}

export function formatEssentialAiError(err: unknown): string {
  if (typeof err === 'string' && err.trim()) {
    return err.trim();
  }
  if (err && typeof err === 'object') {
    const maybeMsg =
      ('error' in err && typeof (err as { error?: unknown }).error === 'string'
        ? (err as { error: string }).error
        : null) ??
      ('message' in err && typeof (err as { message?: unknown }).message === 'string'
        ? (err as { message: string }).message
        : null);
    if (maybeMsg && maybeMsg.trim()) {
      return maybeMsg.trim();
    }
  }
  return 'EssentialAI could not reach Gemini right now. Please try again.';
}

export const ESSENTIAL_AI_STARTER_PROMPTS = [
  'Solve 2x² - 5x + 2 = 0 step by step',
  'Explain Bayes theorem intuitively',
  'Summarize integration by parts with an example',
] as const;
