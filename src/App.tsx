import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { soundEngine } from './audio/soundEngine'
import { AGENTS } from './data/agents'
import { IDLE_ACTIVITY_LABELS, type IdleActivity } from './data/idleSpots'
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
import { Icon, IconButton } from './ui/Icon'
import { McpPopup } from './ui/McpPopup'
import { OfficeCanvas, type OfficeSceneApi } from './ui/OfficeCanvas'
import { SettingsPanel } from './ui/SettingsPanel'
import { SimulationBar } from './ui/SimulationBar'
import { SkillLibraryPanel } from './ui/SkillLibraryPanel'
import { StatusLegend } from './ui/StatusLegend'
import { useOfficeSnapshot } from './ui/useOfficeSnapshot'
import { DONE_REST_MS, useRestAfterDone } from './ui/useRestAfterDone'

interface AppProps {
  source: OfficeSource
  controls?: SimulationControls
}

const THEME_STORAGE_KEY = 'my_office_theme_v1'
/** How long an agent shows as working after a Command Panel prompt before it is done. */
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
  const { locale, t } = useLanguage()
  const snapshot = useOfficeSnapshot(source)
  const audioSettings = useSyncExternalStore(soundEngine.subscribe, soundEngine.getSettings)

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const [selectedMcpId, setSelectedMcpId] = useState<string | null>(null)
  const [mcpStatuses, setMcpStatuses] = useState<Record<string, McpHealthStatus>>(getInitialMcpStatuses)
  const [selectedRoomId, setSelectedRoomId] = useState<RoomId>('overview')
  const [timeMode, setTimeMode] = useState<TimeMode>(readInitialTimeMode)
  const theme: OfficeTheme = useMemo(() => resolveTimeMode(timeMode), [timeMode])
  /** The panels share the left side of the screen, so only one is open at a time */
  const [openPanel, setOpenPanel] = useState<'command' | 'library' | 'settings' | null>(null)
  const [libraryShelfId, setLibraryShelfId] = useState<string | null>(null)
  const [activities, setActivities] = useState<Record<string, IdleActivity | null>>({})
  const [commandMode, setCommandMode] = useState<'live' | 'simulation'>('simulation')
  const [folders, setFolders] = useState<ProjectFolder[]>(() => [...PRESET_PROJECT_FOLDERS])
  const [sessions, setSessions] = useState<AgentTaskSession[]>([])
  const [bridgeConnected, setBridgeConnected] = useState<boolean>(false)
  const [bridgeRootDir, setBridgeRootDir] = useState<string | undefined>(undefined)
  const [agentOverrides, setAgentOverrides] = useState<Record<string, AgentState>>({})
  const [hideLights, setHideLights] = useState<boolean>(() => readBooleanStorage(HIDE_LIGHTS_STORAGE_KEY))
  const [hideNames, setHideNames] = useState<boolean>(() => readBooleanStorage(HIDE_NAMES_STORAGE_KEY))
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

  /** The task of the Command Panel is done: the agent stretches, then goes back to its scenario status. */
  const finishAgentTask = useCallback(
    (agentId: string) => {
      setAgentOverrides((prev) => ({ ...prev, [agentId]: { status: 'done', activeNodeIds: [] } }))
      setSessions((prev) =>
        prev.map((s) => (s.agentId === agentId && s.status === 'running' ? { ...s, status: 'done' } : s)),
      )
      overrideTimersRef.current.set(agentId, setTimeout(() => releaseAgent(agentId), DONE_REST_MS))
    },
    [releaseAgent],
  )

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
        setTimeout(() => finishAgentTask(agentId), PANEL_TASK_DISPLAY_MS),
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
    [bridgeConnected, commandMode, finishAgentTask, locale, releaseAgent],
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
      if (openPanel) {
        setOpenPanel(null)
      } else if (selectedAgentId) {
        setSelectedAgentId(null)
      } else if (selectedMcpId) {
        setSelectedMcpId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openPanel, selectedAgentId, selectedMcpId])

  const togglePanel = (panel: 'command' | 'library' | 'settings') => {
    soundEngine.playClick()
    if (panel === 'library') setLibraryShelfId(null)
    setOpenPanel((open) => (open === panel ? null : panel))
  }

  const handleSelectShelf = useCallback((shelfId: string) => {
    setLibraryShelfId(shelfId === 'catalog' ? null : shelfId)
    setOpenPanel('library')
  }, [])

  const handleActivityChange = useCallback((agentId: string, activity: IdleActivity | null) => {
    setActivities((prev) => ({ ...prev, [agentId]: activity }))
  }, [])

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

  const shownAgentStates = useRestAfterDone(mergedAgentStates)
  const finishedTasks = Object.values(snapshot.agents).filter((state) => state.status === 'done').length

  const selectedAgent = selectedAgentId
    ? AGENTS.find((a) => a.id === selectedAgentId) ?? null
    : null
  const selectedState = selectedAgent ? shownAgentStates[selectedAgent.id] : undefined

  const selectedActivity = selectedAgent ? activities[selectedAgent.id] : null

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
        states={shownAgentStates}
        selectedAgentId={selectedAgentId}
        onSelectAgent={handleSelectAgent}
        mcpStatuses={mcpStatuses}
        selectedMcpId={selectedMcpId}
        onSelectMcp={handleSelectMcp}
        theme={theme}
        wallpaperMode={wallpaperMode}
        hideLights={hideLights}
        hideNames={hideNames}
        activities={activities}
        onActivityChange={handleActivityChange}
        onSelectShelf={handleSelectShelf}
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
            <Icon name="close" size={16} />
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
              <IconButton
                icon="crown"
                label={t.orchestratorBtn}
                className={selectedAgentId === '00-orchestrator' ? 'hud-btn--active' : ''}
                aria-pressed={selectedAgentId === '00-orchestrator'}
                onClick={() => {
                  soundEngine.playSelect()
                  handleSelectAgent(selectedAgentId === '00-orchestrator' ? null : '00-orchestrator')
                }}
              />
              <div className="room-picker">
                <Icon name="pin" size={18} />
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
              </div>
              <IconButton
                icon="books"
                label={t.libraryBtn}
                className={openPanel === 'library' ? 'hud-btn--active' : ''}
                aria-pressed={openPanel === 'library'}
                onClick={() => togglePanel('library')}
              />
              <IconButton
                icon="panel"
                label={t.commandPanelBtn}
                className={openPanel === 'command' ? 'hud-btn--active' : ''}
                aria-pressed={openPanel === 'command'}
                onClick={() => togglePanel('command')}
              />
              <IconButton
                icon="resetCamera"
                label={t.resetCamera}
                onClick={() => {
                  soundEngine.playClick()
                  handleResetCamera()
                }}
              />
              <IconButton
                icon="settings"
                label={t.settingsBtn}
                className={openPanel === 'settings' ? 'hud-btn--active' : ''}
                aria-pressed={openPanel === 'settings'}
                onClick={() => togglePanel('settings')}
              />
            </nav>
          </header>

          <SettingsPanel
            isOpen={openPanel === 'settings'}
            hideLights={hideLights}
            onToggleHideLights={() => setHideLights((prev) => !prev)}
            hideNames={hideNames}
            onToggleHideNames={() => setHideNames((prev) => !prev)}
            timeMode={timeMode}
            onTimeModeChange={setTimeMode}
            onEnterWallpaper={() => {
              setOpenPanel(null)
              setSelectedAgentId(null)
              setSelectedMcpId(null)
              setWallpaperMode(true)
            }}
            audioSettings={audioSettings}
            onJumpToServerRoom={handleJumpToServerRoom}
            onResetCamera={handleResetCamera}
            onClose={() => setOpenPanel(null)}
          />

          {openPanel === 'library' && (
            <SkillLibraryPanel
              agents={AGENTS}
              shelfId={libraryShelfId}
              onSelectShelf={setLibraryShelfId}
              onOpenAgent={handleSelectAgent}
              onClose={() => setOpenPanel(null)}
            />
          )}

          {openPanel === 'command' && (
            <CommandPanel
              agents={AGENTS}
              states={shownAgentStates}
              finishedTasks={finishedTasks}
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
              onClose={() => setOpenPanel(null)}
            />
          )}

          <div className="right-rail">
            <StatusLegend />
            {selectedAgent && selectedState && (
              <AgentPopup
                key={selectedAgent.id}
                agent={selectedAgent}
                state={selectedState}
                activityLabel={selectedActivity && IDLE_ACTIVITY_LABELS[selectedActivity][locale]}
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
