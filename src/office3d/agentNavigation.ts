import * as THREE from 'three'
import type { AgentStatus } from '../domain/types'
import {
  AGENT_ROOM_ROUTES,
  AgentRoomRouteSpec,
  ARCHITECTURAL_SEGMENTS,
  CORRIDOR_LANES,
  FURNITURE_OBSTACLES,
  MEETING_NAV,
  MEETING_SEATS,
  OBSTACLE_BOXES,
  OFFICE_BOUNDS,
  Point2D,
  Rect2D,
  WallSegmentSpec,
} from '../data/officeLayout'

export interface CharacterPoseTarget {
  x: number
  z: number
  facing: number
  seated: boolean
}

export interface ManagedAgentNavState {
  agentId: string
  x: number
  z: number
  facing: number
  status: AgentStatus
  arrived: boolean
  seated: boolean
  walking: boolean
  waypoints: Point2D[]
  currentWaypoint: number
  targetPose: CharacterPoseTarget
  currentRoomId: string | null
}

/** Check if a circle at (x,z) with radius intersects any obstacle rect. */
export function findIntersectingObstacle(
  x: number,
  z: number,
  radius = 0.32,
  obstacles: readonly Rect2D[] = OBSTACLE_BOXES,
): Rect2D | null {
  for (const rect of obstacles) {
    const closestX = Math.max(rect.minX, Math.min(x, rect.maxX))
    const closestZ = Math.max(rect.minZ, Math.min(z, rect.maxZ))
    const dx = x - closestX
    const dz = z - closestZ
    if (dx * dx + dz * dz < radius * radius) return rect
  }
  return null
}

/** Sample a line segment a->b and return first obstacle intersected, or null if clear. */
export function segmentIntersectsObstacle(
  a: Point2D,
  b: Point2D,
  radius = 0.32,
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
    return { x: x + (dx / dist) * overlap, z: z + (dz / dist) * overlap }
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

function isInMeetingRoom(p: Point2D): boolean {
  return p.x > -9 && p.x < -2 && p.z > -11.5 && p.z < -5
}

function isInCeoRoom(p: Point2D): boolean {
  return p.x > -16 && p.x < -9 && p.z > -11.5 && p.z < -5
}

function isInNorthZone(p: Point2D): boolean {
  return p.z < -4.5
}

function isInWorkbenchZone(p: Point2D): boolean {
  return p.z >= -4.5 && p.z <= 6.5 && p.x > -9 && p.x < 7
}

function isInCentralSpine(p: Point2D): boolean {
  return p.x > -2 && p.x < 0 && p.z >= -4.5 && p.z <= 6.5
}

function isInSouthZone(p: Point2D): boolean {
  return p.z > 6.5
}

function isPointInRouteRoom(p: Point2D, route: AgentRoomRouteSpec): boolean {
  const b = route.roomBounds
  return p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ
}

function dedupeWaypoints(points: Point2D[]): Point2D[] {
  const out: Point2D[] = []
  for (const pt of points) {
    const prev = out[out.length - 1]
    if (!prev || Math.hypot(pt.x - prev.x, pt.z - prev.z) > 0.08) {
      out.push({ x: pt.x, z: pt.z })
    }
  }
  return out
}

export function getTargetForStatus(
  agentId: string,
  slotIndex: number,
  status: AgentStatus,
): CharacterPoseTarget {
  const route = AGENT_ROOM_ROUTES[agentId]

  if (status === 'off') {
    // Off: sit at workstation (or CEO chair for orchestrator)
    if (agentId === '00-orchestrator' && route) {
      return { x: route.chair.x, z: route.chair.z, facing: Math.PI, seated: true }
    }
    if (route) {
      return { x: route.chair.x, z: route.chair.z, facing: route.chair.z > 0 ? Math.PI : 0, seated: true }
    }
    // Fallback to meeting seats
    const seat = MEETING_SEATS[slotIndex % MEETING_SEATS.length]!
    return { x: seat.x, z: seat.z, facing: seat.facing, seated: true }
  }

  if (status === 'waiting_approval') {
    // Presenter spot in meeting room
    const spotIndex = agentId === '00-orchestrator' ? 0 : 1
    const spot = MEETING_NAV.presenterSpots[spotIndex % MEETING_NAV.presenterSpots.length]!
    return { x: spot.x, z: spot.z, facing: spot.facing, seated: false }
  }

  if (!route) {
    const seat = MEETING_SEATS[slotIndex % MEETING_SEATS.length]!
    return { x: seat.x, z: seat.z, facing: seat.facing, seated: true }
  }

  if (status === 'ready') {
    return { x: route.readySpot.x, z: route.readySpot.z, facing: 0, seated: false }
  }
  if (status === 'done') {
    return { x: route.doneSpot.x, z: route.doneSpot.z, facing: Math.PI, seated: false }
  }
  if (status === 'error') {
    return { x: route.chair.x, z: route.chair.z, facing: Math.PI, seated: false }
  }
  // working
  return { x: route.chair.x, z: route.chair.z, facing: route.chair.z > 0 ? Math.PI : 0, seated: true }
}

function appendRoomExitToAisle(pts: Point2D[], from: Point2D, route: AgentRoomRouteSpec): void {
  if (route.band === 'north') {
    pts.push({ x: from.x, z: route.frontAisleZ })
    pts.push({ x: route.roomAisleX, z: route.frontAisleZ })
    return
  }
  const aisleZ = from.z < route.desk.z ? route.frontAisleZ : route.backAisleZ
  pts.push({ x: from.x, z: aisleZ })
  pts.push({ x: route.roomAisleX, z: aisleZ })
}

function appendAisleToRoomTarget(pts: Point2D[], to: Point2D, route: AgentRoomRouteSpec): void {
  if (route.band === 'north') {
    pts.push({ x: route.roomAisleX, z: route.frontAisleZ })
    pts.push({ x: to.x, z: route.frontAisleZ })
    pts.push({ x: to.x, z: to.z })
    return
  }
  const aisleZ = to.z < route.desk.z ? route.frontAisleZ : route.backAisleZ
  pts.push({ x: route.roomAisleX, z: aisleZ })
  pts.push({ x: to.x, z: aisleZ })
  pts.push({ x: to.x, z: to.z })
}

/**
 * Generates an obstacle-free, doorway-aware, lane-separated path from `from` to `to`.
 * New layout:
 * - North zone (Z < -4.5): CEO room, Meeting room, Library, Elevator, Server room
 * - Main E-W corridor at Z = -4.5
 * - Workbench zone (-4.5 <= Z <= 6.5): two benches with central N-S spine at X = -1
 * - Central N-S spine at X = -1
 * - South zone (Z > 6.5): Lounge (SW), Cafe (SE)
 * - South E-W corridor at Z = 8.5
 */
export function buildAgentPath(
  agentId: string,
  from: Point2D,
  to: Point2D,
): Point2D[] {
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.12) return []

  const route = AGENT_ROOM_ROUTES[agentId]
  const fromMeeting = isInMeetingRoom(from)
  const toMeeting = isInMeetingRoom(to)
  const fromCeo = isInCeoRoom(from)
  const toCeo = isInCeoRoom(to)
  const fromNorth = isInNorthZone(from)
  const toNorth = isInNorthZone(to)
  const fromWorkbench = isInWorkbenchZone(from)
  const toWorkbench = isInWorkbenchZone(to)
  const fromSpine = isInCentralSpine(from)
  const toSpine = isInCentralSpine(to)
  const fromSouth = isInSouthZone(from)
  const toSouth = isInSouthZone(to)

  const pts: Point2D[] = []

  // Case 1: Both in Meeting Room
  if (fromMeeting && toMeeting) {
    const fromEast = from.x > -5.5
    const toNorthSide = to.z < -8.25
    if (fromEast) {
      pts.push({ x: -5.5, z: from.z })
      const targetAisleZ = toNorthSide ? -10.2 : -6.3
      pts.push({ x: -5.5, z: targetAisleZ })
      pts.push({ x: to.x, z: targetAisleZ })
    } else if (from.z < -8.25) {
      pts.push({ x: from.x, z: -10.2 })
      if (!toNorthSide) {
        pts.push({ x: -5.5, z: -10.2 })
        pts.push({ x: -5.5, z: -6.3 })
        pts.push({ x: to.x, z: -6.3 })
      } else {
        pts.push({ x: to.x, z: -10.2 })
      }
    } else {
      pts.push({ x: from.x, z: -6.3 })
      if (toNorthSide) {
        pts.push({ x: -5.5, z: -6.3 })
        pts.push({ x: -5.5, z: -10.2 })
        pts.push({ x: to.x, z: -10.2 })
      } else {
        pts.push({ x: to.x, z: -6.3 })
      }
    }
    pts.push({ x: to.x, z: to.z })
    return dedupeWaypoints(pts)
  }

  // Case 2: Both in same workbench zone
  if (fromWorkbench && toWorkbench && route?.band === 'middle') {
    appendRoomExitToAisle(pts, from, route)
    appendAisleToRoomTarget(pts, to, route)
    return dedupeWaypoints(pts)
  }

  // Case 3: Cross-zone via corridors
  // 3a. Exit origin to Main E-W Corridor (Z = -4.5)
  let corridorStart: Point2D = { x: from.x, z: CORRIDOR_LANES.mainEastWestZ }

  if (fromMeeting) {
    // Exit meeting room via south glass wall at Z = -5, then to corridor
    const doorX = from.x > -5.5 ? -5.5 : from.x
    pts.push({ x: doorX, z: -5.1 })
    pts.push({ x: doorX, z: -4.5 })
    corridorStart = { x: doorX, z: -4.5 }
  } else if (fromCeo) {
    // Exit CEO room via east glass wall gap at X = -12.5
    pts.push({ x: -12.5, z: from.z })
    pts.push({ x: -12.5, z: -4.5 })
    corridorStart = { x: -12.5, z: -4.5 }
  } else if (fromNorth && !fromMeeting && !fromCeo) {
    // Library, Elevator, Server room - exit south to corridor
    const exitX = Math.max(-9, Math.min(7, from.x)) // clamp to corridor span
    pts.push({ x: exitX, z: -4.5 })
    corridorStart = { x: exitX, z: -4.5 }
  } else if (fromWorkbench) {
    // Exit workbench zone south to central spine, then to corridor
    if (fromSpine) {
      pts.push({ x: -1, z: from.z })
      pts.push({ x: -1, z: -4.5 })
      corridorStart = { x: -1, z: -4.5 }
    } else {
      // Move to spine first
      pts.push({ x: from.x, z: from.z < 1 ? -1.5 : 4 })
      pts.push({ x: -1, z: from.z < 1 ? -1.5 : 4 })
      pts.push({ x: -1, z: -4.5 })
      corridorStart = { x: -1, z: -4.5 }
    }
  } else if (fromSouth) {
    // From south zone: go north via central spine to main corridor
    pts.push({ x: from.x, z: 8.5 })
    pts.push({ x: -1, z: 8.5 })
    pts.push({ x: -1, z: -4.5 })
    corridorStart = { x: -1, z: -4.5 }
  }

  // 3b. Travel along Main E-W Corridor (Z = -4.5) to target column
  let corridorEnd: Point2D
  if (toMeeting) {
    corridorEnd = { x: to.x > -5.5 ? -5.5 : to.x, z: -4.5 }
  } else if (toCeo) {
    corridorEnd = { x: -12.5, z: -4.5 }
  } else if (toNorth) {
    corridorEnd = { x: Math.max(-9, Math.min(7, to.x)), z: -4.5 }
  } else if (toWorkbench) {
    corridorEnd = { x: -1, z: -4.5 }
  } else if (toSouth) {
    corridorEnd = { x: -1, z: -4.5 }
  } else {
    corridorEnd = { x: from.x, z: -4.5 }
  }

  if (corridorStart.x !== corridorEnd.x) {
    // Use correct lane based on direction
    const goingEast = corridorEnd.x > corridorStart.x
    const laneZ = goingEast ? -4.25 : -4.75 // slight offset for separation
    if (corridorStart.z !== laneZ) pts.push({ x: corridorStart.x, z: laneZ })
    pts.push({ x: corridorEnd.x, z: laneZ })
  }

  // 3c. Exit corridor to destination
  if (toMeeting) {
    // Enter meeting room from south
    pts.push({ x: corridorEnd.x, z: -5.1 })
    pts.push({ x: to.x, z: to.z })
  } else if (toCeo) {
    // Enter CEO room from east gap
    pts.push({ x: -12.5, z: -4.5 })
    pts.push({ x: -12.5, z: to.z })
    pts.push({ x: to.x, z: to.z })
  } else if (toNorth) {
    pts.push({ x: corridorEnd.x, z: -4.5 })
    pts.push({ x: to.x, z: to.z })
  } else if (toWorkbench) {
    // Enter workbench zone via central spine
    pts.push({ x: -1, z: -4.5 })
    if (toSpine) {
      pts.push({ x: -1, z: to.z })
      pts.push({ x: to.x, z: to.z })
    } else {
      // Move along spine to correct bench side, then to desk
      const benchSideZ = to.z < 1 ? -1.5 : 4
      pts.push({ x: -1, z: benchSideZ })
      pts.push({ x: to.x, z: benchSideZ })
      pts.push({ x: to.x, z: to.z })
    }
  } else if (toSouth) {
    // Go south via spine to south corridor, then to destination
    pts.push({ x: -1, z: -4.5 })
    pts.push({ x: -1, z: 8.5 })
    pts.push({ x: to.x, z: 8.5 })
    pts.push({ x: to.x, z: to.z })
  }

  return dedupeWaypoints(pts)
}

const MAX_SUBSTEP = 0.18
const ARRIVAL_RADIUS = 0.28
const WAYPOINT_RADIUS = 0.22

export class AgentNavigationSystem {
  private agents = new Map<string, ManagedAgentNavState>()
  private scenario: any
  private currentStep = 0

  constructor(agentIds: readonly string[]) {
    for (const id of agentIds) {
      const route = AGENT_ROOM_ROUTES[id]
      const start = route
        ? { x: route.chair.x, z: route.chair.z, facing: route.chair.z > 0 ? Math.PI : 0, seated: true }
        : { x: -5.5, z: -8, facing: 0, seated: true }

      this.agents.set(id, {
        agentId: id,
        x: start.x,
        z: start.z,
        facing: start.facing,
        status: 'off',
        arrived: true,
        seated: start.seated,
        walking: false,
        waypoints: [],
        currentWaypoint: 0,
        targetPose: start,
        currentRoomId: route?.roomId ?? null,
      })
    }
  }

  setScenario(scenario: any) {
    this.scenario = scenario
  }

  getAgent(id: string): ManagedAgentNavState | undefined {
    return this.agents.get(id)
  }

  getAllAgents(): ManagedAgentNavState[] {
    return Array.from(this.agents.values())
  }

  setAgentStatus(agentId: string, status: AgentStatus, slotIndex: number) {
    const agent = this.agents.get(agentId)
    if (!agent) return

    const target = getTargetForStatus(agentId, slotIndex, status)
    agent.targetPose = target
    agent.status = status
    agent.arrived = false
    agent.seated = target.seated

    const from = { x: agent.x, z: agent.z }
    const to = { x: target.x, z: target.z }

    if (Math.hypot(to.x - from.x, to.z - from.z) < ARRIVAL_RADIUS) {
      agent.arrived = true
      agent.walking = false
      agent.waypoints = []
      agent.currentWaypoint = 0
      agent.facing = target.facing
      return
    }

    agent.waypoints = buildAgentPath(agentId, from, to)
    agent.currentWaypoint = 0
    agent.walking = agent.waypoints.length > 0
  }

  step(deltaTime: number, reducedMotion: boolean) {
    for (const agent of this.agents.values()) {
      if (!agent.walking || agent.waypoints.length === 0) continue

      const wp = agent.waypoints[agent.currentWaypoint]
      if (!wp) {
        agent.walking = false
        agent.arrived = true
        agent.facing = agent.targetPose.facing
        continue
      }

      const dx = wp.x - agent.x
      const dz = wp.z - agent.z
      const dist = Math.hypot(dx, dz)

      if (dist < WAYPOINT_RADIUS) {
        agent.currentWaypoint += 1
        if (agent.currentWaypoint >= agent.waypoints.length) {
          agent.walking = false
          agent.arrived = true
          agent.facing = agent.targetPose.facing
        }
        continue
      }

      const maxStep = MAX_SUBSTEP * deltaTime * 60
      const step = Math.min(maxStep, dist)
      const nx = agent.x + (dx / dist) * step
      const nz = agent.z + (dz / dist) * step

      // Obstacle avoidance
      const hit = findIntersectingObstacle(nx, nz)
      if (hit) {
        const pushed = pushOutOfRect(nx, nz, 0.32, hit)
        agent.x = pushed.x
        agent.z = pushed.z
      } else {
        agent.x = nx
        agent.z = nz
      }

      if (!reducedMotion) {
        agent.facing = Math.atan2(dz, dx)
      }
    }
  }
}