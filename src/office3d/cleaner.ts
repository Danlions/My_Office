import { LOBBY_CONSOLE, UPPER_OFFSET } from '../data/officeLayout'
import { CLEANING_BUCKET, CLEANING_CHAIR, CLEANING_SHELF, DINING_TABLE, POWDER_COUNTER, TOILET_ROOMS } from '../data/upperFloor'
import { AgentCharacter } from './agentCharacter'
import type { AgentNavigationSystem, CharacterPoseTarget } from './agentNavigation'
import { FloorStaff, downstairs, upstairs, type Chore } from './floorStaff'
import { MOP_REACH } from './handProps'
import { idlePose, type IdlePose } from './idlePoses'
import { BODY, STANDING, solveArm } from './pose'

type Task = 'rest' | 'take mop' | 'mop' | 'rinse' | 'put mop' | 'take cloth' | 'wipe' | 'put cloth'

const CHAIR: CharacterPoseTarget = {
  x: CLEANING_CHAIR.x + UPPER_OFFSET,
  z: CLEANING_CHAIR.z,
  facing: CLEANING_CHAIR.facing,
  hipY: 0.555,
  approach: { x: CLEANING_CHAIR.x - 0.85 + UPPER_OFFSET, z: CLEANING_CHAIR.z },
  seated: true,
}
const TROLLEY = upstairs(-9.95, -8.4, -Math.PI / 2)
const SINK = upstairs(CLEANING_BUCKET.x - 0.06, CLEANING_BUCKET.z + 0.62, Math.PI)
const SHELF = upstairs(CLEANING_SHELF.x + 0.2, CLEANING_SHELF.z + 0.68, Math.PI)

const mop = (at: CharacterPoseTarget, seconds = 9): Chore<Task> => ({ task: 'mop', at, seconds, gives: true })
const wipe = (at: CharacterPoseTarget, seconds = 7): Chore<Task> => ({ task: 'wipe', at, seconds, gives: true })

/** Beside the middle basin of a toilet */
const basins = TOILET_ROOMS.map(({ sinks }) => upstairs(sinks.x + Math.sin(sinks.facing) * 0.66, sinks.z, sinks.facing + Math.PI))

const MOP_UPSTAIRS: readonly Chore<Task>[] = [
  mop(upstairs(-12.6, -4, Math.PI / 2)),
  mop(upstairs(-5.9, -4.05, Math.PI)),
  mop(upstairs(-3.6, -8.1, Math.PI / 2)),
  mop(upstairs(1.6, -8.1, -Math.PI / 2)),
  mop(upstairs(0.4, -4.05, -Math.PI / 2)),
]
const MOP_DOWNSTAIRS: readonly Chore<Task>[] = [
  mop(downstairs(4.2, -3.6, -Math.PI / 2)),
  mop(downstairs(-1.4, -3.4, -Math.PI / 2)),
  mop(downstairs(-8.2, -3.5, -Math.PI / 2)),
  mop(downstairs(0.9, 9.7, Math.PI / 2)),
  mop(downstairs(4.9, 6.2, Math.PI / 2)),
]
const WIPE_UPSTAIRS: readonly Chore<Task>[] = [
  ...basins.map((at) => wipe(at)),
  wipe(upstairs(POWDER_COUNTER.x - 0.68, POWDER_COUNTER.z, Math.PI / 2)),
  wipe(upstairs(DINING_TABLE.x + DINING_TABLE.width / 2 + 0.42, DINING_TABLE.z, -Math.PI / 2)),
]
const WIPE_DOWNSTAIRS: readonly Chore<Task>[] = [
  wipe(downstairs(LOBBY_CONSOLE.x - 0.62, LOBBY_CONSOLE.z, Math.PI / 2)),
  wipe(downstairs(-15.2, 1.6, -Math.PI / 2)),
  wipe(downstairs(-15.2, -1.9, -Math.PI / 2)),
]

const withMop = (chores: readonly Chore<Task>[]): Chore<Task>[] => [
  { task: 'take mop', at: TROLLEY, seconds: 2.4 },
  ...chores,
  { task: 'rinse', at: SINK, seconds: 6 },
  { task: 'put mop', at: TROLLEY, seconds: 2 },
]
const withCloth = (chores: readonly Chore<Task>[]): Chore<Task>[] => [
  { task: 'take cloth', at: SHELF, seconds: 2.4 },
  ...chores,
  { task: 'put cloth', at: SHELF, seconds: 2 },
]
const BREAK: Chore<Task> = { task: 'rest', at: CHAIR, seconds: 24 }

/** Upstairs first, then the office below, with a break in between */
const ROUNDS: readonly (readonly Chore<Task>[])[] = [
  [...withMop(MOP_UPSTAIRS), BREAK],
  [...withCloth(WIPE_UPSTAIRS), ...withMop(MOP_DOWNSTAIRS), BREAK],
  [...withCloth(WIPE_DOWNSTAIRS), BREAK],
]

/** The cleaner, a woman in a teal polo and a yellow apron: mops the corridors and toilets, wipes basins and tables, and takes the lift to do the office as well. */
export class Cleaner extends FloorStaff<Task> {
  private tool: 'mop' | 'cloth' | null = null

  constructor(nav: AgentNavigationSystem) {
    super(
      nav,
      'cleaner',
      { ...BREAK, seconds: 5 },
      new AgentCharacter('cleaner', CLEANING_CHAIR.x, CLEANING_CHAIR.z, CLEANING_CHAIR.facing, 8, 'cleaner', { hairStyle: 'bun', hair: '#241a16', skin: '#d3a07a', outfit: 'polo', apron: '#f2c14e', gloves: '#f58fa6' }),
    )
  }

  protected plan(round: number): Chore<Task>[] {
    return [...ROUNDS[round % ROUNDS.length]!]
  }

  protected finished({ task }: Chore<Task>): void {
    if (task === 'take mop') this.tool = 'mop'
    else if (task === 'take cloth') this.tool = 'cloth'
    else if (task === 'put mop' || task === 'put cloth') this.tool = null
  }

  protected pose(chore: Chore<Task> | null, t: number, still: boolean): IdlePose | null {
    if (!chore) return this.tool === 'mop' ? CARRY_MOP : this.tool === 'cloth' ? CARRY_CLOTH : null
    switch (chore.task) {
      case 'rest':
        return idlePose('coffee', true, CHAIR.hipY, t, 0.2, still)
      case 'mop':
      case 'rinse':
        return mopping(chore.task === 'mop' ? t * 1.9 : t * 3.4, chore.task === 'mop' ? 0.36 : 0.1)
      case 'wipe': {
        const lean = 0.2
        const right = solveArm(0.44 + Math.sin(t * 3.6) * 0.05, 0.4)
        const left = solveArm(0.3, 0.42)
        return {
          pose: { ...STANDING, lean, shoulderR: right.shoulder - lean, elbowR: right.elbow, shoulderL: left.shoulder - lean, elbowL: left.elbow, armsIn: 0.05 + Math.sin(t * 1.8) * 0.17, headPitch: 0.38, headYaw: Math.sin(t * 1.8) * 0.1 },
          prop: 'cloth',
        }
      }
      default: {
        // Reaching for the tool on the trolley or the shelf
        const reach = solveArm(0.42, 0.24 + Math.sin(t * 2) * 0.04)
        return { pose: { ...STANDING, lean: 0.12, shoulderR: reach.shoulder - 0.12, elbowR: reach.elbow, headPitch: 0.24 }, prop: this.tool }
      }
    }
  }
}

const MOP_CARRY_ARM = solveArm(0.2, 0.33)
const CARRY_MOP: IdlePose = { pose: { ...STANDING, shoulderR: MOP_CARRY_ARM.shoulder, elbowR: MOP_CARRY_ARM.elbow }, prop: 'mop', tilt: { pitch: -0.1, roll: 0.05 } }
const CLOTH_ARM = solveArm(0.2, 0.4)
const CARRY_CLOTH: IdlePose = { pose: { ...STANDING, shoulderR: CLOTH_ARM.shoulder, elbowR: CLOTH_ARM.elbow }, prop: 'cloth' }

/** Both hands on the handle; the head of the mop stays on the floor while it swings from side to side. */
function mopping(phase: number, width: number): IdlePose {
  const swing = Math.sin(phase)
  const lean = 0.14
  const down = 0.43
  const lower = solveArm(0.34, down)
  const upper = solveArm(0.26, 0.17)
  const roll = swing * width
  // Height of the lower hand over the length of the handle gives the angle at which the head touches the floor
  const hand = BODY.spineY + (BODY.shoulderY - BODY.spineY) * Math.cos(lean) - down
  const pitch = -Math.acos(Math.min(1, (hand - 0.01) / (MOP_REACH * Math.cos(roll))))
  return {
    pose: { ...STANDING, lean, shoulderR: lower.shoulder - lean, elbowR: lower.elbow, shoulderL: upper.shoulder - lean, elbowL: upper.elbow, armsIn: 0.3, twist: swing * width * 0.5, headPitch: 0.36, headYaw: swing * width * 0.5, sway: swing * width * 0.05 },
    prop: 'mop',
    tilt: { pitch, roll },
  }
}
