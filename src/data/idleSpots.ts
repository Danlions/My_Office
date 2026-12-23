import {
  CAFE_BANQUETTE_TABLES,
  CAFE_ISLAND,
  CAFE_TABLES,
  HUDDLE_CHAIR_ANGLES,
  HUDDLE_TABLE,
  LIBRARY_ARMCHAIR,
  LIBRARY_TABLES,
  LOUNGE_BEANBAGS,
  LOUNGE_X,
  TABLE_TENNIS,
  VENDING_MACHINE,
  WAITING_ARMCHAIRS,
  WAITING_SOFAS,
  WATER_DISPENSER,
  WINDOW_BENCHES,
  type Point2D,
} from './officeLayout'

/** What an agent does while there is no task. Drives the pose, the hand prop, and the name tag. */
export type IdleActivity =
  | 'rest'
  | 'stretch'
  | 'phone'
  | 'coffee'
  | 'barista'
  | 'snack'
  | 'read'
  | 'browse'
  | 'relax'
  | 'beanbag'
  | 'chat'
  | 'sketch'
  | 'window'
  | 'water'
  | 'tennis'

export const IDLE_ACTIVITY_LABELS: Record<IdleActivity, { id: string; en: string }> = {
  rest: { id: 'Istirahat di meja', en: 'Resting at desk' },
  stretch: { id: 'Peregangan', en: 'Stretching' },
  phone: { id: 'Main HP', en: 'On the phone' },
  coffee: { id: 'Ngopi', en: 'Having coffee' },
  barista: { id: 'Meracik kopi', en: 'Making coffee' },
  snack: { id: 'Beli camilan', en: 'Getting a snack' },
  read: { id: 'Membaca', en: 'Reading' },
  browse: { id: 'Memilih buku skill', en: 'Browsing skills' },
  relax: { id: 'Bersantai', en: 'Relaxing' },
  beanbag: { id: 'Rebahan', en: 'Lounging' },
  chat: { id: 'Mengobrol', en: 'Chatting' },
  sketch: { id: 'Corat-coret ide', en: 'Sketching ideas' },
  window: { id: 'Melihat ke luar', en: 'Enjoying the view' },
  water: { id: 'Minum air', en: 'Drinking water' },
  tennis: { id: 'Main tenis meja', en: 'Playing table tennis' },
}

export interface IdleSpot extends Point2D {
  id: string
  activity: IdleActivity
  facing: number
  /** Hip height of a seated agent; absent when the agent stands. */
  hipY?: number
  /** Open-floor point next to a seat that lies inside a furniture footprint. */
  approach?: Point2D
  /** Spots sharing a pair id are only used by two agents together. */
  pair?: string
}

/** Moves from the middle of a furniture box through `seat` until an agent fits beside the box. */
function outside(centre: Point2D, seat: Point2D, halfSize: number): Point2D {
  const dx = seat.x - centre.x
  const dz = seat.z - centre.z
  const scale = (halfSize + 0.4) / Math.max(Math.abs(dx), Math.abs(dz))
  return { x: centre.x + dx * scale, z: centre.z + dz * scale }
}

const CHAIR_HIP = 0.555
const SOFA_HIP = 0.53

function cafeTableSpots(): IdleSpot[] {
  return CAFE_TABLES.flatMap((table, t) =>
    [0, 1, 2].map((i): IdleSpot => {
      const angle = t * 0.5 + 0.4 + (i * Math.PI * 2) / 3
      const seat = { x: table.x + Math.sin(angle) * 0.68, z: table.z + Math.cos(angle) * 0.68 }
      return { id: `cafe-table-${t}-${i}`, activity: 'coffee', ...seat, facing: angle + Math.PI, hipY: CHAIR_HIP, approach: outside(table, seat, 0.85) }
    }),
  )
}

/** Three seats on a sofa whose front points along `rotationY`. */
function sofaSpots(id: string, sofa: Point2D, rotationY: number, activity: IdleActivity): IdleSpot[] {
  const forward = { x: Math.sin(rotationY), z: Math.cos(rotationY) }
  return [-0.71, 0, 0.71].map((offset, i) => {
    const base = { x: sofa.x + forward.z * offset, z: sofa.z - forward.x * offset }
    return {
      id: `${id}-${i}`,
      activity: i === 1 ? 'phone' : activity,
      x: base.x + forward.x * 0.06,
      z: base.z + forward.z * 0.06,
      facing: rotationY,
      hipY: SOFA_HIP,
      approach: { x: base.x + forward.x * 0.85, z: base.z + forward.z * 0.85 },
    }
  })
}

function readingSpots(): IdleSpot[] {
  return LIBRARY_TABLES.flatMap((table, t) =>
    [-1, 1].map((side): IdleSpot => ({
      id: `library-table-${t}-${side < 0 ? 'w' : 'e'}`,
      activity: 'read',
      x: table.x + side * 0.75,
      z: table.z,
      facing: side < 0 ? Math.PI / 2 : -Math.PI / 2,
      hipY: 0.545,
      approach: { x: table.x + side * 0.85, z: table.z },
    })),
  )
}

export const IDLE_SPOTS: readonly IdleSpot[] = [
  ...cafeTableSpots(),
  ...[-1.8, -0.9, 0, 0.9, 1.8].map((dx, i): IdleSpot => ({
    id: `cafe-stool-${i}`,
    activity: 'coffee',
    x: CAFE_ISLAND.x + dx,
    z: CAFE_ISLAND.z + 0.74,
    facing: Math.PI,
    hipY: 0.86,
    approach: { x: CAFE_ISLAND.x + dx, z: CAFE_ISLAND.z + 1.35 },
  })),
  ...CAFE_BANQUETTE_TABLES.map(({ x, z }, i): IdleSpot => ({
    id: `cafe-window-${i}`,
    activity: i === 1 ? 'phone' : 'coffee',
    x,
    z: z - 0.62,
    facing: 0,
    hipY: CHAIR_HIP,
    approach: { x, z: z - 1.25 },
  })),
  { id: 'cafe-barista', activity: 'barista', x: 10.95, z: 1.24, facing: 0 },
  { id: 'vending', activity: 'snack', x: VENDING_MACHINE.x, z: VENDING_MACHINE.z + 0.82, facing: Math.PI },
  { id: 'dispenser', activity: 'water', x: WATER_DISPENSER.x + 0.1, z: WATER_DISPENSER.z + 0.85, facing: Math.PI },
  ...readingSpots(),
  {
    id: 'library-armchair',
    activity: 'read',
    x: LIBRARY_ARMCHAIR.x,
    z: LIBRARY_ARMCHAIR.z,
    facing: LIBRARY_ARMCHAIR.rotationY,
    hipY: SOFA_HIP,
    approach: { x: LIBRARY_ARMCHAIR.x - 0.85, z: LIBRARY_ARMCHAIR.z - 0.5 },
  },
  { id: 'library-shelf-a', activity: 'browse', x: -0.61, z: -10.2, facing: Math.PI },
  { id: 'library-shelf-b', activity: 'browse', x: 1.59, z: -10.2, facing: Math.PI },
  { id: 'library-shelf-c', activity: 'browse', x: 3.79, z: -10.2, facing: Math.PI },
  ...sofaSpots('waiting-sofa-a', WAITING_SOFAS[0]!, WAITING_SOFAS[0]!.rotationY, 'relax'),
  ...sofaSpots('waiting-sofa-b', WAITING_SOFAS[1]!, WAITING_SOFAS[1]!.rotationY, 'read'),
  ...WAITING_ARMCHAIRS.map(({ x, z }, i): IdleSpot => ({
    id: `waiting-armchair-${i}`,
    activity: i ? 'phone' : 'read',
    x,
    z: z + 0.04,
    facing: 0,
    hipY: SOFA_HIP,
    approach: { x, z: z + 0.8 },
  })),
  ...sofaSpots('lounge-sofa', { x: LOUNGE_X, z: 5.9 }, 0, 'relax'),
  ...LOUNGE_BEANBAGS.map(({ x, z }, i): IdleSpot => ({
    id: `beanbag-${i}`,
    activity: 'beanbag',
    x,
    z: z - 0.08,
    facing: Math.PI,
    hipY: 0.4,
    approach: { x, z: z - 0.82 },
  })),
  ...HUDDLE_CHAIR_ANGLES.map((angle, i): IdleSpot => {
    const seat = { x: HUDDLE_TABLE.x + Math.sin(angle) * 0.78, z: HUDDLE_TABLE.z + Math.cos(angle) * 0.78 }
    return {
      id: `huddle-${i}`,
      activity: i % 2 ? 'chat' : 'coffee',
      ...seat,
      facing: angle + Math.PI,
      hipY: CHAIR_HIP - 0.01,
      approach: outside(HUDDLE_TABLE, seat, 0.95),
    }
  }),
  { id: 'whiteboard', activity: 'sketch', x: HUDDLE_TABLE.x + 0.1, z: 6.68, facing: Math.PI },
  ...WINDOW_BENCHES.map(({ x, z }, i): IdleSpot => ({
    id: `bench-${i}`,
    activity: 'phone',
    x: x + 0.35,
    z,
    facing: Math.PI,
    hipY: 0.53,
    approach: { x: x + 0.35, z: z - 0.7 },
  })),
  { id: 'window-south', activity: 'window', x: -7.4, z: 10.75, facing: 0 },
  { id: 'window-west', activity: 'window', x: -15.75, z: -4.1, facing: -Math.PI / 2 },
  { id: 'window-south-east', activity: 'window', x: 6.4, z: 9.6, facing: 0 },
  { id: 'tennis-w', activity: 'tennis', pair: 'tennis', x: TABLE_TENNIS.x - 1.85, z: TABLE_TENNIS.z, facing: Math.PI / 2 },
  { id: 'tennis-e', activity: 'tennis', pair: 'tennis', x: TABLE_TENNIS.x + 1.85, z: TABLE_TENNIS.z, facing: -Math.PI / 2 },
  { id: 'chat-corridor-w', activity: 'chat', pair: 'chat-corridor', x: -4.1, z: -3.4, facing: Math.PI / 2 },
  { id: 'chat-corridor-e', activity: 'chat', pair: 'chat-corridor', x: -3.1, z: -3.4, facing: -Math.PI / 2 },
  { id: 'chat-aisle-w', activity: 'chat', pair: 'chat-aisle', x: 1, z: 3.3, facing: Math.PI / 2 },
  { id: 'chat-aisle-e', activity: 'chat', pair: 'chat-aisle', x: 2, z: 3.3, facing: -Math.PI / 2 },
  { id: 'chat-lobby-w', activity: 'chat', pair: 'chat-lobby', x: 7.1, z: -6.4, facing: Math.PI / 2 },
  { id: 'chat-lobby-e', activity: 'chat', pair: 'chat-lobby', x: 8.1, z: -6.4, facing: -Math.PI / 2 },
]
