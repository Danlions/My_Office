import { describe, expect, it } from 'vitest'
import { isAllowedLocalBridgeUrl, sanitizeFolderName } from './localBridgeClient'

describe('localBridgeClient security helpers', () => {
  it('hanya mengizinkan URL localhost atau 127.0.0.1 untuk mencegah SSRF', () => {
    expect(isAllowedLocalBridgeUrl('http://127.0.0.1:4179')).toBe(true)
    expect(isAllowedLocalBridgeUrl('http://localhost:4179')).toBe(true)
    expect(isAllowedLocalBridgeUrl('https://evil.example.com')).toBe(false)
    expect(isAllowedLocalBridgeUrl('file:///etc/passwd')).toBe(false)
    expect(isAllowedLocalBridgeUrl('javascript:alert(1)')).toBe(false)
  })

  it('membersihkan path traversal dan karakter ilegal dari nama folder', () => {
    expect(sanitizeFolderName('../secret\\folder')).toBe('/secretfolder')
    expect(sanitizeFolderName('  konten_instagram  ')).toBe('konten_instagram')
  })
})
