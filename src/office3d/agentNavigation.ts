import {
  AGENT_RADIUS,
  AGENT_ROOM_ROUTES,
  MEETING_NAV,
  MEETING_SEATS,
  MIN_AGENT_SEPARATION,
  OBSTACLE_BOXES,
  OFFICE_BOUNDS,
  PREFERRED_AGENT_SEPARATION,
  type Point2D,
  type Rect2D,
} from '../data/officeLayout'
import type { AgentStatus } from '../domain/types'

export interface CharacterPoseTarget {
  x: number
  z: number
  facing: number
  seated: boolean
}

export interface ManagedAgentNavState {
  id: string
  slotIndex: number
  status: AgentStatus
  x: number
  z: number
  facing: number
  walking: boolean
  arrived: boolean
  seated: boolean
  target: CharacterPoseTarget
  waypoints: Point2D[]
  departureDelay: number
  blockedTime: number
  /** Position and countdown used to notice an agent that is no longer making progress */
  progressX: number
  progressZ: number
  progressTimer: number
}

const WALK_SPEED = 2.85
const WAYPOINT_REACH_DIST = 0.11
const MAX_SUBSTEP = 0.025
const PROGRESS_CHECK_SECONDS = 0.8
const MIN_PROGRESS = 0.5

/** Check whether a circle at (x, z) with given radius intersects an axis-aligned rectangle. */
export function circleIntersectsRect(
  x: number,
  z: number,
  radius: number,
  rect: Rect2D,
): boolean {
  const closestX = Math.max(rect.minX, Math.min(x, rect.maxX))
  const closestZ = Math.max(rect.minZ, Math.min(z, rect.maxZ))
  const dx = x - closestX
  const dz = z - closestZ
  return dx * dx + dz * dz < radius * radius - 1e-6
}

/** Find first obstacle intersecting circle (x, z, radius), or null if clear. */
export function findIntersectingObstacle(
  x: number,
  z: number,
  radius = AGENT_RADIUS,
  obstacles: readonly Rect2D[] = OBSTACLE_BOXES,
): Rect2D | null {
  for (const rect of obstacles) {
    if (circleIntersectsRect(x, z, radius, rect)) return rect
  }
  return null
}

/** Sample a line segment a->b and return first obstacle intersected, or null if clear. */
export function segmentIntersectsObstacle(
  a: Point2D,
  b: Point2D,
  radius = AGENT_RADIUS,
  obstacles: readonly Rect2D[] = OBSTACLE_BOXES,
): Rect2D | null {
  const dist = Math.hypot(b.x - a.x, b.z - a.z)
  const steps = Math.max(2, Math.ceil(dist / 0.12))
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const px = a.x + (b.x - a.x) * t
    const pz = a.z + (b.z - a.z) * t
    const hit = findIntersectingObstacle(px, pz, radius, obstacles)
    if (hit) return hit
  }
  return null
}

function pushOutOfRect(x: number, z: number, radius: number, rect: Rect2D): Point2D {
  const closestX = Math.max(rect.minX, Math.min(x, rect.maxX))
  const closestZ = Math.max(rect.minZ, Math.min(z, rect.maxZ))
  const dx = x - closestX
  const dz = z - closestZ
  const distSq = dx * dx + dz * dz

  if (distSq >= radius * radius) return { x, z }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq)
    const overlap = radius - dist + 0.002
    return {
      x: x + (dx / dist) * overlap,
      z: z + (dz / dist) * overlap,
    }
  }

  const leftDist = Math.abs(x - rect.minX)
  const rightDist = Math.abs(rect.maxX - x)
  const topDist = Math.abs(z - rect.minZ)
  const botDist = Math.abs(rect.maxZ - z)
  const minD = Math.min(leftDist, rightDist, topDist, botDist)

  if (minD === leftDist) return { x: rect.minX - radius - 0.002, z }
  if (minD === rightDist) return { x: rect.maxX + radius + 0.002, z }
  if (minD === topDist) return { x, z: rect.minZ - radius - 0.002 }
  return { x, z: rect.maxZ + radius + 0.002 }
}

export function getTargetForStatus(
  agentId: string,
  slotIndex: number,
  status: AgentStatus,
): CharacterPoseTarget {
  if (status === 'waiting_approval') {
    const spotIndex = agentId === '00-orchestrator' ? 0 : 1
    const spot = MEETING_NAV.presenterSpots[spotIndex]!
    return { x: spot.x, z: spot.z, facing: spot.facing, seated: false }
  }

  const route = AGENT_ROOM_ROUTES[agentId]
  if (!route) {
    const seat = MEETING_SEATS[slotIndex % MEETING_SEATS.length]!
    return { x: seat.x, z: seat.z, facing: seat.facing, seated: true }
  }

  if (status === 'ready') {
    return { x: route.readySpot.x, z: route.readySpot.z, facing: 0, seated: false }
  }
  if (status === 'done') {
    return { x: route.doneSpot.x, z: route.doneSpot.z, facing: 0, seated: false }
  }
  // off & working sit at the desk; error stands up at the same spot
  return {
    x: route.chair.x,
    z: route.chair.z,
    facing: route.seatFacing,
    seated: status !== 'error',
  }
}

/** Walkability grid derived from OBSTACLE_BOXES, so layout edits never need new hand-written routes. */
const GRID_CELL = 0.2
const PATH_CLEARANCE = AGENT_RADIUS + 0.02
const COMFORT_CLEARANCE = AGENT_RADIUS + 0.28
const GRID_COLS = Math.round(OFFICE_BOUNDS.width / GRID_CELL) + 1
const GRID_ROWS = Math.round(OFFICE_BOUNDS.depth / GRID_CELL) + 1

/** Cost to enter each cell: 0 = blocked, 1 = open floor, higher = hugging an obstacle. */
let cachedGrid: Uint8Array | null = null

function cellPoint(index: number): Point2D {
  return {
    x: OFFICE_BOUNDS.minX + (index % GRID_COLS) * GRID_CELL,
    z: OFFICE_BOUNDS.minZ + Math.floor(index / GRID_COLS) * GRID_CELL,
  }
}

function getGrid(): Uint8Array {
  if (cachedGrid) return cachedGrid
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS)
  for (let i = 0; i < grid.length; i += 1) {
    const { x, z } = cellPoint(i)
    if (findIntersectingObstacle(x, z, PATH_CLEARANCE)) continue
    grid[i] = findIntersectingObstacle(x, z, COMFORT_CLEARANCE) ? 3 : 1
  }
  cachedGrid = grid
  return grid
}

/** Closest walkable cell, preferring one that can be reached in a straight line. */
function nearestOpenCell(p: Point2D, grid: Uint8Array): number {
  let best = -1
  let bestScore = Infinity
  for (let i = 0; i < grid.length; i += 1) {
    if (grid[i] === 0) continue
    const c = cellPoint(i)
    const dist = Math.hypot(c.x - p.x, c.z - p.z)
    if (dist >= bestScore) continue
    const score = segmentIntersectsObstacle(p, c, AGENT_RADIUS - 0.01) ? dist + 100 : dist
    if (score < bestScore) {
      best = i
      bestScore = score
    }
  }
  return best
}

/** Extra cost per cell for squeezing past a spot another agent is standing on or heading to. */
const PEER_COST = 12
const PEER_CLEARANCE = MIN_AGENT_SEPARATION + 0.06

function isNearPeer(p: Point2D, peers: readonly Point2D[]): boolean {
  return peers.some((peer) => Math.hypot(peer.x - p.x, peer.z - p.z) < PEER_CLEARANCE)
}

function segmentPassesPeer(a: Point2D, b: Point2D, peers: readonly Point2D[]): boolean {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const lengthSq = dx * dx + dz * dz || 1
  return peers.some((peer) => {
    const t = Math.max(0, Math.min(1, ((peer.x - a.x) * dx + (peer.z - a.z) * dz) / lengthSq))
    return Math.hypot(a.x + dx * t - peer.x, a.z + dz * t - peer.z) < PEER_CLEARANCE
  })
}

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const

/** A* over the walkability grid. Returns cell indices from start to goal, or null when unreachable. */
function findCellPath(
  start: number,
  goal: number,
  grid: Uint8Array,
  peers: readonly Point2D[],
): number[] | null {
  const cost = new Float64Array(grid.length).fill(Infinity)
  const parent = new Int32Array(grid.length).fill(-1)
  const goalCol = goal % GRID_COLS
  const goalRow = Math.floor(goal / GRID_COLS)
  const heuristic = (i: number) =>
    Math.hypot((i % GRID_COLS) - goalCol, Math.floor(i / GRID_COLS) - goalRow)

  // Binary min-heap of [priority, cell]
  const heap: [number, number][] = [[heuristic(start), start]]
  cost[start] = 0

  const pop = (): [number, number] => {
    const top = heap[0]!
    const last = heap.pop()!
    if (heap.length > 0) {
      let i = 0
      for (;;) {
        let child = i * 2 + 1
        if (child >= heap.length) break
        if (child + 1 < heap.length && heap[child + 1]![0] < heap[child]![0]) child += 1
        if (heap[child]![0] >= last[0]) break
        heap[i] = heap[child]!
        i = child
      }
      heap[i] = last
    }
    return top
  }
  const push = (entry: [number, number]): void => {
    let i = heap.length
    heap.push(entry)
    while (i > 0) {
      const up = (i - 1) >> 1
      if (heap[up]![0] <= entry[0]) break
      heap[i] = heap[up]!
      i = up
    }
    heap[i] = entry
  }

  while (heap.length > 0) {
    const [priority, cell] = pop()
    if (cell === goal) {
      const path: number[] = []
      for (let c = goal; c !== -1; c = parent[c]!) path.push(c)
      return path.reverse()
    }
    if (priority > cost[cell]! + heuristic(cell) + 1e-9) continue

    const col = cell % GRID_COLS
    const row = Math.floor(cell / GRID_COLS)
    for (const [dc, dr] of NEIGHBOURS) {
      const nc = col + dc
      const nr = row + dr
      if (nc < 0 || nr < 0 || nc >= GRID_COLS || nr >= GRID_ROWS) continue
      const next = nr * GRID_COLS + nc
      if (grid[next] === 0) continue
      // Never cut a blocked corner diagonally
      if (dc !== 0 && dr !== 0 && (grid[row * GRID_COLS + nc] === 0 || grid[nr * GRID_COLS + col] === 0)) continue
      const nextCost = cost[cell]! + Math.hypot(dc, dr) * (grid[next]! + (isNearPeer(cellPoint(next), peers) ? PEER_COST : 0))
      if (nextCost < cost[next]!) {
        cost[next] = nextCost
        parent[next] = cell
        push([nextCost + heuristic(next), next])
      }
    }
  }
  return null
}

/**
 * Obstacle-free waypoints from `from` to `to`, routed through real door gaps.
 * `peers` are spots occupied by other agents; they are walked around whenever there is room.
 * Returns [] when already there or when no route exists.
 */
export function buildAgentPath(from: Point2D, to: Point2D, peers: readonly Point2D[] = []): Point2D[] {
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.12) return []

  const grid = getGrid()
  const cells = findCellPath(nearestOpenCell(from, grid), nearestOpenCell(to, grid), grid, peers)
  if (!cells) return []

  // Keep only the cells where the straight line ahead stops being clear
  const points = [...cells.map(cellPoint), { x: to.x, z: to.z }]
  const out: Point2D[] = []
  let anchor = from
  let i = 0
  while (i < points.length) {
    let far = i
    while (
      far + 1 < points.length &&
      !segmentIntersectsObstacle(anchor, points[far + 1]!, PATH_CLEARANCE - 0.005) &&
      !segmentPassesPeer(anchor, points[far + 1]!, peers)
    ) {
      far += 1
    }
    anchor = points[far]!
    out.push(anchor)
    i = far + 1
  }
  return out
}

/**
 * Coordinates all agents' movement, staggered doorway departures, directional corridor lanes,
 * personal-space avoidance, and hard non-penetration against walls, glass, furniture, and peers.
 */
export class AgentNavigationSystem {
  private readonly agents = new Map<string, ManagedAgentNavState>()
  private readonly orderedIds: string[] = []

  constructor(agentIds: readonly string[]) {
    agentIds.forEach((id, slotIndex) => {
      const target = getTargetForStatus(id, slotIndex, 'off')
      this.agents.set(id, {
        id,
        slotIndex,
        status: 'off',
        x: target.x,
        z: target.z,
        facing: target.facing,
        walking: false,
        arrived: true,
        seated: target.seated,
        target,
        waypoints: [],
        departureDelay: 0,
        blockedTime: 0,
        progressX: target.x,
        progressZ: target.z,
        progressTimer: PROGRESS_CHECK_SECONDS,
      })
      this.orderedIds.push(id)
    })
  }

  getAgent(agentId: string): ManagedAgentNavState | undefined {
    return this.agents.get(agentId)
  }

  getAllAgents(): readonly ManagedAgentNavState[] {
    return this.orderedIds.map((id) => this.agents.get(id)!)
  }

  setAgentStatus(agentId: string, status: AgentStatus): void {
    const state = this.agents.get(agentId)
    if (!state || state.status === status) return

    state.status = status
    const nextTarget = getTargetForStatus(agentId, state.slotIndex, status)
    const moved = Math.hypot(nextTarget.x - state.x, nextTarget.z - state.z) > 0.14
    state.target = nextTarget

    if (!moved) {
      state.waypoints = []
      state.walking = false
      state.arrived = true
      state.seated = nextTarget.seated
      state.departureDelay = 0
      state.blockedTime = 0
      return
    }

    this.planRoute(state)
    state.arrived = false
    state.seated = false
    state.blockedTime = 0

    // Stagger simultaneous departures so neighbours do not step out at the same moment
    state.departureDelay = (state.slotIndex % 3) * 0.16
  }

  private planRoute(agent: ManagedAgentNavState): void {
    const peers = this.getAllAgents()
      .filter((other) => other.id !== agent.id)
      .map((other) => other.target)
    agent.waypoints = buildAgentPath({ x: agent.x, z: agent.z }, agent.target, peers)
    agent.progressX = agent.x
    agent.progressZ = agent.z
    agent.progressTimer = PROGRESS_CHECK_SECONDS
  }

  /** Step the multi-agent movement & anti-collision physics simulation forward by `delta` seconds. */
  step(delta: number, reducedMotion = false): void {
    if (reducedMotion) {
      for (const id of this.orderedIds) {
        const a = this.agents.get(id)!
        a.x = a.target.x
        a.z = a.target.z
        a.facing = a.target.facing
        a.waypoints = []
        a.walking = false
        a.arrived = true
        a.seated = a.target.seated
        a.departureDelay = 0
        a.blockedTime = 0
      }
      return
    }

    const clamped = Math.min(Math.max(delta, 0), 0.1)
    const substeps = Math.max(1, Math.ceil(clamped / MAX_SUBSTEP))
    const dt = clamped / substeps

    for (let s = 0; s < substeps; s += 1) {
      this.stepSubframe(dt)
    }
  }

  private stepSubframe(dt: number): void {
    const list = this.getAllAgents()

    for (const a of list) {
      if (a.departureDelay > 0) {
        a.departureDelay = Math.max(0, a.departureDelay - dt)
        a.walking = false
        continue
      }

      if (a.waypoints.length > 0) {
        a.progressTimer -= dt
        if (a.progressTimer <= 0) {
          const progress = Math.hypot(a.x - a.progressX, a.z - a.progressZ)
          if (progress < MIN_PROGRESS) {
            this.planRoute(a)
          } else {
            a.progressX = a.x
            a.progressZ = a.z
            a.progressTimer = PROGRESS_CHECK_SECONDS
          }
        }
      }

      const next = a.waypoints[0]
      if (!next) {
        a.walking = false
        a.arrived = true
        a.seated = a.target.seated
        const diffAngle = Math.atan2(
          Math.sin(a.target.facing - a.facing),
          Math.cos(a.target.facing - a.facing),
        )
        a.facing += diffAngle * Math.min(1, dt * 8.5)
        continue
      }

      const toX = next.x - a.x
      const toZ = next.z - a.z
      const distToWp = Math.hypot(toX, toZ)

      if (distToWp < WAYPOINT_REACH_DIST) {
        a.waypoints.shift()
        if (a.waypoints.length === 0) {
          const peerTooClose = list.some(
            (b) =>
              b.id !== a.id &&
              Math.hypot(b.x - a.target.x, b.z - a.target.z) < MIN_AGENT_SEPARATION * 0.95,
          )
          if (!peerTooClose) {
            a.x = a.target.x
            a.z = a.target.z
            a.walking = false
            a.arrived = true
            a.seated = a.target.seated
            a.blockedTime = 0
            continue
          }
        }
        continue
      }

      const dirX = toX / distToWp
      const dirZ = toZ / distToWp
      let speedScale = 1.0
      let steerX = 0
      let steerZ = 0

      for (const other of list) {
        if (other.id === a.id) continue
        const relX = other.x - a.x
        const relZ = other.z - a.z
        const dist = Math.hypot(relX, relZ)
        if (dist > 1.32 || dist < 1e-5) continue

        const nx = relX / dist
        const nz = relZ / dist
        const forwardDot = dirX * nx + dirZ * nz

        if (forwardDot > 0.45 && dist < 1.18) {
          const otherMoving = other.waypoints.length > 0 && other.departureDelay <= 0
          const yieldPriority = !otherMoving || other.slotIndex < a.slotIndex
          if (yieldPriority) {
            const slowdown = Math.max(0, (dist - 0.84) / 0.34)
            speedScale = Math.min(speedScale, slowdown)
          }
          const rightX = -dirZ
          const rightZ = dirX
          const latStrength = (1.18 - dist) * 0.75
          steerX += rightX * latStrength
          steerZ += rightZ * latStrength
        }

        if (dist < PREFERRED_AGENT_SEPARATION) {
          const push = ((PREFERRED_AGENT_SEPARATION - dist) / PREFERRED_AGENT_SEPARATION) * 1.6
          steerX -= nx * push
          steerZ -= nz * push
        }
      }

      if (speedScale < 0.15) {
        a.blockedTime += dt
        if (a.blockedTime > 0.4) {
          const rightX = -dirZ
          const rightZ = dirX
          steerX += rightX * 0.95
          steerZ += rightZ * 0.95
          speedScale = 0.5
        }
      } else {
        a.blockedTime = Math.max(0, a.blockedTime - dt * 2)
      }

      let moveX = dirX * WALK_SPEED * speedScale + steerX
      let moveZ = dirZ * WALK_SPEED * speedScale + steerZ
      const moveMag = Math.hypot(moveX, moveZ)
      const maxMove = Math.min(WALK_SPEED, distToWp / Math.max(dt, 1e-4))
      if (moveMag > maxMove && moveMag > 1e-5) {
        moveX = (moveX / moveMag) * maxMove
        moveZ = (moveZ / moveMag) * maxMove
      }

      if (moveMag > 0.05) {
        a.x += moveX * dt
        a.z += moveZ * dt
        a.walking = true
        a.arrived = false
        a.seated = false

        const heading = Math.atan2(moveX, moveZ)
        const diffAngle = Math.atan2(
          Math.sin(heading - a.facing),
          Math.cos(heading - a.facing),
        )
        a.facing += diffAngle * Math.min(1, dt * 11)
      } else {
        a.walking = false
      }
    }

    // Hard non-penetration solver: zero agent-agent and zero agent-obstacle overlap
    for (let iter = 0; iter < 6; iter += 1) {
      for (let i = 0; i < list.length; i += 1) {
        const a = list[i]!
        for (let j = i + 1; j < list.length; j += 1) {
          const b = list[j]!
          let dx = b.x - a.x
          let dz = b.z - a.z
          let dist = Math.hypot(dx, dz)

          if (dist < MIN_AGENT_SEPARATION) {
            if (dist < 1e-5) {
              dx = 1
              dz = 0
              dist = 1
            }
            const overlap = MIN_AGENT_SEPARATION - dist + 0.006
            const nx = dx / dist
            const nz = dz / dist

            const aFixed = a.arrived && a.waypoints.length === 0
            const bFixed = b.arrived && b.waypoints.length === 0

            if (aFixed && !bFixed) {
              b.x += nx * overlap
              b.z += nz * overlap
            } else if (!aFixed && bFixed) {
              a.x -= nx * overlap
              a.z -= nz * overlap
            } else {
              a.x -= nx * overlap * 0.5
              a.z -= nz * overlap * 0.5
              b.x += nx * overlap * 0.5
              b.z += nz * overlap * 0.5
            }
          }
        }
      }

      for (const a of list) {
        for (const rect of OBSTACLE_BOXES) {
          if (circleIntersectsRect(a.x, a.z, AGENT_RADIUS, rect)) {
            const resolved = pushOutOfRect(a.x, a.z, AGENT_RADIUS, rect)
            a.x = resolved.x
            a.z = resolved.z
          }
        }
        a.x = Math.max(
          OFFICE_BOUNDS.minX + 0.12 + AGENT_RADIUS,
          Math.min(OFFICE_BOUNDS.maxX - 0.12 - AGENT_RADIUS, a.x),
        )
        a.z = Math.max(
          OFFICE_BOUNDS.minZ + 0.12 + AGENT_RADIUS,
          Math.min(OFFICE_BOUNDS.maxZ - 0.12 - AGENT_RADIUS, a.z),
        )
      }
    }
  }
}
