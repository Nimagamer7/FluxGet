import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContentDisposition,
  isBlockedIpAddress,
  parseContentDispositionFilename,
  sanitizeHeaderFilename,
  validateExternalUrl,
} from './urlGuard.ts';

test('isBlockedIpAddress blocks private, loopback, link-local, metadata, and IPv4-mapped IPv6 addresses', () => {
  assert.equal(isBlockedIpAddress('127.0.0.1'), true);
  assert.equal(isBlockedIpAddress('127.5.6.7'), true);
  assert.equal(isBlockedIpAddress('10.0.0.5'), true);
  assert.equal(isBlockedIpAddress('172.16.0.1'), true);
  assert.equal(isBlockedIpAddress('172.31.255.254'), true);
  assert.equal(isBlockedIpAddress('192.168.1.10'), true);
  assert.equal(isBlockedIpAddress('169.254.169.254'), true);
  assert.equal(isBlockedIpAddress('100.64.0.1'), true);
  assert.equal(isBlockedIpAddress('0.0.0.0'), true);
  assert.equal(isBlockedIpAddress('::1'), true);
  assert.equal(isBlockedIpAddress('::'), true);
  assert.equal(isBlockedIpAddress('fe80::1'), true);
  assert.equal(isBlockedIpAddress('fc00::1'), true);
  assert.equal(isBlockedIpAddress('::ffff:127.0.0.1'), true);
  assert.equal(isBlockedIpAddress('::ffff:169.254.169.254'), true);
  assert.equal(isBlockedIpAddress('::ffff:7f00:1'), true);

  assert.equal(isBlockedIpAddress('1.1.1.1'), false);
  assert.equal(isBlockedIpAddress('8.8.8.8'), false);
  assert.equal(isBlockedIpAddress('93.184.216.34'), false);
  assert.equal(isBlockedIpAddress('172.32.0.1'), false);
});

test('validateExternalUrl blocks localhost, private IPs, credentials, and non-http schemes', async () => {
  assert.equal((await validateExternalUrl('http://localhost:3000/test')).ok, false);
  assert.equal((await validateExternalUrl('http://127.0.0.1/test')).ok, false);
  assert.equal((await validateExternalUrl('http://169.254.169.254/latest/meta-data/')).ok, false);
  assert.equal((await validateExternalUrl('http://192.168.1.1/router')).ok, false);
  assert.equal((await validateExternalUrl('http://user:pass@93.184.216.34/a')).ok, false);
  assert.equal((await validateExternalUrl('file:///etc/passwd')).ok, false);
  assert.equal((await validateExternalUrl('ftp://93.184.216.34/a')).ok, false);
  assert.equal((await validateExternalUrl('https://93.184.216.34/file.zip')).ok, true);
});

test('Content-Disposition helpers safely parse and serialize filenames', () => {
  assert.equal(
    parseContentDispositionFilename("attachment; filename*=UTF-8''my%20report.pdf"),
    'my report.pdf'
  );
  assert.equal(
    parseContentDispositionFilename('attachment; filename="archive.zip"'),
    'archive.zip'
  );
  assert.equal(sanitizeHeaderFilename('..\\evil\r\nname.txt'), 'evil__name.txt');
  const header = buildContentDisposition('گزارش فایل.pdf');
  assert.ok(header.includes("filename*=UTF-8''"));
  assert.ok(!header.includes('\r'));
  assert.ok(!header.includes('\n'));
});
