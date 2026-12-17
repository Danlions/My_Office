export type AgentStatus = 'off' | 'ready' | 'working' | 'done' | 'error' | 'waiting_approval'

export type NodeKind = 'software' | 'process' | 'artifact' | 'handoff'

export interface GraphNode {
  id: string
  label: string
  kind: NodeKind
  detail: string
  column: number
}

export interface GraphEdge {
  from: string
  to: string
  label?: string
}

export interface WorkflowGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface DeskPosition {
  x: number
  z: number
}

export interface AgentSkill {
  id: string
  name: string
  source: string
  summary: string
}

export interface TeamDefinition {
  id: string
  name: string
  roomId: string
  accent: string
}

export interface Agent {
  id: string
  name: string
  role: string
  summary: string
  desk: DeskPosition
  graph: WorkflowGraph
  teamId?: string
  teamName?: string
  roomId?: string
  specFile?: string
  skills?: AgentSkill[]
}

export type McpHealthStatus = 'healthy' | 'error'

export interface McpServerNode {
  id: string
  name: string
  category: string
  endpoint: string
  initialStatus: McpHealthStatus
  latencyMs: number | null
  healthyLatencyMs?: number
  errorLatencyMs?: number | null
  uptime: string
  healthyUptime?: string
  errorUptime?: string
  summary: string
  errorCode?: string
  diagnostic: string
  healthyDiagnostic?: string
  errorDiagnostic?: string
  position: DeskPosition
  rotationY: number
}

export type SimulationPhase = 'idle' | 'running' | 'paused' | 'waiting_approval' | 'finished'

export interface AgentState {
  status: AgentStatus
  activeNodeIds: string[]
  note?: string
}

export interface OfficeSnapshot {
  agents: Record<string, AgentState>
  stepTitle: string | null
  phase: SimulationPhase | null
}

export interface AgentChange {
  agentId: string
  status: AgentStatus
  activeNodeIds: string[]
  note?: string
}

export interface ScenarioStep {
  id: string
  title: string
  durationMs: number
  changes: AgentChange[]
  waitForApproval?: boolean
}

export interface OfficeSource {
  getSnapshot(): OfficeSnapshot
  subscribe(listener: () => void): () => void
}

export interface SimulationControls {
  play(): void
  pause(): void
  reset(): void
  approve(): void
}
