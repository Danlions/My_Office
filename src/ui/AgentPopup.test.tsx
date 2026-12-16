// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AGENTS } from '../data/agents'
import { AgentPopup } from './AgentPopup'

afterEach(cleanup)

const agent = AGENTS[0]!

describe('AgentPopup', () => {
  it('menampilkan identitas, status, catatan, mesh, dan tombol Tutup', () => {
    const onClose = vi.fn()
    render(<AgentPopup agent={agent} state={{ status: 'working', activeNodeIds: ['pr-prd'], note: 'Menyusun PRD...' }} onClose={onClose} />)
    const dialog = screen.getByRole('dialog', { name: 'Detail Orchestrator' })
    expect(dialog).toBeTruthy()
    expect(screen.getByText('Koordinator tugas')).toBeTruthy()
    expect(screen.getByTestId('status-badge').textContent).toContain('Memuat')
    expect(screen.getByText('Menyusun PRD...')).toBeTruthy()
    expect(screen.getByText('Susun PRD')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('menyorot node aktif di mesh', () => {
    const { container } = render(<AgentPopup agent={agent} state={{ status: 'working', activeNodeIds: ['pr-prd'] }} onClose={() => {}} />)
    expect(container.querySelector('[data-node-id="pr-prd"]')?.getAttribute('data-active')).toBe('true')
  })
})
