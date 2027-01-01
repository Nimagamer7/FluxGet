import {
  Download,
  Info,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { AppLanguage, DownloadItem, VideoQuality } from '../types';
import type { Translations } from '../i18n/translations';
import {
  calculateProgress,
  formatBytes,
  formatDateLocale,
  formatEta,
  formatSpeed,
  getDisplayHost,
  VIDEO_QUALITY_OPTIONS,
} from '../utils/downloadHelpers';
import { getSegmentProgress } from '../utils/segmentEngine';
import { FileTypeIcon, getCategoryIconBg } from './FileTypeIcon';

interface DownloadRowProps {
  item: DownloadItem;
  selected: boolean;
  language: AppLanguage;
  t: Translations;
  onToggleSelect: (id: string) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onRetry: (id: string) => void;
  onSaveFile: (item: DownloadItem) => void;
  onInspect: (id: string) => void;
  onDelete: (id: string) => void;
  onChangeQuality?: (id: string, quality: VideoQuality) => void;
}

function getStatusColorClass(status: DownloadItem['status']): string {
  switch (status) {
    case 'downloading':
      return 'text-teal-700 dark:text-teal-400';
    case 'completed':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'paused':
      return 'text-amber-700 dark:text-amber-400';
    case 'failed':
      return 'text-rose-700 dark:text-rose-400';
    case 'queued':
    default:
      return 'text-slate-500 dark:text-slate-400';
  }
}

function getProgressBarColor(status: DownloadItem['status']): string {
  switch (status) {
    case 'downloading':
      return 'bg-teal-600 dark:bg-teal-500';
    case 'completed':
      return 'bg-emerald-600 dark:bg-emerald-500';
    case 'paused':
      return 'bg-amber-500 dark:bg-amber-400';
    case 'failed':
      return 'bg-rose-600 dark:bg-rose-500';
    case 'queued':
    default:
      return 'bg-slate-400 dark:bg-slate-500';
  }
}

export function DownloadRow({
  item,
  selected,
  language,
  t,
  onToggleSelect,
  onPause,
  onResume,
  onRetry,
  onSaveFile,
  onInspect,
  onDelete,
  onChangeQuality,
}: DownloadRowProps) {
  const progress =
    item.status === 'completed'
      ? 100
      : calculateProgress(item.downloadedBytes, item.totalBytes);
  const host = getDisplayHost(item.url, item.isSample, language);
  const statusText = t.statusLabels[item.status];
  const isIndeterminate = item.status === 'downloading' && !item.totalBytes;
  const canChangeQuality =
    item.category === 'video' &&
    Boolean(onChangeQuality) &&
    (item.status === 'paused' || item.status === 'queued' || item.status === 'failed');
  const activeQuality = item.videoQuality ?? '1080p';
  const qualityText = t.qualityLabels[activeQuality];
  const hasMultipleSegments = Boolean(
    item.segments && item.segments.length > 1 && item.status !== 'completed'
  );
  const torrentSelectedCount = item.torrentMeta
    ? item.torrentMeta.files.filter((f) => f.selected).length
    : 0;

  return (
    <div
      className={`group grid grid-cols-1 md:grid-cols-[32px_minmax(0,1fr)_122px_175px_100px_128px] gap-3 md:gap-4 items-center px-4 py-3.5 transition-colors border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 ${
        selected
          ? 'bg-teal-50/60 dark:bg-teal-950/25'
          : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
      }`}
    >
      {/* Checkbox */}
      <div className="hidden md:flex items-center justify-center">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(item.id)}
          aria-label={t.selectItemAria(item.filename)}
          className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 focus:ring-teal-500 cursor-pointer accent-teal-700"
        />
      </div>

      {/* File info */}
      <div className="flex items-start md:items-center gap-3 min-w-0">
        <div className="md:hidden pt-2.5">
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(item.id)}
            aria-label={t.selectItemAria(item.filename)}
            className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-700 focus:ring-teal-500 cursor-pointer accent-teal-700"
          />
        </div>

        <button
          type="button"
          onClick={() => onInspect(item.id)}
          className={`w-10 h-10 rounded-lg shrink-0 flex items-center justify-center cursor-pointer transition-transform hover:scale-[1.03] ${getCategoryIconBg(item.category)}`}
          aria-label={t.viewDetailsAria(item.filename)}
        >
          <FileTypeIcon category={item.category} className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onInspect(item.id)}
            title={item.filename}
            className="block max-w-full text-start text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-400 truncate cursor-pointer transition-colors"
            dir="ltr"
          >
            {item.filename}
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>{t.categoryLabels[item.category]}</span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="truncate max-w-[160px]">{host}</span>
            {item.category === 'video' && (
              <>
                <span aria-hidden="true">·</span>
                {canChangeQuality ? (
                  <select
                    value={activeQuality}
                    onChange={(e) => onChangeQuality?.(item.id, e.target.value as VideoQuality)}
                    aria-label={t.selectQualityAria(item.filename)}
                    dir="ltr"
                    className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-teal-800 dark:text-teal-300 hover:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                  >
                    {VIDEO_QUALITY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {t.qualityLabels[opt.id].selectLabel}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                    {qualityText.shortLabel}
                  </span>
                )}
              </>
            )}
            {item.torrentMeta && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400 tabular-nums">
                  {t.torrentFilesShort(torrentSelectedCount, item.torrentMeta.files.length)}
                </span>
              </>
            )}
            {item.connections && item.connections > 1 && item.status !== 'completed' && !item.torrentMeta && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {t.connectionsShort(item.connections)}
                </span>
              </>
            )}
            <span className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap">
              <span aria-hidden="true">·</span>
              <span>{formatDateLocale(item.createdAt, language)}</span>
            </span>
          </div>
          {item.status === 'failed' && item.errorMessage && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 truncate">
              {item.errorMessage}
            </p>
          )}
        </div>
      </div>

      {/* Size */}
      <div className="flex md:flex-col items-center md:items-start justify-between gap-1 text-xs">
        <span className="md:hidden text-slate-500 dark:text-slate-400">{t.sizeMobileLabel}</span>
        <div className="text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {item.status === 'completed' && item.totalBytes ? (
            <span dir="ltr" className="inline-block font-mono tabular-nums">
              {formatBytes(item.totalBytes, 1, language)}
            </span>
          ) : item.totalBytes !== null ? (
            <span dir="ltr" className="inline-block font-mono tabular-nums">
              {`${formatBytes(item.downloadedBytes, 1, language)} / ${formatBytes(item.totalBytes, 1, language)}`}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <span dir="ltr" className="inline-block font-mono tabular-nums">
                {formatBytes(item.downloadedBytes, 1, language)}
              </span>
              <span className="text-slate-400">/</span>
              <span>{t.unknownSize}</span>
            </span>
          )}
        </div>
      </div>

      {/* Progress & Status */}
      <div className="flex flex-col gap-1.5 w-full">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className={`font-medium whitespace-nowrap ${getStatusColorClass(item.status)}`}>
            {statusText}
          </span>
          <span dir="ltr" className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
            {isIndeterminate ? t.unknownSize : `${progress.toFixed(item.status === 'completed' ? 0 : 1)}%`}
          </span>
        </div>
        <div
          className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={isIndeterminate ? undefined : Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t.progressAria(item.filename)}
        >
          {hasMultipleSegments && item.segments ? (
            <div className="flex h-full w-full gap-px" dir="ltr">
              {item.segments.map((seg) => {
                const segPct = getSegmentProgress(seg);
                return (
                  <div
                    key={seg.index}
                    className="flex-1 h-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden"
                  >
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        seg.status === 'done'
                          ? 'bg-emerald-500'
                          : seg.status === 'error'
                            ? 'bg-rose-500'
                            : item.status === 'paused'
                              ? 'bg-amber-500 dark:bg-amber-400'
                              : 'bg-teal-600 dark:bg-teal-500'
                      }`}
                      style={{ width: `${segPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              className={`h-full rounded-full transition-[width] duration-150 ${getProgressBarColor(item.status)} ${
                isIndeterminate ? 'w-1/3 animate-pulse' : ''
              }`}
              style={isIndeterminate ? undefined : { width: `${progress}%` }}
            />
          )}
        </div>
      </div>

      {/* Speed & ETA */}
      <div className="flex md:flex-col items-center md:items-start justify-between gap-0.5 text-xs">
        <span className="md:hidden text-slate-500 dark:text-slate-400">{t.speedMobileLabel}</span>
        <span
          dir="ltr"
          className={`font-mono tabular-nums ${
            item.status === 'downloading'
              ? 'text-slate-900 dark:text-slate-100 font-medium'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {item.status === 'downloading' ? formatSpeed(item.speedBps) : '—'}
        </span>
        {item.status === 'downloading' && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {item.etaSeconds !== null
              ? `${t.etaPrefix}${formatEta(item.etaSeconds, language)}`
              : t.calculatingEta}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-1 pt-1 md:pt-0">
        {item.status === 'downloading' && (
          <button
            type="button"
            onClick={() => onPause(item.id)}
            title={t.pause}
            aria-label={t.pauseAria(item.filename)}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        )}

        {(item.status === 'paused' || item.status === 'queued') && (
          <button
            type="button"
            onClick={() => onResume(item.id)}
            disabled={Boolean(item.torrentMeta && !item.torrentMeta.webSeedUrl)}
            title={item.downloadedBytes > 0 ? t.resumeAction : t.startAction}
            aria-label={t.resumeAria(item.filename, item.downloadedBytes > 0)}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-teal-700 hover:bg-teal-50 disabled:opacity-40 disabled:cursor-not-allowed dark:text-teal-400 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
          </button>
        )}

        {item.status === 'failed' && (
          <button
            type="button"
            onClick={() => onRetry(item.id)}
            title={t.retryTitle}
            aria-label={t.retryAria(item.filename)}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}

        {item.status === 'completed' && (
          <button
            type="button"
            onClick={() => onSaveFile(item)}
            title={t.saveTitle}
            aria-label={t.saveAria(item.filename)}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onInspect(item.id)}
          title={t.detailsTitle}
          aria-label={t.detailsAria(item.filename)}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Info className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(item.id)}
          title={t.deleteTitle}
          aria-label={t.deleteAria(item.filename)}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-500 dark:hover:text-rose-400 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
