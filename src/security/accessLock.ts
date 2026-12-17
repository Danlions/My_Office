import type { AccessLockStatus } from './securityMonitor'

export const MIN_ACCESS_CODE_LENGTH = 8
export const MAX_ACCESS_CODE_LENGTH = 128
export const FREE_ATTEMPTS = 5
export const MAX_WAIT_MS = 300_000

const STORAGE_KEY = 'my_office_access_v1'
const SESSION_KEY = 'my_office_session_unlocked_v1'
const PBKDF2_ITERATIONS = 100_000
const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

export class AccessLockError extends Error {
  constructor(
    message: string,
    readonly retryAfterMs?: number,
  ) {
    super(message)
  }
}

interface StoredAccessRecord {
  version: 1
  salt: string
  hash: string
  createdAt: string
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(encoded: string): Uint8Array | null {
  try {
    const binary = atob(encoded)
    const out = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i)
    }
    return out
  } catch {
    return null
  }
}

function isStoredRecord(value: unknown): value is StoredAccessRecord {
  if (!value || typeof value !== 'object') return false
  const rec = value as Record<string, unknown>
  if (rec.version !== 1) return false
  if (typeof rec.salt !== 'string' || rec.salt.length < 16) return false
  if (typeof rec.hash !== 'string' || rec.hash.length < 32) return false
  if (typeof rec.createdAt !== 'string' || rec.createdAt.length === 0) return false
  return base64ToBytes(rec.salt) !== null && base64ToBytes(rec.hash) !== null
}

/**
 * Generates an unambiguous access code such as `office-7KQ4-M2XD-9PWT`.
 */
export function generateAccessCode(): string {
  const random = new Uint8Array(12)
  crypto.getRandomValues(random)
  const groups: string[] = []
  for (let g = 0; g < 3; g += 1) {
    let chunk = ''
    for (let i = 0; i < 4; i += 1) {
      const idx = random[g * 4 + i]! % CODE_ALPHABET.length
      chunk += CODE_ALPHABET[idx]
    }
    groups.push(chunk)
  }
  return `office-${groups.join('-')}`
}

/**
 * Trims surrounding whitespace and validates length and safe characters.
 */
export function normalizeAccessCode(code: string): string {
  if (typeof code !== 'string') {
    throw new AccessLockError('Masukkan kode akses terlebih dahulu.')
  }
  const trimmed = code.trim()
  if (trimmed.length < MIN_ACCESS_CODE_LENGTH) {
    throw new AccessLockError(`Kode akses minimal ${MIN_ACCESS_CODE_LENGTH} karakter.`)
  }
  if (trimmed.length > MAX_ACCESS_CODE_LENGTH) {
    throw new AccessLockError(`Kode akses maksimal ${MAX_ACCESS_CODE_LENGTH} karakter.`)
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) {
    throw new AccessLockError('Kode akses tidak boleh mengandung karakter kontrol.')
  }
  return trimmed
}

/**
 * Derives a 32-byte key from the passcode using PBKDF2-SHA256.
 */
export async function derivePasscodeHash(code: string, salt: Uint8Array): Promise<Uint8Array> {
  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(code),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  )
  const saltBuffer = new Uint8Array(salt).buffer
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  )
  return new Uint8Array(bits)
}

/**
 * Constant-time comparison for equal-length byte arrays.
 */
export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!
  }
  return diff === 0
}

/**
 * Exponential backoff throttle after repeated wrong codes (1s, 2s, 4s... capped at 5 min).
 */
export class Throttle {
  private failures = 0
  private until = 0

  constructor(
    private readonly freeAttempts = FREE_ATTEMPTS,
    private readonly maxWaitMs = MAX_WAIT_MS,
  ) {}

  waitMs(now = Date.now()): number {
    return Math.max(0, this.until - now)
  }

  fail(now = Date.now()): number {
    this.failures += 1
    if (this.failures < this.freeAttempts) {
      this.until = 0
      return 0
    }
    const wait = Math.min(this.maxWaitMs, 1000 * 2 ** (this.failures - this.freeAttempts))
    this.until = now + wait
    return wait
  }

  succeed(): void {
    this.failures = 0
    this.until = 0
  }
}

export class AccessLockManager {
  private readonly throttle = new Throttle()

  constructor(
    private readonly local: StorageLike | null = typeof window !== 'undefined' &&
      typeof window.localStorage?.getItem === 'function'
      ? window.localStorage
      : null,
    private readonly session: StorageLike | null = typeof window !== 'undefined' &&
      typeof window.sessionStorage?.getItem === 'function'
      ? window.sessionStorage
      : null,
  ) {}

  getStatus(): AccessLockStatus {
    if (!this.local) return 'disabled'
    const raw = this.local.getItem(STORAGE_KEY)
    if (raw === null) return 'disabled'
    const record = this.readRecord(raw)
    if (!record) return 'corrupted'
    return this.session?.getItem(SESSION_KEY) === record.hash ? 'unlocked' : 'locked'
  }

  getCreatedAt(): string | null {
    if (!this.local) return null
    const raw = this.local.getItem(STORAGE_KEY)
    if (!raw) return null
    return this.readRecord(raw)?.createdAt ?? null
  }

  waitMs(now = Date.now()): number {
    return this.throttle.waitMs(now)
  }

  async setup(code: string): Promise<void> {
    if (!this.local) throw new AccessLockError('Penyimpanan browser tidak tersedia.')
    const normalized = normalizeAccessCode(code)
    const salt = new Uint8Array(16)
    crypto.getRandomValues(salt)
    const hash = await derivePasscodeHash(normalized, salt)
    const record: StoredAccessRecord = {
      version: 1,
      salt: bytesToBase64(salt),
      hash: bytesToBase64(hash),
      createdAt: new Date().toISOString(),
    }
    this.local.setItem(STORAGE_KEY, JSON.stringify(record))
    this.session?.setItem(SESSION_KEY, record.hash)
    this.throttle.succeed()
  }

  async verify(code: string, now = Date.now()): Promise<boolean> {
    const wait = this.throttle.waitMs(now)
    if (wait > 0) {
      throw new AccessLockError(
        `Terlalu banyak percobaan salah. Coba lagi dalam ${Math.ceil(wait / 1000)} detik.`,
        wait,
      )
    }
    if (!this.local) return false
    const raw = this.local.getItem(STORAGE_KEY)
    if (!raw) return false
    const record = this.readRecord(raw)
    if (!record) return false

    const salt = base64ToBytes(record.salt)
    const expected = base64ToBytes(record.hash)
    if (!salt || !expected) return false

    const actual = await derivePasscodeHash(code.trim(), salt)
    const valid = constantTimeEqual(expected, actual)
    if (!valid) {
      const nextWait = this.throttle.fail(now)
      if (nextWait > 0) {
        throw new AccessLockError(
          `Kode akses salah. Tunggu ${Math.ceil(nextWait / 1000)} detik sebelum mencoba lagi.`,
          nextWait,
        )
      }
      return false
    }

    this.throttle.succeed()
    return true
  }

  async unlock(code: string, now = Date.now()): Promise<boolean> {
    const valid = await this.verify(code, now)
    if (!valid) return false
    const raw = this.local?.getItem(STORAGE_KEY)
    const record = raw ? this.readRecord(raw) : null
    if (record) this.session?.setItem(SESSION_KEY, record.hash)
    return true
  }

  lock(): void {
    this.session?.removeItem(SESSION_KEY)
  }

  async disable(currentCode: string, now = Date.now()): Promise<void> {
    const status = this.getStatus()
    if (status === 'disabled') return
    if (status === 'corrupted') {
      throw new AccessLockError('Konfigurasi kunci rusak. Gunakan reset darurat.')
    }
    const valid = await this.verify(currentCode, now)
    if (!valid) {
      throw new AccessLockError('Kode akses saat ini salah.')
    }
    this.local?.removeItem(STORAGE_KEY)
    this.session?.removeItem(SESSION_KEY)
  }

  resetCorrupted(): void {
    this.local?.removeItem(STORAGE_KEY)
    this.session?.removeItem(SESSION_KEY)
    this.throttle.succeed()
  }

  private readRecord(raw: string): StoredAccessRecord | null {
    try {
      const parsed: unknown = JSON.parse(raw)
      return isStoredRecord(parsed) ? parsed : null
    } catch {
      return null
    }
  }
}
