import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleTorrentBytes,
  parseMagnetUri,
  parseTorrentBytes,
  sumSelectedTorrentBytes,
} from './torrentParser';

test('parseMagnetUri parses hex and base32 info hashes, display names, trackers, and web seeds', () => {
  const hexHash = '0123456789abcdef0123456789abcdef01234567';
  const uri = `magnet:?xt=urn:btih:${hexHash}&dn=Open%20Linux%20ISO&tr=https%3A%2F%2Ftracker.example.org%2Fannounce&tr=udp%3A%2F%2Ftracker.example.net%3A6969&ws=https%3A%2F%2Fcdn.example.org%2Fiso.iso&xl=1048576`;

  const res = parseMagnetUri(uri);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.meta.infoHash, hexHash);
  assert.equal(res.meta.name, 'Open Linux ISO');
  assert.equal(res.meta.trackers.length, 2);
  assert.equal(res.meta.webSeedUrl, 'https://cdn.example.org/iso.iso');
  assert.equal(res.meta.totalBytes, 1048576);
  assert.equal(res.meta.isMagnet, true);

  // Base32 btih test
  const b32 = 'magnet:?xt=urn:btih:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA&dn=Sample';
  const resB32 = parseMagnetUri(b32);
  assert.equal(resB32.ok, true);
  if (resB32.ok) {
    assert.equal(resB32.meta.infoHash, '0'.repeat(40));
  }

  // Rejects invalid magnet
  assert.equal(parseMagnetUri('https://example.com/file.zip').ok, false);
  assert.equal(parseMagnetUri('magnet:?dn=NoHash').ok, false);
});

test('parseTorrentBytes decodes a real multi-file Bencoded .torrent and computes SHA-1 infoHash', async () => {
  const bytes = buildSampleTorrentBytes();
  const parsed = await parseTorrentBytes(bytes);

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.equal(parsed.meta.name, 'fluxget-open-starter-pack');
  assert.equal(parsed.meta.infoHash.length, 40);
  assert.match(parsed.meta.infoHash, /^[0-9a-f]{40}$/);
  assert.equal(parsed.meta.files.length, 5);
  assert.equal(parsed.meta.files[0].path, 'docs/fluxget-manual.pdf');
  assert.equal(parsed.meta.pieceLength, 262144);
  assert.equal(parsed.meta.trackers.length, 2);

  // Selective sum
  const toggled = parsed.meta.files.map((f, idx) => ({ ...f, selected: idx === 0 || idx === 4 }));
  assert.equal(
    sumSelectedTorrentBytes(toggled),
    parsed.meta.files[0].length + parsed.meta.files[4].length
  );

  // Malformed bytes rejected safely
  const bad = await parseTorrentBytes(new TextEncoder().encode('not-bencode'));
  assert.equal(bad.ok, false);
});
