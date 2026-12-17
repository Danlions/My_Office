export const INTERNAL_SECURITY_URL = 'internal://security-overview'

export interface SafeBookmark {
  id: string
  label: string
  url: string
}

export const SAFE_BOOKMARKS: readonly SafeBookmark[] = [
  { id: 'security', label: 'Pusat Keamanan', url: INTERNAL_SECURITY_URL },
  { id: 'wikipedia', label: 'Wikipedia', url: 'https://id.wikipedia.org/wiki/Halaman_Utama' },
  {
    id: 'osm',
    label: 'Peta OSM',
    url: 'https://www.openstreetmap.org/export/embed.html?bbox=106.75,-6.26,106.90,-6.15&layer=mapnik',
  },
  { id: 'example', label: 'Example', url: 'https://example.com' },
]

export type UrlValidationErrorCode =
  | 'EMPTY'
  | 'TOO_LONG'
  | 'CONTROL_CHAR'
  | 'DANGEROUS_SCHEME'
  | 'INVALID_FORMAT'
  | 'DISALLOWED_PROTOCOL'
  | 'EMBEDDED_CREDENTIALS'
  | 'PRIVATE_NETWORK'

export type UrlValidationResult =
  | {
      ok: true
      kind: 'internal' | 'https'
      normalizedUrl: string
      host: string
    }
  | {
      ok: false
      code: UrlValidationErrorCode
      reason: string
    }

const MAX_URL_LENGTH = 2048
const DANGEROUS_SCHEME_RE = /^(javascript|data|vbscript|file|blob|about|ftp):/i
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/
const SCHEME_PREFIX_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/

function isLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  return lower === 'localhost' || lower === '127.0.0.1' || lower === '[::1]'
}

function isPrivateOrReservedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true
  }

  // IPv6 literals wrapped in brackets
  if (lower.startsWith('[') && lower.endsWith(']')) {
    const inner = lower.slice(1, -1)
    return (
      inner === '::1' ||
      inner === '::' ||
      inner.startsWith('fe80:') ||
      inner.startsWith('fc') ||
      inner.startsWith('fd')
    )
  }

  // IPv4 dotted quad
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower)
  if (!ipv4Match) return false

  const octets = ipv4Match.slice(1).map(Number)
  if (octets.some((n) => n < 0 || n > 255)) return true

  const [a, b] = octets as [number, number, number, number]
  if (a === 0) return true
  if (a === 10) return true
  if (a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true

  return false
}

/**
 * Validates and normalizes a URL for the sandboxed center browser panel.
 * Only internal://security-overview and external https:// URLs on public hosts are allowed.
 */
export function validateBrowserUrl(
  raw: string,
  options: { allowLocalhost?: boolean } = {},
): UrlValidationResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, code: 'EMPTY', reason: 'Masukkan URL tujuan terlebih dahulu.' }
  }
  if (trimmed.length > MAX_URL_LENGTH) {
    return { ok: false, code: 'TOO_LONG', reason: 'URL melebihi batas panjang 2048 karakter.' }
  }
  if (CONTROL_CHAR_RE.test(trimmed)) {
    return { ok: false, code: 'CONTROL_CHAR', reason: 'URL mengandung karakter kontrol yang tidak diizinkan.' }
  }
  if (trimmed === INTERNAL_SECURITY_URL) {
    return {
      ok: true,
      kind: 'internal',
      normalizedUrl: INTERNAL_SECURITY_URL,
      host: 'internal',
    }
  }
  if (DANGEROUS_SCHEME_RE.test(trimmed)) {
    return {
      ok: false,
      code: 'DANGEROUS_SCHEME',
      reason: 'Skema URL ini diblokir demi keamanan browser.',
    }
  }

  const candidate = SCHEME_PREFIX_RE.test(trimmed) ? trimmed : `https://${trimmed}`

  let parsed: URL
  try {
    parsed = new URL(candidate)
  } catch {
    return { ok: false, code: 'INVALID_FORMAT', reason: 'Format URL tidak valid.' }
  }

  const protocol = parsed.protocol.toLowerCase()
  const loopback = isLoopbackHost(parsed.hostname)
  const allowedHttpLocalhost = Boolean(options.allowLocalhost && protocol === 'http:' && loopback)

  if (protocol !== 'https:' && !allowedHttpLocalhost) {
    return {
      ok: false,
      code: 'DISALLOWED_PROTOCOL',
      reason: 'Hanya protokol HTTPS yang diizinkan di panel browser.',
    }
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      code: 'EMBEDDED_CREDENTIALS',
      reason: 'URL dengan username atau password tertanam ditolak.',
    }
  }

  if (!parsed.hostname) {
    return { ok: false, code: 'INVALID_FORMAT', reason: 'Host URL tidak ditemukan.' }
  }

  if (isPrivateOrReservedHost(parsed.hostname) && !(options.allowLocalhost && loopback)) {
    return {
      ok: false,
      code: 'PRIVATE_NETWORK',
      reason: 'Akses ke alamat jaringan lokal atau privat diblokir.',
    }
  }

  return {
    ok: true,
    kind: 'https',
    normalizedUrl: parsed.toString(),
    host: parsed.hostname,
  }
}
