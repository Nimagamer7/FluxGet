import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable, Transform } from 'node:stream';
import { safeFetchWithRedirects, parseContentDispositionFilename, sanitizeHeaderFilename } from './urlGuard.ts';
import { extractAudioChunksMp3, extractEmbeddedSubtitleSrt, probeMediaFile } from './mediaProcessor.ts';
import { translateCuesToPersian, translateMediaToPersian, GeminiServiceError } from './gemini.ts';
import { saveTranslatedTrack } from './subtitleStore.ts';
import {
  parseSubtitleCues,
  type TranslatedCue,
  type TranslationStyle,
} from '../src/utils/subtitles.ts';
import {
  CHUNK_DURATION_SEC,
  computeJobProgressPercent,
  selectPreferredSubtitleStream,
  shiftAndReindexCues,
  type SubtitleChunkResult,
  type TranslationJobPhase,
} from '../src/utils/subtitleMerge.ts';

export const MAX_LARGE_MEDIA_BYTES = 4 * 1024 * 1024 * 1024; // 4 GB ceiling
const MAX_ACTIVE_JOBS = 4;
const JOB_TTL_MS = 60 * 60 * 1000; // 1 hour

export interface TranslationJobResult {
  id: string;
  sourceLanguage: string;
  cues: TranslatedCue[];
  srtFilename: string;
  vttFilename: string;
  srtUrl: string;
  vttUrl: string;
  usedEmbeddedSub: boolean;
}

export interface TranslationJobSnapshot {
  jobId: string;
  phase: TranslationJobPhase;
  percent: number;
  completedUnits: number;
  totalUnits: number;
  durationSec: number;
  sourceLanguage: string;
  filename: string;
  usedEmbeddedSub: boolean;
  error?: string;
  result?: TranslationJobResult;
  createdAt: number;
}

interface InternalJob extends TranslationJobSnapshot {
  controller: AbortController;
  jobDir: string | null;
}

const jobs = new Map<string, InternalJob>();

function pruneOldJobs(): void {
  const now = Date.now();
  for (const [id, job] of jobs.entries()) {
    const isTerminal = job.phase === 'completed' || job.phase === 'failed' || job.phase === 'cancelled';
    if (isTerminal && now - job.createdAt > JOB_TTL_MS) {
      jobs.delete(id);
    }
  }
}

function countActiveJobs(): number {
  let count = 0;
  for (const job of jobs.values()) {
    if (
      job.phase !== 'completed' &&
      job.phase !== 'failed' &&
      job.phase !== 'cancelled'
    ) {
      count += 1;
    }
  }
  return count;
}

async function cleanupDir(dir: string | null): Promise<void> {
  if (!dir) return;
  try {
    await fs.promises.rm(dir, { recursive: true, force: true });
  } catch {
    // Ignore best-effort temp cleanup error
  }
}

function setPhase(
  job: InternalJob,
  phase: TranslationJobPhase,
  completedUnits = 0,
  totalUnits = 0
): void {
  job.phase = phase;
  job.completedUnits = completedUnits;
  job.totalUnits = totalUnits;
  job.percent = computeJobProgressPercent(phase, completedUnits, totalUnits);
}

function toSnapshot(job: InternalJob): TranslationJobSnapshot {
  return {
    jobId: job.jobId,
    phase: job.phase,
    percent: job.percent,
    completedUnits: job.completedUnits,
    totalUnits: job.totalUnits,
    durationSec: job.durationSec,
    sourceLanguage: job.sourceLanguage,
    filename: job.filename,
    usedEmbeddedSub: job.usedEmbeddedSub,
    error: job.error,
    result: job.result,
    createdAt: job.createdAt,
  };
}

export function getTranslationJob(jobId: string): TranslationJobSnapshot | null {
  pruneOldJobs();
  if (!/^[a-f0-9]{24}$/.test(jobId)) return null;
  const job = jobs.get(jobId);
  return job ? toSnapshot(job) : null;
}

export async function cancelTranslationJob(jobId: string): Promise<boolean> {
  if (!/^[a-f0-9]{24}$/.test(jobId)) return false;
  const job = jobs.get(jobId);
  if (!job) return false;
  if (job.phase === 'completed' || job.phase === 'failed' || job.phase === 'cancelled') {
    return true;
  }
  job.controller.abort();
  setPhase(job, 'cancelled');
  await cleanupDir(job.jobDir);
  job.jobDir = null;
  return true;
}

async function createTempJobDir(): Promise<string> {
  return fs.promises.mkdtemp(path.join(os.tmpdir(), 'fluxget-sub-'));
}

async function processLocalVideoFile(
  job: InternalJob,
  mediaPath: string,
  style: TranslationStyle
): Promise<void> {
  const signal = job.controller.signal;
  const jobDir = job.jobDir!;

  // 1) Inspect container streams with ffprobe
  setPhase(job, 'probing');
  const probe = await probeMediaFile(mediaPath, jobDir, signal);
  job.durationSec = probe.durationSec;

  // 2) Fast path: check for embedded text subtitle tracks (instant extraction for MKV/MP4!)
  const preferredSub = selectPreferredSubtitleStream(probe.subtitleStreams);
  if (preferredSub) {
    setPhase(job, 'extracting_subtitles');
    try {
      const srtRaw = await extractEmbeddedSubtitleSrt(
        mediaPath,
        preferredSub.stream.index,
        jobDir,
        signal
      );
      const parsedCues = parseSubtitleCues(srtRaw);
      if (parsedCues.length > 0) {
        // Delete multi-GB source video immediately — we already have the exact subtitle cues!
        await fs.promises.rm(mediaPath, { force: true }).catch(() => {});

        if (preferredSub.alreadyPersian) {
          const cues: TranslatedCue[] = parsedCues.map((c) => ({
            ...c,
            sourceText: c.text,
          }));
          const stored = saveTranslatedTrack({
            baseFilename: job.filename,
            sourceLanguage: 'Persian',
            cues,
          });
          job.sourceLanguage = 'Persian';
          job.usedEmbeddedSub = true;
          job.result = {
            id: stored.id,
            sourceLanguage: 'Persian',
            cues,
            srtFilename: stored.srtFilename,
            vttFilename: stored.vttFilename,
            srtUrl: `/api/subtitle/translated/${stored.id}?format=srt`,
            vttUrl: `/api/subtitle/translated/${stored.id}?format=vtt`,
            usedEmbeddedSub: true,
          };
          setPhase(job, 'completed', 1, 1);
          return;
        }

        // Translate embedded foreign softsub in 60-cue batches with real live progress
        job.usedEmbeddedSub = true;
        setPhase(job, 'translating', 0, Math.max(1, Math.ceil(parsedCues.length / 60)));
        const translated = await translateCuesToPersian({
          cues: parsedCues,
          style,
          signal,
          onBatchProgress: (done, total, lang) => {
            if (lang) job.sourceLanguage = lang;
            setPhase(job, 'translating', done, total);
          },
        });
        const stored = saveTranslatedTrack({
          baseFilename: job.filename,
          sourceLanguage: translated.sourceLanguage,
          cues: translated.cues,
        });
        job.sourceLanguage = translated.sourceLanguage;
        job.result = {
          id: stored.id,
          sourceLanguage: translated.sourceLanguage,
          cues: translated.cues,
          srtFilename: stored.srtFilename,
          vttFilename: stored.vttFilename,
          srtUrl: `/api/subtitle/translated/${stored.id}?format=srt`,
          vttUrl: `/api/subtitle/translated/${stored.id}?format=vtt`,
          usedEmbeddedSub: true,
        };
        setPhase(job, 'completed', 1, 1);
        return;
      }
    } catch (subErr) {
      if (signal.aborted) throw subErr;
      // Fall through cleanly to full audio extraction if embedded subtitle extraction failed
    }
  }

  if (!probe.hasAudio) {
    throw new Error('This video has no audio track and no extractable subtitle stream.');
  }

  // 3) Extract compact 16 kHz mono MP3 chunks (5 min each, ~1.2 MB per chunk)
  setPhase(job, 'extracting_audio', 0, 100);
  const chunkPaths = await extractAudioChunksMp3({
    mediaPath,
    jobDir,
    chunkDurationSec: CHUNK_DURATION_SEC,
    durationSec: probe.durationSec,
    signal,
    onProgress: (ratio) => {
      setPhase(job, 'extracting_audio', Math.round(ratio * 100), 100);
    },
  });

  // Free disk immediately by deleting the multi-GB source video once audio chunks are ready
  await fs.promises.rm(mediaPath, { force: true }).catch(() => {});

  if (chunkPaths.length === 0) {
    throw new Error('Audio extraction produced no playable chunks.');
  }

  // 4) Transcribe & faithfully translate every 5-minute chunk into Persian
  setPhase(job, 'translating', 0, chunkPaths.length);
  const chunkResults: SubtitleChunkResult[] = [];
  let detectedLang = 'Unknown';

  for (let i = 0; i < chunkPaths.length; i += 1) {
    if (signal.aborted) {
      throw new DOMException('Cancelled', 'AbortError');
    }
    const chunkPath = chunkPaths[i];
    const buffer = await fs.promises.readFile(chunkPath);
    const res = await translateMediaToPersian({
      mediaBuffer: buffer,
      mimeType: 'audio/mpeg',
      style,
    });
    if (detectedLang === 'Unknown' && res.sourceLanguage && res.sourceLanguage !== 'None') {
      detectedLang = res.sourceLanguage;
      job.sourceLanguage = detectedLang;
    }
    chunkResults.push({
      offsetSec: i * CHUNK_DURATION_SEC,
      cues: res.cues,
    });
    // Remove processed chunk promptly to keep disk footprint tiny
    await fs.promises.rm(chunkPath, { force: true }).catch(() => {});
    setPhase(job, 'translating', i + 1, chunkPaths.length);
  }

  const mergedCues = shiftAndReindexCues(chunkResults);
  const stored = saveTranslatedTrack({
    baseFilename: job.filename,
    sourceLanguage: detectedLang,
    cues: mergedCues,
  });

  job.sourceLanguage = detectedLang;
  job.result = {
    id: stored.id,
    sourceLanguage: detectedLang,
    cues: mergedCues,
    srtFilename: stored.srtFilename,
    vttFilename: stored.vttFilename,
    srtUrl: `/api/subtitle/translated/${stored.id}?format=srt`,
    vttUrl: `/api/subtitle/translated/${stored.id}?format=vtt`,
    usedEmbeddedSub: false,
  };
  setPhase(job, 'completed', chunkPaths.length, chunkPaths.length);
}

export async function startUrlTranslationJob(params: {
  mediaUrl: string;
  filename?: string;
  style: TranslationStyle;
}): Promise<TranslationJobSnapshot> {
  pruneOldJobs();
  if (countActiveJobs() >= MAX_ACTIVE_JOBS) {
    throw new GeminiServiceError(
      'Too many active translation jobs right now. Wait for one to finish or cancel it.',
      429,
      'too_many_jobs'
    );
  }

  const jobId = crypto.randomBytes(12).toString('hex');
  const controller = new AbortController();
  const jobDir = await createTempJobDir();

  const job: InternalJob = {
    jobId,
    phase: 'downloading',
    percent: 0,
    completedUnits: 0,
    totalUnits: 0,
    durationSec: 0,
    sourceLanguage: 'Unknown',
    filename: sanitizeHeaderFilename(params.filename || 'video.mp4'),
    usedEmbeddedSub: false,
    controller,
    jobDir,
    createdAt: Date.now(),
  };
  jobs.set(jobId, job);

  // Run pipeline asynchronously in background
  void (async () => {
    try {
      const { response, finalUrl } = await safeFetchWithRedirects(params.mediaUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'User-Agent': 'FluxGetDownloadManager/1.0' },
      });

      if (!response.ok) {
        if (response.body) void response.body.cancel().catch(() => {});
        throw new Error(`Source server returned HTTP ${response.status}.`);
      }

      const headerName = parseContentDispositionFilename(
        response.headers.get('content-disposition')
      );
      if (headerName) {
        job.filename = sanitizeHeaderFilename(headerName);
      } else if (!params.filename) {
        try {
          const seg = new URL(finalUrl).pathname.split('/').filter(Boolean).pop();
          if (seg) job.filename = sanitizeHeaderFilename(decodeURIComponent(seg));
        } catch {
          // Keep default name
        }
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        if (response.body) void response.body.cancel().catch(() => {});
        throw new Error('URL returned a webpage (HTML), not a direct video or audio stream.');
      }

      const declaredTotal = Number.parseInt(response.headers.get('content-length') || '', 10);
      const totalBytes = Number.isFinite(declaredTotal) && declaredTotal > 0 ? declaredTotal : 0;
      if (totalBytes > MAX_LARGE_MEDIA_BYTES) {
        if (response.body) void response.body.cancel().catch(() => {});
        throw new Error('Remote video exceeds the 4 GB maximum limit.');
      }

      if (!response.body) {
        throw new Error('Remote server returned an empty media stream.');
      }

      const ext = path.extname(job.filename).replace(/[^a-zA-Z0-9.]/g, '') || '.mp4';
      const mediaPath = path.join(jobDir, `source${ext}`);
      let downloaded = 0;

      const meter = new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          downloaded += chunk.length;
          if (downloaded > MAX_LARGE_MEDIA_BYTES) {
            callback(new Error('Remote video exceeded the 4 GB safety limit.'));
            return;
          }
          setPhase(job, 'downloading', downloaded, totalBytes || downloaded);
          callback(null, chunk);
        },
      });

      const nodeStream = Readable.fromWeb(
        response.body as unknown as import('node:stream/web').ReadableStream
      );
      await pipeline(nodeStream, meter, fs.createWriteStream(mediaPath), {
        signal: controller.signal,
      });

      await processLocalVideoFile(job, mediaPath, params.style);
    } catch (err) {
      if (controller.signal.aborted) {
        setPhase(job, 'cancelled');
      } else {
        job.error =
          err instanceof Error ? err.message : 'Unable to process remote media.';
        setPhase(job, 'failed');
      }
    } finally {
      await cleanupDir(job.jobDir);
      job.jobDir = null;
    }
  })();

  return toSnapshot(job);
}

export async function startUploadedFileTranslationJob(params: {
  mediaPath: string;
  jobDir: string;
  filename: string;
  style: TranslationStyle;
}): Promise<TranslationJobSnapshot> {
  pruneOldJobs();
  if (countActiveJobs() >= MAX_ACTIVE_JOBS) {
    await cleanupDir(params.jobDir);
    throw new GeminiServiceError(
      'Too many active translation jobs right now. Wait for one to finish or cancel it.',
      429,
      'too_many_jobs'
    );
  }

  const jobId = crypto.randomBytes(12).toString('hex');
  const controller = new AbortController();

  const job: InternalJob = {
    jobId,
    phase: 'probing',
    percent: 26,
    completedUnits: 0,
    totalUnits: 0,
    durationSec: 0,
    sourceLanguage: 'Unknown',
    filename: sanitizeHeaderFilename(params.filename || 'video.mp4'),
    usedEmbeddedSub: false,
    controller,
    jobDir: params.jobDir,
    createdAt: Date.now(),
  };
  jobs.set(jobId, job);

  void (async () => {
    try {
      await processLocalVideoFile(job, params.mediaPath, params.style);
    } catch (err) {
      if (controller.signal.aborted) {
        setPhase(job, 'cancelled');
      } else {
        job.error = err instanceof Error ? err.message : 'Unable to process uploaded media.';
        setPhase(job, 'failed');
      }
    } finally {
      await cleanupDir(job.jobDir);
      job.jobDir = null;
    }
  })();

  return toSnapshot(job);
}
