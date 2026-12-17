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
import { AccessLockManager } from './security/accessLock'
import { securityMonitor } from './security/securityMonitor'
import { INTERNAL_SECURITY_URL } from './security/urlPolicy'
import {
  checkLocalBridgeHealth,
  dispatchTaskToLocalBridge,
  PRESET_PROJECT_FOLDERS,
  type AgentTaskSession,
  type ProjectFolder,
} from './services/localBridgeClient'
import { AgentPopup } from './ui/AgentPopup'
import { CenterBrowserPanel } from './ui/CenterBrowserPanel'
import { CommandPanel } from './ui/CommandPanel'
import { LockOverlay } from './ui/LockOverlay'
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
  const lockManager = useMemo(() => new AccessLockManager(), [])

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
  const [browserOpen, setBrowserOpen] = useState<boolean>(() => !readInitialWallpaperMode())
  const [lockStatus, setLockStatus] = useState(() => lockManager.getStatus())
  const sceneApiRef = useRef<OfficeSceneApi | null>(null)
  const prevStatusesRef = useRef<Record<string, AgentStatus> | null>(null)

  const syncLockStatus = useCallback(() => {
    const next = lockManager.getStatus()
    setLockStatus(next)
    securityMonitor.setLockState(next)
  }, [lockManager])

  useEffect(() => {
    syncLockStatus()
  }, [syncLockStatus])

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

  const handleDispatchPrompt = useCallback(
    async (agentId: string, folder: ProjectFolder, prompt: string) => {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const sessionId = `${Date.now()}-${agentId}`
      const targetAgent = AGENTS.find((a) => a.id === agentId)
      const activeNode = targetAgent?.graph.nodes[1]?.id ?? targetAgent?.graph.nodes[0]?.id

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
      let replyText =
        locale === 'en'
          ? `Task queued in folder "${folder.name}". Agent is now working on: "${prompt}".`
          : `Tugas diterima di folder "${folder.name}". Agent mulai mengerjakan: "${prompt}".`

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
        }
      }

      const newSession: AgentTaskSession = {
        id: sessionId,
        agentId,
        folderId: folder.id,
        folderName: folder.name,
        prompt,
        status: 'running',
        dispatchedVia,
        briefFile,
        createdAt: nowTime,
        messages: [
          { id: `${sessionId}-u`, role: 'user', text: prompt, at: nowTime },
          { id: `${sessionId}-a`, role: 'agent', text: replyText, at: nowTime },
        ],
      }
      setSessions((prev) => [newSession, ...prev].slice(0, 12))
    },
    [bridgeConnected, commandMode, locale],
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
      } else if (browserOpen) {
        setBrowserOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [commandPanelOpen, settingsOpen, selectedAgentId, selectedMcpId, browserOpen])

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
      securityMonitor.recordEvent(
        next === 'error' ? 'warn' : 'info',
        'integrity',
        next === 'error'
          ? `Node server ${mcpId} dialihkan ke status ERROR (simulasi gangguan).`
          : `Node server ${mcpId} berhasil direstart dan kembali SEHAT.`,
      )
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

  const isLocked = lockStatus === 'locked' || lockStatus === 'corrupted'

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
              setBrowserOpen(true)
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
                className={`hud-btn ${browserOpen ? 'hud-btn--active' : ''}`}
                aria-pressed={browserOpen}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  setBrowserOpen((open) => !open)
                }}
              >
                {browserOpen ? t.browserClose : t.browserOpen}
              </button>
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
              <button
                type="button"
                className={`hud-btn ${selectedRoomId === 'server-room' ? 'hud-btn--active' : ''}`}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playSelect()
                  handleJumpToServerRoom()
                }}
              >
                {t.serverRoomBtn}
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
                className="hud-btn"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  setTimeMode((prev) => (prev === 'evening' ? 'day' : 'evening'))
                }}
              >
                {theme === 'day' ? t.themeToNight : t.themeToDay}
              </button>
              <button
                type="button"
                className={`hud-btn ${hideLights ? 'hud-btn--active' : ''}`}
                aria-pressed={hideLights}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  setHideLights((prev) => !prev)
                }}
              >
                {hideLights ? t.hideLightsBtnOn : t.hideLightsBtnOff}
              </button>
              <button
                type="button"
                className={`hud-btn ${hideNames ? 'hud-btn--active' : ''}`}
                aria-pressed={hideNames}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  setHideNames((prev) => !prev)
                }}
              >
                {hideNames ? t.hideNamesBtnOn : t.hideNamesBtnOff}
              </button>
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
                  setBrowserOpen(false)
                  setSettingsOpen(false)
                  setSelectedAgentId(null)
                  setSelectedMcpId(null)
                  setWallpaperMode(true)
                }}
              >
                {t.wallpaperEnter}
              </button>

              {/* Language Mode Toggle (ID / EN) */}
              <button
                type="button"
                className="hud-btn hud-btn--lang"
                aria-label={t.langToggleAria}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  toggleLocale()
                }}
              >
                {locale === 'id' ? 'ID / EN' : 'EN / ID'}
              </button>

              {/* Procedural Sound Controls */}
              <div className="hud-audio-group">
                <button
                  type="button"
                  className={`hud-btn ${!audioSettings.muted ? 'hud-btn--subtle-on' : ''}`}
                  aria-pressed={!audioSettings.muted}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.toggleMuted()
                    soundEngine.playClick()
                  }}
                >
                  {audioSettings.muted ? t.soundMuted : t.soundOn}
                </button>
                <label htmlFor="hud-volume-slider" className="sr-only">
                  {t.soundVolumeAria}
                </label>
                <input
                  id="hud-volume-slider"
                  type="range"
                  className="hud-volume-slider"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(audioSettings.volume * 100)}
                  aria-label={t.soundVolumeAria}
                  onChange={(e) => soundEngine.setVolume(Number(e.target.value) / 100)}
                />
                <button
                  type="button"
                  className={`hud-btn ${audioSettings.ambientEnabled && !audioSettings.muted ? 'hud-btn--active' : ''}`}
                  aria-pressed={audioSettings.ambientEnabled}
                  aria-label={t.ambientAria}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick()
                    soundEngine.toggleAmbient()
                  }}
                >
                  {audioSettings.ambientEnabled ? t.ambientOn : t.ambientOff}
                </button>
              </div>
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

          <CenterBrowserPanel
            isOpen={browserOpen}
            initialUrl={INTERNAL_SECURITY_URL}
            lockManager={lockManager}
            onLockStateChange={syncLockStatus}
            onSelectAgent={handleSelectAgent}
            onSelectOrchestrator={() => handleSelectAgent('00-orchestrator')}
            mcpStatuses={mcpStatuses}
            onSelectMcp={(mcpId) => {
              handleSelectMcp(mcpId)
              handleJumpToServerRoom()
            }}
            onJumpToServerRoom={() => {
              handleJumpToServerRoom()
              setBrowserOpen(false)
            }}
            onClose={() => setBrowserOpen(false)}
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

          {controls && <SimulationBar snapshot={snapshot} controls={controls} />}
        </>
      )}

      {isLocked && (
        <LockOverlay
          status={lockStatus}
          lockManager={lockManager}
          onUnlock={syncLockStatus}
        />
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
