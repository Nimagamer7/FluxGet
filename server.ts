import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import {
  buildContentDisposition,
  parseContentDispositionFilename,
  safeFetchWithRedirects,
  sanitizeHeaderFilename,
} from './server/urlGuard.ts';
import { resolveSampleSubtitle, resolveSampleVariant, SAMPLE_FILES } from './server/sampleFiles.ts';
import { extractMediaLinksFromHtml, extractPageTitle } from './server/linkSniffer.ts';
import {
  GeminiServiceError,
  normalizeMediaMimeType,
  translateCuesToPersian,
  translateMediaToPersian,
  validateMediaByteSize,
} from './server/gemini.ts';
import { getTranslatedTrack, saveTranslatedTrack } from './server/subtitleStore.ts';
import {
  cancelTranslationJob,
  getTranslationJob,
  MAX_LARGE_MEDIA_BYTES,
  startUploadedFileTranslationJob,
  startUrlTranslationJob,
} from './server/translationJobs.ts';
import { parseSubtitleCues, type TranslationStyle } from './src/utils/subtitles.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const MAX_DOWNLOAD_BYTES = 500 * 1024 * 1024; // 500 MB safety ceiling per transfer
const MAX_SNIFF_HTML_BYTES = 1024 * 1024; // 1 MB HTML cap for link scanning
const PROBE_TIMEOUT_MS = 10_000;
const DOWNLOAD_TIMEOUT_MS = 120_000;

function inferSimpleCategory(filename: string, contentType: string): string {
  const lower = filename.toLowerCase();
  if (/\.(mp4|mkv|webm|mov|avi|m4v)$/.test(lower) || contentType.startsWith('video/')) return 'video';
  if (/\.(mp3|wav|flac|ogg|m4a|aac|opus)$/.test(lower) || contentType.startsWith('audio/')) return 'audio';
  if (/\.(png|jpe?g|webp|gif|svg|avif|bmp|ico)$/.test(lower) || contentType.startsWith('image/')) return 'image';
  if (/\.(zip|rar|7z|tar|gz|bz2|xz)$/.test(lower) || /zip|compressed|tar|gzip/.test(contentType)) return 'archive';
  if (/\.(pdf|docx?|xlsx?|pptx?|txt|md|csv|epub|json|srt|vtt|ass|ssa|sub)$/.test(lower) || contentType.includes('pdf') || contentType.startsWith('text/')) return 'document';
  if (/\.(exe|msi|dmg|pkg|deb|rpm|apk|appimage|iso)$/.test(lower)) return 'software';
  return 'other';
}

function filenameFromUrl(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    const segment = parsed.pathname.split('/').filter(Boolean).pop();
    if (segment) {
      return sanitizeHeaderFilename(decodeURIComponent(segment));
    }
    return sanitizeHeaderFilename(parsed.hostname);
  } catch {
    return 'download';
  }
}

function parseRangeHeader(header: string | undefined, totalSize: number): { start: number; end: number } | null {
  if (!header) return null;
  const match = header.match(/^bytes=(\d+)-(\d*)$/i);
  if (!match) return null;
  const start = Number.parseInt(match[1], 10);
  const end = match[2] ? Math.min(totalSize - 1, Number.parseInt(match[2], 10)) : totalSize - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= totalSize || start > end) {
    return null;
  }
  return { start, end };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/samples', (_req, res) => {
    const list = Array.from(SAMPLE_FILES.values()).map((entry) => entry.meta);
    res.json({ samples: list });
  });

  // Real byte-range streaming endpoint for built-in legal sample files (with video quality variants)
  app.get('/api/sample/:id', (req, res) => {
    const entry = SAMPLE_FILES.get(req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'فایل نمونه یافت نشد.' });
      return;
    }

    const qualityParam = typeof req.query.quality === 'string' ? req.query.quality : undefined;
    const variant = resolveSampleVariant(entry, qualityParam);
    const total = variant.totalSize;
    const range = parseRangeHeader(req.headers.range, total);

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', variant.mimeType);
    res.setHeader('Content-Disposition', buildContentDisposition(variant.filename));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');

    let start = 0;
    let end = total - 1;

    if (range) {
      start = range.start;
      end = range.end;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
    } else if (req.headers.range) {
      res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
      return;
    }

    const responseLength = end - start + 1;
    res.setHeader('Content-Length', String(responseLength));

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    // Fast path for non-repeating buffers smaller than or equal to 64 KB
    if (entry.buffer.length === total && (entry.paceBytesPerSec <= 0 || responseLength <= 64 * 1024)) {
      res.end(entry.buffer.subarray(start, end + 1));
      return;
    }

    // Stream in 64 KB chunks (repeating pattern buffer safely for quality-scaled video demos)
    const chunkSize = 64 * 1024;
    const intervalMs =
      entry.paceBytesPerSec > 0
        ? Math.max(20, Math.round((chunkSize / entry.paceBytesPerSec) * 1000))
        : 20;
    let sent = 0;
    let closed = false;

    const timer = setInterval(() => {
      if (closed || res.writableEnded) {
        clearInterval(timer);
        return;
      }
      const remaining = responseLength - sent;
      const toSend = Math.min(chunkSize, remaining);
      const absolutePos = start + sent;

      if (entry.buffer.length === total) {
        res.write(entry.buffer.subarray(absolutePos, absolutePos + toSend));
      } else {
        const patternLen = entry.buffer.length;
        const offset = absolutePos % patternLen;
        if (offset + toSend <= patternLen) {
          res.write(entry.buffer.subarray(offset, offset + toSend));
        } else {
          const firstPart = patternLen - offset;
          res.write(entry.buffer.subarray(offset));
          res.write(entry.buffer.subarray(0, toSend - firstPart));
        }
      }

      sent += toSend;
      if (sent >= responseLength) {
        clearInterval(timer);
        res.end();
      }
    }, intervalMs);

    req.on('close', () => {
      closed = true;
      clearInterval(timer);
    });
  });

  app.head('/api/sample/:id', (req, res) => {
    const entry = SAMPLE_FILES.get(req.params.id);
    if (!entry) {
      res.status(404).end();
      return;
    }
    const qualityParam = typeof req.query.quality === 'string' ? req.query.quality : undefined;
    const variant = resolveSampleVariant(entry, qualityParam);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', variant.mimeType);
    res.setHeader('Content-Length', String(variant.totalSize));
    res.setHeader('Content-Disposition', buildContentDisposition(variant.filename));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).end();
  });

  // Real UTF-8 Persian subtitle endpoint (.srt / .vtt) for built-in video samples
  app.get('/api/subtitle/:id', (req, res) => {
    const formatParam = req.query.format === 'vtt' ? 'vtt' : 'srt';
    const sub = resolveSampleSubtitle(req.params.id, formatParam);
    if (!sub) {
      res.status(404).json({ error: 'Subtitle track not found.' });
      return;
    }
    res.setHeader('Content-Type', sub.mimeType);
    res.setHeader('Content-Length', String(sub.buffer.length));
    res.setHeader('Content-Disposition', buildContentDisposition(sub.filename));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.end(sub.buffer);
  });

  app.head('/api/subtitle/:id', (req, res) => {
    const formatParam = req.query.format === 'vtt' ? 'vtt' : 'srt';
    const sub = resolveSampleSubtitle(req.params.id, formatParam);
    if (!sub) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', sub.mimeType);
    res.setHeader('Content-Length', String(sub.buffer.length));
    res.setHeader('Content-Disposition', buildContentDisposition(sub.filename));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).end();
  });

  // Real UTF-8 endpoint for AI-translated Persian subtitle tracks
  app.get('/api/subtitle/translated/:id', (req, res) => {
    const formatParam = req.query.format === 'vtt' ? 'vtt' : 'srt';
    const sub = getTranslatedTrack(req.params.id, formatParam);
    if (!sub) {
      res.status(404).json({ error: 'Translated subtitle track expired or not found.' });
      return;
    }
    res.setHeader('Content-Type', sub.mimeType);
    res.setHeader('Content-Length', String(sub.buffer.length));
    res.setHeader('Content-Disposition', buildContentDisposition(sub.filename));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.end(sub.buffer);
  });

  app.head('/api/subtitle/translated/:id', (req, res) => {
    const formatParam = req.query.format === 'vtt' ? 'vtt' : 'srt';
    const sub = getTranslatedTrack(req.params.id, formatParam);
    if (!sub) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', sub.mimeType);
    res.setHeader('Content-Length', String(sub.buffer.length));
    res.setHeader('Content-Disposition', buildContentDisposition(sub.filename));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).end();
  });

  // Helper to read a bounded body safely from a fetch response
  async function readBoundedBuffer(response: Response, maxBytes: number): Promise<Buffer> {
    const chunks: Buffer[] = [];
    let total = 0;
    if (!response.body) return Buffer.alloc(0);
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new GeminiServiceError(
          `Remote file exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.`,
          413,
          'media_too_large'
        );
      }
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  }

  function parseTranslationStyle(raw: unknown): TranslationStyle {
    if (raw === 'colloquial' || raw === 'formal' || raw === 'faithful') return raw;
    return 'faithful';
  }

  // Real multilingual audio/video transcription & faithful Persian translation via Gemini
  app.post('/api/translate/media', express.json({ limit: '22mb' }), async (req, res) => {
    const style = parseTranslationStyle(req.body?.style);
    const requestedFilename =
      typeof req.body?.filename === 'string' && req.body.filename.trim()
        ? sanitizeHeaderFilename(req.body.filename.trim())
        : 'video.mp4';
    const mediaBase64 = typeof req.body?.mediaBase64 === 'string' ? req.body.mediaBase64.trim() : '';
    const mediaUrl = typeof req.body?.mediaUrl === 'string' ? req.body.mediaUrl.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';

    try {
      let mediaBuffer: Buffer;
      let mimeType: string | null = null;
      let baseFilename = requestedFilename;

      if (mediaBase64) {
        const cleaned = mediaBase64.includes(',') ? mediaBase64.split(',').pop() || '' : mediaBase64;
        mediaBuffer = Buffer.from(cleaned, 'base64');
        validateMediaByteSize(mediaBuffer.length);
        mimeType = normalizeMediaMimeType(rawMime, requestedFilename);
        if (!mimeType) {
          res.status(400).json({
            ok: false,
            error: 'Unsupported media format. Upload MP4, WebM, MOV, MP3, WAV, M4A, OGG, or FLAC.',
          });
          return;
        }
      } else if (mediaUrl) {
        if (mediaUrl.startsWith('/api/sample/')) {
          res.status(400).json({
            ok: false,
            error: 'Built-in sample clips already include synced Persian subtitles. Upload a real video/audio file or paste a public media URL to translate.',
          });
          return;
        }
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30_000);
        try {
          const { response, finalUrl } = await safeFetchWithRedirects(mediaUrl, {
            method: 'GET',
            signal: controller.signal,
            headers: { 'User-Agent': 'FluxGetDownloadManager/1.0' },
          });
          if (!response.ok) {
            if (response.body) void response.body.cancel().catch(() => {});
            res.status(400).json({ ok: false, error: `Source server returned HTTP ${response.status}.` });
            return;
          }
          const remoteMime = response.headers.get('content-type') || '';
          const headerName = parseContentDispositionFilename(response.headers.get('content-disposition'));
          baseFilename = headerName || filenameFromUrl(finalUrl) || requestedFilename;
          mimeType = normalizeMediaMimeType(remoteMime, baseFilename);
          if (!mimeType) {
            if (response.body) void response.body.cancel().catch(() => {});
            res.status(400).json({
              ok: false,
              error: 'Target URL does not point to a supported audio or video file.',
            });
            return;
          }
          const declaredLen = Number.parseInt(response.headers.get('content-length') || '', 10);
          if (Number.isFinite(declaredLen) && declaredLen > 15 * 1024 * 1024) {
            if (response.body) void response.body.cancel().catch(() => {});
            res.status(413).json({
              ok: false,
              error: 'Remote media exceeds the 15 MB direct translation limit. Upload a shorter clip, an audio track, or translate its .srt/.vtt subtitle file.',
            });
            return;
          }
          mediaBuffer = await readBoundedBuffer(response, 15 * 1024 * 1024);
          validateMediaByteSize(mediaBuffer.length);
        } finally {
          clearTimeout(timeout);
        }
      } else {
        res.status(400).json({ ok: false, error: 'Please upload a video/audio file or enter a public media URL.' });
        return;
      }

      const result = await translateMediaToPersian({ mediaBuffer, mimeType, style });
      const stored = saveTranslatedTrack({
        baseFilename,
        sourceLanguage: result.sourceLanguage,
        cues: result.cues,
      });

      res.json({
        ok: true,
        id: stored.id,
        sourceLanguage: result.sourceLanguage,
        cues: result.cues,
        srtFilename: stored.srtFilename,
        vttFilename: stored.vttFilename,
        srtContent: stored.srtContent,
        vttContent: stored.vttContent,
        srtUrl: `/api/subtitle/translated/${stored.id}?format=srt`,
        vttUrl: `/api/subtitle/translated/${stored.id}?format=vtt`,
      });
    } catch (error) {
      if (error instanceof GeminiServiceError) {
        res.status(error.status).json({ ok: false, code: error.code, error: error.message });
        return;
      }
      const message = error instanceof Error ? error.message : 'Unable to translate media.';
      res.status(400).json({ ok: false, error: message });
    }
  });

  // Real multilingual SRT / VTT subtitle translation preserving exact original timestamps (up to 2 MB / 4,000 cues)
  app.post('/api/translate/subtitles', express.json({ limit: '3mb' }), async (req, res) => {
    const style = parseTranslationStyle(req.body?.style);
    const requestedFilename =
      typeof req.body?.filename === 'string' && req.body.filename.trim()
        ? sanitizeHeaderFilename(req.body.filename.trim())
        : 'subtitle.srt';
    const rawText = typeof req.body?.subtitleText === 'string' ? req.body.subtitleText : '';
    const subtitleUrl = typeof req.body?.subtitleUrl === 'string' ? req.body.subtitleUrl.trim() : '';

    try {
      let text = rawText;
      let baseFilename = requestedFilename;

      if (!text.trim() && subtitleUrl) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
        try {
          const { response, finalUrl } = await safeFetchWithRedirects(subtitleUrl, {
            method: 'GET',
            signal: controller.signal,
            headers: { 'User-Agent': 'FluxGetDownloadManager/1.0' },
          });
          if (!response.ok) {
            if (response.body) void response.body.cancel().catch(() => {});
            res.status(400).json({ ok: false, error: `Subtitle server returned HTTP ${response.status}.` });
            return;
          }
          const buf = await readBoundedBuffer(response, 2 * 1024 * 1024);
          text = buf.toString('utf8');
          baseFilename =
            parseContentDispositionFilename(response.headers.get('content-disposition')) ||
            filenameFromUrl(finalUrl) ||
            requestedFilename;
        } finally {
          clearTimeout(timeout);
        }
      }

      if (!text.trim()) {
        res.status(400).json({ ok: false, error: 'Please paste SRT/VTT subtitle text, upload a file, or enter a subtitle URL.' });
        return;
      }

      if (Buffer.byteLength(text, 'utf8') > 2 * 1024 * 1024) {
        res.status(413).json({ ok: false, error: 'Subtitle text exceeds the 2 MB limit.' });
        return;
      }

      const parsedCues = parseSubtitleCues(text);
      if (parsedCues.length === 0) {
        res.status(400).json({ ok: false, error: 'No valid SRT or WebVTT timestamp cues were detected.' });
        return;
      }

      const result = await translateCuesToPersian({ cues: parsedCues, style });
      const stored = saveTranslatedTrack({
        baseFilename,
        sourceLanguage: result.sourceLanguage,
        cues: result.cues,
      });

      res.json({
        ok: true,
        id: stored.id,
        sourceLanguage: result.sourceLanguage,
        cues: result.cues,
        srtFilename: stored.srtFilename,
        vttFilename: stored.vttFilename,
        srtContent: stored.srtContent,
        vttContent: stored.vttContent,
        srtUrl: `/api/subtitle/translated/${stored.id}?format=srt`,
        vttUrl: `/api/subtitle/translated/${stored.id}?format=vtt`,
      });
    } catch (error) {
      if (error instanceof GeminiServiceError) {
        res.status(error.status).json({ ok: false, code: error.code, error: error.message });
        return;
      }
      const message = error instanceof Error ? error.message : 'Unable to translate subtitles.';
      res.status(400).json({ ok: false, error: message });
    }
  });

  // Start a full-movie translation job from a public direct video/audio URL (up to 4 GB)
  app.post('/api/translate/jobs/url', async (req, res) => {
    const mediaUrl = typeof req.body?.mediaUrl === 'string' ? req.body.mediaUrl.trim() : '';
    const filename =
      typeof req.body?.filename === 'string' && req.body.filename.trim()
        ? sanitizeHeaderFilename(req.body.filename.trim())
        : undefined;
    const style = parseTranslationStyle(req.body?.style);

    if (!mediaUrl || !/^https?:\/\//i.test(mediaUrl)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid public HTTP/HTTPS media URL.' });
      return;
    }

    try {
      const job = await startUrlTranslationJob({ mediaUrl, filename, style });
      res.status(202).json({ ok: true, job });
    } catch (error) {
      if (error instanceof GeminiServiceError) {
        res.status(error.status).json({ ok: false, code: error.code, error: error.message });
        return;
      }
      res.status(400).json({
        ok: false,
        error: error instanceof Error ? error.message : 'Unable to start translation job.',
      });
    }
  });

  // Stream a local video/audio file straight to disk (up to 4 GB, zero base64 / zero RAM spike)
  app.post('/api/translate/jobs/upload', async (req, res) => {
    const rawName = typeof req.query.filename === 'string' ? req.query.filename : 'video.mp4';
    const filename = sanitizeHeaderFilename(rawName);
    const style = parseTranslationStyle(req.query.style);
    const ext = path.extname(filename).replace(/[^a-zA-Z0-9.]/g, '') || '.mp4';

    const declaredLength = Number.parseInt(req.headers['content-length'] || '', 10);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_LARGE_MEDIA_BYTES) {
      res.status(413).json({ ok: false, error: 'File exceeds the 4 GB maximum limit.' });
      return;
    }

    let jobDir: string | null = null;
    try {
      jobDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'fluxget-sub-'));
      const mediaPath = path.join(jobDir, `upload${ext}`);
      const writeStream = fs.createWriteStream(mediaPath);
      let received = 0;
      let aborted = false;

      await new Promise<void>((resolve, reject) => {
        const fail = (err: Error) => {
          if (aborted) return;
          aborted = true;
          writeStream.destroy();
          reject(err);
        };

        req.on('data', (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_LARGE_MEDIA_BYTES) {
            fail(new Error('File exceeds the 4 GB maximum limit.'));
            req.destroy();
            return;
          }
          if (!writeStream.write(chunk)) {
            req.pause();
            writeStream.once('drain', () => req.resume());
          }
        });

        req.on('end', () => {
          if (aborted) return;
          writeStream.end(() => resolve());
        });

        req.on('error', fail);
        req.on('aborted', () => fail(new Error('Upload aborted by client.')));
        writeStream.on('error', fail);
      });

      if (received <= 0) {
        await fs.promises.rm(jobDir, { recursive: true, force: true }).catch(() => {});
        res.status(400).json({ ok: false, error: 'Uploaded file is empty.' });
        return;
      }

      const job = await startUploadedFileTranslationJob({
        mediaPath,
        jobDir,
        filename,
        style,
      });
      res.status(202).json({ ok: true, job });
    } catch (error) {
      if (jobDir) {
        await fs.promises.rm(jobDir, { recursive: true, force: true }).catch(() => {});
      }
      if (error instanceof GeminiServiceError) {
        res.status(error.status).json({ ok: false, code: error.code, error: error.message });
        return;
      }
      const msg = error instanceof Error ? error.message : 'Upload failed.';
      const status = msg.includes('4 GB') ? 413 : 400;
      res.status(status).json({ ok: false, error: msg });
    }
  });

  // Poll live status of a large-video translation job
  app.get('/api/translate/jobs/:id', (req, res) => {
    const job = getTranslationJob(req.params.id);
    if (!job) {
      res.status(404).json({ ok: false, error: 'Translation job not found or expired.' });
      return;
    }
    res.json({ ok: true, job });
  });

  // Cancel an active large-video translation job and clean temporary disk files
  app.post('/api/translate/jobs/:id/cancel', async (req, res) => {
    const ok = await cancelTranslationJob(req.params.id);
    if (!ok) {
      res.status(404).json({ ok: false, error: 'Translation job not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Probe URL metadata safely (SSRF protected)
  app.post('/api/probe', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ ok: false, error: 'آدرس فایل وارد نشده است.' });
      return;
    }

    // Internal sample link probe (with optional quality query)
    const sampleMatch = rawUrl.match(/^\/api\/sample\/([a-z0-9-]+)(?:\?quality=(2160p|1080p|720p|480p|360p|audio))?$/i);
    if (sampleMatch) {
      const entry = SAMPLE_FILES.get(sampleMatch[1]);
      if (!entry) {
        res.status(404).json({ ok: false, error: 'فایل نمونه یافت نشد.' });
        return;
      }
      const variant = resolveSampleVariant(entry, sampleMatch[2]);
      res.json({
        ok: true,
        finalUrl: rawUrl,
        filename: variant.filename,
        contentType: variant.mimeType,
        contentLength: variant.totalSize,
        supportsRange: true,
        category: entry.meta.category,
      });
      return;
    }

    // Internal translated subtitle track probe
    const translatedMatch = rawUrl.match(/^\/api\/subtitle\/translated\/([a-f0-9]{24})(?:\?.*)?$/i);
    if (translatedMatch) {
      const format = rawUrl.includes('format=vtt') ? 'vtt' : 'srt';
      const sub = getTranslatedTrack(translatedMatch[1], format);
      if (!sub) {
        res.status(404).json({ ok: false, error: 'Translated subtitle track expired or not found.' });
        return;
      }
      res.json({
        ok: true,
        finalUrl: rawUrl,
        filename: sub.filename,
        contentType: sub.mimeType.split(';')[0],
        contentLength: sub.buffer.length,
        supportsRange: true,
        category: 'document',
      });
      return;
    }

    // Internal subtitle link probe
    const subtitleMatch = rawUrl.match(/^\/api\/subtitle\/([a-z0-9-]+)(?:\?.*)?$/i);
    if (subtitleMatch) {
      const format = rawUrl.includes('format=vtt') ? 'vtt' : 'srt';
      const sub = resolveSampleSubtitle(subtitleMatch[1], format);
      if (!sub) {
        res.status(404).json({ ok: false, error: 'Subtitle track not found.' });
        return;
      }
      res.json({
        ok: true,
        finalUrl: rawUrl,
        filename: sub.filename,
        contentType: sub.mimeType.split(';')[0],
        contentLength: sub.buffer.length,
        supportsRange: true,
        category: 'document',
      });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

    try {
      let { response, finalUrl } = await safeFetchWithRedirects(rawUrl, {
        method: 'HEAD',
        signal: controller.signal,
        headers: {
          'User-Agent': 'BargirDownloadManager/1.0',
        },
      });

      // Some servers disallow HEAD; fall back to 1-byte ranged GET
      if (response.status === 405 || response.status === 403 || response.status === 501) {
        const retry = await safeFetchWithRedirects(finalUrl, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            Range: 'bytes=0-0',
            'User-Agent': 'BargirDownloadManager/1.0',
          },
        });
        response = retry.response;
        finalUrl = retry.finalUrl;
      }

      if (!response.ok && response.status !== 206) {
        res.status(400).json({
          ok: false,
          error: `سرور مقصد پاسخ معتبر نداد (کد وضعیت ${response.status}).`,
        });
        return;
      }

      const contentType = response.headers.get('content-type')?.split(';')[0]?.trim() || 'application/octet-stream';
      const contentRange = response.headers.get('content-range');
      let contentLength: number | null = null;
      if (contentRange) {
        const totalMatch = contentRange.match(/\/(\d+)$/);
        if (totalMatch) {
          contentLength = Number.parseInt(totalMatch[1], 10);
        }
      }
      if (contentLength === null) {
        const rawLen = response.headers.get('content-length');
        if (rawLen && /^\d+$/.test(rawLen)) {
          contentLength = Number.parseInt(rawLen, 10);
        }
      }

      if (contentLength !== null && contentLength > MAX_DOWNLOAD_BYTES) {
        res.status(413).json({
          ok: false,
          error: 'حجم فایل بیشتر از سقف مجاز ۵۰۰ مگابایت است.',
        });
        return;
      }

      const supportsRange =
        response.status === 206 ||
        (response.headers.get('accept-ranges') || '').toLowerCase().includes('bytes');

      const headerFilename = parseContentDispositionFilename(response.headers.get('content-disposition'));
      const filename = headerFilename || filenameFromUrl(finalUrl);

      if (response.body) {
        void response.body.cancel().catch(() => {});
      }

      res.json({
        ok: true,
        finalUrl,
        filename,
        contentType,
        contentLength,
        supportsRange,
        category: inferSimpleCategory(filename, contentType),
      });
    } catch (error) {
      const message =
        error instanceof Error && error.name === 'AbortError'
          ? 'زمان بررسی لینک به پایان رسید.'
          : error instanceof Error
            ? error.message
            : 'خطا در بررسی آدرس فایل.';
      res.status(400).json({ ok: false, error: message });
    } finally {
      clearTimeout(timeout);
    }
  });

  // Safe public HTML link scanner (SSRF protected, JSON-only output, never acts as an open web proxy)
  app.post('/api/sniff', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ ok: false, error: 'Please enter a valid public URL.' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

    try {
      const { response, finalUrl } = await safeFetchWithRedirects(rawUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'BargirDownloadManager/1.0',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      });

      if (!response.ok) {
        if (response.body) void response.body.cancel().catch(() => {});
        res.status(400).json({
          ok: false,
          error: `Target server returned HTTP ${response.status}.`,
        });
        return;
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
        if (response.body) void response.body.cancel().catch(() => {});
        // Direct downloadable file URL rather than an HTML page
        const headerFilename = parseContentDispositionFilename(response.headers.get('content-disposition'));
        const filename = headerFilename || filenameFromUrl(finalUrl);
        const mime = contentType.split(';')[0]?.trim() || 'application/octet-stream';
        res.json({
          ok: true,
          finalUrl,
          pageTitle: filename,
          items: [
            {
              url: finalUrl,
              filename,
              category: inferSimpleCategory(filename, mime),
              sourceTag: 'link',
              mimeHint: mime,
            },
          ],
        });
        return;
      }

      // Read at most 1 MB of HTML safely
      const chunks: Buffer[] = [];
      let received = 0;
      if (response.body) {
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value) continue;
          const remaining = MAX_SNIFF_HTML_BYTES - received;
          if (remaining <= 0) {
            await reader.cancel().catch(() => {});
            break;
          }
          const slice = value.byteLength > remaining ? value.subarray(0, remaining) : value;
          chunks.push(Buffer.from(slice));
          received += slice.byteLength;
          if (received >= MAX_SNIFF_HTML_BYTES) {
            await reader.cancel().catch(() => {});
            break;
          }
        }
      }

      const html = Buffer.concat(chunks).toString('utf8');
      const pageTitle = extractPageTitle(html) || filenameFromUrl(finalUrl);
      const items = extractMediaLinksFromHtml(html, finalUrl);

      res.json({
        ok: true,
        finalUrl,
        pageTitle,
        items,
      });
    } catch (error) {
      const message =
        error instanceof Error && error.name === 'AbortError'
          ? 'Link scan timed out.'
          : error instanceof Error
            ? error.message
            : 'Unable to scan this URL.';
      res.status(400).json({ ok: false, error: message });
    } finally {
      clearTimeout(timeout);
    }
  });

  // Safe streaming proxy download endpoint with HTTP Range support
  app.get('/api/download', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const requestedName = typeof req.query.filename === 'string' ? req.query.filename.trim() : '';

    if (!rawUrl) {
      res.status(400).json({ error: 'آدرس فایل ارسال نشده است.' });
      return;
    }

    const upstreamController = new AbortController();
    const timeout = setTimeout(() => upstreamController.abort(), DOWNLOAD_TIMEOUT_MS);

    req.on('close', () => {
      upstreamController.abort();
    });

    try {
      const headers: Record<string, string> = {
        'User-Agent': 'BargirDownloadManager/1.0',
      };
      if (typeof req.headers.range === 'string' && /^bytes=\d+-\d*$/i.test(req.headers.range)) {
        headers.Range = req.headers.range;
      }

      const { response, finalUrl } = await safeFetchWithRedirects(rawUrl, {
        method: 'GET',
        headers,
        signal: upstreamController.signal,
      });

      if (!response.ok && response.status !== 206) {
        res.status(response.status === 416 ? 416 : 502).json({
          error: `سرور مقصد فایل را ارسال نکرد (کد ${response.status}).`,
        });
        return;
      }

      const rawLen = response.headers.get('content-length');
      const parsedLen = rawLen && /^\d+$/.test(rawLen) ? Number.parseInt(rawLen, 10) : null;
      if (parsedLen !== null && parsedLen > MAX_DOWNLOAD_BYTES) {
        if (response.body) void response.body.cancel().catch(() => {});
        res.status(413).json({ error: 'حجم فایل بیشتر از سقف مجاز ۵۰۰ مگابایت است.' });
        return;
      }

      const headerFilename = parseContentDispositionFilename(response.headers.get('content-disposition'));
      const safeName = sanitizeHeaderFilename(requestedName || headerFilename || filenameFromUrl(finalUrl));
      const contentType = response.headers.get('content-type') || 'application/octet-stream';

      res.status(response.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', buildContentDisposition(safeName));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');

      if (parsedLen !== null) {
        res.setHeader('Content-Length', String(parsedLen));
      }
      const acceptRanges = response.headers.get('accept-ranges');
      if (acceptRanges) {
        res.setHeader('Accept-Ranges', acceptRanges);
      }
      const contentRange = response.headers.get('content-range');
      if (contentRange) {
        res.setHeader('Content-Range', contentRange);
      }

      if (!response.body) {
        res.end();
        return;
      }

      let bytesSent = 0;
      const nodeStream = Readable.fromWeb(response.body as import('node:stream/web').ReadableStream<Uint8Array>);

      nodeStream.on('data', (chunk: Buffer) => {
        bytesSent += chunk.length;
        if (bytesSent > MAX_DOWNLOAD_BYTES) {
          upstreamController.abort();
          nodeStream.destroy(new Error('File size limit exceeded'));
        }
      });

      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).json({ error: 'ارتباط با سرور مقصد قطع شد.' });
        } else {
          res.end();
        }
      });

      nodeStream.pipe(res);
    } catch (error) {
      if (!res.headersSent) {
        const message =
          error instanceof Error && error.name === 'AbortError'
            ? 'زمان دریافت فایل به پایان رسید یا لغو شد.'
            : error instanceof Error
              ? error.message
              : 'خطا در دانلود فایل.';
        res.status(400).json({ error: message });
      } else {
        res.end();
      }
    } finally {
      clearTimeout(timeout);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bargir Download Manager running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
