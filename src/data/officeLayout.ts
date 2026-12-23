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
  desk: Point2D
  chair: Point2D
  /** Heading (radians around Y, 0 = south) that makes the seated agent face its monitor. */
  seatFacing: number
  readySpot: Point2D
  doneSpot: Point2D
}

export interface WorkbenchSpec {
  id: 'workbench-north' | 'workbench-south'
  x: number
  z: number
  facingNorth: boolean
  agentIds: readonly string[]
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

/** Dimensions shared by the 3D workbench model, chairs, status monitors, and collision boxes */
export const WORKBENCH = {
  stationSpacing: 1.6,
  width: 10,
  depth: 1.5,
  chairOffset: 1.1,
} as const

export const WORKBENCHES: readonly WorkbenchSpec[] = [
  {
    id: 'workbench-north',
    x: -1,
    z: -1,
    facingNorth: true,
    agentIds: [
      '01-iot-mekatronika',
      '02-software-web',
      '03-ui-ux',
      '04-dokumen',
      '05-3d-animasi',
      '06-video-motion',
    ],
  },
  {
    id: 'workbench-south',
    x: -1,
    z: 3.4,
    facingNorth: false,
    agentIds: [
      '07-konten-edukasi-motivasi',
      '08-researcher-rekomendasi',
      '09-file-manager',
      '10-release',
      '11-security',
      '12-supervisor',
    ],
  },
]

/** Station X offset relative to the workbench center. */
export function stationOffsetX(index: number, stations: number, spacing: number = WORKBENCH.stationSpacing): number {
  return (index - (stations - 1) / 2) * spacing
}

export const CEO_DESK: Point2D = { x: -13, z: -9.2 }

/** Meeting room landmarks (room -9..-2, -11.5..-5) */
export const MEETING_TABLE = { x: -5.2, z: -8.2, width: 4.8, depth: 1.4 } as const

export const MEETING_NAV = {
  /** Standing spots on either side of the wall TV, facing the table */
  presenterSpots: [
    { x: -8.15, z: -9.2, facing: Math.PI / 2 },
    { x: -8.15, z: -7.2, facing: Math.PI / 2 },
  ] as readonly { x: number; z: number; facing: number }[],
} as const

/** 12 conference chairs: 6 along each long side of the meeting table */
export const MEETING_SEATS: readonly MeetingSeatSpec[] = (['north', 'south'] as const).flatMap((row) =>
  Array.from({ length: 6 }, (_, i) => ({
    x: MEETING_TABLE.x + stationOffsetX(i, 6, 0.84),
    z: MEETING_TABLE.z + (row === 'north' ? -1.15 : 1.15),
    facing: row === 'north' ? 0 : Math.PI,
    row,
  })),
)

function buildAgentRoutes(): Record<string, AgentRoomRouteSpec> {
  const routes: Record<string, AgentRoomRouteSpec> = {
    '00-orchestrator': {
      roomId: 'ceo-room',
      desk: CEO_DESK,
      chair: { x: CEO_DESK.x, z: CEO_DESK.z + 1.05 },
      seatFacing: Math.PI,
      readySpot: { x: CEO_DESK.x, z: -10.5 },
      doneSpot: { x: CEO_DESK.x, z: -6.4 },
    },
  }
  for (const bench of WORKBENCHES) {
    // +1 = the side where chairs are, -1 = the open side behind the monitors
    const seatSide = bench.facingNorth ? 1 : -1
    bench.agentIds.forEach((agentId, index) => {
      const x = bench.x + stationOffsetX(index, bench.agentIds.length)
      routes[agentId] = {
        roomId: bench.id,
        desk: { x, z: bench.z },
        chair: { x, z: bench.z + seatSide * WORKBENCH.chairOffset },
        seatFacing: bench.facingNorth ? Math.PI : 0,
        readySpot: { x, z: bench.z - seatSide * 1.5 },
        doneSpot: { x, z: bench.z - seatSide * 2.4 },
      }
    })
  }
  return routes
}

/** Routing & workstation layout for all 13 agents of Tim Agent Iky */
export const AGENT_ROOM_ROUTES: Record<string, AgentRoomRouteSpec> = buildAgentRoutes()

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

  // CEO Room: glass front with a 1.2m door gap, solid wall shared with the meeting room
  { id: 'ceo_glass_w1', from: [-16.5, -5], to: [-13.1, -5], height: 3.4, kind: 'glass', panels: 3 },
  { id: 'ceo_glass_w2', from: [-11.9, -5], to: [-9, -5], height: 3.4, kind: 'glass', panels: 2 },
  { id: 'ceo_mtg_wall', from: [-9, -11.5], to: [-9, -5], height: 3.4, thickness: 0.15, kind: 'wall' },

  // Meeting Room: glass front with a 1.2m door gap
  { id: 'mtg_glass_s1', from: [-9, -5], to: [-6.6, -5], height: 3.4, kind: 'glass', panels: 2 },
  { id: 'mtg_glass_s2', from: [-5.4, -5], to: [-2, -5], height: 3.4, kind: 'glass', panels: 3 },
  { id: 'mtg_glass_e', from: [-2, -11.5], to: [-2, -5], height: 3.4, kind: 'glass', panels: 3 },

  // Library: solid front with a 1.2m door gap
  { id: 'lib_wall_s1', from: [-2, -5], to: [1, -5], height: 3.4, thickness: 0.15, kind: 'wall' },
  { id: 'lib_wall_s2', from: [2.2, -5], to: [5, -5], height: 3.4, thickness: 0.15, kind: 'wall' },
  { id: 'lib_glass_e', from: [5, -11.5], to: [5, -5], height: 3.4, kind: 'glass', panels: 3 },

  // Elevator shaft
  { id: 'elev_e', from: [9.8, -11.5], to: [9.8, -8.4], height: 4.2, thickness: 0.2, kind: 'wall' },
  { id: 'elev_s', from: [9.8, -8.4], to: [5.2, -8.4], height: 4.2, thickness: 0.2, kind: 'wall' },
  { id: 'elev_w', from: [5.2, -8.4], to: [5.2, -11.5], height: 4.2, thickness: 0.2, kind: 'wall' },

  // Server Room: solid walls with a 1.2m door gap at the west end of the front
  { id: 'srv_w', from: [10, -11.5], to: [10, -5], height: 3.4, thickness: 0.2, kind: 'wall' },
  { id: 'srv_s', from: [11.4, -5], to: [16, -5], height: 3.4, thickness: 0.2, kind: 'wall' },
  { id: 'srv_e', from: [16, -11.5], to: [16, -5], height: 3.4, thickness: 0.2, kind: 'wall' },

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

function centeredRect(id: string, x: number, z: number, width: number, depth: number): Rect2D {
  return { id, minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 }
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
  centeredRect('meeting_table', MEETING_TABLE.x, MEETING_TABLE.z, MEETING_TABLE.width, MEETING_TABLE.depth),
  centeredRect('meeting_tv_wall', -8.85, -8.2, 0.24, 5.1),
  centeredRect('ceo_desk', CEO_DESK.x, CEO_DESK.z, 2.4, 1.1),
  centeredRect('ceo_credenza', -13, -7.5, 2.0, 0.6),
  ...WORKBENCHES.map((bench) =>
    centeredRect(bench.id, bench.x, bench.z, WORKBENCH.width, WORKBENCH.depth),
  ),
  centeredRect('reading_table1', -0.7, -8.7, 0.9, 1.8),
  centeredRect('reading_table2', 1.5, -8.7, 0.9, 1.8),
  // Cafe bars include their back shelves
  { id: 'cafe_bar_h', minX: 9.5, maxX: 14.5, minZ: -0.4, maxZ: 0.65 },
  { id: 'cafe_bar_v', minX: 14.15, maxX: 15.2, minZ: -0.2, maxZ: 4.8 },
  centeredRect('cafe_island', 11, 7.6, 2.4, 1.2),
  centeredRect('cafe_fridge', 13.4, 7.6, 0.86, 0.86),
  centeredRect('lounge_beanbags', -11.5, 7.2, 3.2, 2.6),
  ...buildMcpRackObstacles(),
]

/** Complete list of static solid obstacles (walls + glass partitions + furniture + racks) */
export const OBSTACLE_BOXES: readonly Rect2D[] = [
  ...ARCHITECTURAL_SEGMENTS.map(segmentToRect),
  ...FURNITURE_OBSTACLES,
]