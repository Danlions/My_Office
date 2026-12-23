import { getLocalizedStatusDisplay, type SupportedLocale } from '../domain/statusPresentation'
import type { AgentState } from '../domain/types'

export const MONITOR_WIDTH = 256
export const MONITOR_HEIGHT = 144

export function createMonitorCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = MONITOR_WIDTH
  canvas.height = MONITOR_HEIGHT
  return canvas
}

export function drawMonitor(
  canvas: HTMLCanvasElement,
  state: AgentState,
  locale: SupportedLocale = 'id',
): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const display = getLocalizedStatusDisplay(state.status, locale)
  const w = canvas.width
  const h = canvas.height

  ctx.fillStyle = display.color
  ctx.fillRect(0, 0, w, h)

  if (typeof ctx.strokeRect === 'function') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, w - 16, h - 16)
  }

  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = 'bold 64px sans-serif'
  ctx.fillText(display.symbol, w / 2, h / 2 - 18)

  ctx.font = 'bold 22px sans-serif'
  ctx.fillText(display.label, w / 2, h - 28)
}
