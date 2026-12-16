import { describe, expect, it } from 'vitest'
import type { WorkflowGraph } from './types'
import { layoutGraph } from './graphLayout'

const graph: WorkflowGraph = {
  nodes: [
    { id: 'a', label: 'A', kind: 'software', detail: '', column: 0 },
    { id: 'b', label: 'B', kind: 'process', detail: '', column: 0 },
    { id: 'c', label: 'C', kind: 'artifact', detail: '', column: 1 },
  ],
  edges: [{ from: 'a', to: 'c', label: 'kirim' }, { from: 'c', to: 'hilang' }],
}

describe('layoutGraph', () => {
  it('menempatkan node per kolom, simetris vertikal', () => {
    const r = layoutGraph(graph)
    expect(r.width).toBe(360)
    expect(r.height).toBe(128)
    const byId = Object.fromEntries(r.nodes.map((n) => [n.id, n]))
    expect(byId.a).toMatchObject({ x: 90, y: 32 })
    expect(byId.b).toMatchObject({ x: 90, y: 96 })
    expect(byId.c).toMatchObject({ x: 270, y: 64 })
  })
  it('meneruskan koordinat node ke edge dan melewati edge yang node-nya tak ada', () => {
    const r = layoutGraph(graph)
    expect(r.edges).toEqual([{ from: 'a', to: 'c', label: 'kirim', x1: 90, y1: 32, x2: 270, y2: 64 }])
  })
})
