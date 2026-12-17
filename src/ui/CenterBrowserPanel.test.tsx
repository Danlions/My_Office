// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LanguageProvider, useLanguage } from '../i18n/LanguageContext'
import { AccessLockManager, type StorageLike } from '../security/accessLock'
import { securityMonitor } from '../security/securityMonitor'
import { CenterBrowserPanel } from './CenterBrowserPanel'

function memoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  }
}

afterEach(() => {
  cleanup()
  securityMonitor.clearEvents()
})

describe('CenterBrowserPanel', () => {
  it('terbuka di Pusat Keamanan secara bawaan', () => {
    const lockManager = new AccessLockManager(memoryStorage(), memoryStorage())
    render(
      <CenterBrowserPanel
        isOpen
        lockManager={lockManager}
        onLockStateChange={vi.fn()}
        onSelectOrchestrator={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getByRole('region', { name: 'Panel browser tengah' })).toBeTruthy()
    expect(screen.getByText('Pusat Keamanan My_Office')).toBeTruthy()
  })

  it('memblokir URL berbahaya dan mencatat event audit', () => {
    const lockManager = new AccessLockManager(memoryStorage(), memoryStorage())
    render(
      <CenterBrowserPanel
        isOpen
        lockManager={lockManager}
        onLockStateChange={vi.fn()}
        onSelectOrchestrator={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    const input = screen.getByLabelText('Alamat URL browser') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'javascript:alert(1)' } })
    fireEvent.click(screen.getByRole('button', { name: 'Buka' }))

    expect(screen.getByRole('alert').textContent).toContain('diblokir')
    expect(securityMonitor.getSnapshot().blockedUrlCount).toBeGreaterThanOrEqual(1)
  })

  it('memuat iframe sandboxed untuk bookmark HTTPS aman dan mendukung Back/Forward', () => {
    const lockManager = new AccessLockManager(memoryStorage(), memoryStorage())
    render(
      <CenterBrowserPanel
        isOpen
        lockManager={lockManager}
        onLockStateChange={vi.fn()}
        onSelectOrchestrator={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Example' }))
    const iframe = screen.getByTitle('Halaman eksternal sandbox') as HTMLIFrameElement
    expect(iframe.getAttribute('src')).toBe('https://example.com/')
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts allow-forms allow-same-origin')
    expect(iframe.getAttribute('referrerpolicy')).toBe('no-referrer')

    fireEvent.click(screen.getByRole('button', { name: 'Mundur' }))
    expect(screen.getByText('Pusat Keamanan My_Office')).toBeTruthy()
  })

  it('mendukung tombol Perkecil, Perbesar, dan Tutup browser', () => {
    const onClose = vi.fn()
    const lockManager = new AccessLockManager(memoryStorage(), memoryStorage())
    render(
      <CenterBrowserPanel
        isOpen
        lockManager={lockManager}
        onLockStateChange={vi.fn()}
        onSelectOrchestrator={vi.fn()}
        onClose={onClose}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Perkecil browser' }))
    expect(screen.queryByText('Pusat Keamanan My_Office')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Pulihkan browser' }))
    expect(screen.getByText('Pusat Keamanan My_Office')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Tutup browser' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('melokalkan pesan error URL yang diblokir saat mode bahasa EN aktif', () => {
    const lockManager = new AccessLockManager(memoryStorage(), memoryStorage())
    function EnHarness() {
      const { toggleLocale } = useLanguage()
      return (
        <>
          <button type="button" onClick={toggleLocale}>
            switch-locale
          </button>
          <CenterBrowserPanel
            isOpen
            lockManager={lockManager}
            onLockStateChange={vi.fn()}
            onSelectOrchestrator={vi.fn()}
            onClose={vi.fn()}
          />
        </>
      )
    }

    render(
      <LanguageProvider>
        <EnHarness />
      </LanguageProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'switch-locale' }))
    const input = screen.getByLabelText('Browser URL address') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'javascript:alert(1)' } })
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))

    expect(screen.getByRole('alert').textContent).toBe('This URL scheme is blocked for browser security.')
  })
})
