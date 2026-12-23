// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { STATUS_ORDER, getStatusDisplay } from '../domain/statusPresentation'
import { StatusLegend } from './StatusLegend'

afterEach(cleanup)

describe('StatusLegend', () => {
  it('menampilkan semua status dengan labelnya', () => {
    const { container } = render(<StatusLegend />)
    for (const status of STATUS_ORDER) {
      expect(screen.getByText(getStatusDisplay(status).label)).toBeTruthy()
      expect(container.querySelector(`[data-status="${status}"]`)).toBeTruthy()
    }
  })

  it('dapat diperkecil dan diperbesar kembali dengan ikon panah', () => {
    render(<StatusLegend />)
    const toggle = screen.getByRole('button', { name: 'Perkecil legenda status' })
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(toggle.querySelector('[data-icon="caretDown"]')).toBeTruthy()

    fireEvent.click(toggle)
    expect(screen.queryByRole('list', { name: 'Legenda status' })).toBeNull()
    const expandBtn = screen.getByRole('button', { name: 'Perbesar legenda status' })
    expect(expandBtn.getAttribute('aria-expanded')).toBe('false')
    expect(expandBtn.querySelector('[data-icon="caretRight"]')).toBeTruthy()

    fireEvent.click(expandBtn)
    expect(screen.getByRole('list', { name: 'Legenda status' })).toBeTruthy()
  })
})
