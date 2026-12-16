import { useEffect, useState } from 'react'
import { AGENTS } from './data/agents'
import { STATUS_ORDER, getStatusDisplay } from './domain/statusPresentation'
import type { AgentState, AgentStatus } from './domain/types'
import { AgentPopup } from './ui/AgentPopup'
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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedAgentId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const setStatus = (status: AgentStatus) => {
    setStates((prev) => ({ ...prev, orchestrator: { status, activeNodeIds: [] } }))
  }
  const current = states.orchestrator?.status ?? 'off'
  const selectedAgent = selectedAgentId ? AGENTS.find((a) => a.id === selectedAgentId) ?? null : null
  const selectedState = selectedAgent ? states[selectedAgent.id] : undefined

  return (
    <main className="app">
      <header className="app-header">
        <h1 className="app-title">Agent Office</h1>
        <p className="app-hint">Klik monitor untuk melihat detail agen</p>
      </header>
      <OfficeCanvas
        agents={AGENTS}
        states={states}
        selectedAgentId={selectedAgentId}
        onSelectAgent={setSelectedAgentId}
      />
      <div className="right-rail">
        <StatusLegend />
        {selectedAgent && selectedState && (
          <AgentPopup
            agent={selectedAgent}
            state={selectedState}
            onClose={() => setSelectedAgentId(null)}
          />
        )}
      </div>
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
