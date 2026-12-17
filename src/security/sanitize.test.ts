import { describe, expect, it } from 'vitest'
import { redactSecrets, sanitizeDisplayText } from './sanitize'

describe('redactSecrets', () => {
  it('menyensor token API, Bearer token, pasangan kunci, dan PEM private key', () => {
    const sample =
      'Pakai Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig dan sk-proj-abc123def456ghi789 serta api_key=rahasia12345'
    const res = redactSecrets(sample)
    expect(res.redactedCount).toBe(3)
    expect(res.text).not.toContain('eyJhbGciOiJIUzI1NiJ9')
    expect(res.text).not.toContain('sk-proj-abc123def456ghi789')
    expect(res.text).not.toContain('rahasia12345')
    expect(res.text).toContain('Bearer [REDACTED]')
    expect(res.text).toContain('api_key=[REDACTED]')
  })

  it('menyensor blok PEM private key', () => {
    const pem = '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA\n-----END RSA PRIVATE KEY-----'
    const res = redactSecrets(pem)
    expect(res.redactedCount).toBe(1)
    expect(res.text).toBe('[REDACTED]')
  })

  it('tidak mengubah teks normal tanpa rahasia', () => {
    const res = redactSecrets('Menyusun PRD untuk modul keamanan.')
    expect(res.redactedCount).toBe(0)
    expect(res.text).toBe('Menyusun PRD untuk modul keamanan.')
  })
})

describe('sanitizeDisplayText', () => {
  it('menghapus karakter kontrol dan membatasi panjang teks', () => {
    const res = sanitizeDisplayText('Halo\u0000\u0007 Dunia', 6)
    expect(res.text).toBe('Halo D...')
    expect(res.redactedCount).toBe(0)
  })
})
