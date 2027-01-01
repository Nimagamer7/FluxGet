export type DownloadStatus =
  | 'downloading'
  | 'paused'
  | 'queued'
  | 'completed'
  | 'failed';

export type FileCategory =
  | 'video'
  | 'audio'
  | 'document'
  | 'archive'
  | 'software'
  | 'image'
  | 'other';

export type StatusFilter = 'all' | DownloadStatus;
export type SortField = 'createdAt' | 'filename' | 'totalBytes' | 'progress' | 'status';
export type SortDirection = 'asc' | 'desc';

export type VideoQuality = '2160p' | '1080p' | '720p' | '480p' | '360p' | 'audio';
export type SubtitleFormat = 'srt' | 'vtt';

export interface VideoQualityMeta {
  id: VideoQuality;
  label: string;
  shortLabel: string;
  resolution: string;
  /** Multiplier relative to base 1080p size for honest size estimation */
  sizeFactor: number;
  extension: string;
  mimeType: string;
}

export interface DownloadItem {
  id: string;
  url: string;
  /** Indicates a built-in local sample file served from /api/sample/:id */
  isSample?: boolean;
  filename: string;
  category: FileCategory;
  mimeType: string;
  status: DownloadStatus;
  totalBytes: number | null;
  downloadedBytes: number;
  speedBps: number;
  etaSeconds: number | null;
  supportsRange: boolean;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  errorMessage: string | null;
  /** True when the completed Blob is held in this browser session and ready for instant save */
  hasLocalBlob?: boolean;
  /** Selected video quality for video downloads */
  videoQuality?: VideoQuality;
  /** Base 1080p byte size used to recalculate estimated size when changing quality */
  baseSizeBytes?: number | null;
  /** Optional custom description for built-in samples */
  note?: string;
  /** Number of parallel HTTP Range connections requested for this transfer (1-32) */
  connections?: number;
  /** Live per-segment progress when using multi-connection ranged downloads */
  segments?: SegmentState[];
  /** Computed SHA-256 hex digest after download completes */
  sha256?: string | null;
  /** Parsed .torrent or magnet metadata when inspecting torrent items */
  torrentMeta?: TorrentMetadata;
  /** Subtitle language tag when item is a subtitle track (e.g. 'fa') */
  subtitleLang?: string;
}

export interface SegmentState {
  index: number;
  start: number;
  end: number;
  downloaded: number;
  status: 'pending' | 'active' | 'paused' | 'done' | 'error';
}

export interface TorrentFileEntry {
  path: string;
  length: number;
  selected: boolean;
}

export interface TorrentMetadata {
  name: string;
  infoHash: string;
  totalBytes: number;
  pieceLength: number;
  trackers: string[];
  files: TorrentFileEntry[];
  isMagnet?: boolean;
  magnetUri?: string;
  webSeedUrl?: string;
}

export interface QueueSchedule {
  enabled: boolean;
  startTime: string; // HH:MM 24h
  stopEnabled: boolean;
  stopTime: string; // HH:MM 24h
  /** 0 = Sunday ... 6 = Saturday */
  days: number[];
}

export type AppLanguage = 'en' | 'fa';

export interface DownloadSettings {
  maxConcurrent: number;
  /** Parallel HTTP Range connections per file (1-32) */
  connectionsPerDownload: number;
  /** Speed limit in KB/s; 0 means unlimited */
  speedLimitKBps: number;
  autoStartQueue: boolean;
  defaultVideoQuality: VideoQuality;
  language: AppLanguage;
  theme: 'light' | 'dark';
  schedule: QueueSchedule;
}

export interface ProbeResult {
  ok: boolean;
  finalUrl: string;
  filename: string;
  contentType: string;
  contentLength: number | null;
  supportsRange: boolean;
  category: FileCategory;
  error?: string;
}

export interface SampleFileMeta {
  id: string;
  filename: string;
  titleFa: string;
  category: FileCategory;
  mimeType: string;
  sizeBytes: number;
  url: string;
  note: string;
}

export interface ParsedBatchUrls {
  valid: string[];
  invalid: string[];
  duplicates: number;
}

export type ActiveWorkspaceTab = 'downloads' | 'browser';

export interface SniffedResource {
  id: string;
  url: string;
  filename: string;
  category: FileCategory;
  mimeHint: string;
  sizeBytes?: number | null;
  baseSizeBytes?: number | null;
  isSample?: boolean;
  sourceTag?: 'video' | 'audio' | 'link' | 'image' | 'subtitle';
  titleEn?: string;
  titleFa?: string;
  descEn?: string;
  descFa?: string;
  subtitleUrl?: string;
  subtitleLang?: string;
  subtitleLabel?: string;
}

export interface BrowserBookmark {
  id: string;
  title: string;
  url: string;
}

