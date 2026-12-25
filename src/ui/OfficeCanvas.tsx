import { useEffect, useRef } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { IDLE_ACTIVITY_LABELS, type IdleActivity } from '../data/idleSpots'
import type { FloorIndex } from '../data/officeLayout'
import type { RoomId } from '../data/rooms'
import { getLocalizedStatusDisplay } from '../domain/statusPresentation'
import type { Agent, AgentState, McpHealthStatus } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeAgent, localizeAgentNote } from '../i18n/translations'
import { OfficeScene, type OfficeTheme } from '../office3d/OfficeScene'
import { ACTIVITY_ICONS, Icon } from './Icon'

export interface OfficeSceneApi {
  resetView: () => void
  flyToRoom: (roomId: RoomId) => void
  setFloor: (floor: FloorIndex) => void
  getRenderStats: () => { drawCalls: number; triangles: number }
}

interface OfficeCanvasProps {
  agents: Agent[]
  states: Record<string, AgentState>
  selectedAgentId: string | null
  onSelectAgent: (id: string | null) => void
  mcpStatuses?: Record<string, McpHealthStatus>
  selectedMcpId?: string | null
  onSelectMcp?: (id: string | null) => void
  theme?: OfficeTheme
  wallpaperMode?: boolean
  hideLights?: boolean
  hideNames?: boolean
  onReadyApi?: (api: OfficeSceneApi | null) => void
  /** What every agent without a task is doing right now */
  activities?: Record<string, IdleActivity | null>
  onActivityChange?: (agentId: string, activity: IdleActivity | null) => void
  onSelectShelf?: (shelfId: string) => void
  /** The viewed floor, and how many agents are on each */
  onFloorChange?: (floor: FloorIndex, people: readonly [number, number]) => void
}

export function OfficeCanvas({
  agents,
  states,
  selectedAgentId,
  onSelectAgent,
  mcpStatuses,
  selectedMcpId = null,
  onSelectMcp,
  theme = 'day',
  wallpaperMode = false,
  hideLights = false,
  hideNames = false,
  onReadyApi,
  activities,
  onActivityChange,
  onSelectShelf,
  onFloorChange,
}: OfficeCanvasProps) {
  const { locale, t } = useLanguage()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<OfficeScene | null>(null)
  const labelRefs = useRef(new Map<string, HTMLDivElement>())
  const onSelectRef = useRef(onSelectAgent)
  const onSelectMcpRef = useRef(onSelectMcp)
  const onReadyRef = useRef(onReadyApi)
  onSelectRef.current = onSelectAgent
  onSelectMcpRef.current = onSelectMcp
  onReadyRef.current = onReadyApi
  const onActivityRef = useRef(onActivityChange)
  const onShelfRef = useRef(onSelectShelf)
  onActivityRef.current = onActivityChange
  onShelfRef.current = onSelectShelf
  const onFloorRef = useRef(onFloorChange)
  onFloorRef.current = onFloorChange

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const scene = new OfficeScene({
      container,
      agents,
      theme,
      locale,
      wallpaperMode,
      hideLights,
      hideNames,
      mcpStatuses,
      onSelectAgent: (id) => {
        if (id) soundEngine.playSelect()
        onSelectRef.current(id)
      },
      onHoverAgent: (id) => {
        if (id) soundEngine.playHover()
      },
      onSelectMcp: (id) => {
        if (id) soundEngine.playSelect()
        onSelectMcpRef.current?.(id)
      },
      onHoverMcp: (id) => {
        if (id) soundEngine.playHover()
      },
      onSelectShelf: (id) => {
        soundEngine.playSelect()
        onShelfRef.current?.(id)
      },
      onActivityChange: (agentId, activity) => onActivityRef.current?.(agentId, activity),
      onFloorChange: (floor, people) => onFloorRef.current?.(floor, people),
      onProjectLabel: (agentId, pos) => {
        const el = labelRefs.current.get(agentId)
        if (!el) return
        if (!pos.visible) {
          el.style.opacity = '0'
          el.style.pointerEvents = 'none'
          return
        }
        el.style.opacity = '1'
        el.style.pointerEvents = 'auto'
        el.style.transform = `translate(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px) translate(-50%, -100%)`
      },
    })
    sceneRef.current = scene
    scene.update(states)
    scene.selectAgent(selectedAgentId)
    scene.selectMcp(selectedMcpId)
    onReadyRef.current?.({
      resetView: () => scene.resetView(),
      flyToRoom: (roomId) => scene.flyToRoom(roomId),
      setFloor: (floor) => scene.setFloor(floor),
      getRenderStats: () => scene.getRenderStats(),
    })

    return () => {
      onReadyRef.current?.(null)
      sceneRef.current = null
      scene.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agents])

  useEffect(() => {
    sceneRef.current?.update(states)
  }, [states])

  useEffect(() => {
    sceneRef.current?.selectAgent(selectedAgentId)
  }, [selectedAgentId])

  useEffect(() => {
    sceneRef.current?.selectMcp(selectedMcpId)
  }, [selectedMcpId])

  useEffect(() => {
    if (mcpStatuses) {
      sceneRef.current?.updateMcpStatuses(mcpStatuses)
    }
  }, [mcpStatuses])

  useEffect(() => {
    sceneRef.current?.setTheme(theme)
  }, [theme])

  useEffect(() => {
    sceneRef.current?.setLocale(locale)
  }, [locale])

  useEffect(() => {
    sceneRef.current?.setWallpaperMode(wallpaperMode)
  }, [wallpaperMode])

  useEffect(() => {
    sceneRef.current?.setHideLights(hideLights)
  }, [hideLights])

  useEffect(() => {
    sceneRef.current?.setHideNames(hideNames)
  }, [hideNames])

  return (
    <div className="office-stage">
      <div ref={containerRef} className="office-canvas" />
      {!wallpaperMode && !hideNames && (
        <div className="office-labels" aria-label={t.labels3dAria}>
          {agents.map((agent) => {
            const localized = localizeAgent(agent, locale)
            const state = states[agent.id]
            const display = getLocalizedStatusDisplay(state?.status ?? 'off', locale)
            const activity = activities?.[agent.id]
            const statusLabel = activity ? IDLE_ACTIVITY_LABELS[activity][locale] : display.label
            const selected = selectedAgentId === agent.id
            const bubbleText = state?.note ? localizeAgentNote(state.note, locale) : null
            const showBubble = Boolean(
              bubbleText && (state?.status === 'working' || state?.status === 'waiting_approval'),
            )
            return (
              <div
                key={agent.id}
                ref={(el) => {
                  if (el) labelRefs.current.set(agent.id, el)
                  else labelRefs.current.delete(agent.id)
                }}
                className="agent-label-stack"
              >
                {showBubble && (
                  <div className="agent-bubble" title={bubbleText ?? undefined}>
                    {bubbleText!.length > 38 ? `${bubbleText!.slice(0, 37)}...` : bubbleText}
                  </div>
                )}
                <button
                  type="button"
                  className={`agent-tag ${selected ? 'agent-tag--selected' : ''}`}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playSelect()
                    onSelectAgent(agent.id)
                  }}
                  aria-label={t.selectAgentAria(localized.name, statusLabel)}
                >
                  <span
                    className="agent-tag__dot"
                    style={{ background: display.color }}
                    aria-hidden="true"
                  />
                  <span className="agent-tag__name">{localized.name}</span>
                  {activity ? (
                    <span className="agent-tag__activity">
                      <Icon name={ACTIVITY_ICONS[activity]} size={13} />
                      <span className="agent-tag__status agent-tag__status--hover">{statusLabel}</span>
                    </span>
                  ) : (
                    <span className="agent-tag__status">{statusLabel}</span>
                  )}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
