import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeJobProgressPercent,
  selectPreferredSubtitleStream,
  shiftAndReindexCues,
} from './subtitleMerge.ts';

test('selectPreferredSubtitleStream skips bitmap tracks and prefers Persian then English', () => {
  const resultFa = selectPreferredSubtitleStream([
    { index: 2, codecName: 'hdmv_pgs_subtitle', language: 'fa' },
    { index: 3, codecName: 'subrip', language: 'eng' },
    { index: 4, codecName: 'ass', language: 'per', title: 'Persian' },
  ]);
  assert.equal(resultFa?.stream.index, 4);
  assert.equal(resultFa?.alreadyPersian, true);

  const resultEn = selectPreferredSubtitleStream([
    { index: 2, codecName: 'dvd_subtitle', language: 'en' },
    { index: 3, codecName: 'subrip', language: 'jpn' },
    { index: 4, codecName: 'webvtt', language: 'eng' },
  ]);
  assert.equal(resultEn?.stream.index, 4);
  assert.equal(resultEn?.alreadyPersian, false);

  assert.equal(
    selectPreferredSubtitleStream([{ index: 2, codecName: 'hdmv_pgs_subtitle', language: 'eng' }]),
    null
  );
});

test('shiftAndReindexCues offsets multi-chunk timestamps, sorts, deduplicates, and re-indexes', () => {
  const merged = shiftAndReindexCues([
    {
      offsetSec: 0,
      cues: [
        { index: 1, startSec: 1.5, endSec: 4.0, sourceText: 'Hello', text: 'سلام' },
        { index: 2, startSec: 299.0, endSec: 300.5, sourceText: 'Wait', text: 'صبر کن' },
      ],
    },
    {
      offsetSec: 300,
      cues: [
        { index: 1, startSec: 0.2, endSec: 2.0, sourceText: 'Let us go', text: 'بریم' },
        { index: 2, startSec: 5.0, endSec: 8.5, sourceText: 'Right now', text: 'همین الان' },
      ],
    },
  ]);

  assert.equal(merged.length, 4);
  assert.deepEqual(
    merged.map((c) => c.index),
    [1, 2, 3, 4]
  );
  assert.equal(merged[2].startSec, 300.2);
  assert.equal(merged[3].endSec, 308.5);
});

test('computeJobProgressPercent scales smoothly across all phases', () => {
  assert.equal(computeJobProgressPercent('downloading', 50, 100), 13);
  assert.equal(computeJobProgressPercent('probing', 0, 0), 28);
  assert.equal(computeJobProgressPercent('translating', 5, 10), 72);
  assert.equal(computeJobProgressPercent('completed', 10, 10), 100);
  assert.equal(computeJobProgressPercent('cancelled', 3, 10), 0);
});
