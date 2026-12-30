import { useEffect, useState } from 'react'
import { MCP_APPS, type McpAppId, type McpCheck } from '../data/mcpServers'
import type { McpAppState } from '../domain/types'
import { DEFAULT_BRIDGE_URL } from '../services/localBridgeClient'

const POLL_MS = 30_000
const STATES: readonly string[] = ['connected', 'busy', 'listed', 'login', 'failed', 'off']

/** Keeps what has the expected shape. @returns null while the bridge has no result yet */
export function readMcpCheck(body: unknown): McpCheck | null {
  const { checkedAt, apps } = (body ?? {}) as { checkedAt?: unknown; apps?: Record<string, unknown> }
  if (typeof checkedAt !== 'number' || typeof apps !== 'object' || apps === null) return null
  const check: McpCheck = { checkedAt, apps: {} }
  for (const id of Object.keys(MCP_APPS) as McpAppId[]) {
    const servers = apps[id]
    if (typeof servers !== 'object' || servers === null) continue
    check.apps[id] = Object.fromEntries(
      Object.entries(servers).filter((entry): entry is [string, McpAppState] => STATES.includes(entry[1] as string)),
    )
  }
  return check
}

/** The real state of the MCP servers, as long as the local bridge runs. */
export function useMcpCheck(connected: boolean): McpCheck | null {
  const [check, setCheck] = useState<McpCheck | null>(null)
  useEffect(() => {
    if (!connected) return
    let active = true
    const read = async () => {
      try {
        const res = await fetch(`${DEFAULT_BRIDGE_URL}/api/mcp`)
        const next = res.ok ? readMcpCheck(await res.json()) : null
        if (active && next) setCheck((prev) => (prev?.checkedAt === next.checkedAt ? prev : next))
      } catch {
        // The bridge stopped; the last result keeps its time stamp
      }
    }
    void read()
    const timer = setInterval(() => void read(), POLL_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [connected])
  return check
}
