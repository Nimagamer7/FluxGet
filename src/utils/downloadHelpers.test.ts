import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyQualityToFilename,
  calculateEtaSeconds,
  calculateProgress,
  calculateThrottleDelayMs,
  computeDownloadStats,
  createSeedDownloads,
  DEFAULT_SETTINGS,
  estimateVideoSizeForQuality,
  extractFilenameFromUrl,
  filterDownloads,
  formatBytes,
  formatEta,
  formatSpeed,
  getDisplayHost,
  inferCategory,
  isValidDownloadUrl,
  parseBatchUrls,
  sanitizeFilename,
  smoothSpeed,
  updateUrlQuality,
} from './downloadHelpers';

test('inferCategory detects file categories from extensions and MIME types', () => {
  assert.equal(inferCategory('movie.mp4'), 'video');
  assert.equal(inferCategory('track.FLAC'), 'audio');
  assert.equal(inferCategory('manual.pdf?token=abc'), 'document');
  assert.equal(inferCategory('bundle.tar.gz'), 'archive');
  assert.equal(inferCategory('installer.exe'), 'software');
  assert.equal(inferCategory('photo.webp'), 'image');
  assert.equal(inferCategory('unknownfile', 'video/webm'), 'video');
  assert.equal(inferCategory('noext', 'application/pdf'), 'document');
  assert.equal(inferCategory('mystery.xyz', 'application/x-custom'), 'other');
});

test('sanitizeFilename strips traversal and invalid characters', () => {
  assert.equal(sanitizeFilename('../../secret/file:name?.zip'), 'file_name_.zip');
  assert.equal(sanitizeFilename('...hidden'), 'hidden');
  assert.equal(sanitizeFilename(''), 'downloaded-file');
});

test('extractFilenameFromUrl decodes and extracts trailing filename', () => {
  assert.equal(extractFilenameFromUrl('https://example.com/files/my%20doc.pdf?dl=1'), 'my doc.pdf');
  assert.equal(extractFilenameFromUrl('/api/sample/guide-pdf'), 'guide-pdf');
});

test('isValidDownloadUrl accepts http/https and internal samples while rejecting unsafe schemes and localhost', () => {
  assert.equal(isValidDownloadUrl('https://example.com/file.zip').ok, true);
  assert.equal(isValidDownloadUrl('http://example.com/archive.tar').ok, true);
  assert.equal(isValidDownloadUrl('/api/sample/demo-bundle').ok, true);
  assert.equal(isValidDownloadUrl('/api/sample/mountain-video?quality=720p').ok, true);
  assert.equal(isValidDownloadUrl('/api/sample/mountain-video?quality=audio').ok, true);

  assert.equal(isValidDownloadUrl('').ok, false);
  assert.equal(isValidDownloadUrl('ftp://example.com/file.zip').ok, false);
  assert.equal(isValidDownloadUrl('javascript:alert(1)').ok, false);
  assert.equal(isValidDownloadUrl('http://localhost:3000/secret').ok, false);
  assert.equal(isValidDownloadUrl('https://user:pass@example.com/a.zip').ok, false);
});

test('parseBatchUrls separates valid, duplicate, and invalid lines', () => {
  const result = parseBatchUrls([
    'https://example.com/a.zip',
    'https://example.com/a.zip',
    'ftp://bad.example.com/x',
    '',
    'https://example.com/b.pdf',
    'not-a-url',
  ].join('\n'));

  assert.deepEqual(result.valid, [
    'https://example.com/a.zip',
    'https://example.com/b.pdf',
  ]);
  assert.equal(result.duplicates, 1);
  assert.equal(result.invalid.length, 2);
});

test('formatting helpers return clean tabular strings', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1.0 KB');
  assert.equal(formatBytes(5 * 1024 * 1024), '5.0 MB');
  assert.equal(formatBytes(null), 'نامشخص');
  assert.equal(formatSpeed(0), '0 B/s');
  assert.equal(formatSpeed(2 * 1024 * 1024), '2.00 MB/s');
  assert.equal(formatEta(null), '—');
  assert.equal(formatEta(18), '18 ثانیه');
  assert.equal(formatEta(125), '02:05');
  assert.equal(formatEta(3661), '01:01:01');
});

test('progress, smoothing, ETA, and throttle math behave accurately', () => {
  assert.equal(calculateProgress(50, 200), 25);
  assert.equal(calculateProgress(300, 200), 100);
  assert.equal(calculateProgress(50, null), 0);

  assert.equal(smoothSpeed(0, 1000), 1000);
  assert.equal(Math.round(smoothSpeed(1000, 2000, 0.5)), 1500);

  assert.equal(calculateEtaSeconds(500, 1500, 250), 4);
  assert.equal(calculateEtaSeconds(1500, 1500, 250), null);
  assert.equal(calculateEtaSeconds(500, 1500, 0), null);

  assert.equal(calculateThrottleDelayMs(65536, 0, 2), 0);
  assert.equal(calculateThrottleDelayMs(65536, 64, 1), 1000);
  assert.equal(calculateThrottleDelayMs(65536, 128, 2), 1000);
});

test('video quality helpers scale sizes, rewrite filenames, and update sample URLs', () => {
  const base = 10 * 1024 * 1024;
  assert.equal(estimateVideoSizeForQuality(base, '1080p'), base);
  assert.equal(estimateVideoSizeForQuality(base, '2160p'), base * 2);
  assert.ok((estimateVideoSizeForQuality(base, '480p') ?? 0) < (estimateVideoSizeForQuality(base, '720p') ?? 0));
  assert.equal(estimateVideoSizeForQuality(null, '720p'), null);

  assert.equal(applyQualityToFilename('clip.mp4', '720p'), 'clip-720p.mp4');
  assert.equal(applyQualityToFilename('clip-1080p.mp4', '2160p'), 'clip-2160p.mp4');
  assert.equal(applyQualityToFilename('clip-720p.mp4', 'audio'), 'clip-audio.mp3');

  assert.equal(
    updateUrlQuality('/api/sample/mountain-video?quality=1080p', '480p'),
    '/api/sample/mountain-video?quality=480p'
  );
  assert.equal(
    updateUrlQuality('https://example.com/movie.mp4', '720p'),
    'https://example.com/movie.mp4'
  );
});

test('filterDownloads and computeDownloadStats reflect live state accurately', () => {
  const seeds = createSeedDownloads(10_000);
  const stats = computeDownloadStats(seeds);
  assert.equal(stats.total, 5);
  assert.equal(stats.completed, 1);
  assert.equal(stats.paused, 4);
  assert.equal(stats.queued, 0);
  assert.equal(stats.byCategory.video, 2);

  const onlyCompleted = filterDownloads(seeds, {
    statusFilter: 'completed',
    categoryFilter: 'all',
    searchQuery: '',
    sortField: 'createdAt',
    sortDirection: 'desc',
  });
  assert.equal(onlyCompleted.length, 1);

  const searchPdf = filterDownloads(seeds, {
    statusFilter: 'all',
    categoryFilter: 'all',
    searchQuery: 'guide',
    sortField: 'createdAt',
    sortDirection: 'desc',
  });
  assert.equal(searchPdf.length, 1);
  assert.equal(searchPdf[0].filename, 'fluxget-user-guide.pdf');
});

test('i18n defaults and localized helper outputs support English and Persian', () => {
  assert.equal(DEFAULT_SETTINGS.language, 'en');
  assert.equal(DEFAULT_SETTINGS.theme, 'dark');

  assert.equal(formatBytes(null, 1, 'en'), 'Unknown');
  assert.equal(formatBytes(null, 1, 'fa'), 'نامشخص');

  assert.equal(formatEta(18, 'en'), '18s');
  assert.equal(formatEta(18, 'fa'), '18 ثانیه');

  assert.equal(getDisplayHost('/api/sample/guide-pdf', true, 'en'), 'Built-in sample');
  assert.equal(getDisplayHost('/api/sample/guide-pdf', true, 'fa'), 'منبع داخلی');

  assert.equal(isValidDownloadUrl('', 'en').error, 'Please enter a file URL.');
  assert.equal(isValidDownloadUrl('', 'fa').error, 'لطفاً آدرس فایل را وارد کنید.');
  assert.equal(
    isValidDownloadUrl('http://localhost:3000/secret', 'en').error,
    'Downloading from local or internal addresses is not allowed.'
  );
  assert.equal(
    isValidDownloadUrl('http://localhost:3000/secret', 'fa').error,
    'دانلود از آدرس‌های داخلی یا محلی مجاز نیست.'
  );
});
