export interface RedactResult {
  text: string
  redactedCount: number
}

const SECRET_PATTERNS: readonly RegExp[] = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\bsk-[A-Za-z0-9_-]{12,}/g,
  /\bAIza[0-9A-Za-z_-]{20,}/g,
  /\bgh[pousr]_[A-Za-z0-9]{16,}/g,
  /\bxox[baprs]-[0-9A-Za-z-]{10,}/g,
  /\b(password|passwd|secret|token|api_key|apikey|access_key)\s*[:=]\s*(['"]?)[^\s'",;]{4,}\2/gi,
]

// eslint-disable-next-line no-control-regex
const STRIP_CONTROL_RE = /[\u0000-\u0009\u000b-\u001f\u007f]/g

/**
 * Redacts common secret tokens, bearer headers, key-value credentials, and PEM keys.
 */
export function redactSecrets(text: string): RedactResult {
  let redactedCount = 0
  let current = text

  for (const pattern of SECRET_PATTERNS) {
    pattern.lastIndex = 0
    current = current.replace(pattern, (match, keyName?: string) => {
      redactedCount += 1
      if (typeof keyName === 'string' && keyName.length > 0 && /^(password|passwd|secret|token|api_key|apikey|access_key)$/i.test(keyName)) {
        const sep = match.includes('=') ? '=' : ':'
        return `${keyName}${sep}[REDACTED]`
      }
      if (/^bearer\s+/i.test(match)) {
        return 'Bearer [REDACTED]'
      }
      return '[REDACTED]'
    })
  }

  return { text: current, redactedCount }
}

/**
 * Strips unsafe control characters, caps length, and redacts any embedded secrets.
 */
export function sanitizeDisplayText(text: string, maxLength = 400): RedactResult {
  const cleaned = text.replace(STRIP_CONTROL_RE, '')
  const bounded = cleaned.length > maxLength ? `${cleaned.slice(0, maxLength)}...` : cleaned
  return redactSecrets(bounded)
}
