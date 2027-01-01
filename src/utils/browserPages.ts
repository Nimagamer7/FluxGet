import type { BrowserBookmark, SniffedResource } from '../types';

export const BROWSER_HOME_URL = 'fluxget://home';
export const BROWSER_MEDIA_URL = 'fluxget://media';
export const BROWSER_LIBRARY_URL = 'fluxget://library';

export const DEFAULT_BOOKMARKS: BrowserBookmark[] = [
  { id: 'bm-home', title: 'Start', url: BROWSER_HOME_URL },
  { id: 'bm-media', title: 'Media Hub', url: BROWSER_MEDIA_URL },
  { id: 'bm-library', title: 'Resource Library', url: BROWSER_LIBRARY_URL },
];

export const BUILTIN_MEDIA_RESOURCES: SniffedResource[] = [
  {
    id: 'hub-mountain-video',
    url: '/api/sample/mountain-video?quality=1080p',
    filename: 'mountain-timelapse-1080p.mp4',
    category: 'video',
    mimeHint: 'video/mp4',
    sizeBytes: 5 * 1024 * 1024,
    baseSizeBytes: 5 * 1024 * 1024,
    isSample: true,
    sourceTag: 'video',
    titleEn: 'Mountain Dawn Timelapse',
    titleFa: 'تایم‌لپس طلوع کوهستان',
    descEn: 'Ultra-smooth outdoor sample clip available in 360p up to 4K or MP3 audio with Persian subtitles.',
    descFa: 'کلیپ نمونه طبیعت با امکان انتخاب کیفیت از 360p تا 4K و زیرنویس فارسی هماهنگ.',
    subtitleUrl: '/api/subtitle/mountain-video?lang=fa',
    subtitleLang: 'fa',
    subtitleLabel: 'فارسی',
  },
  {
    id: 'hub-architecture-video',
    url: '/api/sample/architecture-video?quality=720p',
    filename: 'persian-architecture-720p.mp4',
    category: 'video',
    mimeHint: 'video/mp4',
    sizeBytes: Math.round(3.2 * 1024 * 1024 * 0.62),
    baseSizeBytes: Math.round(3.2 * 1024 * 1024),
    isSample: true,
    sourceTag: 'video',
    titleEn: 'Geometric Tilework Documentary',
    titleFa: 'مستند کوتاه معماری ایرانی',
    descEn: 'Short architectural study with instant quality switching and Persian subtitles (.srt / .vtt).',
    descFa: 'مستند کوتاه معماری با امکان تغییر کیفیت و دانلود همراه با زیرنویس فارسی (.srt / .vtt).',
    subtitleUrl: '/api/subtitle/architecture-video?lang=fa',
    subtitleLang: 'fa',
    subtitleLabel: 'فارسی',
  },
  {
    id: 'hub-ambient-wav',
    url: '/api/sample/ambient-wav',
    filename: 'calm-chord-loop.wav',
    category: 'audio',
    mimeHint: 'audio/wav',
    sizeBytes: 352844,
    isSample: true,
    sourceTag: 'audio',
    titleEn: 'Calm Chord Ambient Loop',
    titleFa: 'لوپ صوتی آرام‌بخش WAV',
    descEn: 'Uncompressed stereo PCM audio sample ready for direct download.',
    descFa: 'فایل صوتی نمونه با فرمت استاندارد WAV و آماده دانلود مستقیم.',
  },
];

export const BUILTIN_LIBRARY_RESOURCES: SniffedResource[] = [
  {
    id: 'lib-bundle-zip',
    url: '/api/sample/demo-bundle',
    filename: 'fluxget-assets-bundle.zip',
    category: 'archive',
    mimeHint: 'application/zip',
    sizeBytes: 4 * 1024 * 1024,
    isSample: true,
    sourceTag: 'link',
    titleEn: 'Sample Assets Bundle (ZIP)',
    titleFa: 'بسته نمونه فشرده (۴ مگابایت)',
    descEn: 'Real 4 MB ZIP archive for testing pause, resume, and speed throttling.',
    descFa: 'آرشیو واقعی ۴ مگابایتی ZIP برای آزمایش توقف، ادامه و کنترل سرعت.',
  },
  {
    id: 'lib-guide-pdf',
    url: '/api/sample/guide-pdf',
    filename: 'fluxget-user-guide.pdf',
    category: 'document',
    mimeHint: 'application/pdf',
    sizeBytes: 877,
    isSample: true,
    sourceTag: 'link',
    titleEn: 'FluxGet Quick User Guide',
    titleFa: 'دفترچه راهنمای سریع فلاکس‌گت',
    descEn: 'Compact PDF reference sheet for download manager shortcuts and queues.',
    descFa: 'راهنمای فشرده PDF درباره صف دانلود، محدودیت سرعت و انتخاب کیفیت.',
  },
  {
    id: 'lib-diagram-svg',
    url: '/api/sample/diagram-svg',
    filename: 'download-flow-diagram.svg',
    category: 'image',
    mimeHint: 'image/svg+xml',
    sizeBytes: 1200,
    isSample: true,
    sourceTag: 'image',
    titleEn: 'Transfer Flow Vector Diagram',
    titleFa: 'دیاگرام برداری جریان دانلود',
    descEn: 'Crisp SVG illustration showing ranged streaming and resume flow.',
    descFa: 'تصویر برداری SVG برای نمایش نحوه دریافت و ادامه دانلود.',
  },
];

export function isBuiltinBrowserUrl(url: string): boolean {
  return (
    url === BROWSER_HOME_URL ||
    url === BROWSER_MEDIA_URL ||
    url === BROWSER_LIBRARY_URL
  );
}

export function normalizeBrowserAddress(rawInput: string): { ok: true; url: string } | { ok: false } {
  const trimmed = rawInput.trim();
  if (!trimmed) return { ok: false };

  const lower = trimmed.toLowerCase();
  if (lower === BROWSER_HOME_URL || lower === 'bargir://home') {
    return { ok: true, url: BROWSER_HOME_URL };
  }
  if (lower === BROWSER_MEDIA_URL || lower === 'bargir://media') {
    return { ok: true, url: BROWSER_MEDIA_URL };
  }
  if (lower === BROWSER_LIBRARY_URL || lower === 'bargir://library') {
    return { ok: true, url: BROWSER_LIBRARY_URL };
  }

  // Add https:// if user typed a bare domain like example.com/page
  let candidate = trimmed;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    if (candidate.includes(' ') || !candidate.includes('.')) {
      return { ok: false };
    }
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false };
    }
    if (parsed.username || parsed.password) {
      return { ok: false };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false };
  }
}

export function getBuiltinResourcesForUrl(url: string): SniffedResource[] {
  if (url === BROWSER_MEDIA_URL) return BUILTIN_MEDIA_RESOURCES;
  if (url === BROWSER_LIBRARY_URL) return BUILTIN_LIBRARY_RESOURCES;
  if (url === BROWSER_HOME_URL) {
    return [BUILTIN_MEDIA_RESOURCES[0], BUILTIN_LIBRARY_RESOURCES[0]];
  }
  return [];
}
