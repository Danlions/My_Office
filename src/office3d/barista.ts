import * as THREE from 'three'
import { BARISTA_AISLE, CAFE_GATE, CAFE_ISLAND, KITCHEN_COUNTER, type Point2D } from '../data/officeLayout'
import { AgentCharacter } from './agentCharacter'
import type { AgentNavigationSystem, ManagedAgentNavState } from './agentNavigation'
import { TILL_X, type CafeSeat } from './cafeService'
import type { IdlePose } from './idlePoses'
import { STANDING, solveArm, type Pose } from './pose'

type Task = 'brew' | 'serve' | 'wipe' | 'till' | 'rinse' | 'greet' | 'order' | 'clear' | 'gate'

interface Job extends Point2D {
  task: Task
  facing: number
  seconds: number
  /** Runs when the job is finished */
  done?: () => void
}

const BAR = { z: BARISTA_AISLE.standZ, facing: 0 } as const
const SINK = { z: KITCHEN_COUNTER.z + KITCHEN_COUNTER.depth / 2 + 0.36, facing: Math.PI } as const

/** The usual round while nobody is waiting: coffee machine, pastry case, sink, and till. */
const ROUTINE: readonly Job[] = [
  { task: 'brew', x: CAFE_ISLAND.x - 0.92, ...BAR, facing: -0.5, seconds: 9 },
  { task: 'wipe', x: CAFE_ISLAND.x - 0.2, ...BAR, seconds: 7 },
  { task: 'greet', x: CAFE_ISLAND.x + 0.55, ...BAR, seconds: 6 },
  { task: 'till', x: TILL_X, ...BAR, seconds: 7 },
  { task: 'rinse', x: 11.75, ...SINK, seconds: 8 },
]

const SPEED = 1.05
const ACCELERATION = 3

const CLEAR_SECONDS = 3.4

/**
 * The barista who runs the cafe: takes orders at the till, makes the coffee, and clears the places guests
 * have left, stepping out from behind the bar for the tables. Not one of the 13 agents, always on duty.
 */
export class CafeBarista {
  readonly character: AgentCharacter
  private readonly nav: AgentNavigationSystem
  private readonly motion: ManagedAgentNavState
  private queue: Job[] = []
  private routineIndex = 0
  private job: Job = ROUTINE[0]!
  private timer = ROUTINE[0]!.seconds
  private speed = 0
  /** Place being cleared outside the bar; null while behind it */
  private table: CafeSeat | null = null
  private returning = false
  private carrying = false

  constructor(nav: AgentNavigationSystem) {
    const { x, z, facing } = this.job
    this.character = new AgentCharacter('barista', x, z, facing, 5, 'barista', {
      hairStyle: 'bun',
      hair: '#3a2015',
      skin: '#d9a47f',
      outfit: 'shirt',
      apron: '#7b4a2c',
    })
    // Purely part of the scenery, so clicks fall through
    this.character.hitbox.visible = false
    this.nav = nav
    nav.cafe.staffed = true
    this.motion = nav.addStaff('barista', { x, z, facing, seated: false })
  }

  get position(): Point2D {
    return this.motion
  }

  get behindBar(): boolean {
    return this.table === null
  }

  /** Walking among the guests, not on the way through the end of the bar */
  get onFloor(): boolean {
    return this.motion.dock === 'none'
  }

  update(elapsed: number, delta: number, still: boolean): void {
    const dt = still ? 0 : delta
    if (this.table) this.workOutside(dt)
    else this.move(dt)
    const task = this.table ? 'clear' : this.job.task
    const busy = this.motion.walking || (this.table !== null && !this.atTable())
    this.character.syncFromNav(this.motion, elapsed, still, busy ? (this.carrying ? CARRY : null) : pose(task, still ? 0 : elapsed))
  }

  private atTable(): boolean {
    return this.table !== null && !this.returning && this.motion.arrived && this.motion.dock === 'none'
  }

  private workOutside(dt: number): void {
    const { nav, motion } = this
    if (this.returning) {
      if (motion.dock !== 'docked') return
      // Back behind the bar: the cups go into the sink
      this.table = null
      this.returning = false
      this.speed = 0
      this.start({ ...ROUTINE[4]!, seconds: 4, done: () => { this.carrying = false } })
      return
    }
    if (!this.atTable()) return
    this.timer -= dt
    if (this.timer > 0) return
    nav.cafe.clear(this.table!.spot.id)
    this.carrying = true
    const next = nav.cafe.order === 'waiting' ? undefined : this.nearestDirtyTable()
    if (next) {
      this.goToTable(next)
      return
    }
    this.returning = true
    nav.sendStaff(motion, { ...CAFE_GATE.inside, facing: Math.PI, seated: false, approach: { ...CAFE_GATE.outside }, forwards: true })
  }

  private nearestDirtyTable(): CafeSeat | undefined {
    const distance = ({ tend }: CafeSeat) => Math.hypot(tend.x - this.motion.x, tend.z - this.motion.z)
    return this.nav.cafe
      .dirtySeats()
      .filter((seat) => !seat.atBar)
      .sort((a, b) => distance(a) - distance(b))[0]
  }

  private goToTable(seat: CafeSeat, gate?: typeof CAFE_GATE): void {
    this.table = seat
    this.timer = CLEAR_SECONDS
    this.nav.sendStaff(this.motion, { ...seat.tend, seated: false }, gate)
  }

  private move(dt: number): void {
    const m = this.motion
    const dist = Math.hypot(this.job.x - m.x, this.job.z - m.z)
    if (dist < 0.015) {
      m.walking = false
      this.speed = 0
      this.turn(this.job.facing, dt)
      // A guest at the till comes before the routine
      if (!this.job.done && this.nav.cafe.order === 'waiting') this.timer = Math.min(this.timer, 0.4)
      this.timer -= dt
      if (this.timer <= 0 && dt > 0) {
        this.job.done?.()
        if (this.behindBar) this.nextJob()
      }
      return
    }
    const heading = Math.atan2(this.job.x - m.x, this.job.z - m.z)
    const left = Math.abs(this.turn(heading, dt))
    const wanted = left > 0.7 ? 0 : Math.min(SPEED, 0.08 + Math.sqrt(3.4 * dist))
    this.speed += THREE.MathUtils.clamp(wanted - this.speed, -ACCELERATION * 2 * dt, ACCELERATION * dt)
    const step = Math.min(dist, this.speed * dt)
    m.x += ((this.job.x - m.x) / dist) * step
    m.z += ((this.job.z - m.z) / dist) * step
    m.walking = this.speed > 0.1
  }

  private turn(heading: number, dt: number): number {
    const diff = Math.atan2(Math.sin(heading - this.motion.facing), Math.cos(heading - this.motion.facing))
    this.motion.facing += THREE.MathUtils.clamp(diff * Math.min(1, dt * 8), -4.5 * dt, 4.5 * dt)
    return diff
  }

  private start(job: Job): void {
    this.job = job
    this.timer = job.seconds
  }

  private nextJob(): void {
    const { cafe } = this.nav
    const queued = this.queue.shift()
    if (queued) return this.start(queued)

    if (cafe.order === 'waiting') {
      // Take the order at the till, make the coffee, and bring it back
      cafe.order = 'making'
      const till = { x: TILL_X, ...BAR }
      const guest = cafe.queue[0]
      this.queue = [
        { ...ROUTINE[0]!, seconds: 5, done: () => { this.carrying = true } },
        { ...till, task: 'serve', seconds: 1.4, done: () => {
          this.carrying = false
          // The guest may have been called back to work in the meantime
          if (cafe.queue[0] === guest && cafe.order === 'making') cafe.order = 'ready'
        } },
      ]
      return this.start({ ...till, task: 'order', seconds: 2.6, done: () => {} })
    }

    const atBar = cafe.dirtySeats().find((seat) => seat.atBar)
    if (atBar) {
      this.queue = [{ ...ROUTINE[4]!, seconds: 4, done: () => { this.carrying = false } }]
      return this.start({ ...atBar.tend, task: 'wipe', seconds: CLEAR_SECONDS, done: () => {
        cafe.clear(atBar.spot.id)
        this.carrying = true
      } })
    }
    const table = this.nearestDirtyTable()
    if (table) {
      return this.start({ task: 'gate', ...CAFE_GATE.inside, facing: 0, seconds: 0.05, done: () => this.goToTable(table, CAFE_GATE) })
    }

    this.routineIndex = (this.routineIndex + 1) % ROUTINE.length
    this.start(ROUTINE[this.routineIndex]!)
  }
}

const CUP_ARM = solveArm(0.3, 0.26)
const CARRY: IdlePose = { pose: { ...STANDING, shoulderR: CUP_ARM.shoulder, elbowR: CUP_ARM.elbow, armsIn: 0.05 }, prop: 'mug' }

function pose(task: Task, t: number): IdlePose {
  const glance = Math.sin(t * 0.5) * Math.sin(t * 0.21 + 1)
  const both = (forward: number, down: number, lean: number): Partial<Pose> => {
    const arm = solveArm(forward, down)
    return { shoulderL: arm.shoulder - lean, shoulderR: arm.shoulder - lean, elbowL: arm.elbow, elbowR: arm.elbow, lean }
  }
  const right = (forward: number, down: number, lean = 0): Partial<Pose> => {
    const arm = solveArm(forward, down)
    return { shoulderR: arm.shoulder - lean, elbowR: arm.elbow, lean }
  }
  const make = (change: Partial<Pose>, prop: IdlePose['prop'] = null): IdlePose => ({ pose: { ...STANDING, headYaw: glance * 0.3, ...change }, prop })
  switch (task) {
    case 'brew': {
      const left = solveArm(0.36, 0.26)
      return make({ ...right(0.38 + Math.sin(t * 2.2) * 0.02, 0.24, 0.08), shoulderL: left.shoulder - 0.08, elbowL: left.elbow, headPitch: 0.3, headYaw: glance * 0.12, armsIn: 0.14 }, 'mug')
    }
    case 'clear':
      // A table is lower than the bar
      return make({ ...right(0.24 + Math.sin(t * 3) * 0.05, 0.42, 0.34), headPitch: 0.3, headYaw: Math.sin(t * 1.5) * 0.16, armsIn: 0.06 + Math.sin(t * 1.5) * 0.16 })
    case 'wipe':
      return make({ ...right(0.4 + Math.sin(t * 3) * 0.05, 0.27, 0.12), headPitch: 0.28, headYaw: Math.sin(t * 1.5) * 0.16, armsIn: 0.06 + Math.sin(t * 1.5) * 0.16 })
    case 'rinse':
      return make({ ...both(0.36 + Math.sin(t * 3.4) * 0.015, 0.36, 0.12), headPitch: 0.36, headYaw: 0, armsIn: 0.24 })
    case 'till':
      return make({ ...right(0.38, 0.16 + Math.max(0, Math.sin(t * 4)) * 0.03, 0.06), headPitch: 0.22, headYaw: glance * 0.2, armsIn: 0.1 })
    case 'serve':
      return make({ ...right(0.46, 0.24, 0.14), headPitch: 0.06, headYaw: 0, armsIn: 0.06 }, 'mug')
    case 'order':
      // Listens to the guest and taps the order into the till
      return make({ ...right(0.38, 0.16 + Math.max(0, Math.sin(t * 4)) * 0.03, 0.06), headPitch: 0.04 + Math.max(0, Math.sin(t * 1.7)) * 0.2, headYaw: 0.12, armsIn: 0.1 })
    case 'gate':
    case 'greet':
      // Hands folded in front of the apron, looking around the room
      return make({ ...both(0.17, 0.42, 0), armsIn: 0.3, headYaw: glance * 0.6 })
  }
}
