import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Download,
  ExternalLink,
  FolderArchive,
  Globe,
  Home,
  Languages,
  Loader2,
  Lock,
  Play,
  PlaySquare,
  RotateCw,
  SearchCheck,
  Star,
  Subtitles,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  BrowserBookmark,
  FileCategory,
  SniffedResource,
  SubtitleFormat,
  VideoQuality,
} from '../types';
import type { Translations } from '../i18n/translations';
import {
  BROWSER_HOME_URL,
  BROWSER_LIBRARY_URL,
  BROWSER_MEDIA_URL,
  BUILTIN_LIBRARY_RESOURCES,
  BUILTIN_MEDIA_RESOURCES,
  DEFAULT_BOOKMARKS,
  getBuiltinResourcesForUrl,
  isBuiltinBrowserUrl,
  normalizeBrowserAddress,
} from '../utils/browserPages';
import {
  applyQualityToFilename,
  estimateVideoSizeForQuality,
  formatBytes,
  getVideoQualityMeta,
  updateUrlQuality,
  VIDEO_QUALITY_OPTIONS,
} from '../utils/downloadHelpers';
import {
  buildSampleSubtitleUrl,
  buildSubtitleFilename,
  type SubtitleCue,
} from '../utils/subtitles';
import { FileTypeIcon } from './FileTypeIcon';
import { VideoPlayerModal } from './VideoPlayerModal';
import type { TranslatorInitialContext } from './SubtitleTranslatorModal';
import {
  executeAutoTranslate,
  getTranslatedDownloadUrl,
  resolveAutoTranslateRequest,
} from '../utils/autoTranslate';

const BOOKMARKS_STORAGE_KEY = 'bargir_browser_bookmarks_v1';

interface BrowserViewProps {
  language: AppLanguage;
  direction: 'ltr' | 'rtl';
  defaultVideoQuality: VideoQuality;
  t: Translations;
  playerOverrideCues?: SubtitleCue[] | null;
  playerOverrideVttUrl?: string | null;
  onOpenTranslator: (initial?: TranslatorInitialContext) => void;
  onQueueResource: (payload: {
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
  }) => void;
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

function loadSavedBookmarks(): BrowserBookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BrowserBookmark[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b) => b && typeof b.id === 'string' && typeof b.title === 'string' && typeof b.url === 'string'
    );
  } catch {
    return [];
  }
}

export function BrowserView({
  language,
  direction,
  defaultVideoQuality,
  t,
  playerOverrideCues,
  playerOverrideVttUrl,
  onOpenTranslator,
  onQueueResource,
  onNotify,
}: BrowserViewProps) {
  const [history, setHistory] = useState<string[]>([BROWSER_HOME_URL]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const currentUrl = history[historyIdx] ?? BROWSER_HOME_URL;

  const [addressInput, setAddressInput] = useState(BROWSER_HOME_URL);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [iframeKey, setIframeKey] = useState(0);

  const [customBookmarks, setCustomBookmarks] = useState<BrowserBookmark[]>(() =>
    loadSavedBookmarks()
  );

  const [sniffedItems, setSniffedItems] = useState<SniffedResource[]>(() =>
    getBuiltinResourcesForUrl(BROWSER_HOME_URL)
  );
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [grabberOpen, setGrabberOpen] = useState(false);
  const [selectedQualities, setSelectedQualities] = useState<Record<string, VideoQuality>>({});
  const [includePersianSub, setIncludePersianSub] = useState(true);
  const [subtitleFormat, setSubtitleFormat] = useState<SubtitleFormat>('srt');
  const [playingResource, setPlayingResource] = useState<SniffedResource | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(customBookmarks));
    } catch {
      // Ignore storage quota errors
    }
  }, [customBookmarks]);

  const builtin = isBuiltinBrowserUrl(currentUrl);

  const getBookmarkDisplayTitle = useCallback(
    (bm: BrowserBookmark) => {
      if (bm.url === BROWSER_HOME_URL) return t.browserBookmarkHome;
      if (bm.url === BROWSER_MEDIA_URL) return t.browserBookmarkMedia;
      if (bm.url === BROWSER_LIBRARY_URL) return t.browserBookmarkLibrary;
      return bm.title;
    },
    [t]
  );

  const scanExternalPage = useCallback(
    async (targetUrl: string) => {
      setScanning(true);
      setScanError(null);
      try {
        const res = await fetch('/api/sniff', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: targetUrl }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          pageTitle?: string;
          error?: string;
          items?: Array<{
            url: string;
            filename: string;
            category: FileCategory;
            sourceTag?: 'video' | 'audio' | 'link' | 'image' | 'subtitle';
            mimeHint: string;
            subtitleLang?: string;
            subtitleLabel?: string;
          }>;
        };
        if (!res.ok || !data.ok) {
          setSniffedItems([]);
          setScanError(data.error || t.browserScanFailed);
          return;
        }
        const rawItems = data.items || [];
        const detectedPersianSub = rawItems.find(
          (entry) =>
            entry.sourceTag === 'subtitle' &&
            (entry.subtitleLang === 'fa' || /fa|per|fas|farsi|persian/i.test(entry.filename))
        );
        const detectedAnySub =
          detectedPersianSub ?? rawItems.find((entry) => entry.sourceTag === 'subtitle');
        const list: SniffedResource[] = rawItems.map((entry, idx) => ({
          id: `sniff-${idx}-${entry.filename}`,
          url: entry.url,
          filename: entry.filename,
          category: entry.category,
          mimeHint: entry.mimeHint,
          sourceTag: entry.sourceTag,
          isSample: false,
          subtitleLang:
            entry.subtitleLang ??
            (entry.category === 'video' && detectedAnySub ? detectedAnySub.subtitleLang : undefined),
          subtitleLabel:
            entry.subtitleLabel ??
            (entry.category === 'video' && detectedAnySub ? detectedAnySub.subtitleLabel : undefined),
          subtitleUrl:
            entry.category === 'video' && detectedAnySub ? detectedAnySub.url : undefined,
        }));
        setSniffedItems(list);
        if (list.length > 0) {
          setGrabberOpen(true);
        }
        onNotify(t.browserScanResult(list.length), list.length > 0 ? 'success' : 'info');
      } catch {
        setSniffedItems([]);
        setScanError(t.browserScanFailed);
      } finally {
        setScanning(false);
      }
    },
    [onNotify, t]
  );

  const navigateTo = useCallback(
    (rawTarget: string, pushHistory = true) => {
      const normalized = normalizeBrowserAddress(rawTarget);
      if (!normalized.ok) {
        setAddressError(t.browserInvalidAddress);
        return;
      }
      setAddressError(null);
      setScanError(null);
      const nextUrl = normalized.url;
      setAddressInput(nextUrl);

      if (pushHistory) {
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIdx + 1);
          if (sliced[sliced.length - 1] === nextUrl) return sliced;
          return [...sliced, nextUrl];
        });
        setHistoryIdx((prev) => (history[prev] === nextUrl ? prev : prev + 1));
      }

      if (isBuiltinBrowserUrl(nextUrl)) {
        const resources = getBuiltinResourcesForUrl(nextUrl);
        setSniffedItems(resources);
        if (nextUrl === BROWSER_MEDIA_URL || nextUrl === BROWSER_LIBRARY_URL) {
          setGrabberOpen(true);
        }
      } else {
        setSniffedItems([]);
        setIframeKey((k) => k + 1);
        void scanExternalPage(nextUrl);
      }
    },
    [history, historyIdx, scanExternalPage, t.browserInvalidAddress]
  );

  const handleBack = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    const nextUrl = history[nextIdx];
    setHistoryIdx(nextIdx);
    setAddressInput(nextUrl);
    setAddressError(null);
    setScanError(null);
    if (isBuiltinBrowserUrl(nextUrl)) {
      setSniffedItems(getBuiltinResourcesForUrl(nextUrl));
    } else {
      setSniffedItems([]);
    }
  };

  const handleForward = () => {
    if (historyIdx >= history.length - 1) return;
    const nextIdx = historyIdx + 1;
    const nextUrl = history[nextIdx];
    setHistoryIdx(nextIdx);
    setAddressInput(nextUrl);
    setAddressError(null);
    setScanError(null);
    if (isBuiltinBrowserUrl(nextUrl)) {
      setSniffedItems(getBuiltinResourcesForUrl(nextUrl));
    } else {
      setSniffedItems([]);
    }
  };

  const handleReload = () => {
    if (builtin) {
      setSniffedItems(getBuiltinResourcesForUrl(currentUrl));
    } else {
      setIframeKey((k) => k + 1);
      void scanExternalPage(currentUrl);
    }
  };

  const isBookmarked = useMemo(
    () =>
      DEFAULT_BOOKMARKS.some((b) => b.url === currentUrl) ||
      customBookmarks.some((b) => b.url === currentUrl),
    [customBookmarks, currentUrl]
  );

  const handleToggleBookmark = () => {
    if (DEFAULT_BOOKMARKS.some((b) => b.url === currentUrl)) return;
    const exists = customBookmarks.some((b) => b.url === currentUrl);
    if (exists) {
      setCustomBookmarks((prev) => prev.filter((b) => b.url !== currentUrl));
      onNotify(t.browserRemovedBookmark, 'info');
    } else {
      let title = currentUrl;
      try {
        title = new URL(currentUrl).hostname.replace(/^www\./, '');
      } catch {
        // Keep raw URL
      }
      setCustomBookmarks((prev) => [
        ...prev,
        { id: `bm-${Date.now()}`, title, url: currentUrl },
      ]);
      onNotify(t.browserAddedBookmark, 'success');
    }
  };

  const getResourceQuality = (resource: SniffedResource): VideoQuality =>
    selectedQualities[resource.id] ??
    (resource.url.includes('quality=720p') ? '720p' : defaultVideoQuality);

  const resolveResourceSubtitleUrl = (
    resource: SniffedResource,
    format: SubtitleFormat
  ): string | null => {
    const sampleMatch = resource.url.match(/\/api\/sample\/([^/?#]+)/i);
    if (resource.isSample && sampleMatch?.[1] && resource.category === 'video') {
      return buildSampleSubtitleUrl(sampleMatch[1], format);
    }
    return resource.subtitleUrl ?? null;
  };

  const queueSubtitleOnly = (resource: SniffedResource, format: SubtitleFormat, announce = true) => {
    const subUrl = resolveResourceSubtitleUrl(resource, format);
    if (!subUrl) return false;
    const isVideo = resource.category === 'video';
    const quality = isVideo ? getResourceQuality(resource) : undefined;
    const videoName =
      isVideo && quality ? applyQualityToFilename(resource.filename, quality) : resource.filename;
    const ext: SubtitleFormat = subUrl.toLowerCase().includes('.vtt') || subUrl.includes('format=vtt')
      ? 'vtt'
      : subUrl.toLowerCase().includes('.srt') || subUrl.includes('format=srt')
        ? 'srt'
        : format;
    const subFilename = buildSubtitleFilename(videoName, resource.subtitleLang || 'fa', ext);
    onQueueResource({
      url: subUrl,
      filename: subFilename,
      category: 'document',
      mimeType: ext === 'vtt' ? 'text/vtt' : 'application/x-subrip',
      totalBytes: null,
      supportsRange: Boolean(resource.isSample),
      startImmediately: true,
      isSample: Boolean(resource.isSample && subUrl.startsWith('/api/subtitle/')),
    });
    if (announce) {
      onNotify(t.subtitleQueuedToast(subFilename), 'success');
    }
    return true;
  };

  const queueSingleResource = (
    resource: SniffedResource,
    announce = true,
    withSubOverride?: boolean,
    formatOverride?: SubtitleFormat
  ) => {
    const isVideo = resource.category === 'video';
    const quality = isVideo ? getResourceQuality(resource) : undefined;
    const qualityMeta = quality ? getVideoQualityMeta(quality) : null;

    const finalUrl =
      isVideo && resource.isSample && quality
        ? updateUrlQuality(resource.url, quality)
        : resource.url;
    const finalName =
      isVideo && quality
        ? applyQualityToFilename(resource.filename, quality)
        : resource.filename;
    const finalSize =
      isVideo && resource.baseSizeBytes && quality
        ? estimateVideoSizeForQuality(resource.baseSizeBytes, quality)
        : (resource.sizeBytes ?? null);

    onQueueResource({
      url: finalUrl,
      filename: finalName,
      category: resource.category,
      mimeType: isVideo && qualityMeta ? qualityMeta.mimeType : resource.mimeHint,
      totalBytes: finalSize,
      supportsRange: Boolean(resource.isSample),
      startImmediately: true,
      isSample: resource.isSample,
      videoQuality: quality,
      baseSizeBytes: isVideo ? resource.baseSizeBytes : undefined,
    });

    const shouldSub = isVideo && (withSubOverride ?? includePersianSub);
    const chosenFmt = formatOverride ?? subtitleFormat;
    let queuedSub = false;
    let autoStarted = false;

    if (shouldSub) {
      const plan = resolveAutoTranslateRequest({
        mediaUrl: finalUrl,
        subtitleUrl: resolveResourceSubtitleUrl(resource, chosenFmt) ?? undefined,
        subtitleLang: resource.subtitleLang,
        filename: finalName,
        isSample: resource.isSample,
        style: 'faithful',
      });

      if (plan.action === 'use_existing_fa') {
        queuedSub = queueSubtitleOnly(resource, chosenFmt, false);
      } else if (plan.action === 'translate_subtitle' || plan.action === 'translate_media') {
        autoStarted = true;
        onNotify(t.autoTranslatingToast(finalName), 'info');
        void executeAutoTranslate(plan).then((outcome) => {
          if (outcome.ok) {
            const dl = getTranslatedDownloadUrl(outcome.data, chosenFmt);
            onQueueResource({
              url: dl.url,
              filename: dl.filename,
              category: 'document',
              mimeType: dl.mimeType,
              totalBytes: null,
              supportsRange: true,
              startImmediately: true,
              isSample: true,
            });
            onNotify(t.autoTranslatedToast(finalName, outcome.data.sourceLanguage), 'success');
          } else if (outcome.error !== 'Cancelled') {
            onNotify(t.autoTranslateFailedToast(outcome.error), 'error');
          }
        });
      }
    }

    if (announce && !autoStarted) {
      onNotify(
        queuedSub
          ? t.videoAndSubQueuedToast(finalName, chosenFmt)
          : t.browserQueuedToast(finalName),
        'success'
      );
    }
  };

  const handleDownloadAll = () => {
    if (sniffedItems.length === 0) return;
    for (const resource of sniffedItems) {
      queueSingleResource(resource, false);
    }
    onNotify(t.browserQueuedAllToast(sniffedItems.length), 'success');
  };

  return (
    <section
      aria-label={t.browserTitle}
      className="flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[calc(100vh-140px)]"
    >
      {/* ADM-style Browser Toolbar */}
      <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Navigation controls */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleBack}
              disabled={historyIdx <= 0}
              aria-label={t.browserBack}
              title={t.browserBack}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={handleForward}
              disabled={historyIdx >= history.length - 1}
              aria-label={t.browserForward}
              title={t.browserForward}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={handleReload}
              aria-label={t.browserReload}
              title={t.browserReload}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <RotateCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => navigateTo(BROWSER_HOME_URL)}
              aria-label={t.browserHome}
              title={t.browserHome}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>

          {/* Address bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateTo(addressInput);
            }}
            className="flex-1 min-w-[220px] flex items-center gap-1.5"
          >
            <div className="relative flex-1 min-w-0" dir="ltr">
              {builtin ? (
                <Globe
                  className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              ) : (
                <Lock
                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              )}
              <input
                type="text"
                dir="ltr"
                value={addressInput}
                onChange={(e) => {
                  setAddressInput(e.target.value);
                  if (addressError) setAddressError(null);
                }}
                placeholder={t.browserAddressPlaceholder}
                aria-label={t.browserAddressAria}
                className="w-full pl-9 pr-9 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-teal-600 text-left"
              />
              {!builtin && (
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  aria-label={isBookmarked ? t.browserBookmarkRemove : t.browserBookmarkAdd}
                  title={isBookmarked ? t.browserBookmarkRemove : t.browserBookmarkAdd}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-amber-500 cursor-pointer"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      isBookmarked ? 'fill-amber-400 text-amber-400' : ''
                    }`}
                  />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.browserGo}
            </button>
          </form>

          {/* Scanner & ADM Grabber Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {!builtin && (
              <button
                type="button"
                onClick={() => void scanExternalPage(currentUrl)}
                disabled={scanning}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {scanning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500" />
                ) : (
                  <SearchCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                )}
                <span>{scanning ? t.browserScanning : t.browserScanLinks}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenTranslator({ mode: 'media' })}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 text-xs font-semibold text-teal-700 dark:text-teal-300 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Languages className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.translatorBtnShort}</span>
            </button>

            <button
              type="button"
              onClick={() => setGrabberOpen((prev) => !prev)}
              aria-expanded={grabberOpen}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                sniffedItems.length > 0
                  ? 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{t.browserGrabberBtn(sniffedItems.length)}</span>
            </button>
          </div>
        </div>

        {addressError && (
          <p role="alert" className="px-1 text-xs text-rose-600 dark:text-rose-400">
            {addressError}
          </p>
        )}

        {/* Compact Bookmarks Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <Bookmark className="w-3.5 h-3.5 text-slate-400 shrink-0 me-1" aria-hidden="true" />
          {DEFAULT_BOOKMARKS.map((bm) => {
            const active = currentUrl === bm.url;
            return (
              <button
                key={bm.id}
                type="button"
                onClick={() => navigateTo(bm.url)}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-teal-50 text-teal-800 font-semibold dark:bg-teal-950/60 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {getBookmarkDisplayTitle(bm)}
              </button>
            );
          })}
          {customBookmarks.map((bm) => {
            const active = currentUrl === bm.url;
            return (
              <div
                key={bm.id}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-teal-50 text-teal-800 font-semibold dark:bg-teal-950/60 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => navigateTo(bm.url)}
                  className="cursor-pointer truncate max-w-[140px]"
                >
                  {bm.title}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCustomBookmarks((prev) => prev.filter((item) => item.id !== bm.id))
                  }
                  aria-label={t.browserBookmarkRemove}
                  className="opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split: Browser Viewport + ADM Detected Links Drawer */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Viewport */}
        <div className="flex-1 min-w-0 flex flex-col bg-slate-50/40 dark:bg-slate-950/40">
          {currentUrl === BROWSER_HOME_URL && (
            <div className="p-6 sm:p-10 max-w-4xl mx-auto w-full space-y-8">
              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {t.browserStartHeading}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
                  {t.browserStartSub}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.browserDemoSites}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => navigateTo(BROWSER_MEDIA_URL)}
                    className="group text-start p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer space-y-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                      <PlaySquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                        {t.browserMediaHubTitle}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {t.browserMediaHubDesc}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                      <span>{t.browserOpenSite}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo(BROWSER_LIBRARY_URL)}
                    className="group text-start p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 transition-colors cursor-pointer space-y-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                      <FolderArchive className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                        {t.browserLibraryTitle}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {t.browserLibraryDesc}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                      <span>{t.browserOpenSite}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </button>
                </div>
              </div>

              {customBookmarks.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {t.browserBookmarksHeading}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {customBookmarks.map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => navigateTo(bm.url)}
                        className="text-start p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 cursor-pointer transition-colors"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {bm.title}
                        </p>
                        <p dir="ltr" className="mt-0.5 text-[11px] font-mono text-slate-400 truncate">
                          {bm.url}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {t.browserScopeNote}
              </p>
            </div>
          )}

          {currentUrl === BROWSER_MEDIA_URL && (
            <div className="p-6 max-w-4xl mx-auto w-full space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {t.browserMediaHubTitle}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.browserMediaHubDesc}
                  </p>
                </div>

                {/* Persian Subtitle Preference Bar */}
                <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={includePersianSub}
                      onChange={(e) => setIncludePersianSub(e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-teal-700 cursor-pointer"
                    />
                    <Subtitles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
                    <span>{t.includePersianSubLabel}</span>
                  </label>
                  <div className="flex items-center gap-1 ps-2 border-s border-slate-200 dark:border-slate-700" dir="ltr">
                    {(['srt', 'vtt'] as SubtitleFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        aria-pressed={subtitleFormat === fmt}
                        onClick={() => setSubtitleFormat(fmt)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                          subtitleFormat === fmt
                            ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500'
                            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {`.${fmt}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {BUILTIN_MEDIA_RESOURCES.map((res) => {
                  const isVideo = res.category === 'video';
                  const q = getResourceQuality(res);
                  const displaySize =
                    isVideo && res.baseSizeBytes
                      ? estimateVideoSizeForQuality(res.baseSizeBytes, q)
                      : res.sizeBytes;
                  return (
                    <article
                      key={res.id}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          <FileTypeIcon category={res.category} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {language === 'fa' ? res.titleFa : res.titleEn}
                          </h3>
                          <p
                            dir="ltr"
                            className={`text-[11px] font-mono text-slate-400 truncate mt-0.5 ${
                              direction === 'rtl' ? 'text-right' : 'text-left'
                            }`}
                          >
                            {res.filename}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                        {language === 'fa' ? res.descFa : res.descEn}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          {isVideo && (
                            <select
                              value={q}
                              dir="ltr"
                              aria-label={t.selectQualityAria(res.filename)}
                              onChange={(e) =>
                                setSelectedQualities((prev) => ({
                                  ...prev,
                                  [res.id]: e.target.value as VideoQuality,
                                }))
                              }
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-teal-700 dark:text-teal-300 cursor-pointer"
                            >
                              {VIDEO_QUALITY_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {t.qualityLabels[opt.id].selectLabel}
                                </option>
                              ))}
                            </select>
                          )}
                          <span dir="ltr" className="text-[11px] font-mono tabular-nums text-slate-400">
                            {formatBytes(displaySize, 1, language)}
                          </span>
                          {isVideo && res.subtitleUrl && (
                            <>
                              <span aria-hidden="true" className="text-[11px] text-slate-500">·</span>
                              <span className="text-[10px] font-semibold text-teal-700 dark:text-teal-400 whitespace-nowrap">
                                {t.subtitleBadgeFa}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {isVideo && (
                            <button
                              type="button"
                              onClick={() => setPlayingResource(res)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              <Play className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                              <span>{t.watchVideoBtn}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => queueSingleResource(res)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{t.browserDownloadBtn}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {currentUrl === BROWSER_LIBRARY_URL && (
            <div className="p-6 max-w-4xl mx-auto w-full space-y-5">
              <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {t.browserLibraryTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.browserLibraryDesc}
                </p>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                {BUILTIN_LIBRARY_RESOURCES.map((res) => (
                  <div
                    key={res.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        <FileTypeIcon category={res.category} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {language === 'fa' ? res.titleFa : res.titleEn}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {language === 'fa' ? res.descFa : res.descEn}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                          <span dir="ltr" className="font-mono">{res.filename}</span>
                          <span>·</span>
                          <span dir="ltr" className="font-mono tabular-nums">
                            {formatBytes(res.sizeBytes, 1, language)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => queueSingleResource(res)}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.browserDownloadBtn}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!builtin && (
            <div className="flex-1 flex flex-col min-h-[420px]">
              <div className="px-4 py-2.5 bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <span className="leading-relaxed">{t.browserExternalNotice}</span>
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>{t.browserOpenExternal}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {scanError && (
                <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300">
                  {scanError}
                </div>
              )}
              <iframe
                key={`${currentUrl}-${iframeKey}`}
                src={currentUrl}
                title={t.browserTitle}
                sandbox="allow-scripts allow-same-origin allow-forms"
                referrerPolicy="no-referrer"
                className="flex-1 w-full bg-white min-h-[480px]"
              />
            </div>
          )}
        </div>

        {/* ADM-style Detected Downloadable Links Panel */}
        {grabberOpen && (
          <aside
            dir={direction}
            aria-label={t.browserGrabberTitle}
            className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-s border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col max-h-[420px] lg:max-h-none"
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {t.browserGrabberTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setGrabberOpen(false)}
                  aria-label={t.close}
                  className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includePersianSub}
                    onChange={(e) => setIncludePersianSub(e.target.checked)}
                    className="w-3.5 h-3.5 rounded accent-teal-700 cursor-pointer"
                  />
                  <span className="truncate">{t.subtitleBadgeFa}</span>
                </label>
                <div className="flex items-center gap-1" dir="ltr">
                  {(['srt', 'vtt'] as SubtitleFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={subtitleFormat === fmt}
                      onClick={() => setSubtitleFormat(fmt)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border cursor-pointer ${
                        subtitleFormat === fmt
                          ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {`.${fmt}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {sniffedItems.length === 0 ? (
                <p className="p-5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed text-center">
                  {t.browserGrabberEmpty}
                </p>
              ) : (
                sniffedItems.map((res) => {
                  const isVideo = res.category === 'video';
                  const q = getResourceQuality(res);
                  const displaySize =
                    isVideo && res.baseSizeBytes
                      ? estimateVideoSizeForQuality(res.baseSizeBytes, q)
                      : res.sizeBytes;
                  return (
                    <div key={res.id} className="p-3.5 space-y-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                          <FileTypeIcon category={res.category} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            dir="ltr"
                            title={res.filename}
                            className={`text-xs font-semibold text-slate-900 dark:text-slate-100 truncate ${
                              direction === 'rtl' ? 'text-right' : 'text-left'
                            }`}
                          >
                            {res.filename}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                            <span>
                              {res.sourceTag === 'subtitle'
                                ? t.subtitleTrackLabel
                                : t.categoryLabels[res.category]}
                            </span>
                            {displaySize ? (
                              <>
                                <span>·</span>
                                <span dir="ltr" className="font-mono tabular-nums">
                                  {formatBytes(displaySize, 1, language)}
                                </span>
                              </>
                            ) : null}
                            {(res.subtitleLang === 'fa' || res.subtitleUrl) && (
                              <>
                                <span>·</span>
                                <span className="text-teal-600 dark:text-teal-400 font-medium">
                                  {t.subtitleBadgeFa}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {isVideo ? (
                          <select
                            value={q}
                            dir="ltr"
                            aria-label={t.selectQualityAria(res.filename)}
                            onChange={(e) =>
                              setSelectedQualities((prev) => ({
                                ...prev,
                                [res.id]: e.target.value as VideoQuality,
                              }))
                            }
                            className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-teal-700 dark:text-teal-300 cursor-pointer"
                          >
                            {VIDEO_QUALITY_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {t.qualityLabels[opt.id].selectLabel}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span />
                        )}
                        <div className="flex items-center gap-1">
                          {isVideo && (
                            <button
                              type="button"
                              onClick={() => setPlayingResource(res)}
                              aria-label={`${t.watchVideoBtn} ${res.filename}`}
                              title={t.watchVideoBtn}
                              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-teal-700 dark:text-teal-400 cursor-pointer"
                            >
                              <Play className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => queueSingleResource(res)}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3 h-3" />
                            <span>{t.browserDownloadBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {sniffedItems.length > 1 && (
              <div className="p-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:opacity-90 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer transition-opacity"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.browserDownloadAll(sniffedItems.length)}</span>
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      <VideoPlayerModal
        resource={
          playingResource && playerOverrideVttUrl
            ? {
                ...playingResource,
                subtitleUrl: playerOverrideVttUrl,
                subtitleLang: 'fa',
                subtitleLabel: 'فارسی',
              }
            : playingResource
        }
        quality={playingResource ? getResourceQuality(playingResource) : defaultVideoQuality}
        includePersianSub={includePersianSub}
        subtitleFormat={subtitleFormat}
        language={language}
        t={t}
        overrideCues={playerOverrideCues}
        onClose={() => setPlayingResource(null)}
        onChangeQuality={(nextQ) => {
          if (!playingResource) return;
          setSelectedQualities((prev) => ({ ...prev, [playingResource.id]: nextQ }));
        }}
        onTogglePersianSub={setIncludePersianSub}
        onChangeSubtitleFormat={setSubtitleFormat}
        onDownloadVideo={(res, withSub, fmt) => queueSingleResource(res, true, withSub, fmt)}
        onDownloadSubtitleOnly={(res, fmt) => {
          queueSubtitleOnly(res, fmt, true);
        }}
        onOpenTranslator={(res) => {
          onOpenTranslator({
            mode: res.isSample ? 'media' : res.subtitleUrl ? 'subtitles' : 'media',
            mediaUrl: res.url,
            subtitleUrl: res.subtitleUrl,
            filename: res.filename,
            fromPlayer: true,
          });
        }}
      />
    </section>
  );
}
