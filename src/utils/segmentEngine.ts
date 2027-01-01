import type { QueueSchedule, SegmentState } from '../types';

export const MIN_SEGMENT_BYTES = 64 * 1024; // 64 KB minimum per connection
export const MAX_CONNECTIONS = 32;

export const DEFAULT_SCHEDULE: QueueSchedule = {
  enabled: false,
  startTime: '02:00',
  stopEnabled: false,
  stopTime: '07:00',
  days: [0, 1, 2, 3, 4, 5, 6],
};

/**
 * Splits a known byte total into contiguous, non-overlapping HTTP Range segments.
 * Caps connection count between 1 and 32 and avoids tiny segments below MIN_SEGMENT_BYTES.
 */
export function createSegments(
  totalBytes: number,
  desiredConnections: number,
  minSegmentBytes = MIN_SEGMENT_BYTES
): SegmentState[] {
  if (!Number.isFinite(totalBytes) || totalBytes <= 0) {
    return [];
  }

  const clampedDesired = Math.max(1, Math.min(MAX_CONNECTIONS, Math.round(desiredConnections) || 1));
  const maxBySize = Math.max(1, Math.floor(totalBytes / Math.max(1, minSegmentBytes)));
  const count = Math.max(1, Math.min(clampedDesired, maxBySize));

  const baseSize = Math.floor(totalBytes / count);
  const remainder = totalBytes % count;

  const segments: SegmentState[] = [];
  let cursor = 0;

  for (let i = 0; i < count; i += 1) {
    const segLen = baseSize + (i < remainder ? 1 : 0);
    const start = cursor;
    const end = cursor + segLen - 1;
    segments.push({
      index: i,
      start,
      end,
      downloaded: 0,
      status: 'pending',
    });
    cursor = end + 1;
  }

  return segments;
}

export function getSegmentLength(segment: SegmentState): number {
  return Math.max(0, segment.end - segment.start + 1);
}

export function getSegmentProgress(segment: SegmentState): number {
  const len = getSegmentLength(segment);
  if (len <= 0) return 0;
  return Math.max(0, Math.min(100, (segment.downloaded / len) * 100));
}

export function sumSegmentsDownloaded(segments: SegmentState[]): number {
  let total = 0;
  for (const seg of segments) {
    total += Math.max(0, seg.downloaded);
  }
  return total;
}

export function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Checks whether the current local date/time matches the queue scheduler trigger.
 */
export function evaluateScheduleTrigger(
  schedule: QueueSchedule,
  now: Date
): 'start' | 'stop' | null {
  if (!schedule.enabled) return null;
  if (!schedule.days.includes(now.getDay())) return null;
  const current = formatTimeHHMM(now);
  if (schedule.startTime === current) return 'start';
  if (schedule.stopEnabled && schedule.stopTime === current) return 'stop';
  return null;
}

export function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export async function computeSha256Hex(data: ArrayBuffer | Blob): Promise<string> {
  const buf = data instanceof Blob ? await data.arrayBuffer() : data;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buf);
  return bufferToHex(digest);
}
