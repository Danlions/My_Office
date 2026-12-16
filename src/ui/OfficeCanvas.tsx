import { useEffect, useRef } from 'react'
import type { Agent, AgentState } from '../domain/types'
import { OfficeScene } from '../office3d/OfficeScene'

interface OfficeCanvasProps {
  agents: Agent[]
  states: Record<string, AgentState>
  selectedAgentId: string | null
  onSelectAgent: (id: string | null) => void
}

export function OfficeCanvas({ agents, states, selectedAgentId, onSelectAgent }: OfficeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<OfficeScene | null>(null)
  const onSelectRef = useRef(onSelectAgent)
  onSelectRef.current = onSelectAgent

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const scene = new OfficeScene({
      container,
      agents,
      onSelectAgent: (id) => onSelectRef.current(id),
    })
    sceneRef.current = scene
    scene.update(states)
    scene.selectAgent(selectedAgentId)
    return () => {
      sceneRef.current = null
      scene.dispose()
    }
  }, [agents])

  useEffect(() => {
    sceneRef.current?.update(states)
  }, [states])

  useEffect(() => {
    sceneRef.current?.selectAgent(selectedAgentId)
  }, [selectedAgentId])

  return <div ref={containerRef} className="office-canvas" />
}
