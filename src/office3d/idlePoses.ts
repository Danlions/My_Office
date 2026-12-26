import type { IdleActivity } from '../data/idleSpots'
import type { HandPropKind } from './handProps'
import { BODY, SEATED_HIP_Y, STANDING, solveArm, type Pose } from './pose'
import { tennisSwing } from './tableTennis'

export interface IdlePose {
  pose: Pose
  prop: HandPropKind | null
  /** Turns the prop in the hand, on top of the way it is normally held */
  tilt?: { pitch: number; roll: number }
}

type Arms = Pick<Pose, 'shoulderL' | 'shoulderR' | 'elbowL' | 'elbowR'>

/** Legs of somebody sitting with the hips at `hipY`, from a low beanbag to a bar stool. */
export function sit(hipY: number, crossed: boolean): Pose {
  const base = { ...STANDING, hipY }
  if (hipY > 0.7) return { ...base, thighL: -1.3, thighR: -1.22, shinL: 1.2, shinR: 1.12 }
  if (hipY < 0.45) return { ...base, thighL: -1.47, thighR: -1.42, shinL: 0.62, shinR: 0.5 }
  if (crossed) return { ...base, thighL: -1.5, thighR: -1.72, shinL: 1.46, shinR: 1.05 }
  return { ...base, thighL: -1.5, thighR: -1.5, shinL: 1.46, shinR: 1.42 }
}

/** Right (and optionally left) palm at `forward`/`down` from the shoulder, whatever the torso lean. */
function hold(lean: number, forward: number, down: number, both = false): Partial<Arms> {
  const { shoulder, elbow } = solveArm(forward, down)
  const right = { shoulderR: shoulder - lean, elbowR: elbow }
  return both ? { ...right, shoulderL: shoulder - lean, elbowL: elbow } : right
}

/** 0 most of the time, easing to 1 and back once per `period` seconds. */
function now(time: number, period: number, share = 0.25): number {
  const t = (((time % period) + period) % period) / period
  return t < share ? Math.sin((t / share) * Math.PI) ** 0.6 : 0
}

/** What a person looks like while doing `activity`. `offset` keeps colleagues out of step. */
export function idlePose(
  activity: IdleActivity,
  seated: boolean,
  hipY: number | undefined,
  facing: number,
  time: number,
  offset: number,
  still: boolean,
): IdlePose {
  const t = still ? 0 : time + offset * 3.7
  const breathe = still ? 0 : Math.sin(t * 1.8)
  const glance = still ? 0 : Math.sin(t * 0.41) * Math.sin(t * 0.17 + 1)
  const hip = hipY ?? SEATED_HIP_Y
  const lying = seated && hip < 0.45
  const lean = seated ? (lying ? -0.55 : -0.12) : breathe * 0.008
  const legs = seated ? sit(hip, Math.floor(offset * 10) % 2 === 0) : STANDING
  const lap: Partial<Pose> = seated
    ? { shoulderL: -0.36, shoulderR: -0.36, elbowL: -0.95, elbowR: -0.95, armsIn: 0.12 }
    : { shoulderL: 0.04 + breathe * 0.02, shoulderR: 0.04 - breathe * 0.02 }
  const base: Pose = { ...legs, lean: lean + breathe * 0.006, headPitch: lying ? -0.1 : 0.02, headYaw: glance * 0.45, ...lap }
  const make = (change: Partial<Pose>, prop: HandPropKind | null = null): IdlePose => ({ pose: { ...base, ...change }, prop })

  switch (activity) {
    case 'coffee':
    case 'water':
    case 'snack': {
      // Hold the cup at chest height and take a sip now and then
      const sip = still ? 0 : now(t, 7.5, 0.3)
      return make(
        { ...hold(base.lean, 0.3 - sip * 0.08, 0.24 - sip * 0.3), headPitch: 0.04 - sip * 0.14, armsIn: 0.14 },
        activity === 'coffee' ? 'mug' : activity === 'water' ? 'cup' : 'can',
      )
    }
    case 'order': {
      // Talks to the barista, then waits with the arms folded in front
      const talking = still ? 0 : now(t, 6, 0.4)
      const arms = solveArm(0.18, 0.36)
      return make({ shoulderL: arms.shoulder, elbowL: arms.elbow, shoulderR: arms.shoulder - talking * 0.5, elbowR: arms.elbow, armsIn: 0.24 - talking * 0.16, headYaw: glance * 0.4, headPitch: 0.04 + talking * 0.06 })
    }
    case 'barista': {
      const stir = still ? 0 : Math.sin(t * 5) * 0.025
      const left = solveArm(0.36, 0.33)
      return make({ ...hold(0.1, 0.36 + stir, 0.3), shoulderL: left.shoulder - 0.1, elbowL: left.elbow, lean: 0.1, headPitch: 0.34, headYaw: glance * 0.1, armsIn: 0.18 }, 'mug')
    }
    case 'phone': {
      const swipe = still ? 0 : Math.max(0, Math.sin(t * 2.3)) * 0.012
      return make({ ...hold(base.lean, 0.3 + swipe, 0.2), headPitch: 0.36, headYaw: glance * 0.06, armsIn: 0.2 }, 'phone')
    }
    case 'read': {
      const down = seated ? 0.26 : 0.2
      return make({ ...hold(base.lean, 0.34, down, true), headPitch: 0.4, headYaw: still ? 0 : Math.sin(t * 0.9) * 0.1, armsIn: 0.24 }, 'book')
    }
    case 'browse': {
      // Alternate between reaching for a spine on the shelf and leafing through a volume
      const cycle = still ? 0 : (t % 12) / 12
      if (cycle > 0.55) return make({ ...hold(0, 0.33, 0.2, true), headPitch: 0.4, armsIn: 0.24 }, 'book')
      const height = still ? 0 : Math.sin(t * 0.8) * 0.16
      return make({ ...hold(0, 0.4, height), headPitch: height * 0.8, headYaw: still ? 0 : Math.sin(t * 0.7) * 0.4 })
    }
    case 'chat': {
      // Take turns: gesture while talking, nod while listening
      const talking = still || Math.sin(t * 0.55) > 0
      const nod = still ? 0 : Math.max(0, Math.sin(t * 3)) * 0.08
      if (!talking) return make({ headPitch: nod, headYaw: glance * 0.15 })
      return make({
        headYaw: glance * 0.2,
        headPitch: nod * 0.4,
        shoulderR: -0.55 + (still ? 0 : Math.sin(t * 2.4) * 0.18),
        elbowR: -1.3 + (still ? 0 : Math.sin(t * 3.1) * 0.28),
        shoulderL: -0.22 + (still ? 0 : Math.sin(t * 1.7) * 0.1),
        elbowL: -1 + (still ? 0 : Math.sin(t * 2.2) * 0.2),
        armsIn: 0.02,
      })
    }
    case 'sketch': {
      const draw = still ? 0 : Math.sin(t * 3.2) * 0.07
      return make({ ...hold(0, 0.42, draw * 1.3), headYaw: still ? 0 : Math.sin(t * 1.6) * 0.14, armsIn: 0.05 + draw }, 'pen')
    }
    case 'window':
      // Hands clasped behind the back
      return make({ shoulderL: 0.5, shoulderR: 0.5, elbowL: -0.62, elbowR: -0.62, armsIn: 0.34, headYaw: glance * 0.6 })
    case 'stretch': {
      const up = still ? 1 : now(t, 9, 0.45)
      return make({
        shoulderL: base.shoulderL + (-2.85 - base.shoulderL) * up,
        shoulderR: base.shoulderR + (-2.85 - base.shoulderR) * up,
        elbowL: base.elbowL + (-0.3 - base.elbowL) * up,
        elbowR: base.elbowR + (-0.3 - base.elbowR) * up,
        lean: base.lean - up * 0.12,
        headPitch: 0.05 - up * 0.3,
      })
    }
    case 'tennis': {
      const swing = still ? 0 : tennisSwing(time, Math.sin(facing) > 0 ? 'west' : 'east')
      return make({
        hipY: BODY.hipY - 0.055,
        thighL: -0.38,
        thighR: -0.3,
        shinL: 0.62,
        shinR: 0.5,
        lean: 0.2,
        headPitch: 0.05,
        headYaw: 0,
        ...hold(0.2, 0.26 + swing * 0.2, 0.3 - swing * 0.06),
        shoulderL: -0.5,
        elbowL: -1.2,
        armsIn: -0.04 + swing * 0.12,
      }, 'paddle')
    }
    case 'relax': {
      return make({ lean: base.lean - 0.1, headPitch: -0.02, shoulderL: -0.2, elbowL: -0.7 })
    }
    case 'beanbag':
      // Hands behind the head
      return make({ shoulderL: -2.45, shoulderR: -2.45, elbowL: -2.25, elbowR: -2.25, armsIn: -0.2, headPitch: 0.05 })
    case 'sleep':
      // Flat on the back, arms along the body, breathing slowly
      return make({
        recline: Math.PI / 2,
        lean: still ? 0 : Math.sin(t * 1.1) * 0.012,
        headPitch: -0.12,
        headYaw: offset % 0.74 < 0.37 ? 0.3 : -0.25,
        thighL: -0.02,
        thighR: -0.06,
        shinL: 0.02,
        shinR: 0.08,
        shoulderL: 0,
        elbowL: -0.12,
        shoulderR: 0,
        elbowR: -0.16,
        armsIn: 0.04,
      })
    case 'tv': {
      const laugh = still ? 0 : now(t, 11, 0.12) * Math.sin(t * 9) * 0.03
      return make({ lean: base.lean - 0.12 + laugh, headPitch: 0.02, headYaw: glance * 0.12, shoulderL: -0.2, elbowL: -0.75, shoulderR: -0.42, elbowR: -1.05 })
    }
    case 'eat': {
      const bite = still ? 0 : now(t, 6, 0.32)
      return make({ ...hold(base.lean, 0.32 - bite * 0.08, 0.26 - bite * 0.3), headPitch: 0.08 - bite * 0.04, headYaw: glance * 0.35 * (1 - bite), armsIn: 0.16 }, 'bread')
    }
    case 'toilet':
      return make({ ...hold(0.18, 0.3, 0.3, true), lean: 0.18, headPitch: 0.42, headYaw: glance * 0.06, armsIn: 0.24 }, 'phone')
    case 'wash': {
      const rub = still ? 0 : Math.sin(t * 7) * 0.03
      const left = solveArm(0.4 - rub, 0.32)
      return make({ ...hold(0.16, 0.4 + rub, 0.32), shoulderL: left.shoulder - 0.16, elbowL: left.elbow, lean: 0.16, headPitch: 0.34, headYaw: glance * 0.08, armsIn: 0.26 })
    }
    case 'shop': {
      // Looks along the shelf, reaches for something, reads the label
      const cycle = still ? 0 : (t % 9) / 9
      if (cycle > 0.6) return make({ ...hold(0.02, 0.28, 0.18), headPitch: 0.36, armsIn: 0.2 }, 'can')
      const height = still ? 0.1 : Math.sin(t * 0.7) * 0.2
      return make({ ...hold(0.04, cycle < 0.3 ? 0.2 : 0.42, cycle < 0.3 ? 0.42 : height), lean: 0.04, headPitch: height * 0.7, headYaw: still ? 0 : Math.sin(t * 0.9) * 0.45 })
    }
    case 'pay': {
      // Holds the phone over the reader
      const tap = still ? 0 : now(t, 5, 0.5)
      return make({ ...hold(0, 0.28 + tap * 0.14, 0.22 + tap * 0.02), headPitch: 0.2 - tap * 0.08, headYaw: glance * 0.2, armsIn: 0.12 }, 'phone')
    }
    case 'lift':
    case 'rest':
      return make({ headPitch: 0.12, headYaw: glance * 0.4 })
  }
}
