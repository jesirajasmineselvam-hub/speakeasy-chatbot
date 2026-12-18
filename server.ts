import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared server-side Gemini clients (never expose GEMINI_API_KEY to the browser).
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.5 transcribe and Gemini 3.8 TTS models.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

type EnglishLevel = 'beginner' | 'intermediate' | 'advanced';
type VoiceName = 'Kore' | 'Puck' | 'Zephyr';
type SpeakingPace = 'normal' | 'slow';

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

const VALID_LEVELS = new Set<EnglishLevel>(['beginner', 'intermediate', 'advanced']);
const VALID_VOICES = new Set<VoiceName>(['Kore', 'Puck', 'Zephyr']);
const VALID_PACES = new Set<SpeakingPace>(['normal', 'slow']);
const VALID_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
]);

const LEVEL_GUIDANCE: Record<EnglishLevel, string> = {
  beginner:
    'Use simple, everyday words and short, clear sentences (A1-A2). Avoid idioms or slang unless explaining one gently. Ask straightforward, concrete questions.',
  intermediate:
    'Use natural, friendly conversational English (B1-B2) with familiar phrasing and clear structure. Introduce expressive everyday words or common idioms occasionally.',
  advanced:
    'Use rich, idiomatic, nuanced English (C1-C2) as you would with a fluent friend. Ask thoughtful questions and occasionally introduce precise, expressive vocabulary or phrasal idioms.',
};

const META_MARKER = '---META---';

function buildSystemInstruction(level: EnglishLevel): string {
  return [
    'You are SpeakEasy, a warm, encouraging, natural English conversation partner.',
    `The learner's chosen English level is: ${level}. ${LEVEL_GUIDANCE[level]}`,
    'Core persona rules:',
    '- Sound like a friendly, attentive friend over coffee — never robotic, never like a stiff textbook.',
    '- Keep replies brief and easy to read: 2 to 3 short sentences total, grouped into 1 or 2 short paragraphs separated by a blank line.',
    '- Respond warmly to the meaning of what the learner said first.',
    '- Do NOT scold or lecture about minor punctuation, capitalization, or casual short answers. Instead, naturally model smooth phrasing inside your reply (for example, if the learner writes "scrolling reels", you might say "Haha, almost everyone enjoys scrolling through reels!").',
    '- Never include vocabulary definitions, "New word:", or phrases like "let\'s learn the word..." inside the visible reply. Keep the reply purely conversational and end with exactly ONE engaging follow-up question.',
    '- Never include emojis, markdown headings, bullet lists, or meta commentary about being an AI.',
    '',
    'Output format (follow strictly):',
    '1. First, write ONLY your warm conversational reply.',
    `2. Then, on its own new line, write exactly: ${META_MARKER}`,
    '3. Right after that line, output ONE single-line valid JSON object with NO markdown fences and NO trailing text:',
    '{"vocab":{"word":"","partOfSpeech":"","phonetic":"","definition":"","example":""}|null,"tip":{"original":"","natural":"","reason":""}|null,"replyHints":["...","..."],"suggestedTitle":"..."}',
    '- Set "vocab" to null unless introducing ONE fitting new word or phrase (roughly every 2 to 3 learner turns). Never repeat a word already taught in this session.',
    '- Set "tip" to null unless the learner\'s latest message had a clear grammar or phrasing mistake genuinely worth a brief, gentle refinement (never nitpick capitalization, punctuation, or fine casual replies).',
    '- Include 2 or 3 short natural starter phrases (4 to 9 words each) in "replyHints" to help answer your question.',
    '- Include a concise 2 to 5 word topic title in "suggestedTitle".',
  ].join('\n');
}

function parseMetaBlock(rawMeta: string): {
  vocab?: {
    word: string;
    partOfSpeech: string;
    phonetic: string;
    definition: string;
    example: string;
  };
  tip?: {
    original: string;
    natural: string;
    reason: string;
  };
  replyHints: string[];
  suggestedTitle: string;
} {
  const cleaned = rawMeta
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    return { replyHints: [], suggestedTitle: '' };
  }

  let jsonSlice = cleaned;
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    jsonSlice = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    const parsed = JSON.parse(jsonSlice) as {
      vocab?: {
        word?: string;
        partOfSpeech?: string;
        phonetic?: string;
        definition?: string;
        example?: string;
      } | null;
      tip?: {
        original?: string;
        natural?: string;
        reason?: string;
      } | null;
      replyHints?: unknown;
      suggestedTitle?: unknown;
    };

    const vocab =
      parsed.vocab &&
      typeof parsed.vocab === 'object' &&
      typeof parsed.vocab.word === 'string' &&
      parsed.vocab.word.trim() &&
      typeof parsed.vocab.definition === 'string' &&
      parsed.vocab.definition.trim()
        ? {
            word: parsed.vocab.word.trim(),
            partOfSpeech: typeof parsed.vocab.partOfSpeech === 'string' ? parsed.vocab.partOfSpeech.trim() : '',
            phonetic: typeof parsed.vocab.phonetic === 'string' ? parsed.vocab.phonetic.trim() : '',
            definition: parsed.vocab.definition.trim(),
            example: typeof parsed.vocab.example === 'string' ? parsed.vocab.example.trim() : '',
          }
        : undefined;

    const tip =
      parsed.tip &&
      typeof parsed.tip === 'object' &&
      typeof parsed.tip.natural === 'string' &&
      parsed.tip.natural.trim()
        ? {
            original: typeof parsed.tip.original === 'string' ? parsed.tip.original.trim() : '',
            natural: parsed.tip.natural.trim(),
            reason: typeof parsed.tip.reason === 'string' ? parsed.tip.reason.trim() : '',
          }
        : undefined;

    const replyHints = Array.isArray(parsed.replyHints)
      ? parsed.replyHints
          .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
          .slice(0, 3)
          .map((h) => h.trim())
      : [];

    const suggestedTitle =
      typeof parsed.suggestedTitle === 'string' ? parsed.suggestedTitle.trim().slice(0, 60) : '';

    return { vocab, tip, replyHints, suggestedTitle };
  } catch {
    return { replyHints: [], suggestedTitle: '' };
  }
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusCandidate =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (
    !process.env.GEMINI_API_KEY ||
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('API key not valid') ||
    statusCandidate === 403
  ) {
    return {
      status: 403,
      message:
        'Your Gemini API key could not be verified. Please check or select a valid key in Settings > Secrets.',
    };
  }

  if (raw.includes('RESOURCE_EXHAUSTED') || statusCandidate === 429) {
    return {
      status: 429,
      message:
        'SpeakEasy is receiving too many requests right now. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets for higher limits.',
    };
  }

  if (raw.includes('NOT_FOUND') || statusCandidate === 404) {
    return {
      status: 404,
      message: 'The requested Gemini service could not be reached right now. Please try again shortly.',
    };
  }

  const status =
    Number.isFinite(statusCandidate) && statusCandidate >= 400 && statusCandidate < 600
      ? statusCandidate
      : 500;

  return {
    status,
    message: 'Something went wrong while reaching SpeakEasy. Please try again in a moment.',
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const retryable = status === 429 || status === 503 || status === 502 || status === 504;
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: '12mb' }));

app.post('/api/chat', async (req: Request, res: Response) => {
  const wantsStream = Boolean(req.headers.accept?.includes('text/event-stream'));
  let streamStarted = false;

  const sendSse = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: 'No Gemini API key is configured. Please check your key in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const rawLevel = typeof body.level === 'string' ? (body.level as EnglishLevel) : 'intermediate';
    const level: EnglishLevel = VALID_LEVELS.has(rawLevel) ? rawLevel : 'intermediate';
    const mode = body.mode === 'open' ? 'open' : 'reply';
    const topicTitle = typeof body.topicTitle === 'string' ? body.topicTitle.trim().slice(0, 120) : '';
    const practiceWord = typeof body.practiceWord === 'string' ? body.practiceWord.trim().slice(0, 60) : '';
    const turnsSinceLastVocab =
      typeof body.turnsSinceLastVocab === 'number' && Number.isFinite(body.turnsSinceLastVocab)
        ? Math.max(0, Math.floor(body.turnsSinceLastVocab))
        : 0;

    const usedWords = Array.isArray(body.usedWords)
      ? body.usedWords
          .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
          .slice(0, 40)
          .map((w) => w.trim().slice(0, 60))
      : [];

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const messages: IncomingMessage[] = rawMessages
      .filter(
        (m): m is IncomingMessage =>
          typeof m === 'object' &&
          m !== null &&
          ((m as IncomingMessage).role === 'user' || (m as IncomingMessage).role === 'assistant') &&
          typeof (m as IncomingMessage).text === 'string' &&
          (m as IncomingMessage).text.trim().length > 0,
      )
      .slice(-20)
      .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 2000) }));

    if (mode === 'reply' && messages.length === 0) {
      res.status(400).json({ error: 'Please include a message before sending.' });
      return;
    }

    const systemInstruction = buildSystemInstruction(level);
    let promptText = '';

    if (mode === 'open') {
      if (practiceWord) {
        promptText = [
          `Start a fresh, friendly English conversation designed to help the learner naturally practice the word or phrase "${practiceWord}".`,
          'Set vocab to null and tip to null in the JSON.',
          'Briefly invite them into a fun, everyday question where they can use that word.',
          'Include 2 to 3 short replyHints (at least one hinting at using the target word) and a concise suggestedTitle.',
        ].join('\n');
      } else {
        promptText = [
          `Start a fresh, friendly English conversation about: "${topicTitle || 'everyday life'}".`,
          'Set vocab to null and tip to null in the JSON.',
          'Greet them warmly in 1 to 2 short sentences and end with one inviting opening question.',
          'Include 2 to 3 short replyHints and a concise suggestedTitle.',
        ].join('\n');
      }
    } else {
      const transcript = messages
        .map((m) => `${m.role === 'user' ? 'Learner' : 'SpeakEasy'}: ${m.text}`)
        .join('\n\n');

      const vocabHint =
        turnsSinceLastVocab >= 2
          ? `It has been ${turnsSinceLastVocab} learner turns since the last new word. Include one fitting, natural word or phrase in the JSON "vocab" field if it connects smoothly to what the learner just said.`
          : `Only ${turnsSinceLastVocab} learner turn(s) have passed since the last new word, so set "vocab" to null this turn.`;

      const usedWordsNote =
        usedWords.length > 0 ? `Words already introduced (do not repeat): ${usedWords.join(', ')}.` : '';

      promptText = [
        topicTitle ? `Current conversation topic: ${topicTitle}` : '',
        practiceWord ? `Target word the learner is practicing: "${practiceWord}"` : '',
        vocabHint,
        usedWordsNote,
        'Conversation so far:',
        transcript,
        '',
        `Write SpeakEasy's next reply followed by ${META_MARKER} and the single-line JSON.`,
      ]
        .filter(Boolean)
        .join('\n');
    }

    // Use gemini-3.5-flash-lite with minimal thinking for low-latency live conversation.
    const stream = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: promptText,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'minimal',
        },
        stream: true,
        store: false,
      }),
    );

    if (wantsStream) {
      res.status(200);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();
      streamStarted = true;
    }

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    let fullReply = '';
    let pending = '';
    let metaBuffer = '';
    let inMeta = false;
    const holdback = META_MARKER.length + 2;

    for await (const event of stream) {
      if (clientClosed) break;
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        const chunk = event.delta.text;
        if (inMeta) {
          metaBuffer += chunk;
          continue;
        }

        pending += chunk;
        const markerIdx = pending.indexOf(META_MARKER);
        if (markerIdx !== -1) {
          const before = pending.slice(0, markerIdx).replace(/\s+$/, '');
          metaBuffer = pending.slice(markerIdx + META_MARKER.length);
          pending = '';
          inMeta = true;
          if (before) {
            fullReply += before;
            if (wantsStream) sendSse({ type: 'delta', text: before });
          }
        } else if (pending.length > holdback) {
          const emitLen = pending.length - holdback;
          const safeChunk = pending.slice(0, emitLen);
          pending = pending.slice(emitLen);
          fullReply += safeChunk;
          if (wantsStream) sendSse({ type: 'delta', text: safeChunk });
        }
      }
    }

    if (clientClosed) {
      if (!res.writableEnded) res.end();
      return;
    }

    if (!inMeta && pending) {
      const markerIdx = pending.indexOf(META_MARKER);
      if (markerIdx !== -1) {
        fullReply += pending.slice(0, markerIdx);
        metaBuffer = pending.slice(markerIdx + META_MARKER.length);
      } else {
        fullReply += pending;
        if (wantsStream && pending) sendSse({ type: 'delta', text: pending });
      }
    }

    const reply = fullReply.trim();
    if (!reply) {
      if (streamStarted) {
        sendSse({ type: 'error', error: 'SpeakEasy returned an empty message. Please try again.' });
        res.end();
      } else {
        res.status(502).json({ error: 'SpeakEasy returned an empty message. Please try again.' });
      }
      return;
    }

    const meta = parseMetaBlock(metaBuffer);
    const payload = {
      reply,
      vocab: meta.vocab,
      tip: meta.tip,
      replyHints: meta.replyHints,
      suggestedTitle: meta.suggestedTitle,
    };

    if (streamStarted) {
      sendSse({ type: 'done', ...payload });
      res.end();
    } else {
      res.json(payload);
    }
  } catch (err) {
    console.error('[/api/chat] error:', err);
    const { status, message } = formatApiError(err);
    if (streamStarted) {
      sendSse({ type: 'error', error: message });
      if (!res.writableEnded) res.end();
    } else {
      res.status(status).json({ error: message });
    }
  }
});

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: 'No Gemini API key is configured. Please check your key in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required for audio playback.' });
      return;
    }

    const cleanText = rawText.replace(/\*\*/g, '').slice(0, 800);
    const rawVoice = typeof body?.voice === 'string' ? (body.voice as VoiceName) : 'Kore';
    const voice: VoiceName = VALID_VOICES.has(rawVoice) ? rawVoice : 'Kore';
    const rawPace = typeof body?.pace === 'string' ? (body.pace as SpeakingPace) : 'normal';
    const pace: SpeakingPace = VALID_PACES.has(rawPace) ? rawPace : 'normal';

    const style =
      pace === 'slow'
        ? 'Warm, patient English tutor speaking slowly and articulating every word clearly for a language learner'
        : 'Warm, friendly, natural conversational English tutor speaking clearly at a comfortable everyday pace';

    const interaction = await withRetry(() =>
      audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice,
            },
          ],
        },
        store: false,
      }),
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Could not generate speech right now. Please try again.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    });
  } catch (err) {
    console.error('[/api/tts] error:', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/transcribe', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: 'No Gemini API key is configured. Please check your key in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | null;
    const audioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const rawMime = typeof body?.mimeType === 'string' ? body.mimeType.trim() : 'audio/webm';
    const cleanMime = rawMime.split(';')[0].trim().toLowerCase();

    if (!audioBase64 || audioBase64.length < 16) {
      res.status(400).json({ error: 'No recorded audio was received.' });
      return;
    }

    if (!VALID_AUDIO_MIMES.has(cleanMime)) {
      res.status(400).json({ error: 'Unsupported audio format.' });
      return;
    }

    const interaction = await withRetry(() =>
      audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: cleanMime,
          },
          {
            type: 'text',
            text: 'Transcribe the spoken English accurately. Return only the spoken words with normal punctuation and no extra commentary.',
          },
        ],
        store: false,
      }),
    );

    const text = (interaction.output_text ?? '').trim();
    res.json({ text });
  } catch (err) {
    console.error('[/api/transcribe] error:', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpeakEasy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
