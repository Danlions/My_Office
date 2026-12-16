// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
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
})
