// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MCP_CHECKED_AT, MCP_SERVERS } from '../data/mcpServers'
import { McpPopup } from './McpPopup'
import { readMcpCheck } from './useMcpCheck'

afterEach(cleanup)

const server = (name: string) => MCP_SERVERS.find((s) => s.name === name)!

describe('McpPopup', () => {
  it('menampilkan aplikasi, agen terkait beserta asal hubungannya, dan sebab gangguannya', () => {
    const onOpenAgent = vi.fn()
    const onClose = vi.fn()
    render(<McpPopup server={server('blockbench')} checkedAt={MCP_CHECKED_AT} onOpenAgent={onOpenAgent} onClose={onClose} />)

    expect(screen.getByRole('dialog', { name: 'Inspektor Server blockbench' })).toBeTruthy()
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Gagal tersambung')
    for (const app of ['ClaudeCode', 'OpenCode', 'Antigravity']) expect(screen.getByText(app)).toBeTruthy()
    expect(screen.getAllByText('disebut di file agen')).toHaveLength(2)
    expect(screen.getByText(/Aplikasi Blockbench belum dibuka/)).toBeTruthy()
    expect(screen.getByText(/Diperiksa di komputer Iky pada 30 Desember 2026/)).toBeTruthy()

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
    render(<McpPopup server={server('whatsapp')} checkedAt={MCP_CHECKED_AT} onClose={() => {}} />)
    expect(screen.getByText('Antigravity').textContent).toContain('dimatikan')
    expect(screen.getByText('ClaudeCode').textContent).toContain('dipakai program lain')
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Aktif')
    expect(screen.getByText('Belum dihubungkan ke agen mana pun.')).toBeTruthy()
  })

  it('membedakan server yang tersambung, perlu login, dan yang sambungannya tidak bisa dicek', () => {
    const { rerender } = render(<McpPopup server={server('github')} checkedAt={MCP_CHECKED_AT} live onClose={() => {}} />)
    const badge = () => screen.getByTestId('mcp-status-badge').textContent!.trim()
    expect(badge()).toBe('Aktif')
    // Only without the bridge does the pop up explain how to get fresh results
    expect(screen.queryByText(/buka_kantor/)).toBeNull()
    rerender(<McpPopup server={server('openmotion')} checkedAt={MCP_CHECKED_AT} onClose={() => {}} />)
    expect(badge()).toBe('Perlu login')
    expect(screen.getByText(/buka_kantor/)).toBeTruthy()
    rerender(<McpPopup server={server('playwright')} checkedAt={MCP_CHECKED_AT} onClose={() => {}} />)
    expect(badge()).toContain('belum bisa dicek')
  })
})

it('readMcpCheck hanya menerima jawaban dengan bentuk yang benar', () => {
  expect(readMcpCheck({ ok: true, checkedAt: null, apps: {} })).toBeNull()
  expect(readMcpCheck('x')).toBeNull()
  expect(readMcpCheck({ checkedAt: 5, apps: { claude: { github: 'connected', aneh: '<b>' }, lain: { x: 'connected' } } })).toEqual({
    checkedAt: 5,
    apps: { claude: { github: 'connected' } },
  })
})
