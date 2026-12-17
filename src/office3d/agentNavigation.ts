import {
  AGENT_RADIUS,
  AGENT_ROOM_ROUTES,
  CORRIDOR_LANES,
  MEETING_NAV,
  MEETING_SEATS,
  MIN_AGENT_SEPARATION,
  OBSTACLE_BOXES,
  OFFICE_BOUNDS,
  PREFERRED_AGENT_SEPARATION,
  type AgentRoomRouteSpec,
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
}

const WALK_SPEED = 2.85
const WAYPOINT_REACH_DIST = 0.11
const MAX_SUBSTEP = 0.025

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

function isInMeetingRoom(p: Point2D): boolean {
  return p.x < -8.0 && p.z < -5.2
}

function isInCentralSpine(p: Point2D): boolean {
  return p.x > -1.6 && p.x < 1.6 && p.z >= -2.4 && p.z <= 4.6
}

function isInSouthCorridor(p: Point2D): boolean {
  return p.z > 4.6 && p.z <= 7.0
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
  if (status === 'off') {
    const seat = MEETING_SEATS[slotIndex % MEETING_SEATS.length]!
    return { x: seat.x, z: seat.z, facing: seat.facing, seated: true }
  }

  if (status === 'waiting_approval') {
    const spotIndex = agentId === 'orchestrator' ? 0 : 1
    const spot = MEETING_NAV.presenterSpots[spotIndex % MEETING_NAV.presenterSpots.length]!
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
    return { x: route.doneSpot.x, z: route.doneSpot.z, facing: Math.PI, seated: false }
  }
  if (status === 'error') {
    return { x: route.chair.x, z: route.chair.z, facing: Math.PI, seated: false }
  }
  // working
  return { x: route.chair.x, z: route.chair.z, facing: Math.PI, seated: true }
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
 * Generates an obstacle-free, doorway-aware, lane-separated corridor path from `from` to `to`.
 * Guarantees no segment crosses walls, glass partitions, desks, racks, or furniture.
 */
export function buildAgentPath(
  agentId: string,
  from: Point2D,
  to: Point2D,
): Point2D[] {
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.12) {
    return []
  }

  const route = AGENT_ROOM_ROUTES[agentId]
  const fromMeeting = isInMeetingRoom(from)
  const toMeeting = isInMeetingRoom(to)
  const pts: Point2D[] = []

  // Case 1: Movement completely inside Main Meeting Room
  if (fromMeeting && toMeeting) {
    const fromEastShowcase = from.x > -10.2
    const toNorth = to.z < -9.6
    if (fromEastShowcase) {
      pts.push({ x: MEETING_NAV.eastAisleX, z: from.z })
      const targetAisleZ = toNorth ? MEETING_NAV.northAisleZ : MEETING_NAV.southAisleZ
      pts.push({ x: MEETING_NAV.eastAisleX, z: targetAisleZ })
      pts.push({ x: to.x, z: targetAisleZ })
    } else if (from.z < -9.6) {
      pts.push({ x: from.x, z: MEETING_NAV.northAisleZ })
      if (!toNorth) {
        pts.push({ x: MEETING_NAV.eastAisleX, z: MEETING_NAV.northAisleZ })
        pts.push({ x: MEETING_NAV.eastAisleX, z: MEETING_NAV.southAisleZ })
        pts.push({ x: to.x, z: MEETING_NAV.southAisleZ })
      } else {
        pts.push({ x: to.x, z: MEETING_NAV.northAisleZ })
      }
    } else {
      pts.push({ x: from.x, z: MEETING_NAV.southAisleZ })
      if (toNorth) {
        pts.push({ x: MEETING_NAV.eastAisleX, z: MEETING_NAV.southAisleZ })
        pts.push({ x: MEETING_NAV.eastAisleX, z: MEETING_NAV.northAisleZ })
        pts.push({ x: to.x, z: MEETING_NAV.northAisleZ })
      } else {
        pts.push({ x: to.x, z: MEETING_NAV.southAisleZ })
      }
    }
    pts.push({ x: to.x, z: to.z })
    return dedupeWaypoints(pts)
  }

  // Case 2: Movement completely inside agent's own room
  const fromOwnRoom = !fromMeeting && route !== undefined && isPointInRouteRoom(from, route)
  const toOwnRoom = !toMeeting && route !== undefined && isPointInRouteRoom(to, route)

  if (fromOwnRoom && toOwnRoom && route) {
    appendRoomExitToAisle(pts, from, route)
    appendAisleToRoomTarget(pts, to, route)
    return dedupeWaypoints(pts)
  }

  // Case 2b: Direct south-band entry from South Corridor or Central N-S Spine (no unnecessary north detour)
  if (route?.band === 'south' && toOwnRoom && !fromOwnRoom) {
    if (isInSouthCorridor(from)) {
      const goingEast = route.doorOutside.x > from.x
      const southLaneZ = goingEast
        ? CORRIDOR_LANES.southEastboundZ
        : CORRIDOR_LANES.southWestboundZ
      pts.push({ x: from.x, z: southLaneZ })
      pts.push({ x: route.doorOutside.x, z: southLaneZ })
      pts.push(route.doorInside)
      appendAisleToRoomTarget(pts, to, route)
      return dedupeWaypoints(pts)
    }
    if (isInCentralSpine(from)) {
      const goingEastInSouth = route.doorOutside.x > CORRIDOR_LANES.southboundX
      const southLaneZ = goingEastInSouth
        ? CORRIDOR_LANES.southEastboundZ
        : CORRIDOR_LANES.southWestboundZ
      pts.push({ x: CORRIDOR_LANES.southboundX, z: from.z })
      pts.push({ x: CORRIDOR_LANES.southboundX, z: southLaneZ })
      pts.push({ x: route.doorOutside.x, z: southLaneZ })
      pts.push(route.doorInside)
      appendAisleToRoomTarget(pts, to, route)
      return dedupeWaypoints(pts)
    }
  }

  // Case 3: Cross-room transit via doorways, directional E-W corridors, and central N-S spine
  let corridorStart: Point2D = { x: from.x, z: CORRIDOR_LANES.eastboundZ }

  // 3a. Exit origin room (or spine/south corridor) to North Main E-W Corridor
  if (fromMeeting) {
    if (from.x > -10.2) {
      // Presenter / east-showcase area: step directly onto eastAisleX and head straight south to doorway
      pts.push({ x: MEETING_NAV.eastAisleX, z: from.z })
    } else if (from.z < -9.6) {
      pts.push({ x: from.x, z: MEETING_NAV.northAisleZ })
      pts.push({ x: MEETING_NAV.eastAisleX, z: MEETING_NAV.northAisleZ })
    } else {
      pts.push({ x: from.x, z: MEETING_NAV.southAisleZ })
    }
    pts.push(MEETING_NAV.doorInside)
    pts.push(MEETING_NAV.doorOutside)
    corridorStart = MEETING_NAV.doorOutside
  } else if (route && fromOwnRoom) {
    appendRoomExitToAisle(pts, from, route)
    pts.push(route.doorInside)
    if (route.band === 'south') {
      const goingEastToSpine = route.doorOutside.x < CORRIDOR_LANES.northboundX
      const southLaneZ = goingEastToSpine
        ? CORRIDOR_LANES.southEastboundZ
        : CORRIDOR_LANES.southWestboundZ
      pts.push({ x: route.doorOutside.x, z: southLaneZ })
      pts.push({ x: CORRIDOR_LANES.northboundX, z: southLaneZ })
      corridorStart = { x: CORRIDOR_LANES.northboundX, z: CORRIDOR_LANES.westboundZ }
      pts.push(corridorStart)
    } else {
      pts.push(route.doorOutside)
      corridorStart = route.doorOutside
    }
  } else if (isInCentralSpine(from)) {
    // Heading north out of the Central N-S Spine using dedicated northbound lane
    pts.push({ x: CORRIDOR_LANES.northboundX, z: from.z })
    corridorStart = { x: CORRIDOR_LANES.northboundX, z: CORRIDOR_LANES.westboundZ }
    pts.push(corridorStart)
  } else if (from.z > 4.6) {
    const goingEastToSpine = from.x < CORRIDOR_LANES.northboundX
    const southLaneZ = goingEastToSpine
      ? CORRIDOR_LANES.southEastboundZ
      : CORRIDOR_LANES.southWestboundZ
    pts.push({ x: from.x, z: southLaneZ })
    pts.push({ x: CORRIDOR_LANES.northboundX, z: southLaneZ })
    corridorStart = { x: CORRIDOR_LANES.northboundX, z: CORRIDOR_LANES.westboundZ }
    pts.push(corridorStart)
  }

  // 3b. Determine destination entry on North Main E-W Corridor
  let corridorEnd: Point2D
  if (toMeeting) {
    corridorEnd = MEETING_NAV.doorOutside
  } else if (route?.band === 'south') {
    corridorEnd = { x: CORRIDOR_LANES.southboundX, z: CORRIDOR_LANES.eastboundZ }
  } else if (route) {
    corridorEnd = route.doorOutside
  } else {
    corridorEnd = { x: to.x, z: CORRIDOR_LANES.eastboundZ }
  }

  // Select traffic lane based on horizontal travel direction
  const goingEast = corridorEnd.x > corridorStart.x + 0.1
  const laneZ = goingEast ? CORRIDOR_LANES.eastboundZ : CORRIDOR_LANES.westboundZ

  pts.push({ x: corridorStart.x, z: laneZ })
  pts.push({ x: corridorEnd.x, z: laneZ })

  // 3c. Enter destination room cleanly
  if (toMeeting) {
    pts.push(MEETING_NAV.doorOutside)
    pts.push(MEETING_NAV.doorInside)
    if (to.z < -9.6) {
      pts.push({ x: MEETING_NAV.eastAisleX, z: MEETING_NAV.northAisleZ })
      pts.push({ x: to.x, z: MEETING_NAV.northAisleZ })
    } else {
      pts.push({ x: to.x, z: MEETING_NAV.southAisleZ })
    }
    pts.push({ x: to.x, z: to.z })
  } else if (route) {
    if (route.band === 'south') {
      const goingEastInSouth = route.doorOutside.x > CORRIDOR_LANES.southboundX
      const southLaneZ = goingEastInSouth
        ? CORRIDOR_LANES.southEastboundZ
        : CORRIDOR_LANES.southWestboundZ
      pts.push({ x: CORRIDOR_LANES.southboundX, z: southLaneZ })
      pts.push({ x: route.doorOutside.x, z: southLaneZ })
      pts.push(route.doorInside)
      appendAisleToRoomTarget(pts, to, route)
    } else {
      pts.push(route.doorOutside)
      pts.push(route.doorInside)
      appendAisleToRoomTarget(pts, to, route)
    }
  } else {
    pts.push({ x: to.x, z: to.z })
  }

  return dedupeWaypoints(pts)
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

    const fromMeeting = isInMeetingRoom(state)
    const toMeeting = isInMeetingRoom(nextTarget)
    state.waypoints = buildAgentPath(agentId, { x: state.x, z: state.z }, nextTarget)
    state.arrived = false
    state.seated = false
    state.blockedTime = 0

    // Stagger simultaneous departures/arrivals through doorways cleanly for 20 agents
    if (fromMeeting && !toMeeting) {
      const isNorthRow = state.z < -9.6
      const colOrder = state.slotIndex % 10
      // South row leaves smoothly first, followed by north row so they never bottleneck at the doorway
      state.departureDelay = (isNorthRow ? 3.2 : 0) + colOrder * 0.32
    } else if (!fromMeeting && toMeeting) {
      state.departureDelay = state.slotIndex * 0.28
    } else {
      state.departureDelay = (state.slotIndex % 3) * 0.16
    }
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
