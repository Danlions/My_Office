import type { Agent, AgentState, AgentStatus, OfficeSnapshot, OfficeSource } from '../domain/types'
import { DEFAULT_BRIDGE_URL, isAllowedLocalBridgeUrl } from './localBridgeClient'

export interface LiveTask {
  app: string
  project: string
  status: AgentStatus
  /** What is being done, in Indonesian like every other agent note */
  note: string
}

export interface LiveInfo {
  connected: boolean
  tasks: LiveTask[]
  finishedToday: number
}

interface LiveEntry {
  app: string
  project: string
  status: AgentStatus
  act: string
  target?: string
}

const POLL_MS = 1000
const RETRY_MS = 5000
const TIMEOUT_MS = 3000
const STATUSES: readonly string[] = ['off', 'ready', 'working', 'done', 'error', 'waiting_approval']

const ACTIONS: Record<string, string> = {
  think: 'Berpikir',
  lead: 'Memimpin tugas',
  delegate: 'Membagi tugas',
  edit: 'Mengedit',
  read: 'Membaca',
  search: 'Mencari di web',
  command: 'Menjalankan perintah',
  release: 'Menyimpan dan merilis',
  audit: 'Memeriksa keamanan',
  test: 'Menjalankan tes',
  render: 'Merender',
  flash: 'Mengerjakan firmware',
  build: 'Membangun aplikasi',
  tidy: 'Merapikan file',
  skill: 'Memakai skill',
  tool: 'Memakai alat MCP',
}

export function describeLive(entry: LiveEntry): string {
  const prefix = entry.project ? `[${entry.project}] ` : ''
  if (entry.status === 'error') return `${prefix}Berhenti karena error di ${entry.app}`
  const action = ACTIONS[entry.act] ?? ACTIONS.think!
  const text = entry.target ? `${action} ${entry.target}` : action
  return entry.status === 'waiting_approval' ? `${prefix}Menunggu jawabanmu di ${entry.app}: ${text}` : `${prefix}${text}`
}

function isEntry(value: unknown): value is LiveEntry {
  const entry = value as Partial<LiveEntry> | null
  return (
    typeof entry === 'object' && entry !== null &&
    typeof entry.app === 'string' && typeof entry.project === 'string' && typeof entry.act === 'string' &&
    STATUSES.includes(entry.status as string) &&
    (entry.target === undefined || typeof entry.target === 'string')
  )
}

/** Workflow nodes to light up in the pop up for a status */
function activeNodes(agent: Agent, status: AgentStatus): string[] {
  const { nodes } = agent.graph
  const kind = status === 'done' ? 'handoff' : status === 'ready' ? 'software' : 'process'
  const node =
    (status === 'waiting_approval' && nodes.find((n) => n.id === 'pr-approval')) || nodes.find((n) => n.kind === kind)
  return node ? [node.id] : []
}

/** What the coding agents on this computer are really doing, as reported by the local bridge. */
export class LiveSource implements OfficeSource {
  private readonly listeners = new Set<() => void>()
  private snapshot: OfficeSnapshot
  private info: LiveInfo = { connected: false, tasks: [], finishedToday: 0 }
  private timer: ReturnType<typeof setTimeout> | null = null
  private active = false
  private lastBody = ''

  constructor(
    private readonly agents: Agent[],
    private readonly bridgeUrl = DEFAULT_BRIDGE_URL,
  ) {
    this.snapshot = this.toSnapshot({})
  }

  getSnapshot = (): OfficeSnapshot => this.snapshot
  getInfo = (): LiveInfo => this.info

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  start = (): void => {
    if (this.active || !isAllowedLocalBridgeUrl(this.bridgeUrl)) return
    this.active = true
    void this.poll()
  }

  stop = (): void => {
    this.active = false
    if (this.timer !== null) clearTimeout(this.timer)
    this.timer = null
  }

  private async poll(): Promise<void> {
    const body = await this.fetchBody()
    if (!this.active) return
    this.apply(body)
    // Two starts in a row must not leave two loops running
    if (this.timer !== null) clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.poll(), this.info.connected ? POLL_MS : RETRY_MS)
  }

  private async fetchBody(): Promise<string | null> {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const res = await fetch(`${this.bridgeUrl}/api/live`, { signal: controller.signal })
      return res.ok ? await res.text() : null
    } catch {
      return null
    } finally {
      clearTimeout(timeout)
    }
  }

  private apply(body: string | null): void {
    if (body !== null && body === this.lastBody && this.info.connected) return
    let data: { agents?: Record<string, unknown>; tasks?: unknown[]; finishedToday?: number } | null = null
    try {
      data = body === null ? null : JSON.parse(body)
    } catch {
      // Something else answers on this port
    }
    if (!data || typeof data.agents !== 'object' || data.agents === null) {
      if (!this.info.connected) return
      this.lastBody = ''
      this.info = { connected: false, tasks: [], finishedToday: 0 }
      this.snapshot = this.toSnapshot({})
    } else {
      this.lastBody = body!
      this.info = {
        connected: true,
        tasks: (Array.isArray(data.tasks) ? data.tasks : [])
          .filter(isEntry)
          .map((entry) => ({ app: entry.app, project: entry.project, status: entry.status, note: describeLive(entry) })),
        finishedToday: Number(data.finishedToday) || 0,
      }
      this.snapshot = this.toSnapshot(data.agents)
    }
    for (const listener of [...this.listeners]) listener()
  }

  private toSnapshot(entries: Record<string, unknown>): OfficeSnapshot {
    const agents: Record<string, AgentState> = {}
    for (const agent of this.agents) {
      const entry = Object.hasOwn(entries, agent.id) ? entries[agent.id] : undefined
      agents[agent.id] = isEntry(entry)
        ? { status: entry.status, activeNodeIds: activeNodes(agent, entry.status), note: describeLive(entry) }
        : { status: 'off', activeNodeIds: [] }
    }
    return { agents, stepTitle: null, phase: null }
  }
}

/** The bridge is only looked for on its own when the page itself was opened from this computer. */
export function isLocalPage(hostname = window.location.hostname): boolean {
  return hostname === '127.0.0.1' || hostname === 'localhost'
}
