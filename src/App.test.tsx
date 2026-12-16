// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { AGENTS } from './data/agents'
import { SCENARIO } from './data/scenario'
import { SimulationSource } from './simulation/SimulationSource'

vi.mock('./ui/OfficeCanvas', () => ({
  OfficeCanvas: (props: { onSelectAgent: (id: string | null) => void }) => (
    <button onClick={() => props.onSelectAgent('orchestrator')}>pilih-monitor</button>
  ),
}))

let source: SimulationSource
beforeEach(() => {
  vi.useFakeTimers()
  source = new SimulationSource(AGENTS, SCENARIO)
})
afterEach(() => {
  cleanup()
  source.dispose()
  vi.useRealTimers()
})

describe('App', () => {
  it('menampilkan judul Agent Office', () => {
    render(<App source={source} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Agent Office')
  })

  it('legenda tetap tampil', () => {
    render(<App source={source} />)
    expect(screen.getByRole('list', { name: 'Legenda status' })).toBeTruthy()
  })

  it('klik monitor membuka pop up Orchestrator dan Escape menutupnya', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    expect(screen.getByRole('dialog', { name: 'Detail Orchestrator' })).toBeTruthy()
    expect(screen.getByTestId('status-badge').textContent).toContain('Mati')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('tombol Tutup menutup pop up', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('menampilkan bar simulasi hanya saat controls diberikan', () => {
    const { unmount } = render(<App source={source} controls={source} />)
    expect(screen.getByRole('button', { name: 'Mulai' })).toBeTruthy()
    unmount()
    const { container } = render(<App source={source} />)
    expect(container.querySelector('.simulation-bar')).toBeNull()
  })

  it('status di pop up mengikuti simulasi', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    expect(screen.getByTestId('status-badge').textContent).toContain('Mati')
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    expect(screen.getByText('Menerima permintaan baru')).toBeTruthy()
    expect(screen.getByTestId('status-badge').textContent).toContain('Memuat')
    expect(screen.getByTestId('status-badge').textContent).toContain('◌')
  })
})
