// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App, { HIDE_LIGHTS_STORAGE_KEY, HIDE_NAMES_STORAGE_KEY } from './App'
import { AGENTS } from './data/agents'
import { MCP_SERVERS } from './data/mcpServers'
import { OFFICE_ROOMS } from './data/rooms'
import { SCENARIO } from './data/scenario'
import { LANGUAGE_STORAGE_KEY } from './i18n/translations'
import { LiveSource } from './services/LiveSource'
import { SimulationSource } from './simulation/SimulationSource'

vi.mock('./ui/OfficeCanvas', () => ({
  OfficeCanvas: (props: {
    onSelectAgent: (id: string | null) => void
    onSelectMcp?: (id: string | null) => void
    onSelectShelf?: (id: string) => void
    onActivityChange?: (agentId: string, activity: 'coffee') => void
    onFloorChange?: (floor: 0 | 1, people: readonly [number, number]) => void
    hideLights?: boolean
    hideNames?: boolean
  }) => (
    <div data-testid="mock-canvas" data-hide-lights={String(Boolean(props.hideLights))} data-hide-names={String(Boolean(props.hideNames))}>
      <button onClick={() => props.onSelectAgent('00-orchestrator')}>pilih-monitor</button>
      <button onClick={() => props.onSelectAgent('06-video-motion')}>pilih-video-motion</button>
      <button onClick={() => props.onSelectMcp?.(MCP_SERVERS[2]!.id)}>pilih-mcp</button>
      <button onClick={() => props.onSelectShelf?.('03-ui-ux')}>pilih-rak-uiux</button>
      <button onClick={() => props.onActivityChange?.('00-orchestrator', 'coffee')}>orchestrator-ngopi</button>
      <button onClick={() => props.onFloorChange?.(1, [9, 4])}>lihat-lantai-2</button>
    </div>
  ),
}))

let source: SimulationSource
const memoryLocalStorage = (() => {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
  }
})()

beforeEach(() => {
  vi.useFakeTimers()
  if (typeof window.localStorage?.getItem !== 'function') {
    Object.defineProperty(window, 'localStorage', {
      value: memoryLocalStorage,
      configurable: true,
      writable: true,
    })
  }
  window.localStorage.clear()
  if (typeof window.sessionStorage?.clear === 'function') window.sessionStorage.clear()
  source = new SimulationSource(AGENTS, SCENARIO)
})
afterEach(() => {
  cleanup()
  source?.dispose()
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
    expect(screen.getByTestId('status-badge').textContent).toContain('Santai')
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
    expect(screen.getByTestId('status-badge').textContent).toContain('Santai')
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    expect(screen.getByText('Menerima permintaan baru')).toBeTruthy()
    expect(screen.getByTestId('status-badge').textContent).toContain('Memuat')
    expect(screen.getByTestId('status-badge').querySelector('[data-icon="working"]')).toBeTruthy()
  })

  it('mendukung pergantian tema siang/malam dan mode wallpaper', () => {
    render(<App source={source} controls={source} />)
    // Mode waktu dan wallpaper ada di panel Pengaturan
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(screen.getByRole('dialog', { name: 'Panel pengaturan kantor' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Malam' }))
    expect(document.documentElement.dataset.theme).toBe('evening')
    expect(screen.getByRole('button', { name: 'Malam' }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Mode Wallpaper' }))
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Keluar Wallpaper' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Keluar Wallpaper' }))
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
  })

  it('pemilih kamera ruangan memuat semua ruangan dan dapat diganti serta direset', () => {
    render(<App source={source} controls={source} />)
    const select = screen.getByLabelText('Pilih ruangan kamera') as HTMLSelectElement
    expect(select.options).toHaveLength(OFFICE_ROOMS.length)
    fireEvent.change(select, { target: { value: 'library' } })
    expect(select.value).toBe('library')
    fireEvent.click(screen.getByRole('button', { name: 'Reset Kamera' }))
    expect(select.value).toBe('overview')
  })

  it('mendukung toggle Mode Bahasa ID / EN secara konsisten dan menyimpannya ke localStorage', () => {
    render(<App source={source} controls={source} />)
    // Mode waktu pindah ke Pengaturan, toolbar hanya berisi ikon
    expect(screen.queryByText('Malam')).toBeNull()
    // Toolbar buttons yang masih ada (bahasa Indonesia default)
    expect(screen.getByRole('button', { name: 'Reset Kamera' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Mulai' })).toBeTruthy()
    expect(screen.getByRole('list', { name: 'Legenda status' })).toBeTruthy()

    // Buka panel Pengaturan untuk toggle bahasa
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(screen.getByRole('dialog', { name: 'Panel pengaturan kantor' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Ganti bahasa antarmuka' }))
    expect(document.documentElement.lang).toBe('en')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    expect(screen.getByRole('button', { name: 'Switch interface language' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Switch interface language' }))
    expect(document.documentElement.lang).toBe('id')

    // Tutup panel
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Panel pengaturan kantor' })).toBeNull()
    
    // Toolbar tetap ada setelah panel ditutup
    expect(screen.getByRole('button', { name: 'Pengaturan' })).toBeTruthy()
  })

  it('menyediakan kontrol suara (Mute/Unmute, Volume, dan Ambien) di panel Pengaturan', () => {
    render(<App source={source} controls={source} />)
    // Buka panel Pengaturan
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(screen.getByRole('dialog', { name: 'Panel pengaturan kantor' })).toBeTruthy()

    const muteBtn = screen.getByRole('button', { name: 'Suara' })
    fireEvent.click(muteBtn)
    expect(screen.getByRole('button', { name: 'Bisu' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Bisu' }))
    expect(screen.getByRole('button', { name: 'Suara' })).toBeTruthy()

    const slider = screen.getByRole('slider', { name: /Volume suara efek/i }) as HTMLInputElement
    fireEvent.change(slider, { target: { value: '75' } })
    expect(slider.value).toBe('75')

    const ambientBtn = screen.getByRole('button', { name: 'Ambien' })
    fireEvent.click(ambientBtn)
    expect(ambientBtn.textContent).toBe('Ambien Aktif')
    fireEvent.click(ambientBtn)
    expect(ambientBtn.textContent).toBe('Ambien')

    // Tutup panel
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Panel pengaturan kantor' })).toBeNull()
  })

  it('mendukung Mode Hide Lampu dan Fitur Hide Name di toolbar serta Pengaturan dan menyimpannya ke localStorage', () => {
    render(<App source={source} controls={source} />)
    const canvas = screen.getByTestId('mock-canvas')
    expect(canvas.getAttribute('data-hide-lights')).toBe('false')
    expect(canvas.getAttribute('data-hide-names')).toBe('false')

    // Buka panel Pengaturan dan aktifkan Mode Hide Lampu & Fitur Hide Name
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(screen.getByRole('dialog', { name: 'Panel pengaturan kantor' })).toBeTruthy()

    fireEvent.click(screen.getByRole('switch', { name: 'Mode Hide Lampu' }))
    expect(canvas.getAttribute('data-hide-lights')).toBe('true')
    expect(window.localStorage.getItem(HIDE_LIGHTS_STORAGE_KEY)).toBe('1')

    fireEvent.click(screen.getByRole('switch', { name: 'Fitur Hide Name' }))
    expect(canvas.getAttribute('data-hide-names')).toBe('true')
    expect(window.localStorage.getItem(HIDE_NAMES_STORAGE_KEY)).toBe('1')

    // Escape menutup Pengaturan
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Panel pengaturan kantor' })).toBeNull()
  })

  it('klik rak server MCP membuka inspektor, menyimulasikan gangguan, dan memulihkannya', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-mcp' }))

    const server = MCP_SERVERS[2]!
    expect(screen.getByRole('dialog', { name: `Inspektor Server ${server.name}` })).toBeTruthy()
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Terpasang')
    fireEvent.click(screen.getByRole('button', { name: 'Simulasikan gangguan' }))
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Gangguan')

    fireEvent.click(screen.getByRole('button', { name: 'Pulihkan' }))
    expect(screen.getByTestId('mcp-status-badge').textContent).toContain('Terpasang')
  })

  it('berpindah antar agen mereset state panel lipat AgentPopup secara bersih', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    const orchSkillsBtn = screen.getByRole('button', { name: /Skill Agen/i })
    expect(orchSkillsBtn.getAttribute('aria-expanded')).toBe('true')

    // Lipat bagian Skill Agen pada Orchestrator
    fireEvent.click(orchSkillsBtn)
    expect(orchSkillsBtn.getAttribute('aria-expanded')).toBe('false')

    // Berpindah ke Video & Motion harus membuka Skill Agen kembali dari awal
    fireEvent.click(screen.getByRole('button', { name: 'pilih-video-motion' }))
    const vmSkillsBtn = screen.getByRole('button', { name: /Skill Agen \(29\)/i })
    expect(vmSkillsBtn.getAttribute('aria-expanded')).toBe('true')
  })

  it('klik rak perpustakaan membuka skill milik agen itu, dan pencarian menyaring semua rak', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'pilih-rak-uiux' }))
    const panel = screen.getByRole('dialog', { name: 'Perpustakaan Skill' })
    const uiux = AGENTS.find((a) => a.id === '03-ui-ux')!
    expect(panel.querySelectorAll('[data-skill-id]')).toHaveLength(uiux.skills!.length)

    const total = AGENTS.reduce((sum, a) => sum + (a.skills?.length ?? 0), 0)
    fireEvent.change(screen.getByLabelText('Pilih rak'), { target: { value: '' } })
    expect(panel.querySelectorAll('[data-skill-id]')).toHaveLength(total)

    fireEvent.change(screen.getByLabelText('Cari skill'), { target: { value: uiux.skills![0]!.id } })
    expect(panel.querySelector(`[data-skill-id="${uiux.skills![0]!.id}"]`)).toBeTruthy()
    expect(panel.querySelectorAll('[data-skill-id]').length).toBeLessThan(total)

    // Panel kiri bergantian: membuka Pengaturan menutup perpustakaan
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(screen.queryByRole('dialog', { name: 'Perpustakaan Skill' })).toBeNull()
  })

  it('pop up agen menampilkan kegiatan santainya', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'orchestrator-ngopi' }))
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    expect(screen.getByTestId('status-badge').textContent).toContain('Santai · Ngopi')
  })

  it('mendukung Mode Sunset dan Panel Komando (Chat + Pilih Folder)', () => {
    render(<App source={source} controls={source} />)

    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sunset' }))
    expect(document.documentElement.dataset.theme).toBe('sunset')

    fireEvent.click(screen.getByRole('button', { name: 'Panel' }))
    expect(screen.getByRole('dialog', { name: 'Panel Komando Kantor' })).toBeTruthy()

    fireEvent.click(screen.getByRole('tab', { name: 'Chat' }))
    const promptInput = screen.getByLabelText('Prompt untuk agent')
    fireEvent.change(promptInput, { target: { value: 'Tambahin halaman checkout transfer bank' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))
    expect(screen.getAllByText(/Tambahin halaman checkout transfer bank/i).length).toBeGreaterThanOrEqual(2)
  })

  it('status agent dari Panel Komando kembali sendiri dan ikut dibersihkan oleh Reset', () => {
    render(<App source={source} controls={source} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    fireEvent.click(screen.getByRole('button', { name: 'Panel' }))

    const sendPrompt = (text: string) => {
      fireEvent.click(screen.getByRole('tab', { name: 'Chat' }))
      fireEvent.change(screen.getByLabelText('Prompt untuk agent'), { target: { value: text } })
      fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))
      fireEvent.click(screen.getByRole('tab', { name: 'Agent' }))
    }

    sendPrompt('tugas pertama')
    expect(screen.getByText('[My_Office] tugas pertama')).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(8000)
    })
    expect(screen.queryByText('[My_Office] tugas pertama')).toBeNull()

    sendPrompt('tugas kedua')
    expect(screen.getByText('[My_Office] tugas kedua')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.queryByText('[My_Office] tugas kedua')).toBeNull()
  })

  it('tombol lantai menampilkan jumlah agen dan pilihan ruangan mengikuti lantai yang dilihat', () => {
    render(<App source={source} />)
    const rooms = screen.getByRole('combobox', { name: 'Pilih ruangan kamera' }) as HTMLSelectElement
    expect(rooms.value).toBe('overview')
    expect(screen.getByRole('button', { name: 'Lantai 1 Kantor (19 agen)' }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'lihat-lantai-2' }))
    expect(screen.getByRole('button', { name: 'Lantai 2 Asrama (4 agen)' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Lantai 1 Kantor (9 agen)' }).getAttribute('aria-pressed')).toBe('false')
    expect(rooms.value).toBe('dorm-overview')
  })

  it('pekerjaan nyata menggantikan simulasi begitu bridge menjawab, dan bisa kembali ke simulasi', async () => {
    const entry = { app: 'Claude Code', project: 'EnviMesh', status: 'waiting_approval', act: 'edit', target: 'App.tsx' }
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      new Response(JSON.stringify(url.endsWith('/api/live')
        ? { ok: true, agents: { '00-orchestrator': entry }, tasks: [entry], finishedToday: 3 }
        : { ok: true, folders: [] }))))
    const live = new LiveSource(AGENTS)
    render(<App source={source} controls={source} live={live} />)
    expect(screen.getByRole('button', { name: 'Mulai' })).toBeTruthy()

    live.start()
    await act(() => vi.advanceTimersByTimeAsync(50))
    expect(screen.queryByRole('button', { name: 'Mulai' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Pekerjaan nyata' }).textContent).toContain('3 selesai hari ini')
    fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
    expect(screen.getByTestId('status-badge').textContent).toContain('Menunggu approval')

    fireEvent.click(screen.getByRole('button', { name: 'Panel' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Simulasi' }))
    expect(screen.getByRole('button', { name: 'Mulai' })).toBeTruthy()
    live.stop()
    vi.unstubAllGlobals()
  })
})
