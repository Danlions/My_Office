import type { GraphEdge, GraphNode, WorkflowGraph } from './types'

export interface PositionedNode extends GraphNode {
  x: number
  y: number
}

export interface LaidOutEdge extends GraphEdge {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface LayoutResult {
  nodes: PositionedNode[]
  edges: LaidOutEdge[]
  width: number
  height: number
}

export function layoutGraph(
  graph: WorkflowGraph,
  options: { columnWidth?: number; rowHeight?: number } = {},
): LayoutResult {
  const columnWidth = options.columnWidth ?? 180
  const rowHeight = options.rowHeight ?? 64

  const columns = new Map<number, GraphNode[]>()
  let maxColumn = 0
  for (const node of graph.nodes) {
    const list = columns.get(node.column) ?? []
    list.push(node)
    columns.set(node.column, list)
    if (node.column > maxColumn) maxColumn = node.column
  }

  let maxRows = 0
  for (const list of columns.values()) {
    if (list.length > maxRows) maxRows = list.length
  }

  const height = maxRows * rowHeight
  const width = (maxColumn + 1) * columnWidth

  const nodes: PositionedNode[] = []
  for (const node of graph.nodes) {
    const list = columns.get(node.column)!
    const index = list.indexOf(node)
    const x = node.column * columnWidth + columnWidth / 2
    const y = height / 2 + (index - (list.length - 1) / 2) * rowHeight
    nodes.push({ ...node, x, y })
  }

  const positions = new Map(nodes.map((n) => [n.id, n]))
  const edges: LaidOutEdge[] = []
  for (const edge of graph.edges) {
    const from = positions.get(edge.from)
    const to = positions.get(edge.to)
    if (!from || !to) continue
    edges.push({ ...edge, x1: from.x, y1: from.y, x2: to.x, y2: to.y })
  }

  return { nodes, edges, width, height }
}
