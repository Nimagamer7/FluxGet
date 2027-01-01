import { useEffect, useMemo, useState } from 'react';
import {
  Captions,
  Download,
  Languages,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  SniffedResource,
  SubtitleFormat,
  VideoQuality,
} from '../types';
import type { Translations } from '../i18n/translations';
import {
  estimateVideoSizeForQuality,
  formatBytes,
  VIDEO_QUALITY_OPTIONS,
} from '../utils/downloadHelpers';
import {
  buildSampleSubtitleUrl,
  formatPlaybackTime,
  getActiveSubtitleCue,
  parseWebVttCues,
  type SubtitleCue,
} from '../utils/subtitles';
import {
  executeAutoTranslate,
  resolveAutoTranslateRequest,
  type AutoTranslateSuccess,
  type TranslationJobStatus,
} from '../utils/autoTranslate';

interface VideoPlayerModalProps {
  resource: SniffedResource | null;
  quality: VideoQuality;
  includePersianSub: boolean;
  subtitleFormat: SubtitleFormat;
  language: AppLanguage;
  t: Translations;
  overrideCues?: SubtitleCue[] | null;
  onClose: () => void;
  onChangeQuality: (next: VideoQuality) => void;
  onTogglePersianSub: (next: boolean) => void;
  onChangeSubtitleFormat: (next: SubtitleFormat) => void;
  onDownloadVideo: (resource: SniffedResource, withSub: boolean, format: SubtitleFormat) => void;
  onDownloadSubtitleOnly: (resource: SniffedResource, format: SubtitleFormat) => void;
  onOpenTranslator?: (resource: SniffedResource) => void;
}

const SAMPLE_DURATION_SEC = 20;

function extractSampleId(url: string): string | null {
  const match = url.match(/\/api\/sample\/([^/?#]+)/i);
  return match?.[1] ?? null;
}

export function VideoPlayerModal({
  resource,
  quality,
  includePersianSub,
  subtitleFormat,
  language,
  t,
  overrideCues,
  onClose,
  onChangeQuality,
  onTogglePersianSub,
  onChangeSubtitleFormat,
  onDownloadVideo,
  onDownloadSubtitleOnly,
  onOpenTranslator,
}: VideoPlayerModalProps) {
  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [showCc, setShowCc] = useState(true);
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [autoTranslating, setAutoTranslating] = useState(false);
  const [autoJob, setAutoJob] = useState<TranslationJobStatus | null>(null);
  const [autoResult, setAutoResult] = useState<AutoTranslateSuccess | null>(null);
  const [autoError, setAutoError] = useState<string | null>(null);

  const sampleId = useMemo(
    () => (resource ? extractSampleId(resource.url) : null),
    [resource]
  );
  const isExternalAutoEligible = Boolean(
    resource && !resource.isSample && /^https?:\/\//i.test(resource.url)
  );
  const hasSubtitleTrack = Boolean(
    resource?.subtitleUrl || sampleId || autoResult || isExternalAutoEligible
  );

  useEffect(() => {
    if (!resource) return;
    setPlaying(true);
    setCurrentTime(0);
    setShowCc(true);
    setAutoResult(null);
    setAutoJob(null);
    setAutoError(null);
    setAutoTranslating(false);
  }, [resource?.id]);

  // Auto-translate external videos or non-Persian subtitle tracks when playing with Persian subtitles enabled
  useEffect(() => {
    if (!resource || !includePersianSub || resource.isSample) return;
    if (overrideCues && overrideCues.length > 0) return;

    const plan = resolveAutoTranslateRequest({
      mediaUrl: resource.url,
      subtitleUrl: resource.subtitleUrl,
      subtitleLang: resource.subtitleLang,
      filename: resource.filename,
      isSample: resource.isSample,
      style: 'faithful',
    });

    if (plan.action === 'use_existing_fa' || plan.action === 'none') return;

    const controller = new AbortController();
    setAutoTranslating(true);
    setAutoJob(null);
    setAutoError(null);
    void executeAutoTranslate(plan, controller.signal, (job) => {
      if (!controller.signal.aborted) {
        setAutoJob(job);
      }
    }).then((outcome) => {
      if (controller.signal.aborted) return;
      setAutoTranslating(false);
      setAutoJob(null);
      if (outcome.ok) {
        setAutoResult(outcome.data);
      } else if (outcome.error !== 'Cancelled') {
        setAutoError(outcome.error);
      }
    });

    return () => {
      controller.abort();
    };
  }, [resource?.id, resource?.url, resource?.subtitleUrl, resource?.subtitleLang, includePersianSub, overrideCues]);

  // Fetch genuine WebVTT Persian subtitle file for live preview sync
  useEffect(() => {
    if (!resource || !sampleId) {
      setCues([]);
      return;
    }
    let active = true;
    setLoadingSubs(true);
    fetch(buildSampleSubtitleUrl(sampleId, 'vtt'))
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (active && text) {
          setCues(parseWebVttCues(text));
        }
      })
      .catch(() => {
        if (active) setCues([]);
      })
      .finally(() => {
        if (active) setLoadingSubs(false);
      });
    return () => {
      active = false;
    };
  }, [resource, sampleId]);

  // Simulated clock for built-in sample stream previews
  useEffect(() => {
    if (!resource || !resource.isSample || !playing) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.1;
        return next >= SAMPLE_DURATION_SEC ? 0 : next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [resource, playing]);

  useEffect(() => {
    if (!resource) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resource, onClose]);

  if (!resource) return null;

  const effectiveCues = overrideCues && overrideCues.length > 0 ? overrideCues : cues;
  const activeCue = showCc ? getActiveSubtitleCue(effectiveCues, currentTime) : null;
  const displayTitle = language === 'fa' ? (resource.titleFa ?? resource.filename) : (resource.titleEn ?? resource.filename);
  const displaySize = resource.baseSizeBytes
    ? estimateVideoSizeForQuality(resource.baseSizeBytes, quality)
    : resource.sizeBytes;
  const isMountain = sampleId === 'mountain-video';
  const progressPct = (currentTime / SAMPLE_DURATION_SEC) * 100;
  const autoProgressLabel = useMemo(() => {
    if (!autoJob) return t.autoTranslatingPlayerBadge;
    switch (autoJob.phase) {
      case 'downloading':
        return `${t.jobPhaseDownloading} ${autoJob.percent}%`;
      case 'probing':
        return t.jobPhaseProbing;
      case 'extracting_subtitles':
        return t.jobPhaseExtractingSubtitles;
      case 'extracting_audio':
        return `${t.jobPhaseExtractingAudio} ${autoJob.percent}%`;
      case 'translating':
        return `${t.jobPhaseTranslating(autoJob.completedUnits, autoJob.totalUnits)} ${autoJob.percent}%`;
      default:
        return t.autoTranslatingPlayerBadge;
    }
  }, [autoJob, t]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-player-title"
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
      />

      <div className="relative w-full max-w-3xl rounded-xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-slate-900">
          <div className="min-w-0">
            <h2 id="video-player-title" className="text-sm font-bold text-slate-100 truncate">
              {displayTitle}
            </h2>
            <p dir="ltr" className="text-[11px] font-mono text-slate-400 truncate mt-0.5 text-start">
              {resource.filename}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Stage */}
        <div className="relative aspect-video w-full bg-slate-950 overflow-hidden select-none">
          {resource.isSample ? (
            <>
              {/* Atmospheric vector preview scene tailored per sample video */}
              {isMountain ? (
                <div
                  className="absolute inset-0 transition-all duration-1000"
                  style={{
                    background:
                      'linear-gradient(180deg, #0b192c 0%, #163a5f 38%, #c06c59 76%, #e7a977 100%)',
                  }}
                >
                  {/* Soft sun glow synced with playback progress */}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 w-36 h-36 rounded-full blur-2xl opacity-70"
                    style={{
                      background: '#fde68a',
                      bottom: `${18 + (progressPct * 0.28)}%`,
                    }}
                  />
                  <svg
                    viewBox="0 0 800 320"
                    preserveAspectRatio="xMidYMax slice"
                    className="absolute inset-x-0 bottom-0 w-full h-[70%]"
                    aria-hidden="true"
                  >
                    <path d="M0 320 L0 190 L130 120 L250 185 L400 75 L540 175 L690 105 L800 180 L800 320 Z" fill="#10253f" />
                    <path d="M0 320 L0 235 L160 170 L320 225 L480 140 L630 215 L800 165 L800 320 Z" fill="#081322" />
                  </svg>
                </div>
              ) : (
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 35%, #115e59 0%, #0f172a 68%, #020617 100%)',
                  }}
                >
                  <svg
                    viewBox="0 0 800 450"
                    className="absolute inset-0 w-full h-full opacity-35"
                    aria-hidden="true"
                  >
                    <defs>
                      <pattern id="persian-tile-grid" width="80" height="80" patternUnits="userSpaceOnUse">
                        <path
                          d="M40 0 L80 40 L40 80 L0 40 Z M40 14 L66 40 L40 66 L14 40 Z"
                          fill="none"
                          stroke="#2dd4bf"
                          strokeWidth="1.2"
                        />
                        <circle cx="40" cy="40" r="6" fill="none" stroke="#f59e0b" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="800" height="450" fill="url(#persian-tile-grid)" />
                  </svg>
                </div>
              )}

              {/* Top corner badges in a flex row so LTR/RTL never overlap */}
              <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2 pointer-events-none">
                <div className="px-2.5 py-1 rounded-md bg-slate-950/70 border border-slate-700/60 text-[11px] text-slate-200 leading-snug">
                  {t.playerDemoBadge}
                </div>
                <div
                  dir="ltr"
                  className="px-2 py-1 rounded-md bg-slate-950/70 border border-slate-700/60 text-[11px] font-mono text-teal-300 shrink-0 leading-snug"
                >
                  {quality.toUpperCase()}
                </div>
              </div>

              {/* Live Persian subtitle overlay */}
              {showCc && activeCue && (
                <div className="absolute inset-x-6 bottom-16 flex justify-center pointer-events-none">
                  <p
                    dir="rtl"
                    className="max-w-xl text-center px-4 py-2 rounded-lg bg-slate-950/82 text-white text-sm sm:text-base font-medium leading-relaxed shadow-lg border border-white/10"
                    style={{ fontFamily: '"Vazirmatn", system-ui, sans-serif' }}
                  >
                    {activeCue.text}
                  </p>
                </div>
              )}

              {/* Sample playback control strip */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent px-4 pt-6 pb-3 space-y-2">
                <input
                  type="range"
                  dir="ltr"
                  min={0}
                  max={SAMPLE_DURATION_SEC}
                  step={0.1}
                  value={currentTime}
                  onChange={(e) => setCurrentTime(Number(e.target.value))}
                  aria-label="Timeline"
                  className="w-full h-1.5 accent-teal-500 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      aria-label={playing ? t.playerPause : t.playerPlay}
                      className="p-1.5 rounded-md text-white hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentTime(0)}
                      aria-label="Restart"
                      className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <span dir="ltr" className="text-[11px] font-mono tabular-nums text-slate-200">
                      {`${formatPlaybackTime(currentTime)} / ${formatPlaybackTime(SAMPLE_DURATION_SEC)}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCc((c) => !c)}
                    disabled={loadingSubs}
                    aria-pressed={showCc}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      showCc
                        ? 'bg-teal-600/90 border-teal-400 text-white'
                        : 'bg-slate-800/80 border-slate-600 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Captions className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showCc ? t.playerCcOn : t.playerCcOff}</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="relative w-full h-full bg-black">
              <video
                controls
                playsInline
                className="w-full h-full bg-black"
                src={resource.url}
              >
                {(autoResult?.vttUrl || resource.subtitleUrl) && (
                  <track
                    key={autoResult?.vttUrl || resource.subtitleUrl}
                    kind="subtitles"
                    src={autoResult?.vttUrl || resource.subtitleUrl}
                    srcLang={autoResult ? 'fa' : resource.subtitleLang || 'fa'}
                    label={autoResult ? 'فارسی' : resource.subtitleLabel || 'فارسی'}
                    default
                  />
                )}
              </video>
              {autoTranslating && (
                <div className="absolute top-3 start-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/80 border border-teal-500/50 text-[11px] text-teal-200 tabular-nums pointer-events-none">
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" aria-hidden="true" />
                  <span>{autoProgressLabel}</span>
                </div>
              )}
              {!autoTranslating && autoResult && (
                <div className="absolute top-3 start-3 px-2.5 py-1 rounded-md bg-teal-950/85 border border-teal-500/60 text-[11px] text-teal-200 pointer-events-none">
                  {t.autoTranslateReadyBadge(autoResult.sourceLanguage)}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Download + Persian Subtitle Action Bar */}
        <div className="px-5 py-4 bg-slate-900 border-t border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includePersianSub && hasSubtitleTrack}
                disabled={!hasSubtitleTrack}
                onChange={(e) => onTogglePersianSub(e.target.checked)}
                className="w-4 h-4 rounded accent-teal-600 cursor-pointer disabled:opacity-40"
              />
              <span className={!hasSubtitleTrack ? 'text-slate-500' : ''}>
                {hasSubtitleTrack ? t.includePersianSubLabel : t.playerNoExternalSub}
              </span>
            </label>

            {hasSubtitleTrack && (
              <div className="flex items-center gap-1.5" dir="ltr">
                <span className="text-[11px] text-slate-400 me-1">{t.subtitleFormatLabel}:</span>
                {(['srt', 'vtt'] as SubtitleFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={subtitleFormat === fmt}
                    onClick={() => onChangeSubtitleFormat(fmt)}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                      subtitleFormat === fmt
                        ? 'border-teal-500 bg-teal-950/70 text-teal-300'
                        : 'border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {`.${fmt}`}
                  </button>
                ))}
              </div>
            )}
          </div>
          {autoError && (
            <p className="text-[11px] text-amber-300/90 leading-relaxed">
              {t.autoTranslateFailedToast(autoError)}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2">
              <select
                value={quality}
                dir="ltr"
                aria-label={t.selectQualityAria(resource.filename)}
                onChange={(e) => onChangeQuality(e.target.value as VideoQuality)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950 text-xs font-medium text-teal-300 cursor-pointer"
              >
                {VIDEO_QUALITY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {t.qualityLabels[opt.id].selectLabel}
                  </option>
                ))}
              </select>
              {displaySize ? (
                <span dir="ltr" className="text-xs font-mono tabular-nums text-slate-400">
                  {formatBytes(displaySize, 1, language)}
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenTranslator && (
                <button
                  type="button"
                  onClick={() => onOpenTranslator(resource)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:border-teal-500 text-xs font-semibold text-teal-300 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.translatorBtnShort}</span>
                </button>
              )}
              {hasSubtitleTrack && (
                <button
                  type="button"
                  disabled={autoTranslating}
                  onClick={() =>
                    onDownloadSubtitleOnly(
                      autoResult
                        ? {
                            ...resource,
                            subtitleUrl:
                              subtitleFormat === 'vtt' ? autoResult.vttUrl : autoResult.srtUrl,
                            subtitleLang: 'fa',
                            subtitleLabel: 'فارسی',
                          }
                        : resource,
                      subtitleFormat
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap transition-colors disabled:opacity-50"
                >
                  <Subtitles className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                  <span>{`${t.subtitleDownloadOnly} (.${subtitleFormat})`}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const enriched = autoResult
                    ? {
                        ...resource,
                        subtitleUrl:
                          subtitleFormat === 'vtt' ? autoResult.vttUrl : autoResult.srtUrl,
                        subtitleLang: 'fa',
                        subtitleLabel: 'فارسی',
                      }
                    : resource;
                  onDownloadVideo(enriched, includePersianSub && hasSubtitleTrack, subtitleFormat);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {includePersianSub && hasSubtitleTrack
                    ? `${t.playerDownloadBtn} + FA`
                    : t.playerDownloadBtn}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
