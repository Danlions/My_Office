import {
  CAFE_STOOLS,
  CAFE_TABLE_CHAIRS,
  CAFE_WINDOW_CHAIRS,
  HUDDLE_CHAIRS,
  LIBRARY_ARMCHAIR,
  LIBRARY_CHAIRS,
  LIBRARY_SOFA,
  LOUNGE_BEANBAGS,
  LOUNGE_X,
  MEETING_SEATS,
  OBSTACLE_BOXES,
  TABLE_TENNIS,
  VENDING_MACHINE,
  WAITING_ARMCHAIRS,
  WAITING_SOFAS,
  WATER_DISPENSER,
  WHITEBOARD,
  WINDOW_BENCHES,
  chairPull,
  type ChairSpec,
  type Point2D,
  type Rect2D,
} from './officeLayout'

/** What an agent does while there is no task. Drives the pose, the hand prop, and the name tag. */
export type IdleActivity =
  | 'rest'
  | 'stretch'
  | 'phone'
  | 'coffee'
  | 'order'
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
  | 'lift'
  | 'sleep'
  | 'shop'
  | 'pay'
  | 'eat'
  | 'tv'
  | 'toilet'
  | 'wash'

export const IDLE_ACTIVITY_LABELS: Record<IdleActivity, { id: string; en: string }> = {
  rest: { id: 'Istirahat di meja', en: 'Resting at desk' },
  stretch: { id: 'Peregangan', en: 'Stretching' },
  phone: { id: 'Main HP', en: 'On the phone' },
  coffee: { id: 'Ngopi', en: 'Having coffee' },
  order: { id: 'Memesan kopi', en: 'Ordering coffee' },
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
  lift: { id: 'Naik lift', en: 'Taking the lift' },
  sleep: { id: 'Tidur', en: 'Sleeping' },
  shop: { id: 'Belanja', en: 'Shopping' },
  pay: { id: 'Bayar di kasir', en: 'Paying' },
  eat: { id: 'Makan camilan', en: 'Having a bite' },
  tv: { id: 'Nonton TV', en: 'Watching TV' },
  toilet: { id: 'Di toilet', en: 'In the toilet' },
  wash: { id: 'Cuci tangan', en: 'Washing hands' },
}

export interface IdleSpot extends Point2D {
  id: string
  activity: IdleActivity
  facing: number
  /** Hip height of a seated agent; absent when the agent stands. */
  hipY?: number
  /** Open-floor point next to a seat that lies inside a furniture footprint. */
  approach?: Point2D
  /** How far the chair slides back for sitting down; absent for fixed seats such as sofas */
  pull?: number
  /** Spots sharing a pair id are only used by two agents together. */
  pair?: string
  /** Only these agents use the spot, such as the owner of a bed */
  only?: readonly string[]
  /** Walks up to the seat facing it and turns round there, as in a toilet cubicle */
  forwards?: boolean
}

function isOpenFloor({ x, z }: Point2D, obstacles: readonly Rect2D[]): boolean {
  return obstacles.every((r) => x < r.minX - 0.34 || x > r.maxX + 0.34 || z < r.minZ - 0.34 || z > r.maxZ + 0.34)
}

/**
 * Open floor next to a chair at a table: beside it when there is room, otherwise diagonally behind it,
 * clear of the chair when it slides back.
 */
function besideChair({ x, z, facing }: ChairSpec, obstacles: readonly Rect2D[]): Point2D {
  for (const turn of [Math.PI / 2, -Math.PI / 2, 2, -2, 2.3, -2.3, 2.5, -2.5]) {
    for (const distance of [0.76, 0.84, 0.92, 1, 1.1]) {
      const point = { x: x + Math.sin(facing + turn) * distance, z: z + Math.cos(facing + turn) * distance }
      if (isOpenFloor(point, obstacles)) return point
    }
  }
  return { x: x - Math.sin(facing) * 0.8, z: z - Math.cos(facing) * 0.8 }
}

const CHAIR_HIP = 0.555
const SOFA_HIP = 0.53

export function chairSpot(id: string, chair: ChairSpec, activity: IdleActivity, hipY = CHAIR_HIP, pair?: string, obstacles: readonly Rect2D[] = OBSTACLE_BOXES): IdleSpot {
  return { id, activity, ...chair, hipY, approach: besideChair(chair, obstacles), pull: chairPull(chair, obstacles), ...(pair ? { pair } : {}) }
}

/** Three seats on a sofa whose front points along `rotationY`. */
export function sofaSpots(id: string, sofa: Point2D, rotationY: number, activity: IdleActivity): IdleSpot[] {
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

export const IDLE_SPOTS: readonly IdleSpot[] = [
  ...CAFE_TABLE_CHAIRS.map((chair, i) => chairSpot(`cafe-table-${i}`, chair, 'coffee')),
  ...CAFE_STOOLS.map((stool, i) => chairSpot(`cafe-stool-${i}`, { ...stool, facing: Math.PI }, 'coffee', 0.86)),
  ...CAFE_WINDOW_CHAIRS.map((chair, i) => chairSpot(`cafe-window-${i}`, chair, i === 1 ? 'phone' : 'coffee')),
  { id: 'vending', activity: 'snack', x: VENDING_MACHINE.x, z: VENDING_MACHINE.z + 0.82, facing: Math.PI },
  { id: 'dispenser', activity: 'water', x: WATER_DISPENSER.x + 0.1, z: WATER_DISPENSER.z + 0.85, facing: Math.PI },
  ...LIBRARY_CHAIRS.map((chair, i) => chairSpot(`library-table-${i}`, chair, 'read', 0.545)),
  ...sofaSpots('library-sofa', LIBRARY_SOFA, LIBRARY_SOFA.rotationY, 'read'),
  {
    id: 'library-armchair',
    activity: 'read',
    x: LIBRARY_ARMCHAIR.x,
    z: LIBRARY_ARMCHAIR.z,
    facing: LIBRARY_ARMCHAIR.rotationY,
    hipY: SOFA_HIP,
    approach: { x: LIBRARY_ARMCHAIR.x, z: LIBRARY_ARMCHAIR.z + 0.78 },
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
  ...HUDDLE_CHAIRS.map((chair, i) => chairSpot(`huddle-${i}`, chair, i % 2 ? 'chat' : 'coffee', CHAIR_HIP - 0.01)),
  // A quick talk across the meeting table
  chairSpot('meeting-north', MEETING_SEATS[2]!, 'chat', CHAIR_HIP, 'meeting'),
  chairSpot('meeting-south', MEETING_SEATS[8]!, 'chat', CHAIR_HIP, 'meeting'),
  { id: 'whiteboard', activity: 'sketch', x: WHITEBOARD.x - 0.45, z: WHITEBOARD.z + 0.66, facing: Math.PI },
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
  { id: 'window-south-east', activity: 'window', x: 1.2, z: 10.7, facing: 0 },
  { id: 'tennis-w', activity: 'tennis', pair: 'tennis', x: TABLE_TENNIS.x - 1.85, z: TABLE_TENNIS.z, facing: Math.PI / 2 },
  { id: 'tennis-e', activity: 'tennis', pair: 'tennis', x: TABLE_TENNIS.x + 1.85, z: TABLE_TENNIS.z, facing: -Math.PI / 2 },
  { id: 'chat-corridor-w', activity: 'chat', pair: 'chat-corridor', x: -4.1, z: -3.4, facing: Math.PI / 2 },
  { id: 'chat-corridor-e', activity: 'chat', pair: 'chat-corridor', x: -3.1, z: -3.4, facing: -Math.PI / 2 },
  { id: 'chat-aisle-w', activity: 'chat', pair: 'chat-aisle', x: 1, z: 3.3, facing: Math.PI / 2 },
  { id: 'chat-aisle-e', activity: 'chat', pair: 'chat-aisle', x: 2, z: 3.3, facing: -Math.PI / 2 },
  { id: 'chat-server-w', activity: 'chat', pair: 'chat-server', x: 8.8, z: -1.85, facing: Math.PI / 2 },
  { id: 'chat-server-e', activity: 'chat', pair: 'chat-server', x: 9.8, z: -1.85, facing: -Math.PI / 2 },
]
