// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { createMonitorCanvas, drawMonitor } from './monitorTexture'
import { getStatusDisplay } from '../domain/statusPresentation'

describe('drawMonitor', () => {
  it('menggambar warna, simbol, dan label status ke kanvas', () => {
    const canvas = createMonitorCanvas()
    const ctx = { fillRect: vi.fn(), fillText: vi.fn(), fillStyle: '', font: '', textAlign: '', textBaseline: '' }
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
    drawMonitor(canvas, { status: 'error', activeNodeIds: [] })
    const d = getStatusDisplay('error')
    expect(canvas.width).toBe(256)
    expect(canvas.height).toBe(144)
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 256, 144)
    expect(ctx.fillText).toHaveBeenCalledWith(d.symbol, 128, 54)
    expect(ctx.fillText).toHaveBeenCalledWith(d.label, 128, 116)
    expect(ctx.fillStyle).toBe('#ffffff')
  })
})
