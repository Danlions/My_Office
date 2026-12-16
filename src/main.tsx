import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AGENTS } from './data/agents'
import { SCENARIO } from './data/scenario'
import { SimulationSource } from './simulation/SimulationSource'
import './styles.css'

const source = new SimulationSource(AGENTS, SCENARIO)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App source={source} controls={source} />
  </StrictMode>,
)
