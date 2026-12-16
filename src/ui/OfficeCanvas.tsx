import { useEffect, useRef } from 'react'
import type { Agent, AgentState } from '../domain/types'
import { OfficeScene } from '../office3d/OfficeScene'

interface OfficeCanvasProps {
  agents: Agent[]
  states: Record<string, AgentState>
}

export function OfficeCanvas({ agents, states }: OfficeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<OfficeScene | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const scene = new OfficeScene({ container, agents })
    sceneRef.current = scene
    scene.update(states)
    return () => {
      sceneRef.current = null
      scene.dispose()
    }
  }, [agents])

  useEffect(() => {
    sceneRef.current?.update(states)
  }, [states])

  return <div ref={containerRef} className="office-canvas" />
}
