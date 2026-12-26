import { chairSpot } from '../data/idleSpots'
import { SECURITY_CHAIR } from '../data/officeLayout'
import { AgentCharacter } from './agentCharacter'
import type { AgentNavigationSystem, CharacterPoseTarget } from './agentNavigation'
import { FloorStaff, downstairs, type Chore } from './floorStaff'
import { idlePose, sit, type IdlePose } from './idlePoses'
import { STANDING, solveArm, type Pose } from './pose'

type Task = 'watch' | 'coffee' | 'log' | 'phone' | 'radio' | 'stretch' | 'look'

const { x, z, facing, hipY, approach, pull } = chairSpot('guard', SECURITY_CHAIR, 'rest')
const SEAT: CharacterPoseTarget = { x, z, facing, hipY, approach, pull, seated: true }
const seated = (task: Task, seconds: number): Chore<Task> => ({ task, at: SEAT, seconds })

/** Points of the patrol: the server room door, the lift lobby, and the edge of the desks */
const SERVER_DOOR = downstairs(11.2, -4.1, Math.PI)
const LOBBY = downstairs(9.35, -4.3, -2.6)
const DESKS = downstairs(3.4, -3.3, -1.1)

const ROUND: readonly Chore<Task>[] = [
  seated('coffee', 13),
  seated('watch', 16),
  seated('log', 11),
  seated('radio', 5),
  seated('watch', 10),
  seated('phone', 8),
  seated('coffee', 11),
  seated('stretch', 5),
  { task: 'look', at: SERVER_DOOR, seconds: 6, gives: true },
  { task: 'look', at: LOBBY, seconds: 7, gives: true },
  { task: 'look', at: DESKS, seconds: 8, gives: true },
  { task: 'radio', at: LOBBY, seconds: 5, gives: true },
]

/** The security guard: minds the cameras over a cup of coffee, keeps the logbook, and walks the round now and then. */
export class SecurityGuard extends FloorStaff<Task> {
  constructor(nav: AgentNavigationSystem) {
    super(
      nav,
      'guard',
      seated('watch', 9),
      new AgentCharacter('guard', x, z, facing, 9, 'guard', { hairStyle: 'crop', hair: '#17120f', skin: '#a9714c', outfit: 'shirt', cap: '#1b2a41', uniform: true }),
    )
  }

  /** The mug is in the hand instead of on the desk */
  get drinking(): boolean {
    return this.working && this.chore.task === 'coffee'
  }

  protected plan(): Chore<Task>[] {
    return [...ROUND]
  }

  protected pose(chore: Chore<Task> | null, t: number, still: boolean): IdlePose | null {
    if (!chore) return null
    const seatedNow = chore.at.seated
    const glance = Math.sin(t * 0.5) * Math.sin(t * 0.21 + 1)
    const lean = seatedNow ? 0.04 : 0
    const base: Pose = { ...(seatedNow ? sit(hipY!, false) : STANDING), lean }
    const arm = (forward: number, down: number) => {
      const { shoulder, elbow } = solveArm(forward, down)
      return { shoulder: shoulder - lean, elbow }
    }
    const desk = arm(0.38, 0.23)
    switch (chore.task) {
      case 'coffee':
      case 'phone':
      case 'stretch':
        return idlePose(chore.task, seatedNow, hipY, facing, t, 0.4, still)
      case 'watch': {
        // From screen to screen, with a hand on the mouse
        const screen = Math.sin(t * 0.6) > 0 ? 0.3 : -0.3
        return { pose: { ...base, shoulderL: desk.shoulder, elbowL: desk.elbow, shoulderR: desk.shoulder, elbowR: desk.elbow, armsIn: 0.14, headPitch: 0.1, headYaw: screen + glance * 0.1 }, prop: null }
      }
      case 'log': {
        // Typing up the shift report
        const press = (side: 1 | -1) => arm(0.38, 0.225 + Math.max(0, Math.sin(t * 9 + side * 1.6)) * 0.014)
        const [left, right] = [press(-1), press(1)]
        return { pose: { ...base, lean: 0.08, shoulderL: left.shoulder - 0.04, elbowL: left.elbow, shoulderR: right.shoulder - 0.04, elbowR: right.elbow, armsIn: 0.2, headPitch: 0.2 + Math.sin(t * 0.7) * 0.08, headYaw: 0.12 }, prop: null }
      }
      case 'radio': {
        const talk = arm(0.2, 0.02)
        const rest = seatedNow ? desk : { shoulder: 0.04, elbow: -0.22 }
        return { pose: { ...base, shoulderR: talk.shoulder, elbowR: talk.elbow, shoulderL: rest.shoulder, elbowL: rest.elbow, armsIn: 0.18, headPitch: 0.06 + Math.max(0, Math.sin(t * 3)) * 0.04, headYaw: glance * 0.3 }, prop: 'radio' }
      }
      case 'look':
        // Hands behind the back, taking a good look around
        return { pose: { ...base, shoulderL: 0.5, shoulderR: 0.5, elbowL: -0.62, elbowR: -0.62, armsIn: 0.34, headYaw: Math.sin(t * 0.9) * 0.6 }, prop: null }
    }
  }
}
