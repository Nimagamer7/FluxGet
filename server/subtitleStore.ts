import crypto from 'node:crypto';
import type { SubtitleFormat } from '../src/types.ts';
import {
  buildSrtContent,
  buildSubtitleFilename,
  buildVttContent,
  type TranslatedCue,
} from '../src/utils/subtitles.ts';

interface StoredSubtitleTrack {
  id: string;
  baseFilename: string;
  sourceLanguage: string;
  srtBuffer: Buffer;
  vttBuffer: Buffer;
  createdAt: number;
}

const MAX_STORED_TRACKS = 30;
const TRACK_TTL_MS = 60 * 60 * 1000; // 1 hour

const store = new Map<string, StoredSubtitleTrack>();

function pruneExpiredTracks(): void {
  const now = Date.now();
  for (const [id, track] of store.entries()) {
    if (now - track.createdAt > TRACK_TTL_MS) {
      store.delete(id);
    }
  }
  while (store.size > MAX_STORED_TRACKS) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

export function saveTranslatedTrack(params: {
  baseFilename: string;
  sourceLanguage: string;
  cues: TranslatedCue[];
}): {
  id: string;
  srtFilename: string;
  vttFilename: string;
  srtContent: string;
  vttContent: string;
} {
  pruneExpiredTracks();
  const id = crypto.randomBytes(12).toString('hex');
  const srtContent = buildSrtContent(params.cues);
  const vttContent = buildVttContent(params.cues);
  const safeBase = params.baseFilename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'video';

  store.set(id, {
    id,
    baseFilename: safeBase,
    sourceLanguage: params.sourceLanguage,
    srtBuffer: Buffer.from(srtContent, 'utf8'),
    vttBuffer: Buffer.from(vttContent, 'utf8'),
    createdAt: Date.now(),
  });

  return {
    id,
    srtFilename: buildSubtitleFilename(safeBase, 'fa', 'srt'),
    vttFilename: buildSubtitleFilename(safeBase, 'fa', 'vtt'),
    srtContent,
    vttContent,
  };
}

export function getTranslatedTrack(
  id: string,
  format: SubtitleFormat
): { buffer: Buffer; filename: string; mimeType: string } | null {
  pruneExpiredTracks();
  if (!/^[a-f0-9]{24}$/.test(id)) return null;
  const track = store.get(id);
  if (!track) return null;

  const isVtt = format === 'vtt';
  return {
    buffer: isVtt ? track.vttBuffer : track.srtBuffer,
    filename: buildSubtitleFilename(track.baseFilename, 'fa', isVtt ? 'vtt' : 'srt'),
    mimeType: isVtt ? 'text/vtt; charset=utf-8' : 'application/x-subrip; charset=utf-8',
  };
}
