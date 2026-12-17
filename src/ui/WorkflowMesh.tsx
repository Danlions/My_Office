import { layoutGraph } from '../domain/graphLayout'
import type { WorkflowGraph } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'

interface WorkflowMeshProps {
  graph: WorkflowGraph
  activeNodeIds: string[]
}

const NODE_HALF_WIDTH = 70
const NODE_HALF_HEIGHT = 20

function trimToRects(x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const length = Math.hypot(dx, dy)
  if (length === 0) return { x1, y1, x2, y2 }
  const ux = dx / length
  const uy = dy / length
  const kx = Math.abs(ux) > 0 ? NODE_HALF_WIDTH / Math.abs(ux) : Infinity
  const ky = Math.abs(uy) > 0 ? NODE_HALF_HEIGHT / Math.abs(uy) : Infinity
  const k = Math.min(kx, ky) + 4
  if (length <= k * 2) return { x1, y1, x2, y2 }
  return { x1: x1 + ux * k, y1: y1 + uy * k, x2: x2 - ux * k, y2: y2 - uy * k }
}

export function WorkflowMesh({ graph, activeNodeIds }: WorkflowMeshProps) {
  const { t } = useLanguage()
  const layout = layoutGraph(graph, { columnWidth: 240, rowHeight: 76 })
  const active = new Set(activeNodeIds)

  return (
    <svg
      className="workflow-mesh"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      role="img"
      aria-label={t.popupMeshAria}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <marker
          id="mesh-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
        </marker>
      </defs>

      <g className="mesh-edges">
        {layout.edges.map((edge) => {
          const line = trimToRects(edge.x1, edge.y1, edge.x2, edge.y2)
          const vertical = Math.abs(edge.x2 - edge.x1) < 1
          const midX = (line.x1 + line.x2) / 2
          const midY = (line.y1 + line.y2) / 2
          const labelX = vertical ? midX + 12 : midX
          const labelY = vertical ? midY : midY - 8
          return (
            <g key={`${edge.from}->${edge.to}`} className="mesh-edge" data-edge={`${edge.from}->${edge.to}`}>
              <line
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                markerEnd="url(#mesh-arrow)"
              />
              {edge.label ? (
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor={vertical ? 'start' : 'middle'}
                  dominantBaseline="central"
                >
                  {edge.label}
                </text>
              ) : null}
            </g>
          )
        })}
      </g>

      <g className="mesh-nodes">
        {layout.nodes.map((node) => {
          const isActive = active.has(node.id)
          return (
            <g
              key={node.id}
              data-node-id={node.id}
              data-kind={node.kind}
              data-active={isActive ? 'true' : 'false'}
              className={`mesh-node mesh-node--${node.kind}`}
            >
              <rect
                x={node.x - NODE_HALF_WIDTH}
                y={node.y - NODE_HALF_HEIGHT}
                width={NODE_HALF_WIDTH * 2}
                height={NODE_HALF_HEIGHT * 2}
                rx={8}
              />
              <text x={node.x} y={node.y} textAnchor="middle" dominantBaseline="central">
                {node.label}
              </text>
              <title>{node.detail}</title>
            </g>
          )
        })}
      </g>
    </svg>
  )
}
