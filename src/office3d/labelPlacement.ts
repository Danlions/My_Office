import type { AgentStatus } from '../domain/types'

export interface LabelItem {
  agentId: string
  /** Bottom centre of the label, in pixels */
  x: number
  y: number
  visible: boolean
  nameLength: number
  status: AgentStatus
}

const URGENCY: AgentStatus[] = ['waiting_approval', 'error', 'working', 'done', 'ready', 'off']
const TAG_H = 24
/** Name tag plus the speech bubble above it */
const BUBBLE_H = 54
const BUBBLE_HALF = 107
const GAP = 2

const hasBubble = (status: AgentStatus) => status === 'working' || status === 'waiting_approval'

/**
 * Map-style label collision, most urgent first: an agent that is busy or needs an answer is moved to
 * the nearest free spot and never hidden; ready and idle agents give way instead.
 */
export function placeLabels<T extends LabelItem>(items: T[]): T[] {
  const placed: { x: number; y: number; half: number; height: number }[] = []
  const result = new Map<string, T>()
  const order = items
    .filter((item) => item.visible)
    .sort((a, b) => URGENCY.indexOf(a.status) - URGENCY.indexOf(b.status) || a.y - b.y)

  for (const item of order) {
    // Rough half width in pixels: dot, icon, padding, and about 6.4 px per letter
    const tagHalf = 24 + item.nameLength * 3.2
    const bubble = hasBubble(item.status)
    const half = bubble ? Math.max(BUBBLE_HALF, tagHalf) : tagHalf
    const height = bubble ? BUBBLE_H : TAG_H
    const isFree = (y: number) =>
      !placed.some(
        (other) => Math.abs(other.x - item.x) < other.half + half + 4 && y > other.y - other.height && y - height < other.y,
      )
    const canMove = item.status !== 'off' && item.status !== 'ready'
    // The nearest free spot is always right above or right below a label that is already there
    const y = [item.y, ...(canMove ? placed.flatMap((o) => [o.y - o.height - GAP, o.y + height + GAP]) : [])]
      .sort((a, b) => Math.abs(a - item.y) - Math.abs(b - item.y))
      .find(isFree)
    if (y === undefined) {
      result.set(item.agentId, { ...item, visible: false })
    } else {
      placed.push({ x: item.x, y, half, height })
      result.set(item.agentId, { ...item, y })
    }
  }
  return items.map((item) => result.get(item.agentId) ?? item)
}
