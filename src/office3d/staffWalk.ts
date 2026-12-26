import * as THREE from 'three'
import type { Point2D } from '../data/officeLayout'
import type { ManagedAgentNavState } from './agentNavigation'

const SPEED = 1.05
const ACCELERATION = 3

/** Walks a member of staff along the free aisle behind a counter, where nobody else comes. */
export class StaffWalk {
  private readonly motion: ManagedAgentNavState
  private speed = 0

  constructor(motion: ManagedAgentNavState) {
    this.motion = motion
  }

  stop(): void {
    this.speed = 0
  }

  /** One step towards `goal`. True once there and turning to its heading. */
  goTo(goal: Point2D & { facing: number }, dt: number): boolean {
    const m = this.motion
    const dist = Math.hypot(goal.x - m.x, goal.z - m.z)
    if (dist < 0.015) {
      m.walking = false
      this.speed = 0
      this.turn(goal.facing, dt)
      return true
    }
    const left = Math.abs(this.turn(Math.atan2(goal.x - m.x, goal.z - m.z), dt))
    const wanted = left > 0.7 ? 0 : Math.min(SPEED, 0.08 + Math.sqrt(3.4 * dist))
    this.speed += THREE.MathUtils.clamp(wanted - this.speed, -ACCELERATION * 2 * dt, ACCELERATION * dt)
    const step = Math.min(dist, this.speed * dt)
    m.x += ((goal.x - m.x) / dist) * step
    m.z += ((goal.z - m.z) / dist) * step
    m.walking = this.speed > 0.1
    return false
  }

  private turn(heading: number, dt: number): number {
    const diff = Math.atan2(Math.sin(heading - this.motion.facing), Math.cos(heading - this.motion.facing))
    this.motion.facing += THREE.MathUtils.clamp(diff * Math.min(1, dt * 8), -4.5 * dt, 4.5 * dt)
    return diff
  }
}
