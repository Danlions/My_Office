import { useEffect, useMemo, useRef, useState } from 'react'
import type { AgentState } from '../domain/types'

/** An agent that finishes a task stretches at the desk this long before going idle. */
export const DONE_REST_MS = 7000

const IDLE_STATE: AgentState = { status: 'off', activeNodeIds: [] }

/** Agent states as shown in the office: whoever has been done for DONE_REST_MS is idle, until the next task. */
export function useRestAfterDone(states: Record<string, AgentState>): Record<string, AgentState> {
  const [rested, setRested] = useState<ReadonlySet<string>>(() => new Set())
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  useEffect(() => {
    const timers = timersRef.current
    for (const [id, state] of Object.entries(states)) {
      if (state.status === 'done') {
        if (timers.has(id)) continue
        timers.set(id, setTimeout(() => setRested((prev) => new Set(prev).add(id)), DONE_REST_MS))
      } else if (timers.has(id)) {
        clearTimeout(timers.get(id))
        timers.delete(id)
        setRested((prev) => new Set([...prev].filter((other) => other !== id)))
      }
    }
  }, [states])

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  return useMemo(() => {
    const idle = Object.entries(states).filter(([id, state]) => state.status === 'done' && rested.has(id))
    return idle.length === 0 ? states : { ...states, ...Object.fromEntries(idle.map(([id]) => [id, IDLE_STATE])) }
  }, [states, rested])
}
