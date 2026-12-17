import { describe, expect, it } from 'vitest'
import {
  AccessLockManager,
  Throttle,
  constantTimeEqual,
  generateAccessCode,
  normalizeAccessCode,
  type StorageLike,
} from './accessLock'

function memoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

describe('accessLock utilities', () => {
  it('generateAccessCode menghasilkan format office-XXXX-XXXX-XXXX', () => {
    const code = generateAccessCode()
    expect(code).toMatch(/^office-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/)
  })

  it('normalizeAccessCode menolak kode terlalu pendek atau karakter kontrol', () => {
    expect(() => normalizeAccessCode('1234')).toThrow()
    expect(() => normalizeAccessCode('abcd\u0007efgh')).toThrow()
    expect(normalizeAccessCode('  rahasia-kantor  ')).toBe('rahasia-kantor')
  })

  it('constantTimeEqual membandingkan array byte dengan benar', () => {
    expect(constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3]))).toBe(true)
    expect(constantTimeEqual(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4]))).toBe(false)
    expect(constantTimeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3]))).toBe(false)
  })

  it('Throttle menerapkan jeda eksponensial setelah 5 kali salah', () => {
    const throttle = new Throttle(5, 10_000)
    const t0 = 1_000_000
    expect(throttle.fail(t0)).toBe(0)
    expect(throttle.fail(t0)).toBe(0)
    expect(throttle.fail(t0)).toBe(0)
    expect(throttle.fail(t0)).toBe(0)
    expect(throttle.fail(t0)).toBe(1000)
    expect(throttle.waitMs(t0 + 500)).toBe(500)
    expect(throttle.fail(t0 + 1000)).toBe(2000)
    throttle.succeed()
    expect(throttle.waitMs(t0 + 1000)).toBe(0)
  })
})

describe('AccessLockManager', () => {
  it('setup, lock, unlock, dan disable berjalan dengan hash PBKDF2', async () => {
    const local = memoryStorage()
    const session = memoryStorage()
    const manager = new AccessLockManager(local, session)

    expect(manager.getStatus()).toBe('disabled')
    await manager.setup('kantor-aman-123')
    expect(manager.getStatus()).toBe('unlocked')

    manager.lock()
    expect(manager.getStatus()).toBe('locked')

    expect(await manager.unlock('kode-salah-123')).toBe(false)
    expect(manager.getStatus()).toBe('locked')

    expect(await manager.unlock('kantor-aman-123')).toBe(true)
    expect(manager.getStatus()).toBe('unlocked')

    await manager.disable('kantor-aman-123')
    expect(manager.getStatus()).toBe('disabled')
  })

  it('fail-closed jika konfigurasi tersimpan rusak atau dimodifikasi', () => {
    const local = memoryStorage()
    const session = memoryStorage()
    local.setItem('my_office_access_v1', '{broken json')
    const manager = new AccessLockManager(local, session)
    expect(manager.getStatus()).toBe('corrupted')
    manager.resetCorrupted()
    expect(manager.getStatus()).toBe('disabled')
  })
})
