import type { SubtitleFormat } from '../types';

export interface SubtitleCue {
  index: number;
  startSec: number;
  endSec: number;
  text: string;
}

export function formatTimestampSrt(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.round(safe * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function formatTimestampVtt(seconds: number): string {
  return formatTimestampSrt(seconds).replace(',', '.');
}

export function buildSrtContent(cues: SubtitleCue[]): string {
  return cues
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatTimestampSrt(cue.startSec)} --> ${formatTimestampSrt(cue.endSec)}\n${cue.text}\n`
    )
    .join('\n');
}

export function buildVttContent(cues: SubtitleCue[]): string {
  const body = cues
    .map(
      (cue) =>
        `${formatTimestampVtt(cue.startSec)} --> ${formatTimestampVtt(cue.endSec)}\n${cue.text}\n`
    )
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

function parseTimestampToken(token: string): number {
  const normalized = token.trim().replace(',', '.');
  const parts = normalized.split(':');
  if (parts.length === 3) {
    const h = Number.parseFloat(parts[0]) || 0;
    const m = Number.parseFloat(parts[1]) || 0;
    const s = Number.parseFloat(parts[2]) || 0;
    return h * 3600 + m * 60 + s;
  }
  if (parts.length === 2) {
    const m = Number.parseFloat(parts[0]) || 0;
    const s = Number.parseFloat(parts[1]) || 0;
    return m * 60 + s;
  }
  return Number.parseFloat(normalized) || 0;
}

export function parseWebVttCues(rawText: string): SubtitleCue[] {
  const clean = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const blocks = clean.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  let idx = 1;

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;
    if (lines[0].toUpperCase().startsWith('WEBVTT') || lines[0].startsWith('NOTE')) continue;

    const timingLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timingLineIdx === -1) continue;

    const timingMatch = lines[timingLineIdx].match(
      /^(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3})/
    );
    if (!timingMatch) continue;

    const text = lines.slice(timingLineIdx + 1).join('\n').trim();
    if (!text) continue;

    cues.push({
      index: idx,
      startSec: parseTimestampToken(timingMatch[1]),
      endSec: parseTimestampToken(timingMatch[2]),
      text,
    });
    idx += 1;
  }

  return cues;
}

export function getActiveSubtitleCue(cues: SubtitleCue[], currentTimeSec: number): SubtitleCue | null {
  for (const cue of cues) {
    if (currentTimeSec >= cue.startSec && currentTimeSec <= cue.endSec) {
      return cue;
    }
  }
  return null;
}

export function buildSubtitleFilename(
  videoFilename: string,
  lang = 'fa',
  format: SubtitleFormat = 'srt'
): string {
  const base = videoFilename.replace(/\.[^.]+$/, '') || 'video';
  const safeLang = lang.replace(/[^a-zA-Z0-9_-]/g, '') || 'fa';
  const ext = format === 'vtt' ? 'vtt' : 'srt';
  return `${base}.${safeLang}.${ext}`;
}

export function buildSampleSubtitleUrl(sampleId: string, format: SubtitleFormat = 'srt'): string {
  const ext = format === 'vtt' ? 'vtt' : 'srt';
  return `/api/subtitle/${encodeURIComponent(sampleId)}?lang=fa&format=${ext}`;
}

export type TranslationStyle = 'faithful' | 'colloquial' | 'formal';

export interface TranslatedCue extends SubtitleCue {
  sourceText: string;
}

export function buildTranslatedSubtitleUrl(id: string, format: SubtitleFormat = 'srt'): string {
  const ext = format === 'vtt' ? 'vtt' : 'srt';
  return `/api/subtitle/translated/${encodeURIComponent(id)}?format=${ext}`;
}

export function formatPlaybackTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Parses both WebVTT (.vtt) and SubRip (.srt) subtitle text into normalized cues,
 * preserving exact start/end timestamps and stripping BOM / CRLF / sequence numbers.
 */
export function parseSubtitleCues(rawText: string): SubtitleCue[] {
  return parseWebVttCues(rawText);
}
