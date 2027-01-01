export type SniffedCategory =
  | 'video'
  | 'audio'
  | 'document'
  | 'archive'
  | 'software'
  | 'image'
  | 'other';

export interface SniffedLinkItem {
  url: string;
  filename: string;
  category: SniffedCategory;
  sourceTag: 'video' | 'audio' | 'link' | 'image' | 'subtitle';
  mimeHint: string;
  subtitleLang?: string;
  subtitleLabel?: string;
}

const MAX_SNIFFED_ITEMS = 60;

const EXT_TO_CATEGORY: Record<string, { category: SniffedCategory; mime: string }> = {
  mp4: { category: 'video', mime: 'video/mp4' },
  webm: { category: 'video', mime: 'video/webm' },
  mkv: { category: 'video', mime: 'video/x-matroska' },
  mov: { category: 'video', mime: 'video/quicktime' },
  avi: { category: 'video', mime: 'video/x-msvideo' },
  m4v: { category: 'video', mime: 'video/mp4' },
  mp3: { category: 'audio', mime: 'audio/mpeg' },
  wav: { category: 'audio', mime: 'audio/wav' },
  flac: { category: 'audio', mime: 'audio/flac' },
  ogg: { category: 'audio', mime: 'audio/ogg' },
  m4a: { category: 'audio', mime: 'audio/mp4' },
  aac: { category: 'audio', mime: 'audio/aac' },
  opus: { category: 'audio', mime: 'audio/opus' },
  pdf: { category: 'document', mime: 'application/pdf' },
  doc: { category: 'document', mime: 'application/msword' },
  docx: { category: 'document', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  xls: { category: 'document', mime: 'application/vnd.ms-excel' },
  xlsx: { category: 'document', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  ppt: { category: 'document', mime: 'application/vnd.ms-powerpoint' },
  pptx: { category: 'document', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' },
  epub: { category: 'document', mime: 'application/epub+zip' },
  csv: { category: 'document', mime: 'text/csv' },
  txt: { category: 'document', mime: 'text/plain' },
  zip: { category: 'archive', mime: 'application/zip' },
  rar: { category: 'archive', mime: 'application/vnd.rar' },
  '7z': { category: 'archive', mime: 'application/x-7z-compressed' },
  tar: { category: 'archive', mime: 'application/x-tar' },
  gz: { category: 'archive', mime: 'application/gzip' },
  bz2: { category: 'archive', mime: 'application/x-bzip2' },
  xz: { category: 'archive', mime: 'application/x-xz' },
  exe: { category: 'software', mime: 'application/octet-stream' },
  msi: { category: 'software', mime: 'application/octet-stream' },
  dmg: { category: 'software', mime: 'application/octet-stream' },
  pkg: { category: 'software', mime: 'application/octet-stream' },
  deb: { category: 'software', mime: 'application/vnd.debian.binary-package' },
  rpm: { category: 'software', mime: 'application/x-rpm' },
  apk: { category: 'software', mime: 'application/vnd.android.package-archive' },
  appimage: { category: 'software', mime: 'application/octet-stream' },
  iso: { category: 'software', mime: 'application/octet-stream' },
  png: { category: 'image', mime: 'image/png' },
  jpg: { category: 'image', mime: 'image/jpeg' },
  jpeg: { category: 'image', mime: 'image/jpeg' },
  webp: { category: 'image', mime: 'image/webp' },
  gif: { category: 'image', mime: 'image/gif' },
  svg: { category: 'image', mime: 'image/svg+xml' },
  avif: { category: 'image', mime: 'image/avif' },
  srt: { category: 'document', mime: 'application/x-subrip' },
  vtt: { category: 'document', mime: 'text/vtt' },
  ass: { category: 'document', mime: 'text/x-ssa' },
  ssa: { category: 'document', mime: 'text/x-ssa' },
  sub: { category: 'document', mime: 'text/plain' },
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function safeCleanFilename(raw: string): string {
  const base = raw.replace(/\\/g, '/').split('/').pop() || 'file';
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '_').replace(/^\.+/, '').trim();
  return (cleaned || 'file').slice(0, 140);
}

function extractExtension(urlPath: string): string {
  const clean = urlPath.split('?')[0].split('#')[0];
  const last = clean.split('/').pop() || '';
  const dot = last.lastIndexOf('.');
  if (dot <= 0 || dot === last.length - 1) return '';
  return last.slice(dot + 1).toLowerCase();
}

function resolveCandidateUrl(rawHref: string, baseUrl: string): URL | null {
  const decoded = decodeHtmlEntities(rawHref).trim();
  if (!decoded) return null;
  if (/^(javascript|data|vbscript|mailto|tel|blob|about):/i.test(decoded)) {
    return null;
  }
  try {
    const resolved = new URL(decoded, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    if (resolved.username || resolved.password) {
      return null;
    }
    const host = resolved.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return null;
    }
    resolved.hash = '';
    return resolved;
  } catch {
    return null;
  }
}

export function extractPageTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) return '';
  return decodeHtmlEntities(match[1].replace(/\s+/g, ' ').trim()).slice(0, 120);
}

/**
 * Safely extracts direct downloadable resource links (video, audio, archives,
 * documents, installers, and images) from public HTML without executing scripts.
 */
export function extractMediaLinksFromHtml(html: string, baseUrl: string): SniffedLinkItem[] {
  const seen = new Set<string>();
  const results: SniffedLinkItem[] = [];

  const pushCandidate = (
    rawUrl: string,
    sourceTag: SniffedLinkItem['sourceTag'],
    requireKnownExt: boolean,
    extra?: { subtitleLang?: string; subtitleLabel?: string }
  ) => {
    if (results.length >= MAX_SNIFFED_ITEMS) return;
    const resolved = resolveCandidateUrl(rawUrl, baseUrl);
    if (!resolved) return;

    const normalized = resolved.toString();
    if (seen.has(normalized)) return;

    const ext = extractExtension(resolved.pathname);
    const meta = ext ? EXT_TO_CATEGORY[ext] : undefined;

    if (requireKnownExt && !meta) return;

    let category: SniffedCategory = meta?.category ?? 'other';
    let mimeHint = meta?.mime ?? 'application/octet-stream';
    if (!meta) {
      if (sourceTag === 'video') {
        category = 'video';
        mimeHint = 'video/mp4';
      } else if (sourceTag === 'audio') {
        category = 'audio';
        mimeHint = 'audio/mpeg';
      } else if (sourceTag === 'image') {
        category = 'image';
        mimeHint = 'image/jpeg';
      } else if (sourceTag === 'subtitle') {
        category = 'document';
        mimeHint = 'text/vtt';
      }
    }

    const isSubtitleExt = ext === 'srt' || ext === 'vtt' || ext === 'ass' || ext === 'ssa' || ext === 'sub';
    const effectiveTag: SniffedLinkItem['sourceTag'] = isSubtitleExt ? 'subtitle' : sourceTag;

    const rawSegment = resolved.pathname.split('/').filter(Boolean).pop() || resolved.hostname;
    let decodedSegment = rawSegment;
    try {
      decodedSegment = decodeURIComponent(rawSegment);
    } catch {
      // Keep raw segment if malformed percent-encoding
    }

    const inferredLang =
      extra?.subtitleLang ||
      (isSubtitleExt && /[._-](fa|per|fas|farsi|persian)(?:[._-]|$)/i.test(decodedSegment) ? 'fa' : undefined);

    seen.add(normalized);
    results.push({
      url: normalized,
      filename: safeCleanFilename(decodedSegment),
      category,
      sourceTag: effectiveTag,
      mimeHint,
      ...(inferredLang ? { subtitleLang: inferredLang.toLowerCase() } : {}),
      ...(extra?.subtitleLabel ? { subtitleLabel: extra.subtitleLabel } : {}),
    });
  };

  // Strip script and style bodies to avoid false positives from JS strings
  const sanitized = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  // 1) <video src="..."> and <source src="...">
  const mediaAttrRegex = /<(video|audio|source)\b[^>]*?\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi;
  for (const match of sanitized.matchAll(mediaAttrRegex)) {
    const tag = match[1].toLowerCase();
    const rawUrl = match[2] ?? match[3] ?? match[4] ?? '';
    const sourceTag: SniffedLinkItem['sourceTag'] = tag === 'audio' ? 'audio' : 'video';
    pushCandidate(rawUrl, sourceTag, false);
  }

  // 1b) <track kind="subtitles|captions" src="..." srclang="fa" label="Persian">
  const trackRegex = /<track\b([^>]*?)>/gi;
  for (const match of sanitized.matchAll(trackRegex)) {
    const attrs = match[1] || '';
    const srcMatch = attrs.match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/i);
    if (!srcMatch) continue;
    const rawUrl = srcMatch[1] ?? srcMatch[2] ?? srcMatch[3] ?? '';
    const langMatch = attrs.match(/\bsrclang\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/i);
    const labelMatch = attrs.match(/\blabel\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/i);
    const subtitleLang = (langMatch?.[1] ?? langMatch?.[2] ?? langMatch?.[3] ?? '').trim() || undefined;
    const subtitleLabel = (labelMatch?.[1] ?? labelMatch?.[2] ?? labelMatch?.[3] ?? '').trim() || undefined;
    pushCandidate(rawUrl, 'subtitle', false, { subtitleLang, subtitleLabel });
  }

  // 2) <a href="..."> pointing to downloadable file extensions (including .srt/.vtt)
  const anchorRegex = /<a\b[^>]*?\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi;
  for (const match of sanitized.matchAll(anchorRegex)) {
    const rawUrl = match[1] ?? match[2] ?? match[3] ?? '';
    pushCandidate(rawUrl, 'link', true);
  }

  // 3) <img src="..."> with known raster/vector extensions
  const imgRegex = /<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi;
  for (const match of sanitized.matchAll(imgRegex)) {
    const rawUrl = match[1] ?? match[2] ?? match[3] ?? '';
    pushCandidate(rawUrl, 'image', true);
  }

  return results;
}
