// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { OfficeSnapshot } from '../domain/types'
import { SimulationBar } from './SimulationBar'

afterEach(() => { cleanup(); vi.clearAllMocks() })

function snap(partial: Partial<OfficeSnapshot>): OfficeSnapshot {
  return { agents: {}, stepTitle: null, phase: 'idle', ...partial }
}
const controls = { play: vi.fn(), pause: vi.fn(), reset: vi.fn(), approve: vi.fn() }

describe('SimulationBar', () => {
  it('idle: Mulai memanggil play, Reset nonaktif', () => {
    render(<SimulationBar snapshot={snap({ phase: 'idle' })} controls={controls} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    expect(controls.play).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Reset' }).hasAttribute('disabled')).toBe(true)
  })
  it('running: judul langkah tampil, Jeda memanggil pause, Reset aktif', () => {
    render(<SimulationBar snapshot={snap({ phase: 'running', stepTitle: 'Menyusun PRD' })} controls={controls} />)
    expect(screen.getByText('Menyusun PRD')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Jeda' }))
    expect(controls.pause).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Reset' }).hasAttribute('disabled')).toBe(false)
  })
  it('paused: Lanjut memanggil play', () => {
    render(<SimulationBar snapshot={snap({ phase: 'paused' })} controls={controls} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }))
    expect(controls.play).toHaveBeenCalledTimes(1)
  })
  it('waiting_approval: hanya Setujui yang tampil sebagai aksi utama', () => {
    render(<SimulationBar snapshot={snap({ phase: 'waiting_approval', stepTitle: 'Menunggu approval manusia' })} controls={controls} />)
    expect(screen.queryByRole('button', { name: /Mulai|Lanjut|Jeda/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Setujui' }))
    expect(controls.approve).toHaveBeenCalledTimes(1)
  })
  it('finished: tombol Mulai mengulang (play) dan teks langkah terakhir tetap tampil', () => {
    render(<SimulationBar snapshot={snap({ phase: 'finished', stepTitle: 'Selesai — laporan ceklis siap' })} controls={controls} />)
    expect(screen.getByText('Selesai — laporan ceklis siap')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    expect(controls.play).toHaveBeenCalledTimes(1)
  })
})
