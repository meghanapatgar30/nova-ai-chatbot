import { GoogleGenAI } from '@google/genai';

const SYSTEM_INSTRUCTION =
  'You are NOVA AI, a friendly, intelligent and helpful general-purpose AI assistant. You can answer questions about programming, education, mathematics, science, technology, career development and everyday topics. Give accurate, clear and structured responses. Explain difficult topics step by step. Format answers using Markdown. Use code blocks for programming examples. If you are uncertain, acknowledge it instead of inventing information. Remember the context of the current conversation.';

const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_MESSAGES = 60;
const MAX_MESSAGE_LENGTH = 32000;

function formatGeminiError(err) {
  const status = Number(err?.status || err?.code || 500);
  const rawMessage =
    typeof err?.message === 'string'
      ? err.message
      : 'Unexpected error communicating with Gemini.';

  if (status === 400 || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'Invalid API key or request format. Please check your GEMINI_API_KEY environment variable.',
    };
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'API access denied. Please verify your GEMINI_API_KEY permissions.',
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
      message: 'Configured Gemini model was not found.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

function validateMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { valid: false, error: 'Please provide at least one message.' };
  }

  if (raw.length > MAX_MESSAGES) {
    return {
      valid: false,
      error: `Conversation exceeds the ${MAX_MESSAGES}-message context limit per request.`,
    };
  }

  const contents = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'Invalid message payload.' };
    }

    const role =
      item.role === 'assistant' || item.role === 'model'
        ? 'model'
        : item.role === 'user'
        ? 'user'
        : null;

    if (!role) {
      return {
        valid: false,
        error: 'Each message must have a valid role ("user" or "assistant").',
      };
    }

    if (typeof item.content !== 'string') {
      return { valid: false, error: 'Message content must be text.' };
    }

    const trimmed = item.content.trim();
    if (!trimmed) {
      return { valid: false, error: 'Message content cannot be empty.' };
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      return {
        valid: false,
        error: `Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters.`,
      };
    }

    contents.push({
      role,
      parts: [{ text: trimmed }],
    });
  }

  if (contents[contents.length - 1]?.role !== 'user') {
    return {
      valid: false,
      error: 'The latest message in the conversation must be from the user.',
    };
  }

  return { valid: true, contents };
}

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return Response.json(
      {
        error: 'GEMINI_API_KEY is not configured. Add it to .env.local or your environment secrets.',
      },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const validation = validateMessages(body?.messages);
  if (!validation.valid) {
    return Response.json({ error: validation.error }, { status: 400 });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: validation.contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        abortSignal: request.signal,
      },
    });

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        let hasSentContent = false;
        try {
          for await (const chunk of responseStream) {
            if (request.signal.aborted) {
              break;
            }
            const text = chunk.text;
            if (text) {
              hasSentContent = true;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'chunk', text })}\n\n`)
              );
            }
          }

          if (!request.signal.aborted) {
            if (!hasSentContent) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: 'error',
                    error: 'No response was generated. Please try rephrasing your question.',
                  })}\n\n`
                )
              );
            } else {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
            }
          }
        } catch (err) {
          if (!request.signal.aborted) {
            const formatted = formatGeminiError(err);
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: 'error', error: formatted.message })}\n\n`
              )
            );
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    return Response.json({ error: formatted.message }, { status: formatted.status });
  }
}
