import * as THREE from 'three'
import { WRIST } from './bodySculptor'
import { Kit } from './kit'
import { BODY } from './pose'

export type HandPropKind = 'mug' | 'cup' | 'can' | 'phone' | 'book' | 'pen' | 'bag' | 'bread' | 'mop' | 'cloth' | 'radio'

/** How far the fingers close, in radians on top of the relaxed hand: at the knuckles, halfway, and the thumb. */
export interface Grip {
  knuckles: number
  tips: number
  thumb: number
}

export const RELAXED: Grip = { knuckles: 0, tips: 0, thumb: 0 }

const AROUND_CUP: Grip = { knuckles: 0.5, tips: 0.85, thumb: 0.75 }
const AROUND_STICK: Grip = { knuckles: 1.15, tips: 1.35, thumb: 1 }

interface PropSpec {
  /** Offset from the palm (or from the middle of both palms), in the agent's own space */
  offset: readonly [number, number, number]
  /** Distance from the middle of the hand to the middle of the object, straight out of the palm */
  depth?: number
  grip: Grip
  /** The left hand closes around it as well */
  gripBoth?: boolean
  /** Lies in the hand and turns with it, instead of staying level */
  inHand?: boolean
  pitch: number
  bothHands?: boolean
  draw: (kit: Kit) => void
}

/** From the hand that holds a mop down to the floor it cleans */
export const MOP_REACH = 1.03

/** How far a held object sits in front of the middle of the hand */
const PALM_DEPTH = 0.034
const HAND_MIDDLE = WRIST - BODY.foreArm

/** Origins sit where the hand holds the object; +z points away from the agent. */
const SPECS: Record<HandPropKind, PropSpec> = {
  mug: {
    offset: [0, 0, 0],
    depth: 0.055,
    grip: AROUND_CUP,
    pitch: 0,
    draw: (kit) => {
      kit.lathe('#f4f1ea', [[0, -0.045], [0.034, -0.045], [0.038, 0.05], [0.032, 0.05], [0.03, 0.03], [0, 0.03]], [0, 0, 0], { seg: 14 })
      kit.cyl('#4a2c1a', 0.03, 0.03, 0.003, [0, 0.034, 0], { seg: 12 })
      kit.ring('#f4f1ea', 0.021, 0.006, [-0.046, 0, 0], { rot: [Math.PI / 2, 0, 0], seg: 10 })
    },
  },
  cup: {
    offset: [0, 0, 0],
    depth: 0.048,
    grip: AROUND_CUP,
    pitch: 0,
    draw: (kit) => {
      kit.cyl('#e8f4fb', 0.032, 0.025, 0.09, [0, 0, 0], { seg: 12 })
      kit.cyl('#7cc4e8', 0.028, 0.028, 0.003, [0, 0.044, 0], { seg: 12 })
    },
  },
  can: {
    offset: [0, 0, 0],
    depth: 0.048,
    grip: AROUND_CUP,
    pitch: 0,
    draw: (kit) => {
      kit.cyl('#d9432f', 0.029, 0.029, 0.11, [0, 0, 0], { seg: 12 })
      for (const y of [-0.056, 0.056]) kit.cyl('#d5dade', 0.025, 0.025, 0.006, [0, y, 0], { seg: 12 })
      kit.cyl('#ffffff', 0.0295, 0.0295, 0.025, [0, 0.005, 0], { seg: 12 })
    },
  },
  phone: {
    offset: [0, 0, 0],
    depth: 0.027,
    grip: { knuckles: -0.12, tips: -0.05, thumb: 0.95 },
    inHand: true,
    pitch: 0,
    draw: (kit) => {
      kit.box('#15181c', [0.076, 0.155, 0.009], [0, 0, 0], { r: 0.004 })
      kit.box('#8fd3ff', [0.068, 0.143, 0.002], [0, 0, -0.0055])
      kit.box('#ffffff', [0.05, 0.03, 0.001], [0, 0.04, -0.007])
      kit.box('#16a34a', [0.05, 0.014, 0.001], [0, -0.02, -0.007])
    },
  },
  book: {
    // Tilted like a lectern: the pages face up to the reader, the hands carry the lower half
    offset: [0, 0.02, 0.02],
    depth: 0.03,
    grip: { knuckles: -0.12, tips: -0.05, thumb: 0.9 },
    gripBoth: true,
    pitch: 0.8,
    bothHands: true,
    draw: (kit) => {
      for (const side of [-1, 1]) {
        kit.box('#175940', [0.155, 0.22, 0.008], [side * 0.076, 0, 0.008], { rot: [0, side * 0.16, 0] })
        kit.box('#faf6ea', [0.145, 0.205, 0.012], [side * 0.073, 0, -0.002], { rot: [0, side * 0.16, 0] })
        for (let i = 0; i < 7; i += 1) kit.box('#9aa3ab', [0.1, 0.004, 0.001], [side * 0.073, 0.07 - i * 0.023, -0.009], { rot: [0, side * 0.16, 0] })
      }
    },
  },
  pen: {
    offset: [0, 0.01, 0.04],
    grip: { knuckles: 0.7, tips: 0.6, thumb: 0.8 },
    pitch: 1.35,
    draw: (kit) => {
      kit.cyl('#f4f4f2', 0.009, 0.009, 0.1, [0, 0, 0], { seg: 8 })
      kit.cyl('#2563eb', 0.0095, 0.007, 0.035, [0, 0.06, 0], { seg: 8 })
    },
  },
  bag: {
    // Paper carrier bag hanging from the hand
    offset: [0, -0.2, 0],
    grip: AROUND_STICK,
    pitch: 0,
    draw: (kit) => {
      kit.box('#c99a63', [0.1, 0.22, 0.19], [0, 0, 0], { r: 0.006 })
      kit.box('#a87a47', [0.09, 0.004, 0.18], [0, 0.108, 0])
      kit.box('#175940', [0.102, 0.075, 0.12], [0, 0.01, 0], { r: 0.004 })
      for (const x of [-0.035, 0.035]) kit.tube('#8a6238', [[x, 0.105, -0.045], [x * 0.3, 0.19, -0.02], [x * 0.3, 0.19, 0.02], [x, 0.105, 0.045]], 0.004)
      kit.cyl('#d9432f', 0.02, 0.02, 0.07, [0.015, 0.125, -0.05], { seg: 10 })
      kit.box('#e8b13c', [0.02, 0.08, 0.07], [-0.02, 0.12, 0.03], { rot: [0.2, 0, 0] })
    },
  },
  mop: {
    // Held near the top; the head hangs one MOP_REACH below the hand
    offset: [0, 0, 0],
    depth: 0.032,
    grip: AROUND_STICK,
    gripBoth: true,
    pitch: 0,
    draw: (kit) => {
      kit.cyl('#d8a562', 0.013, 0.013, MOP_REACH + 0.27, [0, 0.27 - (MOP_REACH + 0.27) / 2, 0], { seg: 8, cast: true })
      kit.cyl('#2d7dd2', 0.018, 0.018, 0.09, [0, 0.24, 0], { seg: 10 })
      kit.cyl('#2d7dd2', 0.022, 0.03, 0.08, [0, -MOP_REACH + 0.09, 0], { seg: 10 })
      kit.box('#2d7dd2', [0.34, 0.022, 0.1], [0, -MOP_REACH + 0.045, 0], { r: 0.008, cast: true })
      for (let i = 0; i < 9; i += 1) kit.ball(i % 2 ? '#f4f1ea' : '#dfe9ee', 1, [-0.16 + i * 0.04, -MOP_REACH + 0.022, 0], { scale: [0.026, 0.024, 0.082], seg: 7 })
    },
  },
  cloth: {
    offset: [0, -0.03, 0.02],
    grip: { knuckles: 0.2, tips: 0.2, thumb: 0.2 },
    pitch: 0,
    draw: (kit) => {
      kit.box('#f6c945', [0.13, 0.018, 0.12], [0, 0, 0], { r: 0.008 })
      kit.box('#f9da7c', [0.09, 0.014, 0.1], [0.02, 0.014, -0.01], { r: 0.006, rot: [0.05, 0.3, 0.08] })
    },
  },
  radio: {
    offset: [0, 0.03, 0],
    depth: 0.045,
    grip: AROUND_CUP,
    pitch: -0.25,
    draw: (kit) => {
      kit.box('#1b1e24', [0.055, 0.12, 0.034], [0, 0, 0], { r: 0.008 })
      kit.cyl('#1b1e24', 0.006, 0.008, 0.11, [0.016, 0.11, 0], { seg: 8 })
      for (let i = 0; i < 4; i += 1) kit.box('#4b5560', [0.036, 0.005, 0.002], [0, 0.025 - i * 0.012, -0.018])
      kit.ball('#22c55e', 0.004, [-0.017, 0.05, -0.016], { seg: 6 })
    },
  },
  bread: {
    offset: [0, 0.02, 0.01],
    depth: 0.045,
    grip: AROUND_CUP,
    pitch: 0.2,
    draw: (kit) => {
      kit.ball('#c98a45', 0.03, [0, 0.012, 0], { scale: [1.2, 1, 2] })
      kit.ball('#e6b06b', 0.02, [0, 0.026, 0.004], { scale: [1.4, 1, 2.5] })
      kit.box('#f4f1ea', [0.07, 0.03, 0.06], [0, -0.012, -0.02], { r: 0.008 })
    },
  },
}

const templates = new Map<HandPropKind, THREE.Group>()

/** Small objects an agent holds, kept level in the hand while the arm moves. */
export class HandProps {
  private readonly owner: THREE.Object3D
  private readonly hands: { left: THREE.Object3D; right: THREE.Object3D }
  private readonly made = new Map<HandPropKind, THREE.Group>()
  private readonly palmPos = new THREE.Vector3()
  private readonly otherPos = new THREE.Vector3()
  current: HandPropKind | null = null

  constructor(owner: THREE.Object3D, left: THREE.Object3D, right: THREE.Object3D) {
    this.owner = owner
    this.hands = { left, right }
  }

  /** How the fingers of either hand close around the current object */
  grip(left: boolean): Grip {
    const spec = this.current && SPECS[this.current]
    return spec && (!left || spec.gripBoth) ? spec.grip : RELAXED
  }

  show(kind: HandPropKind | null): void {
    if (kind === this.current) return
    if (this.current) this.made.get(this.current)!.visible = false
    this.current = kind
    if (!kind) return
    let prop = this.made.get(kind)
    if (!prop) {
      let template = templates.get(kind)
      if (!template) {
        const kit = new Kit()
        SPECS[kind].draw(kit)
        template = kit.build(`prop_${kind}`)
        templates.set(kind, template)
      }
      prop = template.clone()
      this.made.set(kind, prop)
      if (SPECS[kind].inHand) {
        // Its back lies on the fingers, its long side along the hand, and its front faces out of the palm
        prop.position.set(-SPECS[kind].depth!, HAND_MIDDLE - 0.022, -0.006)
        prop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)))
        this.hands.right.add(prop)
      } else this.owner.add(prop)
    }
    prop.visible = true
  }

  /** Call after the arms have been posed. */
  follow(tilt?: { pitch: number; roll: number }): void {
    if (!this.current) return
    const { offset, pitch, bothHands, depth = PALM_DEPTH, inHand } = SPECS[this.current]
    if (inHand) return
    const prop = this.made.get(this.current)!
    const { left, right } = this.hands
    this.owner.updateWorldMatrix(true, false)
    right.updateWorldMatrix(true, false)
    this.owner.worldToLocal(right.localToWorld(this.palmPos.set(-depth, HAND_MIDDLE, 0)))
    if (bothHands) {
      left.updateWorldMatrix(true, false)
      this.palmPos.add(this.owner.worldToLocal(left.localToWorld(this.otherPos.set(depth, HAND_MIDDLE, 0)))).multiplyScalar(0.5)
    }
    prop.position.set(this.palmPos.x + offset[0], this.palmPos.y + offset[1], this.palmPos.z + offset[2])
    prop.rotation.set(pitch + (tilt?.pitch ?? 0), 0, tilt?.roll ?? 0)
  }
}

export function disposeHandProps(): void {
  for (const template of templates.values()) {
    template.traverse((o) => (o as THREE.Mesh).geometry?.dispose())
  }
  templates.clear()
}
