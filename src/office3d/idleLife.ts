import { IDLE_SPOTS, type IdleActivity, type IdleSpot } from '../data/idleSpots'
import { CAFE_QUEUE, UPPER_OFFSET, floorOf, type FloorIndex } from '../data/officeLayout'
import { LIFT_WAITING_SPOTS, MARKET_QUEUE_SPOTS, UPPER_SPOTS } from '../data/upperFloor'
import type { AgentStatus } from '../domain/types'
import type { CharacterPoseTarget, ManagedAgentNavState } from './agentNavigation'
import type { CafeService } from './cafeService'
import type { MarketService } from './marketService'

/** The part of the navigation system that free time needs. */
export interface IdleWalker {
  getAllAgents(): readonly ManagedAgentNavState[]
  /** Strolls to `target`; it stays the agent's own choice until a status change overrides it. */
  stroll(agentId: string, target: CharacterPoseTarget, activity: IdleActivity | null): void
  deskTarget(agentId: string): CharacterPoseTarget
}

interface FreeTime {
  /** `queue`: in line at the cafe, with a place at a table already in mind; `till`: in line at the minimarket */
  phase: 'desk' | 'queue' | 'till' | 'going' | 'doing'
  /** Seconds left in the current phase. */
  timer: number
  spot: IdleSpot | null
  partnerId: string | null
  /** Position in the queue (cafe or minimarket) the agent is walking to or standing at */
  queueSlot: number
  /** Seconds spent getting to the place in the queue */
  delayed: number
}

const DESK_ACTIVITIES: readonly IdleActivity[] = ['rest', 'phone', 'stretch', 'rest', 'coffee']
/** Somebody always stays around the desks, so the office never looks abandoned. */
const MAX_AWAY_SHARE = 0.7
const GIVE_UP_SECONDS = 45
/** Waiting for the lift takes a while */
const GIVE_UP_LIFT_SECONDS = 150
/** At most this many spend their free time upstairs, so the lift is not overrun when work comes in */
const MAX_UPSTAIRS = 5
const UPSTAIRS_CHANCE = 0.4
const ALL_SPOTS: readonly IdleSpot[] = [...IDLE_SPOTS, ...UPPER_SPOTS]

/** Relative popularity, so a coffee is more common than a match of table tennis. */
const WEIGHTS: Record<IdleActivity, number> = {
  rest: 0,
  stretch: 0,
  phone: 0.7,
  coffee: 1.8,
  order: 0,
  barista: 1.6,
  snack: 1.6,
  read: 1,
  browse: 1.3,
  relax: 1,
  beanbag: 0.9,
  chat: 1.5,
  sketch: 1.6,
  window: 1.1,
  water: 1.8,
  tennis: 2.6,
  lift: 0,
  sleep: 6,
  shop: 1.5,
  pay: 0,
  eat: 0.5,
  tv: 1.4,
  toilet: 0.8,
  wash: 0,
}

const SECONDS: Partial<Record<IdleActivity, readonly [number, number]>> = {
  barista: [9, 15],
  snack: [6, 10],
  water: [7, 11],
  browse: [9, 18],
  window: [10, 20],
  chat: [14, 28],
  tennis: [22, 38],
  sleep: [45, 90],
  shop: [7, 13],
  eat: [20, 32],
  tv: [28, 55],
  toilet: [12, 20],
  wash: [5, 7],
}

/** Standby, finished, and waiting agents stay at their desks; only idle ones wander. */
function isFree(status: AgentStatus): boolean {
  return status === 'off'
}

function isCafeSeat(spot: IdleSpot): boolean {
  return spot.id.startsWith('cafe-')
}

/**
 * Gives agents without a task an ordinary office day: a while at the desk, then coffee, a book,
 * a chat, a match of table tennis, or a trip to the dormitory upstairs. Each spot holds one agent; pair spots are taken by two.
 */
export class IdleLife {
  private readonly people = new Map<string, FreeTime>()
  private readonly taken = new Map<string, string>()
  private readonly walker: IdleWalker
  private readonly cafe: CafeService
  private readonly market: MarketService
  private seed: number

  constructor(walker: IdleWalker, cafe: CafeService, market: MarketService, seed = 20261223) {
    this.walker = walker
    this.cafe = cafe
    this.market = market
    this.seed = seed
    walker.getAllAgents().forEach((agent, i) => {
      this.people.set(agent.id, { phase: 'desk', timer: 0.6 + i * 0.9 + this.random() * 3, spot: null, partnerId: null, queueSlot: -1, delayed: 0 })
      agent.activity = DESK_ACTIVITIES[i % DESK_ACTIVITIES.length]!
    })
  }

  /** A task arrived or ended: drop the current plan. The navigation system moves the agent. */
  interrupt(agentId: string, restSeconds = 5 + this.random() * 6): void {
    const me = this.people.get(agentId)
    if (!me) return
    const partner = me.partnerId ? this.people.get(me.partnerId) : undefined
    if (partner) {
      partner.partnerId = null
      partner.timer = Math.min(partner.timer, 2)
    }
    this.leaveSpot(agentId, me)
    me.phase = 'desk'
    me.timer = restSeconds
  }

  step(dt: number): void {
    const agents = this.walker.getAllAgents()
    for (const agent of agents) {
      const me = this.people.get(agent.id)!
      if (!isFree(agent.status)) continue

      if (me.phase === 'queue') {
        this.stepQueue(agent, me, dt)
        continue
      }
      if (me.phase === 'till') {
        this.stepTill(agent, me, dt)
        continue
      }

      if (me.phase === 'going') {
        me.timer -= dt
        if (agent.arrived) {
          me.phase = 'doing'
          me.timer = me.spot ? this.duration(me.spot.activity) : 10 + this.random() * 18
          if (!me.spot) me.phase = 'desk'
          else if (isCafeSeat(me.spot)) this.cafe.sitDown(me.spot.id)
        } else if (me.timer <= 0) {
          this.goToDesk(agent.id, me)
        }
        continue
      }

      // Pairs start and finish together
      if (me.partnerId) {
        const partner = this.people.get(me.partnerId)!
        if (partner.phase === 'going') continue
        if (me.phase === 'doing') me.timer = Math.min(me.timer, partner.timer + 0.01)
      }

      if (!agent.arrived) continue
      me.timer -= dt
      if (me.timer > 0) continue

      if (me.phase === 'doing' && this.followUp(agent, me)) continue
      // Nobody takes the lift for a single errand
      if (me.phase === 'doing' && this.random() < (floorOf(agent.x) ? 0.28 : 0.5)) {
        this.goToDesk(agent.id, me)
      } else if (!this.startActivity(agent.id, me, agents)) {
        if (me.phase === 'doing') this.goToDesk(agent.id, me)
        else this.idleAtDesk(agent, me)
      }
    }
  }

  private random(): number {
    this.seed = (this.seed * 16807) % 2147483647
    return this.seed / 2147483647
  }

  private duration(activity: IdleActivity): number {
    const [min, max] = SECONDS[activity] ?? [18, 40]
    return min + this.random() * (max - min)
  }

  private idleAtDesk(agent: ManagedAgentNavState, me: FreeTime): void {
    me.timer = 8 + this.random() * 14
    if (agent.seated) agent.activity = DESK_ACTIVITIES[Math.floor(this.random() * DESK_ACTIVITIES.length)]!
  }

  private leaveSpot(agentId: string, me: FreeTime): void {
    this.cafe.leaveQueue(agentId)
    this.market.leave(agentId)
    me.queueSlot = -1
    if (me.spot && isCafeSeat(me.spot)) this.cafe.getUp(me.spot.id)
    if (me.spot && this.taken.get(me.spot.id) === agentId) this.taken.delete(me.spot.id)
    me.spot = null
    me.partnerId = null
  }

  private goToDesk(agentId: string, me: FreeTime, carry?: 'bag'): void {
    this.leaveSpot(agentId, me)
    me.phase = 'going'
    const desk = this.walker.deskTarget(agentId)
    me.timer = this.patience(agentId, desk.x)
    const activity = DESK_ACTIVITIES[Math.floor(this.random() * DESK_ACTIVITIES.length)]!
    this.walker.stroll(agentId, { ...desk, carry }, activity)
  }

  private take(agentId: string, me: FreeTime, spot: IdleSpot, partnerId: string | null): void {
    this.leaveSpot(agentId, me)
    this.taken.set(spot.id, agentId)
    me.spot = spot
    me.partnerId = partnerId
    if (isCafeSeat(spot)) {
      // Order first, then sit down
      me.phase = 'queue'
      me.timer = 0
      this.cafe.join(agentId)
      return
    }
    this.goToSpot(agentId, me, spot)
  }

  private goToSpot(agentId: string, me: FreeTime, spot: IdleSpot, carry?: 'mug' | 'bag'): void {
    me.phase = 'going'
    me.timer = this.patience(agentId, spot.x)
    const { x, z, facing, hipY, approach, pull, forwards } = spot
    this.walker.stroll(agentId, { x, z, facing, seated: hipY !== undefined, hipY, approach, pull, forwards, carry }, spot.activity)
  }

  private patience(agentId: string, x: number): number {
    const agent = this.walker.getAllAgents().find((a) => a.id === agentId)!
    return floorOf(agent.x) === floorOf(x) ? GIVE_UP_SECONDS : GIVE_UP_LIFT_SECONDS
  }

  private freeSpot(agentId: string, x: number, activity: IdleActivity): IdleSpot | undefined {
    const options = UPPER_SPOTS.filter((s) => s.activity === activity && !this.taken.has(s.id) && (!s.only || s.only.includes(agentId)))
    return options.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]
  }

  /** What comes next without a second thought: wash your hands after the toilet, pay for what you took. */
  private followUp(agent: ManagedAgentNavState, me: FreeTime): boolean {
    if (me.spot?.activity === 'toilet') {
      const sink = this.freeSpot(agent.id, agent.x, 'wash')
      if (sink) this.take(agent.id, me, sink, null)
      return sink !== undefined
    }
    if (me.spot?.activity !== 'shop' || this.market.queue.length >= MARKET_QUEUE_SPOTS.length) return false
    this.leaveSpot(agent.id, me)
    me.phase = 'till'
    me.timer = 0
    this.market.join(agent.id)
    return true
  }

  /** Moves up in line, pays, and takes the snacks to the common room or back to the desk. */
  private stepTill(agent: ManagedAgentNavState, me: FreeTime, dt: number): void {
    me.timer -= dt
    const slot = this.market.queue.indexOf(agent.id)
    if (slot !== me.queueSlot) {
      if (me.queueSlot !== -1 && me.timer > 0) return
      me.queueSlot = slot
      this.walker.stroll(agent.id, { ...MARKET_QUEUE_SPOTS[slot]!, facing: Math.PI, seated: false }, 'pay')
      return
    }
    me.timer = Math.max(me.timer, 1.4)
    this.letPass(this.market.queue, slot, agent, me, dt)
    if (slot !== 0 || !agent.arrived || !this.market.waitForSale(dt)) return
    const seat = this.freeSpot(agent.id, UPPER_OFFSET, 'eat')
    if (!seat) return this.goToDesk(agent.id, me, 'bag')
    this.leaveSpot(agent.id, me)
    this.taken.set(seat.id, agent.id)
    me.spot = seat
    this.goToSpot(agent.id, me, seat, 'bag')
  }

  private isUpstairs(agent: ManagedAgentNavState): boolean {
    const spot = this.people.get(agent.id)!.spot
    return floorOf(agent.x) === 1 || (spot !== null && floorOf(spot.x) === 1)
  }

  /** Mostly the floor somebody is on; the other one now and then, while the lift is not too busy. */
  private pickFloor(agent: ManagedAgentNavState, agents: readonly ManagedAgentNavState[]): FloorIndex {
    const here = floorOf(agent.x)
    const change = this.random() < (here ? 0.15 : UPSTAIRS_CHANCE)
    if (!change) return here
    if (here) return 0
    const upstairs = agents.filter((a) => a.id !== agent.id && this.isUpstairs(a)).length
    const waiting = agents.filter((a) => a.lift && floorOf(a.x) === 0).length
    return upstairs < MAX_UPSTAIRS && waiting < LIFT_WAITING_SPOTS[0].length - 1 ? 1 : 0
  }

  /** Somebody who is slow to reach the place in line lets the next person go first, who may be standing in the way. */
  private letPass(queue: string[], slot: number, agent: ManagedAgentNavState, me: FreeTime, dt: number): void {
    me.delayed = agent.arrived ? 0 : me.delayed + dt
    const next = queue[slot + 1]
    if (me.delayed < 9 || !next || !this.walker.getAllAgents().some((a) => a.id === next && a.arrived)) return
    me.delayed = 0
    queue[slot] = next
    queue[slot + 1] = agent.id
  }

  /** Moves up in line, orders at the till, waits for the coffee, and takes it to the table. */
  private stepQueue(agent: ManagedAgentNavState, me: FreeTime, dt: number): void {
    me.timer -= dt
    const slot = this.cafe.queue.indexOf(agent.id)
    if (slot !== me.queueSlot) {
      // The one in front needs a moment to step away
      if (me.queueSlot !== -1 && me.timer > 0) return
      me.queueSlot = slot
      this.walker.stroll(agent.id, { ...CAFE_QUEUE[slot]!, facing: Math.PI, seated: false }, 'order')
      return
    }
    me.timer = Math.max(me.timer, 1.4)
    this.letPass(this.cafe.queue, slot, agent, me, dt)
    if (slot !== 0 || !agent.arrived || !this.cafe.waitForOrder(dt)) return
    this.cafe.leaveQueue(agent.id)
    me.queueSlot = -1
    this.goToSpot(agent.id, me, me.spot!, 'mug')
  }

  private startActivity(agentId: string, me: FreeTime, agents: readonly ManagedAgentNavState[]): boolean {
    const away = agents.filter((a) => this.people.get(a.id)!.spot).length
    const limit = Math.floor(agents.length * MAX_AWAY_SHARE)
    if (!me.spot && away >= limit) return false

    const self = agents.find((a) => a.id === agentId)!
    const floor = this.pickFloor(self, agents)
    const shoppers = this.market.queue.length + UPPER_SPOTS.filter((s) => s.activity === 'shop' && this.taken.has(s.id)).length
    const partner = agents.find((a) => {
      const other = this.people.get(a.id)!
      return a.id !== agentId && isFree(a.status) && a.arrived && other.phase === 'desk' && !other.spot && floorOf(a.x) === 0
    })
    const pairAllowed = partner !== undefined && away + 2 <= limit
    const options = ALL_SPOTS.filter((spot) => {
      if (floorOf(spot.x) !== floor || WEIGHTS[spot.activity] === 0) return false
      if (spot.only && !spot.only.includes(agentId)) return false
      if (spot.activity === 'shop' && shoppers >= MARKET_QUEUE_SPOTS.length) return false
      if (isCafeSeat(spot) && (this.cafe.place(spot.id) !== 'clean' || this.cafe.queue.length >= CAFE_QUEUE.length)) return false
      // The last guest may still be getting up
      if (agents.some((a) => a.id !== agentId && a.seat && Math.hypot(a.seat.x - spot.x, a.seat.z - spot.z) < 0.1)) return false
      if (this.taken.has(spot.id) || spot.activity === me.spot?.activity) return false
      if (!spot.pair) return true
      return pairAllowed && IDLE_SPOTS.every((s) => s.pair !== spot.pair || !this.taken.has(s.id))
    })
    if (options.length === 0) return false

    let pick = this.random() * options.reduce((sum, spot) => sum + WEIGHTS[spot.activity], 0)
    const spot = options.find((option) => (pick -= WEIGHTS[option.activity]) <= 0) ?? options[0]!
    const other = spot.pair ? IDLE_SPOTS.find((s) => s.pair === spot.pair && s.id !== spot.id) : undefined
    if (other && partner) {
      this.take(partner.id, this.people.get(partner.id)!, other, agentId)
      this.take(agentId, me, spot, partner.id)
    } else {
      this.take(agentId, me, spot, null)
    }
    return true
  }
}
