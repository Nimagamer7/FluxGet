import type { TranslatedCue } from './subtitles';

export const CHUNK_DURATION_SEC = 300; // 5 minutes per audio chunk (~1.2 MB MP3 @ 32 kbps)

export interface ProbeSubtitleStream {
  index: number;
  codecName: string;
  language?: string;
  title?: string;
}

export interface SubtitleChunkResult {
  offsetSec: number;
  cues: TranslatedCue[];
}

export type TranslationJobPhase =
  | 'uploading'
  | 'downloading'
  | 'probing'
  | 'extracting_subtitles'
  | 'extracting_audio'
  | 'translating'
  | 'completed'
  | 'failed'
  | 'cancelled';

const TEXT_SUBTITLE_CODECS = new Set([
  'subrip',
  'srt',
  'ass',
  'ssa',
  'webvtt',
  'vtt',
  'mov_text',
  'text',
  'subviewer',
  'subviewer1',
  'microdvd',
]);

export function isTextSubtitleCodec(codecName: string): boolean {
  return TEXT_SUBTITLE_CODECS.has(codecName.trim().toLowerCase());
}

export function isPersianLanguageTag(lang?: string, title?: string): boolean {
  const combined = `${lang || ''} ${title || ''}`.toLowerCase();
  return /\b(fa|per|fas|farsi|persian)\b|فارسی/.test(combined);
}

/**
 * Selects the best embedded text subtitle stream from an ffprobe result:
 * 1) Embedded Persian subtitle (instant extraction, zero translation needed)
 * 2) Embedded English subtitle (highest translation accuracy & instant timing)
 * 3) First extractable text subtitle stream
 */
export function selectPreferredSubtitleStream(
  streams: ProbeSubtitleStream[]
): { stream: ProbeSubtitleStream; alreadyPersian: boolean } | null {
  const textStreams = streams.filter((s) => isTextSubtitleCodec(s.codecName));
  if (textStreams.length === 0) return null;

  const persian = textStreams.find((s) => isPersianLanguageTag(s.language, s.title));
  if (persian) return { stream: persian, alreadyPersian: true };

  const english = textStreams.find((s) =>
    /\b(en|eng|english)\b/i.test(`${s.language || ''} ${s.title || ''}`)
  );
  if (english) return { stream: english, alreadyPersian: false };

  return { stream: textStreams[0], alreadyPersian: false };
}

/**
 * Offsets timestamps across sequential audio chunks, sorts chronologically,
 * removes duplicate boundary lines, and re-indexes cues sequentially (1..N).
 */
export function shiftAndReindexCues(chunks: SubtitleChunkResult[]): TranslatedCue[] {
  const combined: TranslatedCue[] = [];

  for (const chunk of chunks) {
    const offset = Number.isFinite(chunk.offsetSec) ? Math.max(0, chunk.offsetSec) : 0;
    for (const cue of chunk.cues) {
      const text = cue.text.trim();
      if (!text) continue;
      const startSec = Math.max(0, offset + (Number.isFinite(cue.startSec) ? cue.startSec : 0));
      const rawEnd = offset + (Number.isFinite(cue.endSec) ? cue.endSec : startSec + 2);
      const endSec = rawEnd > startSec ? rawEnd : startSec + 1.2;

      combined.push({
        index: 0,
        startSec,
        endSec,
        sourceText: (cue.sourceText ?? '').trim(),
        text,
      });
    }
  }

  combined.sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec);

  const deduped: TranslatedCue[] = [];
  for (const cue of combined) {
    const prev = deduped[deduped.length - 1];
    if (
      prev &&
      prev.text === cue.text &&
      Math.abs(prev.startSec - cue.startSec) < 0.8
    ) {
      continue;
    }
    deduped.push({
      ...cue,
      index: deduped.length + 1,
    });
  }

  return deduped;
}

export function computeJobProgressPercent(
  phase: TranslationJobPhase,
  completedUnits: number,
  totalUnits: number
): number {
  const ratio = totalUnits > 0 ? Math.min(1, Math.max(0, completedUnits / totalUnits)) : 0;
  switch (phase) {
    case 'uploading':
      return Math.round(ratio * 25);
    case 'downloading':
      return Math.round(ratio * 25);
    case 'probing':
      return 28;
    case 'extracting_subtitles':
      return 34;
    case 'extracting_audio':
      return 32 + Math.round(ratio * 13);
    case 'translating':
      return 45 + Math.round(ratio * 53);
    case 'completed':
      return 100;
    case 'failed':
    case 'cancelled':
      return 0;
  }
}
