import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSha256Hex,
  createSegments,
  evaluateScheduleTrigger,
  getSegmentLength,
  sumSegmentsDownloaded,
} from './segmentEngine';

test('createSegments splits files into contiguous non-overlapping ranges up to 32 connections', () => {
  const total = 5 * 1024 * 1024;
  const segs = createSegments(total, 8);
  assert.equal(segs.length, 8);
  assert.equal(segs[0].start, 0);
  assert.equal(segs[segs.length - 1].end, total - 1);

  let covered = 0;
  for (let i = 0; i < segs.length; i += 1) {
    if (i > 0) {
      assert.equal(segs[i].start, segs[i - 1].end + 1);
    }
    covered += getSegmentLength(segs[i]);
  }
  assert.equal(covered, total);

  // Small file caps below desired connection count based on 64 KB min segment
  const small = createSegments(150 * 1024, 16);
  assert.equal(small.length, 2);

  // Extremely large connection request caps at 32
  const capped = createSegments(100 * 1024 * 1024, 99);
  assert.equal(capped.length, 32);

  assert.equal(createSegments(0, 8).length, 0);
});

test('sumSegmentsDownloaded totals progress across all segments', () => {
  const segs = createSegments(1024 * 1024, 4);
  segs[0].downloaded = 1000;
  segs[2].downloaded = 2500;
  assert.equal(sumSegmentsDownloaded(segs), 3500);
});

test('evaluateScheduleTrigger matches configured days and HH:MM clock times', () => {
  const sched = {
    enabled: true,
    startTime: '02:30',
    stopEnabled: true,
    stopTime: '06:45',
    days: [1, 3, 5], // Mon, Wed, Fri
  };

  // Monday 02:30 -> start
  assert.equal(evaluateScheduleTrigger(sched, new Date(2026, 0, 5, 2, 30)), 'start');
  // Monday 06:45 -> stop
  assert.equal(evaluateScheduleTrigger(sched, new Date(2026, 0, 5, 6, 45)), 'stop');
  // Tuesday 02:30 -> null (day excluded)
  assert.equal(evaluateScheduleTrigger(sched, new Date(2026, 0, 6, 2, 30)), null);
  // Monday 03:00 -> null
  assert.equal(evaluateScheduleTrigger(sched, new Date(2026, 0, 5, 3, 0)), null);
  // Disabled -> null
  assert.equal(evaluateScheduleTrigger({ ...sched, enabled: false }, new Date(2026, 0, 5, 2, 30)), null);
});

test('computeSha256Hex returns exact standard SHA-256 digest', async () => {
  const encoded = new TextEncoder().encode('fluxget');
  const hash = await computeSha256Hex(encoded.buffer);
  assert.equal(hash.length, 64);
  assert.match(hash, /^[0-9a-f]{64}$/);
  // Deterministic check for empty buffer (known NIST SHA-256 vector)
  const emptyHash = await computeSha256Hex(new ArrayBuffer(0));
  assert.equal(emptyHash, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
});
