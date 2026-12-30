import { chairSpot, sofaSpots, type IdleSpot } from './idleSpots'
import {
  LIFT_FRONT_Z,
  LIFT_LOBBY,
  LIFT_WAITING,
  LIFT_X,
  OBSTACLE_BOXES,
  PLANT_REACH,
  UPPER_OFFSET,
  centeredRect,
  type RugSpec,
  doorLeafObstacles,
  pillarsFor,
  segmentToRect,
  type ChairSpec,
  type DoorSpec,
  type FloorIndex,
  type PillarSpec,
  type PlantSpec,
  type Point2D,
  type Rect2D,
  type WallSegmentSpec,
} from './officeLayout'

/*
 * Floor 2: the dormitory, straight above the office and with the same footprint and lift shaft.
 * Everything here is in the floor's own coordinates; only what the navigation uses is moved by UPPER_OFFSET.
 */

export type Wing = 'men' | 'women'

const NORTH = -11.5
const FRONT = -5
const DORM_FRONT = -2.2

export const STORE_ROOM = { minX: -16.5, maxX: -11.4, minZ: NORTH, maxZ: FRONT } as const
export const CLEANING_ROOM = { minX: -11.4, maxX: -7.4, minZ: NORTH, maxZ: FRONT } as const
export const MENS_TOILET = { minX: -7.4, maxX: -1.1, minZ: NORTH, maxZ: FRONT } as const
export const WOMENS_TOILET = { minX: -1.1, maxX: 5.2, minZ: NORTH, maxZ: FRONT } as const
export const MINIMARKET = { minX: 10, maxX: 16.5, minZ: NORTH, maxZ: FRONT } as const
export const MENS_DORM = { minX: -16.5, maxX: -4, minZ: DORM_FRONT, maxZ: 11.5 } as const
export const WOMENS_DORM = { minX: 7.5, maxX: 16.5, minZ: DORM_FRONT, maxZ: 11.5 } as const
export const COMMON_ROOM = { minX: -4, maxX: 7.5, minZ: DORM_FRONT, maxZ: 11.5 } as const

export const UPPER_DOORS: readonly DoorSpec[] = [
  { id: 'door_store', wall: 'x', line: FRONT, from: -14.8, to: -13.2, side: 1, style: 'steel', label: { id: 'Gudang', en: 'Storage' } },
  { id: 'door_cleaning', wall: 'x', line: FRONT, from: -10.2, to: -8.6, side: 1, style: 'steel', label: { id: 'Cleaning Service', en: 'Cleaning Service' } },
  { id: 'door_market', wall: 'x', line: FRONT, from: 10.7, to: 12.3, side: 1, style: 'glass', label: { id: 'Minimarket', en: 'Minimarket' } },
  { id: 'door_dorm_men', wall: 'x', line: DORM_FRONT, from: -11.15, to: -9.55, side: -1, style: 'walnut', label: { id: 'Asrama Laki-laki', en: "Men's Dormitory" } },
  { id: 'door_dorm_women', wall: 'x', line: DORM_FRONT, from: 11.9, to: 13.5, side: -1, style: 'walnut', label: { id: 'Asrama Perempuan', en: "Women's Dormitory" } },
]

/**
 * The toilets have no entrance doors, as in a shopping mall: a wide portal leads to a screen wall that keeps
 * the room out of sight, and one walks in around the free end of the screen.
 */
export interface ToiletEntranceSpec {
  wing: Wing
  /** The open portal in the front wall */
  from: number
  to: number
  screen: { from: number; to: number; z: number }
}
export const TOILET_ENTRANCES: readonly ToiletEntranceSpec[] = [
  { wing: 'men', from: -6.9, to: -4.9, screen: { from: -7.4, to: -4.55, z: -6.55 } },
  { wing: 'women', from: 2.7, to: 4.7, screen: { from: 2.35, to: 5.2, z: -6.55 } },
]
const [MEN_IN, WOMEN_IN] = TOILET_ENTRANCES as [ToiletEntranceSpec, ToiletEntranceSpec]

const wall = (id: string, from: [number, number], to: [number, number], thickness = 0.15): WallSegmentSpec => ({ id, from, to, thickness, kind: 'wall' })

export const UPPER_SEGMENTS: readonly WallSegmentSpec[] = [
  // Perimeter: solid behind storage, toilets, lift, and the shop's fridges; glass on all other sides
  wall('up_north', [-16.5, NORTH], [5.2, NORTH], 0.2),
  wall('up_north_lift', [5.2, NORTH], [10, NORTH], 0.2),
  wall('up_north_market', [10, NORTH], [16.5, NORTH], 0.2),
  wall('up_west_store', [-16.5, NORTH], [-16.5, FRONT], 0.2),
  { id: 'up_west', from: [-16.5, FRONT], to: [-16.5, 11.5], thickness: 0.3, kind: 'glass' },
  { id: 'up_south', from: [-16.5, 11.5], to: [16.5, 11.5], thickness: 0.1, kind: 'glass', panels: 20 },
  { id: 'up_east', from: [16.5, NORTH], to: [16.5, 11.5], thickness: 0.1, kind: 'glass', panels: 14 },

  // Storage, cleaning service, and the two toilets along the north side
  wall('store_front_1', [-16.5, FRONT], [-14.8, FRONT]),
  wall('store_front_2', [-13.2, FRONT], [-11.4, FRONT]),
  wall('store_cleaning', [-11.4, NORTH], [-11.4, FRONT]),
  wall('cleaning_front_1', [-11.4, FRONT], [-10.2, FRONT]),
  wall('cleaning_front_2', [-8.6, FRONT], [-7.4, FRONT]),
  wall('cleaning_toilet', [-7.4, NORTH], [-7.4, FRONT]),
  wall('men_front_1', [-7.4, FRONT], [MEN_IN.from, FRONT]),
  wall('men_front_2', [MEN_IN.to, FRONT], [-1.1, FRONT]),
  wall('toilets', [-1.1, NORTH], [-1.1, FRONT]),
  wall('women_front_1', [-1.1, FRONT], [WOMEN_IN.from, FRONT]),
  wall('women_front_2', [WOMEN_IN.to, FRONT], [5.2, FRONT]),
  ...TOILET_ENTRANCES.map(({ wing, screen }) => wall(`${wing}_screen`, [screen.from, screen.z], [screen.to, screen.z])),

  // Lift shaft, on top of the one below
  wall('up_lobby_w', [5.2, LIFT_LOBBY.minZ], [5.2, FRONT], 0.2),
  wall('up_elev_e', [10, NORTH], [10, LIFT_LOBBY.minZ], 0.2),
  wall('up_elev_s', [10, LIFT_LOBBY.minZ], [5.2, LIFT_LOBBY.minZ], 0.2),
  wall('up_elev_w', [5.2, LIFT_LOBBY.minZ], [5.2, NORTH], 0.2),

  // Minimarket right beside the lift: glass towards the lobby and the corridor
  { id: 'market_glass_w', from: [10, LIFT_LOBBY.minZ], to: [10, FRONT], kind: 'glass', panels: 3 },
  { id: 'market_glass_s1', from: [10, FRONT], to: [10.7, FRONT], kind: 'glass', panels: 1 },
  { id: 'market_glass_s2', from: [12.3, FRONT], to: [16.5, FRONT], kind: 'glass', panels: 4 },

  // Dormitories left and right of the common room
  wall('dorm_men_front_1', [-16.5, DORM_FRONT], [-11.15, DORM_FRONT]),
  wall('dorm_men_front_2', [-9.55, DORM_FRONT], [-4, DORM_FRONT]),
  wall('dorm_men_side', [-4, DORM_FRONT], [-4, 11.5]),
  wall('dorm_women_front_1', [7.5, DORM_FRONT], [11.9, DORM_FRONT]),
  wall('dorm_women_front_2', [13.5, DORM_FRONT], [16.5, DORM_FRONT]),
  wall('dorm_women_side', [7.5, DORM_FRONT], [7.5, 11.5]),
]

export const UPPER_PILLARS: readonly PillarSpec[] = pillarsFor(UPPER_SEGMENTS, [
  { x: -16.5, z: 4.6 },
  { x: -10.25, z: 11.5 },
  { x: 1.75, z: 11.5 },
  { x: 12, z: 11.5 },
  { x: 16.5, z: 4.6 },
])

// --- Dormitories ---

export const BED = { width: 1.1, length: 2.06, mattressY: 0.5 } as const

export interface BedSpec extends Point2D {
  agentId: string
  wing: Wing
  /** Direction the sleeper's feet point; the headboard is at the other end */
  facing: number
  /** Side of the bed (along x) with free floor for getting in */
  side: 1 | -1
}

const HEAD_NORTH = 0
const HEAD_SOUTH = Math.PI
const northBed = (wing: Wing, agentId: string, x: number, side: 1 | -1): BedSpec => ({ wing, agentId, x, z: DORM_FRONT + 0.12 + BED.length / 2, facing: HEAD_NORTH, side })
const southBed = (wing: Wing, agentId: string, x: number, side: 1 | -1): BedSpec => ({ wing, agentId, x, z: 11.36 - BED.length / 2, facing: HEAD_SOUTH, side })

/** Two beds in the middle of the men's room, with the headboard against the back of the wardrobes */
const middleBed = (agentId: string, x: number, side: 1 | -1): BedSpec => ({ wing: 'men', agentId, x, z: 3.36 - BED.length / 2, facing: HEAD_SOUTH, side })

/** Everybody has a bed of their own */
export const BEDS: readonly BedSpec[] = [
  northBed('men', '00-orchestrator', -15.3, 1),
  northBed('men', '01-iot-mekatronika', -12.75, -1),
  northBed('men', '02-software-web', -7.95, 1),
  northBed('men', '05-3d-animasi', -5.1, -1),
  middleBed('09-file-manager', -12.3, 1),
  middleBed('10-release', -8.4, -1),
  southBed('men', '06-video-motion', -15.35, 1),
  southBed('men', '11-security', -13.25, 1),
  southBed('men', '14-backend-bahasa', -11.15, 1),
  southBed('men', '15-openmotion-game', -9.05, 1),
  southBed('men', '17-windows-ops', -6.95, 1),
  southBed('men', '18-minecraft-studio', -5.06, -1),
  northBed('women', '03-ui-ux', 8.56, 1),
  northBed('women', '16-riset-akademik', 10.45, 1),
  northBed('women', '04-dokumen', 15.3, -1),
  southBed('women', '07-konten-edukasi-motivasi', 8.65, 1),
  southBed('women', '08-researcher-rekomendasi', 10.9, 1),
  southBed('women', '13-audio-voice', 13.1, 1),
  southBed('women', '12-supervisor', 15.35, -1),
]

/** Bedside tables stand on the side of the bed that is not used for getting in */
export const NIGHTSTANDS: readonly Point2D[] = BEDS.map(({ x, z, side, facing }) => ({
  x: x - side * (BED.width / 2 + 0.24),
  z: z - Math.cos(facing) * 0.72,
}))

/** Rows of wardrobes, one door pair per resident; `facing` is the side the doors open to */
export const WARDROBES: readonly (Point2D & { width: number; facing: number })[] = [
  { x: -10.35, z: 3.7, width: 5.6, facing: 0 },
  { x: 7.9, z: 4.6, width: 3.6, facing: Math.PI / 2 },
]
export const DORM_DESKS: readonly (Point2D & { facing: number; wing: Wing })[] = [
  { x: -15.95, z: 3.1, facing: -Math.PI / 2, wing: 'men' },
  { x: -15.95, z: 6.1, facing: -Math.PI / 2, wing: 'men' },
  { x: 16.05, z: 3, facing: Math.PI / 2, wing: 'women' },
  { x: 16.05, z: 6, facing: Math.PI / 2, wing: 'women' },
]
export const DORM_DESK = { width: 1.4, depth: 0.6 } as const
export const DORM_DESK_CHAIRS: readonly ChairSpec[] = DORM_DESKS.map(({ x, z, facing }) => ({ x: x - Math.sin(facing) * 0.62, z, facing }))
export const VANITY = { x: 12, z: 4.6, width: 1.6, depth: 0.9 } as const

// --- Common room ---

export const TV_WALL = { x: 7.24, z: 3.6, width: 3.2 } as const
export const COMMON_SOFA = { x: 3.3, z: 3.6, rotationY: Math.PI / 2 } as const
export const COMMON_TABLE: Point2D = { x: 5.05, z: 3.6 }
export const COMMON_ARMCHAIRS: readonly (Point2D & { rotationY: number })[] = [
  { x: 4.9, z: 1.35, rotationY: 0 },
  { x: 4.9, z: 5.85, rotationY: Math.PI },
]
export const DINING_TABLE = { x: -0.7, z: 1.9, width: 2.2, depth: 0.95 } as const
export const DINING_CHAIRS: readonly ChairSpec[] = [-0.55, 0.55].flatMap((dx) => [
  { x: DINING_TABLE.x + dx, z: DINING_TABLE.z - 0.68, facing: 0 },
  { x: DINING_TABLE.x + dx, z: DINING_TABLE.z + 0.68, facing: Math.PI },
])
export const KITCHENETTE = { x: -3.6, z: 7, width: 3.6, depth: 0.62 } as const
export const COMMON_BEANBAGS: readonly (Point2D & { color: string; turn: number })[] = [
  { x: 0.4, z: 9.9, color: '#d9713a', turn: 0.15 },
  { x: 1.9, z: 10.1, color: '#3f7f6c', turn: -0.1 },
  { x: 3.4, z: 9.9, color: '#4b6cb7', turn: -0.2 },
]
export const LAUNDRY = { x: 7.07, z: 8.8, width: 2.1, depth: 0.66 } as const

// --- Toilets ---

/** Cubicle fronts face the room; the toilet stands against the north wall */
export const CUBICLE = { width: 1.12, depth: 1.62, z: NORTH + 0.12 + 0.81 } as const
export interface ToiletRoomSpec {
  wing: Wing
  cubicles: readonly number[]
  showers: readonly number[]
  /** Counter with basins, against a side wall; `facing` points into the room */
  sinks: Point2D & { length: number; facing: number }
  basins: readonly Point2D[]
}
/** Along the wall behind the screen */
export const URINALS: readonly Point2D[] = [-8.6, -7.85, -7.1].map((z) => ({ x: MENS_TOILET.minX + 0.27, z }))
export const POWDER_COUNTER = { x: WOMENS_TOILET.maxX - 0.31, z: -7.5, width: 1.5, depth: 0.42 } as const
export const TOILET_ROOMS: readonly ToiletRoomSpec[] = [
  { wing: 'men', room: MENS_TOILET, dir: 1 },
  { wing: 'women', room: WOMENS_TOILET, dir: -1 },
].map(({ wing, room, dir }) => {
  const at = (i: number) => (room.minX + room.maxX) / 2 + (i - 2) * CUBICLE.width
  // The basins of both rooms share the wall between them
  const x = dir > 0 ? room.maxX - 0.36 : room.minX + 0.36
  const facing = (-dir * Math.PI) / 2
  return {
    wing: wing as Wing,
    cubicles: [0, 1, 2].map(at),
    showers: [3, 4].map(at),
    sinks: { x, z: -7.3, length: 3, facing },
    basins: [-1, 0, 1].map((i) => ({ x, z: -7.3 + i * 0.95 })),
  }
})

// --- Minimarket ---

/** Counter near the door; the keeper stands behind it and looks at the entrance */
export const MARKET_COUNTER = { x: 14.75, z: -7.1, width: 2.7, depth: 0.6 } as const
export const KEEPER_AISLE = { minX: 13.4, maxX: 16.4, minZ: -8.3, maxZ: -7.4, standZ: -7.82 } as const
export const MARKET_TILL_X = 14.2
/** Low unit behind the keeper, stocked on both sides */
export const MARKET_BACK_UNIT = { x: 14.9, z: -8.52, width: 3, depth: 0.44 } as const
export const MARKET_GONDOLA = { x: 11.95, z: -8.2, width: 0.62, length: 2.6 } as const
export const MARKET_FRIDGES = { x: 13.4, z: -11.02, width: 5.7, depth: 0.74 } as const
export const MARKET_WALL_SHELF = { x: 10.32, z: -9.85, depth: 0.42, length: 2.5 } as const
export const MARKET_FREEZER = { x: 10.4, z: -7.5, width: 0.62, length: 1.7 } as const
/** Stacked baskets in the corner beside the door */
export const MARKET_BASKETS: Point2D = { x: 10.36, z: -5.42 }
/** The first customer pays, the others wait on the far side, so the way out stays free */
export const MARKET_QUEUE: readonly Point2D[] = [
  { x: MARKET_TILL_X, z: -6.42 },
  { x: 15.1, z: -6.15 },
  { x: 15.95, z: -5.75 },
]

// --- Storage and cleaning service ---

export const STORE_RACKS: readonly (Point2D & { length: number; alongX: boolean })[] = [
  { x: -14, z: -11.08, length: 4.6, alongX: true },
  { x: -16.08, z: -8.4, length: 3.6, alongX: false },
  { x: -11.82, z: -8.4, length: 3.6, alongX: false },
]
export const STORE_PALLET: Point2D = { x: -14, z: -8.6 }
export const CLEANING_SINK: Point2D = { x: -8.05, z: -11 }
/** Mop bucket in front of the sink */
export const CLEANING_BUCKET: Point2D = { x: CLEANING_SINK.x, z: CLEANING_SINK.z + 0.5 }
export const CLEANING_SHELF = { x: -10.1, z: -11.1, width: 2.3, depth: 0.5 } as const
export const CLEANING_CART: Point2D = { x: -10.75, z: -8.6 }
export const CLEANING_LOCKERS = { x: -7.72, z: -8, depth: 0.46, length: 2.4 } as const
/** Where the cleaner takes a break */
export const CLEANING_CHAIR = { x: -7.95, z: -6.3, facing: -Math.PI / 2 } as const

// --- Corridor and lobby ---

export const UPPER_PLANTS: readonly PlantSpec[] = [
  { x: 5.75, z: -7.75, kind: 'fig', scale: 0.95 },
  { x: 9.45, z: -7.75, kind: 'fig', scale: 0.95 },
  { x: -15.85, z: -4.35, kind: 'palm', scale: 0.9 },
  { x: 15.85, z: -4.3, kind: 'monstera', scale: 0.9 },
  { x: -3.4, z: 10.7, kind: 'fig', scale: 1.2 },
  { x: -3.35, z: -1.45, kind: 'fig', scale: 0.9 },
  { x: 6.95, z: -1.5, kind: 'monstera', scale: 0.8 },
  { x: 1.9, z: 5.55, kind: 'snake' },
  { x: 6.85, z: 1.35, kind: 'snake' },
  { x: -15.9, z: 0.95, kind: 'snake' },
  { x: -3.7, z: -5.45, kind: 'snake' },
  { x: 1.5, z: -5.45, kind: 'snake' },
]

/** Rugs of the upper floor, laid by the same rule as those of the office below */
export const UPPER_RUGS: readonly RugSpec[] = [
  { id: 'lobby', x: (LIFT_LOBBY.minX + LIFT_LOBBY.maxX) / 2, z: -6.7, width: 2.4, depth: 1.8 },
  { id: 'men_north', x: -10.35, z: 1.75, width: 2, depth: 2.1 },
  { id: 'men_south', x: -10.35, z: 6.6, width: 6.4, depth: 2.6 },
  { id: 'women', x: VANITY.x, z: VANITY.z, width: 3.6, depth: 3.4 },
  { id: 'common', x: 4.375, z: COMMON_TABLE.z, width: 3.65, depth: 5.9 },
  { id: 'dining', x: DINING_TABLE.x, z: DINING_TABLE.z, width: 3.2, depth: 2.7 },
  { id: 'reading', x: 1.9, z: 9.95, width: 4.6, depth: 2 },
]

const block = (id: string, p: Point2D, width: number, depth: number) => centeredRect(id, p.x, p.z, width, depth)
const each = (id: string, points: readonly Point2D[], size: number) => points.map((p, i) => block(`${id}_${i + 1}`, p, size, size))
const turned = (id: string, p: Point2D, width: number, depth: number, facing: number) =>
  Math.abs(Math.sin(facing)) > 0.5 ? block(id, p, depth, width) : block(id, p, width, depth)

export const UPPER_FURNITURE: readonly Rect2D[] = [
  ...BEDS.map((bed, i) => block(`bed_${i + 1}`, bed, BED.width, BED.length)),
  ...each('nightstand', NIGHTSTANDS, 0.42),
  ...WARDROBES.map((w, i) => turned(`wardrobe_${i + 1}`, w, w.width, 0.62, w.facing)),
  ...DORM_DESKS.map((d, i) => turned(`dorm_desk_table_${i + 1}`, d, DORM_DESK.width, DORM_DESK.depth, d.facing)),
  ...each('dorm_desk_chair', DORM_DESK_CHAIRS, 0.46),
  block('vanity', VANITY, VANITY.width, VANITY.depth),
  block('tv_console', { x: TV_WALL.x - 0.05, z: TV_WALL.z }, 0.46, 2.4),
  turned('common_sofa', COMMON_SOFA, 2.56, 0.95, COMMON_SOFA.rotationY),
  block('common_table', COMMON_TABLE, 0.8, 1.3),
  ...each('common_armchair', COMMON_ARMCHAIRS, 0.8),
  block('dining_table', DINING_TABLE, DINING_TABLE.width, DINING_TABLE.depth),
  ...each('dining_chair', DINING_CHAIRS, 0.46),
  block('kitchenette', KITCHENETTE, KITCHENETTE.depth, KITCHENETTE.width),
  ...each('common_beanbag', COMMON_BEANBAGS, 0.84),
  block('laundry', LAUNDRY, LAUNDRY.depth, LAUNDRY.width),
  ...TOILET_ROOMS.flatMap(({ wing, cubicles, showers, sinks }) => [
    ...[...cubicles, ...showers].map((x, i) => block(`${wing}_cubicle_${i + 1}`, { x, z: CUBICLE.z }, CUBICLE.width - 0.04, CUBICLE.depth)),
    block(`${wing}_sinks`, sinks, 0.56, sinks.length),
  ]),
  ...each('urinal', URINALS, 0.4),
  block('powder_counter', POWDER_COUNTER, POWDER_COUNTER.depth, POWDER_COUNTER.width),
  block('market_counter', MARKET_COUNTER, MARKET_COUNTER.width, MARKET_COUNTER.depth),
  { id: 'keeper_aisle', minX: KEEPER_AISLE.minX, maxX: KEEPER_AISLE.maxX, minZ: KEEPER_AISLE.minZ, maxZ: KEEPER_AISLE.maxZ },
  block('market_back_unit', MARKET_BACK_UNIT, MARKET_BACK_UNIT.width, MARKET_BACK_UNIT.depth),
  block('market_gondola', MARKET_GONDOLA, MARKET_GONDOLA.width, MARKET_GONDOLA.length),
  block('market_fridges', MARKET_FRIDGES, MARKET_FRIDGES.width, MARKET_FRIDGES.depth),
  block('market_wall_shelf', MARKET_WALL_SHELF, MARKET_WALL_SHELF.depth, MARKET_WALL_SHELF.length),
  block('market_baskets', MARKET_BASKETS, 0.4, 0.52),
  block('market_freezer', MARKET_FREEZER, MARKET_FREEZER.width, MARKET_FREEZER.length),
  ...STORE_RACKS.map((r, i) => (r.alongX ? block(`store_rack_${i + 1}`, r, r.length, 0.56) : block(`store_rack_${i + 1}`, r, 0.56, r.length))),
  block('store_pallet', STORE_PALLET, 1.3, 1.1),
  block('cleaning_sink', CLEANING_SINK, 0.8, 0.66),
  block('cleaning_bucket', CLEANING_BUCKET, 0.32, 0.32),
  block('cleaning_shelf', CLEANING_SHELF, CLEANING_SHELF.width, CLEANING_SHELF.depth),
  block('cleaning_cart', CLEANING_CART, 0.7, 1.15),
  block('cleaning_chair', CLEANING_CHAIR, 0.48, 0.48),
  block('cleaning_lockers', CLEANING_LOCKERS, CLEANING_LOCKERS.depth, CLEANING_LOCKERS.length),
  ...UPPER_PLANTS.map((plant, i) => {
    const size = PLANT_REACH[plant.kind] * (plant.scale ?? 1) * 1.7
    return block(`up_plant_${i + 1}`, plant, size, size)
  }),
]

export const UPPER_OBSTACLES: readonly Rect2D[] = [
  ...UPPER_SEGMENTS.map(segmentToRect),
  ...UPPER_PILLARS.map(({ x, z, size }, i) => centeredRect(`up_pillar_${i + 1}`, x, z, size, size)),
  ...doorLeafObstacles(UPPER_DOORS),
  ...UPPER_FURNITURE,
]

const shiftPoint = <T extends Point2D>(p: T): T => ({ ...p, x: p.x + UPPER_OFFSET })

/** Obstacles of each floor, where the navigation expects them */
export const FLOOR_OBSTACLES: readonly [readonly Rect2D[], readonly Rect2D[]] = [
  OBSTACLE_BOXES,
  UPPER_OBSTACLES.map((o) => ({ ...o, minX: o.minX + UPPER_OFFSET, maxX: o.maxX + UPPER_OFFSET })),
]
export const NAV_OBSTACLES: readonly Rect2D[] = FLOOR_OBSTACLES.flat()

/** Waiting places at the lift on every floor. Upstairs there is one for each agent and the cleaner, for when all are called to work at once. */
export const LIFT_WAITING_SPOTS: readonly [readonly Point2D[], readonly Point2D[]] = [
  LIFT_WAITING,
  [
    ...LIFT_WAITING,
    ...[5.66, 9.54].flatMap((x) => [{ x, z: -6.55 }, { x, z: -5.7 }]),
    ...Array.from({ length: 12 }, (_, i) => 4.35 - i * 0.88).map((x) => ({ x, z: -3.1 })),
  ].map(shiftPoint),
]
export const liftFront = (car: number, floor: FloorIndex): Point2D => ({ x: LIFT_X[car]! + floor * UPPER_OFFSET, z: LIFT_FRONT_Z })
export const MARKET_QUEUE_SPOTS: readonly Point2D[] = MARKET_QUEUE.map(shiftPoint)

// --- What agents do up here ---

export function residents(wing: Wing): string[] {
  return BEDS.filter((bed) => bed.wing === wing).map((bed) => bed.agentId)
}

const upperChair = (id: string, chair: ChairSpec, activity: IdleSpot['activity']): IdleSpot => chairSpot(id, chair, activity, undefined, undefined, UPPER_OBSTACLES)

const LOCAL_SPOTS: readonly IdleSpot[] = [
  ...BEDS.map((bed): IdleSpot => ({
    id: `bed-${bed.agentId}`,
    activity: 'sleep',
    x: bed.x,
    // The hips lie a little below the middle, since legs are longer than torso and head
    z: bed.z - Math.cos(bed.facing) * 0.12,
    facing: bed.facing,
    hipY: BED.mattressY + 0.13,
    approach: { x: bed.x + bed.side * (BED.width / 2 + 0.42), z: bed.z - Math.cos(bed.facing) * 0.12 },
    only: [bed.agentId],
  })),
  ...DORM_DESK_CHAIRS.map((chair, i) => ({ ...upperChair(`dorm-desk-${i}`, chair, i % 2 ? 'phone' : 'read'), only: residents(DORM_DESKS[i]!.wing) })),
  ...DINING_CHAIRS.map((chair, i) => upperChair(`dining-${i}`, chair, 'eat')),
  ...sofaSpots('common-sofa', COMMON_SOFA, COMMON_SOFA.rotationY, 'tv'),
  ...COMMON_ARMCHAIRS.map(({ x, z, rotationY }, i): IdleSpot => ({
    id: `common-armchair-${i}`,
    activity: i ? 'chat' : 'phone',
    x,
    z: z + Math.cos(rotationY) * 0.04,
    facing: rotationY,
    hipY: 0.53,
    approach: { x: x - 0.8, z },
  })),
  ...COMMON_BEANBAGS.map(({ x, z }, i): IdleSpot => ({ id: `common-beanbag-${i}`, activity: 'beanbag', x, z: z - 0.08, facing: Math.PI, hipY: 0.4, approach: { x, z: z - 0.82 } })),
  ...TOILET_ROOMS.flatMap(({ wing, cubicles, sinks, basins }): IdleSpot[] => [
    ...cubicles.map((x, i): IdleSpot => ({
      id: `toilet-${wing}-${i}`,
      activity: 'toilet',
      x,
      z: NORTH + 0.62,
      facing: 0,
      hipY: 0.52,
      approach: { x, z: CUBICLE.z + CUBICLE.depth / 2 + 0.46 },
      forwards: true,
      only: residents(wing),
    })),
    ...basins.map(({ x, z }, i): IdleSpot => ({ id: `sink-${wing}-${i}`, activity: 'wash', x: x + Math.sin(sinks.facing) * 0.64, z, facing: sinks.facing + Math.PI, only: residents(wing) })),
  ]),
  { id: 'shop-fridge-w', activity: 'shop', x: 12, z: -10.3, facing: Math.PI },
  { id: 'shop-fridge-e', activity: 'shop', x: 14.6, z: -10.3, facing: Math.PI },
  { id: 'shop-gondola-e', activity: 'shop', x: 12.62, z: -7.6, facing: -Math.PI / 2 },
  { id: 'shop-gondola-w', activity: 'shop', x: 11.28, z: -8.6, facing: Math.PI / 2 },
]

export const UPPER_SPOTS: readonly IdleSpot[] = LOCAL_SPOTS.map((spot) => ({ ...shiftPoint(spot), ...(spot.approach ? { approach: shiftPoint(spot.approach) } : {}) }))
