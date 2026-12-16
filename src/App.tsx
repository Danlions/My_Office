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
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const setStatus = (status: AgentStatus) => {
    setStates((prev) => ({ ...prev, orchestrator: { status, activeNodeIds: [] } }))
  }
  const current = states.orchestrator?.status ?? 'off'
  const selectedAgent = selectedAgentId ? AGENTS.find((a) => a.id === selectedAgentId) ?? null : null

  return (
    <main className="app">
      <header className="app-header">
        <h1 className="app-title">Agent Office</h1>
        <p className="app-hint">Terpilih: {selectedAgent ? selectedAgent.name : '—'}</p>
      </header>
      <OfficeCanvas
        agents={AGENTS}
        states={states}
        selectedAgentId={selectedAgentId}
        onSelectAgent={setSelectedAgentId}
      />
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
