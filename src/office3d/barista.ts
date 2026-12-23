import * as THREE from 'three'
import { BARISTA_AISLE, CAFE_ISLAND, CAFE_STOOLS, KITCHEN_COUNTER, type Point2D } from '../data/officeLayout'
import { AgentCharacter, type CharacterMotion } from './agentCharacter'
import type { ManagedAgentNavState } from './agentNavigation'
import type { IdlePose } from './idlePoses'
import { STANDING, solveArm, type Pose } from './pose'

type Task = 'brew' | 'serve' | 'wipe' | 'till' | 'rinse' | 'greet'

interface Job extends Point2D {
  task: Task
  facing: number
  seconds: number
}

const BAR = { z: BARISTA_AISLE.standZ, facing: 0 } as const
const SINK = { z: KITCHEN_COUNTER.z + KITCHEN_COUNTER.depth / 2 + 0.36, facing: Math.PI } as const

/** The usual round while nobody is waiting: coffee machine, pastry case, sink, and till. */
const ROUTINE: readonly Job[] = [
  { task: 'brew', x: CAFE_ISLAND.x - 0.92, ...BAR, facing: -0.5, seconds: 9 },
  { task: 'wipe', x: CAFE_ISLAND.x - 0.2, ...BAR, seconds: 7 },
  { task: 'greet', x: CAFE_ISLAND.x + 0.55, ...BAR, seconds: 6 },
  { task: 'till', x: CAFE_ISLAND.x + 1.5, ...BAR, seconds: 7 },
  { task: 'rinse', x: 11.75, ...SINK, seconds: 8 },
]

const SPEED = 1.05
const ACCELERATION = 3

/** The barista who runs the cafe. Not one of the 13 agents: no tasks, no status, always on duty. */
export class CafeBarista {
  readonly character: AgentCharacter
  private readonly motion: CharacterMotion
  private readonly served = new Set<string>()
  private queue: Job[] = []
  private routineIndex = 0
  private job: Job = ROUTINE[0]!
  private timer = ROUTINE[0]!.seconds
  private speed = 0

  constructor() {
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
    this.motion = { x, z, facing, walking: false, arrived: true, seated: false, status: 'off', activity: null, dock: 'none', target: { x, z, facing, seated: false } }
  }

  get position(): Point2D {
    return this.motion
  }

  update(agents: readonly ManagedAgentNavState[], elapsed: number, delta: number, still: boolean): void {
    this.takeOrders(agents)
    this.move(still ? 0 : delta)
    this.character.syncFromNav(this.motion, elapsed, still, this.motion.walking ? this.carry() : pose(this.job.task, still ? 0 : elapsed))
  }

  /** Whoever sits down at the bar gets a fresh coffee. */
  private takeOrders(agents: readonly ManagedAgentNavState[]): void {
    for (const agent of agents) {
      const atBar = agent.dock === 'docked' && CAFE_STOOLS.some((s) => Math.hypot(s.x - agent.x, s.z - agent.z) < 0.1)
      if (!atBar) {
        this.served.delete(agent.id)
      } else if (!this.served.has(agent.id)) {
        this.served.add(agent.id)
        this.queue.push(
          { ...ROUTINE[0]!, seconds: 5 },
          { task: 'serve', x: agent.x, ...BAR, seconds: 3 },
        )
        this.timer = Math.min(this.timer, 1.2)
      }
    }
  }

  private carry(): IdlePose | null {
    if (this.job.task !== 'serve') return null
    const arm = solveArm(0.3, 0.26)
    return { pose: { ...STANDING, shoulderR: arm.shoulder, elbowR: arm.elbow, armsIn: 0.05 }, prop: 'mug' }
  }

  private move(dt: number): void {
    const m = this.motion
    const dist = Math.hypot(this.job.x - m.x, this.job.z - m.z)
    if (dist < 0.015) {
      m.walking = false
      this.speed = 0
      this.turn(this.job.facing, dt)
      this.timer -= dt
      if (this.timer <= 0) this.nextJob()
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

  private nextJob(): void {
    const order = this.queue.shift()
    if (order) {
      this.job = order
    } else {
      this.routineIndex = (this.routineIndex + 1) % ROUTINE.length
      this.job = ROUTINE[this.routineIndex]!
    }
    this.timer = this.job.seconds
  }
}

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
    case 'wipe':
      return make({ ...right(0.4 + Math.sin(t * 3) * 0.05, 0.27, 0.12), headPitch: 0.28, headYaw: Math.sin(t * 1.5) * 0.16, armsIn: 0.06 + Math.sin(t * 1.5) * 0.16 })
    case 'rinse':
      return make({ ...both(0.36 + Math.sin(t * 3.4) * 0.015, 0.36, 0.12), headPitch: 0.36, headYaw: 0, armsIn: 0.24 })
    case 'till':
      return make({ ...right(0.38, 0.16 + Math.max(0, Math.sin(t * 4)) * 0.03, 0.06), headPitch: 0.22, headYaw: glance * 0.2, armsIn: 0.1 })
    case 'serve':
      return make({ ...right(0.46, 0.24, 0.14), headPitch: 0.06, headYaw: 0, armsIn: 0.06 }, 'mug')
    case 'greet':
      // Hands folded in front of the apron, looking around the room
      return make({ ...both(0.17, 0.42, 0), armsIn: 0.3, headYaw: glance * 0.6 })
  }
}
