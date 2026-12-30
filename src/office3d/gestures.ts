import type { Pose } from './pose'

/** One arm from the shoulder to the hand; angles as in Pose. */
interface Arm {
  shoulder: number
  elbow: number
  turn: number
  roll: number
  wrist: number
}

interface Gesture {
  left: Arm
  right: Arm
  /** How strongly the hands move along with the words */
  beat: number
  lean?: number
}

const arm = (shoulder: number, elbow: number, turn: number, roll: number, wrist: number): Arm => ({ shoulder, elbow, turn, roll, wrist })

const HANGING = arm(0.05, -0.24, 0.12, 0.35, 0.08)
/** Resting in front of the belly while the other hand talks */
const WAITING = arm(-0.08, -1.28, 0.74, 0.55, 0.12)

const mirrored = ({ left, right, ...rest }: Gesture): Gesture => ({ ...rest, left: right, right: left })

/** One hand explains with the palm sideways, the other one rests */
const EXPLAIN: Gesture = { left: WAITING, right: arm(-0.42, -1.5, 0.22, -0.25, -0.12), beat: 1 }
/** Both palms up: "what do you think?" */
const OFFER: Gesture = { left: arm(-0.32, -1.36, -0.12, -1.15, -0.2), right: arm(-0.32, -1.36, -0.12, -1.15, -0.2), beat: 0.7 }
/** Hands an arm's width apart, as if holding a box: "about this big" */
const FRAME: Gesture = { left: arm(-0.5, -1.36, 0.14, 0, 0.12), right: arm(-0.5, -1.36, 0.14, 0, 0.12), beat: 0.8 }
/** Hand on the chest: "I" */
const MYSELF: Gesture = { left: HANGING, right: arm(-0.42, -1.92, 0.98, 0.15, 0.25), beat: 0.35 }
const CLASPED: Gesture = { left: arm(-0.14, -1.12, 0.84, 0.75, 0.2), right: arm(-0.18, -1.12, 0.84, 0.75, 0.2), beat: 0.15 }
const RELAXED: Gesture = { left: HANGING, right: HANGING, beat: 0 }
const FOLDED: Gesture = { left: arm(-0.42, -1.6, 1.08, 0.7, 0.1), right: arm(-0.24, -1.56, 1.08, 0.7, 0.1), beat: 0 }
/** Hand at the chin, elbow resting on the other arm */
const THINKING: Gesture = { left: arm(-0.3, -1.5, 1.12, 0.8, 0.1), right: arm(-0.86, -2.3, 0.62, 0.1, 0.05), beat: 0 }
/** Pointing up at the menu behind the counter */
const MENU: Gesture = { left: WAITING, right: arm(-1.32, -0.42, 0.04, 1.1, -0.1), beat: 0.25 }
/** Pointing down at the cakes in the display */
const DISPLAY: Gesture = { left: HANGING, right: arm(-0.72, -0.72, 0.12, 1.2, 0.18), beat: 0.4 }

const TALKING: readonly Gesture[] = [EXPLAIN, OFFER, mirrored(EXPLAIN), FRAME, EXPLAIN, MYSELF, OFFER]
const LISTENING: readonly Gesture[] = [CLASPED, THINKING, RELAXED, FOLDED]
const ORDERING: readonly Gesture[] = [MENU, EXPLAIN, DISPLAY, OFFER]
const WAIT_FOR_ORDER: readonly Gesture[] = [CLASPED, RELAXED, FOLDED]

type ArmPose = Pick<Pose, 'shoulderL' | 'shoulderR' | 'elbowL' | 'elbowR' | 'turnL' | 'turnR' | 'rollL' | 'rollR' | 'wristL' | 'wristR' | 'armsIn'>

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/** Holds each gesture for a while and glides into the next one. `t` is in seconds; `seconds` is the time per gesture. */
function play(list: readonly Gesture[], t: number, seconds: number, lean: number): ArmPose {
  const at = Math.max(0, t) / seconds
  const index = Math.floor(at)
  const from = list[index % list.length]!
  const to = list[(index + 1) % list.length]!
  const share = ease((at - index - 0.68) / 0.32)
  const mix = (a: number, b: number) => a + (b - a) * share
  // Speech has an uneven rhythm; the hands lag behind the forearms a little
  const strength = mix(from.beat, to.beat)
  const pulse = (delay: number) => (Math.sin((t - delay) * 4.6) * 0.6 + Math.sin((t - delay) * 2.9 + 1) * 0.4) * strength
  const side = (a: Arm, b: Arm, delay: number) => ({
    shoulder: mix(a.shoulder, b.shoulder) - lean + pulse(delay) * 0.035,
    elbow: mix(a.elbow, b.elbow) + pulse(delay + 0.05) * 0.13,
    turn: mix(a.turn, b.turn) + pulse(delay + 0.3) * 0.07,
    roll: mix(a.roll, b.roll) + pulse(delay + 0.1) * 0.12,
    wrist: mix(a.wrist, b.wrist) - pulse(delay + 0.14) * 0.16,
  })
  const [l, r] = [side(from.left, to.left, 0.16), side(from.right, to.right, 0)]
  return {
    shoulderL: l.shoulder, elbowL: l.elbow, turnL: l.turn, rollL: l.roll, wristL: l.wrist,
    shoulderR: r.shoulder, elbowR: r.elbow, turnR: r.turn, rollR: r.roll, wristR: r.wrist,
    armsIn: -0.05,
  }
}

/** Hands folded in front: the quiet way to stand behind a counter */
export const CLASPED_HANDS: Partial<Pose> = play([CLASPED], 0, 1, 0)

const TURN_SECONDS = 7

/**
 * A conversation. `side` is 0 for one partner and 1 for the other: while one of them talks, the other one listens.
 * Seated listeners leave their hands in the lap.
 */
export function chatPose(t: number, side: 0 | 1, seated: boolean, lean: number): Partial<Pose> {
  const turn = Math.floor(t / TURN_SECONDS)
  const into = t - turn * TURN_SECONDS
  const nod = Math.max(0, Math.sin(t * 5.2)) * Math.max(0, Math.sin(t * 1.3))
  if ((turn + side) % 2 === 0) {
    return {
      ...play(TALKING, into + turn * TURN_SECONDS * 0.5, 2.3, lean),
      headPitch: 0.02 + Math.sin(t * 2.9) * 0.035,
      headYaw: Math.sin(t * 0.9) * 0.1,
      headTilt: Math.sin(t * 1.3 + 0.6) * 0.06,
      sway: seated ? 0 : Math.sin(t * 0.7) * 0.012,
    }
  }
  const head = { headPitch: 0.03 + nod * 0.13, headYaw: Math.sin(t * 0.5) * 0.05, headTilt: 0.07 * (side ? 1 : -1) }
  if (seated) return head
  return { ...play(LISTENING, turn * TURN_SECONDS * 0.5, TURN_SECONDS, lean), ...head, sway: 0.012 * (side ? 1 : -1) }
}

/** At the till: points at the menu and the display, explains the order, then waits with quiet hands. */
export function orderPose(t: number, lean: number): Partial<Pose> {
  const cycle = 14
  const into = ((t % cycle) + cycle) % cycle
  const round = Math.floor(t / cycle)
  if (into < 7.6) {
    const up = ease((1.9 - into) / 0.5)
    return {
      ...play(ORDERING, into, 1.9, lean),
      headPitch: 0.05 - up * 0.2 + Math.sin(t * 2.9) * 0.03,
      headYaw: Math.sin(t * 0.8) * 0.12,
      headTilt: Math.sin(t * 1.3) * 0.05,
    }
  }
  return {
    ...play(WAIT_FOR_ORDER, (round % 3) * 6.4, 6.4, lean),
    headPitch: 0.04 + Math.max(0, Math.sin(t * 5)) * Math.max(0, Math.sin(t * 0.9)) * 0.1,
    headYaw: Math.sin(t * 0.45) * 0.4,
    sway: Math.sin(t * 0.6) * 0.014,
  }
}
