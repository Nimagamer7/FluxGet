import { GoogleGenAI } from '@google/genai';
import type { SubtitleCue, TranslatedCue, TranslationStyle } from '../src/utils/subtitles.ts';

const DEFAULT_MODEL = 'gemini-helium';
const MAX_MEDIA_BYTES = 15 * 1024 * 1024; // 15 MB inline limit per chunk
const MAX_SUBTITLE_CUES = 4000;
const CHUNK_SIZE = 60;

export const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/mpeg',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
]);

export interface MediaTranslationResult {
  sourceLanguage: string;
  cues: TranslatedCue[];
}

export interface SubtitleTranslationResult {
  sourceLanguage: string;
  cues: TranslatedCue[];
}

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured on the server.',
      503,
      'missing_key'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export class GeminiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'gemini_error') {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
    this.code = code;
  }
}

function getStyleDirective(style: TranslationStyle): string {
  switch (style) {
    case 'colloquial':
      return (
        'Use natural spoken Persian (محاوره‌ای) appropriate for real films, series, podcasts, and YouTube videos. ' +
        'Translate slang, humor, idioms, and everyday expressions into authentic Persian equivalents that people actually speak.'
      );
    case 'formal':
      return (
        'Use crisp, accurate, standard Persian (رسمی / معیار) suitable for documentaries, lectures, and news broadcasts, ' +
        'preserving technical terms and exact meaning.'
      );
    case 'faithful':
    default:
      return (
        'Translate faithfully and completely into natural, realistic Persian without summarizing, omitting, softening, ' +
        'or bowdlerizing ordinary dialogue, slang, idioms, or emotional tone. Match the speaker register (formal when formal, ' +
        'casual when casual) accurately and keep lines concise for comfortable subtitle reading.'
      );
  }
}

function mapApiError(error: unknown): GeminiServiceError {
  if (error instanceof GeminiServiceError) return error;
  const msg = error instanceof Error ? error.message : String(error);
  const lower = msg.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return new GeminiServiceError(
      'Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
      403,
      'auth_error'
    );
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return new GeminiServiceError(
      'Translation quota or rate limit exceeded. Please wait a moment and try again.',
      429,
      'rate_limited'
    );
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return new GeminiServiceError(
      'Configured translation model was not found.',
      502,
      'model_not_found'
    );
  }
  return new GeminiServiceError(
    `Translation service error: ${msg.slice(0, 240)}`,
    502,
    'upstream_error'
  );
}

async function runWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient =
        msg.includes('503') || msg.includes('500') || msg.includes('timeout') || msg.includes('econnreset');
      if (!isTransient || attempt === maxAttempts) break;
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
  throw mapApiError(lastError);
}

export function normalizeMediaMimeType(rawMime: string, filename = ''): string | null {
  const clean = rawMime.split(';')[0]?.trim().toLowerCase() || '';
  if (clean === 'audio/mp3') return 'audio/mpeg';
  if (clean === 'audio/x-wav') return 'audio/wav';
  if (clean === 'audio/x-m4a' || clean === 'audio/m4a') return 'audio/mp4';
  if (ALLOWED_MEDIA_MIME_TYPES.has(clean)) return clean;

  const lowerName = filename.toLowerCase();
  if (lowerName.endsWith('.mp4') || lowerName.endsWith('.m4v')) return 'video/mp4';
  if (lowerName.endsWith('.webm')) return 'video/webm';
  if (lowerName.endsWith('.mov')) return 'video/quicktime';
  if (lowerName.endsWith('.ogv')) return 'video/ogg';
  if (lowerName.endsWith('.mp3')) return 'audio/mpeg';
  if (lowerName.endsWith('.wav')) return 'audio/wav';
  if (lowerName.endsWith('.m4a')) return 'audio/mp4';
  if (lowerName.endsWith('.ogg') || lowerName.endsWith('.opus')) return 'audio/ogg';
  if (lowerName.endsWith('.aac')) return 'audio/aac';
  if (lowerName.endsWith('.flac')) return 'audio/flac';
  return null;
}

export function validateMediaByteSize(byteLength: number): void {
  if (byteLength <= 0) {
    throw new GeminiServiceError('Uploaded media file is empty.', 400, 'empty_media');
  }
  if (byteLength > MAX_MEDIA_BYTES) {
    throw new GeminiServiceError(
      'Media exceeds the 15 MB direct translation limit. Upload a shorter clip, an audio-only track, or translate its .srt/.vtt subtitle file instead.',
      413,
      'media_too_large'
    );
  }
}

export async function translateMediaToPersian(params: {
  mediaBuffer: Buffer;
  mimeType: string;
  style: TranslationStyle;
}): Promise<MediaTranslationResult> {
  validateMediaByteSize(params.mediaBuffer.length);
  const ai = getGeminiClient();
  const modality: 'video' | 'audio' = params.mimeType.startsWith('video/') ? 'video' : 'audio';
  const base64Data = params.mediaBuffer.toString('base64');

  const systemInstruction = [
    'You are an expert multilingual film, series, and documentary subtitle translator.',
    'Listen carefully to ALL spoken dialogue in the provided media, auto-detect its language (English, Japanese, Korean, Arabic, Turkish, French, German, Spanish, Russian, Chinese, Hindi, or any other language), transcribe each utterance accurately, and translate it into natural, idiomatic Persian (فارسی).',
    getStyleDirective(params.style),
    'Preserve accurate startSec and endSec timestamps aligned with the actual audio timeline.',
    'Return ONLY valid JSON matching the requested schema. Do NOT fabricate dialogue if the media is silent—return an empty cues array instead.',
    'Use standard Persian characters (ی and ک) and proper punctuation.',
  ].join(' ');

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction: systemInstruction,
      input: [
        {
          type: modality,
          mime_type: params.mimeType,
          data: base64Data,
        },
        {
          type: 'text',
          text: 'Detect the spoken language, transcribe every spoken line with accurate timestamps in seconds, and translate each line faithfully into Persian.',
        },
      ],
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            sourceLanguage: {
              type: 'string',
              description: 'Detected spoken language name in English (e.g., English, Japanese, Turkish, Spanish, None).',
            },
            cues: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  startSec: { type: 'number', description: 'Cue start timestamp in seconds.' },
                  endSec: { type: 'number', description: 'Cue end timestamp in seconds.' },
                  sourceText: { type: 'string', description: 'Exact transcribed line in the original language.' },
                  persianText: { type: 'string', description: 'Faithful, natural Persian translation of the line.' },
                },
                required: ['startSec', 'endSec', 'sourceText', 'persianText'],
              },
            },
          },
          required: ['sourceLanguage', 'cues'],
        },
      },
      store: false,
    })
  );

  const rawJson = interaction.output_text?.trim();
  if (!rawJson) {
    throw new GeminiServiceError('Model returned an empty response.', 502, 'empty_response');
  }

  let parsed: {
    sourceLanguage?: string;
    cues?: Array<{ startSec?: number; endSec?: number; sourceText?: string; persianText?: string }>;
  };
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new GeminiServiceError('Failed to parse structured translation response.', 502, 'parse_error');
  }

  const rawCues = Array.isArray(parsed.cues) ? parsed.cues : [];
  const cues: TranslatedCue[] = rawCues
    .filter((c) => c && (c.persianText || '').trim().length > 0)
    .map((c, idx) => {
      const startSec = Math.max(0, Number.isFinite(Number(c.startSec)) ? Number(c.startSec) : idx * 3);
      const rawEnd = Number.isFinite(Number(c.endSec)) ? Number(c.endSec) : startSec + 2.5;
      const endSec = rawEnd > startSec ? rawEnd : startSec + 1.5;
      return {
        index: idx + 1,
        startSec,
        endSec,
        sourceText: String(c.sourceText ?? '').trim(),
        text: String(c.persianText ?? '').trim(),
      };
    });

  return {
    sourceLanguage: String(parsed.sourceLanguage || 'Unknown').trim(),
    cues,
  };
}

export async function translateCuesToPersian(params: {
  cues: SubtitleCue[];
  style: TranslationStyle;
  signal?: AbortSignal;
  onBatchProgress?: (completed: number, total: number, detectedLang?: string) => void;
}): Promise<SubtitleTranslationResult> {
  if (params.cues.length === 0) {
    throw new GeminiServiceError('No valid subtitle cues were found.', 400, 'no_cues');
  }
  if (params.cues.length > MAX_SUBTITLE_CUES) {
    throw new GeminiServiceError(
      `Subtitle file has ${params.cues.length} cues (maximum ${MAX_SUBTITLE_CUES} per job). Split the file into smaller parts and try again.`,
      413,
      'too_many_cues'
    );
  }

  const ai = getGeminiClient();
  const systemInstruction = [
    'You are an expert multilingual film, series, and documentary subtitle translator.',
    'Auto-detect the source language of the provided subtitle cues and translate EVERY cue faithfully into natural, idiomatic Persian (فارسی).',
    getStyleDirective(params.style),
    'Keep every cue index aligned 1-to-1 with the input array. Do NOT merge, drop, skip, or reorder cues.',
    'Preserve line breaks sparingly when helpful for readability, and use standard Persian characters (ی and ک).',
  ].join(' ');

  const translatedByIndex = new Map<number, string>();
  let detectedLanguage = 'Unknown';
  const totalBatches = Math.ceil(params.cues.length / CHUNK_SIZE);

  for (let offset = 0, batchIdx = 0; offset < params.cues.length; offset += CHUNK_SIZE, batchIdx += 1) {
    if (params.signal?.aborted) {
      throw new DOMException('Cancelled', 'AbortError');
    }
    const chunk = params.cues.slice(offset, offset + CHUNK_SIZE);
    const payload = chunk.map((cue) => ({
      index: cue.index,
      text: cue.text,
    }));

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: DEFAULT_MODEL,
        system_instruction: systemInstruction,
        input: JSON.stringify({ cues: payload }),
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              sourceLanguage: {
                type: 'string',
                description: 'Detected source language name in English (e.g., English, Japanese, French).',
              },
              translations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    index: { type: 'integer', description: 'Exact matching index from input cue.' },
                    persianText: { type: 'string', description: 'Faithful, natural Persian translation.' },
                  },
                  required: ['index', 'persianText'],
                },
              },
            },
            required: ['sourceLanguage', 'translations'],
          },
        },
        store: false,
      })
    );

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      throw new GeminiServiceError('Model returned an empty translation batch.', 502, 'empty_response');
    }

    let parsed: {
      sourceLanguage?: string;
      translations?: Array<{ index?: number; persianText?: string }>;
    };
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new GeminiServiceError('Failed to parse subtitle translation response.', 502, 'parse_error');
    }

    if (offset === 0 && parsed.sourceLanguage) {
      detectedLanguage = String(parsed.sourceLanguage).trim();
    }

    if (Array.isArray(parsed.translations)) {
      for (const item of parsed.translations) {
        if (typeof item?.index === 'number' && typeof item.persianText === 'string') {
          translatedByIndex.set(item.index, item.persianText.trim());
        }
      }
    }

    if (params.onBatchProgress) {
      params.onBatchProgress(batchIdx + 1, totalBatches, detectedLanguage);
    }
  }

  const cues: TranslatedCue[] = params.cues.map((cue) => ({
    index: cue.index,
    startSec: cue.startSec,
    endSec: cue.endSec,
    sourceText: cue.text,
    text: translatedByIndex.get(cue.index) || cue.text,
  }));

  return {
    sourceLanguage: detectedLanguage,
    cues,
  };
}
