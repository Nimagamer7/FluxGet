import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BROWSER_HOME_URL,
  BROWSER_LIBRARY_URL,
  BROWSER_MEDIA_URL,
  getBuiltinResourcesForUrl,
  isBuiltinBrowserUrl,
  normalizeBrowserAddress,
} from './browserPages';

test('normalizeBrowserAddress accepts internal fluxget:// and legacy bargir:// pages, bare domains, and public http/https URLs', () => {
  assert.deepEqual(normalizeBrowserAddress('fluxget://home'), { ok: true, url: BROWSER_HOME_URL });
  assert.deepEqual(normalizeBrowserAddress('bargir://home'), { ok: true, url: BROWSER_HOME_URL });
  assert.deepEqual(normalizeBrowserAddress('BARGIR://MEDIA'), { ok: true, url: BROWSER_MEDIA_URL });
  assert.deepEqual(normalizeBrowserAddress('example.com/files'), {
    ok: true,
    url: 'https://example.com/files',
  });
  assert.deepEqual(normalizeBrowserAddress('http://example.com/page'), {
    ok: true,
    url: 'http://example.com/page',
  });

  assert.equal(normalizeBrowserAddress('').ok, false);
  assert.equal(normalizeBrowserAddress('javascript:alert(1)').ok, false);
  assert.equal(normalizeBrowserAddress('ftp://example.com').ok, false);
  assert.equal(normalizeBrowserAddress('https://user:pass@example.com').ok, false);
  assert.equal(normalizeBrowserAddress('not a url').ok, false);
});

test('isBuiltinBrowserUrl and getBuiltinResourcesForUrl return expected demo portal assets', () => {
  assert.equal(isBuiltinBrowserUrl(BROWSER_HOME_URL), true);
  assert.equal(isBuiltinBrowserUrl(BROWSER_MEDIA_URL), true);
  assert.equal(isBuiltinBrowserUrl(BROWSER_LIBRARY_URL), true);
  assert.equal(isBuiltinBrowserUrl('https://example.com'), false);

  const media = getBuiltinResourcesForUrl(BROWSER_MEDIA_URL);
  assert.equal(media.length, 3);
  assert.equal(media.some((m) => m.category === 'video'), true);
  assert.equal(media.some((m) => m.category === 'audio'), true);

  const library = getBuiltinResourcesForUrl(BROWSER_LIBRARY_URL);
  assert.equal(library.length, 3);
  assert.equal(library.some((m) => m.category === 'archive'), true);
  assert.equal(library.some((m) => m.category === 'document'), true);
});
