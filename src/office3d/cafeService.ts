import { IDLE_SPOTS, type IdleSpot } from '../data/idleSpots'
import { BARISTA_AISLE, CAFE_BANQUETTE_TABLES, CAFE_ISLAND, CAFE_TABLES, OBSTACLE_BOXES, type Point2D } from '../data/officeLayout'

/** clean -> used while a guest sits there -> dirty until the barista has cleared the place */
export type PlaceState = 'clean' | 'used' | 'dirty'

export interface CafeSeat {
  spot: IdleSpot
  /** Where the cup stands */
  cup: Point2D & { y: number }
  /** Where the barista stands to clear the place; at the bar that is behind the counter */
  tend: Point2D & { facing: number }
  atBar: boolean
}

function toCafeSeat(spot: IdleSpot): CafeSeat {
  const atBar = spot.id.startsWith('cafe-stool')
  const reach = atBar ? 0.58 : 0.42
  const cup = { x: spot.x + Math.sin(spot.facing) * reach, z: spot.z + Math.cos(spot.facing) * reach, y: atBar ? 1.06 : 0.745 }
  if (atBar) return { spot, cup, atBar, tend: { x: spot.x, z: BARISTA_AISLE.standZ, facing: 0 } }
  const table = [...CAFE_TABLES, ...CAFE_BANQUETTE_TABLES].reduce((a, b) =>
    Math.hypot(b.x - spot.x, b.z - spot.z) < Math.hypot(a.x - spot.x, a.z - spot.z) ? b : a,
  )
  // The open floor around the table that is closest to the cup
  let tend: Point2D = spot.approach!
  let best = Infinity
  for (let turn = 0; turn < 48; turn += 1) {
    for (const distance of [0.82, 0.92, 1.02]) {
      const angle = (turn / 48) * Math.PI * 2
      const p = { x: table.x + Math.sin(angle) * distance, z: table.z + Math.cos(angle) * distance }
      const score = Math.hypot(p.x - cup.x, p.z - cup.z)
      const open = OBSTACLE_BOXES.every((o) => p.x < o.minX - 0.34 || p.x > o.maxX + 0.34 || p.z < o.minZ - 0.34 || p.z > o.maxZ + 0.34)
      if (open && score < best) {
        tend = p
        best = score
      }
    }
  }
  return { spot, cup, atBar, tend: { ...tend, facing: Math.atan2(cup.x - tend.x, cup.z - tend.z) } }
}

export const CAFE_SEATS: readonly CafeSeat[] = IDLE_SPOTS.filter((s) => s.id.startsWith('cafe-')).map(toCafeSeat)
export const TILL_X = CAFE_ISLAND.x + 1.8

const SELF_SERVICE_SECONDS = 6

/**
 * What guests and barista share: the queue at the till, the order being made, and the state of every
 * place. Guests order first, then take a free place; it is used again only after it has been cleared.
 */
export class CafeService {
  /** Guests in line; the first one is at the till */
  readonly queue: string[] = []
  order: 'none' | 'waiting' | 'making' | 'ready' = 'none'
  /** Without a barista on duty guests help themselves and tidy up */
  staffed = false
  private readonly places = new Map<string, PlaceState>()
  private waited = 0

  place(spotId: string): PlaceState {
    return this.places.get(spotId) ?? 'clean'
  }

  join(agentId: string): void {
    if (!this.queue.includes(agentId)) this.queue.push(agentId)
  }

  /** The guest got the coffee or went away. */
  leaveQueue(agentId: string): void {
    const index = this.queue.indexOf(agentId)
    if (index === -1) return
    this.queue.splice(index, 1)
    if (index === 0) this.order = 'none'
  }

  /** Called while the first guest stands at the till. True once the coffee is ready. */
  waitForOrder(dt: number): boolean {
    if (this.order === 'none') {
      this.order = 'waiting'
      this.waited = 0
    }
    this.waited += dt
    if (!this.staffed && this.waited > SELF_SERVICE_SECONDS) this.order = 'ready'
    return this.order === 'ready'
  }

  sitDown(spotId: string): void {
    this.places.set(spotId, 'used')
  }

  getUp(spotId: string): void {
    if (this.place(spotId) === 'used') this.places.set(spotId, this.staffed ? 'dirty' : 'clean')
  }

  clear(spotId: string): void {
    this.places.set(spotId, 'clean')
  }

  dirtySeats(): CafeSeat[] {
    return CAFE_SEATS.filter(({ spot }) => this.place(spot.id) === 'dirty')
  }
}
