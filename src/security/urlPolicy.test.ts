import { describe, expect, it } from 'vitest'
import { INTERNAL_SECURITY_URL, SAFE_BOOKMARKS, validateBrowserUrl } from './urlPolicy'

describe('validateBrowserUrl', () => {
  it('menerima URL internal keamanan', () => {
    const res = validateBrowserUrl(INTERNAL_SECURITY_URL)
    expect(res).toEqual({
      ok: true,
      kind: 'internal',
      normalizedUrl: INTERNAL_SECURITY_URL,
      host: 'internal',
    })
  })

  it('menerima semua bookmark bawaan yang aman', () => {
    for (const bookmark of SAFE_BOOKMARKS) {
      const res = validateBrowserUrl(bookmark.url)
      expect(res.ok).toBe(true)
    }
  })

  it('menambahkan https otomatis untuk domain tanpa skema', () => {
    const res = validateBrowserUrl('id.wikipedia.org/wiki/Halaman_Utama')
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.normalizedUrl).toBe('https://id.wikipedia.org/wiki/Halaman_Utama')
      expect(res.host).toBe('id.wikipedia.org')
    }
  })

  it('menolak skema berbahaya seperti javascript:, data:, file:, vbscript:', () => {
    for (const bad of [
      'javascript:alert(1)',
      'JAVASCRIPT:fetch("//evil.test")',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      'blob:https://example.com/123',
      'about:blank',
      'ftp://example.com/file',
    ]) {
      const res = validateBrowserUrl(bad)
      expect(res.ok).toBe(false)
    }
  })

  it('menolak http biasa tanpa opsi localhost', () => {
    const res = validateBrowserUrl('http://example.com')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.code).toBe('DISALLOWED_PROTOCOL')
  })

  it('menolak kredensial tertanam dalam URL', () => {
    const res = validateBrowserUrl('https://user:pass@example.com')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.code).toBe('EMBEDDED_CREDENTIALS')
  })

  it('menolak alamat jaringan lokal, loopback, dan metadata cloud', () => {
    for (const host of [
      'https://localhost:3000',
      'https://127.0.0.1/admin',
      'https://10.0.0.1',
      'https://172.16.0.5',
      'https://192.168.1.1',
      'https://169.254.169.254/latest/meta-data',
      'https://[::1]/',
      'https://printer.local',
    ]) {
      const res = validateBrowserUrl(host)
      expect(res.ok).toBe(false)
      if (!res.ok) expect(res.code).toBe('PRIVATE_NETWORK')
    }
  })

  it('mengizinkan http://127.0.0.1 hanya saat allowLocalhost aktif', () => {
    const res = validateBrowserUrl('http://127.0.0.1:5173', { allowLocalhost: true })
    expect(res.ok).toBe(true)
  })

  it('menolak input kosong dan karakter kontrol', () => {
    expect(validateBrowserUrl('   ').ok).toBe(false)
    expect(validateBrowserUrl('https://example.com/\u0007test').ok).toBe(false)
  })
})
