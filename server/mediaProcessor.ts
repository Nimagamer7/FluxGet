import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { ProbeSubtitleStream } from '../src/utils/subtitleMerge.ts';

export interface MediaProbeInfo {
  durationSec: number;
  hasAudio: boolean;
  subtitleStreams: ProbeSubtitleStream[];
}

function assertInsideDir(targetPath: string, baseDir: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Invalid temporary file path outside job directory.');
  }
  return resolvedTarget;
}

function runBinary(
  binary: 'ffmpeg' | 'ffprobe',
  args: string[],
  signal?: AbortSignal,
  onStderr?: (line: string) => void
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Cancelled', 'AbortError'));
      return;
    }

    const child = spawn(binary, args, {
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    const onAbort = () => {
      try {
        child.kill('SIGKILL');
      } catch {
        // Process already exited
      }
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < 4 * 1024 * 1024) {
        stdout += chunk.toString('utf8');
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      if (stderr.length < 256 * 1024) {
        stderr += text;
      }
      if (onStderr) {
        onStderr(text);
      }
    });

    child.on('error', (err) => {
      signal?.removeEventListener('abort', onAbort);
      reject(err);
    });

    child.on('close', (code) => {
      signal?.removeEventListener('abort', onAbort);
      if (signal?.aborted) {
        reject(new DOMException('Cancelled', 'AbortError'));
        return;
      }
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`${binary} exited with code ${code}: ${stderr.slice(-300)}`));
      }
    });
  });
}

export async function probeMediaFile(
  mediaPath: string,
  jobDir: string,
  signal?: AbortSignal
): Promise<MediaProbeInfo> {
  const safePath = assertInsideDir(mediaPath, jobDir);
  const { stdout } = await runBinary(
    'ffprobe',
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', safePath],
    signal
  );

  let parsed: {
    format?: { duration?: string };
    streams?: Array<{
      index?: number;
      codec_type?: string;
      codec_name?: string;
      tags?: { language?: string; title?: string };
    }>;
  };
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error('Could not read media container metadata.');
  }

  const rawDuration = Number.parseFloat(parsed.format?.duration || '0');
  const durationSec = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 0;
  const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
  const hasAudio = streams.some((s) => s.codec_type === 'audio');
  const subtitleStreams: ProbeSubtitleStream[] = streams
    .filter((s) => s.codec_type === 'subtitle' && typeof s.index === 'number' && s.codec_name)
    .map((s) => ({
      index: s.index as number,
      codecName: String(s.codec_name),
      language: s.tags?.language ? String(s.tags.language) : undefined,
      title: s.tags?.title ? String(s.tags.title) : undefined,
    }));

  return { durationSec, hasAudio, subtitleStreams };
}

export async function extractEmbeddedSubtitleSrt(
  mediaPath: string,
  streamIndex: number,
  jobDir: string,
  signal?: AbortSignal
): Promise<string> {
  const safeMedia = assertInsideDir(mediaPath, jobDir);
  const outPath = assertInsideDir(path.join(jobDir, 'embedded.srt'), jobDir);

  await runBinary(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      safeMedia,
      '-map',
      `0:${streamIndex}`,
      '-c:s',
      'srt',
      outPath,
    ],
    signal
  );

  return fs.promises.readFile(outPath, 'utf8');
}

export async function extractAudioChunksMp3(params: {
  mediaPath: string;
  jobDir: string;
  chunkDurationSec: number;
  durationSec: number;
  signal?: AbortSignal;
  onProgress?: (percentRatio: number) => void;
}): Promise<string[]> {
  const safeMedia = assertInsideDir(params.mediaPath, params.jobDir);
  const chunksDir = assertInsideDir(path.join(params.jobDir, 'chunks'), params.jobDir);
  await fs.promises.mkdir(chunksDir, { recursive: true });
  const pattern = assertInsideDir(path.join(chunksDir, 'chunk_%04d.mp3'), params.jobDir);

  await runBinary(
    'ffmpeg',
    [
      '-y',
      '-i',
      safeMedia,
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '32k',
      '-f',
      'segment',
      '-segment_time',
      String(params.chunkDurationSec),
      '-reset_timestamps',
      '1',
      pattern,
    ],
    params.signal,
    (stderrLine) => {
      if (!params.onProgress || params.durationSec <= 0) return;
      const match = stderrLine.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
      if (match) {
        const secs =
          Number.parseInt(match[1], 10) * 3600 +
          Number.parseInt(match[2], 10) * 60 +
          Number.parseInt(match[3], 10);
        params.onProgress(Math.min(1, secs / params.durationSec));
      }
    }
  );

  const entries = await fs.promises.readdir(chunksDir);
  return entries
    .filter((name) => /^chunk_\d{4}\.mp3$/.test(name))
    .sort()
    .map((name) => assertInsideDir(path.join(chunksDir, name), params.jobDir));
}
