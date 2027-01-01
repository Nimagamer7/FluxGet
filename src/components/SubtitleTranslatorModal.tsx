import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileAudio,
  Languages,
  Loader2,
  Play,
  RotateCcw,
  Subtitles,
  Upload,
  X,
} from 'lucide-react';
import type { AppLanguage, SubtitleFormat } from '../types';
import type { Translations } from '../i18n/translations';
import {
  buildSrtContent,
  buildSubtitleFilename,
  buildVttContent,
  formatTimestampSrt,
  type TranslatedCue,
  type TranslationStyle,
} from '../utils/subtitles';
import { formatBytes } from '../utils/downloadHelpers';
import {
  pollTranslationJob,
  type TranslationJobStatus,
} from '../utils/autoTranslate';

export interface TranslatorInitialContext {
  mode?: 'media' | 'subtitles';
  mediaUrl?: string;
  subtitleUrl?: string;
  filename?: string;
  fromPlayer?: boolean;
}

interface TranslatorResult {
  id: string;
  sourceLanguage: string;
  cues: TranslatedCue[];
  srtFilename: string;
  vttFilename: string;
  srtUrl: string;
  vttUrl: string;
  usedEmbeddedSub?: boolean;
}

interface SubtitleTranslatorModalProps {
  open: boolean;
  initial?: TranslatorInitialContext | null;
  language: AppLanguage;
  t: Translations;
  onClose: () => void;
  onQueueTranslatedSubtitle: (params: {
    url: string;
    filename: string;
    content: string;
    format: SubtitleFormat;
  }) => void;
  onApplyToPlayer?: (params: {
    cues: TranslatedCue[];
    vttUrl: string;
    sourceLanguage: string;
  }) => void;
}

const MAX_MEDIA_BYTES = 4 * 1024 * 1024 * 1024; // 4 GB
const MAX_SUBTITLE_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

function getJobPhaseLabel(job: TranslationJobStatus, t: Translations): string {
  switch (job.phase) {
    case 'downloading':
      return t.jobPhaseDownloading;
    case 'probing':
      return t.jobPhaseProbing;
    case 'extracting_subtitles':
      return t.jobPhaseExtractingSubtitles;
    case 'extracting_audio':
      return t.jobPhaseExtractingAudio;
    case 'translating':
      return t.jobPhaseTranslating(job.completedUnits, job.totalUnits);
    default:
      return t.translatorRunningBtn;
  }
}

function uploadMediaStream(params: {
  file: File;
  style: TranslationStyle;
  onProgress: (percent: number) => void;
  onXhrCreated: (xhr: XMLHttpRequest) => void;
}): Promise<{ ok: true; job: TranslationJobStatus } | { ok: false; error: string; cancelled?: boolean }> {
  const { file, style, onProgress, onXhrCreated } = params;
  const query = new URLSearchParams({
    filename: file.name || 'video.mp4',
    style,
  });
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    onXhrCreated(xhr);
    xhr.open('POST', `/api/translate/jobs/upload?${query.toString()}`, true);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || '{}') as {
          ok?: boolean;
          job?: TranslationJobStatus;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.ok && json.job) {
          resolve({ ok: true, job: json.job });
        } else {
          resolve({ ok: false, error: json.error || `Upload failed (HTTP ${xhr.status}).` });
        }
      } catch {
        resolve({ ok: false, error: 'Invalid response from upload endpoint.' });
      }
    };

    xhr.onerror = () => resolve({ ok: false, error: 'Network error while uploading video.' });
    xhr.onabort = () => resolve({ ok: false, error: 'Cancelled', cancelled: true });

    xhr.send(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read subtitle file.'));
    reader.readAsText(file, 'utf-8');
  });
}

export function SubtitleTranslatorModal({
  open,
  initial,
  language,
  t,
  onClose,
  onQueueTranslatedSubtitle,
  onApplyToPlayer,
}: SubtitleTranslatorModalProps) {
  const [mode, setMode] = useState<'media' | 'subtitles'>('media');
  const [style, setStyle] = useState<TranslationStyle>('faithful');
  const [outputFormat, setOutputFormat] = useState<SubtitleFormat>('srt');

  // Media mode inputs
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState('');

  // Subtitle mode inputs
  const [subtitleText, setSubtitleText] = useState('');
  const [subtitleUrl, setSubtitleUrl] = useState('');
  const [subtitleFilename, setSubtitleFilename] = useState('subtitle.srt');

  // Runtime status
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [activeJob, setActiveJob] = useState<TranslationJobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranslatorResult | null>(null);
  const [editedCues, setEditedCues] = useState<TranslatedCue[]>([]);
  const [copied, setCopied] = useState(false);

  const mediaInputRef = useRef<HTMLInputElement>(null);
  const subInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const cancelOngoingJob = () => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (activeJob?.jobId) {
      void fetch(`/api/translate/jobs/${encodeURIComponent(activeJob.jobId)}/cancel`, {
        method: 'POST',
      }).catch(() => {});
    }
    setUploading(false);
    setUploadPercent(0);
    setActiveJob(null);
    setLoading(false);
  };

  useEffect(() => {
    if (!open) {
      if (xhrRef.current) {
        xhrRef.current.abort();
        xhrRef.current = null;
      }
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      return;
    }
    setError(null);
    setResult(null);
    setEditedCues([]);
    setCopied(false);
    setMediaFile(null);
    setUploading(false);
    setUploadPercent(0);
    setActiveJob(null);
    setLoading(false);
    if (initial?.mode === 'subtitles' || (!initial?.mediaUrl && initial?.subtitleUrl)) {
      setMode('subtitles');
    } else {
      setMode(initial?.mode ?? 'media');
    }
    const cleanMediaUrl =
      initial?.mediaUrl && !initial.mediaUrl.startsWith('/api/sample/')
        ? initial.mediaUrl
        : '';
    const cleanSubUrl =
      initial?.subtitleUrl && !initial.subtitleUrl.startsWith('/api/subtitle/')
        ? initial.subtitleUrl
        : '';
    setMediaUrl(cleanMediaUrl);
    setSubtitleUrl(cleanSubUrl);
    setSubtitleFilename(initial?.filename || 'subtitle.srt');
    setSubtitleText('');
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeFilename = useMemo(() => {
    if (result) {
      return outputFormat === 'vtt' ? result.vttFilename : result.srtFilename;
    }
    const base =
      mode === 'media'
        ? mediaFile?.name || initial?.filename || 'video.mp4'
        : subtitleFilename || 'subtitle.srt';
    return buildSubtitleFilename(base, 'fa', outputFormat);
  }, [result, outputFormat, mode, mediaFile, initial?.filename, subtitleFilename]);

  const formattedOutput = useMemo(() => {
    if (editedCues.length === 0) return '';
    return outputFormat === 'vtt' ? buildVttContent(editedCues) : buildSrtContent(editedCues);
  }, [editedCues, outputFormat]);

  if (!open) return null;

  const handlePickMediaFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_MEDIA_BYTES) {
      setError(t.translatorFileTooLarge);
      setMediaFile(null);
      return;
    }
    setMediaFile(file);
    setMediaUrl('');
  };

  const handlePickSubFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_SUBTITLE_FILE_BYTES) {
      setError('Subtitle file exceeds 2 MB.');
      return;
    }
    try {
      const text = await readFileAsText(file);
      setSubtitleText(text);
      setSubtitleFilename(file.name);
      setSubtitleUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read subtitle file.');
    }
  };

  const handleRunTranslate = async () => {
    setError(null);
    setActiveJob(null);
    setUploadPercent(0);
    setUploading(false);
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (mode === 'media') {
        let jobId = '';
        if (mediaFile) {
          setUploading(true);
          const uploadRes = await uploadMediaStream({
            file: mediaFile,
            style,
            onProgress: (pct) => setUploadPercent(pct),
            onXhrCreated: (xhr) => {
              xhrRef.current = xhr;
            },
          });
          xhrRef.current = null;
          setUploading(false);

          if (!uploadRes.ok) {
            if (!uploadRes.cancelled) setError(uploadRes.error);
            return;
          }
          jobId = uploadRes.job.jobId;
          setActiveJob(uploadRes.job);
        } else if (mediaUrl.trim()) {
          const res = await fetch('/api/translate/jobs/url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mediaUrl: mediaUrl.trim(),
              filename: initial?.filename || 'video.mp4',
              style,
            }),
            signal: controller.signal,
          });
          const data = (await res.json()) as {
            ok?: boolean;
            job?: TranslationJobStatus;
            error?: string;
          };
          if (!res.ok || !data.ok || !data.job) {
            setError(data.error || 'Failed to start full-video translation.');
            return;
          }
          jobId = data.job.jobId;
          setActiveJob(data.job);
        } else {
          setError(t.translatorUploadMediaHint);
          return;
        }

        const polled = await pollTranslationJob(jobId, {
          signal: controller.signal,
          onProgress: (job) => setActiveJob(job),
        });
        if (!polled.ok) {
          if (polled.error !== 'Cancelled') setError(polled.error);
          return;
        }
        const resolved: TranslatorResult = {
          id: polled.data.id,
          sourceLanguage: polled.data.sourceLanguage || 'Unknown',
          cues: Array.isArray(polled.data.cues) ? polled.data.cues : [],
          srtFilename: polled.data.srtFilename || 'video.fa.srt',
          vttFilename: polled.data.vttFilename || 'video.fa.vtt',
          srtUrl: polled.data.srtUrl || `/api/subtitle/translated/${polled.data.id}?format=srt`,
          vttUrl: polled.data.vttUrl || `/api/subtitle/translated/${polled.data.id}?format=vtt`,
          usedEmbeddedSub: polled.data.usedEmbeddedSub,
        };
        setResult(resolved);
        setEditedCues(resolved.cues);
      } else {
        if (!subtitleText.trim() && !subtitleUrl.trim()) {
          setError(t.translatorSubTextLabel);
          return;
        }
        const res = await fetch('/api/translate/subtitles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            style,
            filename: subtitleFilename || initial?.filename || 'subtitle.srt',
            subtitleText: subtitleText.trim(),
            subtitleUrl: subtitleUrl.trim(),
          }),
          signal: controller.signal,
        });
        const data = (await res.json()) as { ok?: boolean; error?: string } & Partial<TranslatorResult>;
        if (!res.ok || !data.ok || !data.id) {
          setError(data.error || 'Translation request failed.');
          return;
        }
        const resolved: TranslatorResult = {
          id: data.id,
          sourceLanguage: data.sourceLanguage || 'Unknown',
          cues: Array.isArray(data.cues) ? data.cues : [],
          srtFilename: data.srtFilename || 'subtitle.fa.srt',
          vttFilename: data.vttFilename || 'subtitle.fa.vtt',
          srtUrl: data.srtUrl || `/api/subtitle/translated/${data.id}?format=srt`,
          vttUrl: data.vttUrl || `/api/subtitle/translated/${data.id}?format=vtt`,
        };
        setResult(resolved);
        setEditedCues(resolved.cues);
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        setError('Network error while contacting translation service.');
      }
    } finally {
      abortRef.current = null;
      xhrRef.current = null;
      setUploading(false);
      setLoading(false);
      setActiveJob(null);
    }
  };

  const handleDownloadBlob = () => {
    if (!formattedOutput) return;
    const blob = new Blob([formattedOutput], {
      type: outputFormat === 'vtt' ? 'text/vtt;charset=utf-8' : 'application/x-subrip;charset=utf-8',
    });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = activeFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const handleCopy = async () => {
    if (!formattedOutput) return;
    try {
      await navigator.clipboard.writeText(formattedOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable inside restricted iframes
    }
  };

  const handleSendToQueue = () => {
    if (!result) return;
    const targetUrl = outputFormat === 'vtt' ? result.vttUrl : result.srtUrl;
    onQueueTranslatedSubtitle({
      url: targetUrl,
      filename: activeFilename,
      content: formattedOutput,
      format: outputFormat,
    });
    onClose();
  };

  const styleOptions: Array<{ id: TranslationStyle; title: string; desc: string }> = [
    { id: 'faithful', title: t.translatorStyleFaithful, desc: t.translatorStyleFaithfulDesc },
    { id: 'colloquial', title: t.translatorStyleColloquial, desc: t.translatorStyleColloquialDesc },
    { id: 'formal', title: t.translatorStyleFormal, desc: t.translatorStyleFormalDesc },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subtitle-translator-title"
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
      />

      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/70 flex items-center justify-center text-teal-700 dark:text-teal-400 shrink-0">
              <Languages className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="subtitle-translator-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t.translatorTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {t.translatorSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {!result ? (
            <>
              {/* Segmented mode tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'media'}
                  onClick={() => {
                    setMode('media');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'media'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <FileAudio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.translatorTabMedia}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'subtitles'}
                  onClick={() => {
                    setMode('subtitles');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'subtitles'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Subtitles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.translatorTabSubtitles}</span>
                </button>
              </div>

              {mode === 'media' ? (
                <div className="space-y-3">
                  <input
                    ref={mediaInputRef}
                    type="file"
                    accept="video/*,audio/*,.mkv,.avi,.mov,.m4a,.mp3,.wav,.ogg,.flac,.webm,.mp4"
                    className="hidden"
                    onChange={(e) => handlePickMediaFile(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    className="w-full p-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 bg-slate-50/70 dark:bg-slate-950/60 transition-colors cursor-pointer flex flex-col items-center justify-center text-center gap-1.5"
                  >
                    <Upload className="w-5 h-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {mediaFile ? mediaFile.name : t.translatorUploadMediaLabel}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {mediaFile ? formatBytes(mediaFile.size, 1, language) : t.translatorUploadMediaHint}
                    </span>
                  </button>

                  <div>
                    <label
                      htmlFor="translator-media-url"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {t.translatorOrUrlLabel}
                    </label>
                    <input
                      id="translator-media-url"
                      type="text"
                      dir="ltr"
                      value={mediaUrl}
                      onChange={(e) => {
                        setMediaUrl(e.target.value);
                        if (e.target.value.trim()) setMediaFile(null);
                      }}
                      placeholder={t.translatorMediaUrlPlaceholder}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="translator-sub-text"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      {t.translatorSubTextLabel}
                    </label>
                    <div>
                      <input
                        ref={subInputRef}
                        type="file"
                        accept=".srt,.vtt,text/plain"
                        className="hidden"
                        onChange={(e) => void handlePickSubFile(e.target.files?.[0])}
                      />
                      <button
                        type="button"
                        onClick={() => subInputRef.current?.click()}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                        <span>{t.translatorUploadSubLabel}</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    id="translator-sub-text"
                    rows={6}
                    dir="ltr"
                    value={subtitleText}
                    onChange={(e) => setSubtitleText(e.target.value)}
                    placeholder={t.translatorSubTextPlaceholder}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-y"
                  />
                  <div>
                    <label
                      htmlFor="translator-sub-url"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      {t.translatorOrUrlLabel}
                    </label>
                    <input
                      id="translator-sub-url"
                      type="text"
                      dir="ltr"
                      value={subtitleUrl}
                      onChange={(e) => setSubtitleUrl(e.target.value)}
                      placeholder={t.translatorSubUrlPlaceholder}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>
              )}

              {/* Translation style selector */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.translatorStyleLabel}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label={t.translatorStyleLabel}>
                  {styleOptions.map((opt) => {
                    const selected = style === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setStyle(opt.id)}
                        className={`p-3 rounded-lg border text-start transition-colors cursor-pointer ${
                          selected
                            ? 'border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-100'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-teal-400'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{opt.title}</span>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format picker */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.subtitleFormatLabel}
                </span>
                <div className="flex items-center gap-1.5" dir="ltr">
                  {(['srt', 'vtt'] as SubtitleFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={outputFormat === fmt}
                      onClick={() => setOutputFormat(fmt)}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-semibold border cursor-pointer transition-colors ${
                        outputFormat === fmt
                          ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {`.${fmt}`}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Result editor */
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">{t.translatorDetectedLabel}:</span>
                  <span dir="ltr" className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                    {`${result.sourceLanguage} → FA`}
                  </span>
                  <span aria-hidden="true" className="text-slate-500">·</span>
                  <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                    {t.translatorCuesCount(editedCues.length)}
                  </span>
                  {result.usedEmbeddedSub && (
                    <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/70 text-[11px] font-medium text-teal-800 dark:text-teal-300">
                      {t.jobEmbeddedSubNote}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5" dir="ltr">
                  {(['srt', 'vtt'] as SubtitleFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={outputFormat === fmt}
                      onClick={() => setOutputFormat(fmt)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border cursor-pointer ${
                        outputFormat === fmt
                          ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {`.${fmt}`}
                    </button>
                  ))}
                </div>
              </div>

              {editedCues.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  {t.translatorEmptyCues}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  {editedCues.map((cue, idx) => (
                    <div
                      key={`${cue.index}-${cue.startSec}`}
                      className="p-3 bg-slate-50/40 dark:bg-slate-950/40 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    >
                      <div className="space-y-1">
                        <span dir="ltr" className="block text-[10px] font-mono tabular-nums text-slate-400">
                          {`#${idx + 1} · ${formatTimestampSrt(cue.startSec)} → ${formatTimestampSrt(cue.endSec)}`}
                        </span>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {cue.sourceText || '—'}
                        </p>
                      </div>
                      <div>
                        <textarea
                          rows={2}
                          dir="rtl"
                          aria-label={`${t.translatorColPersian} #${idx + 1}`}
                          value={cue.text}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditedCues((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, text: val } : item))
                            );
                          }}
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600 resize-y"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {loading && (uploading || activeJob) && (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 min-w-0">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {uploading
                      ? t.jobPhaseUploading
                      : activeJob
                        ? getJobPhaseLabel(activeJob, t)
                        : t.translatorRunningBtn}
                  </span>
                </span>
                <span dir="ltr" className="font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400 shrink-0">
                  {`${uploading ? uploadPercent : activeJob?.percent ?? 0}%`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={uploading ? uploadPercent : activeJob?.percent ?? 0}
                className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
              >
                <div
                  className="h-full bg-teal-600 dark:bg-teal-500 transition-all duration-300"
                  style={{ width: `${Math.max(2, uploading ? uploadPercent : activeJob?.percent ?? 0)}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">
                  {!uploading && activeJob && activeJob.totalUnits > 0
                    ? `${activeJob.completedUnits} / ${activeJob.totalUnits}`
                    : activeJob?.filename || mediaFile?.name || ''}
                </span>
                <button
                  type="button"
                  onClick={cancelOngoingJob}
                  className="text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer"
                >
                  {t.jobCancelBtn}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Sticky footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {!result ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleRunTranslate()}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Languages className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{loading ? t.translatorRunningBtn : t.translatorRunBtn}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setEditedCues([]);
                  setError(null);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.translatorResetBtn}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  disabled={editedCues.length === 0}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{t.translatorCopyBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBlob}
                  disabled={editedCues.length === 0}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{`${t.translatorDownloadFileBtn} (.${outputFormat})`}</span>
                </button>
                {initial?.fromPlayer && onApplyToPlayer && editedCues.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyToPlayer({
                        cues: editedCues,
                        vttUrl: result.vttUrl,
                        sourceLanguage: result.sourceLanguage,
                      });
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-600 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-semibold cursor-pointer hover:bg-teal-100 dark:hover:bg-teal-900/60"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.translatorApplyPlayerBtn}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSendToQueue}
                  disabled={editedCues.length === 0}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.translatorSendToQueueBtn}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
