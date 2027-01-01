import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { AppLanguage, DownloadItem, VideoQuality } from '../types';
import type { Translations } from '../i18n/translations';
import {
  calculateProgress,
  estimateVideoSizeForQuality,
  formatBytes,
  formatDateLocale,
  formatEta,
  formatSpeed,
  getVideoQualityMeta,
  VIDEO_QUALITY_OPTIONS,
} from '../utils/downloadHelpers';
import { getSegmentProgress } from '../utils/segmentEngine';
import { sumSelectedTorrentBytes } from '../utils/torrentParser';
import { FileTypeIcon, getCategoryIconBg } from './FileTypeIcon';

interface DetailsDrawerProps {
  item: DownloadItem | null;
  language: AppLanguage;
  t: Translations;
  onClose: () => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onRetry: (id: string) => void;
  onSaveFile: (item: DownloadItem) => void;
  onDelete: (id: string) => void;
  onChangeQuality?: (id: string, quality: VideoQuality) => void;
  onVerifySha256?: (id: string) => Promise<string | null>;
  onToggleTorrentFile?: (id: string, fileIndex: number) => void;
}

export function DetailsDrawer({
  item,
  language,
  t,
  onClose,
  onPause,
  onResume,
  onRetry,
  onSaveFile,
  onDelete,
  onChangeQuality,
  onVerifySha256,
  onToggleTorrentFile,
}: DetailsDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  const [computingHash, setComputingHash] = useState(false);
  const [hashUnavailable, setHashUnavailable] = useState(false);
  const [expectedHash, setExpectedHash] = useState('');

  useEffect(() => {
    setCopied(false);
    setCopiedHash(false);
    setComputingHash(false);
    setHashUnavailable(false);
    setExpectedHash('');
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (!item) return null;

  const progress =
    item.status === 'completed'
      ? 100
      : calculateProgress(item.downloadedBytes, item.totalBytes);
  const SAMPLE_NOTE_BY_URL_KEY: Record<string, string> = {
    'mountain-video': 'seed-video-mountain',
    'architecture-video': 'seed-video-architecture',
    'demo-bundle': 'seed-archive-bundle',
    'guide-pdf': 'seed-guide-pdf',
    'ambient-wav': 'seed-ambient-audio',
  };
  const sampleUrlMatch = item.url.match(/\/api\/sample\/([^/?#]+)/);
  const mappedNoteKey = sampleUrlMatch?.[1] ? SAMPLE_NOTE_BY_URL_KEY[sampleUrlMatch[1]] : undefined;
  const localizedNote =
    t.sampleNotes[item.id] ?? (mappedNoteKey ? t.sampleNotes[mappedNoteKey] : undefined) ?? item.note;
  const hasMultipleSegments = Boolean(item.segments && item.segments.length > 1);
  const cleanedExpected = expectedHash.trim().toLowerCase();
  const hashComparison =
    item.sha256 && cleanedExpected.length >= 8
      ? item.sha256.toLowerCase() === cleanedExpected
        ? 'verified'
        : 'mismatch'
      : null;

  const handleCopyUrl = async () => {
    try {
      const absoluteUrl = item.url.startsWith('/')
        ? `${window.location.origin}${item.url}`
        : item.url;
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleCopyHash = async () => {
    if (!item.sha256) return;
    try {
      await navigator.clipboard.writeText(item.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleComputeHash = async () => {
    if (!onVerifySha256 || computingHash) return;
    setComputingHash(true);
    setHashUnavailable(false);
    try {
      const result = await onVerifySha256(item.id);
      if (!result) setHashUnavailable(true);
    } finally {
      setComputingHash(false);
    }
  };

  const torrentSelectedCount = item.torrentMeta
    ? item.torrentMeta.files.filter((f) => f.selected).length
    : 0;
  const torrentSelectedBytes = item.torrentMeta
    ? sumSelectedTorrentBytes(item.torrentMeta.files)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.detailsDrawerAria}>
      <button
        type="button"
        aria-label={t.closeDetailsBackdrop}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
      />

      <aside className="relative w-full max-w-md h-full bg-white dark:bg-slate-900 border-s border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{t.fileDetailsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeDetails}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* File header */}
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${getCategoryIconBg(item.category)}`}>
              <FileTypeIcon category={item.category} className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 dir="ltr" className="text-sm font-bold text-slate-900 dark:text-slate-100 break-all text-start">
                {item.filename}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.categoryLabels[item.category]} · {t.statusLabels[item.status]}
              </p>
            </div>
          </div>

          {localizedNote && (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
              {localizedNote}
            </p>
          )}

          {/* Progress summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">{t.downloadProgress}</span>
              <span dir="ltr" className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {progress.toFixed(1)}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-150 ${
                  item.status === 'completed'
                    ? 'bg-emerald-600'
                    : item.status === 'failed'
                      ? 'bg-rose-600'
                      : item.status === 'paused'
                        ? 'bg-amber-500'
                        : 'bg-teal-600'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span dir="ltr" className="font-mono tabular-nums">
                {`${formatBytes(item.downloadedBytes, 1, language)} / ${formatBytes(item.totalBytes, 1, language)}`}
              </span>
              {item.status === 'downloading' && (
                <span dir="ltr" className="font-mono tabular-nums">
                  {formatSpeed(item.speedBps)}
                </span>
              )}
            </div>
          </div>

          {/* Parallel Segment Map */}
          {hasMultipleSegments && item.segments && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {t.segmentsHeading}
                </span>
                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400 tabular-nums">
                  {t.connectionsUnit(item.segments.length)}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" dir="ltr">
                {item.segments.map((seg) => {
                  const pct = getSegmentProgress(seg);
                  const barColor =
                    seg.status === 'done'
                      ? 'bg-emerald-500'
                      : seg.status === 'error'
                        ? 'bg-rose-500'
                        : seg.status === 'active'
                          ? 'bg-teal-500'
                          : 'bg-amber-500/80';
                  return (
                    <div
                      key={seg.index}
                      className="px-2 py-1.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>{`#${seg.index + 1}`}</span>
                        <span className="text-slate-700 dark:text-slate-200">{`${Math.round(pct)}%`}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-150 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Torrent File Tree */}
          {item.torrentMeta && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {t.torrentSelectFiles}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {t.torrentSelectedSummary(torrentSelectedCount, item.torrentMeta.files.length)}
                </span>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden">
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0">{t.torrentInfoHash}:</span>
                  <span dir="ltr" className="font-mono text-teal-700 dark:text-teal-400 truncate">
                    {item.torrentMeta.infoHash}
                  </span>
                </div>
                <ul className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                  {item.torrentMeta.files.map((entry, idx) => (
                    <li key={`${entry.path}-${idx}`}>
                      <label className="flex items-center justify-between gap-2.5 px-3 py-2 hover:bg-slate-100/70 dark:hover:bg-slate-900/70 cursor-pointer select-none">
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={entry.selected}
                            disabled={!onToggleTorrentFile}
                            onChange={() => onToggleTorrentFile?.(item.id, idx)}
                            className="w-3.5 h-3.5 rounded accent-teal-700 shrink-0 cursor-pointer"
                          />
                          <span dir="ltr" className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate">
                            {entry.path}
                          </span>
                        </span>
                        <span dir="ltr" className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {entry.length > 0 ? formatBytes(entry.length, 1, language) : '—'}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="px-3 py-2 bg-slate-100/70 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                  <span>{t.torrentTrackersCount(item.torrentMeta.trackers.length)}</span>
                  <span dir="ltr" className="font-mono tabular-nums font-semibold">
                    {torrentSelectedBytes > 0 ? formatBytes(torrentSelectedBytes, 1, language) : '—'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {t.torrentWebNotice}
              </p>
            </div>
          )}

          {/* URL block */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{t.sourceUrl}</span>
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="flex items-center gap-1 text-xs text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t.copied : t.copyLink}</span>
              </button>
            </div>
            <div
              dir="ltr"
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all"
            >
              {item.url}
            </div>
          </div>

          {item.errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300">
              <span className="font-semibold block mb-0.5">{t.errorCause}</span>
              <span>{item.errorMessage}</span>
            </div>
          )}

          {/* SHA-256 Integrity Check for completed downloads */}
          {item.status === 'completed' && !item.torrentMeta && (
            <div className="space-y-2.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 pt-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.sha256Heading}
                </span>
                {onVerifySha256 && (
                  <button
                    type="button"
                    disabled={computingHash}
                    onClick={() => void handleComputeHash()}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-[11px] font-semibold text-slate-800 dark:text-slate-200 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {computingHash && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
                    <span>{computingHash ? t.sha256Computing : t.sha256ComputeBtn}</span>
                  </button>
                )}
              </div>

              {item.sha256 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span dir="ltr" className="font-mono text-[10px] text-slate-700 dark:text-slate-200 break-all flex-1">
                      {item.sha256}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyHash()}
                      aria-label={t.copyLink}
                      className="p-1 rounded text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 shrink-0 cursor-pointer"
                    >
                      {copiedHash ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <input
                    type="text"
                    dir="ltr"
                    value={expectedHash}
                    onChange={(e) => setExpectedHash(e.target.value)}
                    placeholder={t.sha256ExpectedPlaceholder}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />

                  {hashComparison === 'verified' && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.sha256Verified}</span>
                    </p>
                  )}
                  {hashComparison === 'mismatch' && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400">
                      <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.sha256Mismatch}</span>
                    </p>
                  )}
                </div>
              )}

              {hashUnavailable && !item.sha256 && (
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  {t.sha256Unavailable}
                </p>
              )}
            </div>
          )}

          {/* Video quality selector */}
          {item.category === 'video' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{t.videoQualityHeading}</span>
                <span dir="ltr" className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {getVideoQualityMeta(item.videoQuality ?? '1080p').resolution}
                </span>
              </div>
              {onChangeQuality &&
              (item.status === 'paused' || item.status === 'queued' || item.status === 'failed') ? (
                <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t.changeVideoQualityAria}>
                  {VIDEO_QUALITY_OPTIONS.map((opt) => {
                    const isSelected = (item.videoQuality ?? '1080p') === opt.id;
                    const estSize = estimateVideoSizeForQuality(item.baseSizeBytes, opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onChangeQuality(item.id, opt.id)}
                        className={`px-2.5 py-2 rounded-lg border text-start transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-200'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-teal-400'
                        }`}
                      >
                        <span className="block text-xs font-semibold">{t.qualityLabels[opt.id].shortLabel}</span>
                        {estSize !== null && (
                          <span dir="ltr" className="block text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {formatBytes(estSize, 1, language)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t.qualityLabels[item.videoQuality ?? '1080p'].label}
                </p>
              )}
            </div>
          )}

          {/* Metadata table */}
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-xs">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.mimeType}</dt>
              <dd dir="ltr" className="font-mono text-slate-800 dark:text-slate-200 truncate">{item.mimeType}</dd>
            </div>
            {item.connections && item.connections > 1 && (
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">{t.connectionsLabel}</dt>
                <dd className="text-slate-800 dark:text-slate-200 tabular-nums">
                  {t.connectionsUnit(item.connections)}
                </dd>
              </div>
            )}
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.resumeSupport}</dt>
              <dd className="text-slate-800 dark:text-slate-200">
                {item.supportsRange ? t.supported : t.notSupported}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.etaLabel}</dt>
              <dd className="text-slate-800 dark:text-slate-200 tabular-nums">
                {item.status === 'downloading' ? formatEta(item.etaSeconds, language) : '—'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.addedAt}</dt>
              <dd className="text-slate-800 dark:text-slate-200 tabular-nums">{formatDateLocale(item.createdAt, language)}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">{t.completedAt}</dt>
              <dd className="text-slate-800 dark:text-slate-200 tabular-nums">{formatDateLocale(item.completedAt, language)}</dd>
            </div>
          </dl>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 shrink-0">
          {item.status === 'downloading' && (
            <button
              type="button"
              onClick={() => onPause(item.id)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
              <span>{t.pauseDownload}</span>
            </button>
          )}
          {(item.status === 'paused' || item.status === 'queued') && (
            <button
              type="button"
              onClick={() => onResume(item.id)}
              disabled={Boolean(item.torrentMeta && !item.torrentMeta.webSeedUrl)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{item.downloadedBytes > 0 ? t.resumeDownload : t.startDownload}</span>
            </button>
          )}
          {item.status === 'failed' && (
            <button
              type="button"
              onClick={() => onRetry(item.id)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.retryDownload}</span>
            </button>
          )}
          {item.status === 'completed' && (
            <button
              type="button"
              onClick={() => onSaveFile(item)}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{t.saveFile}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onDelete(item.id);
              onClose();
            }}
            aria-label={t.deleteAria(item.filename)}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-300 dark:hover:text-rose-400 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </div>
  );
}
