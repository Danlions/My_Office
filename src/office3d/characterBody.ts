import * as THREE from 'three'
import { BONE, BodySculptor, WRIST, blend, loftGeometry, shade, type BoneIndex, type Joint, type Ring, type Triple } from './bodySculptor'
import { sculptHead } from './characterHead'
import { isFeminine, type AgentAppearance, type PersonalLook } from './characterLooks'
import { joinGeometries } from './kit'
import { BODY } from './pose'

/** Distance of the shoulder joints from the spine */
export const shoulderWidth = (feminine: boolean): number => (feminine ? 0.168 : BODY.shoulderX)

const WAIST: readonly Joint[] = [{ y: 0.985, soft: 0.05, from: BONE.spine, to: BONE.hips }]

/** Half width, half depth, and forward shift of the trunk from the neck down to the hips */
const TORSO: Record<'m' | 'f', readonly Ring[]> = {
  m: [
    { y: 1.468, rx: 0.06, rz: 0.058, z: -0.012 },
    { y: 1.45, rx: 0.078, rz: 0.066, z: -0.012 },
    { y: 1.43, rx: 0.124, rz: 0.078, z: -0.01 },
    { y: 1.405, rx: 0.16, rz: 0.092, z: -0.006 },
    { y: 1.36, rx: 0.168, rz: 0.106, z: 0 },
    { y: 1.29, rx: 0.17, rz: 0.115, z: 0.006 },
    { y: 1.2, rx: 0.16, rz: 0.112, z: 0.006 },
    { y: 1.1, rx: 0.147, rz: 0.104, z: 0.004 },
    { y: 1.01, rx: 0.143, rz: 0.102, z: 0.002 },
    { y: 0.94, rx: 0.149, rz: 0.107, z: 0 },
    { y: 0.885, rx: 0.156, rz: 0.112, z: 0 },
  ],
  f: [
    { y: 1.465, rx: 0.05, rz: 0.052, z: -0.012 },
    { y: 1.448, rx: 0.066, rz: 0.06, z: -0.012 },
    { y: 1.428, rx: 0.107, rz: 0.07, z: -0.01 },
    { y: 1.402, rx: 0.142, rz: 0.083, z: -0.006 },
    { y: 1.355, rx: 0.148, rz: 0.098, z: 0.002 },
    { y: 1.285, rx: 0.147, rz: 0.114, z: 0.012 },
    { y: 1.21, rx: 0.135, rz: 0.102, z: 0.007 },
    { y: 1.11, rx: 0.121, rz: 0.09, z: 0.002 },
    { y: 1.01, rx: 0.131, rz: 0.096, z: 0 },
    { y: 0.94, rx: 0.15, rz: 0.108, z: -0.002 },
    { y: 0.885, rx: 0.158, rz: 0.114, z: -0.002 },
  ],
}

/** The trunk at any height, `out` metres larger */
function trunk(rings: readonly Ring[], y: number, out = 0, gap = 0): Ring {
  const i = Math.min(rings.length - 2, Math.max(0, rings.findIndex((r) => r.y <= y) - 1))
  const [a, b] = [rings[i]!, rings[i + 1]!]
  const t = Math.min(1, Math.max(0, (a.y - y) / (a.y - b.y)))
  const at = (key: 'rx' | 'rz' | 'z') => (a[key] ?? 0) + ((b[key] ?? 0) - (a[key] ?? 0)) * t
  return { y, rx: at('rx') + out, rz: at('rz') + out, z: at('z'), gap }
}

const front = (rings: readonly Ring[], x: number, y: number, out = 0): Triple => {
  const { rx, rz, z = 0 } = trunk(rings, y)
  return [x, y, z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + out]
}

function sculptLegs(b: BodySculptor, pants: string, person: PersonalLook, feminine: boolean): void {
  const kneeY = BODY.hipY - BODY.thigh
  const slim = feminine ? 0.94 : 1
  const sporty = person.outfit === 'hoodie' || person.outfit === 'polo'
  const shoe = sporty ? '#eceae4' : feminine ? '#4a2a2c' : '#3a2a20'
  const sole = sporty ? '#ffffff' : '#1d1613'
  for (const side of [-1, 1]) {
    const x = side * BODY.hipX
    const [thigh, shin] = side < 0 ? [BONE.thighL, BONE.shinL] : [BONE.thighR, BONE.shinR]
    const joints: Joint[] = [
      { y: BODY.hipY - 0.02, soft: 0.07, from: BONE.hips, to: thigh },
      { y: kneeY, soft: 0.055, from: thigh, to: shin },
    ]
    b.loft(joints, pants, [
      { y: 0.97, rx: 0.052, rz: 0.075, x: x * 0.82 },
      { y: 0.92, rx: 0.069, rz: 0.088, x: x * 0.86 },
      { y: 0.85, rx: 0.0785 * slim, rz: 0.093, x: x * 0.95 },
      { y: 0.75, rx: 0.077 * slim, rz: 0.088, x },
      { y: 0.63, rx: 0.067 * slim, rz: 0.076, x },
      { y: 0.55, rx: 0.061 * slim, rz: 0.068, x, z: 0.003 },
      { y: 0.5, rx: 0.059 * slim, rz: 0.066, x, z: 0.004 },
      { y: 0.45, rx: 0.058 * slim, rz: 0.064, x, z: 0 },
      { y: 0.36, rx: 0.058 * slim, rz: 0.066, x, z: -0.009 },
      { y: 0.22, rx: 0.052 * slim, rz: 0.058, x, z: -0.007 },
      { y: 0.11, rx: 0.05 * slim, rz: 0.057, x, z: -0.002 },
      { y: 0.092, rx: 0.051 * slim, rz: 0.058, x, z: -0.002 },
    ], 16)
    // Pressed crease, hem, sock
    if (!sporty) b.tube([joints[1]!], shade(pants, 0.035), [[x, 0.72, 0.0885], [x, 0.55, 0.0715], [x, 0.44, 0.063], [x, 0.3, 0.054], [x, 0.12, 0.055]], 0.0016, 4)
    b.loft(shin, shade(pants, -0.03), [{ y: 0.114, rx: 0.0525 * slim, rz: 0.0595, x, z: -0.002 }, { y: 0.088, rx: 0.0535 * slim, rz: 0.0605, x, z: -0.002 }], 16, false)
    b.loft(shin, sporty ? '#f4f4f2' : '#23262c', [{ y: 0.11, rx: 0.036, rz: 0.04, x, z: -0.004 }, { y: 0.06, rx: 0.036, rz: 0.042, x, z: -0.002 }], 10, false)

    // Shoe: a rounded upper flattened onto a separate sole
    const upper = new THREE.SphereGeometry(1, 18, 12)
    const position = upper.getAttribute('position')
    for (let i = 0; i < position.count; i += 1) {
      const z = position.getZ(i)
      const y = Math.max(-0.42, position.getY(i))
      // High at the ankle, low over the toes
      const rise = 0.052 + 0.03 * Math.max(0, Math.min(1, 0.45 - z * 0.75))
      position.setXYZ(i, position.getX(i) * (0.0455 - (z < 0 ? 0.006 * z * z : 0)) * slim, 0.036 + y * (y > 0 ? rise : 0.052), 0.032 + z * 0.123)
    }
    upper.computeVertexNormals()
    b.part(shin, shoe, upper, [x, 0, 0], [0, side * 0.06, 0])
    const base = new THREE.CylinderGeometry(1, 0.96, sporty ? 0.024 : 0.015, 20)
    b.part(shin, sole, base, [x + side * 0.002, sporty ? 0.013 : 0.0085, 0.032], [0, side * 0.06, 0], [0.047 * slim, 1, 0.126])
    if (!sporty) b.box(shin, sole, [x, 0.012, -0.05], [0.066, 0.022, 0.055], [0, 0, 0], 0.006)
    for (let i = 0; i < 3; i += 1) {
      const z = 0.052 + i * 0.018
      b.box(shin, sporty ? '#c9ccd0' : shade(shoe, 0.06), [x, 0.094 - i * 0.0065, z], [0.036, 0.004, 0.006], [0.35, 0, 0], 0.0018)
    }
  }
}

function sculptTorso(b: BodySculptor, look: AgentAppearance, person: PersonalLook, feminine: boolean): void {
  const { shirt, pants, accent } = look
  const { outfit } = person
  const layered = outfit === 'suit' || outfit === 'cardigan' || outfit === 'vest'
  const outer = outfit === 'suit' ? shade(pants, 0.035) : outfit === 'vest' ? shade(pants, 0.06) : shirt
  const inner = layered ? '#f1efe9' : shirt
  const body = TORSO[feminine ? 'f' : 'm']

  // Pelvis, belt, and buckle
  b.loft(BONE.hips, pants, [trunk(body, 1.005, -0.002), trunk(body, 0.95, -0.001), trunk(body, 0.9, -0.003), { y: 0.86, rx: 0.145, rz: 0.104 }, { y: 0.82, rx: 0.09, rz: 0.08 }], 24)
  b.loft(WAIST, '#2a211b', [trunk(body, 1.006, 0.004), trunk(body, 0.978, 0.0045)], 28, false)
  b.box(BONE.hips, '#c8a35a', front(body, 0, 0.992, 0.005), [0.032, 0.024, 0.007], [0, 0, 0], 0.003)

  const rows = body.filter(({ y }) => y > 0.99)
  b.loft(WAIST, inner, [...rows, trunk(body, 0.985)], 28)

  if (outfit === 'hoodie' || outfit === 'polo') {
    // Worn loose over the belt, with a hem
    const hem = outfit === 'hoodie' ? 0.905 : 0.9
    b.loft(WAIST, shirt, [trunk(body, 1.2, 0.001), trunk(body, 1.1, 0.008), trunk(body, 1.01, 0.012), trunk(body, 0.95, 0.011), trunk(body, hem, 0.009)], 28, false)
    if (outfit === 'hoodie') b.loft(BONE.hips, shade(shirt, -0.045), [trunk(body, 0.945, 0.0145), trunk(body, 0.93, 0.0155), trunk(body, 0.9, 0.0125), trunk(body, 0.893, 0.006)], 28, false)
  }

  if (layered) {
    // Open front: lapels part at the chest and meet at the button
    const open = (y: number) => {
      if (outfit === 'cardigan') return 0.3 + Math.max(0, y - 1.1) * 0.35
      const button = 1.09
      return y > button ? 0.03 + (y - button) * 1.55 : 0.03 + (button - y) * (outfit === 'suit' ? 1.5 : 1.1)
    }
    const heights = outfit === 'vest' ? [1.446, 1.428, 1.4, 1.35, 1.28, 1.2, 1.13, 1.09, 1.02, 0.965] : [1.45, 1.43, 1.4, 1.35, 1.28, 1.2, 1.13, 1.09, 1.02, 0.95, 0.9]
    const layer = heights.map((y) => trunk(body, y, y < 1.1 ? 0.0135 : 0.0095, open(y)))
    b.loft(WAIST, outer, layer, 30, false)
    // Thickened edge along the opening
    for (const side of [-1, 1]) {
      b.tube(WAIST, shade(outer, outfit === 'cardigan' ? -0.05 : 0.03), layer.map((r) => [side * Math.sin(r.gap!) * r.rx, r.y, r.z! + Math.cos(r.gap!) * r.rz] as const), outfit === 'cardigan' ? 0.0062 : 0.0036, 5)
    }
    const buttons = outfit === 'suit' ? [1.09] : outfit === 'vest' ? [1.13, 1.09, 1.05, 1.01] : [1.2, 1.13, 1.06, 0.99]
    for (const y of buttons) {
      const { rx, rz, z = 0 } = trunk(body, y, 0.0165)
      const angle = outfit === 'cardigan' ? open(y) + 0.05 : 0.06
      b.ball(WAIST, outfit === 'cardigan' ? '#f4f1ea' : '#15181d', [Math.sin(angle) * rx, y, z + Math.cos(angle) * rz], [0.0075, 0.0075, 0.004], 8)
    }
    if (outfit === 'suit') {
      for (const side of [-1, 1]) {
        // Notched lapels lie on the edge of the opening
        const edge = (y: number, out: number, more: number): Triple => {
          const { rx, rz, z = 0 } = trunk(body, y, 0.0125 + out)
          return [side * Math.sin(open(y) + more) * rx, y, z + Math.cos(open(y) + more) * rz]
        }
        const rows = [1.44, 1.41, 1.372, 1.37, 1.32, 1.27, 1.22, 1.17, 1.1]
        const widths = [0.34, 0.33, 0.34, 0.27, 0.27, 0.23, 0.18, 0.12, 0.01]
        const strip = (share: number, out: number) => rows.map((y, i) => edge(y, out, widths[i]! * share))
        b.part(BONE.spine, shade(outer, 0.05), ribbon(strip(0, 0.002), strip(0.5, 0.005)))
        b.part(BONE.spine, shade(outer, 0.05), ribbon(strip(0.5, 0.005), strip(1, 0.004)))
        b.part(WAIST, shade(outer, -0.04), patch(body, side * 0.06, side * 0.115, 1.03, 1.012, 0.018))
      }
      b.box(BONE.spine, accent, front(body, 0.092, 1.285, 0.012), [0.036, 0.012, 0.006], [0, 0.55, 0.05], 0.002)
      if (!feminine) {
        // Tie and its knot
        b.part(BONE.spine, accent, ribbon([front(body, -0.011, 1.405, 0.012), front(body, -0.017, 1.3, 0.0045), front(body, -0.021, 1.17, 0.004), front(body, -0.001, 1.13, 0.004)], [front(body, 0.011, 1.405, 0.012), front(body, 0.017, 1.3, 0.0045), front(body, 0.021, 1.17, 0.004), front(body, 0.001, 1.13, 0.004)]))
        b.ball(BONE.spine, shade(accent, -0.06), front(body, 0, 1.417, 0.014), [0.0125, 0.013, 0.007], 10)
      }
    }
    if (outfit === 'cardigan') for (const side of [-1, 1]) b.part(WAIST, shade(outer, -0.045), patch(body, side * 0.062, side * 0.118, 1.07, 0.985, 0.0175))
  }

  if (outfit === 'hoodie') {
    // Hood lying on the back, kangaroo pocket, drawstrings
    b.part(BONE.spine, shade(shirt, -0.04), new THREE.TorusGeometry(0.08, 0.029, 10, 24), [0, 1.452, -0.018], [Math.PI / 2 - 0.32, 0, 0], [1, 1.02, 0.95])
    b.ball(BONE.spine, shade(shirt, -0.055), [0, 1.4, -0.098], [0.088, 0.075, 0.038], 16, [0.25, 0, 0])
    const pocket = [1.115, 1.08, 1.03, 0.985].map((y, i) => trunk(body, y, 0.0165, Math.PI - [0.5, 0.62, 0.74, 0.76][i]!))
    const geometry = loftGeometry(pocket, 14, false)
    // The opening of a loft faces forwards, so the piece between its edges sits at the back: turn it around
    geometry.rotateY(Math.PI)
    b.part(WAIST, shade(shirt, -0.04), geometry)
    for (const side of [-1, 1]) {
      b.tube(BONE.spine, '#f1efe9', [front(body, side * 0.034, 1.425, 0.022), front(body, side * 0.038, 1.36, 0.008), front(body, side * 0.036, 1.3, 0.006)], 0.0036)
      b.ball(BONE.spine, '#c9ccd0', front(body, side * 0.036, 1.295, 0.006), [0.0045, 0.009, 0.0045], 6)
    }
  } else if (person.hairStyle !== 'hijab') {
    // Shirt collar with two points
    const collar = inner === shirt ? shade(shirt, 0.05) : inner
    const r = feminine ? 0.052 : 0.06
    b.loft(BONE.spine, collar, [{ y: 1.488, rx: r, rz: r + 0.001, z: -0.012, gap: 0.22 }, { y: 1.468, rx: r + 0.004, rz: r + 0.004, z: -0.012, gap: 0.16 }, { y: 1.445, rx: r + 0.017, rz: r + 0.009, z: -0.011, gap: 0.12 }], 22, false)
    for (const side of [-1, 1]) {
      const top: Triple = [side * 0.012, 1.486, r - 0.01]
      const far: Triple = [side * 0.046, 1.487, r * 0.55]
      const tip = front(body, side * 0.034, 1.418, 0.014)
      const out = front(body, side * 0.064, 1.437, 0.013)
      b.part(BONE.spine, shade(collar, layered ? -0.02 : 0.02), ribbon([top, tip], [far, out]))
    }
  }

  if ((outfit === 'shirt' || outfit === 'polo') && !person.apron) {
    const low = outfit === 'polo' ? 1.31 : 1.01
    const strip = Array.from({ length: 7 }, (_, i) => 1.42 + ((low - 1.42) * i) / 6)
    b.part(outfit === 'polo' ? BONE.spine : WAIST, shade(shirt, 0.035), ribbon(strip.map((y) => front(body, -0.012, y, 0.003)), strip.map((y) => front(body, 0.012, y, 0.003))))
    for (const y of outfit === 'polo' ? [1.39, 1.34] : [1.38, 1.31, 1.24, 1.17, 1.1]) b.ball(BONE.spine, '#f4f1ea', front(body, 0, y, 0.004), [0.0052, 0.0052, 0.003], 7)
    b.part(BONE.spine, shade(shirt, -0.035), patch(body, 0.05, 0.1, 1.3, 1.24, 0.006))
  }

  if (person.apron) sculptApron(b, person.apron, accent, body)
  else if (person.uniform) {
    // Badge and name plate, shoulder straps, and a cord to the radio on the shoulder
    b.ball(BONE.spine, accent, front(body, 0.075, 1.3, 0.003), [0.021, 0.026, 0.007], 12)
    b.box(BONE.spine, pants, front(body, -0.075, 1.3, 0.003), [0.056, 0.016, 0.007], [0, -0.45, 0], 0.003)
    for (const side of [-1, 1]) {
      b.box(BONE.spine, pants, [side * 0.128, 1.432, -0.004], [0.085, 0.012, 0.05], [0, 0, side * -0.5], 0.005)
      b.ball(BONE.spine, accent, [side * 0.108, 1.452, -0.004], [0.008, 0.006, 0.008], 6)
    }
    b.tube(BONE.spine, '#20242b', [front(body, -0.12, 1.4, 0.008), front(body, -0.1, 1.28, 0.008), front(body, -0.125, 1.1, 0.008)], 0.005)
    b.box(BONE.spine, '#20242b', front(body, -0.118, 1.385, 0.014), [0.035, 0.05, 0.022], [-0.2, -0.6, 0], 0.005)
    b.box(BONE.hips, '#20242b', [0.152, 0.965, 0.03], [0.03, 0.09, 0.06], [0, 0, 0], 0.008)
  } else if (outfit !== 'suit') {
    // Lanyard with the team-coloured ID card
    const out = layered ? 0.006 : 0.005
    for (const side of [-1, 1]) b.tube(BONE.spine, accent, [front(body, side * 0.052, 1.436, 0.018), front(body, side * 0.046, 1.36, out + 0.003), front(body, side * 0.034, 1.315, out + 0.002), front(body, side * 0.02, 1.27, out + 0.001), front(body, side * 0.004, 1.225, out)], 0.0036, 5)
    const card = front(body, 0, 1.18, 0.011)
    b.box(BONE.spine, '#f8f8f5', card, [0.054, 0.076, 0.006], [0.04, 0, 0], 0.003)
    b.box(BONE.spine, accent, [card[0], card[1] + 0.026, card[2] + 0.0032], [0.046, 0.014, 0.002], [0.04, 0, 0], 0.001)
    b.ball(BONE.spine, person.skin, [card[0], card[1], card[2] + 0.003], [0.011, 0.0125, 0.0015], 10)
    b.box(BONE.spine, '#9aa3ab', [card[0], card[1] - 0.023, card[2] + 0.0025], [0.034, 0.005, 0.002], [0.04, 0, 0], 0.001)
  }
}

function sculptApron(b: BodySculptor, color: string, accent: string, body: readonly Ring[]): void {
  // Bib, neck strap, waist tie, and a short skirt that leaves the legs free
  const sheet = (rings: Ring[], seg: number) => loftGeometry(rings.map((r) => ({ ...r, z: -(r.z ?? 0) })), seg, false).rotateY(Math.PI)
  b.part(WAIST, color, sheet([[1.335, 0.62], [1.29, 0.7], [1.2, 0.95], [1.1, 1.3], [1.0, 1.5]].map(([y, half]) => trunk(body, y!, 0.0125, Math.PI - half!)), 20))
  for (const side of [-1, 1]) b.tube(BONE.spine, color, [front(body, side * 0.093, 1.33, 0.012), front(body, side * 0.08, 1.41, 0.01), [side * 0.066, 1.462, -0.002], [side * 0.03, 1.476, -0.066]], 0.0075)
  b.loft(BONE.hips, shade(color, -0.06), [trunk(body, 1.004, 0.0145), trunk(body, 0.99, 0.0165), trunk(body, 0.976, 0.0145)], 28, false)
  b.part(BONE.hips, color, sheet([[0.985, 0.158, 0.118], [0.92, 0.172, 0.134], [0.82, 0.186, 0.15], [0.7, 0.196, 0.16]].map(([y, rx, rz]) => ({ y: y!, rx: rx!, rz: rz!, gap: Math.PI - 1.25 })), 20))
  b.box(BONE.hips, shade(color, -0.05), [0, 0.84, 0.15], [0.17, 0.09, 0.008], [-0.12, 0, 0], 0.003)
  b.box(BONE.spine, accent, front(body, 0.055, 1.24, 0.017), [0.05, 0.016, 0.006], [0, 0.4, 0], 0.002)
}

/** A piece of cloth lying on the trunk, between two sideways positions and two heights. */
function patch(body: readonly Ring[], x0: number, x1: number, top: number, bottom: number, out: number): THREE.BufferGeometry {
  // Measured on the layer below, so the edges stay just as far out as the middle
  const at = (x: number, y: number): Triple => {
    const { rx, rz, z = 0 } = trunk(body, y, out)
    return [x, y, z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2))]
  }
  const columns = 6
  const strips = Array.from({ length: columns }, (_, c) => {
    const [a, b] = [x0 + ((x1 - x0) * c) / columns, x0 + ((x1 - x0) * (c + 1)) / columns]
    const ys = [top, (top + bottom) / 2, bottom]
    return ribbon(ys.map((y) => at(a, y)), ys.map((y) => at(b, y)))
  })
  return joinGeometries(strips, false)
}

/** A flat strip between two edges. */
function ribbon(left: readonly Triple[], right: readonly Triple[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(left.flatMap((p, i) => [...p, ...right[i]!]), 3))
  const faces: number[] = []
  // Wound so that the outside faces forwards, whichever edge comes first
  const flip = left[0]![0] > right[0]![0]
  for (let i = 0; i < left.length - 1; i += 1) {
    const a = i * 2
    faces.push(...(flip ? [a, a + 1, a + 2, a + 1, a + 3, a + 2] : [a, a + 2, a + 1, a + 1, a + 2, a + 3]))
  }
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

function sculptArms(b: BodySculptor, look: AgentAppearance, person: PersonalLook, feminine: boolean): void {
  const { outfit, skin } = person
  const short = outfit === 'polo'
  const sleeve = outfit === 'vest' ? '#f1efe9' : outfit === 'suit' ? shade(look.pants, 0.035) : look.shirt
  const loose = outfit === 'hoodie' ? 1.12 : outfit === 'suit' || outfit === 'cardigan' ? 1.06 : 1
  const size = feminine ? 0.84 : 0.94
  const sx = shoulderWidth(feminine)
  const elbowY = BODY.shoulderY - BODY.upperArm
  const wristY = elbowY - WRIST

  for (const side of [-1, 1]) {
    const [upper, fore, hand] = side < 0 ? [BONE.upperArmL, BONE.foreArmL, BONE.handL] : [BONE.upperArmR, BONE.foreArmR, BONE.handR]
    const x = side * sx
    const joints: Joint[] = [
      { y: 1.405, soft: 0.045, from: BONE.spine, to: upper },
      { y: elbowY, soft: 0.05, from: upper, to: fore },
    ]
    const ring = (y: number, r: number, inwards = 0): Ring => ({ y, rx: r * size, rz: r * size * 1.05, x: x - side * inwards, z: -0.002 })
    const shoulder = [ring(1.424, 0.014, 0.054), ring(1.414, 0.036, 0.038), ring(1.396, 0.05, 0.02), ring(1.368, 0.0575, 0.007), ring(1.325, 0.0575)]
    const cloth = (r: Ring): Ring => ({ ...r, rx: r.rx * loose, rz: r.rz * loose })
    if (short) {
      b.loft(joints, sleeve, [...shoulder, ring(1.28, 0.06), ring(1.235, 0.061)], 18, false)
      b.loft(upper, shade(sleeve, 0.06), [ring(1.243, 0.0625), ring(1.231, 0.0625), ring(1.23, 0.05)], 18, false)
      b.loft([joints[1]!], skin, [ring(1.29, 0.047), ring(1.2, 0.045), ring(1.13, 0.04), ring(1.09, 0.041), ring(1.03, 0.041), ring(0.95, 0.034), ring(wristY, 0.027), ring(wristY - 0.012, 0.026)], 16)
    } else {
      b.loft(joints, sleeve, [...shoulder, ring(1.26, 0.054), ring(1.19, 0.049), ring(1.145, 0.046), ring(1.115, 0.0455), ring(1.085, 0.0455), ring(1.02, 0.043), ring(0.95, 0.037), ring(wristY + 0.012, 0.0335), ring(wristY + 0.004, 0.028)].map(cloth), 18)
      b.loft(fore, outfit === 'suit' ? '#f1efe9' : shade(sleeve, outfit === 'hoodie' ? -0.05 : 0.05), (outfit === 'suit' ? [ring(wristY + 0.012, 0.0325), ring(wristY - 0.004, 0.032)] : [ring(wristY + 0.036, 0.0375), ring(wristY + 0.03, 0.0395), ring(wristY + 0.004, 0.038), ring(wristY - 0.001, 0.034)]).map(cloth), 18, false)
      b.loft(hand, skin, [ring(wristY + 0.012, 0.024), ring(wristY - 0.014, 0.0235)], 12, false)
    }
    if (side < 0 && !person.gloves) {
      // Watch
      const y = short ? wristY + 0.022 : wristY - 0.004
      b.loft(short ? fore : hand, '#22262d', [ring(y + 0.008, 0.0315), ring(y - 0.008, 0.0305)], 18, false)
      b.part(short ? fore : hand, '#d7dde4', new THREE.CylinderGeometry(0.015, 0.016, 0.008, 18), [x - 0.0295 * size, y, 0], [0, 0, Math.PI / 2])
      b.part(short ? fore : hand, '#15181d', new THREE.CylinderGeometry(0.012, 0.012, 0.002, 18), [x - 0.0342 * size, y, 0], [0, 0, Math.PI / 2])
    }
    sculptHand(b, hand, person.gloves ?? skin, x, wristY, side, feminine ? 0.9 : 1)
    if (person.gloves) b.loft(hand, shade(person.gloves, 0.04), [ring(wristY + 0.05, 0.043), ring(wristY + 0.02, 0.036), ring(wristY - 0.012, 0.031)], 16, false)
  }
}

/** A relaxed hand: palm towards the thigh, thumb in front, every finger slightly bent. */
function sculptHand(b: BodySculptor, bone: BoneIndex, color: string, x: number, wristY: number, side: number, size: number): void {
  // `inn` points from the back of the hand through the palm
  const inn = -side
  const crease = blend(color, '#7a3a28', 0.08)
  b.loft(bone, color, [
    { y: wristY + 0.004, rx: 0.0205 * size, rz: 0.0235 * size, x },
    { y: wristY - 0.018, rx: 0.0195 * size, rz: 0.0275 * size, x },
    { y: wristY - 0.042, rx: 0.018 * size, rz: 0.035 * size, x, z: 0.001 },
    { y: wristY - 0.066, rx: 0.0155 * size, rz: 0.0365 * size, x: x + inn * 0.001 },
    { y: wristY - 0.081, rx: 0.0115 * size, rz: 0.0335 * size, x: x + inn * 0.002 },
  ], 14)
  const [knuckles, tips, thumb] = side < 0 ? [BONE.knucklesL, BONE.tipsL, BONE.thumbL] : [BONE.knucklesR, BONE.tipsR, BONE.thumbR]
  const finger = (segments: readonly BoneIndex[], start: Triple, lengths: readonly number[], radius: number, bend: readonly number[], yaw: number, spread: number) => {
    let [px, py, pz] = start
    let angle = 0
    lengths.forEach((length, i) => {
      angle += bend[i]!
      const flat = Math.sin(angle)
      const dir = new THREE.Vector3(inn * flat * Math.cos(yaw), -Math.cos(angle), flat * Math.sin(yaw) + spread).normalize()
      const r = radius * (1 - i * 0.1)
      const geometry = new THREE.CapsuleGeometry(r, length, 3, 8)
      geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir))
      b.part(segments[i]!, i ? color : crease, geometry, [px + (dir.x * length) / 2, py + (dir.y * length) / 2, pz + (dir.z * length) / 2])
      px += dir.x * length
      py += dir.y * length
      pz += dir.z * length
    })
  }
  const lengths = [0.027, 0.033, 0.03, 0.025]
  for (let f = 0; f < 4; f += 1) {
    const z = (0.0255 - f * 0.0168) * size
    const length = lengths[f]! * size
    finger([knuckles, tips], [x + inn * 0.002, wristY - 0.08 + (f === 3 ? 0.007 : f === 0 ? 0.002 : 0), z], [length, length * 0.85], 0.0084 * size, [0.22 + f * 0.07, 0.42 + f * 0.05], 0, (1.4 - f) * 0.05)
  }
  finger([thumb, thumb], [x + inn * 0.004, wristY - 0.024, 0.024 * size], [0.03 * size, 0.024 * size], 0.0098 * size, [0.5, 0.05], 0.55, 0.5)
}

export function sculptBody(look: AgentAppearance, person: PersonalLook): THREE.BufferGeometry {
  const sculptor = new BodySculptor()
  const feminine = isFeminine(person)
  sculptLegs(sculptor, look.pants, person, feminine)
  sculptTorso(sculptor, look, person, feminine)
  sculptArms(sculptor, look, person, feminine)
  sculptHead(sculptor, person, look.accent, feminine)
  return sculptor.finish()
}
