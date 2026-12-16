import { useState } from 'react'
import { AGENTS } from './data/agents'
import { STATUS_ORDER, getStatusDisplay } from './domain/statusPresentation'
import type { AgentState, AgentStatus } from './domain/types'
import { OfficeCanvas } from './ui/OfficeCanvas'
import { StatusLegend } from './ui/StatusLegend'

function initialStates(): Record<string, AgentState> {
  return Object.fromEntries(
    AGENTS.map((agent): [string, AgentState] => [agent.id, { status: 'off', activeNodeIds: [] }]),
  )
}

export default function App() {
  const [states, setStates] = useState<Record<string, AgentState>>(initialStates)
  const setStatus = (status: AgentStatus) => {
    setStates((prev) => ({ ...prev, orchestrator: { status, activeNodeIds: [] } }))
  }
  const current = states.orchestrator?.status ?? 'off'

  return (
    <main className="app">
      <header className="app-header">
        <h1 className="app-title">Agent Office</h1>
        <p className="app-hint">Klik monitor untuk melihat detail agen</p>
      </header>
      <OfficeCanvas agents={AGENTS} states={states} />
      <StatusLegend />
      <section className="debug-panel" aria-label="Panel debug status">
        {STATUS_ORDER.map((status) => {
          const display = getStatusDisplay(status)
          return (
            <button
              key={status}
              type="button"
              aria-pressed={current === status}
              onClick={() => setStatus(status)}
            >
              Status: {display.label}
            </button>
          )
        })}
      </section>
    </main>
  )
}
