import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AGENTS } from './data/agents'
import { SCENARIO } from './data/scenario'
import { validateAgents, validateScenario } from './domain/validate'
import { securityMonitor } from './security/securityMonitor'
import { SimulationSource } from './simulation/SimulationSource'
import './styles.css'

const validationErrors = [
  ...validateAgents(AGENTS),
  ...validateScenario(SCENARIO, AGENTS),
]

securityMonitor.setIntegrity(validationErrors.length === 0, validationErrors)

const root = createRoot(document.getElementById('root')!)

if (validationErrors.length > 0) {
  root.render(
    <StrictMode>
      <main className="integrity-error-screen">
        <div className="lock-card" role="alert">
          <h1 className="lock-card__title">Validasi Data Gagal</h1>
          <p className="lock-card__desc">
            Aplikasi dihentikan sebelum berjalan karena ditemukan kesalahan integritas data konfigurasi agen:
          </p>
          <ul className="security-log-list">
            {validationErrors.map((err) => (
              <li key={err} className="security-log-item security-log-item--block">
                {err}
              </li>
            ))}
          </ul>
        </div>
      </main>
    </StrictMode>,
  )
} else {
  const source = new SimulationSource(AGENTS, SCENARIO)
  root.render(
    <StrictMode>
      <App source={source} controls={source} />
    </StrictMode>,
  )
}
