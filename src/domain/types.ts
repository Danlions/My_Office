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

/** `listed`: switched on, but nobody could tell whether it connects */
export type McpHealthStatus = 'healthy' | 'listed' | 'login' | 'error' | 'off'

/** `busy`: another program already uses the server, which allows only one at a time */
export type McpAppState = 'connected' | 'busy' | 'listed' | 'login' | 'failed' | 'off'

/** A coding app that has the server in its settings, and how the server does there */
export interface McpApp {
  name: string
  state: McpAppState
}

/** `spec`: the agent's own file names the server; `design`: paired by this office only */
export interface McpAgentLink {
  id: string
  source: 'spec' | 'design'
}

export interface McpServerNode {
  id: string
  name: string
  category: string
  summary: string
  apps: readonly McpApp[]
  agents: readonly McpAgentLink[]
  /** Why it did not connect when it was last checked by hand */
  trouble?: string
  initialStatus: McpHealthStatus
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
