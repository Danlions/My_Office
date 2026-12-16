// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

afterEach(cleanup)

vi.mock('./ui/OfficeCanvas', () => ({
  OfficeCanvas: (props: { onSelectAgent: (id: string | null) => void }) => (
    <button onClick={() => props.onSelectAgent('orchestrator')}>pilih-monitor</button>
  ),
}))

describe('App', () => {
  it('menampilkan judul Agent Office', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Agent Office')
  })

  it('klik monitor membuka pop up Orchestrator dan Escape menutupnya', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    expect(screen.getByRole('dialog', { name: 'Detail Orchestrator' })).toBeTruthy()
    expect(screen.getByTestId('status-badge').textContent).toContain('Mati')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('status di pop up mengikuti tombol debug dan Tutup menutup pop up', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    fireEvent.click(screen.getByRole('button', { name: 'Status: Error' }))
    expect(screen.getByTestId('status-badge').textContent).toContain('Error')
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('menampilkan legenda status', () => {
    render(<App />)
    expect(screen.getByRole('list', { name: 'Legenda status' })).toBeTruthy()
  })
})
