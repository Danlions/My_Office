import { useEffect, useState } from 'react'
import { AGENTS } from './data/agents'
import type { OfficeSource, SimulationControls } from './domain/types'
import { AgentPopup } from './ui/AgentPopup'
import { OfficeCanvas } from './ui/OfficeCanvas'
import { SimulationBar } from './ui/SimulationBar'
import { StatusLegend } from './ui/StatusLegend'
import { useOfficeSnapshot } from './ui/useOfficeSnapshot'

interface AppProps {
  source: OfficeSource
  controls?: SimulationControls
}

export default function App({ source, controls }: AppProps) {
  const snapshot = useOfficeSnapshot(source)
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedAgentId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const selectedAgent = selectedAgentId ? AGENTS.find((a) => a.id === selectedAgentId) ?? null : null
  const selectedState = selectedAgent ? snapshot.agents[selectedAgent.id] : undefined

  return (
    <main className="app">
      <header className="app-header">
        <h1 className="app-title">Agent Office</h1>
        <p className="app-hint">Klik monitor untuk melihat detail agen</p>
      </header>
      <OfficeCanvas
        agents={AGENTS}
        states={snapshot.agents}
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
      {controls && <SimulationBar snapshot={snapshot} controls={controls} />}
    </main>
  )
}
