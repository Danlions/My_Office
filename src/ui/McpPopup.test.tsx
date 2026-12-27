// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MCP_SERVERS } from '../data/mcpServers'
import { McpPopup } from './McpPopup'

afterEach(cleanup)

const server = (name: string) => MCP_SERVERS.find((s) => s.name === name)!

describe('McpPopup', () => {
  it('menampilkan aplikasi, agen terkait beserta asal hubungannya, dan jujur bahwa sambungan belum diperiksa', () => {
    const onOpenAgent = vi.fn()
    const onClose = vi.fn()
    render(<McpPopup server={server('blockbench')} status="healthy" onToggleStatus={vi.fn()} onOpenAgent={onOpenAgent} onClose={onClose} />)

    expect(screen.getByRole('dialog', { name: 'Inspektor Server blockbench' })).toBeTruthy()
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Terpasang')
    for (const app of ['Claude Code', 'OpenCode', 'agy']) expect(screen.getByText(app)).toBeTruthy()
    expect(screen.getAllByText('disebut di file agen')).toHaveLength(2)
    expect(screen.getByText(/belum diperiksa/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Buka detail Minecraft Studio' }))
    expect(onOpenAgent).toHaveBeenCalledWith('18-minecraft-studio')

    const detailBtn = screen.getByRole('button', { name: /Detail Info/i })
    fireEvent.click(detailBtn)
    expect(detailBtn.querySelector('[data-icon="caretRight"]')).toBeTruthy()
    expect(screen.queryByText('OpenCode')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('menandai aplikasi yang mematikan server dan server tanpa agen', () => {
    render(<McpPopup server={server('whatsapp')} status="healthy" onToggleStatus={vi.fn()} onClose={() => {}} />)
    expect(screen.getByText('agy (dimatikan)')).toBeTruthy()
    expect(screen.getByText('Belum dihubungkan ke agen mana pun.')).toBeTruthy()
  })

  it('gangguan selalu disebut simulasi dan bisa dipulihkan', () => {
    const onToggle = vi.fn()
    render(<McpPopup server={server('github')} status="error" onToggleStatus={onToggle} onClose={() => {}} />)
    expect(screen.getByText('pasangan di kantor ini')).toBeTruthy()
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('simulasi')
    expect(screen.getByText(/Server aslinya tidak disentuh/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pulihkan' }))
    expect(onToggle).toHaveBeenCalledWith('mcp-github')
  })
})
