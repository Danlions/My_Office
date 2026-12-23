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

/** One row of desks inside a block; both rows of a block share the same centre line. */
export interface DeskRowSpec {
  id: string
  /** Side of the block the row sits on. South-row agents look north and vice versa. */
  side: 'north' | 'south'
  agentIds: readonly string[]
}

export interface DeskBlockSpec {
  id: 'desk-block-a' | 'desk-block-b'
  x: number
  z: number
  rows: readonly DeskRowSpec[]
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

/** Dimensions shared by the 3D desks, chairs, status monitors, and collision boxes */
export const DESK = {
  width: 1.6,
  depth: 0.8,
  height: 0.74,
  /** Seat centre measured from the centre line of the block */
  chairOffset: 1.08,
} as const

/** Two blocks of six desks: three in front and three behind, facing each other. */
export const DESK_BLOCKS: readonly DeskBlockSpec[] = [
  {
    id: 'desk-block-a',
    x: -5.2,
    z: 1.4,
    rows: [
      { id: 'desk-block-a-north', side: 'north', agentIds: ['03-ui-ux', '05-3d-animasi', '10-release'] },
      { id: 'desk-block-a-south', side: 'south', agentIds: ['01-iot-mekatronika', '02-software-web', '11-security'] },
    ],
  },
  {
    id: 'desk-block-b',
    x: 2.4,
    z: 1.4,
    rows: [
      {
        id: 'desk-block-b-north',
        side: 'north',
        agentIds: ['08-researcher-rekomendasi', '09-file-manager', '12-supervisor'],
      },
      {
        id: 'desk-block-b-south',
        side: 'south',
        agentIds: ['06-video-motion', '07-konten-edukasi-motivasi', '04-dokumen'],
      },
    ],
  },
]

/** X offset of item `index` in a centred row of `count` items. */
export function rowOffsetX(index: number, count: number, spacing: number = DESK.width): number {
  return (index - (count - 1) / 2) * spacing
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
    x: MEETING_TABLE.x + rowOffsetX(i, 6, 0.84),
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
  for (const block of DESK_BLOCKS) {
    for (const row of block.rows) {
      const outward = row.side === 'south' ? 1 : -1
      row.agentIds.forEach((agentId, index) => {
        const x = block.x + rowOffsetX(index, row.agentIds.length)
        const zAt = (distance: number) => block.z + outward * distance
        routes[agentId] = {
          roomId: row.id,
          desk: { x, z: zAt(DESK.depth / 2) },
          chair: { x, z: zAt(DESK.chairOffset) },
          seatFacing: row.side === 'south' ? Math.PI : 0,
          readySpot: { x, z: zAt(2.15) },
          doneSpot: { x, z: zAt(3.05) },
        }
      })
    }
  }
  return routes
}

/** Routing & workstation layout for all 13 agents of Tim Agent Iky */
export const AGENT_ROOM_ROUTES: Record<string, AgentRoomRouteSpec> = buildAgentRoutes()

/** Glass-walled cafe and kitchen in the south-east corner */
export const CAFE_ROOM = { minX: 8, maxX: 16.2, minZ: -1, maxZ: 11.2, doorFrom: 5.4, doorTo: 6.7 } as const

/** Round bistro tables, kitchen run, and serving island inside the glass room */
export const KITCHEN_COUNTER = { x: 12.2, z: -0.56, width: 7.6, depth: 0.66 } as const
export const CAFE_ISLAND = { x: 12.4, z: 2.3, width: 4.8, depth: 0.9 } as const
export const CAFE_TABLES: readonly Point2D[] = [
  { x: 11.1, z: 6.1 },
  { x: 14.2, z: 6.1 },
]
export const CAFE_BANQUETTE = { x: 12.4, z: 10.55, width: 6.4, depth: 0.7 } as const
export const CAFE_BANQUETTE_TABLES: readonly Point2D[] = [10.2, 12.4, 14.6].map((x) => ({ x, z: 9.75 }))

/** Informal table with four chairs in the west of the open plan */
export const HUDDLE_TABLE: Point2D = { x: -12.6, z: 0.4 }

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

  // Glass room for the cafe and kitchen, with a 1.3m door gap on the west side
  { id: 'cafe_glass_n', from: [CAFE_ROOM.minX, CAFE_ROOM.minZ], to: [CAFE_ROOM.maxX, CAFE_ROOM.minZ], height: 3.2, kind: 'glass', panels: 6 },
  { id: 'cafe_glass_w1', from: [CAFE_ROOM.minX, CAFE_ROOM.minZ], to: [CAFE_ROOM.minX, CAFE_ROOM.doorFrom], height: 3.2, kind: 'glass', panels: 5 },
  { id: 'cafe_glass_w2', from: [CAFE_ROOM.minX, CAFE_ROOM.doorTo], to: [CAFE_ROOM.minX, CAFE_ROOM.maxZ], height: 3.2, kind: 'glass', panels: 3 },
  { id: 'cafe_glass_e', from: [CAFE_ROOM.maxX, CAFE_ROOM.minZ], to: [CAFE_ROOM.maxX, CAFE_ROOM.maxZ], height: 3.2, kind: 'glass', panels: 8 },
  { id: 'cafe_glass_s', from: [CAFE_ROOM.minX, CAFE_ROOM.maxZ], to: [CAFE_ROOM.maxX, CAFE_ROOM.maxZ], height: 3.2, kind: 'glass', panels: 6 },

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
  // Slightly shallower than the desks: hands and forearms reach over the edge
  ...DESK_BLOCKS.map((block) => centeredRect(block.id, block.x, block.z, DESK.width * 3, DESK.depth * 2 - 0.16)),
  centeredRect('huddle_table', HUDDLE_TABLE.x, HUDDLE_TABLE.z, 1.9, 1.9),
  centeredRect('storage_wall', -15.95, 0, 0.6, 6.4),
  centeredRect('reading_table1', -0.7, -8.7, 0.9, 1.8),
  centeredRect('reading_table2', 1.5, -8.7, 0.9, 1.8),
  centeredRect('kitchen_counter', KITCHEN_COUNTER.x, KITCHEN_COUNTER.z, KITCHEN_COUNTER.width, KITCHEN_COUNTER.depth),
  centeredRect('cafe_island', CAFE_ISLAND.x, CAFE_ISLAND.z, CAFE_ISLAND.width, CAFE_ISLAND.depth),
  ...CAFE_TABLES.map(({ x, z }, i) => centeredRect(`cafe_table_${i + 1}`, x, z, 1.7, 1.7)),
  centeredRect('cafe_banquette', CAFE_BANQUETTE.x, 10, CAFE_BANQUETTE.width, 2.1),
  centeredRect('lounge_sofa', -11.7, 6.1, 2.6, 1),
  centeredRect('lounge_seating', -11.7, 8.2, 4.6, 2.4),
  ...buildMcpRackObstacles(),
]

/** Complete list of static solid obstacles (walls + glass partitions + furniture + racks) */
export const OBSTACLE_BOXES: readonly Rect2D[] = [
  ...ARCHITECTURAL_SEGMENTS.map(segmentToRect),
  ...FURNITURE_OBSTACLES,
]