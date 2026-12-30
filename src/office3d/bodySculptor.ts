import * as THREE from 'three'
import { joinGeometries, paintGeometry } from './kit'
import { BODY } from './pose'
import { getRoundedBoxGeometry } from './props'

export const BONE = {
  hips: 0,
  spine: 1,
  head: 2,
  upperArmL: 3,
  foreArmL: 4,
  handL: 5,
  upperArmR: 6,
  foreArmR: 7,
  handR: 8,
  thighL: 9,
  shinL: 10,
  thighR: 11,
  shinR: 12,
  knucklesL: 13,
  tipsL: 14,
  thumbL: 15,
  knucklesR: 16,
  tipsR: 17,
  thumbR: 18,
} as const

export type BoneIndex = (typeof BONE)[keyof typeof BONE]

/** Elbow to wrist; the palm is a little further, at BODY.foreArm */
export const WRIST = 0.225

/** Rest position of every bone and its parent, in body space. */
export function makeRig(shoulderX: number): readonly { parent: number; at: Triple }[] {
  const elbowY = BODY.shoulderY - BODY.upperArm
  const kneeY = BODY.hipY - BODY.thigh
  const arm = (x: number, upper: number) => [
    { parent: BONE.spine, at: [x, BODY.shoulderY, 0] as const },
    { parent: upper, at: [x, elbowY, 0] as const },
    { parent: upper + 1, at: [x, elbowY - WRIST, 0] as const },
  ]
  const leg = (x: number, thigh: number) => [
    { parent: BONE.hips, at: [x, BODY.hipY, 0] as const },
    { parent: thigh, at: [x, kneeY, 0] as const },
  ]
  // Fingers bend at the knuckles and once more halfway; the thumb swings over the palm
  const fingers = (x: number, hand: number, knuckles: number) => {
    const wristY = elbowY - WRIST
    const palm = -Math.sign(x)
    return [
      { parent: hand, at: [x + palm * 0.002, wristY - 0.078, 0] as const },
      { parent: knuckles, at: [x + palm * 0.01, wristY - 0.107, 0] as const },
      { parent: hand, at: [x + palm * 0.004, wristY - 0.024, 0.022] as const },
    ]
  }
  return [
    { parent: -1, at: [0, BODY.hipY, 0] },
    { parent: BONE.hips, at: [0, BODY.spineY, 0] },
    { parent: BONE.spine, at: [0, BODY.neckY, 0] },
    ...arm(-shoulderX, BONE.upperArmL),
    ...arm(shoulderX, BONE.upperArmR),
    ...leg(-BODY.hipX, BONE.thighL),
    ...leg(BODY.hipX, BONE.thighR),
    ...fingers(-shoulderX, BONE.handL, BONE.knucklesL),
    ...fingers(shoulderX, BONE.handR, BONE.knucklesR),
  ]
}

export type Triple = readonly [number, number, number]

/** One horizontal cross-section of a loft: an oval around (x, z) at height y. */
export interface Ring {
  y: number
  rx: number
  rz: number
  x?: number
  z?: number
  /** Half of the opening at the front, in radians */
  gap?: number
}

/** `from` above the joint, `to` below it, mixed over `soft` metres to either side so the surface bends smoothly. */
export interface Joint {
  y: number
  soft: number
  from: BoneIndex
  to: BoneIndex
}

type Skin = BoneIndex | readonly Joint[]

const step = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

/** Builds one coloured, softly weighted body mesh out of ovals, tubes, and rounded shapes. */
export class BodySculptor {
  private readonly parts: THREE.BufferGeometry[] = []
  private readonly skins: { skin: Skin; count: number }[] = []

  part(skin: Skin, color: string, geometry: THREE.BufferGeometry, at: Triple = [0, 0, 0], rot: Triple = [0, 0, 0], scale: Triple = [1, 1, 1]): this {
    geometry.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(...scale),
      ),
    )
    paintGeometry(geometry, color)
    // Optional shading per vertex, multiplied into the colour
    const tint = geometry.getAttribute('tint')
    if (tint) {
      const paint = geometry.getAttribute('color')
      for (let i = 0; i < tint.count; i += 1) paint.setXYZ(i, paint.getX(i) * tint.getX(i), paint.getY(i) * tint.getY(i), paint.getZ(i) * tint.getZ(i))
    }
    this.parts.push(geometry)
    this.skins.push({ skin, count: geometry.getAttribute('position').count })
    return this
  }

  ball(skin: Skin, color: string, at: Triple, radii: Triple, seg = 12, rot: Triple = [0, 0, 0]): this {
    return this.part(skin, color, new THREE.SphereGeometry(1, seg, Math.max(5, Math.round(seg * 0.75))), at, rot, radii)
  }

  box(skin: Skin, color: string, at: Triple, size: Triple, rot: Triple = [0, 0, 0], radius = 0.01): this {
    return this.part(skin, color, getRoundedBoxGeometry(...size, radius).clone(), at, rot)
  }

  tube(skin: Skin, color: string, points: readonly Triple[], radius: number, seg = 5): this {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    return this.part(skin, color, new THREE.TubeGeometry(curve, points.length * 3, radius, seg))
  }

  /** Smooth skin over a stack of ovals listed from the top down; `closed` rounds off both ends. */
  loft(skin: Skin, color: string, rings: readonly Ring[], seg = 16, closed = true): this {
    return this.part(skin, color, loftGeometry(rings, seg, closed))
  }

  finish(): THREE.BufferGeometry {
    const geometry = joinGeometries(this.parts, true)
    const position = geometry.getAttribute('position')
    const skinIndex = new Uint16Array(position.count * 4)
    const skinWeight = new Float32Array(position.count * 4)
    let v = 0
    for (const { skin, count } of this.skins) {
      for (let i = 0; i < count; i += 1, v += 1) {
        if (typeof skin === 'number') {
          skinIndex[v * 4] = skin
          skinWeight[v * 4] = 1
          continue
        }
        const y = position.getY(v)
        // Joints are listed from the top down: the last one whose blend has begun decides
        let joint = skin[0]!
        for (const next of skin) if (y < next.y + next.soft) joint = next
        const below = step((joint.y + joint.soft - y) / (joint.soft * 2))
        skinIndex[v * 4] = joint.from
        skinWeight[v * 4] = 1 - below
        skinIndex[v * 4 + 1] = joint.to
        skinWeight[v * 4 + 1] = below
      }
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4))
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4))
    for (const part of this.parts) part.dispose()
    return geometry
  }
}

export function loftGeometry(rings: readonly Ring[], seg: number, closed: boolean): THREE.BufferGeometry {
  const columns = seg + 1
  const points: number[] = []
  const faces: number[] = []
  for (const { y, rx, rz, x = 0, z = 0, gap = 0 } of rings) {
    for (let c = 0; c < columns; c += 1) {
      // From the front around over +x
      const angle = gap + (c / seg) * (Math.PI * 2 - gap * 2)
      points.push(x + Math.sin(angle) * rx, y, z + Math.cos(angle) * rz)
    }
  }
  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let c = 0; c < seg; c += 1) {
      const a = r * columns + c
      const d = a + columns
      faces.push(a, d, a + 1, a + 1, d, d + 1)
    }
  }
  if (closed) {
    const cap = (ring: number, flip: boolean) => {
      const { y, x = 0, z = 0, rx } = rings[ring]!
      const middle = points.length / 3
      points.push(x, y + (flip ? -1 : 1) * rx * 0.28, z)
      for (let c = 0; c < seg; c += 1) {
        const a = ring * columns + c
        faces.push(middle, flip ? a + 1 : a, flip ? a : a + 1)
      }
    }
    cap(0, false)
    cap(rings.length - 1, true)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  // Close the seam at the front
  const normal = geometry.getAttribute('normal')
  rings.forEach(({ gap = 0 }, r) => {
    if (gap > 0) return
    const [a, b] = [r * columns, r * columns + seg]
    const sum = new THREE.Vector3().fromBufferAttribute(normal, a).add(new THREE.Vector3().fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, sum.x, sum.y, sum.z)
    normal.setXYZ(b, sum.x, sum.y, sum.z)
  })
  return geometry
}

export function shade(hex: string, amount: number): string {
  const color = new THREE.Color(hex)
  color.offsetHSL(0, 0, amount)
  return `#${color.getHexString()}`
}

export function blend(from: string, to: string, share: number): string {
  return `#${new THREE.Color(from).lerp(new THREE.Color(to), share).getHexString()}`
}
