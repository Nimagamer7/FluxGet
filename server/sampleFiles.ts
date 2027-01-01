import type { SampleFileMeta } from '../src/types.ts';
import { buildSrtContent, buildVttContent, type SubtitleCue } from '../src/utils/subtitles.ts';

export interface SampleFileEntry {
  meta: SampleFileMeta;
  buffer: Buffer;
  /** Optional simulated server chunk pacing in bytes/sec (0 = full speed) */
  paceBytesPerSec: number;
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Builds a valid uncompressed (STORE) ZIP archive with zero external dependencies */
function buildZip(files: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const data = file.content;
    const crc = crc32(data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8); // STORE
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function buildSamplePdf(): Buffer {
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];
  const streamText = [
    'BT',
    '/F1 20 Tf',
    '72 720 Td',
    '(FluxGet Download Manager - User Guide) Tj',
    '/F1 12 Tf',
    '0 -32 Td',
    '(This is a valid sample PDF file downloaded via HTTP Range streaming.) Tj',
    '0 -20 Td',
    '(Supported features: Pause, Resume, Queue, Categories, and Speed Limit.) Tj',
    '0 -20 Td',
    '(Only direct, public, and authorized HTTP/HTTPS file links are supported.) Tj',
    'ET',
  ].join('\n');
  objects.push(
    `5 0 obj << /Length ${Buffer.byteLength(streamText, 'ascii')} >> stream\n${streamText}\nendstream endobj\n`
  );

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}

function buildSampleWav(): Buffer {
  const sampleRate = 44100;
  const durationSeconds = 4;
  const numSamples = sampleRate * durationSeconds;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  // Soft C major 7 harmonic chord fade-in / fade-out
  const freqs = [261.63, 329.63, 392.0, 493.88];
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.sin(Math.PI * (t / durationSeconds));
    let sample = 0;
    for (const f of freqs) {
      sample += Math.sin(2 * Math.PI * f * t);
    }
    const value = Math.max(-1, Math.min(1, (sample / freqs.length) * envelope * 0.45));
    buf.writeInt16LE(Math.round(value * 32767), 44 + i * 2);
  }
  return buf;
}

function buildSampleSvg(): Buffer {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 320" width="800" height="320">
  <rect width="800" height="320" fill="#F8FAFC" rx="16"/>
  <rect x="40" y="100" width="170" height="120" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="125" y="154" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="#0F172A">Direct Link</text>
  <text x="125" y="180" text-anchor="middle" font-family="monospace" font-size="12" fill="#64748B">HTTP / HTTPS</text>
  <line x1="210" y1="160" x2="310" y2="160" stroke="#0F766E" stroke-width="3" stroke-dasharray="6 4"/>
  <rect x="315" y="100" width="170" height="120" rx="12" fill="#0F766E"/>
  <text x="400" y="154" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="#FFFFFF">Range Stream</text>
  <text x="400" y="180" text-anchor="middle" font-family="monospace" font-size="12" fill="#CCFBF1">206 Partial Content</text>
  <line x1="485" y1="160" x2="585" y2="160" stroke="#0F766E" stroke-width="3" stroke-dasharray="6 4"/>
  <rect x="590" y="100" width="170" height="120" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="675" y="154" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="600" fill="#0F172A">Saved File</text>
  <text x="675" y="180" text-anchor="middle" font-family="monospace" font-size="12" fill="#64748B">Verified Blob</text>
  <text x="400" y="54" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="700" fill="#0F172A">FluxGet Download Manager Flow</text>
</svg>`;
  return Buffer.from(svg, 'utf8');
}

function createSamples(): Map<string, SampleFileEntry> {
  const map = new Map<string, SampleFileEntry>();

  const pdfBuf = buildSamplePdf();
  const wavBuf = buildSampleWav();
  const svgBuf = buildSampleSvg();

  // Construct an exact ~4 MB valid ZIP archive so users can see real live speed, pause mid-stream, and resume cleanly
  const readmeBuf = Buffer.from(
    'FluxGet Download Manager — Sample Archive\nSupports real HTTP Range resume and verified ZIP integrity.\n',
    'utf8'
  );
  const fillerTarget = 4 * 1024 * 1024 - 1024;
  const fillerLines = 'BARGIR-SAMPLE-STREAM-BLOCK-0123456789-ABCDEF\n';
  const fillerBuf = Buffer.alloc(fillerTarget, fillerLines);
  const zipBuf = buildZip([
    { name: 'README.txt', content: readmeBuf },
    { name: 'guide.pdf', content: pdfBuf },
    { name: 'diagram.svg', content: svgBuf },
    { name: 'sample-data.txt', content: fillerBuf },
  ]);

  const entries: SampleFileEntry[] = [
    {
      meta: {
        id: 'mountain-video',
        filename: 'mountain-timelapse-1080p.mp4',
        titleFa: 'ویدیو نمونه تایم‌لپس کوهستان',
        category: 'video',
        mimeType: 'video/mp4',
        sizeBytes: 5 * 1024 * 1024,
        url: '/api/sample/mountain-video?quality=1080p',
        note: 'ویدیو نمونه تایم‌لپس کوهستان با قابلیت تغییر کیفیت پیش از دانلود',
      },
      buffer: Buffer.alloc(64 * 1024, 'BARGIR-VIDEO-FRAME-BLOCK-1080P\n'),
      paceBytesPerSec: 1200 * 1024,
    },
    {
      meta: {
        id: 'architecture-video',
        filename: 'persian-architecture-1080p.mp4',
        titleFa: 'ویدیو مستند معماری ایرانی',
        category: 'video',
        mimeType: 'video/mp4',
        sizeBytes: Math.round(3.2 * 1024 * 1024),
        url: '/api/sample/architecture-video?quality=1080p',
        note: 'مستند کوتاه معماری با امکان انتخاب کیفیت از 360p تا 4K یا فقط صوت',
      },
      buffer: Buffer.alloc(64 * 1024, 'BARGIR-ARCH-VIDEO-FRAME-BLOCK\n'),
      paceBytesPerSec: 950 * 1024,
    },
    {
      meta: {
        id: 'demo-bundle',
        filename: 'fluxget-assets-bundle.zip',
        titleFa: 'بسته نمونه فشرده (۴ مگابایت)',
        category: 'archive',
        mimeType: 'application/zip',
        sizeBytes: zipBuf.length,
        url: '/api/sample/demo-bundle',
        note: 'بسته نمونه فشرده ۴ مگابایتی برای آزمایش توقف و ادامه',
      },
      buffer: zipBuf,
      paceBytesPerSec: 950 * 1024, // ~950 KB/s so live progress & pause/resume are visibly observable (~4.2s)
    },
    {
      meta: {
        id: 'guide-pdf',
        filename: 'fluxget-user-guide.pdf',
        titleFa: 'دفترچه راهنمای PDF',
        category: 'document',
        mimeType: 'application/pdf',
        sizeBytes: pdfBuf.length,
        url: '/api/sample/guide-pdf',
        note: 'دفترچه راهنمای فشرده برنامه در قالب PDF',
      },
      buffer: pdfBuf,
      paceBytesPerSec: 0,
    },
    {
      meta: {
        id: 'ambient-wav',
        filename: 'calm-chord-loop.wav',
        titleFa: 'نمونه صوتی WAV',
        category: 'audio',
        mimeType: 'audio/wav',
        sizeBytes: wavBuf.length,
        url: '/api/sample/ambient-wav',
        note: 'فایل صوتی نمونه با فرمت استاندارد WAV',
      },
      buffer: wavBuf,
      paceBytesPerSec: 220 * 1024,
    },
    {
      meta: {
        id: 'diagram-svg',
        filename: 'network-flow-diagram.svg',
        titleFa: 'دیاگرام برداری SVG',
        category: 'image',
        mimeType: 'image/svg+xml',
        sizeBytes: svgBuf.length,
        url: '/api/sample/diagram-svg',
        note: 'دیاگرام برداری جریان دریافت فایل',
      },
      buffer: svgBuf,
      paceBytesPerSec: 0,
    },
  ];

  for (const entry of entries) {
    map.set(entry.meta.id, entry);
  }
  return map;
}

export const SAMPLE_QUALITY_FACTORS: Record<string, { factor: number; ext: string; mime: string }> = {
  '2160p': { factor: 2.0, ext: 'mp4', mime: 'video/mp4' },
  '1080p': { factor: 1.0, ext: 'mp4', mime: 'video/mp4' },
  '720p': { factor: 0.62, ext: 'mp4', mime: 'video/mp4' },
  '480p': { factor: 0.36, ext: 'mp4', mime: 'video/mp4' },
  '360p': { factor: 0.22, ext: 'mp4', mime: 'video/mp4' },
  audio: { factor: 0.14, ext: 'mp3', mime: 'audio/mpeg' },
};

export function resolveSampleVariant(
  entry: SampleFileEntry,
  qualityParam: string | undefined
): { buffer: Buffer; filename: string; mimeType: string; totalSize: number } {
  if (entry.meta.category !== 'video' || !qualityParam || !(qualityParam in SAMPLE_QUALITY_FACTORS)) {
    return {
      buffer: entry.buffer,
      filename: entry.meta.filename,
      mimeType: entry.meta.mimeType,
      totalSize: entry.buffer.length,
    };
  }
  const spec = SAMPLE_QUALITY_FACTORS[qualityParam];
  const totalSize = Math.max(64 * 1024, Math.round(entry.meta.sizeBytes * spec.factor));
  const baseName = entry.meta.filename.replace(/-(?:2160p|1080p|720p|480p|360p|audio)\.[^.]+$/i, '');
  const filename = `${baseName}-${qualityParam}.${spec.ext}`;
  return {
    buffer: entry.buffer,
    filename,
    mimeType: spec.mime,
    totalSize,
  };
}

export const SAMPLE_SUBTITLE_CUES: Record<string, { filenameBase: string; durationSec: number; cues: SubtitleCue[] }> = {
  'mountain-video': {
    filenameBase: 'mountain-timelapse',
    durationSec: 20,
    cues: [
      { index: 1, startSec: 0, endSec: 4.5, text: 'سپیده‌دم بر فراز قله‌های بلند کوهستان آغاز می‌شود.' },
      { index: 2, startSec: 4.8, endSec: 9.5, text: 'ابرهای نازک در امتداد یال‌های برفی آرام حرکت می‌کنند.' },
      { index: 3, startSec: 9.8, endSec: 14.5, text: 'نخستین پرتوهای خورشید، دره را با نوری طلایی روشن می‌سازد.' },
      { index: 4, startSec: 14.8, endSec: 20, text: 'نسخه نمونه چنداتصاله با زیرنویس فارسی هماهنگ در فلاکس‌گت.' },
    ],
  },
  'architecture-video': {
    filenameBase: 'persian-architecture',
    durationSec: 20,
    cues: [
      { index: 1, startSec: 0, endSec: 4.5, text: 'هندسه و نور، دو عنصر بنیادین در معماری اصیل ایرانی هستند.' },
      { index: 2, startSec: 4.8, endSec: 9.5, text: 'کاشی‌کاری‌های فیروزه‌ای با الگوهای تکرارشونده، تقارن را زنده می‌کنند.' },
      { index: 3, startSec: 9.8, endSec: 14.5, text: 'گذر نور از پنجره‌های ارسی، رنگ را در فضای داخلی می‌پراکند.' },
      { index: 4, startSec: 14.8, endSec: 20, text: 'امکان دانلود این ویدیو همراه با زیرنویس فارسی (.srt یا .vtt) فراهم است.' },
    ],
  },
};

export function resolveSampleSubtitle(
  sampleId: string,
  format: 'srt' | 'vtt'
): { buffer: Buffer; filename: string; mimeType: string } | null {
  const entry = SAMPLE_SUBTITLE_CUES[sampleId];
  if (!entry) return null;
  const isVtt = format === 'vtt';
  const content = isVtt ? buildVttContent(entry.cues) : buildSrtContent(entry.cues);
  return {
    buffer: Buffer.from(content, 'utf8'),
    filename: `${entry.filenameBase}.fa.${isVtt ? 'vtt' : 'srt'}`,
    mimeType: isVtt ? 'text/vtt; charset=utf-8' : 'application/x-subrip; charset=utf-8',
  };
}

export const SAMPLE_FILES = createSamples();
