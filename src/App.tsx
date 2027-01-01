import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FolderOpen,
  Globe,
  Link2,
  ListPlus,
  Menu,
  Pause,
  Play,
  PlayCircle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  ActiveWorkspaceTab,
  AppLanguage,
  DownloadItem,
  DownloadSettings,
  FileCategory,
  QueueSchedule,
  SampleFileMeta,
  SegmentState,
  SortDirection,
  SortField,
  StatusFilter,
  TorrentMetadata,
  VideoQuality,
} from './types';
import {
  applyQualityToFilename,
  calculateEtaSeconds,
  calculateThrottleDelayMs,
  computeDownloadStats,
  createSeedDownloads,
  DEFAULT_SETTINGS,
  estimateVideoSizeForQuality,
  extractFilenameFromUrl,
  filterDownloads,
  formatBytes,
  formatSpeed,
  getVideoQualityMeta,
  inferCategory,
  isValidDownloadUrl,
  sanitizeFilename,
  smoothSpeed,
  updateUrlQuality,
  VIDEO_QUALITY_OPTIONS,
} from './utils/downloadHelpers';
import {
  computeSha256Hex,
  createSegments,
  DEFAULT_SCHEDULE,
  evaluateScheduleTrigger,
  formatTimeHHMM,
  getSegmentLength,
  sumSegmentsDownloaded,
} from './utils/segmentEngine';
import { sumSelectedTorrentBytes } from './utils/torrentParser';
import { getDirection, getTranslations } from './i18n/translations';
import { Sidebar } from './components/Sidebar';
import { DownloadRow } from './components/DownloadRow';
import { SpeedSparkline } from './components/SpeedSparkline';
import { AddDownloadModal, type AddModalTab } from './components/AddDownloadModal';
import { DetailsDrawer } from './components/DetailsDrawer';
import { SettingsModal } from './components/SettingsModal';
import { SchedulerModal } from './components/SchedulerModal';
import { BrowserView } from './components/BrowserView';
import {
  SubtitleTranslatorModal,
  type TranslatorInitialContext,
} from './components/SubtitleTranslatorModal';
import type { SubtitleCue } from './utils/subtitles';
import {
  executeAutoTranslate,
  getTranslatedDownloadUrl,
  resolveAutoTranslateRequest,
} from './utils/autoTranslate';

const STORAGE_ITEMS_KEY = 'bargir_downloads_v2';
const STORAGE_SETTINGS_KEY = 'fluxget_settings_v1';
const LEGACY_SETTINGS_KEY = 'bargir_settings_v3';
const SPARKLINE_POINTS = 36;
const MIN_MULTICONN_BYTES = 128 * 1024;

interface RuntimeTransfer {
  chunks: Uint8Array[];
  received: number;
  segmentBuffers: Map<number, Uint8Array[]>;
  segments: SegmentState[];
  totalBytes: number | null;
  controller: AbortController | null;
  blob: Blob | null;
}

function loadSavedItems(): DownloadItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_ITEMS_KEY);
    if (!raw) return createSeedDownloads();
    const parsed = JSON.parse(raw) as DownloadItem[];
    if (!Array.isArray(parsed)) return createSeedDownloads();
    // After reload, any previously active transfer becomes safely paused (resumable from 0)
    return parsed.map((item) => ({
      ...item,
      status: item.status === 'downloading' ? 'paused' : item.status,
      speedBps: 0,
      etaSeconds: null,
      hasLocalBlob: false,
    }));
  } catch {
    return createSeedDownloads();
  }
}

function normalizeSchedule(raw?: Partial<QueueSchedule>): QueueSchedule {
  if (!raw || typeof raw !== 'object') return DEFAULT_SCHEDULE;
  const hhmm = /^\d{2}:\d{2}$/;
  const validDays = Array.isArray(raw.days)
    ? raw.days.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6)
    : DEFAULT_SCHEDULE.days;
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_SCHEDULE.enabled,
    startTime: typeof raw.startTime === 'string' && hhmm.test(raw.startTime)
      ? raw.startTime
      : DEFAULT_SCHEDULE.startTime,
    stopEnabled: typeof raw.stopEnabled === 'boolean' ? raw.stopEnabled : DEFAULT_SCHEDULE.stopEnabled,
    stopTime: typeof raw.stopTime === 'string' && hhmm.test(raw.stopTime)
      ? raw.stopTime
      : DEFAULT_SCHEDULE.stopTime,
    days: validDays.length > 0 ? Array.from(new Set(validDays)) : DEFAULT_SCHEDULE.days,
  };
}

function loadSavedSettings(): DownloadSettings {
  try {
    const raw =
      localStorage.getItem(STORAGE_SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DownloadSettings>;
    return {
      maxConcurrent:
        typeof parsed.maxConcurrent === 'number'
          ? Math.max(1, Math.min(6, parsed.maxConcurrent))
          : DEFAULT_SETTINGS.maxConcurrent,
      connectionsPerDownload:
        typeof parsed.connectionsPerDownload === 'number'
          ? Math.max(1, Math.min(32, Math.round(parsed.connectionsPerDownload)))
          : DEFAULT_SETTINGS.connectionsPerDownload,
      speedLimitKBps:
        typeof parsed.speedLimitKBps === 'number'
          ? Math.max(0, parsed.speedLimitKBps)
          : DEFAULT_SETTINGS.speedLimitKBps,
      autoStartQueue:
        typeof parsed.autoStartQueue === 'boolean'
          ? parsed.autoStartQueue
          : DEFAULT_SETTINGS.autoStartQueue,
      defaultVideoQuality:
        parsed.defaultVideoQuality &&
        VIDEO_QUALITY_OPTIONS.some((opt) => opt.id === parsed.defaultVideoQuality)
          ? parsed.defaultVideoQuality
          : DEFAULT_SETTINGS.defaultVideoQuality,
      language: parsed.language === 'fa' ? 'fa' : 'en',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      schedule: normalizeSchedule(parsed.schedule),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function triggerBrowserSave(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = sanitizeFilename(filename);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

function buildDownloadEndpoint(item: DownloadItem): string {
  if (
    item.isSample ||
    item.url.startsWith('/api/sample/') ||
    item.url.startsWith('/api/subtitle/')
  ) {
    return item.url;
  }
  const params = new URLSearchParams({
    url: item.url,
    filename: item.filename,
  });
  return `/api/download?${params.toString()}`;
}

export default function App() {
  const [items, setItems] = useState<DownloadItem[]>(() => loadSavedItems());
  const [settings, setSettings] = useState<DownloadSettings>(() => loadSavedSettings());
  const [samples, setSamples] = useState<SampleFileMeta[]>([]);

  const [activeTab, setActiveTab] = useState<ActiveWorkspaceTab>('downloads');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<FileCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalTab, setAddModalTab] = useState<AddModalTab>('single');
  const [addModalInitialUrl, setAddModalInitialUrl] = useState('');
  const [quickUrl, setQuickUrl] = useState('');
  const [quickUrlError, setQuickUrlError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [translatorOpen, setTranslatorOpen] = useState(false);
  const [translatorInitial, setTranslatorInitial] = useState<TranslatorInitialContext | null>(null);
  const [playerOverrideCues, setPlayerOverrideCues] = useState<SubtitleCue[] | null>(null);
  const [playerOverrideVttUrl, setPlayerOverrideVttUrl] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [speedHistory, setSpeedHistory] = useState<number[]>(() =>
    new Array(SPARKLINE_POINTS).fill(0)
  );
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'error' } | null>(null);

  const transfersRef = useRef<Map<string, RuntimeTransfer>>(new Map());
  const itemsRef = useRef<DownloadItem[]>(items);
  const settingsRef = useRef<DownloadSettings>(settings);
  const toastTimerRef = useRef<number | null>(null);
  const lastScheduleKeyRef = useRef<string>('');

  itemsRef.current = items;
  settingsRef.current = settings;

  const t = useMemo(() => getTranslations(settings.language), [settings.language]);
  const direction = getDirection(settings.language);
  const tRef = useRef(t);
  tRef.current = t;

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const handleChangeLanguage = useCallback((language: AppLanguage) => {
    setSettings((prev) => ({ ...prev, language }));
    setQuickUrlError(null);
  }, []);

  // Apply theme, language, text direction, and document title on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = settings.language;
    root.dir = direction;
    document.title = t.docTitle;
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings, direction, t.docTitle]);

  // Persist download list (without binary blobs or transient speeds)
  useEffect(() => {
    try {
      const serializable = items.map(({ hasLocalBlob: _b, speedBps: _s, etaSeconds: _e, ...rest }) => ({
        ...rest,
        speedBps: 0,
        etaSeconds: null,
      }));
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  // Fetch available built-in sample metadata
  useEffect(() => {
    let active = true;
    fetch('/api/samples')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.samples)) {
          setSamples(data.samples as SampleFileMeta[]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Sample real aggregate speed every 350ms for the sparkline
  useEffect(() => {
    const id = window.setInterval(() => {
      const currentSpeed = itemsRef.current.reduce(
        (sum, item) => (item.status === 'downloading' ? sum + item.speedBps : sum),
        0
      );
      setSpeedHistory((prev) => {
        if (currentSpeed === 0 && prev.every((v) => v === 0)) {
          return prev;
        }
        return [...prev.slice(1), currentSpeed];
      });
    }, 350);
    return () => window.clearInterval(id);
  }, []);

  // Cleanup active streams on unmount
  useEffect(() => {
    const transfers = transfersRef.current;
    return () => {
      for (const entry of transfers.values()) {
        entry.controller?.abort();
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const getRuntime = (id: string): RuntimeTransfer => {
    let rt = transfersRef.current.get(id);
    if (!rt) {
      rt = {
        chunks: [],
        received: 0,
        segmentBuffers: new Map(),
        segments: [],
        totalBytes: null,
        controller: null,
        blob: null,
      };
      transfersRef.current.set(id, rt);
    }
    return rt;
  };

  const startDownload = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target || target.status === 'downloading') return;
      if (target.torrentMeta && !target.torrentMeta.webSeedUrl) {
        showToast(tRef.current.torrentWebNotice, 'info');
        return;
      }

      const rt = getRuntime(id);
      rt.controller?.abort();
      const controller = new AbortController();
      rt.controller = controller;

      const desiredConns = Math.max(
        1,
        Math.min(32, target.connections ?? settingsRef.current.connectionsPerDownload ?? 8)
      );
      const endpoint = target.torrentMeta?.webSeedUrl
        ? `/api/download?${new URLSearchParams({
            url: target.torrentMeta.webSeedUrl,
            filename: target.filename,
          }).toString()}`
        : buildDownloadEndpoint(target);

      const hasResumableSegments =
        rt.segments.length > 1 &&
        rt.segmentBuffers.size > 0 &&
        rt.totalBytes !== null &&
        target.supportsRange;

      const resumeFrom = hasResumableSegments
        ? sumSegmentsDownloaded(rt.segments)
        : rt.received > 0 && target.supportsRange
          ? rt.received
          : 0;

      if (resumeFrom === 0) {
        rt.chunks = [];
        rt.received = 0;
        rt.segmentBuffers.clear();
        rt.segments = [];
        rt.totalBytes = target.totalBytes;
      }

      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'downloading',
                startedAt: item.startedAt ?? Date.now(),
                downloadedBytes: resumeFrom,
                segments: hasResumableSegments ? rt.segments.map((s) => ({ ...s })) : undefined,
                connections: desiredConns,
                errorMessage: null,
                speedBps: 0,
                etaSeconds: null,
              }
            : item
        )
      );

      // Helper for single-stream fallback (or 1-connection downloads)
      const runSingleStream = async (startOffset: number): Promise<void> => {
        const headers: Record<string, string> = {};
        if (startOffset > 0) {
          headers.Range = `bytes=${startOffset}-`;
        }

        const response = await fetch(endpoint, {
          headers,
          signal: controller.signal,
        });

        if (!response.ok && response.status !== 206) {
          let errMsg = tRef.current.errServerCode(response.status);
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson?.error) errMsg = errJson.error;
          } catch {
            // Keep default message
          }
          throw new Error(errMsg);
        }

        const isPartial = response.status === 206;
        if (!isPartial && startOffset > 0) {
          rt.chunks = [];
          rt.received = 0;
        }

        let totalBytes: number | null = target.totalBytes;
        const contentRange = response.headers.get('content-range');
        if (contentRange) {
          const match = contentRange.match(/\/(\d+)$/);
          if (match) totalBytes = Number.parseInt(match[1], 10);
        } else {
          const rawLen = response.headers.get('content-length');
          if (rawLen && /^\d+$/.test(rawLen)) {
            const parsedLen = Number.parseInt(rawLen, 10);
            totalBytes = isPartial ? rt.received + parsedLen : parsedLen;
          }
        }

        const supportsRange =
          isPartial ||
          (response.headers.get('accept-ranges') || '').toLowerCase().includes('bytes') ||
          Boolean(target.isSample);

        const mimeType =
          response.headers.get('content-type')?.split(';')[0]?.trim() || target.mimeType;

        if (!response.body) {
          throw new Error(tRef.current.errNoStreamBody);
        }

        const reader = response.body.getReader();
        let lastUiTick = performance.now();
        let bytesSinceTick = 0;
        let smoothedBps = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value || value.byteLength === 0) continue;

          rt.chunks.push(new Uint8Array(value));
          rt.received += value.byteLength;
          bytesSinceTick += value.byteLength;

          const limit = settingsRef.current.speedLimitKBps;
          if (limit > 0) {
            const activeCount = itemsRef.current.filter((i) => i.status === 'downloading').length;
            const delayMs = calculateThrottleDelayMs(value.byteLength, limit, activeCount);
            if (delayMs > 0) {
              await new Promise<void>((resolve) => {
                const timer = window.setTimeout(resolve, delayMs);
                controller.signal.addEventListener(
                  'abort',
                  () => {
                    window.clearTimeout(timer);
                    resolve();
                  },
                  { once: true }
                );
              });
              if (controller.signal.aborted) break;
            }
          }

          const now = performance.now();
          const elapsed = now - lastUiTick;
          if (elapsed >= 120) {
            const sampleBps = (bytesSinceTick / elapsed) * 1000;
            smoothedBps = smoothSpeed(smoothedBps, sampleBps);
            const eta = calculateEtaSeconds(rt.received, totalBytes, smoothedBps);
            const currentReceived = rt.received;

            setItems((prev) =>
              prev.map((item) =>
                item.id === id && item.status === 'downloading'
                  ? {
                      ...item,
                      downloadedBytes: currentReceived,
                      totalBytes,
                      supportsRange,
                      mimeType,
                      segments: undefined,
                      connections: 1,
                      speedBps: smoothedBps,
                      etaSeconds: eta,
                    }
                  : item
              )
            );
            lastUiTick = now;
            bytesSinceTick = 0;
          }
        }

        if (controller.signal.aborted) return;

        const blob = new Blob(rt.chunks as BlobPart[], { type: mimeType });
        rt.blob = blob;
        rt.chunks = [];
        rt.segmentBuffers.clear();
        rt.segments = [];
        rt.totalBytes = blob.size;
        rt.controller = null;

        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'completed',
                  downloadedBytes: blob.size,
                  totalBytes: blob.size,
                  supportsRange,
                  mimeType,
                  segments: undefined,
                  sha256: undefined,
                  speedBps: 0,
                  etaSeconds: null,
                  completedAt: Date.now(),
                  errorMessage: null,
                  hasLocalBlob: true,
                }
              : item
          )
        );
        showToast(tRef.current.toastCompleted(target.filename), 'success');
      };

      try {
        // Attempt real parallel HTTP Range multi-connection download
        let canMultiConnect = false;
        let knownTotalBytes: number | null = rt.totalBytes ?? target.totalBytes;
        let knownMime = target.mimeType;

        if (hasResumableSegments && rt.totalBytes) {
          canMultiConnect = true;
          knownTotalBytes = rt.totalBytes;
        } else if (desiredConns > 1 && target.supportsRange) {
          if (knownTotalBytes && knownTotalBytes >= MIN_MULTICONN_BYTES) {
            canMultiConnect = true;
          } else {
            // Probe via HEAD to learn exact Content-Length & Accept-Ranges
            const headRes = await fetch(endpoint, {
              method: 'HEAD',
              signal: controller.signal,
            });
            if (headRes.ok) {
              const rawLen = headRes.headers.get('content-length');
              const parsedLen = rawLen && /^\d+$/.test(rawLen) ? Number.parseInt(rawLen, 10) : 0;
              const acceptsBytes = (headRes.headers.get('accept-ranges') || '')
                .toLowerCase()
                .includes('bytes');
              knownMime = headRes.headers.get('content-type')?.split(';')[0]?.trim() || knownMime;
              if (acceptsBytes && parsedLen >= MIN_MULTICONN_BYTES) {
                knownTotalBytes = parsedLen;
                canMultiConnect = true;
              }
            }
          }
        }

        if (!canMultiConnect || !knownTotalBytes) {
          await runSingleStream(hasResumableSegments ? 0 : resumeFrom);
          return;
        }

        // Initialize fresh segments if not resuming an existing segmented download
        if (!hasResumableSegments) {
          const fresh = createSegments(knownTotalBytes, desiredConns);
          if (fresh.length <= 1) {
            await runSingleStream(0);
            return;
          }
          rt.segments = fresh;
          rt.segmentBuffers.clear();
          for (const seg of fresh) {
            rt.segmentBuffers.set(seg.index, []);
          }
          rt.totalBytes = knownTotalBytes;
          rt.chunks = [];
          rt.received = 0;
        }

        const totalBytes = knownTotalBytes;
        let lastUiTick = performance.now();
        let bytesSinceTick = 0;
        let smoothedBps = 0;
        let rangeIgnoredFallback = false;

        const flushProgress = (force = false) => {
          const now = performance.now();
          const elapsed = now - lastUiTick;
          if (!force && elapsed < 110) return;
          const totalReceived = sumSegmentsDownloaded(rt.segments);
          rt.received = totalReceived;
          const sampleBps = elapsed > 0 ? (bytesSinceTick / elapsed) * 1000 : smoothedBps;
          smoothedBps = smoothSpeed(smoothedBps, sampleBps);
          const eta = calculateEtaSeconds(totalReceived, totalBytes, smoothedBps);
          const snapshot = rt.segments.map((s) => ({ ...s }));
          setItems((prev) =>
            prev.map((item) =>
              item.id === id && item.status === 'downloading'
                ? {
                    ...item,
                    downloadedBytes: totalReceived,
                    totalBytes,
                    supportsRange: true,
                    mimeType: knownMime,
                    connections: snapshot.length,
                    segments: snapshot,
                    speedBps: smoothedBps,
                    etaSeconds: eta,
                  }
                : item
            )
          );
          lastUiTick = now;
          bytesSinceTick = 0;
        };

        flushProgress(true);

        const segAbort = new AbortController();
        const onParentAbort = () => segAbort.abort();
        controller.signal.addEventListener('abort', onParentAbort, { once: true });

        try {
          await Promise.all(
            rt.segments.map(async (seg) => {
              const segLen = getSegmentLength(seg);
              if (seg.status === 'done' || seg.downloaded >= segLen) {
                seg.status = 'done';
                return;
              }

              const startByte = seg.start + seg.downloaded;
              seg.status = 'active';
              let buffers = rt.segmentBuffers.get(seg.index);
              if (!buffers) {
                buffers = [];
                rt.segmentBuffers.set(seg.index, buffers);
              }

              const res = await fetch(endpoint, {
                headers: { Range: `bytes=${startByte}-${seg.end}` },
                signal: segAbort.signal,
              });

              if (res.status === 200) {
                // Upstream ignored Range header; fall back cleanly to 1 connection
                rangeIgnoredFallback = true;
                segAbort.abort();
                return;
              }

              if (!res.ok && res.status !== 206) {
                seg.status = 'error';
                throw new Error(tRef.current.errServerCode(res.status));
              }

              const ct = res.headers.get('content-type')?.split(';')[0]?.trim();
              if (ct) knownMime = ct;

              if (!res.body) {
                seg.status = 'error';
                throw new Error(tRef.current.errNoStreamBody);
              }

              const reader = res.body.getReader();
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (!value || value.byteLength === 0) continue;

                buffers.push(new Uint8Array(value));
                seg.downloaded += value.byteLength;
                bytesSinceTick += value.byteLength;

                const limit = settingsRef.current.speedLimitKBps;
                if (limit > 0) {
                  const activeConns = Math.max(
                    1,
                    rt.segments.filter((s) => s.status === 'active').length
                  );
                  const activeItems = Math.max(
                    1,
                    itemsRef.current.filter((i) => i.status === 'downloading').length
                  );
                  const delayMs = calculateThrottleDelayMs(
                    value.byteLength,
                    limit,
                    activeItems * activeConns
                  );
                  if (delayMs > 0) {
                    await new Promise<void>((resolve) => {
                      const timer = window.setTimeout(resolve, delayMs);
                      segAbort.signal.addEventListener(
                        'abort',
                        () => {
                          window.clearTimeout(timer);
                          resolve();
                        },
                        { once: true }
                      );
                    });
                    if (segAbort.signal.aborted) break;
                  }
                }

                flushProgress(false);
              }

              if (!segAbort.signal.aborted) {
                seg.status = 'done';
                flushProgress(true);
              }
            })
          );
        } finally {
          controller.signal.removeEventListener('abort', onParentAbort);
        }

        if (rangeIgnoredFallback && !controller.signal.aborted) {
          rt.segmentBuffers.clear();
          rt.segments = [];
          rt.chunks = [];
          rt.received = 0;
          await runSingleStream(0);
          return;
        }

        if (controller.signal.aborted) return;

        // Reassemble ordered Blob from segments 0..N-1
        const orderedParts: BlobPart[] = [];
        for (const seg of rt.segments) {
          const parts = rt.segmentBuffers.get(seg.index);
          if (parts) {
            for (const part of parts) {
              orderedParts.push(part as BlobPart);
            }
          }
        }
        const blob = new Blob(orderedParts, { type: knownMime });
        const finishedSegments = rt.segments.map((s) => ({ ...s, status: 'done' as const }));
        rt.blob = blob;
        rt.chunks = [];
        rt.segmentBuffers.clear();
        rt.segments = [];
        rt.totalBytes = blob.size;
        rt.received = blob.size;
        rt.controller = null;

        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'completed',
                  downloadedBytes: blob.size,
                  totalBytes: blob.size,
                  supportsRange: true,
                  mimeType: knownMime,
                  segments: finishedSegments,
                  sha256: undefined,
                  speedBps: 0,
                  etaSeconds: null,
                  completedAt: Date.now(),
                  errorMessage: null,
                  hasLocalBlob: true,
                }
              : item
          )
        );
        showToast(tRef.current.toastCompleted(target.filename), 'success');
      } catch (error) {
        if (controller.signal.aborted) {
          rt.controller = null;
          const totalSoFar =
            rt.segments.length > 0 ? sumSegmentsDownloaded(rt.segments) : rt.received;
          rt.received = totalSoFar;
          const pausedSegments =
            rt.segments.length > 0
              ? rt.segments.map((s) => ({
                  ...s,
                  status: s.status === 'done' ? ('done' as const) : ('pending' as const),
                }))
              : undefined;
          setItems((prev) =>
            prev.map((item) =>
              item.id === id && item.status === 'downloading'
                ? {
                    ...item,
                    status: 'paused',
                    downloadedBytes: totalSoFar,
                    segments: pausedSegments,
                    speedBps: 0,
                    etaSeconds: null,
                  }
                : item
            )
          );
          return;
        }

        rt.controller = null;
        const message =
          error instanceof Error ? error.message : tRef.current.errUnknownDownload;
        const totalSoFar =
          rt.segments.length > 0 ? sumSegmentsDownloaded(rt.segments) : rt.received;
        const errSegments =
          rt.segments.length > 0 ? rt.segments.map((s) => ({ ...s })) : undefined;
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'failed',
                  downloadedBytes: totalSoFar,
                  segments: errSegments,
                  speedBps: 0,
                  etaSeconds: null,
                  errorMessage: message,
                }
              : item
          )
        );
        showToast(tRef.current.toastFailed(target.filename), 'error');
      }
    },
    [showToast]
  );

  // Automatic queue scheduler respecting maxConcurrent
  useEffect(() => {
    if (!settings.autoStartQueue) return;
    const activeCount = items.filter((i) => i.status === 'downloading').length;
    if (activeCount >= settings.maxConcurrent) return;

    const slots = settings.maxConcurrent - activeCount;
    const nextQueued = items
      .filter((i) => i.status === 'queued' && !(i.torrentMeta && !i.torrentMeta.webSeedUrl))
      .slice(0, slots);

    for (const q of nextQueued) {
      void startDownload(q.id);
    }
  }, [items, settings.autoStartQueue, settings.maxConcurrent, startDownload]);

  const handlePause = useCallback((id: string) => {
    const rt = transfersRef.current.get(id);
    if (rt?.controller) {
      rt.controller.abort();
      rt.controller = null;
    }
    const pausedBytes =
      rt && rt.segments.length > 0 ? sumSegmentsDownloaded(rt.segments) : rt?.received;
    const pausedSegments =
      rt && rt.segments.length > 0
        ? rt.segments.map((s) => ({
            ...s,
            status: s.status === 'done' ? ('done' as const) : ('pending' as const),
          }))
        : undefined;
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'paused',
              downloadedBytes: pausedBytes ?? item.downloadedBytes,
              segments: pausedSegments ?? item.segments,
              speedBps: 0,
              etaSeconds: null,
            }
          : item
      )
    );
  }, []);

  // Live clock-based Queue Scheduler check
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const action = evaluateScheduleTrigger(settingsRef.current.schedule, now);
      if (!action) return;
      const key = `${now.toISOString().slice(0, 10)} ${formatTimeHHMM(now)}:${action}`;
      if (lastScheduleKeyRef.current === key) return;
      lastScheduleKeyRef.current = key;

      if (action === 'start') {
        const candidates = itemsRef.current.filter(
          (i) =>
            (i.status === 'queued' || i.status === 'paused') &&
            !(i.torrentMeta && !i.torrentMeta.webSeedUrl)
        );
        if (candidates.length > 0) {
          for (const item of candidates.slice(0, settingsRef.current.maxConcurrent)) {
            void startDownload(item.id);
          }
          showToast(tRef.current.schedulerStartedToast, 'info');
        }
      } else {
        const actives = itemsRef.current.filter((i) => i.status === 'downloading');
        if (actives.length > 0) {
          for (const item of actives) {
            handlePause(item.id);
          }
          showToast(tRef.current.schedulerStoppedToast, 'info');
        }
      }
    };
    const timer = window.setInterval(tick, 20000);
    return () => window.clearInterval(timer);
  }, [startDownload, handlePause, showToast]);

  const handleResume = useCallback(
    (id: string) => {
      void startDownload(id);
    },
    [startDownload]
  );

  const handleRetry = useCallback(
    (id: string) => {
      const rt = transfersRef.current.get(id);
      if (rt) {
        rt.chunks = [];
        rt.received = 0;
        rt.segmentBuffers.clear();
        rt.segments = [];
        rt.blob = null;
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'paused',
                downloadedBytes: 0,
                segments: undefined,
                sha256: undefined,
                errorMessage: null,
                speedBps: 0,
                etaSeconds: null,
              }
            : item
        )
      );
      window.setTimeout(() => {
        void startDownload(id);
      }, 20);
    },
    [startDownload]
  );

  const handleSaveFile = useCallback(
    async (item: DownloadItem) => {
      const rt = transfersRef.current.get(item.id);
      if (rt?.blob) {
        triggerBrowserSave(rt.blob, item.filename);
        showToast(tRef.current.toastSaved(item.filename), 'success');
        return;
      }
      // If restored from localStorage after reload, re-fetch real bytes cleanly
      try {
        showToast(tRef.current.toastPreparingSave(item.filename), 'info');
        const res = await fetch(buildDownloadEndpoint(item));
        if (!res.ok) throw new Error(tRef.current.errServerCode(res.status));
        const blob = await res.blob();
        const runtime = getRuntime(item.id);
        runtime.blob = blob;
        triggerBrowserSave(blob, item.filename);
        setItems((prev) =>
          prev.map((x) => (x.id === item.id ? { ...x, hasLocalBlob: true } : x))
        );
        showToast(tRef.current.toastSaved(item.filename), 'success');
      } catch {
        showToast(tRef.current.toastSaveFailed(item.filename), 'error');
      }
    },
    [showToast]
  );

  const handleDelete = useCallback((id: string) => {
    const rt = transfersRef.current.get(id);
    if (rt) {
      rt.controller?.abort();
      transfersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setInspectId((curr) => (curr === id ? null : curr));
  }, []);

  const handleChangeQuality = useCallback(
    (id: string, nextQuality: VideoQuality) => {
      const rt = transfersRef.current.get(id);
      if (rt) {
        rt.controller?.abort();
        rt.chunks = [];
        rt.received = 0;
        rt.segmentBuffers.clear();
        rt.segments = [];
        rt.blob = null;
      }

      const meta = getVideoQualityMeta(nextQuality);
      let updatedName = '';
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          updatedName = applyQualityToFilename(item.filename, nextQuality);
          const nextUrl = item.isSample ? updateUrlQuality(item.url, nextQuality) : item.url;
          const nextTotal =
            item.baseSizeBytes !== undefined && item.baseSizeBytes !== null
              ? estimateVideoSizeForQuality(item.baseSizeBytes, nextQuality)
              : item.totalBytes;
          return {
            ...item,
            filename: updatedName,
            url: nextUrl,
            mimeType: meta.mimeType,
            videoQuality: nextQuality,
            totalBytes: nextTotal,
            downloadedBytes: 0,
            segments: undefined,
            sha256: undefined,
            speedBps: 0,
            etaSeconds: null,
            errorMessage: null,
            hasLocalBlob: false,
            status: item.status === 'failed' ? 'paused' : item.status,
          };
        })
      );
      showToast(tRef.current.toastQualityChanged(tRef.current.qualityLabels[nextQuality].shortLabel), 'info');
    },
    [showToast]
  );

  const handleVerifySha256 = useCallback(async (id: string): Promise<string | null> => {
    const rt = transfersRef.current.get(id);
    if (!rt?.blob) return null;
    try {
      const hex = await computeSha256Hex(rt.blob);
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, sha256: hex } : item)));
      return hex;
    } catch {
      return null;
    }
  }, []);

  const handleToggleTorrentFile = useCallback((id: string, fileIndex: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id || !item.torrentMeta) return item;
        const files = item.torrentMeta.files.map((f, idx) =>
          idx === fileIndex ? { ...f, selected: !f.selected } : f
        );
        return {
          ...item,
          totalBytes: sumSelectedTorrentBytes(files) || item.torrentMeta.totalBytes,
          torrentMeta: { ...item.torrentMeta, files },
        };
      })
    );
  }, []);

  const handleAddSingle = useCallback(
    (payload: {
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
    }) => {
      const newId = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const item: DownloadItem = {
        id: newId,
        url: payload.url,
        isSample: payload.isSample,
        filename: sanitizeFilename(payload.filename),
        category: payload.category,
        mimeType: payload.mimeType,
        status: payload.startImmediately ? 'queued' : 'paused',
        totalBytes: payload.totalBytes,
        downloadedBytes: 0,
        speedBps: 0,
        etaSeconds: null,
        supportsRange: payload.supportsRange,
        connections: payload.connections ?? settingsRef.current.connectionsPerDownload,
        createdAt: Date.now(),
        startedAt: null,
        completedAt: null,
        errorMessage: null,
        videoQuality: payload.videoQuality,
        baseSizeBytes: payload.baseSizeBytes,
      };
      setItems((prev) => [item, ...prev]);
      showToast(tRef.current.toastAdded(item.filename), 'info');
      if (payload.startImmediately) {
        window.setTimeout(() => void startDownload(newId), 30);
      }
    },
    [showToast, startDownload]
  );

  const handleAddTorrent = useCallback(
    (meta: TorrentMetadata) => {
      const newId = `tor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const selectedBytes = sumSelectedTorrentBytes(meta.files);
      const item: DownloadItem = {
        id: newId,
        url: meta.magnetUri ?? `urn:btih:${meta.infoHash}`,
        filename: sanitizeFilename(meta.name),
        category: 'archive',
        mimeType: 'application/x-bittorrent',
        status: 'paused',
        totalBytes: selectedBytes || meta.totalBytes || null,
        downloadedBytes: 0,
        speedBps: 0,
        etaSeconds: null,
        supportsRange: Boolean(meta.webSeedUrl),
        connections: settingsRef.current.connectionsPerDownload,
        createdAt: Date.now(),
        startedAt: null,
        completedAt: null,
        errorMessage: null,
        torrentMeta: meta,
      };
      setItems((prev) => [item, ...prev]);
      showToast(tRef.current.torrentQueuedToast(item.filename), 'success');
    },
    [showToast]
  );

  const handleAddBatch = useCallback(
    (urls: string[], startImmediately: boolean) => {
      const now = Date.now();
      const newItems: DownloadItem[] = urls.map((url, idx) => {
        const filename = extractFilenameFromUrl(url);
        return {
          id: `dl-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          url,
          isSample: url.startsWith('/api/sample/'),
          filename,
          category: inferCategory(filename),
          mimeType: 'application/octet-stream',
          status: startImmediately ? 'queued' : 'paused',
          totalBytes: null,
          downloadedBytes: 0,
          speedBps: 0,
          etaSeconds: null,
          supportsRange: url.startsWith('/api/sample/'),
          connections: settingsRef.current.connectionsPerDownload,
          createdAt: now + (urls.length - idx),
          startedAt: null,
          completedAt: null,
          errorMessage: null,
        };
      });
      setItems((prev) => [...newItems, ...prev]);
      showToast(tRef.current.toastBatchAdded(newItems.length), 'success');
    },
    [showToast]
  );

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickUrl.trim();
    if (trimmed.toLowerCase().startsWith('magnet:?')) {
      setQuickUrlError(null);
      setAddModalInitialUrl(trimmed);
      setAddModalTab('torrent');
      setAddModalOpen(true);
      setQuickUrl('');
      return;
    }
    const check = isValidDownloadUrl(trimmed, settings.language);
    if (!check.ok || !check.normalized) {
      setQuickUrlError(check.error || t.errInvalidLink);
      return;
    }
    setQuickUrlError(null);
    const filename = extractFilenameFromUrl(check.normalized);
    const isSample = check.normalized.startsWith('/api/sample/');
    handleAddSingle({
      url: check.normalized,
      filename,
      category: inferCategory(filename),
      mimeType: 'application/octet-stream',
      totalBytes: null,
      supportsRange: isSample,
      startImmediately: true,
      isSample,
    });
    setQuickUrl('');
  };

  const handleQuickTestDownload = () => {
    const sample =
      samples.find((s) => s.id === 'architecture-video') ||
      samples.find((s) => s.category === 'video') ||
      samples[0];
    const quality = settings.defaultVideoQuality;
    const qualityMeta = getVideoQualityMeta(quality);
    const isVideo = !sample || sample.category === 'video';
    const baseSize = sample ? sample.sizeBytes : Math.round(3.2 * 1024 * 1024);
    const targetUrl = sample
      ? isVideo
        ? updateUrlQuality(sample.url, quality)
        : sample.url
      : `/api/sample/architecture-video?quality=${quality}`;
    const targetName = sample
      ? isVideo
        ? applyQualityToFilename(sample.filename, quality)
        : sample.filename
      : `persian-architecture-${quality}.${qualityMeta.extension}`;
    const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: DownloadItem = {
      id,
      url: targetUrl,
      isSample: true,
      filename: targetName,
      category: sample ? sample.category : 'video',
      mimeType: isVideo ? qualityMeta.mimeType : sample?.mimeType || 'application/octet-stream',
      status: 'paused',
      totalBytes: isVideo ? estimateVideoSizeForQuality(baseSize, quality) : baseSize,
      downloadedBytes: 0,
      speedBps: 0,
      etaSeconds: null,
      supportsRange: true,
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      videoQuality: isVideo ? quality : undefined,
      baseSizeBytes: isVideo ? baseSize : undefined,
    };
    setItems((prev) => [newItem, ...prev]);
    window.setTimeout(() => void startDownload(id), 30);
  };

  const stats = useMemo(() => computeDownloadStats(items), [items]);
  const visibleItems = useMemo(
    () =>
      filterDownloads(items, {
        statusFilter,
        categoryFilter,
        searchQuery,
        sortField,
        sortDirection,
      }),
    [items, statusFilter, categoryFilter, searchQuery, sortField, sortDirection]
  );

  const inspectedItem = useMemo(
    () => (inspectId ? items.find((i) => i.id === inspectId) ?? null : null),
    [inspectId, items]
  );

  const allVisibleSelected =
    visibleItems.length > 0 && visibleItems.every((i) => selectedIds.has(i.id));

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const item of visibleItems) next.delete(item.id);
      } else {
        for (const item of visibleItems) next.add(item.id);
      }
      return next;
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleAllActive = () => {
    if (stats.active > 0) {
      for (const item of items) {
        if (item.status === 'downloading') handlePause(item.id);
      }
      showToast(tRef.current.toastAllPaused, 'info');
    } else {
      const candidates = items.filter(
        (i) =>
          (i.status === 'paused' || i.status === 'queued') &&
          !(i.torrentMeta && !i.torrentMeta.webSeedUrl)
      );
      if (candidates.length === 0) return;
      for (const item of candidates.slice(0, settings.maxConcurrent)) {
        void startDownload(item.id);
      }
    }
  };

  const handleBulkPause = () => {
    for (const id of selectedIds) {
      const item = items.find((i) => i.id === id);
      if (item && item.status === 'downloading') handlePause(id);
    }
    setSelectedIds(new Set());
  };

  const handleBulkResume = () => {
    for (const id of selectedIds) {
      const item = items.find((i) => i.id === id);
      if (
        item &&
        !(item.torrentMeta && !item.torrentMeta.webSeedUrl) &&
        (item.status === 'paused' || item.status === 'queued' || item.status === 'failed')
      ) {
        void startDownload(id);
      }
    }
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    for (const id of selectedIds) {
      const rt = transfersRef.current.get(id);
      if (rt) {
        rt.controller?.abort();
        transfersRef.current.delete(id);
      }
    }
    setItems((prev) => prev.filter((item) => !selectedIds.has(item.id)));
    if (inspectId && selectedIds.has(inspectId)) setInspectId(null);
    setSelectedIds(new Set());
    showToast(tRef.current.toastSelectedDeleted, 'info');
  };

  const handleClearCompleted = () => {
    setItems((prev) => {
      for (const item of prev) {
        if (item.status === 'completed') {
          transfersRef.current.delete(item.id);
        }
      }
      return prev.filter((item) => item.status !== 'completed');
    });
    showToast(tRef.current.toastCompletedCleared, 'info');
  };

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'filename' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-teal-700 dark:text-teal-400" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-teal-700 dark:text-teal-400" aria-hidden="true" />
    );
  };

  const currentViewTitle =
    categoryFilter !== 'all'
      ? t.categoryLabels[categoryFilter]
      : statusFilter === 'all'
        ? t.allDownloadsLabel
        : t.statusLabels[statusFilter];

  const hasResumableOrActive = stats.active > 0 || stats.paused > 0 || stats.queued > 0;

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        stats={stats}
        activeTab={activeTab}
        statusFilter={statusFilter}
        categoryFilter={categoryFilter}
        language={settings.language}
        t={t}
        theme={settings.theme}
        scheduleEnabled={settings.schedule.enabled}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectTab={setActiveTab}
        onSelectStatus={setStatusFilter}
        onSelectCategory={setCategoryFilter}
        onOpenAddModal={() => {
          setAddModalInitialUrl('');
          setAddModalTab('single');
          setAddModalOpen(true);
        }}
        onOpenTranslator={() => {
          setTranslatorInitial({ mode: 'media' });
          setTranslatorOpen(true);
        }}
        onOpenScheduler={() => setSchedulerOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onChangeLanguage={handleChangeLanguage}
        onToggleTheme={() =>
          setSettings((prev) => ({
            ...prev,
            theme: prev.theme === 'dark' ? 'light' : 'dark',
          }))
        }
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row top header with ADM-style Downloads | Browser tabs */}
        <header className="h-16 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label={t.openMenu}
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ms-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
                {activeTab === 'browser' ? t.browserTitle : currentViewTitle}
              </h1>
              {activeTab === 'downloads' && (
                <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                  {t.itemsCount(visibleItems.length)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* ADM-style Workspace Switcher */}
            <div
              role="tablist"
              aria-label={t.appName}
              className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'downloads'}
                onClick={() => setActiveTab('downloads')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'downloads'
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.tabDownloads}</span>
                {stats.active > 0 && (
                  <span
                    dir="ltr"
                    className="ms-0.5 px-1.5 py-0.2 rounded-full bg-teal-600 text-white text-[10px] font-mono tabular-nums"
                  >
                    {stats.active}
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'browser'}
                onClick={() => setActiveTab('browser')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'browser'
                    ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.tabBrowser}</span>
              </button>
            </div>

            {activeTab === 'downloads' && (
              <>
                {/* Desktop live search */}
                <div className="relative hidden xl:block w-56">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    aria-label={t.searchAriaLabel}
                    className="w-full ps-9 pe-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                {hasResumableOrActive && (
                  <button
                    type="button"
                    onClick={handleToggleAllActive}
                    className="hidden sm:flex items-center gap-1.5 py-1.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {stats.active > 0 ? (
                      <>
                        <Pause className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        <span>{t.pauseAll}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                        <span>{t.startAll}</span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-5 space-y-5">
          {activeTab === 'browser' ? (
            <BrowserView
              language={settings.language}
              direction={direction}
              defaultVideoQuality={settings.defaultVideoQuality}
              t={t}
              playerOverrideCues={playerOverrideCues}
              playerOverrideVttUrl={playerOverrideVttUrl}
              onOpenTranslator={(initial) => {
                setTranslatorInitial(initial ?? { mode: 'media' });
                setTranslatorOpen(true);
              }}
              onQueueResource={handleAddSingle}
              onNotify={showToast}
            />
          ) : (
            <>
              {/* Mobile/tablet search bar */}
              <div className="relative xl:hidden">
            <Search
              className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholderMobile}
              aria-label={t.searchAriaLabel}
              className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Transfer Summary Strip (single flat hairline container, no nested cards) */}
          <section
            aria-label={t.summaryAria}
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-4 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.liveSpeed}</p>
                <p
                  dir="ltr"
                  className={`mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 ${
                    direction === 'rtl' ? 'text-right' : 'text-left'
                  }`}
                >
                  {formatSpeed(stats.totalSpeedBps)}
                </p>
              </div>
              <div className="sm:border-s sm:border-slate-100 dark:sm:border-slate-800 sm:ps-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.activeDownloads}</p>
                <p className="mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {stats.active}
                </p>
              </div>
              <div className="sm:border-s sm:border-slate-100 dark:sm:border-slate-800 sm:ps-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalDownloaded}</p>
                <p
                  dir="ltr"
                  className={`mt-1 text-lg sm:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 ${
                    direction === 'rtl' ? 'text-right' : 'text-left'
                  }`}
                >
                  {formatBytes(stats.totalDownloadedBytes, 1, settings.language)}
                </p>
              </div>
              <div className="sm:border-s sm:border-slate-100 dark:sm:border-slate-800 sm:ps-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.speedLimit}</p>
                <p className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  {settings.speedLimitKBps > 0 ? (
                    <span dir="ltr" className="inline-block font-mono tabular-nums">
                      {`${settings.speedLimitKBps} KB/s`}
                    </span>
                  ) : (
                    <span>{t.unlimited}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="lg:border-s lg:border-slate-100 dark:lg:border-slate-800 lg:ps-5">
              <SpeedSparkline samples={speedHistory} t={t} />
            </div>
          </section>

          {/* Quick Direct URL Bar */}
          <section
            aria-label={t.quickAddAria}
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3"
          >
            <form onSubmit={handleQuickAddSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Link2
                  className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  dir={quickUrl.trim() ? 'ltr' : direction}
                  value={quickUrl}
                  onChange={(e) => {
                    setQuickUrl(e.target.value);
                    if (quickUrlError) setQuickUrlError(null);
                  }}
                  placeholder={t.quickUrlPlaceholder}
                  aria-label={t.quickUrlAria}
                  className={`w-full ps-9 pe-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 ${
                    quickUrl.trim() ? 'font-mono text-left' : 'text-start'
                  }`}
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{t.addLink}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddModalTab('batch');
                    setAddModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ListPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{t.batch}</span>
                </button>
                <button
                  type="button"
                  onClick={handleQuickTestDownload}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.quickTest}</span>
                </button>
              </div>
            </form>
            {quickUrlError && (
              <p role="alert" className="mt-2 px-1 text-xs text-rose-600 dark:text-rose-400">
                {quickUrlError}
              </p>
            )}
          </section>

          {/* Downloads Table / List */}
          <section
            aria-label={t.downloadListAria}
            className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            {/* Contextual Bulk Action Bar */}
            {selectedIds.size > 0 && (
              <div className="px-4 py-2.5 bg-teal-50 dark:bg-teal-950/50 border-b border-teal-100 dark:border-teal-900/60 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-teal-900 dark:text-teal-200 tabular-nums">
                  {t.selectedCount(selectedIds.size)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleBulkResume}
                    className="px-3 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 text-xs font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100/60 cursor-pointer"
                  >
                    {t.resumeSelected}
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkPause}
                    className="px-3 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {t.pause}
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.delete}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Desktop table header */}
            {visibleItems.length > 0 && (
              <div className="hidden md:grid grid-cols-[32px_minmax(0,1fr)_122px_175px_100px_128px] gap-4 items-center px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <div className="flex items-center justify-center">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    aria-label={t.selectAllVisible}
                    className="w-4 h-4 rounded accent-teal-700 cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSortClick('filename')}
                  className="flex items-center gap-1 text-start hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <span>{t.colFilename}</span>
                  {renderSortIcon('filename')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSortClick('totalBytes')}
                  className="flex items-center gap-1 text-start hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <span>{t.colSize}</span>
                  {renderSortIcon('totalBytes')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSortClick('progress')}
                  className="flex items-center gap-1 text-start hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <span>{t.colProgress}</span>
                  {renderSortIcon('progress')}
                </button>
                <span>{t.colSpeedEta}</span>
                <span className="text-end pe-1">{t.colActions}</span>
              </div>
            )}

            {/* Rows or Empty State */}
            {visibleItems.length > 0 ? (
              <div>
                {visibleItems.map((item) => (
                  <DownloadRow
                    key={item.id}
                    item={item}
                    selected={selectedIds.has(item.id)}
                    language={settings.language}
                    t={t}
                    onToggleSelect={toggleSelectOne}
                    onPause={handlePause}
                    onResume={handleResume}
                    onRetry={handleRetry}
                    onSaveFile={(it) => void handleSaveFile(it)}
                    onInspect={setInspectId}
                    onDelete={handleDelete}
                    onChangeQuality={handleChangeQuality}
                  />
                ))}
              </div>
            ) : (
              <div className="px-6 py-16 text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
                  <FolderOpen className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {searchQuery || statusFilter !== 'all' || categoryFilter !== 'all'
                    ? t.emptyFilteredTitle
                    : t.emptyDefaultTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                  {searchQuery || statusFilter !== 'all' || categoryFilter !== 'all'
                    ? t.emptyFilteredDesc
                    : t.emptyDefaultDesc}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {(searchQuery || statusFilter !== 'all' || categoryFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                        setCategoryFilter('all');
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {t.clearFilters}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAddModalTab('single');
                      setAddModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.newDownload}
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickTestDownload}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                  >
                    {t.testWithSample}
                  </button>
                </div>
              </div>
            )}
          </section>

              {/* Quiet scope note */}
              <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center pb-2">
                {t.scopeNote}
              </p>
            </>
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <AddDownloadModal
        open={addModalOpen}
        initialTab={addModalTab}
        initialUrl={addModalInitialUrl}
        defaultVideoQuality={settings.defaultVideoQuality}
        defaultConnections={settings.connectionsPerDownload}
        language={settings.language}
        t={t}
        samples={samples}
        onClose={() => {
          setAddModalOpen(false);
          setAddModalInitialUrl('');
        }}
        onAddSingle={handleAddSingle}
        onAutoTranslateVideo={({ mediaUrl, subtitleUrl, filename, format, startImmediately }) => {
          const plan = resolveAutoTranslateRequest({
            mediaUrl,
            subtitleUrl,
            filename,
            isSample: false,
            style: 'faithful',
          });
          if (plan.action !== 'translate_subtitle' && plan.action !== 'translate_media') return;
          showToast(tRef.current.autoTranslatingToast(filename), 'info');
          void executeAutoTranslate(plan).then((outcome) => {
            if (outcome.ok) {
              const dl = getTranslatedDownloadUrl(outcome.data, format);
              handleAddSingle({
                url: dl.url,
                filename: dl.filename,
                category: 'document',
                mimeType: dl.mimeType,
                totalBytes: null,
                supportsRange: true,
                startImmediately,
                isSample: true,
                connections: 1,
              });
              showToast(
                tRef.current.autoTranslatedToast(filename, outcome.data.sourceLanguage),
                'success'
              );
            } else if (outcome.error !== 'Cancelled') {
              showToast(tRef.current.autoTranslateFailedToast(outcome.error), 'error');
            }
          });
        }}
        onAddBatch={handleAddBatch}
        onAddTorrent={handleAddTorrent}
      />

      <DetailsDrawer
        item={inspectedItem}
        language={settings.language}
        t={t}
        onClose={() => setInspectId(null)}
        onPause={handlePause}
        onResume={handleResume}
        onRetry={handleRetry}
        onSaveFile={(it) => void handleSaveFile(it)}
        onDelete={handleDelete}
        onChangeQuality={handleChangeQuality}
        onVerifySha256={handleVerifySha256}
        onToggleTorrentFile={handleToggleTorrentFile}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        completedCount={stats.completed}
        t={t}
        onClose={() => setSettingsOpen(false)}
        onSave={(next) => {
          setSettings(next);
          showToast(getTranslations(next.language).toastSettingsSaved, 'success');
        }}
        onClearCompleted={handleClearCompleted}
      />

      <SchedulerModal
        open={schedulerOpen}
        schedule={settings.schedule}
        t={t}
        onClose={() => setSchedulerOpen(false)}
        onSave={(nextSchedule) => {
          setSettings((prev) => ({ ...prev, schedule: nextSchedule }));
          lastScheduleKeyRef.current = '';
          showToast(tRef.current.schedulerSavedToast, 'success');
        }}
      />

      <SubtitleTranslatorModal
        open={translatorOpen}
        initial={translatorInitial}
        language={settings.language}
        t={t}
        onClose={() => setTranslatorOpen(false)}
        onQueueTranslatedSubtitle={({ url, filename, content, format }) => {
          handleAddSingle({
            url,
            filename,
            category: 'document',
            mimeType: format === 'vtt' ? 'text/vtt' : 'application/x-subrip',
            totalBytes: new TextEncoder().encode(content).byteLength,
            supportsRange: true,
            startImmediately: true,
            isSample: true,
          });
          showToast(t.translatorQueuedToast(filename), 'success');
        }}
        onApplyToPlayer={({ cues, vttUrl }) => {
          setPlayerOverrideCues(cues);
          setPlayerOverrideVttUrl(vttUrl);
          showToast(t.playerCcOn, 'success');
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 end-5 z-50 px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium border transition-opacity ${
            toast.tone === 'success'
              ? 'bg-emerald-900 text-emerald-50 border-emerald-700'
              : toast.tone === 'error'
                ? 'bg-rose-900 text-rose-50 border-rose-700'
                : 'bg-slate-900 text-white border-slate-700 dark:bg-slate-800'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
