import * as THREE from 'three'
import { BONE, blend, loftGeometry, shade, type BodySculptor, type Ring } from './bodySculptor'
import type { PersonalLook } from './characterLooks'
import { Kit } from './kit'

export const HEAD_Y = 1.605

const H = BONE.head
const EYE = { x: 0.04, y: HEAD_Y + 0.001 } as const

/** Half width, half depth, and forward shift of the skull at `ny`: 1 is the crown, -1 the chin. */
function skullAt(ny: number, soft: boolean): Ring {
  const low = Math.max(0, -ny)
  const round = ny > 0 ? Math.sqrt(1 - ny * ny) : Math.sqrt(Math.max(0, 1 - low ** 2.7))
  const jaw = soft ? 0.34 : 0.25
  return {
    y: HEAD_Y + 0.004 + ny * (ny > 0 ? 0.13 : soft ? 0.134 : 0.138),
    rx: 0.107 * round * (1 - jaw * low * low),
    rz: 0.116 * round * (1 - 0.24 * low * low),
    z: 0.022 * low,
  }
}

/** The skin of the face at (x, y), `out` metres above the surface. */
function onFace(x: number, y: number, soft: boolean, out = 0): [number, number, number] {
  const up = y - HEAD_Y - 0.004
  const { rx, rz, z = 0 } = skullAt(up / (up > 0 ? 0.13 : soft ? 0.134 : 0.138), soft)
  return [x, y, z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + out]
}

/** Warms up the cheeks and the tip of the chin; the tint multiplies the colour of the skin. */
function blush(geometry: THREE.BufferGeometry, amount: number, soft: boolean): THREE.BufferGeometry {
  const position = geometry.getAttribute('position')
  const tint = new Float32Array(position.count * 3).fill(1)
  const [, , front] = onFace(0.055, HEAD_Y - 0.036, soft)
  for (let i = 0; i < position.count; i += 1) {
    const [dx, dy, dz] = [Math.abs(position.getX(i)) - 0.055, position.getY(i) - HEAD_Y + 0.036, position.getZ(i) - front]
    const near = Math.exp(-(dx * dx + dy * dy + dz * dz * 0.4) / 0.0005) * amount
    tint[i * 3 + 1] = 1 - near * 1.5
    tint[i * 3 + 2] = 1 - near * 1.4
  }
  geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3))
  return geometry
}

const heights = (count: number, from: number, to: number) => Array.from({ length: count }, (_, i) => Math.sin((from + ((to - from) * i) / (count - 1)) * (Math.PI / 2)))

/**
 * Hair that follows the skull from the crown down to a hairline.
 * `edge` gives the height of the hairline and `thick` the volume, both around the head: 0 is the front, PI the back.
 */
function hairShell(b: BodySculptor, color: string, soft: boolean, edge: (angle: number) => number, thick: (angle: number, ny: number) => number, seg = 44, rows = 12): void {
  const points: number[] = []
  const faces: number[] = []
  const columns = seg + 1
  const crown = [-2.4, -0.8, 0.8, 2.4].reduce((sum, angle) => sum + thick(angle, 1) / 4, 0)
  for (let r = 0; r <= rows + 1; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      const angle = ((c % seg) / seg) * Math.PI * 2
      const to = Math.asin(edge(Math.min(angle, Math.PI * 2 - angle)))
      const share = Math.min(1, r / rows)
      const ny = Math.sin(Math.PI / 2 + (to - Math.PI / 2) * share)
      const { y, rx, rz, z = 0 } = skullAt(ny, soft)
      // Strands, and an extra row that tucks the edge back into the scalp
      const strand = r === 0 ? 0 : Math.sin(angle * 17 + share * 2.2) * 0.0016
      // Differences around the head fade out towards the crown, where all columns meet in one point
      const own = thick(angle > Math.PI ? angle - Math.PI * 2 : angle, ny)
      const volume = r > rows ? -0.006 : 0.004 + mix(crown, own, share / 0.45) * (1 - 0.55 * share ** 6) + strand * Math.min(1, share * 3)
      // Outwards from the skull: sideways at the ears, straight up at the crown
      const side = volume * (ny > 0 ? Math.sqrt(1 - ny * ny) ** 0.8 : 1)
      points.push(Math.sin(angle) * (rx + side), y + Math.max(0, ny) * volume, z + Math.cos(angle) * (rz + side))
    }
  }
  for (let r = 0; r <= rows; r += 1) {
    for (let c = 0; c < seg; c += 1) {
      const a = r * columns + c
      const d = a + columns
      faces.push(a, d, a + 1, a + 1, d, d + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const normal = geometry.getAttribute('normal')
  for (let r = 0; r <= rows + 1; r += 1) {
    const sum = new THREE.Vector3().fromBufferAttribute(normal, r * columns).add(new THREE.Vector3().fromBufferAttribute(normal, r * columns + seg)).normalize()
    for (const at of [r * columns, r * columns + seg]) normal.setXYZ(at, sum.x, sum.y, sum.z)
  }
  b.part(H, color, geometry)
}

const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, t)))
const bump = (angle: number, at: number, width: number) => Math.exp(-(((angle - at) / width) ** 2))

/** Forehead, temple, in front of the ear, behind it, and the nape */
function hairline(front: number, temple: number, ear: number, nape: number): (angle: number) => number {
  return (angle) => {
    if (angle < 0.95) return mix(front, temple, angle / 0.95)
    if (angle < 1.4) return mix(temple, ear, (angle - 0.95) / 0.3)
    if (angle < 1.75) return mix(ear, 0.12, (angle - 1.4) / 0.2)
    return mix(0.12, nape, (angle - 1.75) / 0.6)
  }
}

/** Loose hair around the back and the sides, down to `bottom`. */
function curtain(b: BodySculptor, color: string, bottom: number, wide: number, tips: number): void {
  const top = HEAD_Y + 0.05
  const rings: Ring[] = [0, 0.2, 0.45, 0.7, 0.9, 1].map((t) => ({
    y: top + (bottom - top) * t,
    rx: mix(0.114, wide, t * 2) * (t > 0.85 ? tips : 1),
    rz: mix(0.118, 0.1, t) * (t > 0.85 ? tips : 1),
    z: mix(-0.004, -0.022, t),
    gap: mix(1.12, 1.3, t),
  }))
  // A second, tighter layer gives the ends some thickness
  b.part(H, color, loftGeometry(rings, 26, false))
  b.part(H, shade(color, -0.02), loftGeometry(rings.map((r) => ({ ...r, rx: r.rx - 0.016, rz: r.rz - 0.016, gap: r.gap! - 0.03 })), 20, false))
}

export function sculptHead(b: BodySculptor, person: PersonalLook, accent: string, soft: boolean): void {
  const { skin, hair, hairStyle } = person
  const shadowSkin = shade(skin, -0.05)
  const covered = hairStyle === 'hijab'

  b.loft([{ y: 1.475, soft: 0.035, from: BONE.head, to: BONE.spine }], shade(skin, -0.02), [
    { y: 1.53, rx: soft ? 0.039 : 0.046, rz: 0.046, z: -0.008 },
    { y: 1.48, rx: soft ? 0.04 : 0.048, rz: 0.047, z: -0.01 },
    { y: 1.43, rx: soft ? 0.05 : 0.06, rz: 0.054, z: -0.012 },
  ], 14)
  b.part(H, skin, blush(loftGeometry(heights(24, 0.985, -0.97).map((ny) => skullAt(ny, soft)), 36, true), soft ? 0.2 : 0.1, soft))
  for (const side of [-1, 1]) {
    const [, , front] = onFace(EYE.x, EYE.y, soft)
    b.ball(H, '#fbfaf7', [side * EYE.x, EYE.y, front - 0.0075], [0.0205, 0.0158, 0.0115], 12, [0, side * 0.25, 0])
    b.ball(H, person.iris ?? '#4a2c18', [side * 0.0385, EYE.y, front - 0.0005], [0.0112, 0.0122, 0.0052], 12, [0, side * 0.18, 0])
    b.ball(H, '#120c0a', [side * 0.0382, EYE.y, front + 0.0026], [0.0062, 0.007, 0.0026], 8)
    b.ball(H, '#ffffff', [side * 0.0382 - 0.0035, EYE.y + 0.0048, front + 0.0048], [0.0029, 0.0029, 0.0015], 6)
    // Upper lid with its lash line
    const lid = (x: number, y: number, out: number) => onFace(side * x, EYE.y + y, soft, out)
    b.tube(H, soft ? '#1d1310' : shade(skin, -0.24), [lid(0.0185, 0.003, 0.002), lid(0.028, 0.0135, 0.0045), lid(0.041, 0.0165, 0.005), lid(0.054, 0.012, 0.004), lid(soft ? 0.066 : 0.062, soft ? 0.005 : 0.001, 0.002)], soft ? 0.0031 : 0.0024)
    // Brows run level and drop off at the temple, which reads as friendly
    const brow = covered ? '#3a2a20' : blend(hair, '#2a1a12', 0.35)
    const lift = soft ? 0.0065 : 0.004
    b.tube(H, brow, [lid(0.02, 0.0295 + lift, 0.0005), lid(0.034, 0.033 + lift, 0.002), lid(0.05, 0.0335 + lift, 0.0018), lid(0.064, 0.0265 + lift, 0)], soft ? 0.0031 : 0.0042, 6)
    if (!covered) {
      b.ball(H, skin, [side * 0.108, HEAD_Y - 0.012, -0.004], [0.012, 0.028, 0.019], 10, [0, side * 0.35, side * -0.12])
      b.ball(H, shadowSkin, [side * 0.1165, HEAD_Y - 0.01, 0.001], [0.0055, 0.016, 0.0105], 8, [0, side * 0.35, side * -0.12])
      if (soft) b.ball(H, '#e3b95b', [side * 0.115, HEAD_Y - 0.043, 0.004], [0.0045, 0.0055, 0.0045], 8)
    }
  }

  // Nose: bridge, tip, and wings
  const nose = onFace(0, HEAD_Y - 0.032, soft)[2]
  const small = soft ? 0.86 : 1
  b.ball(H, skin, [0, HEAD_Y - 0.012, nose - 0.0038], [0.0088 * small, 0.027, 0.0095], 10, [-0.22, 0, 0])
  b.ball(H, blend(skin, '#d9604c', 0.06), [0, HEAD_Y - 0.032, nose + 0.0055], [0.0118 * small, 0.0102, 0.0115], 12)
  for (const side of [-1, 1]) b.ball(H, shade(skin, -0.015), [side * 0.0105 * small, HEAD_Y - 0.0355, nose + 0.0005], [0.0068, 0.0066, 0.0082], 8)

  // Mouth: a closed smile, the lower lip a little fuller
  const lips = blend(skin, soft ? '#b3283a' : '#8f3b30', soft ? 0.62 : 0.42)
  const mouth = (x: number, y: number, out: number) => onFace(x, HEAD_Y - 0.069 + y, soft, out)
  b.tube(H, lips, [mouth(-0.022, 0.0025, 0.0005), mouth(-0.009, 0.0005, 0.003), mouth(0, -0.0008, 0.0032), mouth(0.009, 0.0005, 0.003), mouth(0.022, 0.0025, 0.0005)], 0.0032, 6)
  b.ball(H, lips, mouth(0, -0.0058, -0.0005), [0.0125, 0.0046, 0.0046], 10)
  b.tube(H, shade(lips, -0.2), [mouth(-0.0245, 0.0045, 0.001), mouth(-0.01, -0.0014, 0.0052), mouth(0.01, -0.0014, 0.0052), mouth(0.0245, 0.0045, 0.001)], 0.0013, 4)

  if (person.beard) sculptBeard(b, blend(hair, skin, 0.1), soft)
  sculptHair(b, person, soft)
  if (person.cap) sculptCap(b, person.cap, accent, person.uniform === true)
  if (person.glasses) sculptGlasses(b, soft, covered)
  if (person.headset) sculptHeadset(b, accent)
}

function sculptBeard(b: BodySculptor, color: string, soft: boolean): void {
  // Trimmed full beard: from the sideburns along the jaw, open around the mouth
  const rings = heights(14, -0.1, -0.985).map((ny, i): Ring => {
    const { y, rx, rz, z } = skullAt(ny, soft)
    const out = i === 0 ? 0 : 0.0045
    return { y, rx: rx + out, rz: rz + out, z, gap: mix(0, 1.12, (y - HEAD_Y + 0.093) / 0.062) }
  })
  const geometry = loftGeometry(rings, 30, false)
  // Only the front half; the back of the jaw belongs to the neck
  const index = geometry.getIndex()!
  const position = geometry.getAttribute('position')
  const kept: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (face.every((v) => position.getZ(v) > -0.022)) kept.push(...face)
  }
  geometry.setIndex(kept)
  b.part(H, color, geometry)
  const at = (x: number, y: number) => onFace(x, HEAD_Y + y, soft, 0.0035)
  b.tube(H, color, [at(-0.031, -0.06), at(-0.016, -0.0565), at(0, -0.0545), at(0.016, -0.0565), at(0.031, -0.06)], 0.0042, 6)
}

function sculptGlasses(b: BodySculptor, soft: boolean, covered: boolean): void {
  const frame = soft ? '#5b2333' : '#1b1e24'
  const z = onFace(0.041, HEAD_Y, soft)[2] + 0.012
  for (const side of [-1, 1]) {
    b.part(H, frame, new THREE.TorusGeometry(0.0275, 0.0027, 6, 22), [side * 0.0415, HEAD_Y - 0.001, z], [0, side * 0.16, 0], [1.08, soft ? 0.94 : 0.86, 1])
    if (!covered) b.tube(H, frame, [[side * 0.071, HEAD_Y + 0.006, z - 0.006], [side * 0.106, HEAD_Y + 0.007, 0.055], [side * 0.113, HEAD_Y + 0.004, 0]], 0.0024)
  }
  b.tube(H, frame, [[-0.0125, HEAD_Y + 0.003, z + 0.0035], [0, HEAD_Y + 0.007, z + 0.0055], [0.0125, HEAD_Y + 0.003, z + 0.0035]], 0.0025)
}

function sculptHeadset(b: BodySculptor, accent: string): void {
  b.part(H, '#20242b', new THREE.TorusGeometry(0.131, 0.0075, 6, 24, Math.PI), [0, HEAD_Y + 0.012, -0.006], [0, 0, 0], [1, 1.16, 1.7])
  for (const side of [-1, 1]) {
    b.part(H, '#2f353e', new THREE.CylinderGeometry(0.036, 0.033, 0.022, 18), [side * 0.124, HEAD_Y - 0.008, -0.004], [0, 0, (side * Math.PI) / -2])
    b.part(H, '#20242b', new THREE.TorusGeometry(0.029, 0.009, 8, 18), [side * 0.114, HEAD_Y - 0.008, -0.004], [0, Math.PI / 2, 0])
    b.part(H, accent, new THREE.CylinderGeometry(0.02, 0.02, 0.003, 14), [side * 0.136, HEAD_Y - 0.008, -0.004], [0, 0, Math.PI / 2])
  }
  b.tube(H, '#20242b', [[-0.128, HEAD_Y - 0.03, 0.01], [-0.108, HEAD_Y - 0.075, 0.075], [-0.05, HEAD_Y - 0.08, 0.117]], 0.003)
  b.ball(H, '#20242b', [-0.045, HEAD_Y - 0.08, 0.119], [0.012, 0.008, 0.008], 8)
}

function sculptCap(b: BodySculptor, cap: string, accent: string, stiff: boolean): void {
  const crown = HEAD_Y + 0.075
  if (stiff) {
    // Band, wide flat top, badge
    const top: [number, number, number] = [1, 1, 1.07]
    b.part(H, shade(cap, -0.04), new THREE.CylinderGeometry(0.127, 0.125, 0.045, 28), [0, crown, -0.002], [-0.06, 0, 0], top)
    b.part(H, cap, new THREE.CylinderGeometry(0.156, 0.127, 0.05, 28), [0, crown + 0.047, -0.002], [-0.06, 0, 0], top)
    b.ball(H, cap, [0, crown + 0.071, -0.004], [0.156, 0.022, 0.167], 24, [-0.06, 0, 0])
    b.part(H, accent, new THREE.CylinderGeometry(0.129, 0.129, 0.008, 28), [0, crown + 0.02, -0.002], [-0.06, 0, 0], top)
    b.ball(H, accent, [0, crown + 0.045, 0.147], [0.02, 0.024, 0.008], 12)
  } else {
    b.part(H, cap, new THREE.SphereGeometry(1, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2), [0, crown - 0.02, -0.003], [-0.08, 0, 0], [0.126, 0.104, 0.134])
    b.ball(H, accent, [0, crown + 0.084, -0.01], [0.012, 0.008, 0.012], 8)
    b.box(H, accent, [0, crown + 0.03, 0.126], [0.06, 0.036, 0.006], [-0.32, 0, 0], 0.003)
  }
  b.ball(H, stiff ? '#2a313b' : shade(cap, -0.05), [0, crown - 0.012, stiff ? 0.134 : 0.138], [0.09, 0.006, stiff ? 0.042 : 0.072], 18, [stiff ? 0.26 : 0.16, 0, 0])
}

function sculptHair(b: BodySculptor, person: PersonalLook, soft: boolean): void {
  const { hair: color, hairStyle } = person
  const light = shade(color, 0.03)
  const short = hairline(0.55, 0.42, -0.1, -0.52)
  const top = (ny: number) => mix(0, 1, (ny - 0.2) / 0.5)
  // Under a cap the hair has to lie flat
  const flat = person.cap ? 0.15 : 1
  switch (hairStyle) {
    case 'crop':
      hairShell(b, color, soft, short, (angle, ny) => flat * (0.004 + top(ny) * (0.013 + bump(angle, 0, 0.9) * 0.006)))
      break
    case 'side-part':
      // Combed over from a parting on one side
      hairShell(b, color, soft, (angle) => short(angle) - bump(angle, 0.35, 0.3) * 0.03, (angle, ny) => {
        const over = bump(angle, 0.45, 1.15) * 0.02 + bump(angle, 0, 0.7) * 0.01
        const parting = bump(angle, -0.62, 0.13) * 0.016 * (ny < 0.96 ? 1 : 0)
        return 0.006 + top(ny) * (0.014 + over - parting)
      })
      break
    case 'quiff':
      hairShell(b, color, soft, hairline(0.58, 0.44, -0.08, -0.5), (angle, ny) => 0.004 + top(ny) * (0.013 + bump(angle, 0, 0.8) * bump(ny, 0.76, 0.26) * 0.05 + Math.sin(angle * 9) * 0.0025))
      break
    case 'curly': {
      hairShell(b, color, soft, short, (_, ny) => 0.006 + top(ny) * 0.012)
      const curls = 78
      for (let i = 0; i < curls; i += 1) {
        // Fibonacci spread over the part of the skull behind the hairline
        const ny = 1 - (i / curls) * 1.32
        const angle = (i * 2.39996) % (Math.PI * 2)
        const around = Math.min(angle, Math.PI * 2 - angle)
        if (ny < short(around) + 0.06) continue
        const { y, rx, rz, z = 0 } = skullAt(ny, soft)
        const out = 0.009 + mix(0, 0.012, (ny + 0.2) / 0.8)
        const size = 0.021 + (i % 4) * 0.0018
        b.ball(H, i % 3 ? color : light, [Math.sin(angle) * (rx + out), y + Math.max(0, ny) * out, z + Math.cos(angle) * (rz + out)], [size, size * 0.92, size], 7)
      }
      break
    }
    case 'bob':
      hairShell(b, color, soft, hairline(0.36, 0.3, -0.05, -0.45), (angle, ny) => 0.01 + top(ny) * 0.012 + bump(angle, 0, 0.55) * bump(ny, 0.45, 0.25) * 0.008)
      curtain(b, color, HEAD_Y - 0.128, 0.127, 0.93)
      break
    case 'long':
      hairShell(b, color, soft, hairline(0.62, 0.36, -0.1, -0.45), (angle, ny) => 0.01 + top(ny) * (0.012 - bump(angle, 0.12, 0.1) * 0.012) + bump(Math.abs(angle), 0.75, 0.4) * 0.007)
      curtain(b, color, HEAD_Y - 0.235, 0.12, 0.8)
      for (const side of [-1, 1]) {
        // Locks that fall in front of the shoulders
        b.tube(H, light, [[side * 0.088, HEAD_Y + 0.055, 0.078], [side * 0.113, HEAD_Y - 0.02, 0.05], [side * 0.113, HEAD_Y - 0.11, 0.042], [side * 0.096, HEAD_Y - 0.205, 0.05]], 0.0125, 8)
        b.ball(H, light, [side * 0.096, HEAD_Y - 0.205, 0.05], [0.0125, 0.02, 0.0125], 8)
      }
      break
    case 'bun': {
      hairShell(b, color, soft, hairline(0.6, 0.4, -0.05, -0.5), (angle, ny) => 0.006 + top(ny) * 0.007 + bump(angle, 0.3, 0.6) * top(ny) * 0.006)
      const bun: [number, number, number] = person.cap ? [0, HEAD_Y - 0.01, -0.145] : [0, HEAD_Y + 0.088, -0.122]
      b.ball(H, color, bun, [0.05, 0.047, 0.046], 16)
      b.part(H, light, new THREE.TorusGeometry(0.03, 0.017, 8, 20), [bun[0], bun[1] + 0.008, bun[2] - 0.014], [0.75, 0, 0])
      b.part(H, '#c8a35a', new THREE.TorusGeometry(0.035, 0.006, 6, 18), [bun[0], bun[1] - 0.018, bun[2] + 0.028], [0.75, 0, 0])
      for (const side of [-1, 1]) b.tube(H, color, [[side * 0.09, HEAD_Y + 0.045, 0.072], [side * 0.107, HEAD_Y - 0.01, 0.048], [side * 0.104, HEAD_Y - 0.052, 0.046]], 0.0038)
      break
    }
    case 'hijab': {
      // Under-scarf, a hood that frames the face, and cloth draped over the shoulders
      b.loft(H, shade(color, -0.07), [{ y: HEAD_Y + 0.09, rx: 0.093, rz: 0.1 }, { y: HEAD_Y + 0.07, rx: 0.102, rz: 0.108 }, { y: HEAD_Y + 0.058, rx: 0.1055, rz: 0.1115 }], 26, false)
      const hood = (y: number, r: number, gap: number, z = -0.006): Ring => ({ y: HEAD_Y + y, rx: r, rz: r * 1.06, z, gap })
      const rings = [hood(0.153, 0.001, 0), hood(0.152, 0.024, 0), hood(0.146, 0.058, 0), hood(0.128, 0.09, 0), hood(0.104, 0.11, 0), hood(0.084, 0.119, 0), hood(0.081, 0.12, 0.2), hood(0.073, 0.122, 0.42), hood(0.055, 0.126, 0.63), hood(0.03, 0.127, 0.76), hood(0, 0.127, 0.8), hood(-0.04, 0.124, 0.76), hood(-0.078, 0.118, 0.58), hood(-0.108, 0.108, 0.26, 0), hood(-0.128, 0.1, 0.02, 0.006), hood(-0.15, 0.092, 0, 0.006)]
      b.loft(H, color, rings, 34, false)
      const seam = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((i) => rings[i]!)
      for (const side of [-1, 1]) b.tube(H, light, seam.map((r) => [side * Math.sin(r.gap!) * r.rx, r.y, r.z! + Math.cos(r.gap!) * r.rz] as const), 0.0062, 6)
      const fold = (y: number, rx: number, rz: number, z = 0): Ring => ({ y, rx, rz, z })
      b.loft([{ y: 1.45, soft: 0.035, from: BONE.head, to: BONE.spine }], color, [fold(1.485, 0.092, 0.095, 0.004), fold(1.462, 0.1, 0.1, 0.006), fold(1.44, 0.125, 0.112, 0.006), fold(1.405, 0.197, 0.128, 0.006), fold(1.36, 0.224, 0.141, 0.009), fold(1.3, 0.212, 0.148, 0.013)], 30, false)
      b.tube(BONE.spine, light, [[-0.15, 1.405, 0.082], [-0.05, 1.372, 0.148], [0.07, 1.4, 0.134], [0.15, 1.43, 0.06]], 0.0125, 7)
      b.tube(BONE.spine, light, [[-0.17, 1.36, 0.09], [-0.04, 1.33, 0.158], [0.09, 1.355, 0.146], [0.17, 1.39, 0.07]], 0.0095, 7)
      b.ball(BONE.spine, '#e3b95b', [0.07, 1.402, 0.15], [0.009, 0.009, 0.005], 8)
      break
    }
  }
}

/** Closed eyelids, for a blink and for sleeping */
export function buildLids(skin: string, soft: boolean): THREE.Group {
  const kit = new Kit()
  const front = onFace(EYE.x, EYE.y, soft)[2]
  for (const side of [-1, 1]) {
    kit.ball(shade(skin, -0.02), 1, [side * EYE.x, EYE.y, front - 0.0055], { scale: [0.0225, 0.0172, 0.0138], seg: 12 })
    const lash = (x: number, y: number, out: number) => onFace(side * x, EYE.y + y, soft, out)
    kit.tube('#2a1a14', [lash(0.02, -0.006, 0.004), lash(0.04, -0.0115, 0.0078), lash(0.06, -0.006, 0.004)], 0.0023)
  }
  const lids = kit.build('eyelids')
  lids.visible = false
  return lids
}
