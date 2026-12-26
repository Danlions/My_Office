import {
  AGENT_RADIUS,
  AGENT_ROOM_ROUTES,
  FLOOR_HEIGHT,
  MEETING_SEATS,
  MIN_AGENT_SEPARATION,
  OFFICE_BOUNDS,
  PREFERRED_AGENT_SEPARATION,
  UPPER_OFFSET,
  chairPull,
  floorOf,
  type FloorIndex,
  type Point2D,
  type Rect2D,
} from '../data/officeLayout'
import type { IdleActivity } from '../data/idleSpots'
import { FLOOR_OBSTACLES, NAV_OBSTACLES } from '../data/upperFloor'
import type { AgentStatus } from '../domain/types'
import { CafeService } from './cafeService'
import { IdleLife } from './idleLife'
import { LiftService, type LiftTrip } from './liftService'
import { MarketService } from './marketService'

export interface CharacterPoseTarget {
  x: number
  z: number
  facing: number
  seated: boolean
  /** Hip height when the seat is not an ordinary office chair */
  hipY?: number
  /** Set when the seat lies inside a furniture footprint: walk here first, then sit down */
  approach?: Point2D
  /** The seat is a chair that slides this far back for sitting down */
  pull?: number
  /** Walks the last step forwards instead of backing in */
  forwards?: boolean
  /** Brings a cup from the counter or a bag from the shop */
  carry?: 'mug' | 'bag'
}

/** How an agent relates to a seat inside furniture: walking freely, sitting down, seated, or getting up. */
export type DockPhase = 'none' | 'in' | 'docked' | 'out'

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
  /** Current velocity; it changes gradually so people speed up and slow down like people */
  vx: number
  vz: number
  departureDelay: number
  blockedTime: number
  speed: number
  /** What the agent does in its free time, or null while it has a task */
  activity: IdleActivity | null
  dock: DockPhase
  /** Floor point to return to when getting up */
  dockExit: Point2D | null
  /** The seat being used while docked, and the way it faces */
  seat: Point2D | null
  seatFacing: number
  /** Full slide of the chair at that seat (0 = fixed seat) and how far it is out right now */
  seatPull: number
  chairPull: number
  /** Step of sitting down on a chair, 0..4; getting up runs through the same steps backwards */
  dockStage: number
  /** One hand on the chair, sliding it */
  handling: boolean
  /** Hip height on that seat */
  seatHipY?: number
  dockWait: number
  /** Countdown to the next look for a straighter way */
  shortcutTimer: number
  /** Position and countdown used to notice an agent that is no longer making progress */
  progressX: number
  progressZ: number
  progressTimer: number
  /** Failed progress checks in a row, and whether the agent is stepping aside because of them */
  stuckCount: number
  yielding: boolean
  /** On the way to the other floor */
  lift: LiftTrip | null
  /** Height of the floor underfoot; it changes only in the lift */
  y: number
}

/** Brisk pace towards a task, and an unhurried stroll in free time */
const WALK_SPEED = 2.1
const STROLL_SPEED = 1.25
const DOCK_SPEED = 0.95
/** Chairs glide out and in at this pace, by hand or with somebody on them */
const CHAIR_SPEED = 0.8
/** From the middle of a chair to somebody sliding it by hand */
const CHAIR_REACH = 0.64
const ACCELERATION = 7
const BRAKING = 2.6
const TURN_RATE = 5.2
/** Time to push up out of a seat or settle into it, before or after moving */
const STAND_SECONDS = 0.35
/** Longest time a seated agent waits for a passer-by before getting up anyway */
const MAX_DOCK_WAIT = 3
const WAYPOINT_REACH_DIST = 0.16
const ARRIVE_DIST = 0.025
const MAX_SUBSTEP = 0.025
const SHORTCUT_SECONDS = 0.18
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
  obstacles: readonly Rect2D[] = NAV_OBSTACLES,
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
  obstacles: readonly Rect2D[] = NAV_OBSTACLES,
): Rect2D | null {
  const dist = Math.hypot(b.x - a.x, b.z - a.z)
  const steps = Math.max(2, Math.ceil(dist / 0.12))
  // Most furniture is nowhere near the line, so sort that out before sampling it
  const minX = Math.min(a.x, b.x) - radius
  const maxX = Math.max(a.x, b.x) + radius
  const minZ = Math.min(a.z, b.z) - radius
  const maxZ = Math.max(a.z, b.z) + radius
  const nearby = obstacles.filter((o) => o.maxX > minX && o.minX < maxX && o.maxZ > minZ && o.minZ < maxZ)
  if (nearby.length === 0) return null
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const px = a.x + (b.x - a.x) * t
    const pz = a.z + (b.z - a.z) * t
    const hit = findIntersectingObstacle(px, pz, radius, nearby)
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

/** Every agent works, waits, and reports from its own chair; only free time takes it elsewhere. */
export function getDeskTarget(agentId: string, slotIndex: number): CharacterPoseTarget {
  const route = AGENT_ROOM_ROUTES[agentId]
  if (!route) {
    const seat = MEETING_SEATS[slotIndex % MEETING_SEATS.length]!
    const outward = seat.row === 'south' ? 1 : -1
    return { x: seat.x, z: seat.z, facing: seat.facing, seated: true, pull: chairPull(seat), approach: { x: seat.x + 0.8, z: seat.z + outward * 0.75 } }
  }
  return { ...route.chair, facing: route.seatFacing, seated: true, approach: route.approach, pull: chairPull({ ...route.chair, facing: route.seatFacing }) }
}

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

/** Direction from a seat to the floor point beside it: the way a person faces while sitting down or getting up. */
export function seatHeading(seat: Point2D, exit: Point2D): number {
  return Math.atan2(exit.x - seat.x, exit.z - seat.z)
}

/** Walkability grids, one for each floor, derived from the obstacles, so layout edits never need new hand-written routes. */
const GRID_CELL = 0.2
const PATH_CLEARANCE = AGENT_RADIUS + 0.02
const COMFORT_CLEARANCE = AGENT_RADIUS + 0.28
const GRID_COLS = Math.round(OFFICE_BOUNDS.width / GRID_CELL) + 1
const GRID_ROWS = Math.round(OFFICE_BOUNDS.depth / GRID_CELL) + 1

/** Cost to enter each cell: 0 = blocked, 1 = open floor, higher = hugging an obstacle. */
interface FloorGrid {
  floor: FloorIndex
  cost: Uint8Array
}
const cachedGrids: (FloorGrid | undefined)[] = []

function cellPoint(index: number, floor: FloorIndex): Point2D {
  return {
    x: floor * UPPER_OFFSET + OFFICE_BOUNDS.minX + (index % GRID_COLS) * GRID_CELL,
    z: OFFICE_BOUNDS.minZ + Math.floor(index / GRID_COLS) * GRID_CELL,
  }
}

function getGrid(floor: FloorIndex): FloorGrid {
  const cached = cachedGrids[floor]
  if (cached) return cached
  const cost = new Uint8Array(GRID_COLS * GRID_ROWS)
  for (let i = 0; i < cost.length; i += 1) {
    const { x, z } = cellPoint(i, floor)
    if (findIntersectingObstacle(x, z, PATH_CLEARANCE, FLOOR_OBSTACLES[floor])) continue
    cost[i] = findIntersectingObstacle(x, z, COMFORT_CLEARANCE, FLOOR_OBSTACLES[floor]) ? 3 : 1
  }
  const grid = { floor, cost }
  cachedGrids[floor] = grid
  return grid
}

/** Closest walkable cell, preferring one that can be reached in a straight line. */
function nearestOpenCell(p: Point2D, grid: FloorGrid): number {
  const near = nearestOpenCellWithin(p, grid, 1.2)
  return near === -1 ? nearestOpenCellWithin(p, grid, Infinity) : near
}

function nearestOpenCellWithin(p: Point2D, { floor, cost }: FloorGrid, reach: number): number {
  let best = -1
  let bestScore = Infinity
  for (let i = 0; i < cost.length; i += 1) {
    if (cost[i] === 0) continue
    const c = cellPoint(i, floor)
    const dist = Math.hypot(c.x - p.x, c.z - p.z)
    if (dist > reach || dist >= bestScore) continue
    const score = segmentIntersectsObstacle(p, c, AGENT_RADIUS - 0.01, FLOOR_OBSTACLES[floor]) ? dist + 100 : dist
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
  { floor, cost: grid }: FloorGrid,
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
      const nextCost = cost[cell]! + Math.hypot(dc, dr) * (grid[next]! + (isNearPeer(cellPoint(next, floor), peers) ? PEER_COST : 0))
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
 * Returns [] when already there, when no route exists, or when `to` is on another floor.
 */
export function buildAgentPath(from: Point2D, to: Point2D, peers: readonly Point2D[] = []): Point2D[] {
  const floor = floorOf(from.x)
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.12 || floorOf(to.x) !== floor) return []

  const grid = getGrid(floor)
  const cells = findCellPath(nearestOpenCell(from, grid), nearestOpenCell(to, grid), grid, peers)
  if (!cells) return []

  // Keep only the cells where the straight line ahead stops being clear
  const points = [...cells.map((cell) => cellPoint(cell, floor)), { x: to.x, z: to.z }]
  const out: Point2D[] = []
  let anchor = from
  let i = 0
  while (i < points.length) {
    let far = i
    while (
      far + 1 < points.length &&
      !segmentIntersectsObstacle(anchor, points[far + 1]!, PATH_CLEARANCE - 0.005, FLOOR_OBSTACLES[floor]) &&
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

/** Last step of sitting down on a chair: rolling up to the table */
const LAST_STAGE = 4

/** Somebody who is already in place at `target`. */
function createState(id: string, slotIndex: number, target: CharacterPoseTarget): ManagedAgentNavState {
  return {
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
    speed: WALK_SPEED,
    activity: null,
    vx: 0,
    vz: 0,
    dock: 'docked',
    dockExit: target.approach ?? null,
    seat: { x: target.x, z: target.z },
    seatHipY: target.hipY,
    seatFacing: target.facing,
    seatPull: target.pull ?? 0,
    chairPull: 0,
    dockStage: LAST_STAGE,
    handling: false,
    dockWait: 0,
    shortcutTimer: SHORTCUT_SECONDS,
    progressX: target.x,
    progressZ: target.z,
    progressTimer: PROGRESS_CHECK_SECONDS,
    stuckCount: 0,
    yielding: false,
    lift: null,
    y: floorOf(target.x) * FLOOR_HEIGHT,
  }
}

/**
 * Coordinates all agents' movement, staggered doorway departures, directional corridor lanes,
 * personal-space avoidance, and hard non-penetration against walls, glass, furniture, and peers.
 */
export class AgentNavigationSystem {
  private readonly agents = new Map<string, ManagedAgentNavState>()
  private readonly orderedIds: string[] = []
  /** Barista, shopkeeper, cleaner, and guard: they walk among the agents, but have no tasks and no free time */
  private readonly staff: ManagedAgentNavState[] = []
  readonly cafe = new CafeService()
  readonly market = new MarketService()
  readonly lifts = new LiftService({
    agent: (id) => this.agents.get(id) ?? this.staff.find((a) => a.id === id)!,
    walk: (agent) => this.planRoute(agent),
    arrive: (agent) => this.setTarget(agent, agent.target),
  })
  private readonly idleLife: IdleLife | null

  /** With `idleLife`, agents without a task wander off for coffee, a book, or a chat. */
  constructor(agentIds: readonly string[], options: { idleLife?: boolean; seed?: number } = {}) {
    agentIds.forEach((id, slotIndex) => {
      const target = getDeskTarget(id, slotIndex)
      this.agents.set(id, createState(id, slotIndex, target))
      this.orderedIds.push(id)
    })
    // Built up front, so the first walk does not cause a hiccup
    getGrid(0)
    getGrid(1)
    this.idleLife = options.idleLife ? new IdleLife(this, this.cafe, this.market, options.seed) : null
  }

  getAgent(agentId: string): ManagedAgentNavState | undefined {
    return this.agents.get(agentId)
  }

  getAllAgents(): readonly ManagedAgentNavState[] {
    return this.orderedIds.map((id) => this.agents.get(id)!)
  }

  /** Adds a member of staff, who starts out of everyone's way inside furniture, such as behind the bar. */
  addStaff(id: string, at: CharacterPoseTarget): ManagedAgentNavState {
    const state = createState(id, this.agents.size + this.staff.length, at)
    state.speed = STROLL_SPEED
    this.staff.push(state)
    return state
  }

  /** Sends a member of staff somewhere, leaving through `gate` when still behind the bar. */
  sendStaff(state: ManagedAgentNavState, target: CharacterPoseTarget, gate?: { inside: Point2D; outside: Point2D }): void {
    if (gate) {
      state.seat = { ...gate.inside }
      state.dockExit = { ...gate.outside }
    }
    this.setTarget(state, target)
  }

  /** Everybody who takes up room */
  everyone(): readonly ManagedAgentNavState[] {
    return [...this.getAllAgents(), ...this.staff]
  }

  setAgentStatus(agentId: string, status: AgentStatus): void {
    const state = this.agents.get(agentId)
    if (!state || state.status === status) return

    // Somebody who just finished and stretched soon gets up; others take a moment first
    const finished = state.status === 'done' && status === 'off'
    state.status = status
    this.idleLife?.interrupt(agentId, finished ? 1 + (state.slotIndex % 4) : undefined)
    state.activity = null
    state.speed = WALK_SPEED
    this.setTarget(state, this.deskTarget(agentId))
    // Stagger simultaneous departures so neighbours do not step out at the same moment
    if (!state.arrived) state.departureDelay = (state.slotIndex % 3) * 0.16
  }

  deskTarget(agentId: string): CharacterPoseTarget {
    return getDeskTarget(agentId, this.agents.get(agentId)!.slotIndex)
  }

  stroll(agentId: string, target: CharacterPoseTarget, activity: IdleActivity | null): void {
    const state = this.agents.get(agentId)!
    state.activity = activity
    state.speed = STROLL_SPEED
    this.setTarget(state, target)
  }

  private setTarget(state: ManagedAgentNavState, target: CharacterPoseTarget): void {
    state.target = target
    if (this.lifts.inCab(state)) {
      // The lift takes notice of the new goal at the next stop
      state.arrived = false
      return
    }
    state.stuckCount = 0
    state.yielding = false
    state.blockedTime = 0
    state.departureDelay = 0
    if (state.dock !== 'none' && state.seat && Math.hypot(state.seat.x - target.x, state.seat.z - target.z) < 0.01) {
      // Already in the right seat, or on the way into or out of it
      if (state.dock === 'out') {
        state.dock = 'in'
        state.arrived = false
      }
      return
    }
    if (state.dock !== 'none') {
      // Get up first; the route is planned from the floor point beside the seat
      state.dock = 'out'
      state.dockWait = 0
      state.waypoints = []
      state.arrived = false
      return
    }
    const goal = target.approach ?? target
    if (floorOf(goal.x) !== floorOf(state.x)) {
      state.arrived = false
      state.seated = false
      if (!state.lift) this.lifts.request(state)
      return
    }
    this.lifts.cancel(state)
    if (!target.approach && Math.hypot(goal.x - state.x, goal.z - state.z) <= 0.14) {
      state.waypoints = []
      state.walking = false
      state.arrived = true
      state.seated = target.seated
      return
    }
    this.planRoute(state)
    state.arrived = false
    state.seated = false
  }

  private planRoute(agent: ManagedAgentNavState): void {
    const peers = this.everyone()
      .filter((other) => other.id !== agent.id && (other.lift ? !this.lifts.inCab(other) : !other.target.approach))
      .map((other) => other.lift?.spot ?? other.target)
    agent.waypoints = buildAgentPath({ x: agent.x, z: agent.z }, agent.lift?.spot ?? agent.target.approach ?? agent.target, peers)
    agent.yielding = false
    agent.progressX = agent.x
    agent.progressZ = agent.z
    agent.progressTimer = PROGRESS_CHECK_SECONDS
  }

  /** Step the multi-agent movement & anti-collision physics simulation forward by `delta` seconds. */
  step(delta: number, reducedMotion = false): void {
    if (reducedMotion) {
      // Staff behind a counter stay where they are; whoever is on the way somewhere is there at once
      const moving = [...this.getAllAgents(), ...this.staff.filter((a) => a.lift || a.dock !== 'docked')]
      this.lifts.reset(moving)
      for (const a of moving) {
        a.x = a.target.x
        a.z = a.target.z
        a.facing = a.target.facing
        a.waypoints = []
        a.walking = false
        a.arrived = true
        a.seated = a.target.seated
        a.departureDelay = 0
        a.blockedTime = 0
        a.dock = a.target.approach ? 'docked' : 'none'
        a.dockExit = a.target.approach ?? null
        a.seat = a.target.approach ? { x: a.target.x, z: a.target.z } : null
        a.seatHipY = a.target.hipY
        a.seatFacing = a.target.facing
        a.seatPull = a.target.pull ?? 0
        a.chairPull = 0
        a.dockStage = LAST_STAGE
        a.handling = false
        a.vx = 0
        a.vz = 0
        a.y = floorOf(a.x) * FLOOR_HEIGHT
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

  /** Moves an agent between the floor and a seat inside furniture. Returns true while it is off the floor. */
  private stepDock(a: ManagedAgentNavState, list: readonly ManagedAgentNavState[], dt: number): boolean {
    if (a.dock === 'none') return false
    if (a.dock === 'docked') {
      // Behind a counter the staff turn by themselves
      if (this.staff.includes(a) && !a.seated && !a.target.seated) return true
      const left = turnTowards(a, a.target.facing, dt, 0.75)
      // Whoever walked up to the seat turns round first, then sits down
      if (a.target.forwards) a.seated = a.target.seated && (a.seated || Math.abs(left) < 0.35)
      return true
    }
    if (a.seatPull > 0) return this.stepChair(a, list, dt)
    const exit = a.dockExit!
    const seat = a.seat!
    const heading = seatHeading(seat, exit) + (a.dock === 'in' && a.target.forwards ? Math.PI : 0)
    if (a.dock === 'out') {
      const occupied = list.some(
        (b) => b.id !== a.id && b.dock === 'none' && Math.hypot(b.x - exit.x, b.z - exit.z) < MIN_AGENT_SEPARATION + 0.04,
      )
      if (occupied && a.dockWait < MAX_DOCK_WAIT) {
        a.dockWait += dt
        a.walking = false
        return true
      }
    }
    // Face away from the seat first: back into it on the way in, step out of it on the way out
    const facingExit = Math.abs(turnTowards(a, heading, dt)) < 0.3
    const goal = a.dock === 'in' ? seat : exit
    const dist = Math.hypot(goal.x - a.x, goal.z - a.z)
    a.walking = false
    if (!facingExit) return true
    if (a.dock === 'out' && a.seated) {
      a.seated = false
      a.dockWait = -STAND_SECONDS
    }
    if (a.dockWait < 0) {
      a.dockWait += dt
      return true
    }
    // Bend the knees over the last stretch, so the hips arrive together with the seat
    if (a.dock === 'in' && dist < 0.28 && !a.target.forwards) a.seated = a.target.seated
    const move = Math.min(DOCK_SPEED, 0.12 + Math.sqrt(2 * BRAKING * dist)) * dt
    if (dist > Math.max(move, 0.004)) {
      a.x += ((goal.x - a.x) / dist) * move
      a.z += ((goal.z - a.z) / dist) * move
      a.walking = !a.seated
      return true
    }
    a.x = goal.x
    a.z = goal.z
    a.dockWait = 0
    if (a.dock === 'in') {
      a.dock = 'docked'
      a.arrived = true
      a.seated = a.target.seated && !a.target.forwards
    } else {
      this.leaveDock(a)
    }
    return true
  }

  private leaveDock(a: ManagedAgentNavState): void {
    a.dock = 'none'
    a.dockExit = null
    a.seat = null
    a.seatPull = 0
    a.vx = 0
    a.vz = 0
    this.setTarget(a, a.target)
  }

  /**
   * Sitting down on a chair at a table, the way people do it: slide the chair back, step in between chair
   * and table, sit down, and move up to the table together with the chair. The chair never turns.
   * Getting up runs through the same steps backwards, so a change of plan can reverse it at any point.
   */
  private stepChair(a: ManagedAgentNavState, list: readonly ManagedAgentNavState[], dt: number): boolean {
    const goingIn = a.dock === 'in'
    const seat = a.seat!
    const exit = a.dockExit!
    const fx = Math.sin(a.seatFacing)
    const fz = Math.cos(a.seatFacing)
    const back = { x: seat.x - fx * a.seatPull, z: seat.z - fz * a.seatPull }
    const across = (exit.x - seat.x) * fz - (exit.z - seat.z) * fx
    const beside = Math.sign(across || 1) * Math.min(0.5, Math.abs(across))
    const side = { x: seat.x + fz * beside, z: seat.z - fx * beside }
    // Close enough to reach the chair's back from the exit
    const away = Math.hypot(exit.x - seat.x, exit.z - seat.z)
    const near = Math.min(1, CHAIR_REACH / away)
    const grip = { x: seat.x + (exit.x - seat.x) * near, z: seat.z + (exit.z - seat.z) * near }
    const slideChair = (to: number): boolean => {
      const left = to - a.chairPull
      a.chairPull = Math.abs(left) <= CHAIR_SPEED * dt ? to : a.chairPull + Math.sign(left) * CHAIR_SPEED * dt
      return a.chairPull === to
    }
    const go = (goal: Point2D, speed = DOCK_SPEED): boolean => {
      const dist = Math.hypot(goal.x - a.x, goal.z - a.z)
      const move = Math.min(dist, speed * dt)
      if (dist > 1e-6) {
        a.x += ((goal.x - a.x) / dist) * move
        a.z += ((goal.z - a.z) / dist) * move
      }
      return dist - move < 0.004
    }
    const walk = (goal: Point2D): boolean => {
      const dist = Math.hypot(goal.x - a.x, goal.z - a.z)
      if (dist < 0.02) return go(goal)
      if (Math.abs(turnTowards(a, Math.atan2(goal.x - a.x, goal.z - a.z), dt)) > 0.6) return false
      a.walking = true
      return go(goal)
    }
    // Nobody pushes a chair into a passer-by or steps out onto their feet
    const mayGo = (spot: Point2D, room: number): boolean => {
      const occupied = list.some((b) => b.id !== a.id && b.dock === 'none' && Math.hypot(b.x - spot.x, b.z - spot.z) < room)
      if (!occupied || a.dockWait >= MAX_DOCK_WAIT) return true
      a.dockWait += dt
      return false
    }
    const next = (): void => {
      a.dockStage += goingIn ? 1 : -1
      a.dockWait = 0
    }

    a.walking = false
    a.handling = false
    switch (a.dockStage) {
      case 0: {
        // Chair back in its place: step away from it
        if (!goingIn && a.chairPull === 0) {
          if (walk(exit)) this.leaveDock(a)
          break
        }
        // Beside the chair, one hand on its back
        if (goingIn && a.chairPull === 0 && Math.hypot(grip.x - a.x, grip.z - a.z) > 0.02) {
          if (mayGo(back, 0.62)) walk(grip)
          break
        }
        const middle = { x: seat.x - fx * 0.3, z: seat.z - fz * 0.3 }
        if (Math.abs(turnTowards(a, Math.atan2(middle.x - a.x, middle.z - a.z), dt)) > 0.4) break
        a.handling = true
        if (!slideChair(goingIn ? a.seatPull : 0)) break
        a.handling = false
        if (goingIn) next()
        break
      }
      case 1:
        if (walk(goingIn ? side : grip)) next()
        break
      case 2:
        if (!goingIn) {
          if (mayGo(exit, MIN_AGENT_SEPARATION + 0.04) && walk(side)) next()
        } else if ((Math.hypot(seat.x - a.x, seat.z - a.z) < 0.02 || walk(seat)) && Math.abs(turnTowards(a, a.seatFacing, dt)) < 0.12) {
          next()
        }
        break
      case 3:
        turnTowards(a, a.seatFacing, dt)
        a.seated = goingIn
        if (go(goingIn ? back : seat, 0.8)) {
          // A moment to settle into the chair or to straighten up
          a.dockWait += dt
          if (a.dockWait > STAND_SECONDS * 0.6) next()
        }
        break
      default: {
        turnTowards(a, a.seatFacing, dt)
        if (!goingIn && a.chairPull === 0 && !mayGo(back, 0.7)) break
        const done = slideChair(goingIn ? 0 : a.seatPull)
        a.x = seat.x - fx * a.chairPull
        a.z = seat.z - fz * a.chairPull
        if (!done) break
        if (goingIn) {
          a.dock = 'docked'
          a.arrived = true
          a.dockWait = 0
        } else {
          next()
        }
      }
    }
    return true
  }

  /** Sends an agent to a free spot nearby, off the route of whoever blocks it. False when there is none. */
  private stepAside(a: ManagedAgentNavState, list: readonly ManagedAgentNavState[]): boolean {
    const others = list.filter((b) => b.id !== a.id && b.dock !== 'docked' && Math.hypot(b.x - a.x, b.z - a.z) < 3.5)
    const { floor, cost: grid } = getGrid(floorOf(a.x))
    let best: Point2D | null = null
    let bestDist = Infinity
    for (let i = 0; i < grid.length; i += 1) {
      if (grid[i] === 0) continue
      const c = cellPoint(i, floor)
      const dist = Math.hypot(c.x - a.x, c.z - a.z)
      if (dist < 0.8 || dist > 2.6 || dist >= bestDist) continue
      const inTheWay = others.some((b) => {
        const route: Point2D[] = [b, ...b.waypoints.slice(0, 3)]
        return route.some((p, k) => k > 0 && segmentPassesPeer(route[k - 1]!, p, [c])) || Math.hypot(b.x - c.x, b.z - c.z) < 1.1
      })
      if (inTheWay || segmentIntersectsObstacle(a, c, PATH_CLEARANCE - 0.02, FLOOR_OBSTACLES[floor])) continue
      // Walking off may start close to the other person, but must not lead through them
      if (others.some((b) => (c.x - a.x) * (b.x - a.x) + (c.z - a.z) * (b.z - a.z) > 0.35 * dist * Math.hypot(b.x - a.x, b.z - a.z))) continue
      best = c
      bestDist = dist
    }
    if (!best) return false
    a.waypoints = [best]
    a.yielding = true
    a.stuckCount = 0
    a.progressX = a.x
    a.progressZ = a.z
    a.progressTimer = PROGRESS_CHECK_SECONDS * 2
    return true
  }

  /** Skips a corner as soon as the next stretch is in plain sight, which rounds off the route. */
  private takeShortcut(a: ManagedAgentNavState, dt: number): void {
    if (a.yielding) return
    a.shortcutTimer -= dt
    if (a.shortcutTimer > 0 || a.waypoints.length < 2) return
    a.shortcutTimer = SHORTCUT_SECONDS
    const next = a.waypoints[0]!
    const after = a.waypoints[1]!
    // Look a little way along the next stretch instead of only at its far end
    const length = Math.hypot(after.x - next.x, after.z - next.z)
    const t = Math.min(1, 0.45 / Math.max(length, 0.01))
    const ahead = { x: next.x + (after.x - next.x) * t, z: next.z + (after.z - next.z) * t }
    if (segmentIntersectsObstacle(a, ahead, PATH_CLEARANCE, FLOOR_OBSTACLES[floorOf(a.x)])) return
    if (t >= 1) a.waypoints.shift()
    else a.waypoints[0] = ahead
  }

  private stepSubframe(dt: number): void {
    this.idleLife?.step(dt)
    const list = this.everyone()
    this.lifts.step(dt, list)

    for (const a of list) {
      if (this.lifts.inCab(a)) {
        this.lifts.move(a, dt)
        continue
      }
      if (this.stepDock(a, list, dt)) continue
      if (a.departureDelay > 0) {
        a.departureDelay = Math.max(0, a.departureDelay - dt)
        a.walking = false
        continue
      }

      if (a.waypoints.length > 0) {
        a.progressTimer -= dt
        if (a.progressTimer <= 0) {
          const progress = Math.hypot(a.x - a.progressX, a.z - a.progressZ)
          if (progress < (MIN_PROGRESS * a.speed) / WALK_SPEED) {
            a.stuckCount += 1
            // Two people face to face in a narrow gap: one of them makes room, at a different moment each
            if (a.stuckCount < 2 + (a.slotIndex % 3) || !this.stepAside(a, list)) this.planRoute(a)
          } else {
            a.stuckCount = 0
            a.progressX = a.x
            a.progressZ = a.z
            a.progressTimer = PROGRESS_CHECK_SECONDS
          }
        }
      }

      this.takeShortcut(a, dt)
      const next = a.waypoints[0]
      if (!next) {
        if (a.lift) {
          a.vx = 0
          a.vz = 0
          a.walking = false
          // Faces the doors
          turnTowards(a, Math.PI, dt)
          this.lifts.reached(a)
          continue
        }
        if (a.target.approach) {
          a.dock = 'in'
          a.dockExit = a.target.approach
          a.seat = { x: a.target.x, z: a.target.z }
          a.seatHipY = a.target.hipY
          a.seatFacing = a.target.facing
          a.seatPull = a.target.pull ?? 0
          a.chairPull = 0
          a.dockStage = 0
          a.dockWait = 0
          a.walking = false
          continue
        }
        a.vx = 0
        a.vz = 0
        a.walking = false
        a.arrived = true
        a.seated = a.target.seated
        turnTowards(a, a.target.facing, dt)
        continue
      }

      const toX = next.x - a.x
      const toZ = next.z - a.z
      const distToWp = Math.hypot(toX, toZ)

      const lastStretch = a.waypoints.length === 1
      if (distToWp < (lastStretch ? ARRIVE_DIST : WAYPOINT_REACH_DIST)) {
        a.waypoints.shift()
        if (a.yielding) {
          // Out of the way: let the other one pass before trying again
          this.planRoute(a)
          a.departureDelay = 1.1
          continue
        }
        if (a.waypoints.length === 0 && !a.target.approach && !a.lift) {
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
        if (other.id === a.id || other.dock === 'docked') continue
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

      // Slow down before the goal, and turn on the spot before setting off in another direction
      const cruise = lastStretch ? Math.min(a.speed, 0.1 + Math.sqrt(2 * BRAKING * distToWp)) : a.speed
      const turnLeft = Math.abs(wrapAngle(Math.atan2(dirX, dirZ) - a.facing))
      const pace = cruise * speedScale * (turnLeft > 1.9 ? 0.12 : turnLeft > 1 ? 0.5 : 1)
      let wantX = dirX * pace + steerX
      let wantZ = dirZ * pace + steerZ
      const want = Math.hypot(wantX, wantZ)
      if (want > cruise && want > 1e-5) {
        wantX = (wantX / want) * cruise
        wantZ = (wantZ / want) * cruise
      }
      const changeX = wantX - a.vx
      const changeZ = wantZ - a.vz
      const change = Math.hypot(changeX, changeZ)
      const step = change > 1e-6 ? Math.min(1, (ACCELERATION * dt) / change) : 0
      a.vx += changeX * step
      a.vz += changeZ * step
      const speed = Math.hypot(a.vx, a.vz)
      // Never overshoot the final point
      const limit = lastStretch && speed * dt > distToWp ? distToWp / (speed * dt) : 1
      a.x += a.vx * dt * limit
      a.z += a.vz * dt * limit
      a.arrived = false
      a.seated = false
      a.walking = speed > 0.12
      turnTowards(a, speed > 0.25 ? Math.atan2(a.vx, a.vz) : Math.atan2(dirX, dirZ), dt)
    }

    // Agents on or beside a seat are inside furniture on purpose; everyone else must stay clear
    const walkers = list.filter((a) => a.dock === 'none')
    // Hard non-penetration solver: zero agent-agent and zero agent-obstacle overlap
    for (let iter = 0; iter < 6; iter += 1) {
      for (let i = 0; i < walkers.length; i += 1) {
        const a = walkers[i]!
        for (let j = i + 1; j < walkers.length; j += 1) {
          const b = walkers[j]!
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

            const aFixed = (a.arrived || a.lift !== null) && a.waypoints.length === 0
            const bFixed = (b.arrived || b.lift !== null) && b.waypoints.length === 0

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

      for (const a of walkers) {
        const floor = floorOf(a.x)
        for (const rect of FLOOR_OBSTACLES[floor]) {
          if (circleIntersectsRect(a.x, a.z, AGENT_RADIUS, rect)) {
            const resolved = pushOutOfRect(a.x, a.z, AGENT_RADIUS, rect)
            a.x = resolved.x
            a.z = resolved.z
          }
        }
        a.x = Math.max(
          floor * UPPER_OFFSET + OFFICE_BOUNDS.minX + 0.12 + AGENT_RADIUS,
          Math.min(floor * UPPER_OFFSET + OFFICE_BOUNDS.maxX - 0.12 - AGENT_RADIUS, a.x),
        )
        a.z = Math.max(
          OFFICE_BOUNDS.minZ + 0.12 + AGENT_RADIUS,
          Math.min(OFFICE_BOUNDS.maxZ - 0.12 - AGENT_RADIUS, a.z),
        )
      }
    }
    for (const a of list) a.y = this.lifts.heightOf(a)
  }
}

/** Eases the agent's heading; returns the angle that was left before this step. */
function turnTowards(a: ManagedAgentNavState, heading: number, dt: number, ease = 1): number {
  const diff = wrapAngle(heading - a.facing)
  const limit = TURN_RATE * ease * dt
  a.facing += Math.max(-limit, Math.min(limit, diff * Math.min(1, dt * 9 * ease)))
  return diff
}
