import * as THREE from 'three'
import { CEO_DESK, HUDDLE_TABLE, MEETING_SEATS, MEETING_TABLE, type Point2D } from '../data/officeLayout'
import { Kit, type Placement } from './kit'
import type { PaletteMaterials } from './props'
import { laptopScreenTexture } from './textures'

/** Deterministic pseudo-random numbers, so the office looks the same on every visit. */
function seeded(seed: number): () => number {
  let value = seed * 7919 + 17
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

const BOOK_COLORS = ['#274c77', '#8c2f39', '#2e6f58', '#b7791f', '#475569', '#e9e2d2', '#5b3a5e', '#c65d3b', '#1f2937', '#7d8f69']

/** A row of individual books standing on `y`, spines towards +z. */
function drawBooks(kit: Kit, x0: number, x1: number, y: number, z: number, maxHeight: number, seed: number): void {
  const rand = seeded(seed)
  let x = x0
  while (x < x1 - 0.03) {
    const thickness = 0.022 + rand() * 0.028
    const h = maxHeight * (0.7 + rand() * 0.28)
    const depth = 0.15 + rand() * 0.05
    const color = BOOK_COLORS[Math.floor(rand() * BOOK_COLORS.length)]!
    if (x + thickness > x1) break
    const lean = rand() > 0.9 ? 0.12 : 0
    kit.box(color, [thickness - 0.002, h, depth], [x + thickness / 2, y + h / 2, z - 0.1 + depth / 2], { rot: [0, 0, lean] })
    if (rand() > 0.45) kit.box('#e6cf9a', [thickness - 0.001, 0.012, 0.002], [x + thickness / 2, y + h * 0.76, z - 0.099 + depth])
    x += thickness + (lean ? 0.03 : 0.001)
    if (rand() > 0.93) x += 0.07
  }
}

export type PlantKind = 'monstera' | 'fig' | 'snake' | 'palm'

export interface PlantSpec extends Point2D {
  kind: PlantKind
  scale?: number
  y?: number
}

const LEAF_GREENS = ['#2f6b45', '#3b7d52', '#4c8f5f', '#28593a']

function drawPlant(kit: Kit, mats: PaletteMaterials, { x, z, y = 0, kind, scale = 1 }: PlantSpec, seed: number): void {
  const s = scale
  const rand = seeded(seed + 3)
  const pot = [mats.ceramicWhite, '#4a4743', '#a65f41', '#2f4a42'][seed % 4]!
  kit.lathe(pot, [[0, 0], [0.13 * s, 0], [0.155 * s, 0.05 * s], [0.19 * s, 0.34 * s], [0.175 * s, 0.35 * s], [0.165 * s, 0.31 * s], [0, 0.31 * s]], [x, y, z], { seg: 18, cast: true })
  kit.cyl('#33261c', 0.166 * s, 0.166 * s, 0.01, [x, y + 0.312 * s, z], { seg: 16 })
  const soil = y + 0.31 * s
  const green = () => LEAF_GREENS[Math.floor(rand() * LEAF_GREENS.length)]!

  if (kind === 'snake') {
    for (let i = 0; i < 13; i += 1) {
      const a = i * 2.4
      const r = 0.03 + (i / 13) * 0.08
      kit.leaf(i % 3 ? '#4f7d4e' : '#7f9a55', (0.62 + rand() * 0.28) * s, 0.2 * s, [x + Math.cos(a) * r * s, soil, z + Math.sin(a) * r * s], 1.42 - rand() * 0.16, a)
    }
    return
  }
  if (kind === 'fig') {
    kit.tube('#6b5138', [[x, soil, z], [x + 0.03 * s, soil + 0.4 * s, z - 0.02 * s], [x - 0.01 * s, soil + 0.85 * s, z]], 0.018 * s)
    kit.tube('#6b5138', [[x + 0.03 * s, soil + 0.42 * s, z - 0.02 * s], [x + 0.14 * s, soil + 0.72 * s, z + 0.06 * s]], 0.011 * s)
    for (let i = 0; i < 44; i += 1) {
      const a = i * 2.39996
      const t = i / 44
      const branch = i % 4 === 0
      const cx = x + (branch ? 0.13 : 0) * s
      const cy = soil + (0.42 + t * 0.55) * s
      kit.leaf(green(), (0.27 + rand() * 0.09) * s, 0.42 * s, [cx + Math.cos(a) * 0.04 * s, cy, z + Math.sin(a) * 0.04 * s], 0.1 + t * 0.95, a)
    }
    return
  }
  const fronds = kind === 'palm' ? 10 : 15
  for (let i = 0; i < fronds; i += 1) {
    const a = i * 2.39996
    const t = i / fronds
    const reach = (kind === 'palm' ? 0.5 : 0.34) * (1 - t * 0.55) * s
    const height = (kind === 'palm' ? 0.75 : 0.35) * s + t * (kind === 'palm' ? 0.55 : 0.55) * s
    const tip: [number, number, number] = [x + Math.sin(a) * reach, soil + height, z + Math.cos(a) * reach]
    kit.tube('#557a45', [[x, soil, z], [x + Math.sin(a) * reach * 0.35, soil + height * 0.72, z + Math.cos(a) * reach * 0.35], tip], 0.007 * s, { seg: 4 })
    if (kind === 'monstera') {
      kit.leaf(green(), (0.32 + rand() * 0.08) * s, 0.72 * s, tip, 0.25 - (1 - t) * 0.45, a)
      continue
    }
    for (let l = 0; l < 8; l += 1) {
      const along = 0.4 + (l / 8) * 0.62
      for (const side of [-1, 1]) {
        kit.leaf(green(), (0.26 - Math.abs(along - 0.7) * 0.2) * s, 0.13 * s, [
          x + Math.sin(a) * reach * along,
          soil + height * (0.55 + along * 0.45),
          z + Math.cos(a) * reach * along,
        ], 0.12, a + side * 0.95)
      }
    }
  }
}

export function buildPlants(mats: PaletteMaterials, plants: readonly PlantSpec[], name: string): THREE.Group {
  const kit = new Kit()
  plants.forEach((plant, i) => drawPlant(kit, mats, plant, i + 1))
  return kit.build(name)
}

function drawLaptop(kit: Kit, screen: THREE.Material, x: number, y: number, z: number, rotationY: number): void {
  // Sits in front of someone at +z; the screen faces them
  kit.at(x, y, z, rotationY, () => {
    kit.box('#b9c0c8', [0.32, 0.014, 0.22], [0, 0.009, 0], { r: 0.005 })
    kit.box('#3a4048', [0.27, 0.002, 0.1], [0, 0.0165, -0.035])
    kit.box('#a4acb5', [0.1, 0.002, 0.065], [0, 0.0165, 0.065])
    kit.box('#b9c0c8', [0.32, 0.21, 0.008], [0, 0.113, -0.135], { r: 0.003, rot: [-0.22, 0, 0] })
    kit.add(new THREE.PlaneGeometry(0.3, 0.188), screen, [0, 0.114, -0.1298], { rot: [-0.22, 0, 0] })
  })
}

function drawGlassOfWater(kit: Kit, mats: PaletteMaterials, x: number, y: number, z: number): void {
  kit.cyl(mats.glass, 0.032, 0.027, 0.11, [x, y + 0.055, z], { seg: 14 })
  kit.cyl(mats.waterBlue, 0.028, 0.025, 0.065, [x, y + 0.036, z], { seg: 12 })
}

/** Boat-shaped walnut table with laptops, notes, water, and a conference phone, plus twelve chairs. */
export function buildMeetingSet(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'meeting_furniture'
  const kit = new Kit()
  const screen = new THREE.MeshStandardMaterial({
    map: laptopScreenTexture(),
    emissiveMap: laptopScreenTexture(),
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.4,
    roughness: 0.3,
  })
  const { width: w, depth: d } = MEETING_TABLE
  const y = 0.765
  kit.at(MEETING_TABLE.x, 0, MEETING_TABLE.z, 0, () => {
    const shape = new THREE.Shape()
    shape.moveTo(-w / 2, -d * 0.36)
    shape.quadraticCurveTo(0, -d * 0.62, w / 2, -d * 0.36)
    shape.quadraticCurveTo(w / 2 + 0.06, 0, w / 2, d * 0.36)
    shape.quadraticCurveTo(0, d * 0.62, -w / 2, d * 0.36)
    shape.quadraticCurveTo(-w / 2 - 0.06, 0, -w / 2, -d * 0.36)
    const top = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 18 })
    // Planar mapping leaves metre-sized UVs; scale them so the grain runs along the table
    const uv = top.getAttribute('uv')
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / d + 0.5)
    kit.add(top.rotateX(-Math.PI / 2), mats.walnut, [0, y - 0.05, 0], { cast: true })
    kit.box(mats.charcoal, [w - 1.1, 0.006, 0.17], [0, y + 0.002, 0], { r: 0.002 })
    kit.box(mats.brassAccent, [w - 1.08, 0.005, 0.19], [0, y + 0.001, 0])
    for (const side of [-1, 1]) {
      kit.box(mats.walnut, [0.16, 0.66, 0.72], [side * (w / 2 - 0.85), 0.38, 0], { r: 0.03, cast: true })
      kit.box(mats.brassAccent, [0.3, 0.025, 0.86], [side * (w / 2 - 0.85), 0.03, 0], { r: 0.008 })
      kit.box(mats.brassAccent, [0.02, 0.12, 0.1], [side * 0.7, y - 0.07, 0])
    }

    // Conference phone, carafes, glasses, and a low planter down the middle
    for (let i = 0; i < 3; i += 1) kit.at(0, y + 0.012, 0, (i * Math.PI * 2) / 3, () => kit.box('#22262c', [0.075, 0.026, 0.17], [0, 0.012, 0.07], { r: 0.012 }))
    kit.cyl('#22262c', 0.065, 0.075, 0.035, [0, y + 0.03, 0], { seg: 20 })
    kit.cyl('#22c55e', 0.012, 0.012, 0.003, [0, y + 0.049, 0], { seg: 10 })
    for (const side of [-1, 1]) {
      const cx = side * 0.95
      kit.lathe(mats.glass, [[0, 0], [0.05, 0], [0.058, 0.08], [0.028, 0.18], [0.036, 0.23]], [cx, y, 0], { seg: 18 })
      kit.cyl(mats.waterBlue, 0.048, 0.046, 0.09, [cx, y + 0.047, 0], { seg: 16 })
      for (const dx of [0.12, 0.2]) drawGlassOfWater(kit, mats, cx + side * dx, y, 0.03)
      kit.box(mats.ceramicWhite, [0.42, 0.075, 0.13], [side * 1.55, y + 0.04, 0], { r: 0.012 })
      for (let l = 0; l < 22; l += 1) kit.leaf(LEAF_GREENS[l % 4]!, 0.13, 0.12, [side * 1.55 - 0.18 + (l % 11) * 0.036, y + 0.075, (l % 3) * 0.02 - 0.02], 0.8, l * 2.4)
    }
    MEETING_SEATS.forEach((seat, i) => {
      const sx = seat.x - MEETING_TABLE.x
      const outward = seat.row === 'south' ? 1 : -1
      const turn = seat.row === 'south' ? 0 : Math.PI
      if (i % 3 !== 1) drawLaptop(kit, screen, sx, y, outward * 0.42, turn)
      else {
        kit.box('#fbfaf5', [0.2, 0.006, 0.27], [sx, y + 0.004, outward * 0.42], { rot: [0, 0.12 * outward, 0] })
        kit.cyl(i % 2 ? '#1d4ed8' : '#111827', 0.0045, 0.0045, 0.14, [sx + 0.03, y + 0.012, outward * 0.42], { rot: [Math.PI / 2, 0, 0.5], seg: 6 })
      }
      drawGlassOfWater(kit, mats, sx + 0.26 * outward, y, outward * 0.32)
    })
  })
  group.add(kit.build('meeting_table'))

  const chair = new Kit()
  for (let i = 0; i < 4; i += 1) {
    chair.at(0, 0, 0, Math.PI / 4 + (i * Math.PI) / 2, () => {
      chair.box(mats.metal, [0.035, 0.025, 0.27], [0, 0.07, 0.13], { r: 0.01, rot: [0.12, 0, 0] })
      chair.ball('#15181c', 0.024, [0, 0.026, 0.25], { seg: 8 })
    })
  }
  chair.cyl(mats.metal, 0.024, 0.028, 0.33, [0, 0.24, 0], { seg: 10 })
  chair.box(mats.creamFabric, [0.5, 0.09, 0.47], [0, 0.44, 0.01], { r: 0.04, cast: true })
  // Horizontal quilting on a wrap-around back
  for (let i = 0; i < 4; i += 1) chair.shell(mats.creamFabric, 0.29 + i * 0.004, 0.1, 0.05, 1.9, [0, 0.52 + i * 0.112, 0.055 - i * 0.012], { cast: true })
  for (const side of [-1, 1]) {
    chair.tube(mats.metal, [[side * 0.2, 0.41, 0.12], [side * 0.29, 0.5, 0.12], [side * 0.285, 0.63, 0.06], [side * 0.255, 0.64, -0.12]], 0.012)
    chair.box('#2b2f36', [0.045, 0.02, 0.2], [side * 0.275, 0.648, -0.02], { r: 0.009 })
  }
  group.add(
    chair.buildInstanced(
      'meeting_chairs',
      MEETING_SEATS.map(({ x, z, facing }) => ({ x, z, rotationY: facing })),
    ),
  )
  return group
}

function drawArmchair(kit: Kit, mats: PaletteMaterials, fabric: THREE.Material | string): void {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl(mats.walnut, 0.022, 0.014, 0.18, [sx * 0.3, 0.09, sz * 0.27], { seg: 10, rot: [sz * -0.12, 0, sx * 0.12] })
  kit.box(fabric, [0.76, 0.16, 0.72], [0, 0.26, 0], { r: 0.05, cast: true })
  kit.box(fabric, [0.54, 0.13, 0.56], [0, 0.4, 0.05], { r: 0.055, cast: true })
  kit.box(fabric, [0.62, 0.52, 0.17], [0, 0.62, -0.28], { r: 0.075, rot: [-0.2, 0, 0], cast: true })
  for (const side of [-1, 1]) kit.box(fabric, [0.13, 0.34, 0.68], [side * 0.33, 0.44, 0.01], { r: 0.055, cast: true })
}

function drawFloorLamp(kit: Kit, mats: PaletteMaterials, x: number, z: number): void {
  kit.cyl(mats.brassAccent, 0.15, 0.16, 0.022, [x, 0.011, z], { seg: 22 })
  kit.tube(mats.brassAccent, [[x, 0.02, z], [x, 1.3, z], [x + 0.08, 1.62, z + 0.05], [x + 0.26, 1.66, z + 0.16]], 0.011)
  kit.lathe(mats.creamFabric, [[0.17, 0], [0.12, 0.2], [0, 0.205]], [x + 0.28, 1.42, z + 0.17], { seg: 20, cast: true })
  kit.ball(mats.studioLightGlow, 0.055, [x + 0.28, 1.47, z + 0.17], { seg: 10 })
}

/** Executive suite: panelled desk, leather chairs, credenza, bookcase, and rug-side details. */
export function buildCeoSuite(mats: PaletteMaterials, leadChair: Placement): THREE.Group {
  const kit = new Kit()
  const w = 2.4
  const d = 1.1
  const top = 0.78
  kit.at(CEO_DESK.x, 0, CEO_DESK.z, 0, () => {
    kit.box(mats.walnut, [w, 0.05, d], [0, top - 0.025, 0], { r: 0.014, cast: true })
    kit.box(mats.leatherDark, [1.3, 0.004, 0.62], [0, top + 0.001, 0.12])
    kit.box(mats.brassAccent, [w - 0.04, 0.012, d - 0.04], [0, top - 0.058, 0])
    for (const side of [-1, 1]) {
      const px = side * (w / 2 - 0.31)
      kit.box(mats.walnut, [0.52, 0.66, d - 0.14], [px, 0.39, 0], { r: 0.01, cast: true })
      kit.box('#1d1a18', [0.48, 0.06, d - 0.2], [px, 0.03, 0])
      for (let i = 0; i < 3; i += 1) {
        kit.box(mats.oakDark, [0.46, 0.185, 0.018], [px, 0.61 - i * 0.205, d / 2 - 0.062], { r: 0.006 })
        kit.cyl(mats.brassAccent, 0.008, 0.008, 0.15, [px, 0.65 - i * 0.205, d / 2 - 0.035], { rot: [0, 0, Math.PI / 2], seg: 8 })
      }
    }
    // Guest-side panelling
    kit.box(mats.walnut, [w - 1.1, 0.56, 0.03], [0, 0.43, -d / 2 + 0.12], { cast: true })
    for (let i = 0; i < 5; i += 1) kit.box(mats.oakDark, [0.36, 0.44, 0.012], [-0.9 + i * 0.45, 0.42, -d / 2 + (i === 0 || i === 4 ? 0.066 : 0.101)], { r: 0.005 })
    // Nameplate towards the guests
    kit.box(mats.brassAccent, [0.32, 0.055, 0.03], [0.2, top + 0.028, -0.46], { r: 0.008, rot: [-0.3, 0, 0] })
  })

  // Low credenza with books, art object, and a globe
  kit.at(-13, 0, -7.5, 0, () => {
    kit.box(mats.walnut, [2, 0.56, 0.5], [0, 0.4, 0], { r: 0.012, cast: true })
    kit.box(mats.marbleLight, [2.04, 0.025, 0.53], [0, 0.693, 0], { r: 0.006 })
    for (let i = 0; i < 4; i += 1) {
      kit.box(mats.oakDark, [0.47, 0.48, 0.016], [-0.735 + i * 0.49, 0.4, 0.253], { r: 0.005 })
      kit.box(mats.brassAccent, [0.012, 0.16, 0.018], [-0.735 + i * 0.49 + (i % 2 ? -0.2 : 0.2), 0.45, 0.268])
    }
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.18, 0.18]) kit.cyl(mats.brassAccent, 0.018, 0.012, 0.12, [sx, 0.06, sz], { seg: 8 })
    drawBooks(kit, -0.9, -0.45, 0.706, 0, 0.24, 11)
    kit.cyl(mats.brassAccent, 0.07, 0.08, 0.02, [0.7, 0.716, 0], { seg: 16 })
    kit.ring(mats.brassAccent, 0.115, 0.006, [0.7, 0.86, 0], { rot: [Math.PI / 2, 0, 0.4], seg: 24 })
    kit.ball('#3f7ea6', 0.105, [0.7, 0.86, 0], { seg: 18 })
    const lands: [number, number, number][] = [[0.05, 0.04, 0.075], [-0.05, 0.05, 0.07], [0.02, -0.05, 0.08], [-0.075, -0.02, 0.05]]
    for (const [lx, ly, lz] of lands) kit.ball('#7fa35a', 0.034, [0.7 + lx, 0.86 + ly, lz], { scale: [1, 0.8, 0.7], seg: 8 })
    kit.lathe(mats.ceramicWhite, [[0, 0], [0.05, 0], [0.085, 0.1], [0.05, 0.2], [0.035, 0.26], [0.045, 0.28], [0, 0.2]], [0.1, 0.706, 0], { seg: 20 })
  })

  const executive = new Kit()
  drawExecutiveChair(executive, mats)
  const guest = new Kit()
  drawArmchair(guest, mats, mats.leatherDark)

  drawBookcase(kit, mats, -9.32, -8.1, -Math.PI / 2, 1.9, 2.1, 5)
  drawSideTable(kit, mats, -15.4, -6.3)
  const group = new THREE.Group()
  group.name = 'ceo_suite'
  group.add(
    kit.build('ceo_furniture'),
    executive.buildInstanced('ceo_chair', [leadChair]),
    guest.buildInstanced('ceo_guest_chairs', [
      { x: -14.35, z: -10.5, rotationY: 0.12 },
      { x: -11.65, z: -10.5, rotationY: -0.12 },
    ]),
  )
  return group
}

function drawExecutiveChair(kit: Kit, mats: PaletteMaterials): void {
  for (let i = 0; i < 5; i += 1) {
    kit.at(0, 0, 0, (i * Math.PI * 2) / 5, () => {
      kit.box(mats.metal, [0.05, 0.03, 0.3], [0, 0.085, 0.16], { r: 0.012, rot: [0.1, 0, 0] })
      kit.ball('#101317', 0.03, [0, 0.032, 0.29], { seg: 8 })
    })
  }
  kit.cyl(mats.metal, 0.026, 0.03, 0.3, [0, 0.22, 0])
  kit.box(mats.leatherDark, [0.54, 0.11, 0.52], [0, 0.41, 0.02], { r: 0.05, cast: true })
  // Horizontally channelled high back with a head cushion
  for (let i = 0; i < 6; i += 1) {
    kit.box(mats.leatherDark, [0.52 - i * 0.012, 0.112, 0.1], [0, 0.55 + i * 0.106, -0.21 - i * 0.016], { r: 0.045, rot: [-0.14, 0, 0], cast: true })
  }
  kit.box(mats.leatherDark, [0.34, 0.13, 0.08], [0, 1.2, -0.27], { r: 0.038, cast: true })
  kit.box(mats.charcoal, [0.42, 0.62, 0.02], [0, 0.82, -0.31], { r: 0.008, rot: [-0.14, 0, 0] })
  for (const side of [-1, 1]) {
    kit.tube(mats.metal, [[side * 0.2, 0.38, 0], [side * 0.31, 0.42, 0], [side * 0.31, 0.6, 0.02]], 0.014)
    kit.box(mats.leatherDark, [0.075, 0.045, 0.3], [side * 0.31, 0.62, 0], { r: 0.02 })
  }
}

/** Open bookcase with real rows of books and a few objects. Front faces local +z. */
function drawBookcase(kit: Kit, mats: PaletteMaterials, x: number, z: number, rotationY: number, w: number, h: number, seed: number): void {
  const depth = 0.32
  const shelves = 5
  const pitch = (h - 0.1) / shelves
  kit.at(x, 0, z, rotationY, () => {
    for (const side of [-1, 1]) kit.box(mats.walnut, [0.035, h, depth], [side * (w / 2 - 0.018), h / 2, 0], { cast: true })
    kit.box(mats.walnut, [w - 0.04, h - 0.04, 0.012], [0, h / 2, -depth / 2 + 0.006])
    kit.box(mats.walnut, [w + 0.03, 0.04, depth + 0.02], [0, h - 0.02, 0], { r: 0.008, cast: true })
    kit.box('#1d1a18', [w - 0.05, 0.07, depth - 0.04], [0, 0.035, -0.01])
    for (let s = 0; s < shelves; s += 1) {
      const y = 0.09 + s * pitch
      kit.box(mats.walnut, [w - 0.06, 0.026, depth - 0.02], [0, y, 0])
      const top = y + 0.014
      const left = -w / 2 + 0.05
      const right = w / 2 - 0.05
      const kind = (s + seed) % 4
      if (kind === 1) {
        drawBooks(kit, left, left + (right - left) * 0.55, top, 0.02, pitch * 0.8, seed * 13 + s)
        kit.lathe('#c8b79c', [[0, 0], [0.04, 0], [0.065, 0.07], [0.03, 0.16], [0.036, 0.18], [0, 0.12]], [right - 0.28, top, 0.02], { seg: 16 })
        kit.box('#33475b', [0.16, 0.2, 0.014], [right - 0.1, top + 0.1, -0.03], { rot: [-0.16, 0, 0] })
        kit.box('#efe9dc', [0.12, 0.16, 0.004], [right - 0.1, top + 0.1, -0.021], { rot: [-0.16, 0, 0] })
      } else if (kind === 2) {
        for (let b = 0; b < 4; b += 1) kit.box(BOOK_COLORS[(seed + b * 3) % BOOK_COLORS.length]!, [0.24 - b * 0.015, 0.032, 0.17], [left + 0.13, top + 0.017 + b * 0.033, 0.02], { rot: [0, b * 0.08 - 0.1, 0] })
        drawBooks(kit, left + 0.32, right, top, 0.02, pitch * 0.8, seed * 17 + s)
      } else {
        drawBooks(kit, left, right, top, 0.02, pitch * 0.82, seed * 19 + s)
      }
    }
  })
}

function drawSideTable(kit: Kit, mats: PaletteMaterials, x: number, z: number): void {
  kit.cyl(mats.walnut, 0.24, 0.24, 0.025, [x, 0.52, z], { seg: 26, cast: true })
  kit.ring(mats.brassAccent, 0.24, 0.008, [x, 0.52, z], { seg: 26 })
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI * 2) / 3
    kit.tube(mats.brassAccent, [[x + Math.cos(a) * 0.17, 0.01, z + Math.sin(a) * 0.17], [x + Math.cos(a) * 0.05, 0.28, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.17, 0.51, z + Math.sin(a) * 0.17]], 0.009)
  }
}

/** Library: four tall bookcases, two reading tables with lamps, and a reading corner. */
export function buildLibrary(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  ;[-1.05, 0.55, 2.15, 3.75].forEach((x, i) => drawBookcase(kit, mats, x, -11, 0, 1.5, 2.3, i * 2 + 1))

  const tables = [-0.7, 1.5]
  for (const [index, x] of tables.entries()) {
    kit.at(x, 0, -8.7, Math.PI / 2, () => {
      kit.box(mats.walnut, [1.8, 0.04, 0.9], [0, 0.745, 0], { r: 0.012, cast: true })
      kit.box(mats.oakDark, [1.62, 0.07, 0.74], [0, 0.69, 0])
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl(mats.walnut, 0.032, 0.02, 0.68, [sx * 0.8, 0.34, sz * 0.36], { seg: 10, cast: true })
      // Banker's lamp with a green shade
      kit.cyl(mats.brassAccent, 0.075, 0.085, 0.02, [0, 0.776, 0], { seg: 18 })
      kit.cyl(mats.brassAccent, 0.009, 0.009, 0.28, [0, 0.92, 0], { seg: 8 })
      kit.cyl('#1f6b4d', 0.055, 0.075, 0.3, [0, 1.07, 0], { rot: [0, 0, Math.PI / 2], scale: [0.8, 1, 1], seg: 16 })
      kit.box(mats.studioLightGlow, [0.24, 0.008, 0.05], [0, 1.012, 0])
      // Open books and a stack
      for (const side of [-1, 1]) {
        const bx = side * 0.42
        for (const page of [-1, 1]) kit.box('#faf6ea', [0.13, 0.012, 0.19], [bx + page * 0.066, 0.776, side * 0.2], { rot: [0, 0, page * 0.1] })
        for (let l = 0; l < 7; l += 1) for (const page of [-1, 1]) kit.box('#a8b0b8', [0.09, 0.001, 0.004], [bx + page * 0.066, 0.7835, side * 0.2 - 0.07 + l * 0.023], { rot: [0, 0, page * 0.1] })
      }
      for (let b = 0; b < 4; b += 1) kit.box(BOOK_COLORS[(index * 4 + b * 2) % BOOK_COLORS.length]!, [0.2, 0.032, 0.15], [0.72, 0.782 + b * 0.033, 0.1], { rot: [0, b * 0.14, 0] })
    })
  }

  kit.at(3.9, 0, -7.4, -0.8, () => drawArmchair(kit, mats, '#a4573a'))
  drawSideTable(kit, mats, 3.05, -6.9)
  drawFloorLamp(kit, mats, 4.5, -8.2)
  drawBooks(kit, 2.98, 3.12, 0.533, -6.9, 0.17, 41)

  const chair = new Kit()
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) chair.cyl(mats.walnut, 0.018, 0.013, 0.44, [sx * 0.19, 0.22, sz * 0.18], { seg: 8, rot: [sz * -0.07, 0, sx * 0.07], cast: true })
  chair.box(mats.creamFabric, [0.46, 0.06, 0.44], [0, 0.465, 0], { r: 0.026, cast: true })
  for (const side of [-1, 1]) chair.box(mats.walnut, [0.028, 0.46, 0.028], [side * 0.2, 0.68, -0.2], { rot: [-0.12, 0, 0], cast: true })
  for (const y of [0.66, 0.77, 0.88]) chair.box(mats.walnut, [0.4, 0.055, 0.018], [0, y, -0.2 - (y - 0.68) * 0.12], { r: 0.007, rot: [-0.12, 0, 0] })
  const seats: Placement[] = tables.flatMap((x) => [
    { x: x - 0.75, z: -8.7, rotationY: Math.PI / 2 },
    { x: x + 0.75, z: -8.7, rotationY: -Math.PI / 2 },
  ])

  const group = new THREE.Group()
  group.name = 'library_furniture'
  group.add(kit.build('library_static'), chair.buildInstanced('library_chairs', seats))
  return group
}

/** Lounge: three-seat sofa, armchairs, beanbags, a nested coffee table, and a lamp. */
export function buildLounge(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  const cx = -11.7
  kit.at(cx, 0, 6.1, 0, () => {
    for (const sx of [-1.1, 1.1]) for (const sz of [-0.32, 0.32]) kit.cyl(mats.walnut, 0.028, 0.018, 0.14, [sx, 0.07, sz], { seg: 10 })
    kit.box(mats.sofaFabric, [2.5, 0.2, 0.9], [0, 0.24, 0], { r: 0.045, cast: true })
    for (const i of [-1, 0, 1]) {
      kit.box(mats.sofaFabric, [0.7, 0.17, 0.68], [i * 0.71, 0.41, 0.08], { r: 0.06, cast: true })
      kit.box(mats.sofaFabric, [0.7, 0.46, 0.2], [i * 0.71, 0.66, -0.28], { r: 0.08, rot: [-0.16, 0, 0], cast: true })
    }
    for (const side of [-1, 1]) kit.box(mats.sofaFabric, [0.18, 0.46, 0.88], [side * 1.17, 0.43, 0], { r: 0.07, cast: true })
    kit.box('#d9a441', [0.4, 0.38, 0.13], [-0.86, 0.68, -0.08], { r: 0.06, rot: [-0.3, 0.2, 0.1] })
    kit.box('#efe6d6', [0.38, 0.36, 0.13], [0.9, 0.67, -0.08], { r: 0.06, rot: [-0.3, -0.24, -0.08] })
    // Knitted throw over the arm
    kit.box('#c9b79a', [0.2, 0.02, 0.5], [1.17, 0.672, 0.05], { r: 0.008 })
    kit.box('#c9b79a', [0.016, 0.34, 0.5], [1.269, 0.51, 0.05], { r: 0.006 })
  })
  kit.at(cx - 2.15, 0, 7.9, Math.PI / 2 - 0.15, () => drawArmchair(kit, mats, '#c08a4a'))
  kit.at(cx + 2.15, 0, 7.9, -Math.PI / 2 + 0.15, () => drawArmchair(kit, mats, '#c08a4a'))

  // Nested round coffee tables with magazines and cups
  kit.cyl(mats.oak, 0.5, 0.5, 0.035, [cx - 0.1, 0.4, 7.75], { seg: 34, cast: true })
  kit.cyl(mats.marbleLight, 0.32, 0.32, 0.025, [cx + 0.5, 0.31, 8.05], { seg: 28, cast: true })
  for (const [tx, tz, r, h] of [[cx - 0.1, 7.75, 0.38, 0.385], [cx + 0.5, 8.05, 0.24, 0.3]] as const) {
    for (let i = 0; i < 3; i += 1) {
      const a = (i * Math.PI * 2) / 3 + 0.5
      kit.cyl(mats.charcoal, 0.014, 0.012, h, [tx + Math.cos(a) * r, h / 2, tz + Math.sin(a) * r], { seg: 8 })
    }
  }
  ;['#c2410c', '#f4f1ea', '#1f4e79'].forEach((color, i) => kit.box(color, [0.21, 0.008, 0.28], [cx - 0.3, 0.422 + i * 0.008, 7.72], { rot: [0, 0.3 - i * 0.25, 0] }))
  kit.lathe('#e8e4da', [[0, 0], [0.05, 0], [0.1, 0.05], [0.093, 0.05], [0, 0.015]], [cx + 0.14, 0.418, 7.6], { seg: 18 })
  for (let i = 0; i < 4; i += 1) kit.ball(['#f2a93b', '#c23b2e', '#7da63d', '#f2a93b'][i]!, 0.034, [cx + 0.14 + Math.cos(i * 1.6) * 0.04, 0.46, 7.6 + Math.sin(i * 1.6) * 0.04], { seg: 8 })

  // Beanbags: slumped teardrops with a seam and a top knot
  const bags = [['#2fa84f', -1.35, 9.15, 0.2], ['#e2582a', 0, 9.4, 0], ['#2d6fd6', 1.35, 9.15, -0.2]] as const
  for (const [color, dx, z, turn] of bags) {
    kit.at(cx + dx, 0, z, turn, () => {
      kit.lathe(color, [[0, 0.01], [0.34, 0.02], [0.45, 0.12], [0.46, 0.22], [0.4, 0.34], [0.3, 0.46], [0.2, 0.58], [0.1, 0.68], [0.035, 0.73], [0, 0.735]], [0, 0, 0.06], { seg: 22, rot: [0.16, 0, 0], cast: true })
      kit.ball(color, 0.3, [0, 0.26, -0.12], { scale: [1.12, 0.62, 0.9], seg: 14 })
      kit.cyl(color, 0.02, 0.035, 0.05, [0, 0.745, 0.18], { seg: 8 })
    })
  }
  drawFloorLamp(kit, mats, cx - 1.65, 5.75)
  drawSideTable(kit, mats, cx + 1.65, 6.15)
  kit.lathe(mats.ceramicWhite, [[0, 0], [0.04, 0], [0.06, 0.07], [0.052, 0.07], [0, 0.06]], [cx + 1.65, 0.533, 6.15], { seg: 14 })
  for (let l = 0; l < 14; l += 1) kit.leaf(LEAF_GREENS[l % 4]!, 0.16, 0.12, [cx + 1.65, 0.595, 6.15], 1 - l * 0.08, l * 2.4)
  return kit.build('lounge_furniture')
}

/** West side of the open plan: a huddle table, storage wall, printer, and a mobile whiteboard. */
export function buildHuddleArea(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  const { x, z } = HUDDLE_TABLE
  kit.cyl(mats.oak, 0.62, 0.62, 0.032, [x, 0.74, z], { seg: 40, cast: true })
  kit.lathe(mats.charcoal, [[0.34, 0], [0.33, 0.018], [0.06, 0.04], [0.035, 0.1], [0.035, 0.66], [0.13, 0.72]], [x, 0, z], { seg: 24, cast: true })
  const screen = new THREE.MeshStandardMaterial({ map: laptopScreenTexture(), roughness: 0.35 })
  drawLaptop(kit, screen, x - 0.05, 0.756, z + 0.3, 0.1)
  kit.box('#fbfaf5', [0.2, 0.006, 0.27], [x + 0.3, 0.76, z - 0.08], { rot: [0, 1.4, 0] })
  ;['#fde68a', '#bfdbfe', '#fecaca'].forEach((color, i) => kit.box(color, [0.07, 0.006, 0.07], [x - 0.28 + i * 0.05, 0.76, z - 0.22 + i * 0.06], { rot: [0, i * 0.4, 0] }))
  kit.lathe('#2e6f58', [[0, 0], [0.034, 0.002], [0.039, 0.09], [0.034, 0.09], [0, 0.07]], [x + 0.18, 0.756, z + 0.28], { seg: 14 })

  // Storage wall: lockers below, planter boxes and binders on top
  const wx = -15.95
  for (let i = 0; i < 8; i += 1) {
    const cz = -2.8 + i * 0.8
    kit.box(mats.ceramicWhite, [0.5, 0.92, 0.79], [wx, 0.52, cz], { cast: true })
    kit.box(i % 3 === 1 ? mats.oak : '#e7e4dd', [0.016, 0.88, 0.385], [wx + 0.256, 0.52, cz - 0.195], { r: 0.004 })
    kit.box(i % 3 === 1 ? mats.oak : '#e7e4dd', [0.016, 0.88, 0.385], [wx + 0.256, 0.52, cz + 0.195], { r: 0.004 })
    for (const side of [-1, 1]) kit.box(mats.charcoal, [0.016, 0.13, 0.012], [wx + 0.27, 0.62, cz + side * 0.035])
  }
  kit.box('#2a2f36', [0.46, 0.06, 6.38], [wx, 0.03, 0])
  kit.box(mats.oak, [0.54, 0.035, 6.42], [wx, 0.998, 0], { r: 0.008, cast: true })
  for (const cz of [-2.4, 2.4]) {
    kit.box(mats.charcoal, [0.26, 0.2, 1.3], [wx, 1.115, cz], { r: 0.01, cast: true })
    for (let l = 0; l < 52; l += 1) kit.leaf(LEAF_GREENS[l % 4]!, 0.24 + (l % 5) * 0.03, 0.2, [wx + ((l % 3) - 1) * 0.06, 1.2, cz - 0.6 + (l / 52) * 1.2], 0.55 + (l % 4) * 0.22, l * 2.4)
  }
  kit.at(wx, 0, -1.2, Math.PI / 2, () => drawBooks(kit, -0.35, 0.35, 1.016, 0.02, 0.3, 77))
  // Multifunction printer on the storage wall
  kit.at(wx + 0.02, 1.016, 0.55, Math.PI / 2, () => {
    kit.box('#eceff1', [0.6, 0.3, 0.44], [0, 0.15, 0], { r: 0.02, cast: true })
    kit.box('#2b3138', [0.58, 0.05, 0.4], [0, 0.325, -0.01], { r: 0.015 })
    kit.box('#2b3138', [0.4, 0.05, 0.03], [0, 0.2, 0.212])
    kit.box('#ffffff', [0.22, 0.006, 0.16], [0, 0.185, 0.27], { rot: [0.12, 0, 0] })
    kit.box('#1a1d22', [0.15, 0.02, 0.09], [0.19, 0.355, 0.13], { rot: [0.4, 0, 0] })
    kit.box('#4aa3df', [0.1, 0.004, 0.055], [0.19, 0.367, 0.135], { rot: [0.4, 0, 0] })
    kit.box('#cfd5da', [0.54, 0.085, 0.01], [0, 0.07, 0.222], { r: 0.003 })
  })

  // Mobile whiteboard with a sketched flow
  kit.at(-13.2, 0, -3.1, 0.25, () => {
    kit.box(mats.metal, [1.7, 1.1, 0.02], [0, 1.35, 0], { r: 0.006, cast: true })
    kit.box('#fdfdfb', [1.64, 1.04, 0.006], [0, 1.35, 0.011])
    for (const side of [-1, 1]) {
      kit.cyl(mats.metal, 0.016, 0.016, 1.85, [side * 0.82, 0.96, -0.01], { seg: 8 })
      kit.box(mats.metal, [0.04, 0.03, 0.55], [side * 0.82, 0.07, 0], { r: 0.01 })
      for (const dz of [-0.24, 0.24]) kit.ball('#15181c', 0.03, [side * 0.82, 0.03, dz], { seg: 8 })
    }
    kit.box(mats.metal, [1.2, 0.02, 0.07], [0, 0.8, 0.04])
    ;['#dc2626', '#2563eb', '#16a34a'].forEach((color, i) => kit.cyl(color, 0.01, 0.01, 0.12, [-0.2 + i * 0.17, 0.82, 0.045], { rot: [0, 0, Math.PI / 2], seg: 8 }))
    const boxes = [[-0.55, 1.6, '#2563eb'], [0, 1.6, '#16a34a'], [0.55, 1.6, '#dc2626'], [0, 1.22, '#b7791f']] as const
    for (const [bx, by, color] of boxes) {
      for (const dy of [-0.09, 0.09]) kit.box(color, [0.32, 0.01, 0.002], [bx, by + dy, 0.016])
      for (const dx of [-0.16, 0.16]) kit.box(color, [0.01, 0.18, 0.002], [bx + dx, by, 0.016])
      kit.box('#4b5563', [0.2, 0.012, 0.002], [bx, by + 0.02, 0.016])
      kit.box('#9ca3af', [0.14, 0.01, 0.002], [bx, by - 0.025, 0.016])
    }
    for (const bx of [-0.275, 0.275]) kit.box('#374151', [0.2, 0.008, 0.002], [bx, 1.6, 0.016])
    kit.box('#374151', [0.008, 0.19, 0.002], [0, 1.41, 0.016])
  })

  const chair = new Kit()
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) chair.cyl(mats.oak, 0.016, 0.012, 0.44, [sx * 0.19, 0.22, sz * 0.18], { seg: 8, rot: [sz * -0.12, 0, sx * 0.12], cast: true })
  chair.box('#2f6b62', [0.44, 0.045, 0.42], [0, 0.45, 0.01], { r: 0.02, cast: true })
  chair.shell('#2f6b62', 0.25, 0.32, 0.022, 2.7, [0, 0.46, 0.03], { cast: true, seg: 14 })
  const group = new THREE.Group()
  group.name = 'huddle_area'
  group.add(
    kit.build('huddle_static'),
    chair.buildInstanced('huddle_chairs', [0.6, 2.17, 3.74, 5.31].map((a) => ({ x: x + Math.sin(a) * 0.78, z: z + Math.cos(a) * 0.78, rotationY: a + Math.PI }))),
  )
  return group
}

/** Slatted benches with planters along the south glass railing. */
export function buildWindowBenches(mats: PaletteMaterials, centres: readonly Point2D[]): THREE.Group {
  const kit = new Kit()
  for (const { x, z } of centres) {
    kit.at(x, 0, z, 0, () => {
      for (let i = 0; i < 6; i += 1) kit.box(mats.oak, [1.9, 0.035, 0.06], [0, 0.45, -0.19 + i * 0.076], { r: 0.008, cast: true })
      for (const side of [-1, 1]) {
        kit.box(mats.charcoal, [0.05, 0.43, 0.42], [side * 0.8, 0.215, 0], { r: 0.008 })
        kit.box(mats.charcoal, [0.62, 0.52, 0.46], [side * 1.32, 0.26, 0], { r: 0.015, cast: true })
        for (let l = 0; l < 46; l += 1) kit.leaf(LEAF_GREENS[l % 4]!, 0.32 + (l % 6) * 0.05, 0.2, [side * 1.32 - 0.24 + (l % 8) * 0.068, 0.5, -0.14 + (l % 5) * 0.07], 0.6 + (l % 4) * 0.24, l * 2.4)
      }
      kit.box('#d9a441', [0.36, 0.1, 0.36], [-0.5, 0.52, 0], { r: 0.045 })
    })
  }
  return kit.build('window_benches')
}
