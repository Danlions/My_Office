import { describe, expect, it, vi } from 'vitest'
import { SecurityMonitor } from './securityMonitor'

describe('SecurityMonitor', () => {
  it('mempertahankan referensi snapshot stabil sampai state berubah', () => {
    const monitor = new SecurityMonitor()
    const snap1 = monitor.getSnapshot()
    expect(monitor.getSnapshot()).toBe(snap1)
    expect(snap1.sandboxEnforced).toBe(true)
    expect(snap1.blockedUrlCount).toBe(0)
  })

  it('mencatat event blokir URL, redaksi, dan gagal buka kunci', () => {
    const monitor = new SecurityMonitor()
    const listener = vi.fn()
    const unsub = monitor.subscribe(listener)

    monitor.recordEvent('block', 'url', 'Diblokir: javascript:alert(1)')
    monitor.recordEvent('warn', 'redaction', 'Menyensor 2 token', 2)
    monitor.recordEvent('warn', 'auth', 'Kode akses salah')

    const snap = monitor.getSnapshot()
    expect(snap.blockedUrlCount).toBe(1)
    expect(snap.redactedSecretCount).toBe(2)
    expect(snap.failedUnlockCount).toBe(1)
    expect(snap.events).toHaveLength(3)
    expect(snap.events[0]?.category).toBe('auth')
    expect(listener).toHaveBeenCalledTimes(3)

    unsub()
    monitor.clearEvents()
    expect(monitor.getSnapshot().events).toHaveLength(0)
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('mencatat kegagalan integritas data', () => {
    const monitor = new SecurityMonitor()
    monitor.setIntegrity(false, ['skenario kosong'])
    const snap = monitor.getSnapshot()
    expect(snap.dataIntegrity).toBe('invalid')
    expect(snap.integrityErrors).toEqual(['skenario kosong'])
    expect(snap.events[0]?.category).toBe('integrity')
  })
})
