import { FLOOR_HEIGHT, LIFT_CAB, LIFT_X, MIN_AGENT_SEPARATION, UPPER_OFFSET, floorOf, type FloorIndex, type Point2D } from '../data/officeLayout'
import { LIFT_WAITING_SPOTS, liftFront } from '../data/upperFloor'
import type { ManagedAgentNavState } from './agentNavigation'

/**
 * Somebody on the way to the other floor. `walking` to a waiting place and `waiting` there, `called` to the open
 * doors, then `boarding`, `riding`, and `leaving` inside the cab, where the lift moves them.
 */
export interface LiftTrip {
  phase: 'walking' | 'waiting' | 'called' | 'boarding' | 'riding' | 'leaving'
  /** Where to stand on the floor: the waiting place, or the point in front of the doors once called */
  spot: Point2D
  /** Index of the waiting place; -1 while all are taken and the agent stays where it is */
  place: number
  car: number
  /** Standing place inside the cab */
  slot: number
  /** Seconds in the current phase */
  time: number
  /** Order of arrival */
  ticket: number
}

export interface LiftCar {
  readonly index: number
  phase: 'idle' | 'opening' | 'open' | 'closing' | 'moving'
  floor: FloorIndex
  /** Height of the cab: 0 = office, 1 = dormitory */
  level: number
  /** 0 = closed, 1 = open */
  door: number
  progress: number
  hold: number
  slots: (string | null)[]
  /** Agent on the way in through the doors */
  called: string | null
}

const DOOR_SECONDS = 0.85
const RIDE_SECONDS = 3.6
const HOLD_SECONDS = 1.1
const CALL_TIMEOUT = 9
const WALK = 1.15
const DOOR_LINE = LIFT_CAB.z + LIFT_CAB.depth / 2 + 0.05
/** Places in the cab, filled from the back and emptied from the front */
const SLOTS: readonly Point2D[] = [
  { x: -0.42, z: LIFT_CAB.z - 0.4 },
  { x: 0.42, z: LIFT_CAB.z - 0.4 },
  { x: -0.42, z: LIFT_CAB.z + 0.36 },
  { x: 0.42, z: LIFT_CAB.z + 0.36 },
]

interface LiftHost {
  agent(id: string): ManagedAgentNavState
  /** Walks to `trip.spot` on the current floor */
  walk(agent: ManagedAgentNavState): void
  /** The agent has stepped out and is on its own feet again */
  arrive(agent: ManagedAgentNavState): void
}

const offFloor = (trip: LiftTrip): boolean => trip.phase === 'boarding' || trip.phase === 'riding' || trip.phase === 'leaving'

/** Two lifts between the office and the dormitory. They come when somebody waits and leave when all are in. */
export class LiftService {
  readonly cars: LiftCar[] = LIFT_X.map((_, index) => ({
    index,
    phase: 'idle',
    floor: 0,
    level: 0,
    door: 0,
    progress: 0,
    hold: 0,
    slots: SLOTS.map(() => null),
    called: null,
  }))
  private readonly host: LiftHost
  private readonly places: [(string | null)[], (string | null)[]] = [LIFT_WAITING_SPOTS[0].map(() => null), LIFT_WAITING_SPOTS[1].map(() => null)]
  private tickets = 0

  constructor(host: LiftHost) {
    this.host = host
  }

  /** People waiting on a floor or on the way there. */
  queueLength(floor: FloorIndex): number {
    return this.places[floor].filter(Boolean).length
  }

  /** Reserves a waiting place on the agent's floor. */
  request(agent: ManagedAgentNavState): void {
    this.tickets += 1
    agent.lift = { phase: 'walking', spot: { x: agent.x, z: agent.z }, place: -1, car: -1, slot: -1, time: 0, ticket: this.tickets }
    this.claim(agent, agent.lift)
    this.host.walk(agent)
  }

  /** The agent does not need the lift any more. Only before it has stepped in. */
  cancel(agent: ManagedAgentNavState): void {
    const trip = agent.lift
    if (!trip || offFloor(trip)) return
    this.release(agent.id)
    for (const car of this.cars) if (car.called === agent.id) this.uncall(car)
    agent.lift = null
  }

  inCab(agent: ManagedAgentNavState): boolean {
    return agent.lift !== null && offFloor(agent.lift)
  }

  reset(agents: Iterable<ManagedAgentNavState>): void {
    for (const agent of agents) agent.lift = null
    for (const floor of this.places) floor.fill(null)
    for (const car of this.cars) {
      car.slots.fill(null)
      car.called = null
      if (car.phase === 'moving') car.level = car.floor
      car.phase = 'idle'
      car.door = 0
    }
  }

  /** Called when an agent has no way left to walk. */
  reached(agent: ManagedAgentNavState): void {
    const trip = agent.lift!
    if (trip.phase === 'walking' && trip.place >= 0) {
      trip.phase = 'waiting'
      trip.time = 0
    } else if (trip.phase === 'called' && Math.hypot(agent.x - trip.spot.x, agent.z - trip.spot.z) < 0.2) {
      const car = this.cars[trip.car]!
      trip.slot = car.slots.indexOf(null)
      car.slots[trip.slot] = agent.id
      trip.phase = 'boarding'
      trip.time = 0
      agent.dock = 'docked'
      agent.vx = 0
      agent.vz = 0
      this.release(agent.id)
    }
  }

  step(dt: number, agents: readonly ManagedAgentNavState[]): void {
    for (const agent of agents) {
      const trip = agent.lift
      if (!trip) continue
      trip.time += dt
      if (trip.phase === 'walking' && trip.place < 0 && trip.time > 1) {
        trip.time = 0
        if (this.claim(agent, trip)) this.host.walk(agent)
      }
    }
    for (const car of this.cars) this.stepCar(car, dt, agents)
  }

  /** Moves somebody who is inside the cab or stepping through its doors. */
  move(agent: ManagedAgentNavState, dt: number): void {
    const trip = agent.lift!
    const car = this.cars[trip.car]!
    const middle = liftFront(trip.car, car.floor).x
    const slot = SLOTS[trip.slot]!
    const place = { x: middle + slot.x, z: slot.z }
    agent.walking = false
    agent.arrived = false
    agent.seated = false
    if (trip.phase === 'boarding') {
      const inside = agent.z < DOOR_LINE - 0.25
      if (this.go(agent, inside ? place : { x: middle, z: DOOR_LINE - 0.3 }, dt) && inside) {
        trip.phase = 'riding'
        trip.time = 0
      }
    } else if (trip.phase === 'riding') {
      agent.x = place.x
      agent.z = place.z
      this.turn(agent, 0, dt)
    } else {
      const front = liftFront(trip.car, car.floor)
      const lined = Math.abs(agent.x - middle) < 0.05 || agent.z > DOOR_LINE
      if (this.go(agent, lined ? front : { x: middle, z: Math.max(agent.z, DOOR_LINE - 0.35) }, dt) && lined) {
        car.slots[trip.slot] = null
        agent.lift = null
        agent.dock = 'none'
        this.host.arrive(agent)
      }
    }
  }

  private claim(agent: ManagedAgentNavState, trip: LiftTrip): boolean {
    const floor = floorOf(agent.x)
    const spots = LIFT_WAITING_SPOTS[floor]
    const place = this.places[floor].indexOf(null)
    if (place < 0) return false
    this.places[floor][place] = agent.id
    trip.place = place
    trip.spot = spots[place]!
    return true
  }

  private release(id: string): void {
    for (const floor of this.places) {
      const place = floor.indexOf(id)
      if (place >= 0) floor[place] = null
    }
  }

  private uncall(car: LiftCar): void {
    car.called = null
    car.hold = HOLD_SECONDS
  }

  private waitingOn(floor: FloorIndex, agents: readonly ManagedAgentNavState[]): ManagedAgentNavState[] {
    return agents.filter((a) => a.lift?.phase === 'waiting' && floorOf(a.x) === floor).sort((a, b) => a.lift!.ticket - b.lift!.ticket)
  }

  private destination(agent: ManagedAgentNavState): FloorIndex {
    return floorOf((agent.target.approach ?? agent.target).x)
  }

  private riders(car: LiftCar): ManagedAgentNavState[] {
    return car.slots.filter((id): id is string => id !== null).map((id) => this.host.agent(id))
  }

  private stepCar(car: LiftCar, dt: number, agents: readonly ManagedAgentNavState[]): void {
    switch (car.phase) {
      case 'idle': {
        const other = (1 - car.floor) as FloorIndex
        const riders = this.riders(car)
        const here = this.waitingOn(car.floor, agents)
        const there = this.waitingOn(other, agents)
        const served = (floor: FloorIndex) =>
          this.cars.filter((c) => c !== car && (c.phase === 'moving' ? c.progress < 1 && 1 - c.floor === floor : c.floor === floor && c.phase !== 'idle')).length * SLOTS.length
        if (riders.some((r) => this.destination(r) === car.floor)) car.phase = 'opening'
        else if (riders.length > 0) this.depart(car)
        else if (here.length > served(car.floor)) car.phase = 'opening'
        else if (there.length > served(other) && !this.cars.some((c) => c !== car && c.phase === 'idle' && c.floor === other)) this.depart(car)
        return
      }
      case 'opening':
        car.door = Math.min(1, car.door + dt / DOOR_SECONDS)
        if (car.door === 1) {
          car.phase = 'open'
          car.hold = HOLD_SECONDS
        }
        return
      case 'open':
        this.exchange(car, dt, agents)
        return
      case 'closing':
        car.door = Math.max(0, car.door - dt / DOOR_SECONDS)
        if (car.door === 0) car.phase = 'idle'
        return
      case 'moving': {
        const from = car.floor
        const to = (1 - from) as FloorIndex
        car.progress = Math.min(1, car.progress + dt / RIDE_SECONDS)
        const t = car.progress
        const eased = t * t * t * (t * (t * 6 - 15) + 10)
        car.level = from + (to - from) * eased
        if (car.progress < 1) return
        car.floor = to
        car.level = to
        for (const rider of this.riders(car)) rider.x += (to - from) * UPPER_OFFSET
        car.phase = 'idle'
      }
    }
  }

  private depart(car: LiftCar): void {
    car.phase = 'moving'
    car.progress = 0
  }

  /** Doors open: first everybody gets out, then the ones who wait get in, one after the other. */
  private exchange(car: LiftCar, dt: number, agents: readonly ManagedAgentNavState[]): void {
    const front = liftFront(car.index, car.floor)
    const riders = this.riders(car)
    const leaving = riders.find((r) => r.lift!.phase === 'leaving')
    if (leaving) {
      car.hold = HOLD_SECONDS
      return
    }
    const inTheWay = agents.some((a) => a.dock === 'none' && a.id !== car.called && Math.hypot(a.x - front.x, a.z - front.z) < MIN_AGENT_SEPARATION + 0.05)

    if (car.called) {
      const guest = this.host.agent(car.called)
      const trip = guest.lift
      if (!trip || trip.car !== car.index) this.uncall(car)
      else if (trip.phase === 'called' && trip.time > CALL_TIMEOUT) {
        // Blocked on the way to the doors: wait for the next one
        trip.phase = 'walking'
        trip.car = -1
        this.tickets += 1
        trip.ticket = this.tickets
        trip.place = -1
        this.release(guest.id)
        this.claim(guest, trip)
        this.host.walk(guest)
        this.uncall(car)
      } else if (trip.phase !== 'called' && guest.z < DOOR_LINE - 0.3) this.uncall(car)
      return
    }

    const next = riders.filter((r) => r.lift!.phase === 'riding' && this.destination(r) === car.floor).sort((a, b) => b.z - a.z)[0]
    if (next) {
      if (inTheWay && car.hold > -3) {
        car.hold -= dt
        return
      }
      next.lift!.phase = 'leaving'
      next.lift!.time = 0
      car.hold = HOLD_SECONDS
      return
    }

    const [guest] = this.waitingOn(car.floor, agents)
    if (guest && car.slots.includes(null) && !inTheWay) {
      const trip = guest.lift!
      trip.phase = 'called'
      trip.car = car.index
      trip.spot = front
      trip.time = 0
      car.called = guest.id
      this.host.walk(guest)
      return
    }
    car.hold -= dt
    if (car.hold <= 0 && riders.every((r) => r.lift!.phase === 'riding')) car.phase = 'closing'
  }

  private go(agent: ManagedAgentNavState, goal: Point2D, dt: number): boolean {
    const dx = goal.x - agent.x
    const dz = goal.z - agent.z
    const dist = Math.hypot(dx, dz)
    if (dist < 0.004) return true
    const turned = this.turn(agent, Math.atan2(dx, dz), dt)
    const move = Math.min(dist, WALK * dt * (turned > 1.2 ? 0.25 : 1))
    agent.x += (dx / dist) * move
    agent.z += (dz / dist) * move
    agent.walking = true
    return dist - move < 0.004
  }

  private turn(agent: ManagedAgentNavState, heading: number, dt: number): number {
    const diff = Math.atan2(Math.sin(heading - agent.facing), Math.cos(heading - agent.facing))
    const limit = 5.2 * dt
    agent.facing += Math.max(-limit, Math.min(limit, diff * Math.min(1, dt * 9)))
    return Math.abs(diff)
  }

  /** Height of the floor under somebody's feet, in metres above the office. */
  heightOf(agent: ManagedAgentNavState): number {
    const trip = agent.lift
    return (trip && offFloor(trip) ? this.cars[trip.car]!.level : floorOf(agent.x)) * FLOOR_HEIGHT
  }
}
