import { describe, expect, it } from 'vitest'
import type { Agent } from './types'
import { validateAgents } from './validate'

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
