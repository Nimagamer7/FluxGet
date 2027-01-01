import type { SubtitleFormat } from '../types';
import type { TranslatedCue, TranslationStyle } from './subtitles';
import type { TranslationJobPhase } from './subtitleMerge';

export interface AutoTranslatePlanInput {
  mediaUrl: string;
  subtitleUrl?: string;
  subtitleLang?: string;
  filename: string;
  isSample?: boolean;
  style?: TranslationStyle;
}

export type AutoTranslatePlan =
  | { action: 'use_existing_fa'; subtitleUrl: string }
  | {
      action: 'translate_subtitle';
      endpoint: '/api/translate/subtitles';
      body: { subtitleUrl: string; filename: string; style: TranslationStyle };
    }
  | {
      action: 'translate_media';
      endpoint: '/api/translate/jobs/url';
      body: { mediaUrl: string; filename: string; style: TranslationStyle };
    }
  | { action: 'none' };

export interface AutoTranslateSuccess {
  id: string;
  sourceLanguage: string;
  cues: TranslatedCue[];
  srtFilename: string;
  vttFilename: string;
  srtUrl: string;
  vttUrl: string;
  usedEmbeddedSub?: boolean;
}

export interface TranslationJobStatus {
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
  result?: AutoTranslateSuccess;
}

function isPersianLangOrUrl(lang?: string, url?: string): boolean {
  if (lang && /^(fa|per|fas|farsi|persian)$/i.test(lang.trim())) return true;
  if (!url) return false;
  if (url.startsWith('/api/subtitle/')) return true;
  return /[._-](fa|per|fas|farsi|persian)(?:[._-]|$)/i.test(url);
}

/**
 * Chooses the fastest, most accurate path for attaching Persian subtitles to any video:
 * 1) Already-Persian subtitle track -> reuse directly
 * 2) Non-Persian subtitle track -> translate exact timestamps via /api/translate/subtitles
 * 3) Direct external http/https video (up to 4 GB) -> run ffmpeg chunked job via /api/translate/jobs/url
 */
export function resolveAutoTranslateRequest(input: AutoTranslatePlanInput): AutoTranslatePlan {
  const style: TranslationStyle = input.style ?? 'faithful';
  const cleanSub = input.subtitleUrl?.trim() || '';
  const cleanMedia = input.mediaUrl.trim();

  if (cleanSub && isPersianLangOrUrl(input.subtitleLang, cleanSub)) {
    return { action: 'use_existing_fa', subtitleUrl: cleanSub };
  }

  if (cleanSub && /^https?:\/\//i.test(cleanSub)) {
    return {
      action: 'translate_subtitle',
      endpoint: '/api/translate/subtitles',
      body: {
        subtitleUrl: cleanSub,
        filename: input.filename,
        style,
      },
    };
  }

  if (!input.isSample && /^https?:\/\//i.test(cleanMedia)) {
    return {
      action: 'translate_media',
      endpoint: '/api/translate/jobs/url',
      body: {
        mediaUrl: cleanMedia,
        filename: input.filename,
        style,
      },
    };
  }

  return { action: 'none' };
}

export function getTranslatedDownloadUrl(
  result: AutoTranslateSuccess,
  format: SubtitleFormat
): { url: string; filename: string; mimeType: string } {
  const isVtt = format === 'vtt';
  return {
    url: isVtt ? result.vttUrl : result.srtUrl,
    filename: isVtt ? result.vttFilename : result.srtFilename,
    mimeType: isVtt ? 'text/vtt' : 'application/x-subrip',
  };
}

function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Cancelled', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Cancelled', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function pollTranslationJob(
  jobId: string,
  options?: {
    signal?: AbortSignal;
    onProgress?: (job: TranslationJobStatus) => void;
    intervalMs?: number;
  }
): Promise<{ ok: true; data: AutoTranslateSuccess } | { ok: false; error: string }> {
  const intervalMs = options?.intervalMs ?? 1200;
  try {
    while (true) {
      if (options?.signal?.aborted) {
        return { ok: false, error: 'Cancelled' };
      }
      const res = await fetch(`/api/translate/jobs/${encodeURIComponent(jobId)}`, {
        signal: options?.signal,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        job?: TranslationJobStatus;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.job) {
        return { ok: false, error: json.error || 'Unable to check translation job status.' };
      }
      const job = json.job;
      options?.onProgress?.(job);

      if (job.phase === 'completed' && job.result) {
        return { ok: true, data: job.result };
      }
      if (job.phase === 'failed') {
        return { ok: false, error: job.error || 'Translation job failed.' };
      }
      if (job.phase === 'cancelled') {
        return { ok: false, error: 'Cancelled' };
      }

      await sleepAbortable(intervalMs, options?.signal);
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      void fetch(`/api/translate/jobs/${encodeURIComponent(jobId)}/cancel`, { method: 'POST' }).catch(
        () => {}
      );
      return { ok: false, error: 'Cancelled' };
    }
    return { ok: false, error: 'Network error while polling translation job.' };
  }
}

export async function executeAutoTranslate(
  plan: Exclude<AutoTranslatePlan, { action: 'use_existing_fa' } | { action: 'none' }>,
  signal?: AbortSignal,
  onProgress?: (job: TranslationJobStatus) => void
): Promise<{ ok: true; data: AutoTranslateSuccess } | { ok: false; error: string }> {
  try {
    if (plan.action === 'translate_media') {
      const res = await fetch(plan.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(plan.body),
        signal,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        job?: TranslationJobStatus;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.job) {
        return { ok: false, error: json.error || 'Failed to start full-video translation.' };
      }
      onProgress?.(json.job);
      return pollTranslationJob(json.job.jobId, { signal, onProgress });
    }

    const res = await fetch(plan.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(plan.body),
      signal,
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
    } & Partial<AutoTranslateSuccess>;
    if (!res.ok || !data.ok || !data.id) {
      return { ok: false, error: data.error || 'Auto-translation failed.' };
    }
    return {
      ok: true,
      data: {
        id: data.id,
        sourceLanguage: data.sourceLanguage || 'Unknown',
        cues: Array.isArray(data.cues) ? data.cues : [],
        srtFilename: data.srtFilename || 'video.fa.srt',
        vttFilename: data.vttFilename || 'video.fa.vtt',
        srtUrl: data.srtUrl || `/api/subtitle/translated/${data.id}?format=srt`,
        vttUrl: data.vttUrl || `/api/subtitle/translated/${data.id}?format=vtt`,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, error: 'Cancelled' };
    }
    return { ok: false, error: 'Network error during auto-translation.' };
  }
}
