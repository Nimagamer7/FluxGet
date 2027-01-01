import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  'ip6-localhost',
  'ip6-loopback',
]);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 127) return true; // Loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local / Metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // Private 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // Private 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // Multicast & Reserved
  return false;
}

function isPrivateIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().split('%')[0];
  if (ip === '::' || ip === '::1' || ip === '0:0:0:0:0:0:0:1' || ip === '0:0:0:0:0:0:0:0') {
    return true;
  }
  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice('::ffff:'.length);
    if (net.isIPv4(tail)) {
      return isPrivateIpv4(tail);
    }
    // Hex form ::ffff:7f00:1
    const hexParts = tail.split(':');
    if (hexParts.length === 2) {
      const hi = Number.parseInt(hexParts[0], 16);
      const lo = Number.parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateIpv4(ipv4);
      }
    }
    return true;
  }
  // Unique Local fc00::/7
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true;
  // Link-local fe80::/10
  if (/^fe[89ab]/i.test(ip)) return true;
  // Multicast ff00::/8
  if (ip.startsWith('ff')) return true;
  return false;
}

export function isBlockedIpAddress(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) return isPrivateIpv6(ip);
  return true;
}

export async function validateExternalUrl(rawUrl: string): Promise<{ ok: true; url: URL } | { ok: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'ساختار آدرس اینترنتی معتبر نیست.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'فقط پروتکل‌های http و https مجاز هستند.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'استفاده از اطلاعات ورود داخل آدرس مجاز نیست.' };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return { ok: false, reason: 'دسترسی به آدرس‌های شبکه محلی یا داخلی مجاز نیست.' };
  }

  // Literal IP check
  if (net.isIP(hostname)) {
    if (isBlockedIpAddress(hostname)) {
      return { ok: false, reason: 'دسترسی به نشانی IP خصوصی یا رزروشده مجاز نیست.' };
    }
    return { ok: true, url: parsed };
  }

  // Resolve DNS records and reject if any resolved IP is private/internal
  try {
    const records = await dns.lookup(hostname, { all: true, verbatim: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: 'دامنه مورد نظر یافت نشد.' };
    }
    for (const record of records) {
      if (isBlockedIpAddress(record.address)) {
        return { ok: false, reason: 'دامنه به یک نشانی شبکه خصوصی اشاره می‌کند و مسدود شد.' };
      }
    }
  } catch {
    return { ok: false, reason: 'امکان شناسایی نشانی دامنه وجود ندارد.' };
  }

  return { ok: true, url: parsed };
}

export async function safeFetchWithRedirects(
  initialUrl: string,
  init: RequestInit,
  maxRedirects = 5
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const check = await validateExternalUrl(currentUrl);
    if (!check.ok) {
      throw new Error(check.reason);
    }

    const response = await fetch(check.url.toString(), {
      ...init,
      redirect: 'manual',
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: check.url.toString() };
      }
      if (hop === maxRedirects) {
        throw new Error('تعداد تغییر مسیرهای (Redirect) لینک بیش از حد مجاز است.');
      }
      currentUrl = new URL(location, check.url).toString();
      continue;
    }

    return { response, finalUrl: check.url.toString() };
  }

  throw new Error('تعداد تغییر مسیرهای لینک بیش از حد مجاز است.');
}

export function sanitizeHeaderFilename(raw: string): string {
  const base = raw.replace(/\\/g, '/').split('/').pop() || 'download';
  const cleaned = base.replace(/[\u0000-\u001f\u007f"<>|:*?]/g, '_').replace(/^\.+/, '').trim();
  return (cleaned || 'download').slice(0, 140);
}

export function parseContentDispositionFilename(header: string | null): string | null {
  if (!header) return null;
  const starMatch = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (starMatch?.[1]) {
    try {
      return sanitizeHeaderFilename(decodeURIComponent(starMatch[1].trim()));
    } catch {
      return sanitizeHeaderFilename(starMatch[1].trim());
    }
  }
  const regularMatch = header.match(/filename\s*=\s*"?([^";]+)"?/i);
  if (regularMatch?.[1]) {
    return sanitizeHeaderFilename(regularMatch[1].trim());
  }
  return null;
}

export function buildContentDisposition(filename: string): string {
  const safe = sanitizeHeaderFilename(filename);
  const asciiFallback = safe.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, "'");
  const encoded = encodeURIComponent(safe);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}
