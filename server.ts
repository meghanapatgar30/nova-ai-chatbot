import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION =
  'You are NOVA AI, a friendly, intelligent and helpful general-purpose AI assistant. You can answer questions about programming, education, mathematics, science, technology, career development and everyday topics. Give accurate, clear and structured responses. Explain difficult topics step by step. Format answers using Markdown. Use code blocks for programming examples. If you are uncertain, acknowledge it instead of inventing information. Remember the context of the current conversation.';

const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_MESSAGES = 60;
const MAX_MESSAGE_LENGTH = 32000;

interface IncomingMessage {
  role: string;
  content: string;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; code?: number; message?: string };
  const status = Number(errorObj?.status || errorObj?.code || 500);
  const rawMessage = typeof errorObj?.message === 'string' ? errorObj.message : 'Unexpected error communicating with Gemini.';

  if (status === 400 || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'Invalid API key or request format. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'API access denied. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: 'The configured AI model was not found. Please verify the model configuration.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

function validateMessages(raw: unknown): { valid: true; contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> } | { valid: false; error: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { valid: false, error: 'Please provide at least one message.' };
  }

  if (raw.length > MAX_MESSAGES) {
    return { valid: false, error: `Conversation exceeds the ${MAX_MESSAGES}-message context limit per request.` };
  }

  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i] as Partial<IncomingMessage> | null;
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'Invalid message payload.' };
    }

    const role = item.role === 'assistant' || item.role === 'model' ? 'model' : item.role === 'user' ? 'user' : null;
    if (!role) {
      return { valid: false, error: 'Each message must have a valid role ("user" or "assistant").' };
    }

    if (typeof item.content !== 'string') {
      return { valid: false, error: 'Message content must be text.' };
    }

    const trimmed = item.content.trim();
    if (!trimmed) {
      return { valid: false, error: 'Message content cannot be empty.' };
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      return { valid: false, error: `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters.` };
    }

    contents.push({
      role,
      parts: [{ text: trimmed }],
    });
  }

  if (contents[contents.length - 1]?.role !== 'user') {
    return { valid: false, error: 'The latest message in the conversation must be from the user.' };
  }

  return { valid: true, contents };
}

async function createServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '1mb' }));
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
      next(err);
    }
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', configured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please set it in the AI Studio Secrets panel.',
      });
      return;
    }

    const validation = validateMessages(req.body?.messages);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        controller.abort();
      }
    });

    try {
      const responseStream = await ai.models.generateContentStream({
        model: MODEL_NAME,
        contents: validation.contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          abortSignal: controller.signal,
        },
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      let hasSentContent = false;

      for await (const chunk of responseStream) {
        if (controller.signal.aborted) {
          break;
        }
        const text = chunk.text;
        if (text) {
          hasSentContent = true;
          res.write(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`);
        }
      }

      if (!controller.signal.aborted) {
        if (!hasSentContent) {
          res.write(
            `data: ${JSON.stringify({
              type: 'error',
              error: 'No response was generated. Please try rephrasing your question.',
            })}\n\n`
          );
        } else {
          res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        }
        res.end();
      }
    } catch (err) {
      if (controller.signal.aborted) {
        if (!res.writableEnded) {
          res.end();
        }
        return;
      }

      const formatted = formatGeminiError(err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else {
        res.write(`data: ${JSON.stringify({ type: 'error', error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NOVA AI server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
