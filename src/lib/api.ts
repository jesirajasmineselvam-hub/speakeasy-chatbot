import type { ChatApiResponse, EnglishLevel, SpeakingPace, VoiceName } from '../types';

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (data && typeof data.error === 'string' && data.error.trim()) {
      return data.error.trim();
    }
  } catch {
    // Ignore non-JSON error payloads.
  }
  return fallback;
}

const CHAT_TIMEOUT_MS = 20_000;

export async function requestChatReply(
  payload: {
    mode?: 'reply' | 'open';
    level: EnglishLevel;
    messages: Array<{ role: 'user' | 'assistant'; text: string }>;
    topicTitle?: string;
    practiceWord?: string;
    turnsSinceLastVocab?: number;
    usedWords?: string[];
  },
  options?: {
    onDelta?: (chunk: string) => void;
    signal?: AbortSignal;
  },
): Promise<ChatApiResponse> {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CHAT_TIMEOUT_MS);

  const forwardAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    options.signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const message = await parseErrorMessage(
        response,
        'Could not reach SpeakEasy right now. Please try again.',
      );
      throw new Error(message);
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/event-stream') || !response.body) {
      return (await response.json()) as ChatApiResponse;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult: ChatApiResponse | null = null;
    let streamError: string | null = null;

    const processEventBlock = (block: string) => {
      const lines = block.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr) continue;
        try {
          const event = JSON.parse(jsonStr) as
            | { type: 'delta'; text?: string }
            | ({ type: 'done' } & ChatApiResponse)
            | { type: 'error'; error?: string };

          if (event.type === 'delta' && event.text) {
            options?.onDelta?.(event.text);
          } else if (event.type === 'done') {
            finalResult = {
              reply: event.reply,
              vocab: event.vocab,
              tip: event.tip,
              replyHints: Array.isArray(event.replyHints) ? event.replyHints : [],
              suggestedTitle: event.suggestedTitle || '',
            };
          } else if (event.type === 'error') {
            streamError = event.error || 'SpeakEasy ran into a problem. Please try again.';
          }
        } catch {
          // Ignore malformed keepalive chunks.
        }
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() || '';
      for (const part of parts) {
        processEventBlock(part);
      }
    }

    const tail = buffer + decoder.decode();
    if (tail.trim()) {
      processEventBlock(tail);
    }

    if (streamError) {
      throw new Error(streamError);
    }
    if (!finalResult) {
      throw new Error('The reply was interrupted before finishing. Please try again.');
    }

    return finalResult;
  } catch (err) {
    if (timedOut) {
      throw new Error('SpeakEasy took too long to respond. Please tap Try again.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
    if (options?.signal) {
      options.signal.removeEventListener('abort', forwardAbort);
    }
  }
}

export async function requestSpeechAudio(payload: {
  text: string;
  pace: SpeakingPace;
  voice: VoiceName;
}): Promise<{ audioBase64: string; mimeType: string }> {
  const response = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      'Audio playback is unavailable right now. Please try again.',
    );
    throw new Error(message);
  }

  return (await response.json()) as { audioBase64: string; mimeType: string };
}

export async function requestTranscription(payload: {
  audioBase64: string;
  mimeType: string;
}): Promise<{ text: string }> {
  const response = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const message = await parseErrorMessage(
      response,
      'Could not transcribe your recording. Please try again.',
    );
    throw new Error(message);
  }

  return (await response.json()) as { text: string };
}
