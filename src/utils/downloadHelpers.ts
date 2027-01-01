import type {
  AppLanguage,
  DownloadItem,
  DownloadSettings,
  DownloadStatus,
  FileCategory,
  ParsedBatchUrls,
  SortDirection,
  SortField,
  StatusFilter,
  VideoQuality,
  VideoQualityMeta,
} from '../types';
import { DEFAULT_SCHEDULE } from './segmentEngine';

export const CATEGORY_LABELS: Record<FileCategory, string> = {
  video: 'ویدیو',
  audio: 'صوتی',
  document: 'اسناد',
  archive: 'فشرده',
  software: 'نرم‌افزار',
  image: 'تصاویر',
  other: 'سایر',
};

export const STATUS_LABELS: Record<DownloadStatus, string> = {
  downloading: 'در حال دانلود',
  paused: 'متوقف‌شده',
  queued: 'در صف انتظار',
  completed: 'تکمیل‌شده',
  failed: 'ناموفق',
};

export const VIDEO_QUALITY_OPTIONS: VideoQualityMeta[] = [
  {
    id: '2160p',
    label: '4K Ultra HD (2160p)',
    shortLabel: '4K · 2160p',
    resolution: '3840×2160',
    sizeFactor: 2.0,
    extension: 'mp4',
    mimeType: 'video/mp4',
  },
  {
    id: '1080p',
    label: 'Full HD (1080p)',
    shortLabel: '1080p HD',
    resolution: '1920×1080',
    sizeFactor: 1.0,
    extension: 'mp4',
    mimeType: 'video/mp4',
  },
  {
    id: '720p',
    label: 'HD (720p)',
    shortLabel: '720p HD',
    resolution: '1280×720',
    sizeFactor: 0.62,
    extension: 'mp4',
    mimeType: 'video/mp4',
  },
  {
    id: '480p',
    label: 'SD (480p)',
    shortLabel: '480p',
    resolution: '854×480',
    sizeFactor: 0.36,
    extension: 'mp4',
    mimeType: 'video/mp4',
  },
  {
    id: '360p',
    label: 'کیفیت کم (360p)',
    shortLabel: '360p',
    resolution: '640×360',
    sizeFactor: 0.22,
    extension: 'mp4',
    mimeType: 'video/mp4',
  },
  {
    id: 'audio',
    label: 'فقط صوت (WAV/MP3)',
    shortLabel: 'فقط صوت',
    resolution: '192 kbps',
    sizeFactor: 0.14,
    extension: 'mp3',
    mimeType: 'audio/mpeg',
  },
];

export function getVideoQualityMeta(quality: VideoQuality): VideoQualityMeta {
  return (
    VIDEO_QUALITY_OPTIONS.find((q) => q.id === quality) ??
    VIDEO_QUALITY_OPTIONS[1] // 1080p default
  );
}

export function estimateVideoSizeForQuality(
  base1080Bytes: number | null | undefined,
  quality: VideoQuality
): number | null {
  if (!base1080Bytes || !Number.isFinite(base1080Bytes) || base1080Bytes <= 0) {
    return null;
  }
  const meta = getVideoQualityMeta(quality);
  return Math.max(64 * 1024, Math.round(base1080Bytes * meta.sizeFactor));
}

export function applyQualityToFilename(filename: string, quality: VideoQuality): string {
  const safe = sanitizeFilename(filename);
  const dotIdx = safe.lastIndexOf('.');
  const rawBase = dotIdx > 0 ? safe.slice(0, dotIdx) : safe;
  // Strip any previously appended quality suffix cleanly
  const cleanBase = rawBase.replace(/-(?:2160p|1080p|720p|480p|360p|audio)$/i, '');
  const meta = getVideoQualityMeta(quality);
  return `${cleanBase}-${quality}.${meta.extension}`;
}

export function updateUrlQuality(urlStr: string, quality: VideoQuality): string {
  if (!urlStr.startsWith('/api/sample/')) return urlStr;
  const [basePath, existingQuery = ''] = urlStr.split('?');
  const params = new URLSearchParams(existingQuery);
  params.set('quality', quality);
  return `${basePath}?${params.toString()}`;
}

export const DEFAULT_SETTINGS: DownloadSettings = {
  maxConcurrent: 3,
  connectionsPerDownload: 8,
  speedLimitKBps: 0,
  autoStartQueue: true,
  defaultVideoQuality: '1080p',
  language: 'en',
  theme: 'dark',
  schedule: DEFAULT_SCHEDULE,
};

const EXTENSION_CATEGORY_MAP: Record<string, FileCategory> = {
  mp4: 'video',
  mkv: 'video',
  webm: 'video',
  mov: 'video',
  avi: 'video',
  flv: 'video',
  wmv: 'video',
  m4v: 'video',

  mp3: 'audio',
  wav: 'audio',
  flac: 'audio',
  ogg: 'audio',
  m4a: 'audio',
  aac: 'audio',
  opus: 'audio',

  pdf: 'document',
  doc: 'document',
  docx: 'document',
  xls: 'document',
  xlsx: 'document',
  ppt: 'document',
  pptx: 'document',
  txt: 'document',
  md: 'document',
  csv: 'document',
  epub: 'document',
  json: 'document',
  srt: 'document',
  vtt: 'document',
  ass: 'document',
  ssa: 'document',
  sub: 'document',

  zip: 'archive',
  rar: 'archive',
  '7z': 'archive',
  tar: 'archive',
  gz: 'archive',
  bz2: 'archive',
  xz: 'archive',

  exe: 'software',
  msi: 'software',
  dmg: 'software',
  pkg: 'software',
  deb: 'software',
  rpm: 'software',
  apk: 'software',
  appimage: 'software',
  iso: 'software',

  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  webp: 'image',
  gif: 'image',
  svg: 'image',
  avif: 'image',
  bmp: 'image',
  ico: 'image',
};

export function inferCategory(filename: string, mimeType = ''): FileCategory {
  const cleanName = filename.split('?')[0].split('#')[0].toLowerCase();
  const dotIdx = cleanName.lastIndexOf('.');
  if (dotIdx > -1 && dotIdx < cleanName.length - 1) {
    const ext = cleanName.slice(dotIdx + 1);
    if (ext in EXTENSION_CATEGORY_MAP) {
      return EXTENSION_CATEGORY_MAP[ext];
    }
  }

  const mime = mimeType.toLowerCase();
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('image/')) return 'image';
  if (
    mime.includes('pdf') ||
    mime.includes('word') ||
    mime.includes('excel') ||
    mime.includes('spreadsheet') ||
    mime.includes('presentation') ||
    mime.startsWith('text/') ||
    mime.includes('json')
  ) {
    return 'document';
  }
  if (
    mime.includes('zip') ||
    mime.includes('compressed') ||
    mime.includes('tar') ||
    mime.includes('gzip') ||
    mime.includes('7z') ||
    mime.includes('rar')
  ) {
    return 'archive';
  }
  if (
    mime.includes('octet-stream') ||
    mime.includes('msdownload') ||
    mime.includes('android.package') ||
    mime.includes('debian')
  ) {
    return 'software';
  }
  return 'other';
}

export function sanitizeFilename(raw: string): string {
  const base = raw
    .replace(/\\/g, '/')
    .split('/')
    .pop() || '';
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '_')
    .replace(/^\.+/, '')
    .trim();
  if (!cleaned) return 'downloaded-file';
  return cleaned.length > 140 ? cleaned.slice(0, 140) : cleaned;
}

export function extractFilenameFromUrl(urlStr: string): string {
  try {
    const parsed = new URL(urlStr, 'http://localhost');
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments.pop();
    if (last) {
      return sanitizeFilename(decodeURIComponent(last));
    }
    return sanitizeFilename(parsed.hostname || 'downloaded-file');
  } catch {
    return 'downloaded-file';
  }
}

export function getDisplayHost(urlStr: string, isSample?: boolean, lang: AppLanguage = 'en'): string {
  if (isSample || urlStr.startsWith('/api/sample/') || urlStr.startsWith('/api/subtitle/')) {
    return lang === 'fa' ? 'منبع داخلی' : 'Built-in sample';
  }
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return lang === 'fa' ? 'لینک نامشخص' : 'Unknown source';
  }
}

export function isValidDownloadUrl(
  input: string,
  lang: AppLanguage = 'en'
): { ok: boolean; normalized?: string; error?: string } {
  const isFa = lang === 'fa';
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: isFa ? 'لطفاً آدرس فایل را وارد کنید.' : 'Please enter a file URL.' };
  }

  // Allow relative internal sample routes explicitly created by the app (with optional quality query)
  if (/^\/api\/sample\/[a-z0-9-]+(\?quality=(2160p|1080p|720p|480p|360p|audio))?$/i.test(trimmed)) {
    return { ok: true, normalized: trimmed };
  }

  // Allow relative internal subtitle routes
  if (/^\/api\/subtitle\/[a-z0-9-]+(\?[a-z0-9=&_-]+)?$/i.test(trimmed)) {
    return { ok: true, normalized: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: isFa ? 'ساختار آدرس اینترنتی معتبر نیست.' : 'The URL format is not valid.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: isFa ? 'فقط لینک‌های http و https پشتیبانی می‌شوند.' : 'Only http and https links are supported.' };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: isFa
        ? 'آدرس‌های دارای نام کاربری یا رمز عبور مجاز نیستند.'
        : 'URLs containing usernames or passwords are not allowed.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return {
      ok: false,
      error: isFa
        ? 'دانلود از آدرس‌های داخلی یا محلی مجاز نیست.'
        : 'Downloading from local or internal addresses is not allowed.',
    };
  }

  return { ok: true, normalized: parsed.toString() };
}

export function parseBatchUrls(rawText: string): ParsedBatchUrls {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;

  for (const line of lines) {
    const check = isValidDownloadUrl(line);
    if (!check.ok || !check.normalized) {
      invalid.push(line);
      continue;
    }
    if (seen.has(check.normalized)) {
      duplicates += 1;
      continue;
    }
    seen.add(check.normalized);
    valid.push(check.normalized);
  }

  return { valid, invalid, duplicates };
}

export function formatBytes(bytes: number | null | undefined, decimals = 1, lang: AppLanguage = 'fa'): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return lang === 'fa' ? 'نامشخص' : 'Unknown';
  }
  if (bytes === 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  const value = bytes / Math.pow(k, i);
  const precision = i === 0 ? 0 : value >= 100 ? 0 : decimals;
  return `${value.toFixed(precision)} ${units[i]}`;
}

export function formatSpeed(bytesPerSecond: number): string {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) {
    return '0 B/s';
  }
  return `${formatBytes(bytesPerSecond, bytesPerSecond >= 1024 * 1024 ? 2 : 1)}/s`;
}

export function formatEta(seconds: number | null | undefined, lang: AppLanguage = 'fa'): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '—';
  }
  const rounded = Math.ceil(seconds);
  if (rounded < 60) {
    return lang === 'fa' ? `${rounded} ثانیه` : `${rounded}s`;
  }
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDateLocale(timestamp: number | null, lang: AppLanguage = 'en'): string {
  if (!timestamp) return '—';
  try {
    return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

export function formatDateFa(timestamp: number | null): string {
  return formatDateLocale(timestamp, 'fa');
}

export function calculateProgress(downloadedBytes: number, totalBytes: number | null): number {
  if (!totalBytes || totalBytes <= 0) return 0;
  const pct = (downloadedBytes / totalBytes) * 100;
  return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
}

export function smoothSpeed(previousBps: number, sampleBps: number, alpha = 0.35): number {
  if (!Number.isFinite(sampleBps) || sampleBps < 0) return previousBps;
  if (previousBps <= 0) return sampleBps;
  return previousBps * (1 - alpha) + sampleBps * alpha;
}

export function calculateEtaSeconds(
  downloadedBytes: number,
  totalBytes: number | null,
  speedBps: number
): number | null {
  if (!totalBytes || totalBytes <= downloadedBytes || speedBps <= 0) return null;
  return (totalBytes - downloadedBytes) / speedBps;
}

export function calculateThrottleDelayMs(
  chunkBytes: number,
  limitKBps: number,
  activeCount: number
): number {
  if (limitKBps <= 0 || chunkBytes <= 0) return 0;
  const perDownloadBps = (limitKBps * 1024) / Math.max(1, activeCount);
  if (perDownloadBps <= 0) return 0;
  const delay = (chunkBytes / perDownloadBps) * 1000;
  return Math.min(1500, Math.max(0, Math.round(delay)));
}

export function filterDownloads(
  items: DownloadItem[],
  options: {
    statusFilter: StatusFilter;
    categoryFilter: FileCategory | 'all';
    searchQuery: string;
    sortField: SortField;
    sortDirection: SortDirection;
  }
): DownloadItem[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (options.statusFilter !== 'all' && item.status !== options.statusFilter) {
      return false;
    }
    if (options.categoryFilter !== 'all' && item.category !== options.categoryFilter) {
      return false;
    }
    if (query) {
      const hay = `${item.filename} ${item.url} ${CATEGORY_LABELS[item.category]} ${item.note ?? ''}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    return true;
  });

  const dir = options.sortDirection === 'asc' ? 1 : -1;
  const statusOrder: Record<DownloadStatus, number> = {
    downloading: 0,
    queued: 1,
    paused: 2,
    failed: 3,
    completed: 4,
  };

  return [...filtered].sort((a, b) => {
    switch (options.sortField) {
      case 'filename':
        return a.filename.localeCompare(b.filename, 'fa') * dir;
      case 'totalBytes':
        return ((a.totalBytes ?? 0) - (b.totalBytes ?? 0)) * dir;
      case 'progress':
        return (
          (calculateProgress(a.downloadedBytes, a.totalBytes) -
            calculateProgress(b.downloadedBytes, b.totalBytes)) *
          dir
        );
      case 'status':
        return (statusOrder[a.status] - statusOrder[b.status]) * dir;
      case 'createdAt':
      default:
        return (a.createdAt - b.createdAt) * dir;
    }
  });
}

export interface DownloadStats {
  total: number;
  active: number;
  paused: number;
  queued: number;
  completed: number;
  failed: number;
  totalSpeedBps: number;
  totalDownloadedBytes: number;
  byCategory: Record<FileCategory, number>;
}

export function computeDownloadStats(items: DownloadItem[]): DownloadStats {
  const byCategory: Record<FileCategory, number> = {
    video: 0,
    audio: 0,
    document: 0,
    archive: 0,
    software: 0,
    image: 0,
    other: 0,
  };

  let active = 0;
  let paused = 0;
  let queued = 0;
  let completed = 0;
  let failed = 0;
  let totalSpeedBps = 0;
  let totalDownloadedBytes = 0;

  for (const item of items) {
    byCategory[item.category] += 1;
    totalDownloadedBytes += Math.max(0, item.downloadedBytes || 0);
    if (item.status === 'downloading') {
      active += 1;
      totalSpeedBps += Math.max(0, item.speedBps || 0);
    } else if (item.status === 'paused') {
      paused += 1;
    } else if (item.status === 'queued') {
      queued += 1;
    } else if (item.status === 'completed') {
      completed += 1;
    } else if (item.status === 'failed') {
      failed += 1;
    }
  }

  return {
    total: items.length,
    active,
    paused,
    queued,
    completed,
    failed,
    totalSpeedBps,
    totalDownloadedBytes,
    byCategory,
  };
}

export function createSeedDownloads(now = Date.now()): DownloadItem[] {
  const mountainBase = 5 * 1024 * 1024;
  const archBase = 3.2 * 1024 * 1024;
  return [
    {
      id: 'seed-video-mountain',
      url: '/api/sample/mountain-video?quality=1080p',
      isSample: true,
      filename: 'mountain-timelapse-1080p.mp4',
      category: 'video',
      mimeType: 'video/mp4',
      status: 'paused',
      totalBytes: mountainBase,
      downloadedBytes: Math.round(mountainBase * 0.42),
      speedBps: 0,
      etaSeconds: null,
      supportsRange: true,
      createdAt: now - 1000 * 60 * 6,
      startedAt: now - 1000 * 60 * 5,
      completedAt: null,
      errorMessage: null,
      videoQuality: '1080p',
      baseSizeBytes: mountainBase,
      note: 'ویدیو نمونه تایم‌لپس کوهستان با قابلیت تغییر کیفیت پیش از ادامه دانلود',
    },
    {
      id: 'seed-video-architecture',
      url: '/api/sample/architecture-video?quality=720p',
      isSample: true,
      filename: 'persian-architecture-720p.mp4',
      category: 'video',
      mimeType: 'video/mp4',
      status: 'paused',
      totalBytes: estimateVideoSizeForQuality(archBase, '720p'),
      downloadedBytes: 0,
      speedBps: 0,
      etaSeconds: null,
      supportsRange: true,
      createdAt: now - 1000 * 60 * 12,
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      videoQuality: '720p',
      baseSizeBytes: archBase,
      note: 'مستند کوتاه معماری با امکان انتخاب کیفیت از 360p تا 4K یا فقط صوت',
    },
    {
      id: 'seed-archive-bundle',
      url: '/api/sample/demo-bundle',
      isSample: true,
      filename: 'fluxget-assets-bundle.zip',
      category: 'archive',
      mimeType: 'application/zip',
      status: 'paused',
      totalBytes: 4 * 1024 * 1024,
      downloadedBytes: 0,
      speedBps: 0,
      etaSeconds: null,
      supportsRange: true,
      createdAt: now - 1000 * 60 * 24,
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      note: 'بسته نمونه فشرده ۴ مگابایتی برای آزمایش توقف و ادامه',
    },
    {
      id: 'seed-guide-pdf',
      url: '/api/sample/guide-pdf',
      isSample: true,
      filename: 'fluxget-user-guide.pdf',
      category: 'document',
      mimeType: 'application/pdf',
      status: 'paused',
      totalBytes: 877,
      downloadedBytes: 0,
      speedBps: 0,
      etaSeconds: null,
      supportsRange: true,
      createdAt: now - 1000 * 60 * 45,
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      note: 'دفترچه راهنمای فشرده برنامه در قالب PDF',
    },
    {
      id: 'seed-ambient-audio',
      url: '/api/sample/ambient-wav',
      isSample: true,
      filename: 'calm-chord-loop.wav',
      category: 'audio',
      mimeType: 'audio/wav',
      status: 'completed',
      totalBytes: 352844,
      downloadedBytes: 352844,
      speedBps: 0,
      etaSeconds: null,
      supportsRange: true,
      createdAt: now - 1000 * 60 * 95,
      startedAt: now - 1000 * 60 * 94,
      completedAt: now - 1000 * 60 * 93,
      errorMessage: null,
      note: 'فایل صوتی نمونه با فرمت استاندارد WAV',
    },
  ];
}
