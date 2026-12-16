import { getStatusDisplay } from '../domain/statusPresentation'
import type { Agent, AgentState, NodeKind } from '../domain/types'
import { WorkflowMesh } from './WorkflowMesh'

interface AgentPopupProps {
  agent: Agent
  state: AgentState
  onClose: () => void
}

const KIND_LEGEND: { kind: NodeKind; label: string }[] = [
  { kind: 'software', label: 'Software' },
  { kind: 'process', label: 'Proses' },
  { kind: 'artifact', label: 'Artefak' },
  { kind: 'handoff', label: 'Serah terima' },
]

export function AgentPopup({ agent, state, onClose }: AgentPopupProps) {
  const display = getStatusDisplay(state.status)

  return (
    <aside role="dialog" aria-label={`Detail ${agent.name}`} className="agent-popup">
      <header className="agent-popup__header">
        <div>
          <h2 className="agent-popup__name">{agent.name}</h2>
          <p className="agent-popup__role">{agent.role}</p>
        </div>
        <button type="button" className="agent-popup__close" onClick={onClose} aria-label="Tutup">
          Tutup
        </button>
      </header>

      <span
        className="agent-popup__badge"
        data-testid="status-badge"
        style={{ background: display.color }}
      >
        {display.symbol} {display.label}
      </span>

      <p className="agent-popup__summary">{agent.summary}</p>

      {state.note ? <p className="agent-popup__note">{state.note}</p> : null}

      <section className="agent-popup__mesh" aria-label="Mesh alur kerja">
        <div className="agent-popup__mesh-head">
          <h3>Mesh alur kerja</h3>
          <ul className="mesh-kind-legend" aria-label="Legenda jenis node">
            {KIND_LEGEND.map((item) => (
              <li key={item.kind} className={`mesh-kind mesh-kind--${item.kind}`}>
                <span className="mesh-kind__dot" aria-hidden="true" />
                {item.label}
              </li>
            ))}
          </ul>
        </div>
        <WorkflowMesh graph={agent.graph} activeNodeIds={state.activeNodeIds} />
      </section>
    </aside>
  )
}
