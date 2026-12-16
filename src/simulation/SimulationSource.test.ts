import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Agent, ScenarioStep } from '../domain/types'
import { SimulationSource } from './SimulationSource'

function makeAgent(id: string): Agent {
  return {
    id, name: id, role: 'r', summary: 's', desk: { x: 0, z: 0 },
    graph: { nodes: [{ id: 'n1', label: 'N1', kind: 'process', detail: 'd', column: 0 }], edges: [] },
  }
}
const agents = [makeAgent('orchestrator')]
const steps: ScenarioStep[] = [
  { id: 'a', title: 'Langkah A', durationMs: 1000, changes: [{ agentId: 'orchestrator', status: 'working', activeNodeIds: ['n1'], note: 'sedang A' }] },
  { id: 'b', title: 'Langkah B', durationMs: 0, waitForApproval: true, changes: [{ agentId: 'orchestrator', status: 'waiting_approval', activeNodeIds: ['n1'] }] },
  { id: 'c', title: 'Langkah C', durationMs: 500, changes: [{ agentId: 'orchestrator', status: 'done', activeNodeIds: ['n1'], note: 'selesai' }] },
]

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('SimulationSource', () => {
  it('mulai idle: semua agen off, snapshot stabil', () => {
    const s = new SimulationSource(agents, steps)
    const snap = s.getSnapshot()
    expect(snap).toMatchObject({ phase: 'idle', stepTitle: null })
    expect(snap.agents.orchestrator).toEqual({ status: 'off', activeNodeIds: [] })
    expect(s.getSnapshot()).toBe(snap)
  })

  it('play menjalankan langkah, berhenti di waitForApproval, approve melanjutkan sampai finished', () => {
    const s = new SimulationSource(agents, steps)
    s.play()
    expect(s.getSnapshot()).toMatchObject({ phase: 'running', stepTitle: 'Langkah A' })
    expect(s.getSnapshot().agents.orchestrator).toEqual({ status: 'working', activeNodeIds: ['n1'], note: 'sedang A' })
    vi.advanceTimersByTime(1000)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
    expect(s.getSnapshot().agents.orchestrator).toEqual({ status: 'waiting_approval', activeNodeIds: ['n1'] })
    vi.advanceTimersByTime(10_000)
    expect(s.getSnapshot().stepTitle).toBe('Langkah B')
    s.approve()
    expect(s.getSnapshot()).toMatchObject({ phase: 'running', stepTitle: 'Langkah C' })
    vi.advanceTimersByTime(500)
    expect(s.getSnapshot()).toMatchObject({ phase: 'finished', stepTitle: 'Langkah C' })
    expect(s.getSnapshot().agents.orchestrator!.status).toBe('done')
  })

  it('pause mempertahankan sisa waktu langkah', () => {
    const s = new SimulationSource(agents, steps)
    s.play(); vi.advanceTimersByTime(400); s.pause()
    expect(s.getSnapshot().phase).toBe('paused')
    vi.advanceTimersByTime(5000)
    expect(s.getSnapshot().stepTitle).toBe('Langkah A')
    s.play(); vi.advanceTimersByTime(599)
    expect(s.getSnapshot().stepTitle).toBe('Langkah A')
    vi.advanceTimersByTime(1)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
  })

  it('perintah yang tidak berlaku adalah no-op (tanpa timer ganda)', () => {
    const s = new SimulationSource(agents, steps)
    s.pause(); s.approve()
    expect(s.getSnapshot().phase).toBe('idle')
    s.play(); s.play(); s.approve()
    expect(s.getSnapshot().phase).toBe('running')
    vi.advanceTimersByTime(1000)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
    s.play(); s.pause(); vi.advanceTimersByTime(2000)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
  })

  it('reset kapan pun menghentikan timer dan mengembalikan semua ke awal', () => {
    const s = new SimulationSource(agents, steps)
    s.play(); vi.advanceTimersByTime(1000); s.reset()
    const snap = s.getSnapshot()
    expect(snap).toMatchObject({ phase: 'idle', stepTitle: null })
    expect(snap.agents.orchestrator).toEqual({ status: 'off', activeNodeIds: [] })
    vi.advanceTimersByTime(5000)
    expect(s.getSnapshot()).toBe(snap)
  })

  it('play saat finished mengulang dari langkah pertama', () => {
    const s = new SimulationSource(agents, steps)
    s.play(); vi.advanceTimersByTime(1000); s.approve(); vi.advanceTimersByTime(500)
    expect(s.getSnapshot().phase).toBe('finished')
    s.play()
    expect(s.getSnapshot()).toMatchObject({ phase: 'running', stepTitle: 'Langkah A' })
  })

  it('subscribe memberi tahu perubahan dan berhenti setelah unsubscribe', () => {
    const s = new SimulationSource(agents, steps)
    const listener = vi.fn()
    const unsub = s.subscribe(listener)
    s.play(); expect(listener).toHaveBeenCalledTimes(1)
    s.pause(); expect(listener).toHaveBeenCalledTimes(2)
    unsub(); s.play(); expect(listener).toHaveBeenCalledTimes(2)
  })
})
