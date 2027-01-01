import test from 'node:test';
import assert from 'node:assert/strict';
import { getTranslatedDownloadUrl, resolveAutoTranslateRequest } from './autoTranslate.ts';

test('resolveAutoTranslateRequest reuses existing Persian tracks directly', () => {
  const sample = resolveAutoTranslateRequest({
    mediaUrl: '/api/sample/mountain-video?quality=1080p',
    subtitleUrl: '/api/subtitle/mountain-video?lang=fa',
    subtitleLang: 'fa',
    filename: 'mountain-timelapse-1080p.mp4',
    isSample: true,
  });
  assert.deepEqual(sample, {
    action: 'use_existing_fa',
    subtitleUrl: '/api/subtitle/mountain-video?lang=fa',
  });

  const externalFa = resolveAutoTranslateRequest({
    mediaUrl: 'https://cdn.example.com/movie.mp4',
    subtitleUrl: 'https://cdn.example.com/movie.fa.srt',
    filename: 'movie.mp4',
  });
  assert.equal(externalFa.action, 'use_existing_fa');
});

test('resolveAutoTranslateRequest prefers translating foreign subtitle tracks over downloading full video', () => {
  const plan = resolveAutoTranslateRequest({
    mediaUrl: 'https://cdn.example.com/film.mp4',
    subtitleUrl: 'https://cdn.example.com/film.en.srt',
    subtitleLang: 'en',
    filename: 'film.mp4',
    style: 'faithful',
  });
  assert.equal(plan.action, 'translate_subtitle');
  if (plan.action === 'translate_subtitle') {
    assert.equal(plan.endpoint, '/api/translate/subtitles');
    assert.equal(plan.body.subtitleUrl, 'https://cdn.example.com/film.en.srt');
    assert.equal(plan.body.style, 'faithful');
  }
});

test('resolveAutoTranslateRequest falls back to 4 GB background job when no subtitle exists', () => {
  const plan = resolveAutoTranslateRequest({
    mediaUrl: 'https://cdn.example.com/clip.mp4',
    filename: 'clip.mp4',
  });
  assert.equal(plan.action, 'translate_media');
  if (plan.action === 'translate_media') {
    assert.equal(plan.endpoint, '/api/translate/jobs/url');
    assert.equal(plan.body.mediaUrl, 'https://cdn.example.com/clip.mp4');
  }

  const none = resolveAutoTranslateRequest({
    mediaUrl: '/api/sample/ambient-wav',
    filename: 'ambient.wav',
    isSample: true,
  });
  assert.deepEqual(none, { action: 'none' });
});

test('getTranslatedDownloadUrl picks matching format metadata', () => {
  const picked = getTranslatedDownloadUrl(
    {
      id: 'abc',
      sourceLanguage: 'English',
      cues: [],
      srtFilename: 'clip.fa.srt',
      vttFilename: 'clip.fa.vtt',
      srtUrl: '/api/subtitle/translated/abc?format=srt',
      vttUrl: '/api/subtitle/translated/abc?format=vtt',
    },
    'vtt'
  );
  assert.equal(picked.filename, 'clip.fa.vtt');
  assert.equal(picked.mimeType, 'text/vtt');
  assert.equal(picked.url, '/api/subtitle/translated/abc?format=vtt');
});
