import { useMemo, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { getLocalizedStatusDisplay } from '../domain/statusPresentation'
import type { Agent, AgentState, McpHealthStatus } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeAgent, localizeAgentNote } from '../i18n/translations'
import { Icon } from './Icon'
import {
  sanitizeFolderName,
  type AgentTaskSession,
  type ProjectFolder,
} from '../services/localBridgeClient'

type PanelTab = 'monitor' | 'chat' | 'folder'

interface CommandPanelProps {
  agents: Agent[]
  states: Record<string, AgentState>
  /** Tasks finished in the scenario, including those of agents that are idle again */
  finishedTasks: number
  mcpStatuses: Record<string, McpHealthStatus>
  folders: ProjectFolder[]
  sessions: AgentTaskSession[]
  bridgeConnected: boolean
  bridgeRootDir?: string
  mode: 'live' | 'simulation'
  onModeChange: (mode: 'live' | 'simulation') => void
  onDispatchPrompt: (agentId: string, folder: ProjectFolder, prompt: string) => void
  onAddCustomFolder: (name: string) => void
  onRefreshBridge: () => void
  onSelectAgent: (agentId: string) => void
  onClose: () => void
}

export function CommandPanel({
  agents,
  states,
  finishedTasks,
  mcpStatuses,
  folders,
  sessions,
  bridgeConnected,
  bridgeRootDir,
  mode,
  onModeChange,
  onDispatchPrompt,
  onAddCustomFolder,
  onRefreshBridge,
  onSelectAgent,
  onClose,
}: CommandPanelProps) {
  const { locale } = useLanguage()
  const isEn = locale === 'en'

  const [tab, setTab] = useState<PanelTab>('monitor')
  const [targetAgentId, setTargetAgentId] = useState<string>(agents[0]?.id ?? '00-orchestrator')
  const [targetFolderId, setTargetFolderId] = useState<string>(folders[0]?.id ?? 'my-office')
  const [promptText, setPromptText] = useState<string>('')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [newFolderInput, setNewFolderInput] = useState<string>('')

  const metrics = useMemo(() => {
    let activeAgents = 0
    let runningTasks = 0
    let criticalCount = 0
    let waitingCount = 0

    for (const a of agents) {
      const st = states[a.id]?.status ?? 'off'
      if (st !== 'off') activeAgents += 1
      if (st === 'working' || st === 'ready') runningTasks += 1
      if (st === 'error') criticalCount += 1
      if (st === 'waiting_approval') waitingCount += 1
    }

    const mcpErrors = Object.values(mcpStatuses).filter((s) => s === 'error').length
    const mcpLogins = Object.values(mcpStatuses).filter((s) => s === 'login').length
    const totalTracked = Math.max(1, runningTasks + finishedTasks + waitingCount)
    const progress = Math.round((finishedTasks / totalTracked) * 100)

    return {
      activeAgents,
      runningTasks: runningTasks + sessions.filter((s) => s.status === 'running').length,
      doneTasks: finishedTasks + sessions.filter((s) => s.status === 'done').length,
      progress,
      criticalCount,
      heavyCount: mcpErrors,
      mediumCount: waitingCount,
      lightCount: mcpLogins,
    }
  }, [agents, states, finishedTasks, mcpStatuses, sessions])

  const selectedFolder =
    folders.find((f) => f.id === targetFolderId) ?? folders[0] ?? {
      id: 'my-office',
      name: 'My_Office',
      path: 'd:/Project/My_Office',
      source: 'preset' as const,
    }

  const activeSession = activeSessionId
    ? sessions.find((s) => s.id === activeSessionId) ?? null
    : sessions[0] ?? null

  const handleSubmitPrompt = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = promptText.trim()
    if (!clean) return
    soundEngine.playClick()
    onDispatchPrompt(targetAgentId, selectedFolder, clean)
    setPromptText('')
    setActiveSessionId(null)
  }

  const handleAddFolder = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = sanitizeFolderName(newFolderInput)
    if (!clean) return
    soundEngine.playClick()
    onAddCustomFolder(clean)
    setNewFolderInput('')
  }

  return (
    <aside
      className="command-panel"
      role="dialog"
      aria-label={isEn ? 'Office Command Panel' : 'Panel Komando Kantor'}
    >
      <header className="command-panel__head">
        <div className="command-panel__mode-switch" role="tablist" aria-label="Mode Monitor">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'live'}
            className={`command-pill ${mode === 'live' ? 'command-pill--active' : ''}`}
            onClick={() => {
              soundEngine.playClick()
              onModeChange('live')
            }}
          >
            Live
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'simulation'}
            className={`command-pill ${mode === 'simulation' ? 'command-pill--active' : ''}`}
            onClick={() => {
              soundEngine.playClick()
              onModeChange('simulation')
            }}
          >
            {isEn ? 'Simulation' : 'Simulasi'}
          </button>
        </div>

        <button
          type="button"
          className="command-panel__close"
          onClick={() => {
            soundEngine.playClick()
            onClose()
          }}
          aria-label={isEn ? 'Close Command Panel' : 'Tutup Panel Komando'}
        >
          <Icon name="close" size={16} />
        </button>
      </header>

      <div className="command-panel__tabs" role="tablist" aria-label="Tab Panel Komando">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'monitor'}
          className={`command-tab ${tab === 'monitor' ? 'command-tab--active' : ''}`}
          onClick={() => {
            soundEngine.playClick()
            setTab('monitor')
          }}
        >
          <Icon name="users" size={15} />
          {isEn ? 'Agents' : 'Agent'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'chat'}
          className={`command-tab ${tab === 'chat' ? 'command-tab--active' : ''}`}
          onClick={() => {
            soundEngine.playClick()
            setTab('chat')
          }}
        >
          Chat
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'folder'}
          className={`command-tab ${tab === 'folder' ? 'command-tab--active' : ''}`}
          onClick={() => {
            soundEngine.playClick()
            setTab('folder')
          }}
        >
          Folder
        </button>
      </div>

      {tab === 'monitor' && (
        <div className="command-panel__body">
          <div className="command-kpi-grid">
            <div className="command-kpi">
              <strong>{metrics.activeAgents}</strong>
              <span>{isEn ? 'Active agents' : 'Agent aktif'}</span>
            </div>
            <div className="command-kpi">
              <strong>{metrics.runningTasks}</strong>
              <span>{isEn ? 'Running' : 'Tugas jalan'}</span>
            </div>
            <div className="command-kpi">
              <strong>{metrics.doneTasks}</strong>
              <span>{isEn ? 'Done' : 'Selesai'}</span>
            </div>
            <div className="command-kpi">
              <strong>{metrics.progress}%</strong>
              <span>{isEn ? 'Progress' : 'Progres'}</span>
            </div>
          </div>

          <div className="command-severity-row">
            <span className="sev sev--crit">{metrics.criticalCount} {isEn ? 'critical' : 'kritis'}</span>
            <span className="sev sev--heavy">{metrics.heavyCount} {isEn ? 'heavy' : 'berat'}</span>
            <span className="sev sev--med">{metrics.mediumCount} {isEn ? 'pending' : 'menunggu'}</span>
            <span className="sev sev--light">{metrics.lightCount} {isEn ? 'minor' : 'ringan'}</span>
          </div>

          <ul className="command-agent-list" aria-label={isEn ? 'Live agent status' : 'Status agent aktif'}>
            {agents.map((agent) => {
              const localized = localizeAgent(agent, locale)
              const st = states[agent.id]
              const display = getLocalizedStatusDisplay(st?.status ?? 'off', locale)
              const note = st?.note ? localizeAgentNote(st.note, locale) : display.label
              return (
                <li key={agent.id}>
                  <button
                    type="button"
                    className="command-agent-row"
                    onClick={() => {
                      soundEngine.playSelect()
                      onSelectAgent(agent.id)
                    }}
                  >
                    <span className="command-agent-row__dot" style={{ background: display.color }} />
                    <span className="command-agent-row__name">{localized.name}</span>
                    <span className="command-agent-row__note">{note}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {tab === 'chat' && (
        <div className="command-panel__body">
          <div className="command-sessions-row">
            <button
              type="button"
              className="command-new-btn"
              onClick={() => {
                soundEngine.playClick()
                setActiveSessionId(null)
              }}
            >
              <Icon name="plus" size={13} />
              {isEn ? 'New' : 'Baru'}
            </button>
            {sessions.slice(0, 4).map((sess) => {
              const ag = agents.find((a) => a.id === sess.agentId)
              const label = ag ? localizeAgent(ag, locale).name : sess.agentId
              return (
                <button
                  key={sess.id}
                  type="button"
                  className={`command-session-chip ${activeSession?.id === sess.id ? 'command-session-chip--active' : ''}`}
                  onClick={() => setActiveSessionId(sess.id)}
                >
                  {label} · {sess.folderName}
                </button>
              )
            })}
          </div>

          <div className="command-field-row">
            <label htmlFor="cmd-agent-select">{isEn ? 'To' : 'Ke'}</label>
            <select
              id="cmd-agent-select"
              value={targetAgentId}
              onChange={(e) => setTargetAgentId(e.target.value)}
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {localizeAgent(a, locale).name} ({a.id})
                </option>
              ))}
            </select>
          </div>

          <div className="command-field-row">
            <label htmlFor="cmd-folder-select">Folder</label>
            <select
              id="cmd-folder-select"
              value={selectedFolder.id}
              onChange={(e) => setTargetFolderId(e.target.value)}
            >
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <p className="command-hint">
            {isEn
              ? 'New task scopes the agent strictly to the selected project folder. Avoid running two tasks in the same folder simultaneously.'
              : 'Tugas baru membatasi agent hanya di folder project terpilih agar tidak bekerja di sembarang tempat. Hindari dua tugas bersamaan di folder yang sama.'}
          </p>

          <div className="command-chat-log" aria-live="polite">
            {activeSession ? (
              activeSession.messages.map((msg) => (
                <div key={msg.id} className={`command-msg command-msg--${msg.role}`}>
                  <p>{msg.text}</p>
                  <span>{msg.at}</span>
                </div>
              ))
            ) : (
              <p className="command-empty">
                {isEn
                  ? 'Write a prompt below to assign a task directly to an agent.'
                  : 'Tulis prompt di bawah untuk langsung memberi tugas ke agent.'}
              </p>
            )}
          </div>

          <form className="command-prompt-form" onSubmit={handleSubmitPrompt}>
            <textarea
              rows={2}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder={
                isEn
                  ? 'Example: Add bank transfer checkout page...'
                  : 'Contoh: Tambahin halaman pembayaran pakai transfer bank ya...'
              }
              aria-label={isEn ? 'Prompt for agent' : 'Prompt untuk agent'}
            />
            <button type="submit" className="command-send-btn">
              <Icon name="send" size={15} />
              {isEn ? 'Send' : 'Kirim'}
            </button>
          </form>
        </div>
      )}

      {tab === 'folder' && (
        <div className="command-panel__body">
          <div className={`bridge-status-card ${bridgeConnected ? 'bridge-status-card--on' : ''}`}>
            <div>
              <strong>
                {bridgeConnected
                  ? isEn
                    ? 'Local Bridge Connected'
                    : 'Local Bridge Terhubung'
                  : isEn
                    ? 'Web Simulation Mode'
                    : 'Mode Simulasi Web'}
              </strong>
              <p>
                {bridgeConnected
                  ? bridgeRootDir ?? 'http://127.0.0.1:4179'
                  : isEn
                    ? 'Open it with buka_kantor.cmd in the My_Office folder to link real work.'
                    : 'Buka lewat buka_kantor.cmd di folder My_Office untuk menghubungkan pekerjaan asli.'}
              </p>
            </div>
            <button type="button" className="command-refresh-btn" onClick={onRefreshBridge}>
              <Icon name="refresh" size={15} />
              {isEn ? 'Check' : 'Cek'}
            </button>
          </div>

          <ul className="command-folder-list">
            {folders.map((f) => (
              <li key={f.id} className="command-folder-item">
                <div>
                  <strong>{f.name}</strong>
                  <code>{f.path}</code>
                </div>
                <span className="command-folder-badge">{f.source}</span>
              </li>
            ))}
          </ul>

          <form className="command-folder-form" onSubmit={handleAddFolder}>
            <input
              type="text"
              value={newFolderInput}
              onChange={(e) => setNewFolderInput(e.target.value)}
              placeholder={isEn ? 'Add folder name...' : 'Tambah nama folder...'}
              aria-label={isEn ? 'New project folder name' : 'Nama folder project baru'}
            />
            <button type="submit" className="command-new-btn">
              <Icon name="plus" size={13} />
              {isEn ? 'Add' : 'Tambah'}
            </button>
          </form>
        </div>
      )}
    </aside>
  )
}
