// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { WorkflowGraph } from '../domain/types'
import { WorkflowMesh } from './WorkflowMesh'

afterEach(cleanup)

const graph: WorkflowGraph = {
  nodes: [
    { id: 'n1', label: 'Terima permintaan', kind: 'process', detail: 'detail n1', column: 0 },
    { id: 'n2', label: 'PRD', kind: 'artifact', detail: 'detail n2', column: 1 },
  ],
  edges: [{ from: 'n1', to: 'n2', label: 'hasil' }],
}

describe('WorkflowMesh', () => {
  it('menggambar node, edge, dan menandai node aktif', () => {
    const { container } = render(<WorkflowMesh graph={graph} activeNodeIds={['n1']} />)
    expect(screen.getByText('Terima permintaan')).toBeTruthy()
    expect(screen.getByText('PRD')).toBeTruthy()
    expect(container.querySelector('[data-edge="n1->n2"]')).toBeTruthy()
    expect(container.querySelector('[data-node-id="n1"]')?.getAttribute('data-active')).toBe('true')
    expect(container.querySelector('[data-node-id="n2"]')?.getAttribute('data-active')).toBe('false')
    expect(container.querySelector('[data-node-id="n1"] title')?.textContent).toBe('detail n1')
  })
})
