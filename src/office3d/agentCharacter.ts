import * as THREE from 'three'
import type { AgentStatus } from '../domain/types'
import type { ManagedAgentNavState } from './agentNavigation'
import { joinGeometries, paintGeometry } from './kit'
import { getRoundedBoxGeometry } from './props'

interface AgentAppearance {
  shirt: string
  pants: string
  accent: string
}

const TEAM_APPEARANCES: Record<string, AgentAppearance> = {
  orchestrator: {
    shirt: '#175940',
    pants: '#1e293b',
    accent: '#d4a656',
  },
  'room-video': {
    shirt: '#c2410c',
    pants: '#1f2937',
    accent: '#fb923c',
  },
  'room-3d-uiux': {
    shirt: '#2563eb',
    pants: '#283446',
    accent: '#60a5fa',
  },
  'room-dokumen': {
    shirt: '#b45309',
    pants: '#1e293b',
    accent: '#fbbf24',
  },
  'room-software-iot': {
    shirt: '#0369a1',
    pants: '#1e293b',
    accent: '#38bdf8',
  },
  'room-research': {
    shirt: '#0f766e',
    pants: '#273240',
    accent: '#2dd4bf',
  },
  'room-supervisor': {
    shirt: '#4f46e5',
    pants: '#262b40',
    accent: '#a5b4fc',
  },
  'room-file-manager': {
    shirt: '#475569',
    pants: '#1e293b',
    accent: '#94a3b8',
  },
  'room-release': {
    shirt: '#047857',
    pants: '#1f2937',
    accent: '#34d399',
  },
  'room-security': {
    shirt: '#b91c1c',
    pants: '#18181b',
    accent: '#fca5a5',
  },
}

type HairStyle = 'side-part' | 'crop' | 'quiff' | 'bob' | 'bun' | 'long' | 'curly' | 'hijab'
type Outfit = 'suit' | 'shirt' | 'hoodie' | 'polo' | 'vest' | 'cardigan'

interface PersonalLook {
  hairStyle: HairStyle
  hair: string
  skin: string
  outfit: Outfit
  glasses?: boolean
  headset?: boolean
  beard?: boolean
}

/** Everyone gets their own silhouette, so agents can be told apart without reading the name tag. */
const PERSONAL_LOOKS: readonly PersonalLook[] = [
  { hairStyle: 'side-part', hair: '#1a1d22', skin: '#d9a17c', outfit: 'suit' },
  { hairStyle: 'crop', hair: '#17181c', skin: '#b9805a', outfit: 'vest', glasses: true },
  { hairStyle: 'quiff', hair: '#2b1e16', skin: '#dca985', outfit: 'hoodie', headset: true },
  { hairStyle: 'bob', hair: '#3a2417', skin: '#ecc3a0', outfit: 'cardigan' },
  { hairStyle: 'hijab', hair: '#d8c3a5', skin: '#e3b08c', outfit: 'cardigan', glasses: true },
  { hairStyle: 'curly', hair: '#241a16', skin: '#c08a63', outfit: 'hoodie' },
  { hairStyle: 'crop', hair: '#1c1b1f', skin: '#d39b76', outfit: 'polo', headset: true, beard: true },
  { hairStyle: 'long', hair: '#4a2c18', skin: '#eec6aa', outfit: 'shirt' },
  { hairStyle: 'bun', hair: '#2a1c17', skin: '#d9a17c', outfit: 'shirt', glasses: true },
  { hairStyle: 'side-part', hair: '#3a2417', skin: '#c9946e', outfit: 'vest' },
  { hairStyle: 'quiff', hair: '#1e1a1a', skin: '#e2b294', outfit: 'polo' },
  { hairStyle: 'crop', hair: '#141518', skin: '#a9714c', outfit: 'suit', beard: true },
  { hairStyle: 'hijab', hair: '#3f4a78', skin: '#e8bd9b', outfit: 'suit' },
]

/** Bone lengths and joint heights in metres; soles touch y = 0 when standing. */
const BODY = {
  hipY: 0.92,
  hipX: 0.088,
  thigh: 0.42,
  shin: 0.42,
  spineY: 0.98,
  shoulderY: 1.385,
  shoulderX: 0.188,
  upperArm: 0.27,
  foreArm: 0.29,
  neckY: 1.45,
} as const

const SEATED_HIP_Y = 0.545
/** Where the palms rest while typing, relative to the feet: over the keyboard on the desk. */
const TYPING_HAND = { y: 0.8, z: 0.46 } as const

const BONE = {
  hips: 0,
  spine: 1,
  head: 2,
  upperArmL: 3,
  foreArmL: 4,
  upperArmR: 5,
  foreArmR: 6,
  thighL: 7,
  shinL: 8,
  thighR: 9,
  shinR: 10,
} as const

type BoneIndex = (typeof BONE)[keyof typeof BONE]

/** Rest position of every bone and its parent, in body space. */
const RIG: readonly { parent: number; at: readonly [number, number, number] }[] = [
  { parent: -1, at: [0, BODY.hipY, 0] },
  { parent: BONE.hips, at: [0, BODY.spineY, 0] },
  { parent: BONE.spine, at: [0, BODY.neckY, 0] },
  { parent: BONE.spine, at: [-BODY.shoulderX, BODY.shoulderY, 0] },
  { parent: BONE.upperArmL, at: [-BODY.shoulderX, BODY.shoulderY - BODY.upperArm, 0] },
  { parent: BONE.spine, at: [BODY.shoulderX, BODY.shoulderY, 0] },
  { parent: BONE.upperArmR, at: [BODY.shoulderX, BODY.shoulderY - BODY.upperArm, 0] },
  { parent: BONE.hips, at: [-BODY.hipX, BODY.hipY, 0] },
  { parent: BONE.thighL, at: [-BODY.hipX, BODY.hipY - BODY.thigh, 0] },
  { parent: BONE.hips, at: [BODY.hipX, BODY.hipY, 0] },
  { parent: BONE.thighR, at: [BODY.hipX, BODY.hipY - BODY.thigh, 0] },
]

type Triple = readonly [number, number, number]

/** Assembles one coloured, rigidly weighted body mesh out of simple rounded shapes. */
class BodySculptor {
  private readonly parts: THREE.BufferGeometry[] = []
  private readonly bones: { bone: number; count: number }[] = []

  part(bone: BoneIndex, color: string, geometry: THREE.BufferGeometry, at: Triple, rot: Triple = [0, 0, 0], scale: Triple = [1, 1, 1]): this {
    geometry.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(...scale),
      ),
    )
    this.parts.push(paintGeometry(geometry, color))
    this.bones.push({ bone, count: geometry.getAttribute('position').count })
    return this
  }

  ball(bone: BoneIndex, color: string, at: Triple, radii: Triple, seg = 12, rot: Triple = [0, 0, 0]): this {
    return this.part(bone, color, new THREE.SphereGeometry(1, seg, Math.max(5, Math.round(seg * 0.75))), at, rot, radii)
  }

  /** Tapered limb hanging down from `top`. */
  limb(bone: BoneIndex, color: string, top: Triple, length: number, rTop: number, rBottom: number): this {
    const profile = [
      new THREE.Vector2(0, -length - rBottom * 0.85),
      new THREE.Vector2(rBottom * 0.72, -length - rBottom * 0.55),
      new THREE.Vector2(rBottom, -length),
      new THREE.Vector2(rTop * 0.55 + rBottom * 0.5, -length * 0.45),
      new THREE.Vector2(rTop, 0),
      new THREE.Vector2(rTop * 0.72, rTop * 0.62),
      new THREE.Vector2(0, rTop * 0.95),
    ]
    return this.part(bone, color, new THREE.LatheGeometry(profile, 10), top)
  }

  /** Upright solid of revolution, flattened front to back. */
  lathe(bone: BoneIndex, color: string, profile: readonly (readonly [number, number])[], depth: number, seg = 18, at: Triple = [0, 0, 0]): this {
    const points = profile.map(([r, y]) => new THREE.Vector2(r, y))
    return this.part(bone, color, new THREE.LatheGeometry(points, seg), at, [0, 0, 0], [1, 1, depth])
  }

  box(bone: BoneIndex, color: string, at: Triple, size: Triple, rot: Triple = [0, 0, 0], radius = 0.01): this {
    return this.part(bone, color, getRoundedBoxGeometry(...size, radius).clone(), at, rot)
  }

  tube(bone: BoneIndex, color: string, points: readonly Triple[], radius: number, seg = 5): this {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    return this.part(bone, color, new THREE.TubeGeometry(curve, points.length * 3, radius, seg), [0, 0, 0])
  }

  finish(): THREE.BufferGeometry {
    const geometry = joinGeometries(this.parts, true)
    const count = geometry.getAttribute('position').count
    const skinIndex = new Uint16Array(count * 4)
    const skinWeight = new Float32Array(count * 4)
    let v = 0
    for (const { bone, count: partCount } of this.bones) {
      for (let i = 0; i < partCount; i += 1, v += 1) {
        skinIndex[v * 4] = bone
        skinWeight[v * 4] = 1
      }
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4))
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4))
    for (const part of this.parts) part.dispose()
    return geometry
  }
}

function shade(hex: string, amount: number): string {
  const color = new THREE.Color(hex)
  color.offsetHSL(0, 0, amount)
  return `#${color.getHexString()}`
}

function sculptLegs(b: BodySculptor, pants: string): void {
  const sides = [
    { x: -BODY.hipX, thigh: BONE.thighL, shin: BONE.shinL },
    { x: BODY.hipX, thigh: BONE.thighR, shin: BONE.shinR },
  ]
  const kneeY = BODY.hipY - BODY.thigh
  for (const { x, thigh, shin } of sides) {
    b.limb(thigh, pants, [x, BODY.hipY, 0], BODY.thigh, 0.088, 0.062)
    b.limb(shin, pants, [x, kneeY, 0], BODY.shin - 0.05, 0.063, 0.05)
    // Trouser hem, sock, and a leather shoe with a pale sole
    b.part(shin, shade(pants, -0.03), new THREE.CylinderGeometry(0.056, 0.06, 0.035, 10), [x, 0.115, 0])
    b.ball(shin, '#3a2c24', [x, 0.055, 0.05], [0.046, 0.042, 0.115], 12)
    b.ball(shin, '#3a2c24', [x, 0.07, -0.02], [0.044, 0.05, 0.056], 10)
    b.box(shin, '#8f8171', [x, 0.018, 0.045], [0.074, 0.022, 0.205], [0, 0, 0], 0.01)
  }
}

function sculptTorso(b: BodySculptor, look: AgentAppearance, person: PersonalLook): void {
  const { shirt, pants, accent } = look
  const outer = person.outfit === 'suit' ? shade(pants, 0.035) : shirt
  const inner = person.outfit === 'suit' || person.outfit === 'vest' || person.outfit === 'cardigan' ? '#f1efe9' : shirt

  // Pelvis and belt
  b.ball(BONE.hips, pants, [0, 0.925, 0], [0.152, 0.1, 0.112], 16)
  b.lathe(BONE.hips, '#2a211b', [[0.142, 0.965], [0.146, 0.975], [0.146, 1.0], [0.14, 1.005]], 0.72)
  b.box(BONE.hips, '#c8a35a', [0, 0.985, 0.106], [0.034, 0.026, 0.008], [0, 0, 0], 0.003)

  const torso: [number, number][] = [
    [0.137, 0.985], [0.142, 1.03], [0.147, 1.12], [0.165, 1.23],
    [0.182, 1.32], [0.176, 1.375], [0.135, 1.42], [0.085, 1.448], [0.062, 1.46],
  ]
  b.lathe(BONE.spine, inner, torso, 0.7, 20)

  if (person.outfit === 'suit' || person.outfit === 'cardigan' || person.outfit === 'vest') {
    // Open front layer: a slightly larger shell that leaves a V of shirt visible
    const gap = person.outfit === 'cardigan' ? 0.62 : 0.42
    const points = torso.slice(0, 7).map(([r, y]) => new THREE.Vector2(r + 0.012, y - (y < 1 ? 0.05 : 0)))
    const shell = new THREE.LatheGeometry(points, 22, gap / 2, Math.PI * 2 - gap)
    b.part(BONE.spine, person.outfit === 'vest' ? shade(pants, 0.06) : outer, shell, [0, 0, 0], [0, 0, 0], [1, 1, 0.7])
  }
  if (person.outfit === 'suit') {
    for (const side of [-1, 1]) {
      b.box(BONE.spine, shade(outer, 0.05), [side * 0.06, 1.3, 0.13], [0.042, 0.2, 0.012], [-0.12, side * 0.25, side * -0.2], 0.005)
    }
    b.box(BONE.spine, accent, [0, 1.27, 0.132], [0.032, 0.23, 0.01], [-0.12, 0, 0], 0.004)
    b.box(BONE.spine, shade(accent, -0.08), [0, 1.395, 0.108], [0.04, 0.032, 0.018], [-0.5, 0, 0], 0.006)
  }
  if (person.outfit === 'hoodie') {
    b.part(BONE.spine, shade(shirt, -0.05), new THREE.TorusGeometry(0.088, 0.034, 8, 16), [0, 1.44, -0.03], [Math.PI / 2 - 0.35, 0, 0], [1, 1, 0.9])
    b.box(BONE.spine, shade(shirt, -0.05), [0, 1.09, 0.098], [0.19, 0.1, 0.02], [0, 0, 0], 0.009)
    for (const side of [-1, 1]) b.tube(BONE.spine, '#f1efe9', [[side * 0.035, 1.42, 0.092], [side * 0.04, 1.36, 0.128], [side * 0.036, 1.29, 0.134]], 0.0045)
  } else {
    // Collar points
    const collar = inner === shirt ? shade(shirt, 0.06) : inner
    for (const side of [-1, 1]) {
      b.box(BONE.spine, collar, [side * 0.036, 1.435, 0.06], [0.06, 0.036, 0.014], [-0.65, side * 0.3, side * 0.42], 0.005)
    }
    b.part(BONE.spine, collar, new THREE.CylinderGeometry(0.06, 0.068, 0.04, 20, 1, true), [0, 1.458, -0.004])
  }
  if (person.outfit === 'shirt' || person.outfit === 'polo') {
    b.box(BONE.spine, shade(shirt, 0.05), [0, 1.24, 0.119], [0.026, 0.3, 0.008], [-0.1, 0, 0], 0.003)
    const buttons = person.outfit === 'polo' ? [1.38, 1.34] : [1.36, 1.29, 1.22, 1.15]
    for (const y of buttons) b.ball(BONE.spine, '#f4f1ea', [0, y, 0.105 + (1.38 - y) * 0.09 + 0.012], [0.006, 0.006, 0.004], 6)
  }
  if (person.outfit !== 'suit') {
    // Lanyard with the team-coloured ID card
    for (const side of [-1, 1]) b.tube(BONE.spine, accent, [[side * 0.05, 1.44, 0.055], [side * 0.045, 1.36, 0.128], [0.006 * side, 1.22, 0.135]], 0.0045)
    b.box(BONE.spine, '#f8f8f5', [0, 1.175, 0.128], [0.058, 0.08, 0.008], [-0.05, 0, 0], 0.003)
    b.box(BONE.spine, accent, [0, 1.2, 0.133], [0.05, 0.018, 0.004], [-0.05, 0, 0], 0.001)
  }

  const shortSleeve = person.outfit === 'polo'
  const sleeve = person.outfit === 'vest' ? inner : outer
  const arms = [
    { x: -BODY.shoulderX, upper: BONE.upperArmL, fore: BONE.foreArmL, side: -1 },
    { x: BODY.shoulderX, upper: BONE.upperArmR, fore: BONE.foreArmR, side: 1 },
  ]
  const elbowY = BODY.shoulderY - BODY.upperArm
  const wristY = elbowY - 0.225
  for (const { x, upper, fore, side } of arms) {
    b.limb(upper, sleeve, [x, BODY.shoulderY, 0], shortSleeve ? 0.13 : BODY.upperArm, 0.054, shortSleeve ? 0.056 : 0.045)
    if (shortSleeve) b.limb(upper, person.skin, [x, BODY.shoulderY - 0.1, 0], BODY.upperArm - 0.1, 0.042, 0.038)
    b.limb(fore, shortSleeve ? person.skin : sleeve, [x, elbowY, 0], 0.2, 0.044, 0.031)
    if (!shortSleeve) b.part(fore, shade(sleeve, 0.08), new THREE.CylinderGeometry(0.035, 0.035, 0.026, 10), [x, wristY, 0])
    if (side < 0) {
      b.part(fore, '#22262d', new THREE.CylinderGeometry(0.036, 0.036, 0.018, 12), [x, wristY + 0.024, 0])
      b.box(fore, '#d7dde4', [x - 0.036, wristY + 0.024, 0], [0.008, 0.03, 0.03], [0, 0, 0], 0.003)
    }
    // Palm, four fingers, and a thumb
    b.ball(fore, person.skin, [x, wristY - 0.05, 0], [0.019, 0.04, 0.033], 10)
    for (let f = 0; f < 4; f += 1) {
      b.ball(fore, person.skin, [x, wristY - 0.1 + Math.abs(f - 1.4) * 0.006, -0.024 + f * 0.016], [0.0088, 0.034, 0.0088], 6)
    }
    b.ball(fore, person.skin, [x, wristY - 0.058, 0.036], [0.0095, 0.028, 0.011], 6, [-0.55, 0, 0])
  }
}

const HEAD_Y = 1.605

/** One smooth egg: round skull that narrows into cheeks and a soft chin. */
function makeSkullGeometry(beardOnly = false): THREE.BufferGeometry {
  const geometry = beardOnly
    ? new THREE.SphereGeometry(1.05, 20, 8, 0, Math.PI, Math.PI * 0.66, Math.PI * 0.34)
    : new THREE.SphereGeometry(1, 28, 20)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i += 1) {
    const y = position.getY(i)
    const low = Math.max(0, -y)
    const taper = 1 - 0.3 * low * low
    const chin = position.getZ(i) > 0 ? 0.02 * low : 0
    position.setXYZ(
      i,
      position.getX(i) * 0.108 * taper,
      HEAD_Y + 0.004 + y * (y > 0 ? 0.13 : 0.138),
      position.getZ(i) * 0.118 * taper + chin,
    )
  }
  geometry.computeVertexNormals()
  return geometry
}

function sculptHead(b: BodySculptor, person: PersonalLook, accent: string): void {
  const { skin, hair, hairStyle } = person
  const h = BONE.head
  const shadowSkin = shade(skin, -0.05)
  b.part(h, shadowSkin, new THREE.CylinderGeometry(0.043, 0.044, 0.1, 14), [0, 1.48, -0.004])
  b.part(h, skin, makeSkullGeometry(), [0, 0, 0])

  for (const side of [-1, 1]) {
    b.ball(h, '#fbfaf7', [side * 0.04, HEAD_Y + 0.002, 0.1], [0.0215, 0.0165, 0.013], 10)
    b.ball(h, '#2a1a12', [side * 0.039, HEAD_Y + 0.001, 0.109], [0.0115, 0.0125, 0.0065], 8)
    b.ball(h, '#ffffff', [side * 0.036, HEAD_Y + 0.006, 0.1145], [0.0033, 0.0033, 0.002], 5)
    b.box(h, hairStyle === 'hijab' ? '#3a2a20' : shade(hair, 0.02), [side * 0.041, HEAD_Y + 0.031, 0.108], [0.043, 0.0085, 0.009], [-0.15, side * 0.3, side * -0.12], 0.0035)
    if (hairStyle !== 'hijab') {
      b.ball(h, skin, [side * 0.109, HEAD_Y - 0.008, -0.004], [0.014, 0.029, 0.02], 8)
      b.ball(h, shadowSkin, [side * 0.116, HEAD_Y - 0.008, 0], [0.008, 0.017, 0.011], 6)
    }
  }
  b.ball(h, shade(skin, -0.025), [0, HEAD_Y - 0.03, 0.117], [0.0135, 0.02, 0.0165], 8)
  // A small smile
  b.tube(h, '#a4584a', [[-0.026, HEAD_Y - 0.066, 0.099], [0, HEAD_Y - 0.073, 0.107], [0.026, HEAD_Y - 0.066, 0.099]], 0.0042)

  if (person.beard) {
    b.part(h, shade(hair, 0.03), makeSkullGeometry(true), [0, 0, 0])
    b.box(h, shade(hair, 0.03), [0, HEAD_Y - 0.052, 0.109], [0.054, 0.0085, 0.009], [0, 0, 0], 0.004)
  }
  sculptHair(b, hairStyle, hair)

  if (person.glasses) {
    for (const side of [-1, 1]) {
      b.part(h, '#1b1e24', new THREE.TorusGeometry(0.028, 0.0035, 6, 18), [side * 0.041, HEAD_Y, 0.122], [0, side * 0.12, 0], [1.08, 0.9, 1])
      if (hairStyle !== 'hijab') b.tube(h, '#1b1e24', [[side * 0.071, HEAD_Y + 0.004, 0.116], [side * 0.104, HEAD_Y + 0.006, 0.06], [side * 0.112, HEAD_Y + 0.004, 0]], 0.003)
    }
    b.tube(h, '#1b1e24', [[-0.012, HEAD_Y + 0.003, 0.125], [0, HEAD_Y + 0.007, 0.128], [0.012, HEAD_Y + 0.003, 0.125]], 0.003)
  }
  if (person.headset) {
    const band = new THREE.TorusGeometry(0.128, 0.0085, 6, 20, Math.PI)
    b.part(h, '#20242b', band, [0, HEAD_Y + 0.012, -0.006], [0, 0, 0], [1, 1.12, 1])
    for (const side of [-1, 1]) {
      b.part(h, '#20242b', new THREE.CylinderGeometry(0.037, 0.037, 0.026, 14), [side * 0.126, HEAD_Y - 0.006, -0.004], [0, 0, Math.PI / 2])
      b.part(h, accent, new THREE.CylinderGeometry(0.023, 0.023, 0.004, 12), [side * 0.141, HEAD_Y - 0.006, -0.004], [0, 0, Math.PI / 2])
    }
    b.tube(h, '#20242b', [[-0.128, HEAD_Y - 0.03, 0.01], [-0.105, HEAD_Y - 0.075, 0.075], [-0.05, HEAD_Y - 0.078, 0.112]], 0.0035)
    b.ball(h, '#20242b', [-0.045, HEAD_Y - 0.078, 0.114], [0.012, 0.008, 0.008], 8)
  }
}

/** Skull cap covering the head down to `reach` (fraction of a half turn), tipped back off the forehead. */
function hairCap(b: BodySculptor, color: string, radii: Triple, reach: number, tilt: number): void {
  const cap = new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * reach)
  b.part(BONE.head, color, cap, [0, HEAD_Y + 0.016, -0.001], [tilt, 0, 0], radii)
}

function sculptHair(b: BodySculptor, style: HairStyle, color: string): void {
  const h = BONE.head
  const light = shade(color, 0.035)
  switch (style) {
    case 'side-part':
      hairCap(b, color, [0.117, 0.13, 0.127], 0.52, -0.56)
      b.ball(h, light, [0.03, HEAD_Y + 0.112, 0.055], [0.088, 0.034, 0.07], 14, [0.25, 0, -0.28])
      b.ball(h, color, [-0.07, HEAD_Y + 0.1, 0.045], [0.045, 0.03, 0.06], 12, [0.2, 0, 0.5])
      break
    case 'crop':
      hairCap(b, color, [0.113, 0.127, 0.123], 0.5, -0.50)
      b.ball(h, light, [0, HEAD_Y + 0.112, 0.02], [0.082, 0.028, 0.09], 14)
      break
    case 'quiff':
      hairCap(b, color, [0.114, 0.128, 0.124], 0.5, -0.54)
      for (let i = 0; i < 5; i += 1) {
        b.ball(h, i % 2 ? light : color, [-0.06 + i * 0.03, HEAD_Y + 0.13 - Math.abs(i - 2) * 0.006, 0.066], [0.028, 0.03, 0.062], 10, [-0.5, (i - 2) * 0.12, 0])
      }
      break
    case 'curly':
      hairCap(b, color, [0.115, 0.129, 0.125], 0.52, -0.56)
      for (let i = 0; i < 30; i += 1) {
        // Fibonacci spread over the part of the skull behind the hairline
        const y = 1 - (i / 30) * 1.02
        const ring = Math.sqrt(Math.max(0, 1 - y * y))
        const angle = i * 2.39996
        const z = Math.sin(angle) * ring
        if (z > 0.62 && y < 0.55) continue
        b.ball(h, i % 3 ? color : light, [Math.cos(angle) * ring * 0.112, HEAD_Y + 0.03 + y * 0.112, z * 0.112 - 0.012], [0.036, 0.034, 0.036], 8)
      }
      break
    case 'bob':
      hairCap(b, color, [0.12, 0.132, 0.129], 0.52, -0.54)
      b.ball(h, color, [0, HEAD_Y - 0.035, -0.05], [0.118, 0.115, 0.088], 16)
      for (const side of [-1, 1]) b.ball(h, color, [side * 0.104, HEAD_Y - 0.035, 0.012], [0.028, 0.1, 0.06], 12)
      b.ball(h, light, [0.02, HEAD_Y + 0.092, 0.082], [0.09, 0.034, 0.042], 12, [0.5, 0, -0.18])
      break
    case 'long':
      hairCap(b, color, [0.12, 0.132, 0.129], 0.52, -0.54)
      b.ball(h, color, [0, HEAD_Y - 0.1, -0.075], [0.112, 0.2, 0.062], 16)
      for (const side of [-1, 1]) {
        b.ball(h, color, [side * 0.106, HEAD_Y - 0.07, -0.004], [0.026, 0.13, 0.05], 12)
        b.ball(h, light, [side * 0.052, HEAD_Y + 0.094, 0.078], [0.062, 0.03, 0.042], 12, [0.5, 0, side * -0.45])
      }
      break
    case 'bun':
      hairCap(b, color, [0.116, 0.129, 0.125], 0.52, -0.54)
      b.ball(h, color, [0, HEAD_Y - 0.01, -0.052], [0.102, 0.1, 0.08], 14)
      b.ball(h, light, [0, HEAD_Y + 0.11, -0.105], [0.056, 0.052, 0.052], 14)
      b.part(h, '#c8a35a', new THREE.TorusGeometry(0.036, 0.007, 6, 14), [0, HEAD_Y + 0.082, -0.078], [0.85, 0, 0])
      break
    case 'hijab': {
      // Draped cloth: hood with an opening for the face, plus folds over the shoulders
      hairCap(b, color, [0.128, 0.142, 0.138], 0.52, -0.34)
      b.ball(h, color, [0, HEAD_Y - 0.035, -0.042], [0.126, 0.135, 0.105], 18)
      b.part(h, light, new THREE.TorusGeometry(0.1, 0.024, 8, 24), [0, HEAD_Y - 0.012, 0.052], [-0.08, 0, 0], [0.96, 1.16, 1.2])
      b.ball(h, color, [0, HEAD_Y - 0.15, 0.03], [0.1, 0.06, 0.085], 14)
      b.lathe(BONE.spine, color, [[0.188, 1.34], [0.186, 1.365], [0.15, 1.42], [0.1, 1.46], [0.085, 1.49]], 0.8, 20)
      b.ball(BONE.spine, light, [0.03, 1.385, 0.105], [0.09, 0.05, 0.03], 12, [0.3, 0, -0.35])
      break
    }
  }
}

function sculptBody(look: AgentAppearance, person: PersonalLook): THREE.BufferGeometry {
  const sculptor = new BodySculptor()
  sculptLegs(sculptor, look.pants)
  sculptTorso(sculptor, look, person)
  sculptHead(sculptor, person, look.accent)
  return sculptor.finish()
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

let sharedRingGeo: THREE.RingGeometry | null = null
let sharedBodyMat: THREE.MeshStandardMaterial | null = null
let sharedHitboxMat: THREE.MeshBasicMaterial | null = null

export function disposeCharacterSharedResources(): void {
  sharedRingGeo?.dispose()
  sharedBodyMat?.dispose()
  sharedHitboxMat?.dispose()
  sharedRingGeo = null
  sharedBodyMat = null
  sharedHitboxMat = null
}

interface Pose {
  hipY: number
  lean: number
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
}

const STANDING: Pose = {
  hipY: BODY.hipY,
  lean: 0,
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
}

const POSE_KEYS = Object.keys(STANDING) as (keyof Pose)[]

export class AgentCharacter {
  readonly group = new THREE.Group()
  readonly anchor = new THREE.Object3D()
  readonly hitbox: THREE.Mesh

  private readonly bones: THREE.Bone[]
  private readonly skeleton: THREE.Skeleton
  private readonly statusRing: THREE.Mesh
  private readonly statusRingMat: THREE.MeshBasicMaterial
  private readonly slotIndex: number
  private readonly pose: Pose = { ...STANDING }
  private lastElapsed: number | null = null
  private strideDistance = 0

  constructor(
    agentId: string,
    initialX: number,
    initialZ: number,
    initialFacing: number,
    slotIndex = 0,
    teamId?: string,
  ) {
    this.slotIndex = slotIndex
    this.group.name = `agent_${agentId}`
    this.group.position.set(initialX, 0, initialZ)
    this.group.rotation.y = initialFacing

    const look = TEAM_APPEARANCES[teamId ?? agentId] ?? TEAM_APPEARANCES.orchestrator!
    const person = PERSONAL_LOOKS[slotIndex % PERSONAL_LOOKS.length]!

    // One skinned mesh per person: 11 rigid body parts, a single draw call
    this.bones = RIG.map(({ parent, at }, i) => {
      const bone = new THREE.Bone()
      const origin = parent < 0 ? [0, 0, 0] : RIG[parent]!.at
      bone.position.set(at[0] - origin[0]!, at[1] - origin[1]!, at[2] - origin[2]!)
      bone.name = Object.keys(BONE)[i]!
      return bone
    })
    RIG.forEach(({ parent }, i) => {
      if (parent >= 0) this.bones[parent]!.add(this.bones[i]!)
    })
    sharedBodyMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
    const body = new THREE.SkinnedMesh(sculptBody(look, person), sharedBodyMat)
    body.name = 'body'
    body.castShadow = true
    body.receiveShadow = true
    // Poses move limbs outside the rest-pose bounds
    body.frustumCulled = false
    const root = this.bones[BONE.hips]!
    body.add(root)
    body.updateMatrixWorld(true)
    this.skeleton = new THREE.Skeleton(this.bones)
    body.bind(this.skeleton)
    // Slightly large heads keep faces and hairstyles readable from the overview camera
    this.bones[BONE.head]!.scale.setScalar(1.14)
    this.group.add(body)

    this.anchor.position.set(0, 1.98, 0)
    this.group.add(this.anchor)

    this.statusRingMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    })
    sharedRingGeo ??= new THREE.RingGeometry(0.4, 0.5, 28)
    this.statusRing = new THREE.Mesh(sharedRingGeo, this.statusRingMat)
    this.statusRing.rotation.x = -Math.PI / 2
    this.statusRing.position.y = 0.03
    this.statusRing.visible = false
    this.group.add(this.statusRing)

    // Single lightweight hitbox for ultra-fast raycast picking
    sharedHitboxMat ??= new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    this.hitbox = new THREE.Mesh(getRoundedBoxGeometry(0.68, 1.85, 0.56, 0.02), sharedHitboxMat)
    this.hitbox.position.y = 0.92
    this.hitbox.userData.agentId = agentId
    this.group.add(this.hitbox)
  }

  syncFromNav(nav: ManagedAgentNavState, elapsed: number, reducedMotion: boolean): void {
    const delta = this.lastElapsed === null ? 0 : Math.max(0, elapsed - this.lastElapsed)
    const first = this.lastElapsed === null
    this.lastElapsed = elapsed
    this.strideDistance += Math.hypot(nav.x - this.group.position.x, nav.z - this.group.position.z)

    this.group.position.set(nav.x, 0, nav.z)
    this.group.rotation.y = nav.facing
    this.updateStatusRing(nav.status)

    const target = this.targetPose(nav, reducedMotion ? 0 : elapsed, reducedMotion)
    // Ease between poses so sitting down and standing up read as movement
    const blend = first || reducedMotion ? 1 : 1 - Math.exp(-delta * 11)
    for (const key of POSE_KEYS) this.pose[key] += (target[key] - this.pose[key]) * blend
    this.applyPose()
  }

  getAnchorWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    return this.anchor.getWorldPosition(out)
  }

  dispose(): void {
    this.skeleton.dispose()
  }

  private targetPose(nav: ManagedAgentNavState, time: number, still: boolean): Pose {
    const phase = this.slotIndex * 0.7
    const breathe = still ? 0 : Math.sin(time * 1.9 + phase)
    const glance = still ? 0 : Math.sin(time * 0.43 + phase * 2.3)

    if (nav.walking && !still) return this.walkPose()

    if (nav.arrived && nav.seated) {
      const working = nav.status === 'working'
      const lean = working ? 0.1 : -0.06
      const pose: Pose = {
        ...STANDING,
        hipY: SEATED_HIP_Y,
        lean: lean + breathe * 0.006,
        headPitch: working ? 0.1 + glance * 0.03 : 0.16,
        headYaw: glance * (working ? 0.1 : 0.22),
        thighL: -1.5,
        thighR: -1.5,
        shinL: 1.46,
        shinR: 1.46,
      }
      if (working) {
        // Reach from the leaning shoulder to the keyboard, with quick alternating key presses
        const torso = BODY.shoulderY - BODY.spineY
        const shoulderY = SEATED_HIP_Y + (BODY.spineY - BODY.hipY) + torso * Math.cos(lean)
        const shoulderZ = torso * Math.sin(lean)
        const tap = (offset: number) => (still ? 0 : Math.max(0, Math.sin(time * 11 + offset)) * 0.016)
        const left = solveArm(TYPING_HAND.z - shoulderZ, shoulderY - TYPING_HAND.y - tap(phase))
        const right = solveArm(TYPING_HAND.z - shoulderZ, shoulderY - TYPING_HAND.y - tap(phase + 2.4))
        return {
          ...pose,
          shoulderL: left.shoulder - lean,
          shoulderR: right.shoulder - lean,
          elbowL: left.elbow,
          elbowR: right.elbow,
          armsIn: 0.2,
        }
      }
      // Off duty: hands resting on the lap
      return { ...pose, shoulderL: -0.32, shoulderR: -0.32, elbowL: -0.95, elbowR: -0.95, armsIn: 0.12 }
    }

    if (nav.status === 'waiting_approval') {
      // Presenting: one open hand gestures while the other stays at the side
      return {
        ...STANDING,
        headYaw: glance * 0.25,
        shoulderR: -0.55 + (still ? 0 : Math.sin(time * 2.6) * 0.2),
        elbowR: -1.25 + (still ? 0 : Math.sin(time * 3.4) * 0.25),
        shoulderL: -0.1,
        elbowL: -0.5,
      }
    }
    if (nav.status === 'error') {
      // Hand to the chin, looking down at the problem
      return { ...STANDING, headPitch: 0.24, headYaw: glance * 0.12, shoulderR: -0.75, elbowR: -2.2, shoulderL: -0.35, elbowL: -1.35, armsIn: 0.24 }
    }
    return {
      ...STANDING,
      hipY: BODY.hipY - 0.004,
      lean: breathe * 0.008,
      headYaw: glance * 0.3,
      shoulderL: 0.04 + breathe * 0.02,
      shoulderR: 0.04 - breathe * 0.02,
    }
  }

  /** Walk cycle driven by distance covered, so the feet do not slide when an agent slows down. */
  private walkPose(): Pose {
    const cycle = this.strideDistance * 4.6
    const swing = Math.sin(cycle)
    const bend = (offset: number) => 0.12 + Math.max(0, Math.cos(cycle + offset)) * 0.85
    return {
      ...STANDING,
      hipY: BODY.hipY - 0.028 + Math.abs(Math.cos(cycle)) * 0.024,
      lean: 0.05,
      thighL: -swing * 0.5 - 0.06,
      thighR: swing * 0.5 - 0.06,
      shinL: bend(0),
      shinR: bend(Math.PI),
      shoulderL: swing * 0.48,
      shoulderR: -swing * 0.48,
      elbowL: -0.5,
      elbowR: -0.5,
      armsIn: -0.04,
    }
  }

  private applyPose(): void {
    const { pose, bones } = this
    bones[BONE.hips]!.position.y = pose.hipY
    bones[BONE.spine]!.rotation.x = pose.lean
    bones[BONE.head]!.rotation.set(pose.headPitch - pose.lean, pose.headYaw, 0)
    bones[BONE.thighL]!.rotation.x = pose.thighL
    bones[BONE.thighR]!.rotation.x = pose.thighR
    bones[BONE.shinL]!.rotation.x = pose.shinL
    bones[BONE.shinR]!.rotation.x = pose.shinR
    bones[BONE.upperArmL]!.rotation.set(pose.shoulderL, 0, pose.armsIn)
    bones[BONE.upperArmR]!.rotation.set(pose.shoulderR, 0, -pose.armsIn)
    bones[BONE.foreArmL]!.rotation.x = pose.elbowL
    bones[BONE.foreArmR]!.rotation.x = pose.elbowR
    this.anchor.position.y = pose.hipY + 1.1
  }

  private updateStatusRing(status: AgentStatus): void {
    if (status === 'error') {
      this.statusRingMat.color.set('#dc2626')
      this.statusRing.visible = true
    } else if (status === 'waiting_approval') {
      this.statusRingMat.color.set('#7c3aed')
      this.statusRing.visible = true
    } else {
      this.statusRing.visible = false
    }
  }
}
