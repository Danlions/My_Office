import { AGENTS } from './data/agents'
import { OfficeCanvas } from './ui/OfficeCanvas'

export default function App() {
  return (
    <main className="app">
      <h1 className="app-title">Agent Office</h1>
      <OfficeCanvas agents={AGENTS} />
    </main>
  )
}
