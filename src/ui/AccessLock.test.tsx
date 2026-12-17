// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccessLockManager, type StorageLike } from '../security/accessLock'
import { LockOverlay } from './LockOverlay'

function memoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  }
}

afterEach(cleanup)

describe('LockOverlay', () => {
  it('membuka kunci saat kode akses benar dan menolak saat salah', async () => {
    const local = memoryStorage()
    const session = memoryStorage()
    const manager = new AccessLockManager(local, session)
    await manager.setup('kantor-rahasia-88')
    manager.lock()

    const onUnlock = vi.fn()
    render(<LockOverlay status="locked" lockManager={manager} onUnlock={onUnlock} />)

    const input = screen.getByLabelText('Kode akses')
    fireEvent.change(input, { target: { value: 'salah-kode' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buka Kunci' }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('tidak cocok')
    })
    expect(onUnlock).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: 'kantor-rahasia-88' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buka Kunci' }))

    await waitFor(() => {
      expect(onUnlock).toHaveBeenCalledTimes(1)
    })
  })

  it('menampilkan opsi reset saat data kunci rusak (fail-closed)', () => {
    const local = memoryStorage()
    local.setItem('my_office_access_v1', 'corrupted')
    const manager = new AccessLockManager(local, memoryStorage())
    const onUnlock = vi.fn()

    render(<LockOverlay status="corrupted" lockManager={manager} onUnlock={onUnlock} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset Konfigurasi Kunci' }))
    expect(onUnlock).toHaveBeenCalledTimes(1)
    expect(manager.getStatus()).toBe('disabled')
  })
})
