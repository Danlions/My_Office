import { MCP_SERVERS } from './mcpServers'

export interface Rect2D {
  id: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface Point2D {
  x: number
  z: number
}

export interface WallSegmentSpec {
  id: string
  from: [number, number]
  to: [number, number]
  height: number
  thickness?: number
  kind: 'wall' | 'glass'
  panels?: number
}

export interface MeetingSeatSpec {
  x: number
  z: number
  facing: number
  row: 'north' | 'south'
}

export interface AgentRoomRouteSpec {
  roomId: string
  roomBounds: Rect2D
  desk: Point2D
  chair: Point2D
  readySpot: Point2D
  doneSpot: Point2D
  roomAisleX: number
  frontAisleZ: number
  backAisleZ: number
  doorInside: Point2D
  doorOutside: Point2D
  band: 'north' | 'middle' | 'south'
}

/** Global building footprint (1 unit = 1 meter): 33m x 23m loft interior */
export const OFFICE_BOUNDS = {
  width: 33,
  depth: 23,
  minX: -16.5,
  maxX: 16.5,
  minZ: -11.5,
  maxZ: 11.5,
} as const

/** Physical agent collision metrics (in meters) */
export const AGENT_RADIUS = 0.32
export const MIN_AGENT_SEPARATION = 0.78
export const PREFERRED_AGENT_SEPARATION = 0.98

/** Directional corridor lanes for open-plan navigation */
export const CORRIDOR_LANES = {
  /** Main E-W corridor between north rooms and work benches (Z = -4.5) */
  mainEastWestZ: -4.5,
  /** N-S spine between work benches and lounge/cafe (X = -1) */
  centralNorthSouthX: -1,
  /** South E-W corridor past lounge/cafe (Z = 8.5) */
  southEastWestZ: 8.5,
} as const

/** Workbench stations (2 benches × 6 stations) — agent spawn/desk positions */
const BENCH1_CX = -1 // bench 1 center X
const BENCH1_Z = -1 // bench 1 Z (facing north)
const BENCH2_CX = -1 // bench 2 center X
const BENCH2_Z = 3.4 // bench 2 Z (facing south)
const STATION_SPACING = 1.6
const STATION_START_X = BENCH1_CX - (STATION_SPACING * 5) / 2 // -4.4

function benchStation(side: 'north' | 'south', index: number): { desk: Point2D; chair: Point2D; readySpot: Point2D; doneSpot: Point2D } {
  const x = STATION_START_X + index * STATION_SPACING
  if (side === 'north') {
    // Bench 1: facing north (monitors south), chair behind at z + 1.05
    return {
      desk: { x, z: BENCH1_Z },
      chair: { x, z: BENCH1_Z + 1.05 },
      readySpot: { x, z: BENCH1_Z - 1.5 },
      doneSpot: { x, z: BENCH1_Z - 0.5 },
    }
  } else {
    // Bench 2: facing south (monitors north), chair behind at z - 1.05
    return {
      desk: { x, z: BENCH2_Z },
      chair: { x, z: BENCH2_Z - 1.05 },
      readySpot: { x, z: BENCH2_Z + 1.5 },
      doneSpot: { x, z: BENCH2_Z + 0.5 },
    }
  }
}

/** Meeting Room navigation landmarks (table at -5.5, -8; room -9..-2, -11.5..-5) */
export const MEETING_NAV = {
  doorOutside: { x: -5.5, z: -4.5 } as Point2D,
  doorInside: { x: -5.5, z: -5.1 } as Point2D,
  northAisleZ: -10.2,
  southAisleZ: -6.3,
  eastAisleX: -5.5,
  presenterSpots: [
    { x: -7.0, z: -9.5, facing: Math.PI },
    { x: -4.0, z: -9.5, facing: 0 },
  ] as readonly { x: number; z: number; facing: number }[],
} as const

/** 12 conference chairs around Meeting Table (-5.5, -8, size 7m x 1.5m) */
const MEETING_COL_XS = [-8.5, -7.5, -6.5, -5.5, -4.5, -3.5] as const

export const MEETING_SEATS: readonly MeetingSeatSpec[] = [
  ...MEETING_COL_XS.map((x) => ({ x, z: -10.2, facing: 0, row: 'north' as const })),
  ...MEETING_COL_XS.map((x) => ({ x, z: -5.8, facing: Math.PI, row: 'south' as const })),
]

/** Exact routing & workstation layout for all 13 agents of Tim Agent Iky */
export const AGENT_ROOM_ROUTES: Record<string, AgentRoomRouteSpec> = {
  // 00. Orchestrator — CEO Room (NW: -16..-9, -11..-5)
  '00-orchestrator': {
    roomId: 'ceo-room',
    roomBounds: { id: 'ceo-room', minX: -16, maxX: -9, minZ: -11, maxZ: -5 },
    desk: { x: -13, z: -9.2 },
    chair: { x: -13, z: -8.15 },
    readySpot: { x: -13, z: -10.5 },
    doneSpot: { x: -13, z: -7.5 },
    roomAisleX: -12.5,
    frontAisleZ: -5.5,
    backAisleZ: -7.5,
    doorInside: { x: -12.5, z: -5.5 },
    doorOutside: { x: -12.5, z: -4.5 },
    band: 'north',
  },

  // Workbench 1 (facing north) — stations 0-5
  '01-iot-mekatronika': {
    roomId: 'workbench-north',
    roomBounds: { id: 'workbench-north', minX: -9, maxX: 7, minZ: -4.5, maxZ: 1.5 },
    ...benchStation('north', 0),
    roomAisleX: -1,
    frontAisleZ: -4.5,
    backAisleZ: 1.5,
    doorInside: { x: -1, z: -4.5 },
    doorOutside: { x: -1, z: -4.5 },
    band: 'middle',
  },
  '02-software-web': {
    roomId: 'workbench-north',
    roomBounds: { id: 'workbench-north', minX: -9, maxX: 7, minZ: -4.5, maxZ: 1.5 },
    ...benchStation('north', 1),
    roomAisleX: -1,
    frontAisleZ: -4.5,
    backAisleZ: 1.5,
    doorInside: { x: -1, z: -4.5 },
    doorOutside: { x: -1, z: -4.5 },
    band: 'middle',
  },
  '03-ui-ux': {
    roomId: 'workbench-north',
    roomBounds: { id: 'workbench-north', minX: -9, maxX: 7, minZ: -4.5, maxZ: 1.5 },
    ...benchStation('north', 2),
    roomAisleX: -1,
    frontAisleZ: -4.5,
    backAisleZ: 1.5,
    doorInside: { x: -1, z: -4.5 },
    doorOutside: { x: -1, z: -4.5 },
    band: 'middle',
  },
  '04-dokumen': {
    roomId: 'workbench-north',
    roomBounds: { id: 'workbench-north', minX: -9, maxX: 7, minZ: -4.5, maxZ: 1.5 },
    ...benchStation('north', 3),
    roomAisleX: -1,
    frontAisleZ: -4.5,
    backAisleZ: 1.5,
    doorInside: { x: -1, z: -4.5 },
    doorOutside: { x: -1, z: -4.5 },
    band: 'middle',
  },
  '05-3d-animasi': {
    roomId: 'workbench-north',
    roomBounds: { id: 'workbench-north', minX: -9, maxX: 7, minZ: -4.5, maxZ: 1.5 },
    ...benchStation('north', 4),
    roomAisleX: -1,
    frontAisleZ: -4.5,
    backAisleZ: 1.5,
    doorInside: { x: -1, z: -4.5 },
    doorOutside: { x: -1, z: -4.5 },
    band: 'middle',
  },
  '06-video-motion': {
    roomId: 'workbench-north',
    roomBounds: { id: 'workbench-north', minX: -9, maxX: 7, minZ: -4.5, maxZ: 1.5 },
    ...benchStation('north', 5),
    roomAisleX: -1,
    frontAisleZ: -4.5,
    backAisleZ: 1.5,
    doorInside: { x: -1, z: -4.5 },
    doorOutside: { x: -1, z: -4.5 },
    band: 'middle',
  },

  // Workbench 2 (facing south) — stations 0-5
  '07-konten-edukasi-motivasi': {
    roomId: 'workbench-south',
    roomBounds: { id: 'workbench-south', minX: -9, maxX: 7, minZ: 1.5, maxZ: 6.5 },
    ...benchStation('south', 0),
    roomAisleX: -1,
    frontAisleZ: 1.5,
    backAisleZ: 6.5,
    doorInside: { x: -1, z: 1.5 },
    doorOutside: { x: -1, z: 1.5 },
    band: 'middle',
  },
  '08-researcher-rekomendasi': {
    roomId: 'workbench-south',
    roomBounds: { id: 'workbench-south', minX: -9, maxX: 7, minZ: 1.5, maxZ: 6.5 },
    ...benchStation('south', 1),
    roomAisleX: -1,
    frontAisleZ: 1.5,
    backAisleZ: 6.5,
    doorInside: { x: -1, z: 1.5 },
    doorOutside: { x: -1, z: 1.5 },
    band: 'middle',
  },
  '09-file-manager': {
    roomId: 'workbench-south',
    roomBounds: { id: 'workbench-south', minX: -9, maxX: 7, minZ: 1.5, maxZ: 6.5 },
    ...benchStation('south', 2),
    roomAisleX: -1,
    frontAisleZ: 1.5,
    backAisleZ: 6.5,
    doorInside: { x: -1, z: 1.5 },
    doorOutside: { x: -1, z: 1.5 },
    band: 'middle',
  },
  '10-release': {
    roomId: 'workbench-south',
    roomBounds: { id: 'workbench-south', minX: -9, maxX: 7, minZ: 1.5, maxZ: 6.5 },
    ...benchStation('south', 3),
    roomAisleX: -1,
    frontAisleZ: 1.5,
    backAisleZ: 6.5,
    doorInside: { x: -1, z: 1.5 },
    doorOutside: { x: -1, z: 1.5 },
    band: 'middle',
  },
  '11-security': {
    roomId: 'workbench-south',
    roomBounds: { id: 'workbench-south', minX: -9, maxX: 7, minZ: 1.5, maxZ: 6.5 },
    ...benchStation('south', 4),
    roomAisleX: -1,
    frontAisleZ: 1.5,
    backAisleZ: 6.5,
    doorInside: { x: -1, z: 1.5 },
    doorOutside: { x: -1, z: 1.5 },
    band: 'middle',
  },
  '12-supervisor': {
    roomId: 'workbench-south',
    roomBounds: { id: 'workbench-south', minX: -9, maxX: 7, minZ: 1.5, maxZ: 6.5 },
    ...benchStation('south', 5),
    roomAisleX: -1,
    frontAisleZ: 1.5,
    backAisleZ: 6.5,
    doorInside: { x: -1, z: 1.5 },
    doorOutside: { x: -1, z: 1.5 },
    band: 'middle',
  },
}

/** Architectural walls & glass partitions (single source of truth for 3D scene & collision boxes) */
export const ARCHITECTURAL_SEGMENTS: readonly WallSegmentSpec[] = [
  // Perimeter: North (steel-grid loft windows)
  { id: 'outer_north', from: [-16.5, -11.5], to: [16.5, -11.5], height: 4.2, thickness: 0.5, kind: 'wall', panels: 6 },
  // Perimeter: West (steel-grid loft windows)
  { id: 'outer_west', from: [-16.5, -11.5], to: [-16.5, 11.5], height: 4.2, thickness: 0.5, kind: 'wall', panels: 4 },
  // Perimeter: South (glass railing)
  { id: 'outer_south', from: [-16.5, 11.5], to: [16.5, 11.5], height: 1.25, thickness: 0.2, kind: 'wall' },
  // Perimeter: East (glass railing)
  { id: 'outer_east', from: [16.5, -11.5], to: [16.5, 11.5], height: 1.25, thickness: 0.2, kind: 'wall' },

  // CEO Room partitions
  { id: 'ceo_wall_s', from: [-9, -11.5], to: [-9, -5], height: 3.4, thickness: 0.15, kind: 'wall' },
  { id: 'ceo_wall_e', from: [-9, -5], to: [-2, -5], height: 3.4, thickness: 0.15, kind: 'wall' },
  { id: 'ceo_glass_w1', from: [-16.5, -5], to: [-13.1, -5], height: 3.4, kind: 'glass', panels: 3 },
  { id: 'ceo_glass_w2', from: [-11.9, -5], to: [-9, -5], height: 3.4, kind: 'glass', panels: 2 },

  // Meeting Room (fully glazed)
  { id: 'mtg_glass_n', from: [-9, -11.5], to: [-2, -11.5], height: 3.4, kind: 'glass', panels: 4 },
  { id: 'mtg_glass_e', from: [-2, -11.5], to: [-2, -5], height: 3.4, kind: 'glass', panels: 3 },
  { id: 'mtg_glass_s', from: [-2, -5], to: [-9, -5], height: 3.4, kind: 'glass', panels: 3 },
  { id: 'mtg_glass_w', from: [-9, -5], to: [-9, -11.5], height: 3.4, kind: 'glass', panels: 4 },

  // Library
  { id: 'lib_glass_n', from: [-2, -11.5], to: [5, -11.5], height: 3.4, kind: 'glass', panels: 4 },
  { id: 'lib_glass_e', from: [5, -11.5], to: [5, -5], height: 3.4, kind: 'glass', panels: 3 },
  { id: 'lib_wall_s', from: [5, -5], to: [-2, -5], height: 3.4, thickness: 0.15, kind: 'wall' },
  { id: 'lib_wall_w', from: [-2, -5], to: [-2, -11.5], height: 3.4, thickness: 0.15, kind: 'wall' },

  // Elevator shaft
  { id: 'elev_n', from: [5.2, -11.5], to: [9.8, -11.5], height: 4.2, thickness: 0.2, kind: 'wall' },
  { id: 'elev_e', from: [9.8, -11.5], to: [9.8, -8.4], height: 4.2, thickness: 0.2, kind: 'wall' },
  { id: 'elev_s', from: [9.8, -8.4], to: [5.2, -8.4], height: 4.2, thickness: 0.2, kind: 'wall' },
  { id: 'elev_w', from: [5.2, -8.4], to: [5.2, -11.5], height: 4.2, thickness: 0.2, kind: 'wall' },

  // Server Room (fully enclosed)
  { id: 'srv_n', from: [10, -11.5], to: [16, -11.5], height: 3.4, thickness: 0.2, kind: 'wall' },
  { id: 'srv_e', from: [16, -11.5], to: [16, -5], height: 3.4, thickness: 0.2, kind: 'wall' },
  { id: 'srv_s_e', from: [12, -5], to: [16, -5], height: 3.4, thickness: 0.2, kind: 'wall' },
  { id: 'srv_s_w1', from: [10, -5], to: [11.5, -5], height: 3.4, thickness: 0.2, kind: 'wall' },
  { id: 'srv_w', from: [10, -5], to: [10, -11.5], height: 3.4, thickness: 0.2, kind: 'wall' },

  // Lounge screen
  { id: 'lounge_screen', from: [-16.5, 5], to: [-7, 5], height: 1.45, kind: 'glass', panels: 4 },
]

function segmentToRect(seg: WallSegmentSpec): Rect2D {
  const half = (seg.thickness ?? 0.1) / 2
  return {
    id: seg.id,
    minX: Math.min(seg.from[0], seg.to[0]) - half,
    maxX: Math.max(seg.from[0], seg.to[0]) + half,
    minZ: Math.min(seg.from[1], seg.to[1]) - half,
    maxZ: Math.max(seg.from[1], seg.to[1]) + half,
  }
}

function buildAgentDeskObstacles(): Rect2D[] {
  const out: Rect2D[] = []
  for (const [id, route] of Object.entries(AGENT_ROOM_ROUTES)) {
    const isLead = id === '00-orchestrator'
    const halfW = isLead ? 1.2 : 0.76
    const halfD = isLead ? 0.56 : 0.43
    out.push({
      id: `desk_${id}`,
      minX: route.desk.x - halfW,
      maxX: route.desk.x + halfW,
      minZ: route.desk.z - halfD,
      maxZ: route.desk.z + halfD,
    })
  }
  return out
}

function buildMcpRackObstacles(): Rect2D[] {
  return MCP_SERVERS.map((server) => ({
    id: `rack_${server.id}`,
    minX: server.position.x - 0.46,
    maxX: server.position.x + 0.46,
    minZ: server.position.z - 0.4,
    maxZ: server.position.z + 0.4,
  }))
}

/** Solid furniture collision footprints (tables, desks, counters, sofas, racks, stage) */
export const FURNITURE_OBSTACLES: readonly Rect2D[] = [
  // Meeting table
  { id: 'meeting_table', minX: -8.5, maxX: -2.5, minZ: -10.35, maxZ: -5.65 },
  // CEO desk + credenza
  { id: 'ceo_desk', minX: -14.2, maxX: -11.8, minZ: -9.7, maxZ: -8.7 },
  { id: 'ceo_credenza', minX: -14, maxX: -12, minZ: -7.8, maxZ: -7.2 },
  // Workbench 1 (6 stations)
  { id: 'bench1', minX: -5.6, maxX: 3.2, minZ: -1.75, maxZ: -0.25 },
  // Workbench 2 (6 stations)
  { id: 'bench2', minX: -5.6, maxX: 3.2, minZ: 2.65, maxZ: 4.15 },
  // Library reading tables
  { id: 'reading_table1', minX: 0.1, maxX: 1.9, minZ: -9.35, maxZ: -8.45 },
  { id: 'reading_table2', minX: -0.3, maxX: 1.5, minZ: -9.35, maxZ: -8.45 },
  // Cafe bar (horizontal)
  { id: 'cafe_bar_h', minX: 9.5, maxX: 14.5, minZ: -0.35, maxZ: 0.35 },
  // Cafe bar (vertical)
  { id: 'cafe_bar_v', minX: 14.45, maxX: 15.15, minZ: 0.3, maxZ: 4.3 },
  // Cafe island
  { id: 'cafe_island', minX: 9.8, maxX: 12.2, minZ: 7.0, maxZ: 8.2 },
  // Server racks (6)
  { id: 'srv_rack_1', minX: 11.15, maxX: 11.85, minZ: -10.1, maxZ: -9.1 },
  { id: 'srv_rack_2', minX: 12.65, maxX: 13.35, minZ: -10.1, maxZ: -9.1 },
  { id: 'srv_rack_3', minX: 14.15, maxX: 14.85, minZ: -10.1, maxZ: -9.1 },
  { id: 'srv_rack_4', minX: 11.15, maxX: 11.85, minZ: -6.9, maxZ: -5.9 },
  { id: 'srv_rack_5', minX: 12.65, maxX: 13.35, minZ: -6.9, maxZ: -5.9 },
  { id: 'srv_rack_6', minX: 14.15, maxX: 14.85, minZ: -6.9, maxZ: -5.9 },
  ...buildAgentDeskObstacles(),
  ...buildMcpRackObstacles(),
]

/** Complete list of static solid obstacles (walls + glass partitions + furniture + racks) */
export const OBSTACLE_BOXES: readonly Rect2D[] = [
  ...ARCHITECTURAL_SEGMENTS.map(segmentToRect),
  ...FURNITURE_OBSTACLES,
]