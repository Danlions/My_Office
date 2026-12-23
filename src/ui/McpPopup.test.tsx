// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MCP_SERVERS } from '../data/mcpServers'
import { McpPopup } from './McpPopup'

afterEach(cleanup)

describe('McpPopup', () => {
  it('menampilkan detail MCP error dengan kode error, tanda segitiga Detail Info, dan tombol Restart', () => {
    const errorMcp = MCP_SERVERS.find((s) => s.initialStatus === 'error')!
    const onToggle = vi.fn()
    const onClose = vi.fn()

    render(
      <McpPopup
        server={errorMcp}
        status="error"
        onToggleStatus={onToggle}
        onClose={onClose}
      />,
    )

    expect(screen.getByRole('dialog', { name: `Inspektor Server ${errorMcp.name}` })).toBeTruthy()
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Error')
    expect(screen.getByText(errorMcp.errorCode!)).toBeTruthy()

    const detailBtn = screen.getByRole('button', { name: /Detail Info/i })
    expect(detailBtn.querySelector('[data-icon="caretDown"]')).toBeTruthy()
    fireEvent.click(detailBtn)
    expect(detailBtn.querySelector('[data-icon="caretRight"]')).toBeTruthy()
    expect(screen.queryByText(errorMcp.errorCode!)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Restart & Pulihkan MCP' }))
    expect(onToggle).toHaveBeenCalledWith(errorMcp.id)

    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('menampilkan status MCP bagus/sehat dan tombol simulasi error', () => {
    const healthyMcp = MCP_SERVERS.find((s) => s.initialStatus === 'healthy')!
    const onToggle = vi.fn()

    render(
      <McpPopup
        server={healthyMcp}
        status="healthy"
        onToggleStatus={onToggle}
        onClose={() => {}}
      />,
    )

    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Bagus')
    fireEvent.click(screen.getByRole('button', { name: 'Simulasi Error MCP' }))
    expect(onToggle).toHaveBeenCalledWith(healthyMcp.id)
  })
})
