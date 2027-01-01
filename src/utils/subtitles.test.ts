import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleSubtitleUrl,
  buildSrtContent,
  buildSubtitleFilename,
  buildTranslatedSubtitleUrl,
  buildVttContent,
  formatPlaybackTime,
  formatTimestampSrt,
  formatTimestampVtt,
  getActiveSubtitleCue,
  parseSubtitleCues,
  parseWebVttCues,
} from './subtitles.ts';

test('formatTimestampSrt and formatTimestampVtt format timestamps accurately', () => {
  assert.equal(formatTimestampSrt(0), '00:00:00,000');
  assert.equal(formatTimestampSrt(65.345), '00:01:05,345');
  assert.equal(formatTimestampVtt(3661.2), '01:01:01.200');
});

test('buildSrtContent and buildVttContent generate valid UTF-8 Persian subtitle files and parse back cleanly', () => {
  const cues = [
    { index: 1, startSec: 0, endSec: 3.5, text: 'سپیده‌دم بر فراز قله‌های البرز' },
    { index: 2, startSec: 4, endSec: 7.5, text: 'نور طلایی آرام آرام بر دره می‌تابد' },
  ];

  const srt = buildSrtContent(cues);
  assert.match(srt, /1\n00:00:00,000 --> 00:00:03,500\nسپیده‌دم بر فراز قله‌های البرز/);
  assert.match(srt, /2\n00:00:04,000 --> 00:00:07,500\n/);

  const vtt = buildVttContent(cues);
  assert.ok(vtt.startsWith('WEBVTT\n\n'));
  const parsed = parseWebVttCues(vtt);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].text, 'سپیده‌دم بر فراز قله‌های البرز');
  assert.equal(parsed[1].startSec, 4);

  assert.equal(getActiveSubtitleCue(parsed, 1.2)?.index, 1);
  assert.equal(getActiveSubtitleCue(parsed, 3.7), null);
  assert.equal(getActiveSubtitleCue(parsed, 5.0)?.index, 2);
});

test('buildSubtitleFilename and buildSampleSubtitleUrl normalize extensions cleanly', () => {
  assert.equal(
    buildSubtitleFilename('mountain-timelapse-1080p.mp4', 'fa', 'srt'),
    'mountain-timelapse-1080p.fa.srt'
  );
  assert.equal(
    buildSubtitleFilename('persian-architecture-720p.mp4', 'fa', 'vtt'),
    'persian-architecture-720p.fa.vtt'
  );
  assert.equal(
    buildSampleSubtitleUrl('mountain-video', 'vtt'),
    '/api/subtitle/mountain-video?lang=fa&format=vtt'
  );
  assert.equal(formatPlaybackTime(75), '01:15');
});

test('parseSubtitleCues handles UTF-8 BOM, Windows CRLF SRT, and multi-line cues accurately', () => {
  const rawSrt =
    '\uFEFF1\r\n00:00:01,250 --> 00:00:04,500\r\nHello world!\r\nSecond line.\r\n\r\n2\r\n00:00:05,000 --> 00:00:08,100\r\nこんにちは\r\n';
  const cues = parseSubtitleCues(rawSrt);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].startSec, 1.25);
  assert.equal(cues[0].endSec, 4.5);
  assert.equal(cues[0].text, 'Hello world!\nSecond line.');
  assert.equal(cues[1].text, 'こんにちは');
  assert.equal(
    buildTranslatedSubtitleUrl('abc123', 'vtt'),
    '/api/subtitle/translated/abc123?format=vtt'
  );
});
