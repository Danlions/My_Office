import type {
  Agent,
  AgentState,
  OfficeSnapshot,
  OfficeSource,
  ScenarioStep,
  SimulationControls,
} from '../domain/types'

function initialState(agents: Agent[]): Record<string, AgentState> {
  const states: Record<string, AgentState> = {}
  for (const agent of agents) {
    states[agent.id] = { status: 'off', activeNodeIds: [] }
  }
  return states
}

export class SimulationSource implements OfficeSource, SimulationControls {
  private readonly agents: Agent[]
  private readonly steps: ScenarioStep[]
  private readonly listeners = new Set<() => void>()
  private snapshot: OfficeSnapshot
  private timer: ReturnType<typeof setTimeout> | null = null
  private timerStartedAt = 0
  private remainingMs = 0
  private stepIndex = 0

  constructor(agents: Agent[], steps: ScenarioStep[]) {
    this.agents = agents
    this.steps = steps
    this.snapshot = { agents: initialState(agents), stepTitle: null, phase: 'idle' }
  }

  getSnapshot = (): OfficeSnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  play = (): void => {
    const phase = this.snapshot.phase
    if (phase === 'running' || phase === 'waiting_approval') return
    if (phase === 'paused') {
      this.emit({ ...this.snapshot, phase: 'running' })
      this.startTimer(this.remainingMs)
      return
    }
    this.clearTimer()
    this.remainingMs = 0
    this.stepIndex = 0
    this.snapshot = { ...this.snapshot, agents: initialState(this.agents) }
    this.enterStep(0)
  }

  pause = (): void => {
    if (this.snapshot.phase !== 'running') return
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
      const elapsed = Date.now() - this.timerStartedAt
      this.remainingMs = Math.max(0, this.remainingMs - elapsed)
    }
    this.emit({ ...this.snapshot, phase: 'paused' })
  }

  reset = (): void => {
    this.clearTimer()
    this.remainingMs = 0
    this.stepIndex = 0
    this.emit({ agents: initialState(this.agents), stepTitle: null, phase: 'idle' })
  }

  approve = (): void => {
    if (this.snapshot.phase !== 'waiting_approval') return
    this.enterStep(this.stepIndex + 1)
  }

  dispose(): void {
    this.clearTimer()
    this.listeners.clear()
  }

  private emit(next: OfficeSnapshot): void {
    this.snapshot = next
    for (const listener of [...this.listeners]) listener()
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  private startTimer(ms: number): void {
    this.clearTimer()
    this.timerStartedAt = Date.now()
    this.timer = setTimeout(() => {
      this.timer = null
      this.enterStep(this.stepIndex + 1)
    }, ms)
  }

  private enterStep(index: number): void {
    this.clearTimer()
    if (index >= this.steps.length) {
      this.stepIndex = this.steps.length
      this.emit({ ...this.snapshot, phase: 'finished' })
      return
    }
    this.stepIndex = index
    const step = this.steps[index]!
    const nextAgents: Record<string, AgentState> = { ...this.snapshot.agents }
    for (const change of step.changes) {
      nextAgents[change.agentId] = {
        status: change.status,
        activeNodeIds: [...change.activeNodeIds],
        ...(change.note !== undefined ? { note: change.note } : {}),
      }
    }
    if (step.waitForApproval) {
      this.emit({ agents: nextAgents, stepTitle: step.title, phase: 'waiting_approval' })
      return
    }
    this.remainingMs = step.durationMs
    this.emit({ agents: nextAgents, stepTitle: step.title, phase: 'running' })
    this.startTimer(step.durationMs)
  }
}
