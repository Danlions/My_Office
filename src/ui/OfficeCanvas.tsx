import { useEffect, useRef } from 'react'
import type { Agent } from '../domain/types'
import { OfficeScene } from '../office3d/OfficeScene'

interface OfficeCanvasProps {
  agents: Agent[]
}

export function OfficeCanvas({ agents }: OfficeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const scene = new OfficeScene({ container, agents })
    return () => scene.dispose()
  }, [agents])

  return <div ref={containerRef} className="office-canvas" />
}
