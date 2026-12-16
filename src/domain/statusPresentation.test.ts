import { describe, expect, it } from 'vitest'
import { STATUS_ORDER, getStatusDisplay } from './statusPresentation'

describe('statusPresentation', () => {
  it('setiap status punya label, simbol, dan warna yang berbeda', () => {
    const displays = STATUS_ORDER.map(getStatusDisplay)
    expect(STATUS_ORDER).toHaveLength(6)
    expect(new Set(displays.map((d) => d.label)).size).toBe(6)
    expect(new Set(displays.map((d) => d.symbol)).size).toBe(6)
    expect(new Set(displays.map((d) => d.color)).size).toBe(6)
  })
  it('waiting_approval berlabel Menunggu approval', () => {
    expect(getStatusDisplay('waiting_approval')).toEqual({ label: 'Menunggu approval', symbol: '⏸', color: '#7c3aed' })
  })
})
