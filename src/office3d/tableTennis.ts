import * as THREE from 'three'
import { TABLE_TENNIS } from '../data/officeLayout'

/** Seconds for the ball to travel to the other side and back. */
const RALLY = 1.7
const HIT_X = 1.44
const HIT_Y = 1
const TABLE_Y = 0.785
/** Share of the flight after which the ball touches the table */
const BOUNCE = 0.7

/** 1 at the moment the player on `side` hits the ball, falling to 0 within a quarter of a second. */
export function tennisSwing(time: number, side: 'west' | 'east'): number {
  const hitAt = side === 'west' ? 0 : RALLY / 2
  const raw = (((time - hitAt) % RALLY) + RALLY) % RALLY
  const distance = Math.min(raw, RALLY - raw)
  return Math.max(0, 1 - distance / 0.26) ** 1.5
}

/** Ball position relative to the middle of the table. */
export function tennisBallAt(time: number): { x: number; y: number; z: number } {
  const phase = ((time % RALLY) / RALLY) * 2
  const eastbound = phase < 1
  const t = eastbound ? phase : phase - 1
  const dir = eastbound ? 1 : -1
  const y =
    t < BOUNCE
      ? HIT_Y + (TABLE_Y - HIT_Y) * (t / BOUNCE) + 0.24 * Math.sin((t / BOUNCE) * Math.PI)
      : TABLE_Y + (HIT_Y - TABLE_Y) * Math.sin(((t - BOUNCE) / (1 - BOUNCE)) * (Math.PI / 2))
  // Both players are right-handed, so the ball crosses the table diagonally
  return { x: dir * HIT_X * (2 * t - 1), y, z: dir * 0.2 * (1 - 2 * t) }
}

/** The ball; it rests on the table until two agents are at their ends. */
export class TennisBall {
  readonly mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 12, 8),
    new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffb347', emissiveIntensity: 0.25, roughness: 0.4 }),
  )

  constructor() {
    this.mesh.name = 'tennis_ball'
    this.update(0, false)
  }

  update(time: number, playing: boolean): void {
    const at = playing ? tennisBallAt(time) : { x: 0.5, y: TABLE_Y, z: 0.3 }
    this.mesh.position.set(TABLE_TENNIS.x + at.x, at.y, TABLE_TENNIS.z + at.z)
  }
}
