import { describe, expect, it } from 'vitest'
import type { Agent, ScenarioStep } from './types'
import { validateAgents, validateScenario } from './validate'

function makeAgent(id: string): Agent {
  return {
    id, name: id, role: 'r', summary: 's', desk: { x: 0, z: 0 },
    graph: { nodes: [{ id: 'n1', label: 'N1', kind: 'process', detail: 'd', column: 0 }], edges: [] },
  }
}

describe('validateAgents', () => {
  it('menerima agen yang valid', () => {
    expect(validateAgents([makeAgent('a')])).toEqual([])
  })
  it('melaporkan id agen ganda', () => {
    expect(validateAgents([makeAgent('a'), makeAgent('a')])).toEqual(['id agen ganda: a'])
  })
  it('melaporkan graf kosong dan node ganda', () => {
    const kosong = makeAgent('a'); kosong.graph.nodes = []
    expect(validateAgents([kosong])).toEqual(['agen a: graf kosong'])
    const ganda = makeAgent('b'); ganda.graph.nodes.push({ ...ganda.graph.nodes[0]! })
    expect(validateAgents([ganda])).toEqual(['agen b: id node ganda: n1'])
  })
  it('melaporkan edge yang menunjuk node tak dikenal', () => {
    const a = makeAgent('a'); a.graph.edges.push({ from: 'n1', to: 'hilang' })
    expect(validateAgents([a])).toEqual(['agen a: edge n1→hilang menunjuk node tak dikenal'])
  })
})

describe('validateScenario', () => {
  const agent = makeAgent('a')
  const ok: ScenarioStep[] = [
    { id: 's1', title: 'Satu', durationMs: 100, changes: [{ agentId: 'a', status: 'working', activeNodeIds: ['n1'] }] },
    { id: 's2', title: 'Dua', durationMs: 0, waitForApproval: true, changes: [{ agentId: 'a', status: 'waiting_approval', activeNodeIds: ['n1'] }] },
  ]
  it('menerima skenario valid', () => expect(validateScenario(ok, [agent])).toEqual([]))
  it('menolak skenario kosong', () => expect(validateScenario([], [agent])).toEqual(['skenario kosong']))
  it('menolak aturan durasi', () => {
    const salah = [{ ...ok[0]!, durationMs: 0 }, { ...ok[1]!, durationMs: 5 }]
    expect(validateScenario(salah, [agent])).toEqual(['langkah s1: durationMs harus > 0', 'langkah s2: durationMs harus 0 untuk langkah approval'])
  })
  it('menolak agen dan node tak dikenal', () => {
    const salah: ScenarioStep[] = [{ id: 's1', title: 'Satu', durationMs: 100, changes: [{ agentId: 'x', status: 'working', activeNodeIds: [] }, { agentId: 'a', status: 'working', activeNodeIds: ['hilang'] }] }]
    expect(validateScenario(salah, [agent])).toEqual(['langkah s1: agen tak dikenal: x', 'langkah s1: node tak dikenal: hilang (agen a)'])
  })
  it('melaporkan id langkah ganda', () => {
    expect(validateScenario([ok[0]!, { ...ok[0]! }], [agent])).toEqual(['id langkah ganda: s1'])
  })
})
