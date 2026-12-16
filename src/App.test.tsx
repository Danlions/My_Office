// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

  it('tombol debug mengubah status yang ditandai', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Status: Error' }))
    expect(screen.getByRole('button', { name: 'Status: Error' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Status: Mati' }))
    expect(screen.getByRole('button', { name: 'Status: Mati' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('menampilkan legenda status', () => {
    render(<App />)
    expect(screen.getByRole('list', { name: 'Legenda status' })).toBeTruthy()
  })
})
