import { UPPER_OFFSET, floorOf } from '../data/officeLayout'
import type { AgentCharacter } from './agentCharacter'
import type { AgentNavigationSystem, CharacterPoseTarget, ManagedAgentNavState } from './agentNavigation'
import type { IdlePose } from './idlePoses'

/** One thing to do in one place. */
export interface Chore<Task extends string> {
  task: Task
  at: CharacterPoseTarget
  seconds: number
  /** Skipped while somebody else uses the place, and cut short when somebody comes for it */
  gives?: boolean
}

const GIVE_WAY = 0.8
const GIVE_UP_SECONDS = 60
/** Waiting for the lift takes a while */
const GIVE_UP_LIFT_SECONDS = 160

/** A member of staff who walks among the agents on both floors and works through a list of chores, round after round. */
export abstract class FloorStaff<Task extends string> {
  readonly character: AgentCharacter
  readonly motion: ManagedAgentNavState
  private readonly nav: AgentNavigationSystem
  protected chore: Chore<Task>
  private queue: Chore<Task>[] = []
  private round = 0
  private timer: number
  private travel = 0

  constructor(nav: AgentNavigationSystem, id: string, start: Chore<Task>, character: AgentCharacter) {
    this.nav = nav
    this.chore = start
    this.timer = start.seconds
    this.motion = nav.addStaff(id, start.at)
    this.character = character
    // Part of the scenery, so clicks fall through
    character.hitbox.visible = false
  }

  /** The chores of round `round` */
  protected abstract plan(round: number): Chore<Task>[]
  /** Working at `chore`, or, with null, on the way with whatever is in the hands */
  protected abstract pose(chore: Chore<Task> | null, time: number, still: boolean): IdlePose | null
  protected finished(_chore: Chore<Task>): void {}

  private floor = -1

  get working(): boolean {
    return this.motion.arrived && !this.motion.lift
  }

  update(elapsed: number, delta: number, still: boolean): void {
    if (!still) this.step(delta)
    this.character.syncFromNav(this.motion, elapsed, still, this.pose(this.working ? this.chore : null, still ? 0 : elapsed, still))
  }

  /** Moves the plan forward; the navigation system does the walking. */
  step(dt: number): void {
    if (!this.working) {
      this.travel += dt
      // The wait for the lift does not count against the walk on the floor it led to
      if (floorOf(this.motion.x) !== this.floor) {
        this.floor = floorOf(this.motion.x)
        this.travel = 0
      }
      const patience = floorOf(this.motion.x) === floorOf(this.chore.at.x) ? GIVE_UP_SECONDS : GIVE_UP_LIFT_SECONDS
      if (this.travel > patience && !this.nav.lifts.inCab(this.motion)) this.next()
      return
    }
    this.travel = 0
    this.timer -= dt
    if (this.chore.gives && this.isWanted(this.chore.at)) this.timer = Math.min(this.timer, 0)
    if (this.timer > 0) return
    this.finished(this.chore)
    this.next()
  }

  private next(): void {
    let chore = this.queue.shift()
    while (chore?.gives && this.isWanted(chore.at)) chore = this.queue.shift()
    if (!chore) {
      this.queue = this.plan(this.round)
      this.round += 1
      chore = this.queue.shift()!
    }
    this.chore = chore
    this.timer = chore.seconds
    this.travel = 0
    this.nav.sendStaff(this.motion, chore.at)
  }

  private isWanted({ x, z }: { x: number; z: number }): boolean {
    return this.nav
      .everyone()
      .some((a) => a.id !== this.motion.id && (Math.hypot(a.x - x, a.z - z) < GIVE_WAY || Math.hypot(a.target.x - x, a.target.z - z) < GIVE_WAY))
  }
}

/** A standing place upstairs, in the coordinates of that floor */
export const upstairs = (x: number, z: number, facing: number): CharacterPoseTarget => ({ x: x + UPPER_OFFSET, z, facing, seated: false })
export const downstairs = (x: number, z: number, facing: number): CharacterPoseTarget => ({ x, z, facing, seated: false })
