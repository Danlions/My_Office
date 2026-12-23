import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AGENTS } from './data/agents'
import { SCENARIO } from './data/scenario'
import { validateAgents, validateScenario } from './domain/validate'
import { isLocalPage, LiveSource } from './services/LiveSource'
import { SimulationSource } from './simulation/SimulationSource'
import './styles.css'

const validationErrors = [
  ...validateAgents(AGENTS),
  ...validateScenario(SCENARIO, AGENTS),
]

const root = createRoot(document.getElementById('root')!)

if (validationErrors.length > 0) {
  root.render(
    <StrictMode>
      <main style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
        <div role="alert">
          <h1>Validasi Data Gagal</h1>
          <p>Aplikasi dihentikan karena kesalahan integritas konfigurasi agen:</p>
          <ul>
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      </main>
    </StrictMode>,
  )
} else {
  const source = new SimulationSource(AGENTS, SCENARIO)
  const live = new LiveSource(AGENTS)
  if (isLocalPage()) live.start()
  root.render(
    <StrictMode>
      <App source={source} controls={source} live={live} />
    </StrictMode>,
  )
}
