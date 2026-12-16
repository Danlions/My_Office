// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

afterEach(cleanup)

vi.mock('./office3d/OfficeScene', () => ({
  OfficeScene: class { update() {} selectAgent() {} dispose() {} },
}))

describe('App', () => {
  it('menampilkan judul Agent Office', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Agent Office')
  })
})
