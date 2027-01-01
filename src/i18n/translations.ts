import type { AppLanguage, DownloadStatus, FileCategory, VideoQuality } from '../types';

export interface Translations {
  appName: string;
  docTitle: string;
  newDownload: string;
  closeMenu: string;
  openMenu: string;
  closeBackdrop: string;
  statusesHeading: string;
  categoriesHeading: string;
  filtersNavLabel: string;
  settings: string;
  languageLabel: string;
  lightMode: string;
  darkMode: string;
  switchToLight: string;
  switchToDark: string;
  itemsCount: (count: number) => string;
  searchPlaceholder: string;
  searchPlaceholderMobile: string;
  searchAriaLabel: string;
  pauseAll: string;
  startAll: string;
  summaryAria: string;
  liveSpeed: string;
  activeDownloads: string;
  totalDownloaded: string;
  speedLimit: string;
  unlimited: string;
  speedChartLabel: string;
  speedChartAria: string;
  peakLabel: string;
  readyToReceive: string;
  quickAddAria: string;
  quickUrlPlaceholder: string;
  quickUrlAria: string;
  addLink: string;
  batch: string;
  quickTest: string;
  downloadListAria: string;
  selectedCount: (count: number) => string;
  resumeSelected: string;
  pause: string;
  delete: string;
  selectAllVisible: string;
  colFilename: string;
  colSize: string;
  colProgress: string;
  colSpeedEta: string;
  colActions: string;
  sizeMobileLabel: string;
  speedMobileLabel: string;
  unknownSize: string;
  calculatingEta: string;
  etaPrefix: string;
  internalSource: string;
  unknownLink: string;
  selectItemAria: (name: string) => string;
  viewDetailsAria: (name: string) => string;
  progressAria: (name: string) => string;
  selectQualityAria: (name: string) => string;
  pauseAria: (name: string) => string;
  resumeAction: string;
  startAction: string;
  resumeAria: (name: string, hasProgress: boolean) => string;
  retryTitle: string;
  retryAria: (name: string) => string;
  saveTitle: string;
  saveAria: (name: string) => string;
  detailsTitle: string;
  detailsAria: (name: string) => string;
  deleteTitle: string;
  deleteAria: (name: string) => string;
  emptyFilteredTitle: string;
  emptyDefaultTitle: string;
  emptyFilteredDesc: string;
  emptyDefaultDesc: string;
  clearFilters: string;
  testWithSample: string;
  scopeNote: string;
  // Add modal
  addModalTitle: string;
  closeModal: string;
  closeAddModalAria: string;
  tabSingle: string;
  tabBatch: string;
  singleUrlLabel: string;
  checkLink: string;
  singleUrlHint: string;
  probeSuccess: string;
  probeFailed: string;
  probeNetworkError: string;
  resumableShort: string;
  nonResumableShort: string;
  saveFilenameLabel: string;
  categoryLabel: string;
  videoQualityHeading: string;
  videoQualityAria: string;
  samplesHint: string;
  startImmediatelyLabel: string;
  cancel: string;
  addToDownloads: string;
  batchLabel: string;
  batchValid: (n: number) => string;
  batchDuplicate: (n: number) => string;
  batchInvalid: (n: number) => string;
  batchErrorEmpty: string;
  autoStartBatchLabel: string;
  addBatchCount: (n: number) => string;
  addLinks: string;
  // Details drawer
  detailsDrawerAria: string;
  closeDetailsBackdrop: string;
  closeDetails: string;
  fileDetailsTitle: string;
  downloadProgress: string;
  sourceUrl: string;
  copyLink: string;
  copied: string;
  errorCause: string;
  changeVideoQualityAria: string;
  mimeType: string;
  resumeSupport: string;
  supported: string;
  notSupported: string;
  etaLabel: string;
  addedAt: string;
  completedAt: string;
  pauseDownload: string;
  resumeDownload: string;
  startDownload: string;
  retryDownload: string;
  saveFile: string;
  // Settings modal
  settingsTitle: string;
  closeSettingsBackdrop: string;
  close: string;
  maxConcurrentLabel: string;
  filesUnit: (n: number) => string;
  speedLimitInputLabel: string;
  speedLimitHintBefore: string;
  speedLimitHintAfter: string;
  defaultQualityLabel: string;
  appLanguageLabel: string;
  autoStartQueueLabel: string;
  clearCompletedBtn: (n: number) => string;
  areYouSure: string;
  confirmClear: string;
  saveSettings: string;
  // Toasts
  toastCompleted: (name: string) => string;
  toastFailed: (name: string) => string;
  toastAllPaused: string;
  toastSaved: (name: string) => string;
  toastPreparingSave: (name: string) => string;
  toastSaveFailed: (name: string) => string;
  toastQualityChanged: (label: string) => string;
  toastAdded: (name: string) => string;
  toastBatchAdded: (n: number) => string;
  toastSelectedDeleted: string;
  toastCompletedCleared: string;
  toastSettingsSaved: string;
  // Validation errors
  errEmptyUrl: string;
  errInvalidUrl: string;
  errSchemeOnly: string;
  errNoCredentials: string;
  errNoLocalhost: string;
  errInvalidLink: string;
  errServerCode: (code: number) => string;
  errNoStreamBody: string;
  errUnknownDownload: string;
  // Sample note labels (for known internal sample items)
  sampleNotes: Record<string, string>;
  sampleTitles: Record<string, string>;
  // Maps
  statusLabels: Record<DownloadStatus, string>;
  allDownloadsLabel: string;
  categoryLabels: Record<FileCategory, string>;
  qualityLabels: Record<VideoQuality, { label: string; shortLabel: string; selectLabel: string }>;
  // Workspace tabs & Built-in Browser
  tabDownloads: string;
  tabBrowser: string;
  browserTitle: string;
  browserBack: string;
  browserForward: string;
  browserReload: string;
  browserHome: string;
  browserBookmarkAdd: string;
  browserBookmarkRemove: string;
  browserAddressPlaceholder: string;
  browserAddressAria: string;
  browserGo: string;
  browserScanLinks: string;
  browserScanning: string;
  browserOpenExternal: string;
  browserGrabberBtn: (count: number) => string;
  browserGrabberTitle: string;
  browserGrabberEmpty: string;
  browserDownloadBtn: string;
  browserDownloadAll: (count: number) => string;
  browserStartHeading: string;
  browserStartSub: string;
  browserDemoSites: string;
  browserBookmarksHeading: string;
  browserMediaHubTitle: string;
  browserMediaHubDesc: string;
  browserLibraryTitle: string;
  browserLibraryDesc: string;
  browserOpenSite: string;
  browserExternalNotice: string;
  browserInvalidAddress: string;
  browserScopeNote: string;
  browserScanResult: (count: number) => string;
  browserScanFailed: string;
  browserQueuedToast: (name: string) => string;
  browserQueuedAllToast: (count: number) => string;
  browserAddedBookmark: string;
  browserRemovedBookmark: string;
  browserBookmarkHome: string;
  browserBookmarkMedia: string;
  browserBookmarkLibrary: string;
  // MDM features: Connections, Segments, Torrent/Magnet, Scheduler, SHA-256
  connectionsLabel: string;
  connectionsUnit: (n: number) => string;
  segmentsHeading: string;
  segmentLabel: (n: number) => string;
  connectionsShort: (n: number) => string;
  tabTorrent: string;
  magnetLabel: string;
  magnetPlaceholder: string;
  parseMagnetBtn: string;
  uploadTorrentBtn: string;
  trySampleTorrentBtn: string;
  torrentInfoHash: string;
  torrentTrackersCount: (n: number) => string;
  torrentSelectFiles: string;
  torrentSelectAll: string;
  torrentClearAll: string;
  torrentSelectedSummary: (selected: number, total: number) => string;
  torrentWebNotice: string;
  torrentAddBtn: string;
  torrentFilesShort: (selected: number, total: number) => string;
  torrentErrorEmpty: string;
  torrentQueuedToast: (name: string) => string;
  schedulerTitle: string;
  schedulerBtn: string;
  schedulerActiveBadge: string;
  schedulerEnable: string;
  schedulerEnableHint: string;
  schedulerStartTime: string;
  schedulerStopEnable: string;
  schedulerStopTime: string;
  schedulerDaysLabel: string;
  saveSchedule: string;
  schedulerSavedToast: string;
  schedulerStartedToast: string;
  schedulerStoppedToast: string;
  weekdayShort: string[];
  sha256Heading: string;
  sha256ComputeBtn: string;
  sha256Computing: string;
  sha256ExpectedPlaceholder: string;
  sha256Verified: string;
  sha256Mismatch: string;
  sha256Unavailable: string;
  // Built-in video player & Persian subtitles
  includePersianSubLabel: string;
  subtitleBadgeFa: string;
  subtitleFormatLabel: string;
  subtitleDownloadOnly: string;
  subtitleCustomUrlLabel: string;
  subtitleCustomUrlPlaceholder: string;
  subtitleQueuedToast: (name: string) => string;
  videoAndSubQueuedToast: (videoName: string, format: string) => string;
  watchVideoBtn: string;
  playerTitle: string;
  playerPlay: string;
  playerPause: string;
  playerCcOn: string;
  playerCcOff: string;
  playerDemoBadge: string;
  playerNoExternalSub: string;
  playerDownloadBtn: string;
  subtitleTrackLabel: string;
  translatorSidebarBtn: string;
  translatorBtnShort: string;
  translatorTitle: string;
  translatorSubtitle: string;
  translatorTabMedia: string;
  translatorTabSubtitles: string;
  translatorUploadMediaLabel: string;
  translatorUploadMediaHint: string;
  translatorOrUrlLabel: string;
  translatorMediaUrlPlaceholder: string;
  translatorUploadSubLabel: string;
  translatorSubTextLabel: string;
  translatorSubTextPlaceholder: string;
  translatorSubUrlPlaceholder: string;
  translatorStyleLabel: string;
  translatorStyleFaithful: string;
  translatorStyleFaithfulDesc: string;
  translatorStyleColloquial: string;
  translatorStyleColloquialDesc: string;
  translatorStyleFormal: string;
  translatorStyleFormalDesc: string;
  translatorRunBtn: string;
  translatorRunningBtn: string;
  translatorDetectedLabel: string;
  translatorCuesCount: (count: number) => string;
  translatorColOriginal: string;
  translatorColPersian: string;
  translatorEmptyCues: string;
  translatorDownloadFileBtn: string;
  translatorSendToQueueBtn: string;
  translatorApplyPlayerBtn: string;
  translatorCopyBtn: string;
  translatorCopiedToast: string;
  translatorQueuedToast: (name: string) => string;
  translatorResetBtn: string;
  translatorFileTooLarge: string;
  autoTranslatingToast: (name: string) => string;
  autoTranslatedToast: (name: string, lang: string) => string;
  autoTranslateFailedToast: (reason: string) => string;
  autoTranslatingPlayerBadge: string;
  autoTranslateReadyBadge: (lang: string) => string;
  autoTranslateHint: string;
  jobPhaseUploading: string;
  jobPhaseDownloading: string;
  jobPhaseProbing: string;
  jobPhaseExtractingSubtitles: string;
  jobPhaseExtractingAudio: string;
  jobPhaseTranslating: (done: number, total: number) => string;
  jobEmbeddedSubNote: string;
  jobCancelBtn: string;
}

const EN_TRANSLATIONS: Translations = {
  appName: 'FluxGet',
  docTitle: 'FluxGet — Multi-Connection Download Manager',
  newDownload: 'New Download',
  closeMenu: 'Close menu',
  openMenu: 'Open menu',
  closeBackdrop: 'Close menu backdrop',
  statusesHeading: 'Status',
  categoriesHeading: 'Categories',
  filtersNavLabel: 'Download filters',
  settings: 'Settings',
  languageLabel: 'Language',
  lightMode: 'Light Mode',
  darkMode: 'Dark Mode',
  switchToLight: 'Switch to light mode',
  switchToDark: 'Switch to dark mode',
  itemsCount: (count) => `${count} ${count === 1 ? 'item' : 'items'}`,
  searchPlaceholder: 'Search name or URL...',
  searchPlaceholderMobile: 'Search filename or URL...',
  searchAriaLabel: 'Search downloads',
  pauseAll: 'Pause All',
  startAll: 'Start All',
  summaryAria: 'Download summary',
  liveSpeed: 'Live Speed',
  activeDownloads: 'Active',
  totalDownloaded: 'Downloaded',
  speedLimit: 'Speed Limit',
  unlimited: 'Unlimited',
  speedChartLabel: 'Live Speed Chart',
  speedChartAria: 'Live download speed chart',
  peakLabel: 'Peak: ',
  readyToReceive: 'Ready',
  quickAddAria: 'Quick add URL',
  quickUrlPlaceholder: 'Paste a direct file URL here (https://example.com/file.zip)',
  quickUrlAria: 'Direct file URL for quick add',
  addLink: 'Add Link',
  batch: 'Batch',
  quickTest: 'Quick Test',
  downloadListAria: 'Download list',
  selectedCount: (count) => `${count} selected`,
  resumeSelected: 'Resume Selected',
  pause: 'Pause',
  delete: 'Delete',
  selectAllVisible: 'Select all visible items',
  colFilename: 'File Name',
  colSize: 'Size',
  colProgress: 'Progress & Status',
  colSpeedEta: 'Speed / ETA',
  colActions: 'Actions',
  sizeMobileLabel: 'Size',
  speedMobileLabel: 'Speed',
  unknownSize: 'Unknown',
  calculatingEta: 'Calculating...',
  etaPrefix: 'ETA: ',
  internalSource: 'Built-in sample',
  unknownLink: 'Unknown source',
  selectItemAria: (name) => `Select ${name}`,
  viewDetailsAria: (name) => `View details for ${name}`,
  progressAria: (name) => `Download progress for ${name}`,
  selectQualityAria: (name) => `Select quality for ${name}`,
  pauseAria: (name) => `Pause download ${name}`,
  resumeAction: 'Resume',
  startAction: 'Start',
  resumeAria: (name, hasProgress) => `${hasProgress ? 'Resume' : 'Start'} download ${name}`,
  retryTitle: 'Retry',
  retryAria: (name) => `Retry ${name}`,
  saveTitle: 'Save file to device',
  saveAria: (name) => `Save file ${name}`,
  detailsTitle: 'File details',
  detailsAria: (name) => `Details for ${name}`,
  deleteTitle: 'Remove from list',
  deleteAria: (name) => `Remove ${name}`,
  emptyFilteredTitle: 'No matching files found',
  emptyDefaultTitle: 'Your download list is empty',
  emptyFilteredDesc: 'Try adjusting your search query or selected category to see more downloads.',
  emptyDefaultDesc: 'Add a direct http or https link to get started, or try downloading a built-in sample file.',
  clearFilters: 'Clear Filters',
  testWithSample: 'Try Sample File',
  scopeNote: 'FluxGet supports direct, public, and authorized HTTP/HTTPS links only.',
  addModalTitle: 'Add New Download',
  closeModal: 'Close dialog',
  closeAddModalAria: 'Close add download dialog',
  tabSingle: 'Single Direct Link',
  tabBatch: 'Batch Import',
  singleUrlLabel: 'Direct File URL (HTTP / HTTPS)',
  checkLink: 'Inspect Link',
  singleUrlHint: 'Only public and authorized direct file links are supported.',
  probeSuccess: 'File metadata retrieved successfully',
  probeFailed: 'Unable to retrieve file info from this URL.',
  probeNetworkError: 'Failed to contact the server while inspecting the URL.',
  resumableShort: 'Resumable',
  nonResumableShort: 'Single stream',
  saveFilenameLabel: 'Save As Filename',
  categoryLabel: 'Category',
  videoQualityHeading: 'Select Video Quality',
  videoQualityAria: 'Select video quality',
  samplesHint: 'Or pick a built-in sample file to test:',
  startImmediatelyLabel: 'Start downloading immediately after adding',
  cancel: 'Cancel',
  addToDownloads: 'Add to Downloads',
  batchLabel: 'Enter one direct file URL per line',
  batchValid: (n) => `${n} valid`,
  batchDuplicate: (n) => `${n} duplicate`,
  batchInvalid: (n) => `${n} invalid`,
  batchErrorEmpty: 'Enter at least one valid http or https URL.',
  autoStartBatchLabel: 'Auto-start queue up to max concurrency',
  addBatchCount: (n) => `Add (${n} links)`,
  addLinks: 'Add Links',
  detailsDrawerAria: 'Download details',
  closeDetailsBackdrop: 'Close details panel',
  closeDetails: 'Close details',
  fileDetailsTitle: 'File Details',
  downloadProgress: 'Download Progress',
  sourceUrl: 'Source URL',
  copyLink: 'Copy link',
  copied: 'Copied',
  errorCause: 'Error reason:',
  changeVideoQualityAria: 'Change video quality',
  mimeType: 'Content Type (MIME)',
  resumeSupport: 'Pause & Resume',
  supported: 'Supported',
  notSupported: 'Not supported',
  etaLabel: 'Time Remaining',
  addedAt: 'Added',
  completedAt: 'Completed',
  pauseDownload: 'Pause Download',
  resumeDownload: 'Resume Download',
  startDownload: 'Start Download',
  retryDownload: 'Retry Download',
  saveFile: 'Save File',
  settingsTitle: 'Download Settings',
  closeSettingsBackdrop: 'Close settings dialog',
  close: 'Close',
  maxConcurrentLabel: 'Max Concurrent Downloads',
  filesUnit: (n) => `${n} ${n === 1 ? 'file' : 'files'}`,
  speedLimitInputLabel: 'Global Speed Limit (KB/s)',
  speedLimitHintBefore: 'Set to ',
  speedLimitHintAfter: ' for unlimited speed.',
  defaultQualityLabel: 'Default Video Quality',
  appLanguageLabel: 'Interface Language',
  autoStartQueueLabel: 'Automatically start the next queued item',
  clearCompletedBtn: (n) => `Clear completed downloads (${n})`,
  areYouSure: 'Are you sure?',
  confirmClear: 'Confirm Clear',
  saveSettings: 'Save Settings',
  toastCompleted: (name) => `Completed "${name}".`,
  toastFailed: (name) => `Failed to download "${name}".`,
  toastAllPaused: 'All active downloads paused.',
  toastSaved: (name) => `Saved "${name}".`,
  toastPreparingSave: (name) => `Preparing "${name}" to save...`,
  toastSaveFailed: (name) => `Could not re-save "${name}".`,
  toastQualityChanged: (label) => `Video quality set to ${label}.`,
  toastAdded: (name) => `Added "${name}" to downloads.`,
  toastBatchAdded: (n) => `Added ${n} new links to the list.`,
  toastSelectedDeleted: 'Selected items removed.',
  toastCompletedCleared: 'Completed downloads cleared.',
  toastSettingsSaved: 'Settings saved.',
  errEmptyUrl: 'Please enter a file URL.',
  errInvalidUrl: 'The URL format is not valid.',
  errSchemeOnly: 'Only http and https links are supported.',
  errNoCredentials: 'URLs containing usernames or passwords are not allowed.',
  errNoLocalhost: 'Downloading from local or internal addresses is not allowed.',
  errInvalidLink: 'Invalid download link.',
  errServerCode: (code) => `Server error (HTTP ${code})`,
  errNoStreamBody: 'Response did not contain a readable stream.',
  errUnknownDownload: 'An unexpected error occurred while downloading.',
  sampleNotes: {
    'seed-video-mountain': 'Sample mountain timelapse video with selectable quality before resuming',
    'seed-video-architecture': 'Short architecture documentary with 360p to 4K or audio-only options',
    'seed-archive-bundle': '4 MB sample ZIP archive for testing pause, resume, and live speed',
    'seed-guide-pdf': 'Compact sample PDF user guide',
    'seed-ambient-audio': 'Standard WAV audio loop sample',
  },
  sampleTitles: {
    'mountain-video': 'Mountain Timelapse Video',
    'architecture-video': 'Architecture Documentary Video',
    'demo-bundle': 'Sample ZIP Archive (4 MB)',
    'guide-pdf': 'User Guide PDF',
    'ambient-wav': 'Ambient Audio WAV',
    'diagram-svg': 'Flow Diagram SVG',
  },
  statusLabels: {
    downloading: 'Downloading',
    paused: 'Paused',
    queued: 'Queued',
    completed: 'Completed',
    failed: 'Failed',
  },
  allDownloadsLabel: 'All Downloads',
  categoryLabels: {
    video: 'Video',
    audio: 'Audio',
    document: 'Documents',
    archive: 'Archives',
    software: 'Software',
    image: 'Images',
    other: 'Other',
  },
  qualityLabels: {
    '2160p': { label: '4K Ultra HD (2160p)', shortLabel: '4K · 2160p', selectLabel: '4K · 2160p' },
    '1080p': { label: 'Full HD (1080p)', shortLabel: '1080p HD', selectLabel: '1080p HD' },
    '720p': { label: 'HD (720p)', shortLabel: '720p HD', selectLabel: '720p HD' },
    '480p': { label: 'SD (480p)', shortLabel: '480p', selectLabel: '480p' },
    '360p': { label: 'Low (360p)', shortLabel: '360p', selectLabel: '360p' },
    audio: { label: 'Audio Only (MP3)', shortLabel: 'Audio Only', selectLabel: 'Audio (MP3)' },
  },
  tabDownloads: 'Downloads',
  tabBrowser: 'Browser',
  browserTitle: 'Built-in Browser',
  browserBack: 'Back',
  browserForward: 'Forward',
  browserReload: 'Reload',
  browserHome: 'Home',
  browserBookmarkAdd: 'Bookmark this page',
  browserBookmarkRemove: 'Remove bookmark',
  browserAddressPlaceholder: 'Enter a public website URL (https://example.com) or pick a demo site...',
  browserAddressAria: 'Browser address bar',
  browserGo: 'Go',
  browserScanLinks: 'Scan Links',
  browserScanning: 'Scanning...',
  browserOpenExternal: 'Open in new tab',
  browserGrabberBtn: (count) => `Links (${count})`,
  browserGrabberTitle: 'Detected Downloadable Links',
  browserGrabberEmpty: 'No direct downloadable files detected on this page yet. Open a demo portal or click Scan Links on any public page.',
  browserDownloadBtn: 'Download',
  browserDownloadAll: (count) => `Download All (${count})`,
  browserStartHeading: 'Built-in Browser & Link Grabber',
  browserStartSub: 'Browse public websites or built-in sample portals, then capture direct video, audio, and file links right into your download queue.',
  browserDemoSites: 'Built-in Demo Portals',
  browserBookmarksHeading: 'Saved Bookmarks',
  browserMediaHubTitle: 'Open Media Hub',
  browserMediaHubDesc: 'Preview sample videos with selectable quality (360p to 4K or MP3) and test one-click link grabbing.',
  browserLibraryTitle: 'Resource Library',
  browserLibraryDesc: 'Browse sample ZIP archives, PDF guides, and vector diagrams ready for pause/resume downloads.',
  browserOpenSite: 'Open Site',
  browserExternalNotice: 'Direct public preview — some sites restrict embedded viewing via security headers. Use Scan Links to grab direct files or open in a new tab. No VPN or filter-bypass proxy is included.',
  browserInvalidAddress: 'Please enter a valid http:// or https:// website URL.',
  browserScopeNote: 'FluxGet opens direct, public, and authorized sites only (no VPN, filter bypass, or open proxy).',
  browserScanResult: (count) => (count > 0 ? `Detected ${count} downloadable link${count === 1 ? '' : 's'}.` : 'No direct file links found on that page.'),
  browserScanFailed: 'Could not scan this page for direct links.',
  browserQueuedToast: (name) => `Sent "${name}" to download queue.`,
  browserQueuedAllToast: (count) => `Sent ${count} files to download queue.`,
  browserAddedBookmark: 'Bookmark saved.',
  browserRemovedBookmark: 'Bookmark removed.',
  browserBookmarkHome: 'Start',
  browserBookmarkMedia: 'Media Hub',
  browserBookmarkLibrary: 'Resource Library',
  connectionsLabel: 'Connections per Download',
  connectionsUnit: (n) => `${n} ${n === 1 ? 'conn' : 'conns'}`,
  segmentsHeading: 'Parallel Segment Map',
  segmentLabel: (n) => `Part ${n}`,
  connectionsShort: (n) => `${n} conn`,
  tabTorrent: 'Torrent / Magnet',
  magnetLabel: 'Magnet URI or .torrent File',
  magnetPlaceholder: 'magnet:?xt=urn:btih:...',
  parseMagnetBtn: 'Inspect Magnet',
  uploadTorrentBtn: 'Upload .torrent',
  trySampleTorrentBtn: 'Try Sample Torrent',
  torrentInfoHash: 'Info Hash (SHA-1)',
  torrentTrackersCount: (n) => `${n} tracker${n === 1 ? '' : 's'}`,
  torrentSelectFiles: 'Select Files to Download',
  torrentSelectAll: 'Select All',
  torrentClearAll: 'Clear',
  torrentSelectedSummary: (selected, total) => `${selected} of ${total} selected`,
  torrentWebNotice: 'Full .torrent metadata, SHA-1 info hash, and selective file picking run locally. Direct P2P BitTorrent swarm transfers require a desktop app with raw UDP/TCP sockets (HTTP web seeds download directly).',
  torrentAddBtn: 'Add Torrent Entry',
  torrentFilesShort: (selected, total) => `${selected}/${total} files`,
  torrentErrorEmpty: 'Inspect a magnet link or upload a .torrent file first.',
  torrentQueuedToast: (name) => `Added torrent metadata "${name}" to list.`,
  schedulerTitle: 'Queue Scheduler',
  schedulerBtn: 'Scheduler',
  schedulerActiveBadge: 'ON',
  schedulerEnable: 'Enable automatic queue schedule',
  schedulerEnableHint: 'Automatically start queued downloads and pause at the stop time.',
  schedulerStartTime: 'Start Queue At',
  schedulerStopEnable: 'Stop active downloads at a specific time',
  schedulerStopTime: 'Stop Time',
  schedulerDaysLabel: 'Active Days',
  saveSchedule: 'Save Schedule',
  schedulerSavedToast: 'Queue schedule saved.',
  schedulerStartedToast: 'Scheduled queue started automatically.',
  schedulerStoppedToast: 'Scheduled stop time reached — active downloads paused.',
  weekdayShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  sha256Heading: 'Integrity Check (SHA-256)',
  sha256ComputeBtn: 'Calculate SHA-256',
  sha256Computing: 'Computing...',
  sha256ExpectedPlaceholder: 'Optional: paste expected SHA-256 hash to verify',
  sha256Verified: 'Checksum matched — file verified!',
  sha256Mismatch: 'Checksum mismatch — file differs from expected hash.',
  sha256Unavailable: 'Re-download or keep this tab open to calculate SHA-256 from local bytes.',
  includePersianSubLabel: 'Download with Persian subtitles',
  subtitleBadgeFa: 'FA Sub',
  subtitleFormatLabel: 'Subtitle format',
  subtitleDownloadOnly: 'Subtitle only',
  subtitleCustomUrlLabel: 'Optional Persian subtitle URL (.srt / .vtt)',
  subtitleCustomUrlPlaceholder: 'https://example.com/movie.fa.srt',
  subtitleQueuedToast: (name) => `Subtitle "${name}" added to queue.`,
  videoAndSubQueuedToast: (videoName, format) => `Queued "${videoName}" + Persian subtitle (.${format}).`,
  watchVideoBtn: 'Play',
  playerTitle: 'Built-in Video Player',
  playerPlay: 'Play',
  playerPause: 'Pause',
  playerCcOn: 'Persian Subtitles ON',
  playerCcOff: 'Persian Subtitles OFF',
  playerDemoBadge: 'Sample Preview with Live FA Subtitles',
  playerNoExternalSub: 'No Persian subtitle track detected on this external video yet.',
  playerDownloadBtn: 'Download Video',
  subtitleTrackLabel: 'Subtitle',
  translatorSidebarBtn: 'Translate to Persian',
  translatorBtnShort: 'Translate FA',
  translatorTitle: 'Translate Any Video or Subtitle to Persian',
  translatorSubtitle: 'Auto-detects any spoken language and produces faithful, natural Persian subtitles (.srt / .vtt).',
  translatorTabMedia: 'Video / Audio',
  translatorTabSubtitles: 'SRT / VTT File',
  translatorUploadMediaLabel: 'Choose video or audio file',
  translatorUploadMediaHint: 'MP4, MKV, WebM, MOV, AVI, MP3, WAV, M4A (up to 4 GB — full-movie auto-chunking)',
  translatorOrUrlLabel: 'Or paste a direct public URL',
  translatorMediaUrlPlaceholder: 'https://example.com/clip.mp4',
  translatorUploadSubLabel: 'Upload .srt / .vtt file',
  translatorSubTextLabel: 'Paste SRT or WebVTT subtitle content',
  translatorSubTextPlaceholder: '1\n00:00:01,000 --> 00:00:04,000\nHello, welcome back to the show.',
  translatorSubUrlPlaceholder: 'https://example.com/movie.en.srt',
  translatorStyleLabel: 'Translation tone',
  translatorStyleFaithful: 'Faithful & Unedited',
  translatorStyleFaithfulDesc: 'Direct, realistic meaning without omitting or softening slang or dialogue.',
  translatorStyleColloquial: 'Colloquial / Cinema',
  translatorStyleColloquialDesc: 'Natural spoken Persian tailored for films, series, and podcasts.',
  translatorStyleFormal: 'Formal / Documentary',
  translatorStyleFormalDesc: 'Standard Persian suited for lectures, news, and documentaries.',
  translatorRunBtn: 'Translate to Persian',
  translatorRunningBtn: 'Transcribing & translating...',
  translatorDetectedLabel: 'Detected',
  translatorCuesCount: (count) => `${count} cues`,
  translatorColOriginal: 'Original',
  translatorColPersian: 'Persian (editable)',
  translatorEmptyCues: 'No spoken dialogue was detected in this media.',
  translatorDownloadFileBtn: 'Download',
  translatorSendToQueueBtn: 'Send to Downloads',
  translatorApplyPlayerBtn: 'Apply to Player',
  translatorCopyBtn: 'Copy',
  translatorCopiedToast: 'Translated subtitles copied.',
  translatorQueuedToast: (name) => `Added "${name}" to Downloads.`,
  translatorResetBtn: 'New translation',
  translatorFileTooLarge: 'Selected file exceeds the 4 GB maximum limit.',
  autoTranslatingToast: (name) => `Auto-translating Persian subtitles for "${name}"...`,
  autoTranslatedToast: (name, lang) => `Persian subtitles (${lang} → FA) added for "${name}".`,
  autoTranslateFailedToast: (reason) => `Auto-translation unavailable: ${reason}`,
  autoTranslatingPlayerBadge: 'Auto-translating to Persian...',
  autoTranslateReadyBadge: (lang) => `Live FA Subtitles (${lang} → FA)`,
  autoTranslateHint: 'If no Persian subtitle is attached, it will automatically translate to Persian (up to 4 GB).',
  jobPhaseUploading: 'Uploading video stream...',
  jobPhaseDownloading: 'Downloading video stream...',
  jobPhaseProbing: 'Inspecting audio & embedded subtitle tracks...',
  jobPhaseExtractingSubtitles: 'Extracting embedded subtitle track...',
  jobPhaseExtractingAudio: 'Extracting compressed audio chunks...',
  jobPhaseTranslating: (done, total) =>
    total > 0 ? `Translating part ${done} of ${total} into Persian...` : 'Translating into Persian...',
  jobEmbeddedSubNote: 'Extracted directly from embedded subtitle track',
  jobCancelBtn: 'Cancel job',
};

const FA_TRANSLATIONS: Translations = {
  appName: 'فلاکس‌گت',
  docTitle: 'فلاکس‌گت — دانلود منیجر چنداتصاله',
  newDownload: 'دانلود جدید',
  closeMenu: 'بستن منو',
  openMenu: 'باز کردن منو',
  closeBackdrop: 'بستن پس‌زمینه منو',
  statusesHeading: 'وضعیت‌ها',
  categoriesHeading: 'دسته‌بندی فایل‌ها',
  filtersNavLabel: 'فیلترهای دانلود',
  settings: 'تنظیمات',
  languageLabel: 'زبان برنامه',
  lightMode: 'حالت روز',
  darkMode: 'حالت شب',
  switchToLight: 'تغییر به حالت روز',
  switchToDark: 'تغییر به حالت شب',
  itemsCount: (count) => `${count} مورد`,
  searchPlaceholder: 'جستجو در نام یا آدرس...',
  searchPlaceholderMobile: 'جستجو در نام فایل یا آدرس...',
  searchAriaLabel: 'جستجو در دانلودها',
  pauseAll: 'توقف همه',
  startAll: 'شروع همه',
  summaryAria: 'خلاصه وضعیت دانلودها',
  liveSpeed: 'سرعت لحظه‌ای',
  activeDownloads: 'دانلود فعال',
  totalDownloaded: 'حجم دریافت‌شده',
  speedLimit: 'محدودیت سرعت',
  unlimited: 'نامحدود',
  speedChartLabel: 'نمودار سرعت لحظه‌ای',
  speedChartAria: 'نمودار سرعت لحظه‌ای دانلود',
  peakLabel: 'اوج: ',
  readyToReceive: 'آماده دریافت',
  quickAddAria: 'افزودن سریع لینک',
  quickUrlPlaceholder: 'آدرس مستقیم فایل را اینجا وارد کنید...',
  quickUrlAria: 'آدرس مستقیم فایل برای افزودن سریع',
  addLink: 'افزودن لینک',
  batch: 'گروهی',
  quickTest: 'تست سریع',
  downloadListAria: 'لیست دانلودها',
  selectedCount: (count) => `${count} مورد انتخاب شده است`,
  resumeSelected: 'ادامه انتخاب‌شده‌ها',
  pause: 'توقف',
  delete: 'حذف',
  selectAllVisible: 'انتخاب همه موارد قابل مشاهده',
  colFilename: 'نام فایل',
  colSize: 'حجم',
  colProgress: 'پیشرفت و وضعیت',
  colSpeedEta: 'سرعت / زمان',
  colActions: 'عملیات',
  sizeMobileLabel: 'حجم',
  speedMobileLabel: 'سرعت',
  unknownSize: 'نامشخص',
  calculatingEta: 'در حال محاسبه...',
  etaPrefix: 'مانده: ',
  internalSource: 'منبع داخلی',
  unknownLink: 'لینک نامشخص',
  selectItemAria: (name) => `انتخاب ${name}`,
  viewDetailsAria: (name) => `مشاهده جزئیات ${name}`,
  progressAria: (name) => `پیشرفت دانلود ${name}`,
  selectQualityAria: (name) => `انتخاب کیفیت برای ${name}`,
  pauseAria: (name) => `توقف دانلود ${name}`,
  resumeAction: 'ادامه',
  startAction: 'شروع',
  resumeAria: (name, hasProgress) => `${hasProgress ? 'ادامه' : 'شروع'} دانلود ${name}`,
  retryTitle: 'تلاش مجدد',
  retryAria: (name) => `تلاش مجدد برای ${name}`,
  saveTitle: 'ذخیره فایل روی سیستم',
  saveAria: (name) => `ذخیره فایل ${name}`,
  detailsTitle: 'جزئیات فایل',
  detailsAria: (name) => `جزئیات ${name}`,
  deleteTitle: 'حذف از لیست',
  deleteAria: (name) => `حذف ${name}`,
  emptyFilteredTitle: 'هیچ فایلی با این فیلتر پیدا نشد',
  emptyDefaultTitle: 'لیست دانلودهای شما خالی است',
  emptyFilteredDesc: 'عبارت جستجو یا دسته‌بندی انتخاب‌شده را تغییر دهید تا موارد دیگر نمایش داده شوند.',
  emptyDefaultDesc: 'برای شروع، یک لینک مستقیم http یا https اضافه کنید یا دانلود یک فایل نمونه را آزمایش نمایید.',
  clearFilters: 'پاک کردن فیلترها',
  testWithSample: 'آزمایش با فایل نمونه',
  scopeNote: 'فلاکس‌گت فقط از لینک‌های مستقیم، عمومی و مجاز HTTP/HTTPS پشتیبانی می‌کند.',
  addModalTitle: 'افزودن دانلود جدید',
  closeModal: 'بستن پنجره',
  closeAddModalAria: 'بستن پنجره افزودن دانلود',
  tabSingle: 'تک لینک مستقیم',
  tabBatch: 'افزودن گروهی',
  singleUrlLabel: 'آدرس مستقیم فایل (HTTP / HTTPS)',
  checkLink: 'بررسی لینک',
  singleUrlHint: 'فقط فایل‌های عمومی و مجاز پشتیبانی می‌شوند.',
  probeSuccess: 'اطلاعات فایل با موفقیت دریافت شد',
  probeFailed: 'امکان دریافت اطلاعات از این لینک وجود ندارد.',
  probeNetworkError: 'خطا در ارتباط با سرور برای بررسی لینک.',
  resumableShort: 'قابل ادامه',
  nonResumableShort: 'بدون توقف',
  saveFilenameLabel: 'نام ذخیره فایل',
  categoryLabel: 'دسته‌بندی',
  videoQualityHeading: 'انتخاب کیفیت ویدیو',
  videoQualityAria: 'انتخاب کیفیت ویدیو',
  samplesHint: 'یا یکی از فایل‌های نمونه داخلی را برای آزمایش انتخاب کنید:',
  startImmediatelyLabel: 'شروع فوری دانلود پس از افزودن',
  cancel: 'انصراف',
  addToDownloads: 'افزودن به دانلودها',
  batchLabel: 'در هر خط یک آدرس مستقیم فایل وارد کنید',
  batchValid: (n) => `${n} لینک معتبر`,
  batchDuplicate: (n) => `${n} تکراری`,
  batchInvalid: (n) => `${n} نامعتبر`,
  batchErrorEmpty: 'حداقل یک لینک معتبر http یا https در هر خط وارد کنید.',
  autoStartBatchLabel: 'شروع خودکار صف مطابق سقف هم‌زمانی',
  addBatchCount: (n) => `افزودن (${n} مورد)`,
  addLinks: 'افزودن لینک‌ها',
  detailsDrawerAria: 'جزئیات دانلود',
  closeDetailsBackdrop: 'بستن پنل جزئیات',
  closeDetails: 'بستن جزئیات',
  fileDetailsTitle: 'جزئیات فایل',
  downloadProgress: 'پیشرفت دریافت',
  sourceUrl: 'نشانی منبع',
  copyLink: 'کپی لینک',
  copied: 'کپی شد',
  errorCause: 'علت خطا:',
  changeVideoQualityAria: 'تغییر کیفیت ویدیو',
  mimeType: 'نوع محتوا (MIME)',
  resumeSupport: 'قابلیت توقف و ادامه',
  supported: 'پشتیبانی می‌شود',
  notSupported: 'پشتیبانی نمی‌شود',
  etaLabel: 'زمان باقی‌مانده',
  addedAt: 'زمان افزودن',
  completedAt: 'زمان تکمیل',
  pauseDownload: 'توقف دانلود',
  resumeDownload: 'ادامه دانلود',
  startDownload: 'شروع دانلود',
  retryDownload: 'تلاش مجدد',
  saveFile: 'ذخیره فایل',
  settingsTitle: 'تنظیمات دانلود',
  closeSettingsBackdrop: 'بستن پنجره تنظیمات',
  close: 'بستن',
  maxConcurrentLabel: 'حداکثر دانلود هم‌زمان',
  filesUnit: (n) => `${n} فایل`,
  speedLimitInputLabel: 'محدودیت سرعت کل (KB/s)',
  speedLimitHintBefore: 'مقدار ',
  speedLimitHintAfter: ' به معنی سرعت نامحدود است.',
  defaultQualityLabel: 'کیفیت پیش‌فرض ویدیوها',
  appLanguageLabel: 'زبان رابط کاربری',
  autoStartQueueLabel: 'شروع خودکار فایل بعدی در صف پس از تکمیل دانلود',
  clearCompletedBtn: (n) => `پاک‌سازی دانلودهای تکمیل‌شده (${n})`,
  areYouSure: 'مطمئن هستید؟',
  confirmClear: 'تأیید پاک‌سازی',
  saveSettings: 'ذخیره تنظیمات',
  toastCompleted: (name) => `دانلود «${name}» تکمیل شد.`,
  toastFailed: (name) => `خطا در دانلود «${name}»`,
  toastAllPaused: 'همه دانلودهای فعال متوقف شدند.',
  toastSaved: (name) => `فایل «${name}» ذخیره شد.`,
  toastPreparingSave: (name) => `در حال آماده‌سازی «${name}» برای ذخیره...`,
  toastSaveFailed: (name) => `امکان ذخیره مجدد «${name}» وجود نداشت.`,
  toastQualityChanged: (label) => `کیفیت فایل به ${label} تغییر کرد.`,
  toastAdded: (name) => `«${name}» به لیست دانلود افزوده شد.`,
  toastBatchAdded: (n) => `${n} لینک جدید به لیست افزوده شد.`,
  toastSelectedDeleted: 'موارد انتخاب‌شده حذف شدند.',
  toastCompletedCleared: 'دانلودهای تکمیل‌شده پاک‌سازی شدند.',
  toastSettingsSaved: 'تنظیمات با موفقیت ذخیره شد.',
  errEmptyUrl: 'لطفاً آدرس فایل را وارد کنید.',
  errInvalidUrl: 'ساختار آدرس اینترنتی معتبر نیست.',
  errSchemeOnly: 'فقط لینک‌های http و https پشتیبانی می‌شوند.',
  errNoCredentials: 'آدرس‌های دارای نام کاربری یا رمز عبور مجاز نیستند.',
  errNoLocalhost: 'دانلود از آدرس‌های داخلی یا محلی مجاز نیست.',
  errInvalidLink: 'آدرس لینک معتبر نیست.',
  errServerCode: (code) => `خطای سرور (کد ${code})`,
  errNoStreamBody: 'پاسخ دریافتی فاقد جریان داده است.',
  errUnknownDownload: 'خطای نامشخص در دریافت فایل.',
  sampleNotes: {
    'seed-video-mountain': 'ویدیو نمونه تایم‌لپس کوهستان با قابلیت تغییر کیفیت پیش از ادامه دانلود',
    'seed-video-architecture': 'مستند کوتاه معماری با امکان انتخاب کیفیت از 360p تا 4K یا فقط صوت',
    'seed-archive-bundle': 'بسته نمونه فشرده ۴ مگابایتی برای آزمایش توقف و ادامه',
    'seed-guide-pdf': 'دفترچه راهنمای فشرده برنامه در قالب PDF',
    'seed-ambient-audio': 'فایل صوتی نمونه با فرمت استاندارد WAV',
  },
  sampleTitles: {
    'mountain-video': 'ویدیو نمونه تایم‌لپس کوهستان',
    'architecture-video': 'ویدیو مستند معماری ایرانی',
    'demo-bundle': 'بسته نمونه فشرده (۴ مگابایت)',
    'guide-pdf': 'دفترچه راهنمای PDF',
    'ambient-wav': 'نمونه صوتی WAV',
    'diagram-svg': 'دیاگرام برداری SVG',
  },
  statusLabels: {
    downloading: 'در حال دانلود',
    paused: 'متوقف‌شده',
    queued: 'در صف انتظار',
    completed: 'تکمیل‌شده',
    failed: 'ناموفق',
  },
  allDownloadsLabel: 'همه دانلودها',
  categoryLabels: {
    video: 'ویدیو',
    audio: 'صوتی',
    document: 'اسناد',
    archive: 'فشرده',
    software: 'نرم‌افزار',
    image: 'تصاویر',
    other: 'سایر',
  },
  qualityLabels: {
    '2160p': { label: '4K Ultra HD (2160p)', shortLabel: '4K · 2160p', selectLabel: '4K · 2160p' },
    '1080p': { label: 'Full HD (1080p)', shortLabel: '1080p HD', selectLabel: '1080p HD' },
    '720p': { label: 'HD (720p)', shortLabel: '720p HD', selectLabel: '720p HD' },
    '480p': { label: 'SD (480p)', shortLabel: '480p', selectLabel: '480p' },
    '360p': { label: 'کیفیت کم (360p)', shortLabel: '360p', selectLabel: '360p' },
    audio: { label: 'فقط صوت (MP3)', shortLabel: 'فقط صوت', selectLabel: 'Audio (MP3)' },
  },
  tabDownloads: 'دانلودها',
  tabBrowser: 'مرورگر',
  browserTitle: 'مرورگر داخلی',
  browserBack: 'قبلی',
  browserForward: 'بعدی',
  browserReload: 'بارگذاری مجدد',
  browserHome: 'صفحه شروع',
  browserBookmarkAdd: 'افزودن به نشانک‌ها',
  browserBookmarkRemove: 'حذف از نشانک‌ها',
  browserAddressPlaceholder: 'آدرس یک سایت عمومی را وارد کنید یا یکی از سایت‌های نمونه را باز نمایید...',
  browserAddressAria: 'نوار آدرس مرورگر داخلی',
  browserGo: 'برو',
  browserScanLinks: 'اسکن لینک‌ها',
  browserScanning: 'در حال بررسی...',
  browserOpenExternal: 'باز کردن در تب جدید',
  browserGrabberBtn: (count) => `لینک‌ها (${count})`,
  browserGrabberTitle: 'لینک‌های قابل دانلود شناسایی‌شده',
  browserGrabberEmpty: 'هنوز فایل قابل دانلودی در این صفحه شناسایی نشده است. یکی از سایت‌های نمونه را باز کنید یا روی اسکن لینک‌ها بزنید.',
  browserDownloadBtn: 'دانلود',
  browserDownloadAll: (count) => `دانلود همه (${count})`,
  browserStartHeading: 'مرورگر داخلی و شکارچی لینک',
  browserStartSub: 'سایت‌های عمومی یا پورتال‌های نمونه داخلی را مرور کنید و لینک مستقیم ویدیو، صوت و فایل‌ها را یک‌جا به صف دانلود بفرستید.',
  browserDemoSites: 'پورتال‌های نمونه داخلی',
  browserBookmarksHeading: 'نشانک‌های ذخیره‌شده',
  browserMediaHubTitle: 'مرکز رسانه نمونه',
  browserMediaHubDesc: 'مشاهده ویدیوهای نمونه با قابلیت انتخاب کیفیت از 360p تا 4K یا صوت و ارسال سریع به صف دانلود.',
  browserLibraryTitle: 'کتابخانه فایل‌ها',
  browserLibraryDesc: 'فهرست فایل‌های نمونه ZIP، راهنمای PDF و دیاگرام برداری آماده برای تست توقف و ادامه.',
  browserOpenSite: 'باز کردن سایت',
  browserExternalNotice: 'نمایش مستقیم و عمومی — برخی سایت‌ها اجازه نمایش داخل کادر را نمی‌دهند. برای یافتن فایل‌های مستقیم از اسکن لینک‌ها استفاده کنید یا در تب جدید باز نمایید. این برنامه فاقد VPN یا عبور از فیلترینگ است.',
  browserInvalidAddress: 'لطفاً یک آدرس معتبر http یا https وارد کنید.',
  browserScopeNote: 'فلاکس‌گت فقط سایت‌های مستقیم، عمومی و مجاز را باز می‌کند (بدون VPN، دور زدن فیلترینگ یا پراکسی باز).',
  browserScanResult: (count) => (count > 0 ? `${count} لینک قابل دانلود شناسایی شد.` : 'لینک فایل مستقیمی در این صفحه یافت نشد.'),
  browserScanFailed: 'امکان بررسی لینک‌های این صفحه وجود نداشت.',
  browserQueuedToast: (name) => `«${name}» به صف دانلود ارسال شد.`,
  browserQueuedAllToast: (count) => `${count} فایل به صف دانلود ارسال شدند.`,
  browserAddedBookmark: 'نشانک ذخیره شد.',
  browserRemovedBookmark: 'نشانک حذف شد.',
  browserBookmarkHome: 'شروع',
  browserBookmarkMedia: 'مرکز رسانه',
  browserBookmarkLibrary: 'کتابخانه فایل',
  connectionsLabel: 'تعداد اتصال هر دانلود',
  connectionsUnit: (n) => `${n} اتصال`,
  segmentsHeading: 'نقشه بخش‌های هم‌زمان',
  segmentLabel: (n) => `بخش ${n}`,
  connectionsShort: (n) => `${n} اتصال`,
  tabTorrent: 'تورنت / مگنت',
  magnetLabel: 'لینک مگنت یا فایل .torrent',
  magnetPlaceholder: 'magnet:?xt=urn:btih:...',
  parseMagnetBtn: 'بررسی مگنت',
  uploadTorrentBtn: 'بارگذاری .torrent',
  trySampleTorrentBtn: 'تست با تورنت نمونه',
  torrentInfoHash: 'شناسه هش (SHA-1)',
  torrentTrackersCount: (n) => `${n} ترکر`,
  torrentSelectFiles: 'انتخاب فایل‌ها برای دانلود',
  torrentSelectAll: 'انتخاب همه',
  torrentClearAll: 'پاک کردن',
  torrentSelectedSummary: (selected, total) => `${selected} از ${total} انتخاب شده`,
  torrentWebNotice: 'خواندن اطلاعات واقعی فایل .torrent، محاسبه هش SHA-1 و انتخاب فایل‌به‌فایل در مرورگر انجام می‌شود. انتقال مستقیم همتابه‌همتا (P2P) نیازمند برنامه دسکتاپ با سوکت UDP/TCP است (وب‌سیدهای HTTP مستقیم دانلود می‌شوند).',
  torrentAddBtn: 'افزودن تورنت به لیست',
  torrentFilesShort: (selected, total) => `${selected}/${total} فایل`,
  torrentErrorEmpty: 'ابتدا یک لینک مگنت یا فایل .torrent وارد کنید.',
  torrentQueuedToast: (name) => `اطلاعات تورنت «${name}» به لیست افزوده شد.`,
  schedulerTitle: 'زمان‌بندی صف دانلود',
  schedulerBtn: 'زمان‌بندی',
  schedulerActiveBadge: 'فعال',
  schedulerEnable: 'فعال‌سازی زمان‌بندی خودکار صف',
  schedulerEnableHint: 'شروع خودکار دانلودهای در صف و توقف در ساعت مشخص.',
  schedulerStartTime: 'ساعت شروع صف',
  schedulerStopEnable: 'توقف دانلودهای فعال در ساعت مشخص',
  schedulerStopTime: 'ساعت توقف',
  schedulerDaysLabel: 'روزهای فعال',
  saveSchedule: 'ذخیره زمان‌بندی',
  schedulerSavedToast: 'زمان‌بندی صف ذخیره شد.',
  schedulerStartedToast: 'صف دانلود مطابق زمان‌بندی آغاز شد.',
  schedulerStoppedToast: 'زمان توقف رسید — دانلودهای فعال متوقف شدند.',
  weekdayShort: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
  sha256Heading: 'بررسی سلامت فایل (SHA-256)',
  sha256ComputeBtn: 'محاسبه SHA-256',
  sha256Computing: 'در حال محاسبه...',
  sha256ExpectedPlaceholder: 'اختیاری: هش SHA-256 مورد انتظار را برای تطبیق وارد کنید',
  sha256Verified: 'هش دقیقاً مطابقت دارد — فایل سالم است!',
  sha256Mismatch: 'هش مطابقت ندارد — با مقدار مورد انتظار متفاوت است.',
  sha256Unavailable: 'برای محاسبه SHA-256 فایل باید در همین نشست دریافت شده باشد.',
  includePersianSubLabel: 'دانلود همراه با زیرنویس فارسی',
  subtitleBadgeFa: 'زیرنویس فارسی',
  subtitleFormatLabel: 'فرمت زیرنویس',
  subtitleDownloadOnly: 'فقط زیرنویس',
  subtitleCustomUrlLabel: 'لینک دلخواه زیرنویس فارسی (.srt / .vtt)',
  subtitleCustomUrlPlaceholder: 'https://example.com/movie.fa.srt',
  subtitleQueuedToast: (name) => `فایل زیرنویس «${name}» به صف افزوده شد.`,
  videoAndSubQueuedToast: (videoName, format) => `«${videoName}» همراه با زیرنویس فارسی (.${format}) به صف اضافه شد.`,
  watchVideoBtn: 'پخش',
  playerTitle: 'پخش‌کننده داخلی ویدیو',
  playerPlay: 'پخش',
  playerPause: 'توقف',
  playerCcOn: 'زیرنویس فارسی فعال',
  playerCcOff: 'زیرنویس فارسی خاموش',
  playerDemoBadge: 'پیش‌نمایش نمونه با زیرنویس زنده فارسی',
  playerNoExternalSub: 'هنوز فایل زیرنویس فارسی برای این ویدیو شناسایی نشده است.',
  playerDownloadBtn: 'دانلود ویدیو',
  subtitleTrackLabel: 'زیرنویس',
  translatorSidebarBtn: 'ترجمه به فارسی',
  translatorBtnShort: 'ترجمه فارسی',
  translatorTitle: 'ترجمه ویدیو و زیرنویس از هر زبان به فارسی',
  translatorSubtitle: 'تشخیص خودکار زبان گفتار و تولید زیرنویس فارسی دقیق، طبیعی و بدون سانسور (.srt / .vtt).',
  translatorTabMedia: 'ویدیو / صوت',
  translatorTabSubtitles: 'فایل یا متن زیرنویس',
  translatorUploadMediaLabel: 'انتخاب فایل ویدیو یا صوت',
  translatorUploadMediaHint: 'MP4, MKV, WebM, MOV, AVI, MP3, WAV, M4A (تا ۴ گیگابایت — پردازش تکه‌تکه کل فیلم)',
  translatorOrUrlLabel: 'یا وارد کردن لینک مستقیم عمومی',
  translatorMediaUrlPlaceholder: 'https://example.com/clip.mp4',
  translatorUploadSubLabel: 'آپلود فایل .srt یا .vtt',
  translatorSubTextLabel: 'متن زیرنویس SRT یا WebVTT را وارد کنید',
  translatorSubTextPlaceholder: '1\n00:00:01,000 --> 00:00:04,000\nHello, welcome back to the show.',
  translatorSubUrlPlaceholder: 'https://example.com/movie.en.srt',
  translatorStyleLabel: 'سبک ترجمه',
  translatorStyleFaithful: 'وفادار و بدون سانسور',
  translatorStyleFaithfulDesc: 'ترجمه واقعی و کامل تمام دیالوگ‌ها، اصطلاحات و لحن گوینده بدون حذف یا تعدیل.',
  translatorStyleColloquial: 'محاوره‌ای فیلم و سریال',
  translatorStyleColloquialDesc: 'فارسی طبیعی و گفتاری مناسب فیلم، سریال، یوتیوب و پادکست.',
  translatorStyleFormal: 'رسمی و مستند',
  translatorStyleFormalDesc: 'فارسی معیار و دقیق مناسب مستند، آموزش و اخبار.',
  translatorRunBtn: 'شروع ترجمه به فارسی',
  translatorRunningBtn: 'در حال شنیدن و ترجمه...',
  translatorDetectedLabel: 'زبان شناسایی‌شده',
  translatorCuesCount: (count) => `${count} خط`,
  translatorColOriginal: 'متن اصلی',
  translatorColPersian: 'ترجمه فارسی (قابل ویرایش)',
  translatorEmptyCues: 'هیچ گفتار قابل تشخیصی در این فایل پیدا نشد.',
  translatorDownloadFileBtn: 'ذخیره فایل',
  translatorSendToQueueBtn: 'ارسال به صف دانلود',
  translatorApplyPlayerBtn: 'نمایش روی پخش‌کننده',
  translatorCopyBtn: 'کپی',
  translatorCopiedToast: 'زیرنویس ترجمه‌شده کپی شد.',
  translatorQueuedToast: (name) => `فایل «${name}» به صف دانلود اضافه شد.`,
  translatorResetBtn: 'ترجمه جدید',
  translatorFileTooLarge: 'حجم فایل بیشتر از سقف مجاز ۴ گیگابایت است.',
  autoTranslatingToast: (name) => `در حال ترجمه خودکار زیرنویس فارسی برای «${name}»...`,
  autoTranslatedToast: (name, lang) => `زیرنویس فارسی (${lang} ← فارسی) برای «${name}» اضافه شد.`,
  autoTranslateFailedToast: (reason) => `ترجمه خودکار انجام نشد: ${reason}`,
  autoTranslatingPlayerBadge: 'در حال ترجمه خودکار به فارسی...',
  autoTranslateReadyBadge: (lang) => `زیرنویس زنده فارسی (${lang} ← فارسی)`,
  autoTranslateHint: 'اگر زیرنویس فارسی موجود نباشد، کل ویدیو (تا ۴ گیگابایت) به‌صورت خودکار ترجمه می‌شود.',
  jobPhaseUploading: 'در حال ارسال ویدیو به سرور...',
  jobPhaseDownloading: 'در حال دریافت جریان ویدیو...',
  jobPhaseProbing: 'در حال بررسی صدای ویدیو و زیرنویس داخلی...',
  jobPhaseExtractingSubtitles: 'در حال استخراج زیرنویس داخلی ویدیو...',
  jobPhaseExtractingAudio: 'در حال استخراج و تکه‌بندی صدای ویدیو...',
  jobPhaseTranslating: (done, total) =>
    total > 0 ? `در حال ترجمه بخش ${done} از ${total} به فارسی...` : 'در حال ترجمه به فارسی...',
  jobEmbeddedSubNote: 'استخراج‌شده از زیرنویس داخلی خود ویدیو',
  jobCancelBtn: 'لغو پردازش',
};

export function getTranslations(language: AppLanguage): Translations {
  return language === 'fa' ? FA_TRANSLATIONS : EN_TRANSLATIONS;
}

export function getDirection(language: AppLanguage): 'ltr' | 'rtl' {
  return language === 'fa' ? 'rtl' : 'ltr';
}
