import test from 'node:test';
import assert from 'node:assert/strict';
import { extractMediaLinksFromHtml, extractPageTitle } from './linkSniffer.ts';

test('extractPageTitle parses and decodes HTML titles cleanly', () => {
  assert.equal(
    extractPageTitle('<html><head><title>Open &amp; Free Media   Hub</title></head></html>'),
    'Open & Free Media Hub'
  );
  assert.equal(extractPageTitle('<html><body>No title</body></html>'), '');
});

test('extractMediaLinksFromHtml extracts direct media, resolves relative URLs, deduplicates, and ignores unsafe schemes', () => {
  const html = `
    <html>
      <head><title>Demo Page</title></head>
      <body>
        <script>var fake = "https://cdn.example.com/hidden-script.mp4";</script>
        <video src="/videos/intro.mp4"></video>
        <video><source src="https://cdn.example.com/trailer-1080p.webm?v=1" /></video>
        <audio src="audio/theme.mp3"></audio>
        <a href="https://example.com/files/archive.zip">ZIP</a>
        <a href="https://example.com/files/archive.zip">Duplicate ZIP</a>
        <a href="docs/manual.pdf">PDF</a>
        <a href="https://example.com/about">HTML Page (skip)</a>
        <a href="javascript:alert(1)">Unsafe JS</a>
        <a href="http://localhost:3000/secret.zip">Localhost (skip)</a>
        <a href="https://user:pass@example.com/private.zip">Credentials (skip)</a>
        <img src="images/poster.webp" alt="Poster" />
        <img src="data:image/png;base64,AAAA" alt="Data URI (skip)" />
      </body>
    </html>
  `;

  const items = extractMediaLinksFromHtml(html, 'https://example.com/portal/index.html');
  assert.equal(items.length, 6);

  assert.equal(items[0].url, 'https://example.com/videos/intro.mp4');
  assert.equal(items[0].category, 'video');
  assert.equal(items[0].filename, 'intro.mp4');

  assert.equal(items[1].url, 'https://cdn.example.com/trailer-1080p.webm?v=1');
  assert.equal(items[1].category, 'video');

  assert.equal(items[2].url, 'https://example.com/portal/audio/theme.mp3');
  assert.equal(items[2].category, 'audio');

  assert.equal(items[3].url, 'https://example.com/files/archive.zip');
  assert.equal(items[3].category, 'archive');

  assert.equal(items[4].url, 'https://example.com/portal/docs/manual.pdf');
  assert.equal(items[4].category, 'document');

  assert.equal(items[5].url, 'https://example.com/portal/images/poster.webp');
  assert.equal(items[5].category, 'image');
});

test('extractMediaLinksFromHtml detects HTML5 <track> Persian subtitles and .srt/.vtt links', () => {
  const html = `
    <html>
      <body>
        <video src="https://example.com/film.mp4">
          <track kind="subtitles" src="/subs/film.fa.vtt" srclang="fa" label="Persian" />
        </video>
        <a href="/subs/film-backup.fa.srt">Download Persian SRT</a>
      </body>
    </html>
  `;
  const items = extractMediaLinksFromHtml(html, 'https://example.com/watch');
  assert.equal(items.length, 3);
  assert.equal(items[0].category, 'video');
  assert.equal(items[1].sourceTag, 'subtitle');
  assert.equal(items[1].subtitleLang, 'fa');
  assert.equal(items[1].subtitleLabel, 'Persian');
  assert.equal(items[2].sourceTag, 'subtitle');
  assert.equal(items[2].subtitleLang, 'fa');
  assert.equal(items[2].filename, 'film-backup.fa.srt');
});
