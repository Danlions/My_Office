import { describe, expect, it } from 'vitest'
import { resolveTimeMode } from './timeMode'

describe('resolveTimeMode', () => {
  it('memetakan jam lokal secara benar saat mode auto', () => {
    expect(resolveTimeMode('auto', 10)).toBe('day')
    expect(resolveTimeMode('auto', 17)).toBe('sunset')
    expect(resolveTimeMode('auto', 22)).toBe('evening')
    expect(resolveTimeMode('auto', 3)).toBe('evening')
    expect(resolveTimeMode('sunset', 10)).toBe('sunset')
  })
})
