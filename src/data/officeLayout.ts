import { MCP_RACK, MCP_SERVERS } from './mcpServers'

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
  /** Open floor beside the chair: the agent walks here, then turns and sits down. */
  approach: Point2D
}

/** One row of desks inside a block; both rows of a block share the same centre line. */
export interface DeskRowSpec {
  id: string
  /** Side of the block the row sits on. South-row agents look north and vice versa. */
  side: 'north' | 'south'
  agentIds: readonly string[]
}

export interface DeskBlockSpec {
  id: 'desk-block-a' | 'desk-block-b' | 'desk-block-c'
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

/** Storey height, from the floor of the office to the floor of the dormitory above it */
export const FLOOR_HEIGHT = 3.9
/**
 * Both floors share one plane for walking: the upper floor lies this far east of the office, so people on
 * different floors are never near each other. The 3D scene moves it back on top of the office.
 */
export const UPPER_OFFSET = 40

export type FloorIndex = 0 | 1
export function floorOf(x: number): FloorIndex {
  return x > UPPER_OFFSET / 2 ? 1 : 0
}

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

/**
 * The open plan is a grid: two columns with equal aisles between the storage wall, the blocks, and the
 * waiting room, and two rows. The lounge fills the place under block A, so everything lines up.
 */
export const WORK_GRID = { west: -10.5, east: -2.9, north: 1.2, south: 7.9 } as const
/** Every block stands in the middle of a carpet of this size */
export const WORK_CARPET = { width: 5.8, depth: 4.4 } as const

/** Three blocks of six desks: three in front and three behind, facing each other */
export const DESK_BLOCKS: readonly DeskBlockSpec[] = [
  {
    id: 'desk-block-a',
    x: WORK_GRID.west,
    z: WORK_GRID.north,
    rows: [
      { id: 'desk-block-a-north', side: 'north', agentIds: ['03-ui-ux', '05-3d-animasi', '10-release'] },
      { id: 'desk-block-a-south', side: 'south', agentIds: ['01-iot-mekatronika', '02-software-web', '11-security'] },
    ],
  },
  {
    id: 'desk-block-b',
    x: WORK_GRID.east,
    z: WORK_GRID.north,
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
  {
    id: 'desk-block-c',
    x: WORK_GRID.east,
    z: WORK_GRID.south,
    rows: [
      { id: 'desk-block-c-north', side: 'north', agentIds: ['14-backend-bahasa', '17-windows-ops', '16-riset-akademik'] },
      { id: 'desk-block-c-south', side: 'south', agentIds: ['13-audio-voice', '15-openmotion-game', '18-minecraft-studio'] },
    ],
  },
]

/** X offset of item `index` in a centred row of `count` items. */
export function rowOffsetX(index: number, count: number, spacing: number = DESK.width): number {
  return (index - (count - 1) / 2) * spacing
}

/** Sideways distance from a desk chair to the gap where its owner steps in and out */
const SEAT_GAP = 0.8

/** The lead sits with the window behind them and faces the door and their guests. */
export const CEO_DESK: Point2D = { x: -12.6, z: -8.5 }
export const CEO_GUEST_CHAIRS: readonly Point2D[] = [
  { x: CEO_DESK.x - 0.85, z: CEO_DESK.z + 1.4 },
  { x: CEO_DESK.x + 0.85, z: CEO_DESK.z + 1.4 },
]

/** Meeting room landmarks (room -9..-2, -11.5..-5) */
export const MEETING_TABLE = { x: -5.4, z: -8.2, width: 4.8, depth: 1.4 } as const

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
      chair: { x: CEO_DESK.x, z: CEO_DESK.z - 1.05 },
      seatFacing: 0,
      approach: { x: CEO_DESK.x - 1, z: CEO_DESK.z - 1.1 },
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
          approach: { x: x + SEAT_GAP, z: zAt(DESK.chairOffset + 0.08) },
        }
      })
    }
  }
  return routes
}

/** Routing & workstation layout for all 19 agents of Tim Agent Iky */
export const AGENT_ROOM_ROUTES: Record<string, AgentRoomRouteSpec> = buildAgentRoutes()

/** Cafe and kitchen in the south-east corner; the glass outer walls close it off on two sides */
export const CAFE_ROOM = { minX: 8, maxX: 16.5, minZ: -1, maxZ: 11.5, doorFrom: 5.2, doorTo: 6.8 } as const

/** Round bistro tables, kitchen run, and serving island inside the glass room */
export const KITCHEN_COUNTER = { x: 12.35, z: -0.56, width: 7.9, depth: 0.66 } as const
export const CAFE_ISLAND = { x: 12.4, z: 2.3, width: 4.8, depth: 0.9 } as const
/** Working aisle of the barista, between the kitchen run and the bar */
export const BARISTA_AISLE = { minX: 8.5, maxX: 15.9, minZ: -0.2, maxZ: 1.84, standZ: 1.48 } as const
export const CAFE_STOOLS: readonly Point2D[] = [-2.05, -1.2, -0.35, 0.5].map((dx) => ({ x: CAFE_ISLAND.x + dx, z: CAFE_ISLAND.z + 0.74 }))
/** Where guests order: the first stands at the till, the others wait behind */
export const CAFE_QUEUE: readonly Point2D[] = [
  { x: 14.45, z: 3.2 },
  { x: 14.45, z: 4.15 },
  { x: 15.3, z: 4.6 },
]
/** End of the bar where the barista steps out into the room, away from the queue */
export const CAFE_GATE = { inside: { x: 9.2, z: BARISTA_AISLE.standZ }, outside: { x: 9.5, z: 2.5 } } as const
export const CAFE_TABLES: readonly Point2D[] = [
  { x: 11.1, z: 6.1 },
  { x: 14.2, z: 6.1 },
]
export const CAFE_BANQUETTE = { x: 12.4, z: 10.85, width: 6.4, depth: 0.7 } as const
/** Chairs around the round tables; `facing` points at the table. */
export interface ChairSpec extends Point2D {
  facing: number
}
export const CAFE_TABLE_CHAIRS: readonly ChairSpec[] = CAFE_TABLES.flatMap(({ x, z }, t) =>
  [0, 1, 2].map((i) => {
    const angle = t * 0.5 + 0.4 + (i * Math.PI * 2) / 3
    return { x: x + Math.sin(angle) * 0.72, z: z + Math.cos(angle) * 0.72, facing: angle + Math.PI }
  }),
)
export const CAFE_BANQUETTE_TABLES: readonly Point2D[] = [10.2, 12.4, 14.6].map((x) => ({ x, z: 10.05 }))
export const CAFE_WINDOW_CHAIRS: readonly ChairSpec[] = CAFE_BANQUETTE_TABLES.map(({ x, z }) => ({ x, z: z - 0.62, facing: 0 }))

/** Waiting room between the lift lobby and the cafe; its door is opposite the lift */
export const WAITING_ROOM = { minX: 2.6, maxX: 8, minZ: -1, maxZ: 4.2 } as const
export const WAITING_SOFAS: readonly (Point2D & { rotationY: number })[] = [
  { x: 7.35, z: 1.75, rotationY: -Math.PI / 2 },
  { x: 4.7, z: 3.62, rotationY: Math.PI },
]
export const WAITING_ARMCHAIRS: readonly Point2D[] = [
  { x: 3.75, z: -0.3 },
  { x: 4.85, z: -0.3 },
]
export const WAITING_TABLE: Point2D = { x: 5.1, z: 1.6 }

/** Lift lobby: a bench on the left and a console with the room directory on the right */
export const LIFT_LOBBY = { minX: 5.2, maxX: 10, minZ: -8.4, maxZ: -5 } as const
export const LOBBY_BENCH = { x: 5.58, z: -6.35, width: 1.5, depth: 0.44 } as const
export const LOBBY_CONSOLE = { x: 9.68, z: -6.35, width: 1.4, depth: 0.36 } as const
/** Centre lines of the two lifts */
export const LIFT_X: readonly number[] = [6.5, 8.7]
/** People step in and out here; those who wait stand between the lifts, clear of both ways out */
export const LIFT_FRONT_Z = -7.68
export const LIFT_CAB = { width: 1.72, depth: 1.62, height: 2.5, z: LIFT_LOBBY.minZ - 0.14 - 0.81 } as const
export const LIFT_WAITING: readonly Point2D[] = [-7.55, -6.72, -5.89, -5.06].map((z) => ({ x: 7.6, z }))

/** Security post at the quiet end of the corridor: the guard sees the lifts, the server room, and the way to the cafe */
export const SECURITY_DESK = { x: 14.25, z: -3, depth: 0.75, length: 2 } as const
export const SECURITY_CHAIR: ChairSpec = { x: SECURITY_DESK.x + 0.7, z: SECURITY_DESK.z, facing: -Math.PI / 2 }

/** Library: 19 shelf sections, one for the skills of every agent */
export const LIBRARY_ROOM = { minX: -1.92, maxX: 5.1, minZ: -11.25, maxZ: -5.08 } as const
export const LIBRARY_SHELF = { width: 0.86, depth: 0.36, height: 2.5 } as const
export const LIBRARY_TABLE = { x: 0.25, z: -8.3, width: 0.9, depth: 1.8 } as const
export const LIBRARY_CHAIRS: readonly ChairSpec[] = [
  { x: LIBRARY_TABLE.x - 0.77, z: LIBRARY_TABLE.z, facing: Math.PI / 2 },
  { x: LIBRARY_TABLE.x + 0.77, z: LIBRARY_TABLE.z, facing: -Math.PI / 2 },
]
/** Reading corner: a sofa and an armchair facing each other over a small table */
export const LIBRARY_SOFA = { x: 3.7, z: -5.6, rotationY: Math.PI } as const
export const LIBRARY_COFFEE_TABLE: Point2D = { x: 3.3, z: -7.35 }
export const LIBRARY_ARMCHAIR = { x: 3.3, z: -9, rotationY: 0 } as const
export const LIBRARY_LAMP: Point2D = { x: 2.45, z: -9.1 }
export const LIBRARY_LADDER: Point2D = { x: 2.68, z: -10.55 }
export const LIBRARY_KIOSK: Point2D = { x: -0.6, z: -5.7 }
export const LIBRARY_SHELVES: readonly { x: number; z: number; rotationY: number }[] = [
  ...Array.from({ length: 8 }, (_, i) => ({
    x: 1.59 + rowOffsetX(i, 8, LIBRARY_SHELF.width),
    z: LIBRARY_ROOM.minZ + LIBRARY_SHELF.depth / 2,
    rotationY: 0,
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    x: LIBRARY_ROOM.minX + LIBRARY_SHELF.depth / 2,
    z: -10.05 + i * LIBRARY_SHELF.width,
    rotationY: Math.PI / 2,
  })),
  ...Array.from({ length: 5 }, (_, i) => ({
    x: LIBRARY_ROOM.maxX - LIBRARY_SHELF.depth / 2,
    z: -10.05 + i * LIBRARY_SHELF.width,
    rotationY: -Math.PI / 2,
  })),
]

/** Break area at the front windows: lounge, huddle corner, and a drinks corner */
export const LOUNGE_X = WORK_GRID.west
export const LOUNGE_SOFA: Point2D = { x: LOUNGE_X, z: 6.3 }
export const LOUNGE_BEANBAGS: readonly (Point2D & { color: string; turn: number })[] = [
  { x: LOUNGE_X - 1.35, z: 9.75, color: '#2fa84f', turn: 0.2 },
  { x: LOUNGE_X, z: 9.85, color: '#e2582a', turn: 0 },
  { x: LOUNGE_X + 1.35, z: 9.75, color: '#2d6fd6', turn: -0.2 },
]
export const HUDDLE_TABLE: Point2D = { x: 3.2, z: WORK_GRID.south }
/** Mobile board beside the huddle table, facing it */
export const WHITEBOARD = { x: 6.3, z: WORK_GRID.south, rotationY: -Math.PI / 2 } as const
export const HUDDLE_CHAIR_ANGLES: readonly number[] = [0.6, 2.17, 3.74, 5.31]
export const HUDDLE_CHAIRS: readonly ChairSpec[] = HUDDLE_CHAIR_ANGLES.map((angle) => ({
  x: HUDDLE_TABLE.x + Math.sin(angle) * 0.8,
  z: HUDDLE_TABLE.z + Math.cos(angle) * 0.8,
  facing: angle + Math.PI,
}))
export const WINDOW_BENCHES: readonly Point2D[] = [
  { x: WORK_GRID.east, z: 11 },
  { x: 4, z: 11 },
]
export const VENDING_MACHINE: Point2D = { x: 3.3, z: 4.68 }
export const WATER_DISPENSER: Point2D = { x: 4.4, z: 4.52 }

/** Floor-standing air conditioners; the back stands against a wall */
export const TOWER_ACS: readonly (Point2D & { rotationY: number })[] = [
  { x: -15.98, z: 3.75, rotationY: Math.PI / 2 },
  { x: 2.32, z: 0.2, rotationY: -Math.PI / 2 },
  { x: 16.2, z: 1.6, rotationY: -Math.PI / 2 },
]
export const BINS: readonly (Point2D & { color: string })[] = [
  { x: 4.95, z: 4.5, color: '#2563eb' },
  { x: 5.35, z: 4.5, color: '#16a34a' },
  { x: -16.05, z: 4.25, color: '#3b424a' },
  { x: 2.3, z: -0.45, color: '#3b424a' },
  { x: -9.35, z: -10.95, color: '#3b2a20' },
]
/** Precision cooling cabinet in the corner of the server room */
export const SERVER_COOLER = { x: 10.52, z: -10.72, width: 0.72, depth: 0.8 } as const

export interface RugSpec extends Point2D {
  id: string
  width: number
  depth: number
}

/**
 * Rugs and carpets. Each one lies clear of walls, other rugs, and furniture beside it, and whatever
 * stands on it stands on it completely.
 */
export const OFFICE_RUGS: readonly RugSpec[] = [
  { id: 'ceo', x: CEO_DESK.x, z: -8.25, width: 4.2, depth: 3.7 },
  { id: 'meeting', x: MEETING_TABLE.x, z: MEETING_TABLE.z - 0.05, width: 5.4, depth: 3.9 },
  { id: 'library', x: LIBRARY_COFFEE_TABLE.x, z: LIBRARY_COFFEE_TABLE.z, width: 2.1, depth: 1.7 },
  { id: 'lobby', x: (LIFT_LOBBY.minX + LIFT_LOBBY.maxX) / 2, z: (LIFT_LOBBY.minZ + LIFT_LOBBY.maxZ) / 2, width: 2.4, depth: 1.8 },
  ...DESK_BLOCKS.map(({ id, x, z }) => ({ id, x, z, ...WORK_CARPET })),
  { id: 'lounge', x: LOUNGE_X, z: 8.05, width: 5.8, depth: 4.9 },
  { id: 'huddle', x: 4, z: WORK_GRID.south, ...WORK_CARPET },
  { id: 'waiting', ...WAITING_TABLE, width: 2.2, depth: 2.2 },
]
export const rugById = (id: string, rugs: readonly RugSpec[] = OFFICE_RUGS): RugSpec => rugs.find((rug) => rug.id === id)!

export type PlantKind = 'monstera' | 'fig' | 'snake' | 'palm'
export interface PlantSpec extends Point2D {
  kind: PlantKind
  scale?: number
  y?: number
}

/** How far the leaves of a plant of scale 1 reach from its stem */
export const PLANT_REACH: Record<PlantKind, number> = { fig: 0.36, monstera: 0.5, palm: 0.55, snake: 0.22 }

/** Plants stand in corners and against furniture, never in the middle of a walkway. */
export const OFFICE_PLANTS: readonly PlantSpec[] = [
  { x: -15.6, z: -10.55, kind: 'fig', scale: 1.2 },
  { x: -9.5, z: -5.5, kind: 'snake' },
  { x: -2.55, z: -10.9, kind: 'fig', scale: 1.2 },
  { x: -8.3, z: -5.52, kind: 'fig', scale: 0.95 },
  { x: 5.75, z: -7.75, kind: 'fig', scale: 0.95 },
  { x: 9.45, z: -7.75, kind: 'fig', scale: 0.95 },
  { x: -15.7, z: 8, kind: 'fig', scale: 1.1 },
  { x: 2.05, z: 3.75, kind: 'fig', scale: 0.9 },
  { x: -15.6, z: 5, kind: 'monstera', scale: 0.95 },
  { x: -15.6, z: 10.6, kind: 'fig', scale: 1.3 },
  { x: 7.45, z: 10.95, kind: 'fig', scale: 1.2 },
  { x: 3.03, z: 3.78, kind: 'fig', scale: 0.8 },
  { x: 7.55, z: 3.74, kind: 'fig', scale: 0.9 },
  { x: 16, z: 4.5, kind: 'fig', scale: 1.1 },
  { x: 8.6, z: 10.7, kind: 'fig', scale: 1.2 },
  { x: 15.95, z: 8.1, kind: 'palm', scale: 0.8 },
  { x: 16.1, z: -4.5, kind: 'snake' },
  { x: 16.1, z: -1.45, kind: 'snake' },
]

/** Every wall, glass front, and door frame is this high, inside and outside; the coping closes at WALL_TOP. */
export const WALL_HEIGHT = 3.4
export const WALL_TOP = WALL_HEIGHT + 0.055

export type DoorStyle = 'walnut' | 'oak' | 'glass' | 'steel'

/** Double swing door in a wall gap. `from`..`to` runs along x for z-walls and along z for x-walls. */
export interface DoorSpec {
  id: string
  wall: 'x' | 'z'
  /** Position of the wall line: z for walls running along x, x for walls running along z. */
  line: number
  from: number
  to: number
  /** Outer side of the wall, with the name sign. Both leaves swing the other way, into the room. */
  side: 1 | -1
  style: DoorStyle
  label: { id: string; en: string }
}

export const DOORS: readonly DoorSpec[] = [
  { id: 'door_ceo', wall: 'x', line: -5, from: -13.4, to: -11.8, side: 1, style: 'walnut', label: { id: 'Orchestrator', en: 'Orchestrator' } },
  { id: 'door_meeting', wall: 'x', line: -5, from: -6.8, to: -5.2, side: 1, style: 'walnut', label: { id: 'Ruang Meeting', en: 'Meeting Room' } },
  { id: 'door_library', wall: 'x', line: -5, from: 0.6, to: 2.2, side: 1, style: 'oak', label: { id: 'Perpustakaan Skill', en: 'Skill Library' } },
  { id: 'door_server', wall: 'x', line: -5, from: 10.4, to: 12, side: 1, style: 'steel', label: { id: 'Ruang Server', en: 'Server Room' } },
  { id: 'door_waiting', wall: 'x', line: WAITING_ROOM.minZ, from: 5.6, to: 7.2, side: -1, style: 'glass', label: { id: 'Ruang Tunggu', en: 'Waiting Room' } },
  { id: 'door_cafe', wall: 'z', line: CAFE_ROOM.minX, from: CAFE_ROOM.doorFrom, to: CAFE_ROOM.doorTo, side: -1, style: 'glass', label: { id: 'Kafe & Dapur', en: 'Cafe & Kitchen' } },
]

/** Architectural walls & glass partitions (single source of truth for 3D scene & collision boxes) */
export const ARCHITECTURAL_SEGMENTS: readonly WallSegmentSpec[] = [
  // Perimeter: steel-framed windows on the north and west; solid behind the lift shaft and the server room
  { id: 'outer_north', from: [-16.5, -11.5], to: [5.2, -11.5], thickness: 0.3, kind: 'glass' },
  { id: 'outer_north_lift', from: [5.2, -11.5], to: [10, -11.5], thickness: 0.2, kind: 'wall' },
  { id: 'outer_north_server', from: [10, -11.5], to: [16.5, -11.5], thickness: 0.2, kind: 'wall' },
  { id: 'outer_west', from: [-16.5, -11.5], to: [-16.5, 11.5], thickness: 0.3, kind: 'glass' },
  // Perimeter: South and East are full glass walls, shared with the cafe; the server room closes the corner
  { id: 'outer_south', from: [-16.5, 11.5], to: [16.5, 11.5], thickness: 0.1, kind: 'glass', panels: 20 },
  { id: 'outer_east', from: [16.5, -5], to: [16.5, 11.5], thickness: 0.1, kind: 'glass', panels: 10 },

  // CEO Room and Meeting Room: closed fronts, each with a double door
  { id: 'ceo_front_w1', from: [-16.5, -5], to: [-13.4, -5], thickness: 0.15, kind: 'wall' },
  { id: 'ceo_front_w2', from: [-11.8, -5], to: [-9, -5], thickness: 0.15, kind: 'wall' },
  { id: 'ceo_mtg_wall', from: [-9, -11.5], to: [-9, -5], thickness: 0.15, kind: 'wall' },
  { id: 'mtg_front_w1', from: [-9, -5], to: [-6.8, -5], thickness: 0.15, kind: 'wall' },
  { id: 'mtg_front_w2', from: [-5.2, -5], to: [-2, -5], thickness: 0.15, kind: 'wall' },
  { id: 'mtg_lib_wall', from: [-2, -11.5], to: [-2, -5], thickness: 0.15, kind: 'wall' },

  // Library: solid on all sides; the east wall is one line shared with the lift shaft
  { id: 'lib_wall_s1', from: [-2, -5], to: [0.6, -5], thickness: 0.15, kind: 'wall' },
  { id: 'lib_wall_s2', from: [2.2, -5], to: [5.2, -5], thickness: 0.15, kind: 'wall' },
  { id: 'lib_wall_e', from: [5.2, -8.4], to: [5.2, -5], thickness: 0.2, kind: 'wall' },

  // Elevator shaft; its side walls continue as the library and server room walls
  { id: 'elev_e', from: [10, -11.5], to: [10, -8.4], thickness: 0.2, kind: 'wall' },
  { id: 'elev_s', from: [10, -8.4], to: [5.2, -8.4], thickness: 0.2, kind: 'wall' },
  { id: 'elev_w', from: [5.2, -8.4], to: [5.2, -11.5], thickness: 0.2, kind: 'wall' },

  // Server Room: solid walls all round; its east wall is the outer wall of the building
  { id: 'srv_w', from: [10, -8.4], to: [10, -5], thickness: 0.2, kind: 'wall' },
  { id: 'srv_s1', from: [10, -5], to: [10.4, -5], thickness: 0.2, kind: 'wall' },
  { id: 'srv_s2', from: [12, -5], to: [16.5, -5], thickness: 0.2, kind: 'wall' },
  { id: 'srv_e', from: [16.5, -11.5], to: [16.5, -5], thickness: 0.2, kind: 'wall' },

  // Cafe and kitchen: glass towards the office, the outer glass walls on the other two sides
  { id: 'cafe_glass_n', from: [CAFE_ROOM.minX, CAFE_ROOM.minZ], to: [CAFE_ROOM.maxX, CAFE_ROOM.minZ], kind: 'glass', panels: 6 },
  { id: 'cafe_glass_w1', from: [CAFE_ROOM.minX, CAFE_ROOM.minZ], to: [CAFE_ROOM.minX, CAFE_ROOM.doorFrom], kind: 'glass', panels: 5 },
  { id: 'cafe_glass_w2', from: [CAFE_ROOM.minX, CAFE_ROOM.doorTo], to: [CAFE_ROOM.minX, CAFE_ROOM.maxZ], kind: 'glass', panels: 3 },

  // Waiting room: solid media wall towards the desks, glass front and back, east side shared with the cafe
  { id: 'waiting_wall_w', from: [WAITING_ROOM.minX, WAITING_ROOM.minZ], to: [WAITING_ROOM.minX, WAITING_ROOM.maxZ], thickness: 0.15, kind: 'wall' },
  { id: 'waiting_glass_n1', from: [WAITING_ROOM.minX, WAITING_ROOM.minZ], to: [5.6, WAITING_ROOM.minZ], kind: 'glass', panels: 3 },
  { id: 'waiting_glass_n2', from: [7.2, WAITING_ROOM.minZ], to: [WAITING_ROOM.maxX, WAITING_ROOM.minZ], kind: 'glass', panels: 1 },
  { id: 'waiting_glass_s', from: [WAITING_ROOM.minX, WAITING_ROOM.maxZ], to: [WAITING_ROOM.maxX, WAITING_ROOM.maxZ], kind: 'glass', panels: 5 },
]

export interface PillarSpec extends Point2D {
  /** Side of the square shaft */
  size: number
  outer: boolean
}

/** Pillars that only divide the long stretches of outer glass, between the ones at the junctions */
const GLASS_WALL_PILLARS: readonly Point2D[] = [
  { x: -16.5, z: 0.5 },
  { x: -16.5, z: 6 },
  { x: -10.4, z: 11.5 },
  { x: -4.25, z: 11.5 },
  { x: 1.9, z: 11.5 },
  { x: 16.5, z: 5.25 },
]

const near = (a: number, b: number) => Math.abs(a - b) < 0.01

/** True where walls of different directions meet at `point`: in a corner or in a branch. */
function isJunction({ x, z }: Point2D, segments: readonly WallSegmentSpec[]): boolean {
  const touching = segments.filter(({ from, to }) =>
    near(from[1], to[1])
      ? near(from[1], z) && x > Math.min(from[0], to[0]) - 0.01 && x < Math.max(from[0], to[0]) + 0.01
      : near(from[0], x) && z > Math.min(from[1], to[1]) - 0.01 && z < Math.max(from[1], to[1]) + 0.01,
  )
  return touching.some(({ from, to }) => near(from[1], to[1])) && touching.some(({ from, to }) => near(from[0], to[0]))
}

/** One pillar on every corner and branch of the walls, derived from the walls so the two always line up. */
export function pillarsFor(segments: readonly WallSegmentSpec[], between: readonly Point2D[]): PillarSpec[] {
  return [
    ...segments.flatMap(({ from, to }) => [from, to].map(([x, z]) => ({ x, z }))).filter((p) => isJunction(p, segments)),
    ...between,
  ]
    .filter((p, i, all) => all.findIndex((q) => near(p.x, q.x) && near(p.z, q.z)) === i)
    .map(({ x, z }) => {
      const { minX, maxX, minZ, maxZ } = OFFICE_BOUNDS
      const outer = near(x, minX) || near(x, maxX) || near(z, minZ) || near(z, maxZ)
      return { x, z, outer, size: outer ? 0.42 : 0.25 }
    })
}

export const WALL_PILLARS: readonly PillarSpec[] = pillarsFor(ARCHITECTURAL_SEGMENTS, GLASS_WALL_PILLARS)

export function segmentToRect(seg: WallSegmentSpec): Rect2D {
  const half = (seg.thickness ?? 0.1) / 2
  return {
    id: seg.id,
    minX: Math.min(seg.from[0], seg.to[0]) - half,
    maxX: Math.max(seg.from[0], seg.to[0]) + half,
    minZ: Math.min(seg.from[1], seg.to[1]) - half,
    maxZ: Math.max(seg.from[1], seg.to[1]) + half,
  }
}

export function centeredRect(id: string, x: number, z: number, width: number, depth: number): Rect2D {
  return { id, minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 }
}

function buildMcpRackObstacles(): Rect2D[] {
  return MCP_SERVERS.map(({ id, position }) =>
    centeredRect(`rack_${id}`, position.x, position.z, MCP_RACK.width + 0.02, MCP_RACK.depth + 0.06))
}

/** Door leaves standing open: two thin panels at the jambs, so nobody walks through them. */
export const doorLeafObstacles = (doors: readonly DoorSpec[]): Rect2D[] => doors.flatMap((door) => {
  const reach = (door.to - door.from) / 2
  const across = door.line - (door.side * reach) / 2
  return [door.from + 0.02, door.to - 0.02].map((along, i) =>
    door.wall === 'x'
      ? centeredRect(`${door.id}_leaf_${i + 1}`, along, across, 0.06, reach)
      : centeredRect(`${door.id}_leaf_${i + 1}`, across, along, reach, 0.06),
  )
})

const box = (id: string, { x, z }: Point2D, size: number) => centeredRect(id, x, z, size, size)
const boxes = (id: string, points: readonly Point2D[], size: number) => points.map((p, i) => box(`${id}_${i + 1}`, p, size))

/** Solid furniture collision footprints (tables, desks, counters, sofas, racks, stage) */
export const FURNITURE_OBSTACLES: readonly Rect2D[] = [
  centeredRect('meeting_table', MEETING_TABLE.x, MEETING_TABLE.z, MEETING_TABLE.width, MEETING_TABLE.depth),
  ...boxes('meeting_chair', MEETING_SEATS, 0.56),
  centeredRect('meeting_tv_wall', -8.825, -8.2, 0.19, 5.1),
  centeredRect('ceo_desk', CEO_DESK.x, CEO_DESK.z, 2.4, 1.1),
  box('ceo_chair', { x: CEO_DESK.x, z: CEO_DESK.z - 1.05 }, 0.62),
  box('ceo_side_table', { x: -15.4, z: -6.3 }, 0.46),
  box('ceo_coat_stand', { x: -9.6, z: -9.6 }, 0.4),
  centeredRect('ceo_credenza', CEO_DESK.x, -10.98, 2.0, 0.54),
  centeredRect('ceo_bookcase', -9.3, -8.1, 0.4, 1.9),
  ...CEO_GUEST_CHAIRS.map(({ x, z }, i) => centeredRect(`ceo_guest_${i + 1}`, x, z, 0.8, 0.76)),
  // Slightly shallower than the desks: hands and forearms reach over the edge
  ...DESK_BLOCKS.map((block) => centeredRect(block.id, block.x, block.z, DESK.width * 3, DESK.depth * 2 - 0.16)),
  ...boxes('desk_chair', Object.values(AGENT_ROOM_ROUTES).filter((r) => r.roomId !== 'ceo-room').map((r) => r.chair), 0.6),
  centeredRect('storage_wall', -15.95, 0, 0.6, 6.4),
  ...LIBRARY_SHELVES.map(({ x, z, rotationY }, i) =>
    rotationY === 0
      ? centeredRect(`library_shelf_${i + 1}`, x, z, LIBRARY_SHELF.width, LIBRARY_SHELF.depth)
      : centeredRect(`library_shelf_${i + 1}`, x, z, LIBRARY_SHELF.depth, LIBRARY_SHELF.width),
  ),
  centeredRect('reading_table', LIBRARY_TABLE.x, LIBRARY_TABLE.z, LIBRARY_TABLE.width, LIBRARY_TABLE.depth),
  ...boxes('reading_chair', LIBRARY_CHAIRS, 0.5),
  centeredRect('library_sofa', LIBRARY_SOFA.x, LIBRARY_SOFA.z, 2.56, 0.95),
  box('library_coffee_table', LIBRARY_COFFEE_TABLE, 0.7),
  box('library_lamp', LIBRARY_LAMP, 0.32),
  centeredRect('library_ladder', LIBRARY_LADDER.x, LIBRARY_LADDER.z, 0.5, 0.5),
  centeredRect('library_armchair', LIBRARY_ARMCHAIR.x, LIBRARY_ARMCHAIR.z, 0.84, 0.84),
  centeredRect('library_kiosk', LIBRARY_KIOSK.x, LIBRARY_KIOSK.z, 0.56, 0.44),
  centeredRect('kitchen_counter', KITCHEN_COUNTER.x, KITCHEN_COUNTER.z, KITCHEN_COUNTER.width, KITCHEN_COUNTER.depth),
  centeredRect('cafe_island', CAFE_ISLAND.x, CAFE_ISLAND.z, CAFE_ISLAND.width, CAFE_ISLAND.depth),
  centeredRect('barista_aisle', (BARISTA_AISLE.minX + BARISTA_AISLE.maxX) / 2, (BARISTA_AISLE.minZ + BARISTA_AISLE.maxZ) / 2, BARISTA_AISLE.maxX - BARISTA_AISLE.minX, BARISTA_AISLE.maxZ - BARISTA_AISLE.minZ),
  ...boxes('cafe_stool', CAFE_STOOLS, 0.42),
  ...boxes('cafe_table', CAFE_TABLES, 0.84),
  ...boxes('cafe_table_chair', CAFE_TABLE_CHAIRS, 0.46),
  centeredRect('cafe_banquette', CAFE_BANQUETTE.x, CAFE_BANQUETTE.z, CAFE_BANQUETTE.width, CAFE_BANQUETTE.depth),
  ...boxes('cafe_window_table', CAFE_BANQUETTE_TABLES, 0.66),
  ...boxes('cafe_window_chair', CAFE_WINDOW_CHAIRS, 0.46),
  centeredRect('cafe_menu_easel', 8.7, 3.6, 0.9, 0.6),
  centeredRect('lounge_sofa', LOUNGE_SOFA.x, LOUNGE_SOFA.z, 2.6, 0.95),
  centeredRect('lounge_table', LOUNGE_X + 0.13, LOUNGE_SOFA.z + 1.74, 1.3, 0.88),
  centeredRect('lounge_armchair_w', LOUNGE_X - 2.15, LOUNGE_SOFA.z + 1.7, 0.8, 0.8),
  centeredRect('lounge_armchair_e', LOUNGE_X + 2.15, LOUNGE_SOFA.z + 1.7, 0.8, 0.8),
  ...LOUNGE_BEANBAGS.map(({ x, z }, i) => centeredRect(`beanbag_${i + 1}`, x, z, 0.84, 0.84)),
  box('lounge_lamp', { x: LOUNGE_X - 1.65, z: LOUNGE_SOFA.z - 0.1 }, 0.32),
  box('lounge_side_table', { x: LOUNGE_X + 1.65, z: LOUNGE_SOFA.z + 0.1 }, 0.46),
  box('huddle_table', HUDDLE_TABLE, 1.05),
  ...boxes('huddle_chair', HUDDLE_CHAIRS, 0.46),
  centeredRect('whiteboard', WHITEBOARD.x, WHITEBOARD.z, 0.5, 1.75),
  ...WINDOW_BENCHES.map(({ x, z }, i) => centeredRect(`window_bench_${i + 1}`, x, z, 3.3, 0.5)),
  centeredRect('vending_machine', VENDING_MACHINE.x, VENDING_MACHINE.z, 0.95, 0.8),
  centeredRect('water_dispenser', WATER_DISPENSER.x, WATER_DISPENSER.z, 0.4, 0.4),
  centeredRect('lobby_bench', LOBBY_BENCH.x, LOBBY_BENCH.z, LOBBY_BENCH.depth, LOBBY_BENCH.width),
  centeredRect('lobby_console', LOBBY_CONSOLE.x, LOBBY_CONSOLE.z, LOBBY_CONSOLE.depth, LOBBY_CONSOLE.width),
  centeredRect('security_desk', SECURITY_DESK.x, SECURITY_DESK.z, SECURITY_DESK.depth, SECURITY_DESK.length),
  box('security_chair', SECURITY_CHAIR, 0.56),
  centeredRect('waiting_sofa_1', WAITING_SOFAS[0]!.x, WAITING_SOFAS[0]!.z, 0.95, 2.6),
  centeredRect('waiting_sofa_2', WAITING_SOFAS[1]!.x, WAITING_SOFAS[1]!.z, 2.6, 0.95),
  ...WAITING_ARMCHAIRS.map(({ x, z }, i) => centeredRect(`waiting_armchair_${i + 1}`, x, z, 0.8, 0.8)),
  centeredRect('waiting_table', WAITING_TABLE.x, WAITING_TABLE.z, 1.1, 1.1),
  centeredRect('waiting_console', 2.93, 1.6, 0.48, 2.24),
  centeredRect('waiting_magazines', 2.86, -0.35, 0.34, 0.66),
  box('waiting_lamp', { x: 6.35, z: 3.72 }, 0.32),
  ...boxes('bin', BINS, 0.3),
  ...TOWER_ACS.map(({ x, z }, i) => centeredRect(`tower_ac_${i + 1}`, x, z, 0.34, 0.46)),
  centeredRect('server_cooler', SERVER_COOLER.x, SERVER_COOLER.z, SERVER_COOLER.width, SERVER_COOLER.depth),
  // A little less than the full spread: leaf tips bend, pots do not
  ...OFFICE_PLANTS.map((plant, i) => box(`plant_${i + 1}`, plant, PLANT_REACH[plant.kind] * (plant.scale ?? 1) * 1.7)),
  ...buildMcpRackObstacles(),
]

/** Complete list of static solid obstacles (walls + glass partitions + furniture + racks) */
export const OBSTACLE_BOXES: readonly Rect2D[] = [
  ...ARCHITECTURAL_SEGMENTS.map(segmentToRect),
  ...WALL_PILLARS.map(({ x, z, size }, i) => box(`pillar_${i + 1}`, { x, z }, size)),
  ...doorLeafObstacles(DOORS),
  ...FURNITURE_OBSTACLES,
]

const CHAIR_HALF = 0.25

/** How far a chair can slide back from its table: about half a metre, less where something stands behind it. */
export function chairPull({ x, z, facing }: ChairSpec, obstacles: readonly Rect2D[] = OBSTACLE_BOXES): number {
  const hits = (distance: number) => {
    const cx = x - Math.sin(facing) * distance
    const cz = z - Math.cos(facing) * distance
    return obstacles.filter((o) => cx > o.minX - CHAIR_HALF && cx < o.maxX + CHAIR_HALF && cz > o.minZ - CHAIR_HALF && cz < o.maxZ + CHAIR_HALF)
  }
  // The chair itself and its table do not count
  const own = new Set(hits(0))
  let pull = 0.5
  while (pull > 0.3 && hits(pull).some((o) => !own.has(o))) pull -= 0.05
  return pull
}
