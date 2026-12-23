import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { soundEngine } from './audio/soundEngine'
import { AGENTS } from './data/agents'
import { getInitialMcpStatuses, MCP_SERVERS } from './data/mcpServers'
import { OFFICE_ROOMS, type RoomId } from './data/rooms'
import type { AgentState, AgentStatus, McpHealthStatus, OfficeSource, SimulationControls } from './domain/types'
import { LanguageProvider, useLanguage } from './i18n/LanguageContext'
import { getRoomLabel } from './i18n/translations'
import {
  resolveTimeMode,
  type OfficeTheme,
  type TimeMode,
} from './office3d/OfficeScene'
import {
  checkLocalBridgeHealth,
  dispatchTaskToLocalBridge,
  PRESET_PROJECT_FOLDERS,
  type AgentTaskSession,
  type ProjectFolder,
} from './services/localBridgeClient'
import { AgentPopup } from './ui/AgentPopup'
import { CommandPanel } from './ui/CommandPanel'
import { McpPopup } from './ui/McpPopup'
import { OfficeCanvas, type OfficeSceneApi } from './ui/OfficeCanvas'
import { SettingsPanel } from './ui/SettingsPanel'
import { SimulationBar } from './ui/SimulationBar'
import { StatusLegend } from './ui/StatusLegend'
import { useOfficeSnapshot } from './ui/useOfficeSnapshot'

interface AppProps {
  source: OfficeSource
  controls?: SimulationControls
}

const THEME_STORAGE_KEY = 'my_office_theme_v1'
/** How long an agent shows as working after a Command Panel prompt before returning to its scenario status. */
const PANEL_TASK_DISPLAY_MS = 8000
export const HIDE_LIGHTS_STORAGE_KEY = 'my_office_hide_lights_v1'
export const HIDE_NAMES_STORAGE_KEY = 'my_office_hide_names_v1'

function readInitialTimeMode(): TimeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'evening' || saved === 'sunset' || saved === 'auto' || saved === 'day') {
      return saved
    }
    return 'day'
  } catch {
    return 'day'
  }
}

function readBooleanStorage(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function readInitialWallpaperMode(): boolean {
  try {
    const params = new URLSearchParams(window.location.search)
    return params.get('mode') === 'wallpaper'
  } catch {
    return false
  }
}

function OfficeAppContent({ source, controls }: AppProps) {
  const { locale, toggleLocale, t } = useLanguage()
  const snapshot = useOfficeSnapshot(source)
  const audioSettings = useSyncExternalStore(soundEngine.subscribe, soundEngine.getSettings)

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const [selectedMcpId, setSelectedMcpId] = useState<string | null>(null)
  const [mcpStatuses, setMcpStatuses] = useState<Record<string, McpHealthStatus>>(getInitialMcpStatuses)
  const [selectedRoomId, setSelectedRoomId] = useState<RoomId>('overview')
  const [timeMode, setTimeMode] = useState<TimeMode>(readInitialTimeMode)
  const theme: OfficeTheme = useMemo(() => resolveTimeMode(timeMode), [timeMode])
  const [commandPanelOpen, setCommandPanelOpen] = useState<boolean>(false)
  const [commandMode, setCommandMode] = useState<'live' | 'simulation'>('simulation')
  const [folders, setFolders] = useState<ProjectFolder[]>(() => [...PRESET_PROJECT_FOLDERS])
  const [sessions, setSessions] = useState<AgentTaskSession[]>([])
  const [bridgeConnected, setBridgeConnected] = useState<boolean>(false)
  const [bridgeRootDir, setBridgeRootDir] = useState<string | undefined>(undefined)
  const [agentOverrides, setAgentOverrides] = useState<Record<string, AgentState>>({})
  const [hideLights, setHideLights] = useState<boolean>(() => readBooleanStorage(HIDE_LIGHTS_STORAGE_KEY))
  const [hideNames, setHideNames] = useState<boolean>(() => readBooleanStorage(HIDE_NAMES_STORAGE_KEY))
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false)
  const [wallpaperMode, setWallpaperMode] = useState<boolean>(readInitialWallpaperMode)
  const sceneApiRef = useRef<OfficeSceneApi | null>(null)
  const overrideTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const prevStatusesRef = useRef<Record<string, AgentStatus> | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, timeMode)
    } catch {
      // Ignore storage quota / private mode failures
    }
  }, [theme, timeMode])

  const refreshBridge = useCallback(async () => {
    const health = await checkLocalBridgeHealth()
    setBridgeConnected(health.connected)
    setBridgeRootDir(health.rootDir)
    if (health.connected && health.folders && health.folders.length > 0) {
      setFolders(health.folders)
      setCommandMode('live')
    }
  }, [])

  /** Return an agent to its scenario status and close its running Command Panel sessions. */
  const releaseAgent = useCallback((agentId: string) => {
    clearTimeout(overrideTimersRef.current.get(agentId))
    overrideTimersRef.current.delete(agentId)
    setAgentOverrides(({ [agentId]: _released, ...rest }) => rest)
    setSessions((prev) =>
      prev.map((s) => (s.agentId === agentId && s.status === 'running' ? { ...s, status: 'done' } : s)),
    )
  }, [])

  useEffect(() => {
    const timers = overrideTimersRef.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  const simulationControls = useMemo<SimulationControls | undefined>(
    () =>
      controls && {
        play: () => controls.play(),
        pause: () => controls.pause(),
        approve: () => controls.approve(),
        reset: () => {
          for (const agentId of [...overrideTimersRef.current.keys()]) releaseAgent(agentId)
          controls.reset()
        },
      },
    [controls, releaseAgent],
  )

  const handleDispatchPrompt = useCallback(
    async (agentId: string, folder: ProjectFolder, prompt: string) => {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const sessionId = `${Date.now()}-${agentId}`
      const targetAgent = AGENTS.find((a) => a.id === agentId)
      const activeNode = targetAgent?.graph.nodes[1]?.id ?? targetAgent?.graph.nodes[0]?.id

      clearTimeout(overrideTimersRef.current.get(agentId))
      overrideTimersRef.current.set(
        agentId,
        setTimeout(() => releaseAgent(agentId), PANEL_TASK_DISPLAY_MS),
      )

      // Immediately update 3D agent status & speech bubble above head
      setAgentOverrides((prev) => ({
        ...prev,
        [agentId]: {
          status: 'working',
          activeNodeIds: activeNode ? [activeNode] : [],
          note: `[${folder.name}] ${prompt}`,
        },
      }))

      let dispatchedVia: 'simulation' | 'local-bridge' = 'simulation'
      let briefFile: string | undefined
      let failed = false
      let replyText =
        locale === 'en'
          ? `Simulation: the agent acts out "${prompt}" in folder "${folder.name}". No files are changed.`
          : `Simulasi: agent memperagakan "${prompt}" di folder "${folder.name}". Tidak ada file yang diubah.`

      if (bridgeConnected && commandMode === 'live') {
        const res = await dispatchTaskToLocalBridge({
          agentId,
          folderName: folder.name,
          prompt,
        })
        if (res.ok) {
          dispatchedVia = 'local-bridge'
          briefFile = res.briefFile
          replyText =
            locale === 'en'
              ? `Dispatched via Local Bridge. Brief saved to ${res.briefFile}.`
              : `Terkirim lewat Local Bridge. Brief tersimpan di ${res.briefFile}.`
        } else {
          failed = true
          replyText =
            locale === 'en'
              ? `Local Bridge did not save the brief: ${res.error}.`
              : `Local Bridge gagal menyimpan brief: ${res.error}.`
        }
      }

      const newSession: AgentTaskSession = {
        id: sessionId,
        agentId,
        folderId: folder.id,
        folderName: folder.name,
        prompt,
        status: failed ? 'done' : 'running',
        dispatchedVia,
        briefFile,
        createdAt: nowTime,
        messages: [
          { id: `${sessionId}-u`, role: 'user', text: prompt, at: nowTime },
          { id: `${sessionId}-a`, role: 'agent', text: replyText, at: nowTime },
        ],
      }
      setSessions((prev) => [newSession, ...prev].slice(0, 12))
      if (failed) releaseAgent(agentId)
    },
    [bridgeConnected, commandMode, locale, releaseAgent],
  )

  const handleAddCustomFolder = useCallback((name: string) => {
    const id = name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')
    setFolders((prev) => {
      if (prev.some((f) => f.id === id)) return prev
      return [...prev, { id, name, path: `d:/Project/${name}`, source: 'custom' }]
    })
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(HIDE_LIGHTS_STORAGE_KEY, hideLights ? '1' : '0')
    } catch {
      // Ignore
    }
  }, [hideLights])

  useEffect(() => {
    try {
      window.localStorage.setItem(HIDE_NAMES_STORAGE_KEY, hideNames ? '1' : '0')
    } catch {
      // Ignore
    }
  }, [hideNames])

  // Play gentle procedural notification cues when agent statuses transition
  useEffect(() => {
    const currentStatuses: Record<string, AgentStatus> = {}
    for (const [id, st] of Object.entries(snapshot.agents)) {
      currentStatuses[id] = st.status
    }
    const prev = prevStatusesRef.current
    prevStatusesRef.current = currentStatuses
    if (!prev) return

    const priorityOrder: AgentStatus[] = ['error', 'waiting_approval', 'done', 'working']
    for (const priority of priorityOrder) {
      const transitioned = Object.entries(currentStatuses).some(
        ([id, st]) => st === priority && prev[id] !== st,
      )
      if (transitioned) {
        soundEngine.playStatusNotification(priority)
        break
      }
    }
  }, [snapshot.agents])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (commandPanelOpen) {
        setCommandPanelOpen(false)
      } else if (settingsOpen) {
        setSettingsOpen(false)
      } else if (selectedAgentId) {
        setSelectedAgentId(null)
      } else if (selectedMcpId) {
        setSelectedMcpId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [commandPanelOpen, settingsOpen, selectedAgentId, selectedMcpId])

  const handleSelectAgent = useCallback((id: string | null) => {
    setSelectedAgentId(id)
    if (id) setSelectedMcpId(null)
  }, [])

  const handleSelectMcp = useCallback((id: string | null) => {
    setSelectedMcpId(id)
    if (id) setSelectedAgentId(null)
  }, [])

  const handleToggleMcpStatus = useCallback((mcpId: string) => {
    setMcpStatuses((prev) => {
      const current = prev[mcpId] ?? 'healthy'
      const next: McpHealthStatus = current === 'healthy' ? 'error' : 'healthy'
      return { ...prev, [mcpId]: next }
    })
  }, [])

  const handleJumpToServerRoom = useCallback(() => {
    setSelectedRoomId('server-room')
    sceneApiRef.current?.flyToRoom('server-room')
  }, [])

  const handleResetCamera = useCallback(() => {
    setSelectedRoomId('overview')
    sceneApiRef.current?.resetView()
  }, [])

  const mergedAgentStates = useMemo(() => {
    if (Object.keys(agentOverrides).length === 0) return snapshot.agents
    return { ...snapshot.agents, ...agentOverrides }
  }, [snapshot.agents, agentOverrides])

  const selectedAgent = selectedAgentId
    ? AGENTS.find((a) => a.id === selectedAgentId) ?? null
    : null
  const selectedState = selectedAgent ? mergedAgentStates[selectedAgent.id] : undefined

  const selectedMcp = selectedMcpId
    ? MCP_SERVERS.find((s) => s.id === selectedMcpId) ?? null
    : null
  const selectedMcpStatus = selectedMcp
    ? mcpStatuses[selectedMcp.id] ?? selectedMcp.initialStatus
    : 'healthy'

  return (
    <main className={`app ${wallpaperMode ? 'app--wallpaper' : ''}`}>
      <OfficeCanvas
        agents={AGENTS}
        states={mergedAgentStates}
        selectedAgentId={selectedAgentId}
        onSelectAgent={handleSelectAgent}
        mcpStatuses={mcpStatuses}
        selectedMcpId={selectedMcpId}
        onSelectMcp={handleSelectMcp}
        theme={theme}
        wallpaperMode={wallpaperMode}
        hideLights={hideLights}
        hideNames={hideNames}
        onReadyApi={(api) => {
          sceneApiRef.current = api
        }}
      />

      {wallpaperMode ? (
        <div className="wallpaper-exit-wrap">
          <button
            type="button"
            className="hud-btn"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick()
              setWallpaperMode(false)
            }}
          >
            {t.wallpaperExit}
          </button>
        </div>
      ) : (
        <>
          <header className="app-header">
            <div className="app-brand">
              <h1 className="app-title">{t.appTitle}</h1>
              <p className="app-hint">{t.appHint}</p>
            </div>
            <nav className="hud-toolbar" aria-label={t.toolbarAria}>
              <button
                type="button"
                className={`hud-btn ${selectedAgentId === '00-orchestrator' ? 'hud-btn--active' : ''}`}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playSelect()
                  handleSelectAgent(selectedAgentId === '00-orchestrator' ? null : '00-orchestrator')
                }}
              >
                {t.orchestratorBtn}
              </button>
              <label htmlFor="room-camera-select" className="sr-only">
                {t.roomSelectAria}
              </label>
              <select
                id="room-camera-select"
                className="hud-select"
                aria-label={t.roomSelectAria}
                value={selectedRoomId}
                onMouseEnter={() => soundEngine.playHover()}
                onChange={(e) => {
                  const nextRoom = e.target.value as RoomId
                  soundEngine.playSelect()
                  setSelectedRoomId(nextRoom)
                  sceneApiRef.current?.flyToRoom(nextRoom)
                }}
              >
                {OFFICE_ROOMS.map((room) => (
                  <option key={room.id} value={room.id}>
                    {getRoomLabel(room.id, room.label, locale)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={`hud-btn ${commandPanelOpen ? 'hud-btn--active' : ''}`}
                aria-pressed={commandPanelOpen}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  setCommandPanelOpen((open) => !open)
                }}
              >
                Panel
              </button>
              <div className="hud-time-group" role="group" aria-label={locale === 'en' ? 'Time lighting mode' : 'Mode pencahayaan waktu'}>
                {(
                  [
                    ['day', locale === 'en' ? 'Day' : 'Siang'],
                    ['sunset', 'Sunset'],
                    ['evening', locale === 'en' ? 'Night' : 'Malam'],
                    ['auto', locale === 'en' ? 'Auto' : 'Otomatis'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    className={`hud-time-pill ${timeMode === m ? 'hud-time-pill--active' : ''}`}
                    aria-pressed={timeMode === m}
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => {
                      soundEngine.playClick()
                      setTimeMode(m)
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`hud-btn ${settingsOpen ? 'hud-btn--active' : ''}`}
                aria-pressed={settingsOpen}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  setSettingsOpen((open) => !open)
                }}
              >
                {t.settingsBtn}
              </button>
              <button
                type="button"
                className="hud-btn"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  handleResetCamera()
                }}
              >
                {t.resetCamera}
              </button>
              <button
                type="button"
                className="hud-btn"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  setSettingsOpen(false)
                  setSelectedAgentId(null)
                  setSelectedMcpId(null)
                  setWallpaperMode(true)
                }}
              >
                {t.wallpaperEnter}
              </button>
            </nav>
          </header>

          <SettingsPanel
            isOpen={settingsOpen}
            hideLights={hideLights}
            onToggleHideLights={() => setHideLights((prev) => !prev)}
            hideNames={hideNames}
            onToggleHideNames={() => setHideNames((prev) => !prev)}
            theme={theme}
            onToggleTheme={() => setTimeMode((prev) => (prev === 'evening' ? 'day' : 'evening'))}
            audioSettings={audioSettings}
            onJumpToServerRoom={handleJumpToServerRoom}
            onResetCamera={handleResetCamera}
            onClose={() => setSettingsOpen(false)}
          />

          {commandPanelOpen && (
            <CommandPanel
              agents={AGENTS}
              states={mergedAgentStates}
              mcpStatuses={mcpStatuses}
              folders={folders}
              sessions={sessions}
              bridgeConnected={bridgeConnected}
              bridgeRootDir={bridgeRootDir}
              mode={commandMode}
              onModeChange={setCommandMode}
              onDispatchPrompt={handleDispatchPrompt}
              onAddCustomFolder={handleAddCustomFolder}
              onRefreshBridge={refreshBridge}
              onSelectAgent={(id) => {
                handleSelectAgent(id)
              }}
              onClose={() => setCommandPanelOpen(false)}
            />
          )}

          <div className="right-rail">
            <StatusLegend />
            {selectedAgent && selectedState && (
              <AgentPopup
                key={selectedAgent.id}
                agent={selectedAgent}
                state={selectedState}
                onClose={() => setSelectedAgentId(null)}
              />
            )}
            {selectedMcp && (
              <McpPopup
                key={selectedMcp.id}
                server={selectedMcp}
                status={selectedMcpStatus}
                onToggleStatus={handleToggleMcpStatus}
                onClose={() => setSelectedMcpId(null)}
              />
            )}
          </div>

          {simulationControls && <SimulationBar snapshot={snapshot} controls={simulationControls} />}
        </>
      )}
    </main>
  )
}

export default function App(props: AppProps) {
  return (
    <LanguageProvider>
      <OfficeAppContent {...props} />
    </LanguageProvider>
  )
}
