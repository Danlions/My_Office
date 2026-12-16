import type { OfficeSnapshot, SimulationControls, SimulationPhase } from '../domain/types'

interface SimulationBarProps {
  snapshot: OfficeSnapshot
  controls: SimulationControls
}

const PHASE_LABEL: Record<SimulationPhase, string> = {
  idle: 'Siap',
  running: 'Berjalan',
  paused: 'Dijeda',
  waiting_approval: 'Menunggu approval',
  finished: 'Selesai',
}

export function SimulationBar({ snapshot, controls }: SimulationBarProps) {
  const phase = snapshot.phase
  const stepText = snapshot.stepTitle ?? (phase === 'finished' ? 'Selesai' : 'Siap dijalankan')
  const phaseText = phase ? PHASE_LABEL[phase] : 'Siap'

  return (
    <section className="simulation-bar" aria-label="Kontrol simulasi">
      <div className="simulation-bar__info">
        <span className={`simulation-bar__phase simulation-bar__phase--${phase ?? 'idle'}`}>
          {phaseText}
        </span>
        <span className="simulation-bar__step">{stepText}</span>
      </div>
      <div className="simulation-bar__actions">
        {phase === 'running' && (
          <button type="button" className="sim-btn sim-btn--primary" onClick={() => controls.pause()}>
            Jeda
          </button>
        )}
        {phase === 'paused' && (
          <button type="button" className="sim-btn sim-btn--primary" onClick={() => controls.play()}>
            Lanjut
          </button>
        )}
        {(phase === 'idle' || phase === 'finished' || phase === null) && (
          <button type="button" className="sim-btn sim-btn--primary" onClick={() => controls.play()}>
            Mulai
          </button>
        )}
        {phase === 'waiting_approval' && (
          <button type="button" className="sim-btn sim-btn--approve" onClick={() => controls.approve()}>
            Setujui
          </button>
        )}
        <button
          type="button"
          className="sim-btn"
          onClick={() => controls.reset()}
          disabled={phase === 'idle'}
        >
          Reset
        </button>
      </div>
    </section>
  )
}
