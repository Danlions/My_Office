/** Bone lengths and joint heights in metres; soles touch y = 0 when standing. */
export const BODY = {
  hipY: 0.92,
  hipX: 0.088,
  thigh: 0.42,
  shin: 0.42,
  spineY: 0.98,
  shoulderY: 1.385,
  shoulderX: 0.186,
  upperArm: 0.27,
  foreArm: 0.29,
  neckY: 1.45,
} as const

export const SEATED_HIP_Y = 0.545

export interface Pose {
  hipY: number
  lean: number
  /** Whole body tipped backwards; a quarter turn is lying flat on the back */
  recline: number
  headPitch: number
  headYaw: number
  thighL: number
  thighR: number
  shinL: number
  shinR: number
  shoulderL: number
  shoulderR: number
  elbowL: number
  elbowR: number
  /** How far the upper arms swing inwards (+) or outwards (-). */
  armsIn: number
  /** Upper arms spun around their own length: a bent forearm swings across the body (+) or outwards (-). */
  turnL: number
  turnR: number
  /** Forearm rolled: 0 has the thumb in front, a quarter turn the palm down (+) or up (-). */
  rollL: number
  rollR: number
  /** Hand bent towards the palm (+) or the back of the hand (-). */
  wristL: number
  wristR: number
  headTilt: number
  /** Shoulders turned against the hips, as in a natural stride. */
  twist: number
  /** Hips shifted sideways over the standing leg, in metres. */
  sway: number
}

export const STANDING: Pose = {
  hipY: BODY.hipY,
  lean: 0,
  recline: 0,
  headPitch: 0,
  headYaw: 0,
  thighL: 0,
  thighR: 0,
  shinL: 0,
  shinR: 0,
  shoulderL: 0.04,
  shoulderR: 0.04,
  elbowL: -0.22,
  elbowR: -0.22,
  armsIn: -0.07,
  turnL: 0.1,
  turnR: 0.1,
  rollL: 0.3,
  rollR: 0.3,
  wristL: 0.06,
  wristR: 0.06,
  headTilt: 0,
  twist: 0,
  sway: 0,
}

/** Shoulder and elbow angles that put the palm `forward` and `down` metres away from the shoulder. */
export function solveArm(forward: number, down: number): { shoulder: number; elbow: number } {
  const upper = BODY.upperArm
  const lower = BODY.foreArm
  const reach = Math.min(Math.hypot(forward, down), upper + lower - 0.004)
  const toTarget = Math.atan2(forward, down)
  const atShoulder = Math.acos((upper * upper + reach * reach - lower * lower) / (2 * upper * reach))
  const atElbow = Math.acos((upper * upper + lower * lower - reach * reach) / (2 * upper * lower))
  // Negative x rotation swings a hanging limb forward
  return { shoulder: -(toTarget - atShoulder), elbow: -(Math.PI - atElbow) }
}
