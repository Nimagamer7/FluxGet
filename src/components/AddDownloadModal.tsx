import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Link2,
  ListPlus,
  Loader2,
  Magnet,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  FileCategory,
  ProbeResult,
  SampleFileMeta,
  SubtitleFormat,
  TorrentMetadata,
  VideoQuality,
} from '../types';
import type { Translations } from '../i18n/translations';
import {
  applyQualityToFilename,
  estimateVideoSizeForQuality,
  extractFilenameFromUrl,
  formatBytes,
  getVideoQualityMeta,
  inferCategory,
  isValidDownloadUrl,
  parseBatchUrls,
  sanitizeFilename,
  updateUrlQuality,
  VIDEO_QUALITY_OPTIONS,
} from '../utils/downloadHelpers';
import {
  buildSampleSubtitleUrl,
  buildSubtitleFilename,
} from '../utils/subtitles';
import {
  buildSampleTorrentBytes,
  parseMagnetUri,
  parseTorrentBytes,
  sumSelectedTorrentBytes,
} from '../utils/torrentParser';

export type AddModalTab = 'single' | 'batch' | 'torrent';

interface AddDownloadModalProps {
  open: boolean;
  initialTab?: AddModalTab;
  initialUrl?: string;
  defaultVideoQuality: VideoQuality;
  defaultConnections: number;
  language: AppLanguage;
  t: Translations;
  samples: SampleFileMeta[];
  onClose: () => void;
  onAddSingle: (payload: {
    url: string;
    filename: string;
    category: FileCategory;
    mimeType: string;
    totalBytes: number | null;
    supportsRange: boolean;
    startImmediately: boolean;
    isSample?: boolean;
    videoQuality?: VideoQuality;
    baseSizeBytes?: number | null;
    connections?: number;
  }) => void;
  onAutoTranslateVideo?: (params: {
    mediaUrl: string;
    subtitleUrl?: string;
    filename: string;
    format: SubtitleFormat;
    startImmediately: boolean;
  }) => void;
  onAddBatch: (urls: string[], startImmediately: boolean) => void;
  onAddTorrent: (meta: TorrentMetadata) => void;
}

const CATEGORIES: FileCategory[] = [
  'video',
  'audio',
  'document',
  'archive',
  'software',
  'image',
  'other',
];

const CONNECTION_PRESETS = [1, 2, 4, 8, 16, 32];

export function AddDownloadModal({
  open,
  initialTab = 'single',
  initialUrl = '',
  defaultVideoQuality,
  defaultConnections,
  language,
  t,
  samples,
  onClose,
  onAddSingle,
  onAutoTranslateVideo,
  onAddBatch,
  onAddTorrent,
}: AddDownloadModalProps) {
  const [tab, setTab] = useState<AddModalTab>(initialTab);
  const [url, setUrl] = useState(initialUrl);
  const [filename, setFilename] = useState('');
  const [category, setCategory] = useState<FileCategory>('other');
  const [videoQuality, setVideoQuality] = useState<VideoQuality>(defaultVideoQuality);
  const [connections, setConnections] = useState<number>(defaultConnections);
  const [baseSizeBytes, setBaseSizeBytes] = useState<number | null>(null);
  const [includePersianSub, setIncludePersianSub] = useState(true);
  const [subtitleFormat, setSubtitleFormat] = useState<SubtitleFormat>('srt');
  const [customSubUrl, setCustomSubUrl] = useState('');
  const [startImmediately, setStartImmediately] = useState(true);
  const [probing, setProbing] = useState(false);
  const [probeInfo, setProbeInfo] = useState<ProbeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [batchText, setBatchText] = useState('');

  // Torrent / Magnet state
  const [magnetInput, setMagnetInput] = useState('');
  const [torrentMeta, setTorrentMeta] = useState<TorrentMetadata | null>(null);
  const [parsingTorrent, setParsingTorrent] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setUrl(initialTab === 'torrent' ? '' : initialUrl);
    setMagnetInput(initialTab === 'torrent' ? initialUrl : '');
    setFilename(
      initialTab !== 'torrent' && initialUrl ? extractFilenameFromUrl(initialUrl) : ''
    );
    setCategory(
      initialTab !== 'torrent' && initialUrl
        ? inferCategory(extractFilenameFromUrl(initialUrl))
        : 'other'
    );
    setVideoQuality(defaultVideoQuality);
    setConnections(defaultConnections);
    setBaseSizeBytes(null);
    setIncludePersianSub(true);
    setSubtitleFormat('srt');
    setCustomSubUrl('');
    setProbeInfo(null);
    setError(null);
    setBatchText('');
    setTorrentMeta(null);

    if (initialTab === 'torrent' && initialUrl.trim().toLowerCase().startsWith('magnet:?')) {
      const parsed = parseMagnetUri(initialUrl);
      if (parsed.ok) {
        setTorrentMeta(parsed.meta);
      } else {
        setError(parsed.error);
      }
    }
  }, [open, initialTab, initialUrl, defaultVideoQuality, defaultConnections]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const parsedBatch = useMemo(() => parseBatchUrls(batchText), [batchText]);

  const torrentSelectedCount = useMemo(
    () => (torrentMeta ? torrentMeta.files.filter((f) => f.selected).length : 0),
    [torrentMeta]
  );

  const torrentSelectedBytes = useMemo(
    () => (torrentMeta ? sumSelectedTorrentBytes(torrentMeta.files) : 0),
    [torrentMeta]
  );

  if (!open) return null;

  const handleProbe = async (targetUrl?: string) => {
    const raw = (targetUrl ?? url).trim();
    const localCheck = isValidDownloadUrl(raw, language);
    if (!localCheck.ok || !localCheck.normalized) {
      setError(localCheck.error || t.errInvalidLink);
      setProbeInfo(null);
      return;
    }

    setError(null);
    setProbing(true);
    try {
      const res = await fetch('/api/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: localCheck.normalized }),
      });
      const data = (await res.json()) as ProbeResult;
      if (!res.ok || !data.ok) {
        setProbeInfo(null);
        setError(data.error || t.probeFailed);
        return;
      }
      setProbeInfo(data);
      setUrl(data.finalUrl);
      setFilename(data.filename);
      setCategory(data.category);
      if (data.category === 'video' && data.contentLength) {
        setBaseSizeBytes(data.contentLength);
      }
    } catch {
      setError(t.probeNetworkError);
    } finally {
      setProbing(false);
    }
  };

  const handleSelectQuality = (nextQuality: VideoQuality) => {
    setVideoQuality(nextQuality);
    if (filename) {
      setFilename(applyQualityToFilename(filename, nextQuality));
    }
    if (url.startsWith('/api/sample/')) {
      setUrl(updateUrlQuality(url, nextQuality));
    }
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = isValidDownloadUrl(url, language);
    if (!check.ok || !check.normalized) {
      setError(check.error || t.errInvalidLink);
      return;
    }

    const isVideo = category === 'video';
    const qualityMeta = getVideoQualityMeta(videoQuality);
    const rawName = sanitizeFilename(filename.trim() || extractFilenameFromUrl(check.normalized));
    const finalName = isVideo ? applyQualityToFilename(rawName, videoQuality) : rawName;
    const isSample = check.normalized.startsWith('/api/sample/');
    const finalUrl = isVideo && isSample ? updateUrlQuality(check.normalized, videoQuality) : check.normalized;
    const estimatedBytes =
      isVideo && baseSizeBytes
        ? estimateVideoSizeForQuality(baseSizeBytes, videoQuality)
        : probeInfo?.contentLength ?? null;

    onAddSingle({
      url: finalUrl,
      filename: finalName,
      category,
      mimeType: isVideo ? qualityMeta.mimeType : probeInfo?.contentType || 'application/octet-stream',
      totalBytes: estimatedBytes,
      supportsRange: probeInfo?.supportsRange ?? isSample,
      startImmediately,
      isSample,
      videoQuality: isVideo ? videoQuality : undefined,
      baseSizeBytes: isVideo ? baseSizeBytes : undefined,
      connections,
    });

    if (isVideo && includePersianSub) {
      const sampleMatch = finalUrl.match(/\/api\/sample\/([^/?#]+)/i);
      const customRaw = customSubUrl.trim();
      if (isSample && sampleMatch?.[1]) {
        const sampleSubUrl = buildSampleSubtitleUrl(sampleMatch[1], subtitleFormat);
        onAddSingle({
          url: sampleSubUrl,
          filename: buildSubtitleFilename(finalName, 'fa', subtitleFormat),
          category: 'document',
          mimeType: subtitleFormat === 'vtt' ? 'text/vtt' : 'application/x-subrip',
          totalBytes: null,
          supportsRange: true,
          startImmediately,
          isSample: true,
          connections: 1,
        });
      } else if (customRaw) {
        const subCheck = isValidDownloadUrl(customRaw, language);
        if (subCheck.ok && subCheck.normalized) {
          const looksPersian = /[._-](fa|per|fas|farsi|persian)(?:[._-]|$)/i.test(subCheck.normalized);
          if (looksPersian || !onAutoTranslateVideo) {
            onAddSingle({
              url: subCheck.normalized,
              filename: buildSubtitleFilename(finalName, 'fa', subtitleFormat),
              category: 'document',
              mimeType: subtitleFormat === 'vtt' ? 'text/vtt' : 'application/x-subrip',
              totalBytes: null,
              supportsRange: false,
              startImmediately,
              isSample: false,
              connections: 1,
            });
          } else {
            onAutoTranslateVideo({
              mediaUrl: finalUrl,
              subtitleUrl: subCheck.normalized,
              filename: finalName,
              format: subtitleFormat,
              startImmediately,
            });
          }
        }
      } else if (onAutoTranslateVideo && /^https?:\/\//i.test(finalUrl)) {
        onAutoTranslateVideo({
          mediaUrl: finalUrl,
          filename: finalName,
          format: subtitleFormat,
          startImmediately,
        });
      }
    }
    onClose();
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedBatch.valid.length === 0) {
      setError(t.batchErrorEmpty);
      return;
    }
    onAddBatch(parsedBatch.valid, startImmediately);
    onClose();
  };

  const handleInspectMagnet = () => {
    const res = parseMagnetUri(magnetInput);
    if (!res.ok) {
      setTorrentMeta(null);
      setError(res.error);
      return;
    }
    setError(null);
    setTorrentMeta(res.meta);
  };

  const handleTorrentFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParsingTorrent(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const res = await parseTorrentBytes(new Uint8Array(buf));
      if (!res.ok) {
        setTorrentMeta(null);
        setError(res.error);
        return;
      }
      setTorrentMeta(res.meta);
    } catch {
      setError(t.torrentErrorEmpty);
    } finally {
      setParsingTorrent(false);
    }
  };

  const handleLoadSampleTorrent = async () => {
    setParsingTorrent(true);
    setError(null);
    try {
      const bytes = buildSampleTorrentBytes();
      const res = await parseTorrentBytes(bytes);
      if (res.ok) {
        setTorrentMeta(res.meta);
      } else {
        setError(res.error);
      }
    } finally {
      setParsingTorrent(false);
    }
  };

  const handleToggleTorrentEntry = (idx: number) => {
    setTorrentMeta((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        files: prev.files.map((f, i) => (i === idx ? { ...f, selected: !f.selected } : f)),
      };
    });
  };

  const handleSetAllTorrentEntries = (selected: boolean) => {
    setTorrentMeta((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        files: prev.files.map((f) => ({ ...f, selected })),
      };
    });
  };

  const handleTorrentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!torrentMeta) {
      setError(t.torrentErrorEmpty);
      return;
    }
    onAddTorrent(torrentMeta);
    onClose();
  };

  const handlePickSample = (sample: SampleFileMeta) => {
    const isVideo = sample.category === 'video';
    const selectedQ = videoQuality;
    const nextUrl = isVideo ? updateUrlQuality(sample.url, selectedQ) : sample.url;
    const nextName = isVideo ? applyQualityToFilename(sample.filename, selectedQ) : sample.filename;
    const nextSize = isVideo ? estimateVideoSizeForQuality(sample.sizeBytes, selectedQ) : sample.sizeBytes;
    setUrl(nextUrl);
    setFilename(nextName);
    setCategory(sample.category);
    setBaseSizeBytes(isVideo ? sample.sizeBytes : null);
    setError(null);
    setProbeInfo({
      ok: true,
      finalUrl: nextUrl,
      filename: nextName,
      contentType: isVideo ? getVideoQualityMeta(selectedQ).mimeType : sample.mimeType,
      contentLength: nextSize,
      supportsRange: true,
      category: sample.category,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-download-title"
    >
      <button
        type="button"
        aria-label={t.closeModal}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/55 backdrop-blur-[1px]"
      />

      <div className="relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 id="add-download-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.addModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAddModalAria}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-6 pt-4 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'single'}
              onClick={() => {
                setTab('single');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'single'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.tabSingle}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'batch'}
              onClick={() => {
                setTab('batch');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'batch'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ListPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.tabBatch}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'torrent'}
              onClick={() => {
                setTab('torrent');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'torrent'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Magnet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.tabTorrent}</span>
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          {tab === 'single' && (
            <form onSubmit={handleSingleSubmit} className="px-6 pt-5 pb-0 space-y-3.5">
              <div>
                <label htmlFor="single-url-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.singleUrlLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="single-url-input"
                    type="text"
                    dir="ltr"
                    value={url}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.trim().toLowerCase().startsWith('magnet:?')) {
                        setTab('torrent');
                        setMagnetInput(val);
                        const parsed = parseMagnetUri(val);
                        if (parsed.ok) {
                          setTorrentMeta(parsed.meta);
                          setError(null);
                        } else {
                          setError(parsed.error);
                        }
                        return;
                      }
                      setUrl(val);
                      setError(null);
                      setProbeInfo(null);
                      if (!filename && val.trim().startsWith('http')) {
                        const guessed = extractFilenameFromUrl(val.trim());
                        setFilename(guessed);
                        setCategory(inferCategory(guessed));
                      }
                    }}
                    placeholder="https://example.com/archive.zip"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => void handleProbe()}
                    disabled={probing}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60 whitespace-nowrap transition-colors"
                  >
                    {probing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{t.checkLink}</span>
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {t.singleUrlHint}
                </p>
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {probeInfo && (
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 min-w-0">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="font-medium truncate">{t.probeSuccess}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 shrink-0 text-xs">
                    <span dir="ltr" className="font-mono tabular-nums">
                      {formatBytes(probeInfo.contentLength, 1, language)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{probeInfo.supportsRange ? t.resumableShort : t.nonResumableShort}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="single-filename-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.saveFilenameLabel}
                  </label>
                  <input
                    id="single-filename-input"
                    type="text"
                    dir="ltr"
                    value={filename}
                    onChange={(e) => setFilename(e.target.value)}
                    placeholder="file.zip"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label htmlFor="single-category-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.categoryLabel}
                  </label>
                  <select
                    id="single-category-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FileCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.categoryLabels[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Parallel Connections selector */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.connectionsLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                    {t.connectionsUnit(connections)}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5" role="group" aria-label={t.connectionsLabel} dir="ltr">
                  {CONNECTION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={connections === preset}
                      onClick={() => setConnections(preset)}
                      className={`py-1.5 rounded-md text-xs font-mono tabular-nums font-semibold border transition-colors cursor-pointer ${
                        connections === preset
                          ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {category === 'video' && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t.videoQualityHeading}
                    </span>
                    <span dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {getVideoQualityMeta(videoQuality).resolution}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup" aria-label={t.videoQualityAria}>
                    {VIDEO_QUALITY_OPTIONS.map((opt) => {
                      const isSelected = videoQuality === opt.id;
                      const estSize = estimateVideoSizeForQuality(baseSizeBytes, opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => handleSelectQuality(opt.id)}
                          className={`px-3 py-2 rounded-lg border text-start transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:border-teal-500 dark:text-teal-200'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-teal-400'
                          }`}
                        >
                          <span className="block text-xs font-semibold whitespace-nowrap">
                            {t.qualityLabels[opt.id].shortLabel}
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                            <span dir="ltr" className="font-mono">{opt.resolution}</span>
                            {estSize !== null && (
                              <span dir="ltr" className="font-mono tabular-nums">
                                {formatBytes(estSize, 1, language)}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Persian Subtitle Option */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includePersianSub}
                          onChange={(e) => setIncludePersianSub(e.target.checked)}
                          className="w-4 h-4 rounded accent-teal-700 cursor-pointer"
                        />
                        <span>{t.includePersianSubLabel}</span>
                      </label>
                      {includePersianSub && (
                        <div className="flex items-center gap-1" dir="ltr">
                          {(['srt', 'vtt'] as SubtitleFormat[]).map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              aria-pressed={subtitleFormat === fmt}
                              onClick={() => setSubtitleFormat(fmt)}
                              className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold border cursor-pointer ${
                                subtitleFormat === fmt
                                  ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {`.${fmt}`}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {includePersianSub && !url.startsWith('/api/sample/') && (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          dir="ltr"
                          value={customSubUrl}
                          onChange={(e) => setCustomSubUrl(e.target.value)}
                          aria-label={t.subtitleCustomUrlLabel}
                          placeholder={t.subtitleCustomUrlPlaceholder}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                        />
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.autoTranslateHint}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {samples.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                    {t.samplesHint}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {samples.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handlePickSample(sample)}
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 text-[11px] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                      >
                        {t.sampleTitles[sample.id] ?? sample.titleFa}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2.5 pt-1 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={startImmediately}
                  onChange={(e) => setStartImmediately(e.target.checked)}
                  className="w-4 h-4 rounded accent-teal-700 cursor-pointer"
                />
                <span>{t.startImmediatelyLabel}</span>
              </label>

              <div className="sticky bottom-0 -mx-6 px-6 py-3.5 mt-2 bg-white dark:bg-slate-900 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t.addToDownloads}
                </button>
              </div>
            </form>
          )}

          {tab === 'batch' && (
            <form onSubmit={handleBatchSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="batch-url-textarea" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.batchLabel}
                </label>
                <textarea
                  id="batch-url-textarea"
                  rows={6}
                  dir="ltr"
                  value={batchText}
                  onChange={(e) => {
                    setBatchText(e.target.value);
                    setError(null);
                  }}
                  placeholder={'https://example.com/file-1.pdf\nhttps://example.com/file-2.zip\n/api/sample/guide-pdf'}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 font-mono leading-relaxed placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-y"
                />
                {batchText.trim() && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                      {t.batchValid(parsedBatch.valid.length)}
                    </span>
                    {parsedBatch.duplicates > 0 && (
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        · {t.batchDuplicate(parsedBatch.duplicates)}
                      </span>
                    )}
                    {parsedBatch.invalid.length > 0 && (
                      <span className="text-rose-600 dark:text-rose-400 tabular-nums">
                        · {t.batchInvalid(parsedBatch.invalid.length)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={startImmediately}
                  onChange={(e) => setStartImmediately(e.target.checked)}
                  className="w-4 h-4 rounded accent-teal-700 cursor-pointer"
                />
                <span>{t.autoStartBatchLabel}</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {parsedBatch.valid.length > 0 ? t.addBatchCount(parsedBatch.valid.length) : t.addLinks}
                </button>
              </div>
            </form>
          )}

          {tab === 'torrent' && (
            <form onSubmit={handleTorrentSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="magnet-uri-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.magnetLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="magnet-uri-input"
                    type="text"
                    dir="ltr"
                    value={magnetInput}
                    onChange={(e) => {
                      setMagnetInput(e.target.value);
                      setError(null);
                    }}
                    placeholder={t.magnetPlaceholder}
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={handleInspectMagnet}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 shrink-0 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    {t.parseMagnetBtn}
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".torrent,application/x-bittorrent"
                    onChange={(e) => void handleTorrentFileChange(e)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={parsingTorrent}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    {parsingTorrent ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{t.uploadTorrentBtn}</span>
                  </button>
                  <button
                    type="button"
                    disabled={parsingTorrent}
                    onClick={() => void handleLoadSampleTorrent()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500 text-xs font-medium text-teal-700 dark:text-teal-400 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.trySampleTorrentBtn}</span>
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs border border-rose-200 dark:border-rose-900/60">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {torrentMeta && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span dir="ltr" className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {torrentMeta.name}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                        {t.torrentTrackersCount(torrentMeta.trackers.length)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{t.torrentInfoHash}:</span>
                      <span dir="ltr" className="font-mono text-teal-700 dark:text-teal-400 truncate">
                        {torrentMeta.infoHash}
                      </span>
                    </div>
                  </div>

                  <div className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 text-[11px]">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {t.torrentSelectFiles}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSetAllTorrentEntries(true)}
                        className="text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                      >
                        {t.torrentSelectAll}
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <button
                        type="button"
                        onClick={() => handleSetAllTorrentEntries(false)}
                        className="text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
                      >
                        {t.torrentClearAll}
                      </button>
                    </div>
                  </div>

                  <ul className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                    {torrentMeta.files.map((entry, idx) => (
                      <li key={`${entry.path}-${idx}`}>
                        <label className="flex items-center justify-between gap-3 px-3.5 py-2 hover:bg-slate-100/70 dark:hover:bg-slate-900/70 cursor-pointer select-none">
                          <span className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={entry.selected}
                              onChange={() => handleToggleTorrentEntry(idx)}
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

                  <div className="px-3.5 py-2 bg-slate-100/70 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span className="tabular-nums">
                      {t.torrentSelectedSummary(torrentSelectedCount, torrentMeta.files.length)}
                    </span>
                    <span dir="ltr" className="font-mono tabular-nums font-semibold">
                      {torrentSelectedBytes > 0 ? formatBytes(torrentSelectedBytes, 1, language) : '—'}
                    </span>
                  </div>
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 rounded-lg px-3 py-2.5">
                {t.torrentWebNotice}
              </p>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={!torrentMeta}
                  className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t.torrentAddBtn}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
