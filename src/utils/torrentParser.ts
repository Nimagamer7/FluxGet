import type { TorrentFileEntry, TorrentMetadata } from '../types';
import { bufferToHex } from './segmentEngine';

const MAX_BENCODE_DEPTH = 16;
const MAX_TORRENT_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
const TEXT_DECODER = new TextDecoder('utf-8', { fatal: false });
const TEXT_ENCODER = new TextEncoder();

type BencodeValue =
  | number
  | Uint8Array
  | BencodeValue[]
  | { [key: string]: BencodeValue };

interface DecodeContext {
  bytes: Uint8Array;
  pos: number;
  infoStart: number;
  infoEnd: number;
}

function readIntUntil(ctx: DecodeContext, terminatorByte: number): number {
  const start = ctx.pos;
  while (ctx.pos < ctx.bytes.length && ctx.bytes[ctx.pos] !== terminatorByte) {
    ctx.pos += 1;
  }
  if (ctx.pos >= ctx.bytes.length) {
    throw new Error('Malformed bencode integer or string length');
  }
  const numStr = TEXT_DECODER.decode(ctx.bytes.subarray(start, ctx.pos));
  if (!/^-?\d+$/.test(numStr)) {
    throw new Error(`Invalid numeric token: ${numStr}`);
  }
  ctx.pos += 1; // Consume terminator
  return Number.parseInt(numStr, 10);
}

function decodeValue(ctx: DecodeContext, depth: number): BencodeValue {
  if (depth > MAX_BENCODE_DEPTH) {
    throw new Error('Torrent nesting depth exceeded safety limit');
  }
  if (ctx.pos >= ctx.bytes.length) {
    throw new Error('Unexpected end of bencode data');
  }

  const ch = ctx.bytes[ctx.pos];

  // Integer: i<number>e
  if (ch === 0x69 /* 'i' */) {
    ctx.pos += 1;
    return readIntUntil(ctx, 0x65 /* 'e' */);
  }

  // List: l<items>e
  if (ch === 0x6c /* 'l' */) {
    ctx.pos += 1;
    const list: BencodeValue[] = [];
    while (ctx.pos < ctx.bytes.length && ctx.bytes[ctx.pos] !== 0x65 /* 'e' */) {
      list.push(decodeValue(ctx, depth + 1));
    }
    if (ctx.pos >= ctx.bytes.length) {
      throw new Error('Unterminated bencode list');
    }
    ctx.pos += 1;
    return list;
  }

  // Dictionary: d<key><val>...e
  if (ch === 0x64 /* 'd' */) {
    ctx.pos += 1;
    const dict: Record<string, BencodeValue> = Object.create(null);
    while (ctx.pos < ctx.bytes.length && ctx.bytes[ctx.pos] !== 0x65 /* 'e' */) {
      const keyBytes = decodeByteString(ctx);
      const key = TEXT_DECODER.decode(keyBytes);
      const valStart = ctx.pos;
      const val = decodeValue(ctx, depth + 1);
      if (depth === 0 && key === 'info') {
        ctx.infoStart = valStart;
        ctx.infoEnd = ctx.pos;
      }
      if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
        dict[key] = val;
      }
    }
    if (ctx.pos >= ctx.bytes.length) {
      throw new Error('Unterminated bencode dictionary');
    }
    ctx.pos += 1;
    return dict;
  }

  // Byte string: <len>:<bytes>
  if (ch >= 0x30 && ch <= 0x39) {
    return decodeByteString(ctx);
  }

  throw new Error(`Unexpected bencode byte 0x${ch.toString(16)} at offset ${ctx.pos}`);
}

function decodeByteString(ctx: DecodeContext): Uint8Array {
  const len = readIntUntil(ctx, 0x3a /* ':' */);
  if (len < 0 || ctx.pos + len > ctx.bytes.length) {
    throw new Error('Invalid bencode byte string length');
  }
  const slice = ctx.bytes.subarray(ctx.pos, ctx.pos + len);
  ctx.pos += len;
  return slice;
}

function isDict(val: BencodeValue | undefined): val is Record<string, BencodeValue> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Uint8Array);
}

function asString(val: BencodeValue | undefined): string {
  if (val instanceof Uint8Array) {
    return TEXT_DECODER.decode(val);
  }
  return '';
}

function base32ToHex(b32: string): string | null {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = b32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  if (cleaned.length !== 32) return null;
  let bits = '';
  for (const ch of cleaned) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) return null;
    bits += idx.toString(2).padStart(5, '0');
  }
  let hex = '';
  for (let i = 0; i + 4 <= 160; i += 4) {
    hex += Number.parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex;
}

/**
 * Parses a magnet:?xt=urn:btih:... URI into structured metadata.
 */
export function parseMagnetUri(rawUri: string): { ok: true; meta: TorrentMetadata } | { ok: false; error: string } {
  const trimmed = rawUri.trim();
  if (!/^magnet:\?/i.test(trimmed)) {
    return { ok: false, error: 'Invalid magnet URI prefix.' };
  }

  let params: URLSearchParams;
  try {
    const parsed = new URL(trimmed);
    params = parsed.searchParams;
  } catch {
    return { ok: false, error: 'Malformed magnet URI.' };
  }

  const xtValues = params.getAll('xt');
  let infoHash = '';
  for (const xt of xtValues) {
    const match = xt.match(/^urn:btih:([a-fA-F0-9]{40}|[A-Za-z2-7]{32})$/i);
    if (match?.[1]) {
      infoHash =
        match[1].length === 40
          ? match[1].toLowerCase()
          : (base32ToHex(match[1]) ?? '');
      if (infoHash) break;
    }
  }

  if (!infoHash) {
    return { ok: false, error: 'Magnet link is missing a valid SHA-1 info hash (btih).' };
  }

  const name = params.get('dn')?.trim() || `torrent-${infoHash.slice(0, 8)}`;
  const trackers = Array.from(
    new Set(
      params
        .getAll('tr')
        .map((t) => t.trim())
        .filter((t) => /^(https?|udp):\/\//i.test(t))
    )
  ).slice(0, 20);

  const webSeeds = [...params.getAll('ws'), ...params.getAll('as'), ...params.getAll('xs')];
  const webSeedUrl = webSeeds.find((candidate) => /^https?:\/\//i.test(candidate.trim()))?.trim();

  const totalBytes = Number.parseInt(params.get('xl') || '0', 10) || 0;

  return {
    ok: true,
    meta: {
      name,
      infoHash,
      totalBytes,
      pieceLength: 0,
      trackers,
      files: [{ path: name, length: totalBytes, selected: true }],
      isMagnet: true,
      magnetUri: trimmed,
      webSeedUrl,
    },
  };
}

/**
 * Parses a real .torrent binary (Bencode format) and computes its genuine SHA-1 info hash.
 */
export async function parseTorrentBytes(
  rawBytes: Uint8Array
): Promise<{ ok: true; meta: TorrentMetadata } | { ok: false; error: string }> {
  if (rawBytes.byteLength === 0) {
    return { ok: false, error: 'Torrent file is empty.' };
  }
  if (rawBytes.byteLength > MAX_TORRENT_BYTES) {
    return { ok: false, error: 'Torrent file exceeds the 5 MB limit.' };
  }

  try {
    const ctx: DecodeContext = { bytes: rawBytes, pos: 0, infoStart: -1, infoEnd: -1 };
    const root = decodeValue(ctx, 0);
    if (!isDict(root)) {
      return { ok: false, error: 'Torrent root must be a bencoded dictionary.' };
    }
    const info = root.info;
    if (!isDict(info) || ctx.infoStart < 0 || ctx.infoEnd <= ctx.infoStart) {
      return { ok: false, error: 'Torrent is missing its info dictionary.' };
    }

    const infoSlice = rawBytes.subarray(ctx.infoStart, ctx.infoEnd);
    const infoCopy = new Uint8Array(infoSlice.byteLength);
    infoCopy.set(infoSlice);
    const infoHashBuf = await globalThis.crypto.subtle.digest('SHA-1', infoCopy.buffer);
    const infoHash = bufferToHex(infoHashBuf);

    const name = asString(info.name) || `torrent-${infoHash.slice(0, 8)}`;
    const pieceLength = typeof info['piece length'] === 'number' ? info['piece length'] : 0;

    const trackerSet = new Set<string>();
    const mainAnnounce = asString(root.announce);
    if (mainAnnounce) trackerSet.add(mainAnnounce);
    if (Array.isArray(root['announce-list'])) {
      for (const tier of root['announce-list']) {
        if (Array.isArray(tier)) {
          for (const t of tier) {
            const url = asString(t);
            if (url) trackerSet.add(url);
          }
        }
      }
    }

    const files: TorrentFileEntry[] = [];
    let totalBytes = 0;

    if (Array.isArray(info.files)) {
      for (const entry of info.files) {
        if (!isDict(entry)) continue;
        const length = typeof entry.length === 'number' && entry.length >= 0 ? entry.length : 0;
        const pathParts = Array.isArray(entry.path)
          ? entry.path.map((p) => asString(p)).filter(Boolean)
          : [];
        const filePath = pathParts.join('/') || 'file';
        files.push({ path: filePath, length, selected: true });
        totalBytes += length;
      }
    } else if (typeof info.length === 'number' && info.length >= 0) {
      files.push({ path: name, length: info.length, selected: true });
      totalBytes = info.length;
    }

    if (files.length === 0) {
      return { ok: false, error: 'Torrent contains no file entries.' };
    }

    return {
      ok: true,
      meta: {
        name,
        infoHash,
        totalBytes,
        pieceLength,
        trackers: Array.from(trackerSet).slice(0, 20),
        files,
        isMagnet: false,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse torrent metadata.',
    };
  }
}

function encodeBencodeString(str: string): string {
  const byteLen = TEXT_ENCODER.encode(str).byteLength;
  return `${byteLen}:${str}`;
}

/**
 * Generates a real, valid multi-file Bencoded .torrent binary for interactive testing
 * of selective file picking without needing an external .torrent file.
 */
export function buildSampleTorrentBytes(): Uint8Array {
  const files = [
    { path: ['docs', 'fluxget-manual.pdf'], length: 2 * 1024 * 1024 + 420 * 1024 },
    { path: ['media', 'overview-1080p.mp4'], length: 148 * 1024 * 1024 },
    { path: ['media', 'overview-720p.mp4'], length: 82 * 1024 * 1024 },
    { path: ['assets', 'icon-pack.zip'], length: 18 * 1024 * 1024 + 512 * 1024 },
    { path: ['README.txt'], length: 14 * 1024 },
  ];

  const encodedFiles = files
    .map(
      (f) =>
        `d6:lengthi${f.length}e4:pathl${f.path.map(encodeBencodeString).join('')}ee`
    )
    .join('');

  const bencoded =
    `d8:announce${encodeBencodeString('https://tracker.open-example.org/announce')}` +
    `13:announce-listll${encodeBencodeString('https://tracker.open-example.org/announce')}el${encodeBencodeString('udp://tracker.example.net:6969/announce')}ee` +
    `4:infod5:filesl${encodedFiles}e4:name${encodeBencodeString('fluxget-open-starter-pack')}12:piece lengthi262144e6:pieces20:01234567890123456789ee`;

  return TEXT_ENCODER.encode(bencoded);
}

export function sumSelectedTorrentBytes(files: TorrentFileEntry[]): number {
  return files.reduce((sum, f) => (f.selected ? sum + f.length : sum), 0);
}
