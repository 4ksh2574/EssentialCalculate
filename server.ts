import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const ESSENTIAL_AI_MODEL = 'gemini-3.5-flash-lite';

const ESSENTIAL_AI_SYSTEM_INSTRUCTION = [
  'You are EssentialAI, a secret intelligent assistant tucked inside the EssentialCalculate scientific calculator.',
  'Be warm, sharp, concise, and genuinely helpful—great at mathematics, step-by-step equation solving, calculus, physics, coding, and general conversation.',
  'Format math cleanly using readable Unicode notation (like ×, ÷, √, ², π, ≤, ≥) and short structured steps rather than raw $...$ LaTeX delimiters.',
  'Never claim to run code or execute tools you do not have, and never invent answers when uncertain.',
].join(' ');

interface IncomingHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestBody {
  message?: unknown;
  previousInteractionId?: unknown;
  history?: unknown;
}

function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeHistory(raw: unknown): IncomingHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  const clean: IncomingHistoryTurn[] = [];
  for (const item of raw.slice(-16)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role === 'user' || role === 'model') && typeof text === 'string' && text.trim()) {
      clean.push({ role, text: text.trim().slice(0, 4000) });
    }
  }
  return clean;
}

function extractReadableError(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const statusRaw =
      (err as { status?: unknown }).status ??
      (err as { statusCode?: unknown }).statusCode ??
      (err as { code?: unknown }).code;
    const status =
      typeof statusRaw === 'number' && statusRaw >= 400 && statusRaw < 600
        ? statusRaw
        : 500;
    const msg =
      (err as { message?: unknown }).message && typeof (err as { message?: unknown }).message === 'string'
        ? (err as { message: string }).message
        : 'Failed to communicate with Gemini.';
    return { status, message: msg };
  }
  return { status: 500, message: 'Failed to communicate with Gemini.' };
}

function writeSseEvent(res: Response, payload: Record<string, unknown>): void {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: ESSENTIAL_AI_MODEL });
  });

  app.post('/api/essential-ai/chat', async (req: Request, res: Response) => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Open Settings > Secrets in AI Studio and set GEMINI_API_KEY to enable EssentialAI.',
      });
      return;
    }

    const body = (req.body ?? {}) as ChatRequestBody;
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage) {
      res.status(400).json({ error: 'Please enter a message for EssentialAI.' });
      return;
    }
    if (rawMessage.length > 4000) {
      res.status(400).json({ error: 'Message is too long (maximum 4000 characters).' });
      return;
    }

    const previousInteractionId =
      typeof body.previousInteractionId === 'string' && body.previousInteractionId.trim()
        ? body.previousInteractionId.trim()
        : undefined;
    const history = sanitizeHistory(body.history);

    const ai = createGeminiClient(apiKey);

    const runInteractionStream = async (usePreviousId?: string) => {
      const input =
        !usePreviousId && history.length > 0
          ? [
              ...history.map((turn) => ({
                type: (turn.role === 'user' ? 'user_input' : 'model_output') as
                  | 'user_input'
                  | 'model_output',
                content: [{ type: 'text' as const, text: turn.text }],
              })),
              {
                type: 'user_input' as const,
                content: [{ type: 'text' as const, text: rawMessage }],
              },
            ]
          : rawMessage;

      return ai.interactions.create(
        {
          model: ESSENTIAL_AI_MODEL,
          input,
          ...(usePreviousId ? { previous_interaction_id: usePreviousId } : {}),
          system_instruction: ESSENTIAL_AI_SYSTEM_INSTRUCTION,
          generation_config: {
            thinking_level: 'minimal',
          },
          stream: true,
        },
        { timeout_ms: 25000 },
      );
    };

    let stream: Awaited<ReturnType<typeof runInteractionStream>>;
    try {
      try {
        stream = await runInteractionStream(previousInteractionId);
      } catch (firstErr) {
        if (previousInteractionId) {
          // Retry once without previous_interaction_id in case the prior interaction expired
          stream = await runInteractionStream(undefined);
        } else {
          throw firstErr;
        }
      }
    } catch (err) {
      const { status, message } = extractReadableError(err);
      res.status(status).json({ error: message });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let interactionId: string | null = null;
    let streamAborted = false;

    req.on('close', () => {
      streamAborted = true;
    });

    try {
      for await (const event of stream) {
        if (streamAborted) break;

        if (
          event.event_type === 'interaction.created' ||
          event.event_type === 'interaction.completed'
        ) {
          if (event.interaction?.id) {
            interactionId = event.interaction.id;
          }
        }

        if (event.event_type === 'step.delta' && event.delta.type === 'text') {
          const textChunk = event.delta.text;
          if (textChunk) {
            writeSseEvent(res, { type: 'delta', text: textChunk });
          }
        }

        if (event.event_type === 'error') {
          const errMsg = event.error?.message || 'EssentialAI encountered a model error.';
          writeSseEvent(res, { type: 'error', error: errMsg });
          res.end();
          return;
        }
      }

      if (!streamAborted) {
        writeSseEvent(res, { type: 'done', interactionId });
      }
      res.end();
    } catch (err) {
      if (!streamAborted) {
        const { message } = extractReadableError(err);
        writeSseEvent(res, { type: 'error', error: message });
      }
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EssentialCalculate server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
