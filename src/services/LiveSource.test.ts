import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AGENTS } from '../data/agents'
import { localizeAgentNote } from '../i18n/translations'
import { LiveSource } from './LiveSource'

let reply: () => Promise<Response>
let live: LiveSource
const answer = (body: unknown) => async () => new Response(JSON.stringify(body))
const entry = { app: 'Claude Code', project: 'EnviMesh', status: 'waiting_approval', act: 'edit', target: 'App.tsx' }

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', vi.fn(() => reply()))
  live = new LiveSource(AGENTS)
})
afterEach(() => {
  live.stop()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('mengikuti bridge, mengabaikan data aneh, dan kembali santai saat bridge mati', async () => {
  reply = answer({ ok: true, agents: { '02-software-web': entry, '03-ui-ux': { status: 'hacked' }, asing: entry }, tasks: [entry, 5], finishedToday: 2 })
  live.start()
  live.start()
  await vi.advanceTimersByTimeAsync(10)
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(live.getInfo()).toMatchObject({ connected: true, finishedToday: 2 })
  expect(live.getInfo().tasks).toHaveLength(1)

  const { agents } = live.getSnapshot()
  expect(Object.keys(agents)).toHaveLength(AGENTS.length)
  expect(agents['03-ui-ux']!.status).toBe('off')
  const note = agents['02-software-web']!.note
  expect(note).toBe('[EnviMesh] Menunggu jawabanmu di Claude Code: Mengedit App.tsx')
  expect(localizeAgentNote(note, 'en')).toBe('[EnviMesh] Waiting for your answer in Claude Code: Editing App.tsx')

  const listener = vi.fn()
  live.subscribe(listener)
  await vi.advanceTimersByTimeAsync(1000)
  expect(listener).not.toHaveBeenCalled()

  reply = () => Promise.reject(new Error('mati'))
  await vi.advanceTimersByTimeAsync(1000)
  expect(live.getInfo().connected).toBe(false)
  expect(live.getSnapshot().agents['02-software-web']!.status).toBe('off')
})
