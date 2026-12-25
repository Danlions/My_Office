import { KEEPER_AISLE, MARKET_TILL_X } from '../data/upperFloor'
import { UPPER_OFFSET, type Point2D } from '../data/officeLayout'
import { AgentCharacter } from './agentCharacter'
import type { AgentNavigationSystem, ManagedAgentNavState } from './agentNavigation'
import type { IdlePose } from './idlePoses'
import { STANDING, solveArm, type Pose } from './pose'
import { StaffWalk } from './staffWalk'

type Task = 'greet' | 'till' | 'restock' | 'tidy' | 'scan' | 'bag'

interface Job extends Point2D {
  task: Task
  facing: number
  seconds: number
  done?: () => void
}

const at = (x: number, facing = 0) => ({ x: x + UPPER_OFFSET, z: KEEPER_AISLE.standZ, facing })

/** The round while nobody is paying */
const ROUTINE: readonly Job[] = [
  { task: 'greet', ...at(MARKET_TILL_X), seconds: 9 },
  { task: 'restock', ...at(15.4, Math.PI), seconds: 9 },
  { task: 'tidy', ...at(15.3), seconds: 6 },
  { task: 'till', ...at(MARKET_TILL_X), seconds: 7 },
  { task: 'restock', ...at(14.7, Math.PI), seconds: 7 },
]

/** The keeper of the minimarket upstairs: minds the till and fills the shelf behind the counter. */
export class Shopkeeper {
  readonly character: AgentCharacter
  private readonly nav: AgentNavigationSystem
  private readonly motion: ManagedAgentNavState
  private readonly walk: StaffWalk
  private job: Job = ROUTINE[0]!
  private next: Job | null = null
  private timer = ROUTINE[0]!.seconds
  private round = 0

  constructor(nav: AgentNavigationSystem) {
    const { x, z, facing } = this.job
    this.nav = nav
    nav.market.staffed = true
    this.motion = nav.addStaff('shopkeeper', { x, z, facing, seated: false })
    this.walk = new StaffWalk(this.motion)
    this.character = new AgentCharacter('shopkeeper', x - UPPER_OFFSET, z, facing, 7, 'shopkeeper', {
      hairStyle: 'crop',
      hair: '#17120f',
      skin: '#b98056',
      outfit: 'shirt',
      apron: '#c2382b',
    })
    // Part of the scenery, like the barista
    this.character.hitbox.visible = false
  }

  get position(): Point2D {
    return this.motion
  }

  update(elapsed: number, delta: number, still: boolean): void {
    if (!still) this.step(delta)
    this.character.syncFromNav(this.motion, elapsed, still, this.motion.walking ? null : pose(this.job.task, still ? 0 : elapsed))
  }

  private step(dt: number): void {
    const { market } = this.nav
    if (!this.walk.goTo(this.job, dt)) return
    if (!this.job.done && market.sale === 'waiting') this.timer = Math.min(this.timer, 0.3)
    this.timer -= dt
    if (this.timer > 0 || dt <= 0) return
    this.job.done?.()
    if (this.next) {
      this.start(this.next)
      this.next = null
    } else if (market.sale === 'waiting') {
      market.sale = 'serving'
      const customer = market.queue[0]
      this.start({ task: 'scan', ...at(MARKET_TILL_X), seconds: 3.2, done: () => {} })
      this.next = {
        task: 'bag',
        ...at(MARKET_TILL_X),
        seconds: 1.6,
        // The customer may have been called back to work in the meantime
        done: () => { if (market.queue[0] === customer && market.sale === 'serving') market.sale = 'paid' },
      }
    } else {
      this.round = (this.round + 1) % ROUTINE.length
      this.start(ROUTINE[this.round]!)
    }
  }

  private start(job: Job): void {
    this.job = job
    this.timer = job.seconds
  }
}

function pose(task: Task, t: number): IdlePose {
  const glance = Math.sin(t * 0.47) * Math.sin(t * 0.19 + 1)
  const arms = (lean: number, right: [number, number], left?: [number, number]): Partial<Pose> => {
    const r = solveArm(...right)
    const l = left ? solveArm(...left) : null
    return { lean, shoulderR: r.shoulder - lean, elbowR: r.elbow, ...(l ? { shoulderL: l.shoulder - lean, elbowL: l.elbow } : {}) }
  }
  const make = (change: Partial<Pose>, prop: IdlePose['prop'] = null): IdlePose => ({ pose: { ...STANDING, headYaw: glance * 0.3, ...change }, prop })
  switch (task) {
    case 'greet':
      // Hands on the counter, an eye on the door
      return make({ ...arms(0.06, [0.36, 0.36], [0.36, 0.36]), headYaw: -0.35 + glance * 0.45, armsIn: 0.02 })
    case 'till':
      return make({ ...arms(0.06, [0.38, 0.18 + Math.max(0, Math.sin(t * 4)) * 0.03]), headPitch: 0.22, headYaw: glance * 0.2, armsIn: 0.1 })
    case 'restock': {
      const reach = Math.sin(t * 1.1)
      return make({ ...arms(0.14, [0.36 + reach * 0.05, 0.28 + reach * 0.1], [0.3, 0.34]), headPitch: 0.3, headYaw: Math.sin(t * 0.8) * 0.25, armsIn: 0.08 }, 'can')
    }
    case 'tidy':
      return make({ ...arms(0.12, [0.4 + Math.sin(t * 3) * 0.05, 0.3]), headPitch: 0.28, armsIn: 0.06 + Math.sin(t * 1.5) * 0.16 })
    case 'scan':
      return make({ ...arms(0.08, [0.4, 0.26 + Math.sin(t * 3.6) * 0.03], [0.36, 0.3]), headPitch: 0.26, headYaw: Math.sin(t * 1.8) * 0.14, armsIn: 0.06 + Math.sin(t * 1.8) * 0.12 }, 'can')
    case 'bag':
      return make({ ...arms(0.1, [0.48, 0.12]), headPitch: 0.02, headYaw: 0, armsIn: 0.06 }, 'bag')
  }
}
