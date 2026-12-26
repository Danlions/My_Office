import * as THREE from 'three'
import { UPPER_OFFSET } from '../data/officeLayout'
import {
  BED,
  BEDS,
  COMMON_ARMCHAIRS,
  COMMON_BEANBAGS,
  COMMON_SOFA,
  COMMON_TABLE,
  DINING_CHAIRS,
  DINING_TABLE,
  DORM_DESK,
  DORM_DESKS,
  DORM_DESK_CHAIRS,
  KITCHENETTE,
  LAUNDRY,
  NIGHTSTANDS,
  TV_WALL,
  VANITY,
  WARDROBES,
} from '../data/upperFloor'
import type { ManagedAgentNavState } from './agentNavigation'
import type { CafeMaterials } from './cafe'
import { LEAF_GREENS, drawArmchair, drawBeanbag, drawBooks, drawFloorLamp, drawLaptop, drawSofa } from './furnishings'
import { Kit, type Placement } from './kit'
import type { PaletteMaterials } from './props'
import { SeatSet } from './seats'
import { laptopScreenTexture, movieTexture } from './textures'

/** Every resident picked their own bedding */
const DUVETS = ['#2f6b57', '#33617f', '#b5533a', '#c98bab', '#d2b06b', '#5a6f8f', '#8a4b52', '#8fb0a0', '#b79bd0', '#6f7f56', '#4c5a68', '#7d3640', '#7f9fc9']

/** Duvets lie flat on empty beds and cover whoever is asleep. */
export class Duvets {
  readonly group = new THREE.Group()
  private readonly flat: THREE.InstancedMesh[]
  private readonly cover: THREE.InstancedMesh[]
  private readonly cosy: number[]
  private readonly matrix = new THREE.Matrix4()
  private readonly turn = new THREE.Quaternion()
  private readonly up = new THREE.Vector3(0, 1, 0)

  constructor() {
    this.group.name = 'duvets'
    const { width: w, length: l, mattressY: y } = BED
    // Local +z points to the foot of the bed
    const flat = new Kit()
    flat.box('#ffffff', [w + 0.03, 0.075, l * 0.62], [0, y + 0.045, l * 0.17], { r: 0.034, cast: true })
    flat.box('#e2e2e2', [w + 0.035, 0.05, 0.3], [0, y + 0.082, -l * 0.1], { r: 0.024 })
    for (const side of [-1, 1]) flat.box('#f1f1f1', [0.03, 0.17, l * 0.6], [side * (w / 2 + 0.012), y - 0.02, l * 0.17], { r: 0.012 })
    // Hump over chest, belly, legs, and feet
    const cover = new Kit()
    const profile = [0.3, 0.31, 0.315, 0.31, 0.3, 0.285, 0.275, 0.27, 0.28, 0.31, 0.35]
    profile.forEach((h, i) => cover.ball('#ffffff', 1, [0, y + 0.02, -0.32 + i * 0.112], { scale: [w / 2 + 0.03, h, 0.25], seg: 18, cast: true }))
    cover.box('#f1f1f1', [w + 0.04, 0.17, 1.38], [0, y - 0.01, 0.29], { r: 0.05, cast: true })
    cover.ball('#e2e2e2', 1, [0, y + 0.02, -0.44], { scale: [w / 2 + 0.034, 0.3, 0.15], seg: 18 })
    const place: Placement[] = BEDS.map(({ x, z, facing }) => ({ x, z, rotationY: facing }))
    this.flat = this.tinted(flat, place)
    this.cover = this.tinted(cover, place)
    this.cosy = BEDS.map(() => -1)
    this.update([], 0, true)
  }

  update(agents: readonly ManagedAgentNavState[], delta: number, still: boolean): void {
    BEDS.forEach((bed, i) => {
      const asleep = agents.some((a) => a.activity === 'sleep' && a.dock === 'docked' && a.arrived && Math.cos(a.facing - bed.facing) > 0.97 && Math.hypot(a.x - UPPER_OFFSET - bed.x, a.z - bed.z) < 0.5)
      const before = this.cosy[i]!
      // A moment to lie down first, so the duvet follows the sleeper
      const now = still || before < 0 ? (asleep ? 1 : 0) : THREE.MathUtils.clamp(before + (asleep ? delta / 2.4 : -delta / 0.7), 0, 1)
      if (now === before) return
      this.cosy[i] = now
      const drawn = THREE.MathUtils.smoothstep(now, 0.45, 1)
      this.set(this.flat, i, bed, drawn < 0.02 ? 1 : Math.max(0.001, 1 - drawn * 2.5))
      this.set(this.cover, i, bed, Math.max(0.001, drawn))
    })
  }

  /** `amount` pulls the bedding from the foot of the bed upwards. */
  private set(meshes: readonly THREE.InstancedMesh[], i: number, { x, z, facing }: (typeof BEDS)[number], amount: number): void {
    const hidden = amount <= 0.001
    const foot = (BED.length / 2) * (1 - amount) * Math.cos(facing)
    this.turn.setFromAxisAngle(this.up, facing)
    this.matrix.compose(new THREE.Vector3(x, 0, z + foot), this.turn, hidden ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(1, 1, amount))
    for (const mesh of meshes) {
      mesh.setMatrixAt(i, this.matrix)
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  private tinted(kit: Kit, place: readonly Placement[]): THREE.InstancedMesh[] {
    const group = kit.buildInstanced('duvet', place)
    const color = new THREE.Color()
    const meshes = group.children as THREE.InstancedMesh[]
    for (const mesh of meshes) {
      mesh.frustumCulled = false
      place.forEach((_, i) => mesh.setColorAt(i, color.set(DUVETS[i % DUVETS.length]!)))
    }
    this.group.add(group)
    return meshes
  }
}

export interface DormitoryHandle {
  group: THREE.Group
  seats: SeatSet[]
  duvets: Duvets
}

/** Both dormitories with the common room between them. */
export function buildDormitory(mats: PaletteMaterials, cafe: CafeMaterials): DormitoryHandle {
  const group = new THREE.Group()
  group.name = 'dormitory'
  const kit = new Kit()
  drawBeds(kit, mats, cafe)
  WARDROBES.forEach((w, i) => kit.at(w.x, 0, w.z, w.facing, () => drawWardrobe(kit, mats, w.width, i)))
  DORM_DESKS.forEach((desk, i) => kit.at(desk.x, 0, desk.z, desk.facing, () => drawDormDesk(kit, mats, cafe, i)))
  drawVanity(kit, mats, cafe)
  drawCommonRoom(kit, mats, cafe)
  drawKitchenette(kit, mats, cafe)
  drawLaundry(kit, mats, cafe)
  const duvets = new Duvets()

  const chair = new Kit()
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) chair.cyl(mats.oak, 0.016, 0.012, 0.44, [sx * 0.185, 0.22, sz * 0.18], { seg: 8, rot: [sz * -0.1, 0, sx * 0.1], cast: true })
  chair.box(mats.oak, [0.43, 0.025, 0.42], [0, 0.435, 0], { r: 0.01, cast: true })
  chair.box('#d8c7a6', [0.4, 0.045, 0.39], [0, 0.465, 0.01], { r: 0.02 })
  for (const side of [-1, 1]) chair.cyl(mats.oak, 0.013, 0.015, 0.42, [side * 0.185, 0.64, -0.205], { seg: 8, rot: [-0.12, 0, 0] })
  for (const [y, h] of [[0.68, 0.05], [0.8, 0.09]] as const) chair.box(mats.oak, [0.4, h, 0.02], [0, y, -0.2 - (y - 0.6) * 0.12], { r: 0.009, rot: [-0.12, 0, 0], cast: true })
  const places = [...DINING_CHAIRS, ...DORM_DESK_CHAIRS].map(({ x, z, facing }) => ({ x, z, rotationY: facing }))
  const chairs = chair.buildInstanced('dorm_chairs', places)
  group.add(kit.build('dormitory_furniture'), duvets.group, chairs)
  return { group, seats: [new SeatSet(chairs, places, UPPER_OFFSET)], duvets }
}

function drawBeds(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const { width: w, length: l, mattressY: y } = BED
  BEDS.forEach((bed, i) => {
    const wood = bed.wing === 'women' ? mats.oak : mats.walnut
    kit.at(bed.x, 0, bed.z, bed.facing, () => {
      // Frame on legs, slatted sides, and an upholstered headboard
      kit.box(wood, [w, 0.16, l], [0, 0.24, 0], { r: 0.014, cast: true })
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(mats.charcoal, [0.06, 0.17, 0.06], [sx * (w / 2 - 0.06), 0.085, sz * (l / 2 - 0.1)])
      kit.box('#f4f1ea', [w - 0.05, y - 0.32, l - 0.08], [0, (y + 0.32) / 2, 0.01], { r: 0.05, cast: true })
      kit.box(wood, [w, 0.98, 0.05], [0, 0.53, -l / 2 + 0.025], { r: 0.012, cast: true })
      const pad = bed.wing === 'women' ? '#c9a3ab' : '#51636f'
      for (let k = 0; k < 4; k += 1) kit.box(pad, [w / 4 - 0.02, 0.46, 0.05], [(k - 1.5) * (w / 4 - 0.005), 0.76, -l / 2 + 0.07], { r: 0.022 })
      kit.box(wood, [w, 0.46, 0.04], [0, 0.27, l / 2 - 0.02], { r: 0.01, cast: true })
      kit.box('#ffffff', [0.68, 0.13, 0.36], [0, y + 0.06, -l / 2 + 0.31], { r: 0.055, rot: [0.16, 0, 0], cast: true })
      kit.box('#efe9dd', [0.4, 0.1, 0.24], [bed.side * -0.12, y + 0.12, -l / 2 + 0.17], { r: 0.045, rot: [0.75, 0, 0] })
      // Slippers beside the bed
      for (const dx of [-0.07, 0.07]) {
        const sx = bed.side * Math.cos(bed.facing) * (w / 2 + 0.13) + dx
        kit.box(['#4c6f8f', '#b56a5a', '#6b7f5b'][i % 3]!, [0.09, 0.03, 0.23], [sx, 0.02, 0.62], { r: 0.012 })
        kit.box('#e8e2d4', [0.094, 0.035, 0.09], [sx, 0.04, 0.66], { r: 0.014 })
      }
    })
    const stand = NIGHTSTANDS[i]!
    kit.at(stand.x, 0, stand.z, bed.facing, () => {
      kit.box(wood, [0.4, 0.44, 0.38], [0, 0.27, 0], { r: 0.012, cast: true })
      for (const h of [0.18, 0.37]) {
        kit.box(mats.oakDark, [0.35, 0.16, 0.012], [0, h, 0.192], { r: 0.004 })
        kit.ball(mats.brassAccent, 0.012, [0, h, 0.204], { seg: 8 })
      }
      kit.cyl(mats.brassAccent, 0.05, 0.06, 0.015, [-0.08, 0.498, -0.05], { seg: 16 })
      kit.cyl(mats.brassAccent, 0.008, 0.008, 0.2, [-0.08, 0.59, -0.05], { seg: 8 })
      kit.lathe(mats.creamFabric, [[0.095, 0], [0.065, 0.13], [0, 0.132]], [-0.08, 0.65, -0.05], { seg: 18, cast: true })
      kit.ball(cafe.bulb, 0.03, [-0.08, 0.68, -0.05], { seg: 8 })
      if (i % 3 === 0) kit.box('#15181c', [0.075, 0.009, 0.15], [0.1, 0.496, 0.05], { r: 0.004, rot: [0, 0.3, 0] })
      else if (i % 3 === 1) for (let b = 0; b < 3; b += 1) kit.box(['#274c77', '#e9e2d2', '#8c2f39'][b]!, [0.13, 0.025, 0.18], [0.09, 0.505 + b * 0.026, 0.02], { rot: [0, b * 0.2, 0] })
      else {
        kit.cyl(mats.glass, 0.03, 0.026, 0.1, [0.1, 0.54, 0.05], { seg: 12 })
        kit.cyl(mats.waterBlue, 0.026, 0.024, 0.055, [0.1, 0.52, 0.05], { seg: 12 })
      }
    })
  })
}

/** Free-standing row of wardrobes; the doors face local +z, the back is finished as well. */
function drawWardrobe(kit: Kit, mats: PaletteMaterials, width: number, variant: number): void {
  const units = Math.round(width / 0.72)
  const step = width / units
  const body = variant ? '#efe8dc' : mats.walnut
  const front = variant ? '#e6d3cd' : mats.oak
  const h = 2.1
  kit.box(body, [width, h - 0.1, 0.58], [0, h / 2 + 0.03, -0.01], { cast: true })
  kit.box(mats.charcoal, [width - 0.06, 0.08, 0.5], [0, 0.04, -0.02])
  kit.box(body, [width + 0.04, 0.05, 0.64], [0, h + 0.005, 0], { r: 0.01, cast: true })
  for (let i = 0; i < units; i += 1) {
    const x = -width / 2 + step * (i + 0.5)
    for (const side of [-1, 1]) {
      kit.box(front, [step / 2 - 0.012, h - 0.18, 0.018], [x + (side * step) / 4, h / 2 + 0.03, 0.29], { r: 0.004 })
      kit.box(mats.brassAccent, [0.012, 0.26, 0.02], [x + side * 0.035, 1.12, 0.31])
    }
    // Name plate of the resident
    kit.box(mats.brassAccent, [0.16, 0.05, 0.004], [x - step / 4, 1.72, 0.301])
    // Back: vertical battens, a few hooks with towels
    kit.box(mats.oakDark, [0.05, h - 0.16, 0.014], [x - step / 2 + 0.03, h / 2 + 0.03, -0.306])
    if (i % 2 === 0) {
      kit.box(mats.charcoal, [0.05, 0.02, 0.05], [x, 1.62, -0.32])
      kit.box(['#e9e2d2', '#7fa0a8', '#d99f7a', '#9db98f'][(i / 2) % 4]!, [0.34, 0.66, 0.035], [x, 1.3, -0.325], { r: 0.014 })
    }
  }
  // Suitcases and boxes on top
  for (let i = 0; i < units - 1; i += 2) {
    const x = -width / 2 + step * (i + 0.8)
    const color = ['#33617f', '#b5533a', '#d2b06b', '#5a6f8f'][(i / 2) % 4]!
    kit.box(color, [0.6, 0.24, 0.4], [x, h + 0.15, 0], { r: 0.035, cast: true })
    for (const dx of [-0.18, 0.18]) kit.box('#2b2f36', [0.03, 0.245, 0.405], [x + dx, h + 0.15, 0])
    kit.box('#2b2f36', [0.16, 0.025, 0.03], [x, h + 0.2, 0.21], { r: 0.008 })
  }
}

/** Study desk against a wall; local +z points at the wall, the chair stands at -z. */
function drawDormDesk(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, i: number): void {
  const { width: w, depth: d } = DORM_DESK
  kit.box(mats.oak, [w, 0.035, d], [0, 0.735, 0], { r: 0.008, cast: true })
  for (const side of [-1, 1]) kit.box('#f0ece3', [0.04, 0.72, d - 0.06], [side * (w / 2 - 0.05), 0.36, 0], { cast: true })
  kit.box('#f0ece3', [0.4, 0.34, d - 0.1], [w / 2 - 0.28, 0.545, 0.02], { r: 0.008 })
  for (const y of [0.47, 0.62]) kit.box(mats.brassAccent, [0.12, 0.01, 0.014], [w / 2 - 0.28, y, -d / 2 + 0.06])
  const screen = new THREE.MeshStandardMaterial({ map: laptopScreenTexture(), roughness: 0.35 })
  drawLaptop(kit, screen, -0.05, 0.754, -0.02, Math.PI)
  // Shelf with books above the desk
  kit.at(0, 0, d / 2 - 0.09, Math.PI, () => {
    for (const side of [-1, 1]) kit.box(mats.oak, [0.025, 0.5, 0.19], [side * (w / 2 - 0.03), 1.0, 0])
    for (const y of [1.0, 1.25]) kit.box(mats.oak, [w - 0.04, 0.022, 0.19], [0, y, 0], { cast: true })
    drawBooks(kit, -0.62, 0.1, 1.012, 0.01, 0.21, 31 + i * 7)
    drawBooks(kit, -0.1, 0.62, 1.262, 0.01, 0.23, 55 + i * 11)
    kit.lathe(mats.ceramicWhite, [[0, 0], [0.04, 0], [0.05, 0.07], [0, 0.06]], [0.4, 1.012, 0.02], { seg: 14 })
    for (let l = 0; l < 10; l += 1) kit.leaf(LEAF_GREENS[l % 4]!, 0.13, 0.1, [0.4, 1.07, 0.02], 0.9 - l * 0.06, l * 2.4)
  })
  // Lamp with an adjustable arm
  kit.cyl(mats.charcoal, 0.06, 0.065, 0.015, [0.55, 0.76, -0.08], { seg: 18 })
  kit.tube(mats.charcoal, [[0.55, 0.77, -0.08], [0.6, 1.0, 0.0], [0.42, 1.17, -0.06]], 0.008)
  kit.lathe(mats.charcoal, [[0.065, 0], [0.03, 0.07], [0, 0.075]], [0.4, 1.12, -0.07], { seg: 16 })
  kit.ball(cafe.bulb, 0.026, [0.4, 1.13, -0.07], { seg: 8 })
  kit.lathe('#33617f', [[0, 0], [0.032, 0.002], [0.036, 0.085], [0.03, 0.085], [0, 0.07]], [-0.45, 0.754, -0.1], { seg: 14 })
}

/** Dressing table with lit mirrors on both sides, in the middle of the women's dormitory. */
function drawVanity(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const { x, z, width: w, depth: d } = VANITY
  kit.at(x, 0, z, 0, () => {
    kit.box(cafe.marble, [w, 0.03, d], [0, 0.76, 0], { r: 0.008, cast: true })
    kit.box('#f3ece2', [w - 0.06, 0.16, d - 0.06], [0, 0.665, 0], { r: 0.008, cast: true })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl(mats.brassAccent, 0.018, 0.014, 0.59, [sx * (w / 2 - 0.08), 0.295, sz * (d / 2 - 0.08)], { seg: 10, cast: true })
    kit.box(mats.brassAccent, [1.16, 0.78, 0.05], [0, 1.18, 0], { r: 0.02, cast: true })
    for (const face of [-1, 1]) {
      kit.box('#cfe0e4', [1.06, 0.68, 0.006], [0, 1.18, face * 0.027])
      for (let i = 0; i < 6; i += 1) for (const side of [-1, 1]) kit.ball(cafe.bulb, 0.018, [side * 0.555, 0.9 + i * 0.11, face * 0.03], { seg: 8 })
      for (const dx of [-0.4, 0, 0.4]) {
        kit.box(mats.brassAccent, [0.09, 0.01, 0.014], [dx, 0.665, face * (d / 2 - 0.022)])
      }
      const bottles = ['#e8b7c4', '#d2b06b', '#8fb0a0', '#f4f1ea', '#b79bd0']
      bottles.forEach((color, i) => kit.cyl(color, 0.018 + (i % 2) * 0.006, 0.02 + (i % 2) * 0.006, 0.09 + (i % 3) * 0.03, [-0.62 + i * 0.07, 0.82, face * 0.2], { seg: 12 }))
      kit.box('#d9a9b5', [0.2, 0.035, 0.12], [0.5, 0.793, face * 0.24], { r: 0.012 })
      // Round stool tucked in
      kit.cyl('#c9a3ab', 0.19, 0.18, 0.1, [0.1, 0.44, face * 0.16], { seg: 22 })
      kit.cyl(mats.brassAccent, 0.15, 0.17, 0.38, [0.1, 0.2, face * 0.16], { seg: 18 })
    }
  })
}

function drawCommonRoom(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const terracotta = new THREE.MeshStandardMaterial({ color: '#a9593f', roughness: 0.88 })
  kit.at(COMMON_SOFA.x, 0, COMMON_SOFA.z, COMMON_SOFA.rotationY, () => drawSofa(kit, mats, terracotta))
  for (const { x, z, rotationY } of COMMON_ARMCHAIRS) kit.at(x, 0, z, rotationY, () => drawArmchair(kit, mats, mats.creamFabric))
  for (const { x, z, color, turn } of COMMON_BEANBAGS) kit.at(x, 0, z, turn, () => drawBeanbag(kit, color))
  drawFloorLamp(kit, mats, 2.85, 1.85)

  // Media wall: slats, a big television, console with game set and speakers
  kit.at(7.425, 0, TV_WALL.z, -Math.PI / 2, () => {
    for (let i = 0; i < 24; i += 1) kit.box(mats.walnut, [0.045, 2.9, 0.05], [-1.61 + i * 0.14, 1.5, 0.03], { cast: i % 4 === 0 })
    const movie = movieTexture()
    const screen = new THREE.MeshStandardMaterial({ map: movie, emissiveMap: movie, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.65, roughness: 0.25 })
    kit.box('#0f1216', [2.24, 1.28, 0.05], [0, 1.78, 0.085], { r: 0.012, cast: true })
    kit.add(new THREE.PlaneGeometry(2.17, 1.21), screen, [0, 1.78, 0.1115])
    kit.box(mats.oak, [2.4, 0.38, 0.42], [0, 0.35, 0.22], { r: 0.014, cast: true })
    for (let i = 0; i < 4; i += 1) kit.box('#efe8dc', [0.57, 0.3, 0.012], [-0.885 + i * 0.59, 0.35, 0.435], { r: 0.004 })
    for (const side of [-1, 1]) {
      kit.box('#1b1f24', [0.2, 0.62, 0.22], [side * 1.05, 0.85, 0.2], { r: 0.015, cast: true })
      for (const [y, r] of [[0.72, 0.07], [0.96, 0.045]] as const) kit.cyl('#4a525b', r, r, 0.008, [side * 1.05, y, 0.313], { rot: [Math.PI / 2, 0, 0], seg: 18 })
    }
    kit.box('#f2f4f5', [0.34, 0.06, 0.24], [0.42, 0.57, 0.22], { r: 0.015 })
    kit.box('#38bdf8', [0.1, 0.006, 0.004], [0.42, 0.57, 0.341])
    for (const dx of [0.02, 0.17]) kit.box('#2b2f36', [0.12, 0.035, 0.08], [dx, 0.558, 0.28], { r: 0.016, rot: [0, 0.4, 0] })
  })

  // Low oak table with a chess board, snacks, and the remote
  kit.at(COMMON_TABLE.x, 0, COMMON_TABLE.z, 0, () => {
    kit.box(mats.oak, [0.78, 0.035, 1.28], [0, 0.4, 0], { r: 0.014, cast: true })
    kit.box(mats.oak, [0.68, 0.02, 1.14], [0, 0.16, 0])
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(mats.charcoal, [0.04, 0.39, 0.04], [sx * 0.33, 0.195, sz * 0.58], { cast: true })
    kit.box(mats.walnut, [0.42, 0.018, 0.42], [0, 0.427, -0.32], { r: 0.004 })
    for (let i = 0; i < 64; i += 1) {
      const [cx, cz] = [i % 8, Math.floor(i / 8)]
      if ((cx + cz) % 2) kit.box('#efe1c4', [0.046, 0.002, 0.046], [(cx - 3.5) * 0.047, 0.437, -0.32 + (cz - 3.5) * 0.047])
      if ((i * 7) % 11 < 3 && (cz < 3 || cz > 4)) {
        const color = cz < 4 ? '#2b2320' : '#f4ead2'
        kit.cyl(color, 0.008, 0.015, 0.04, [(cx - 3.5) * 0.047, 0.457, -0.32 + (cz - 3.5) * 0.047], { seg: 8 })
        kit.ball(color, 0.01, [(cx - 3.5) * 0.047, 0.481, -0.32 + (cz - 3.5) * 0.047], { seg: 6 })
      }
    }
    kit.lathe('#d9432f', [[0, 0], [0.06, 0], [0.13, 0.08], [0.122, 0.08], [0, 0.02]], [-0.05, 0.418, 0.25], { seg: 20 })
    for (let i = 0; i < 26; i += 1) kit.ball(i % 3 ? '#f6e7b4' : '#fff6d8', 0.017, [-0.05 + Math.cos(i * 2.4) * (0.02 + (i % 6) * 0.015), 0.492 + (i % 3) * 0.008, 0.25 + Math.sin(i * 2.4) * (0.02 + (i % 6) * 0.015)], { seg: 6 })
    kit.box('#1b1f24', [0.045, 0.015, 0.17], [0.22, 0.426, 0.32], { r: 0.005, rot: [0, 0.4, 0] })
    kit.cyl('#2d7dd2', 0.029, 0.029, 0.11, [0.2, 0.473, 0.08], { seg: 12 })
  })

  // Dining table with a runner, fruit bowl, and jars
  kit.at(DINING_TABLE.x, 0, DINING_TABLE.z, 0, () => {
    const { width: w, depth: d } = DINING_TABLE
    kit.box(mats.oak, [w, 0.04, d], [0, 0.735, 0], { r: 0.016, cast: true })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl(mats.oak, 0.032, 0.022, 0.72, [sx * (w / 2 - 0.12), 0.36, sz * (d / 2 - 0.12)], { seg: 12, rot: [sz * -0.05, 0, sx * 0.05], cast: true })
    kit.box('#2f6b57', [w - 0.5, 0.004, 0.3], [0, 0.757, 0])
    kit.lathe(mats.ceramicWhite, [[0, 0], [0.07, 0], [0.16, 0.075], [0.15, 0.075], [0, 0.02]], [0, 0.758, 0], { seg: 24 })
    ;['#f2a93b', '#c23b2e', '#7da63d', '#f2a93b', '#c23b2e', '#e8c23a'].forEach((color, i) => kit.ball(color, 0.042, [Math.cos(i * 1.26) * (i ? 0.07 : 0), 0.82 + (i ? 0 : 0.035), Math.sin(i * 1.26) * (i ? 0.07 : 0)], { seg: 10 }))
    for (const dx of [-0.36, 0.36]) {
      kit.cyl(mats.glass, 0.045, 0.045, 0.13, [dx, 0.822, 0], { seg: 16 })
      kit.cyl(dx < 0 ? '#b98042' : '#7a4a2c', 0.04, 0.04, 0.085, [dx, 0.802, 0], { seg: 14 })
      kit.cyl(mats.oak, 0.047, 0.047, 0.018, [dx, 0.896, 0], { seg: 16 })
    }
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.3, 0.3]) kit.cyl('#d8c7a6', 0.15, 0.15, 0.004, [dx, 0.757, dz], { seg: 26 })
  })
}

/** Galley against the wall of the men's dormitory; the front faces the common room (+x). */
function drawKitchenette(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const { x, z, width: w, depth: d } = KITCHENETTE
  kit.at(x, 0, z, Math.PI / 2, () => {
    const front = d / 2
    kit.box('#1a1d21', [w - 0.78, 0.09, d - 0.1], [0.38, 0.045, -0.04])
    kit.box('#e9e4d8', [w - 0.76, 0.79, d - 0.04], [0.38, 0.485, -0.02], { cast: true })
    kit.box(mats.oak, [w - 0.74, 0.04, d], [0.38, 0.9, 0], { r: 0.008, cast: true })
    kit.box('#d9e5df', [w - 0.76, 0.56, 0.02], [0.38, 1.2, -front + 0.012])
    for (let row = 0; row < 3; row += 1) kit.box('#bccdc5', [w - 0.76, 0.006, 0.004], [0.38, 1.06 + row * 0.14, -front + 0.024])
    const doors = 5
    const step = (w - 0.78) / doors
    for (let i = 0; i < doors; i += 1) {
      const dx = -w / 2 + 0.77 + step * (i + 0.5)
      kit.box('#7d9a8c', [step - 0.012, 0.74, 0.018], [dx, 0.5, front - 0.03], { r: 0.005 })
      kit.box(mats.brassAccent, [0.13, 0.012, 0.016], [dx, 0.8, front - 0.012])
      // Wall cupboards
      kit.box('#7d9a8c', [step - 0.012, 0.6, 0.3], [dx, 1.86, -front + 0.16], { r: 0.006, cast: true })
      kit.box(mats.brassAccent, [0.012, 0.13, 0.014], [dx + (i % 2 ? -1 : 1) * (step / 2 - 0.05), 1.66, -front + 0.318])
    }
    kit.box(cafe.bulb, [w - 1, 0.012, 0.03], [0.38, 1.553, -front + 0.2])
    // Fridge with photos and magnets
    kit.box(cafe.steel, [0.72, 1.86, d - 0.02], [-w / 2 + 0.37, 0.94, 0], { r: 0.02, cast: true })
    kit.box(mats.charcoal, [0.7, 0.012, 0.01], [-w / 2 + 0.37, 1.2, front - 0.005])
    for (const y of [1.5, 0.9]) kit.cyl(mats.charcoal, 0.011, 0.011, 0.34, [-w / 2 + 0.67, y, front + 0.02], { seg: 8 })
    ;[['#f6d978', -0.1, 1.55], ['#bcd7ec', 0.05, 1.44], ['#f3b9a4', -0.12, 1.36]].forEach(([color, dx, y]) => kit.box(color as string, [0.12, 0.09, 0.003], [-w / 2 + 0.35 + (dx as number), y as number, front - 0.006], { rot: [0, 0, 0.05] }))
    // Sink, kettle, microwave, rice cooker, dish rack
    kit.box(cafe.steel, [0.5, 0.012, 0.38], [0.2, 0.923, 0.02], { r: 0.004 })
    kit.box('#59636c', [0.42, 0.01, 0.3], [0.2, 0.926, 0.03])
    kit.tube(cafe.steel, [[0.2, 0.92, -0.2], [0.2, 1.2, -0.2], [0.2, 1.24, -0.12], [0.2, 1.17, -0.06]], 0.012)
    kit.box('#1b1f24', [0.5, 0.29, 0.36], [1.42, 1.07, -0.08], { r: 0.014, cast: true })
    kit.box(cafe.blackGlass, [0.34, 0.2, 0.006], [1.36, 1.07, 0.102])
    kit.box('#67e8f9', [0.07, 0.025, 0.004], [1.6, 1.15, 0.103])
    kit.lathe('#f4f1ea', [[0, 0], [0.13, 0], [0.145, 0.06], [0.14, 0.17], [0.1, 0.215], [0, 0.22]], [0.86, 0.92, -0.05], { seg: 22, cast: true })
    kit.box('#c2382b', [0.06, 0.03, 0.01], [0.86, 0.97, 0.095])
    kit.lathe(mats.brassAccent, [[0, 0], [0.085, 0], [0.09, 0.05], [0.06, 0.15], [0.03, 0.17], [0, 0.18]], [-0.4, 0.92, -0.05], { seg: 18, cast: true })
    kit.tube(mats.charcoal, [[-0.47, 1.05, -0.05], [-0.5, 1.13, -0.05], [-0.4, 1.17, -0.05], [-0.33, 1.1, -0.05]], 0.009)
    for (let i = 0; i < 5; i += 1) kit.cyl(['#ffffff', '#bcd7ec'][i % 2]!, 0.095, 0.095, 0.009, [-0.16 + i * 0.03 - 0.55, 1.02, 0.1], { rot: [0, 0, Math.PI / 2 - 0.15], seg: 20 })
    kit.box(cafe.steel, [0.26, 0.02, 0.24], [-0.65, 0.93, 0.1], { r: 0.004 })
  })
}

/** Two washing machines, a dryer on top, and a folding shelf along the wall of the women's dormitory. */
function drawLaundry(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const { x, z, width: w, depth: d } = LAUNDRY
  kit.at(x, 0, z, -Math.PI / 2, () => {
    const front = d / 2
    kit.box(mats.oak, [w, 0.035, d], [0, 0.905, 0], { r: 0.008, cast: true })
    kit.box('#e9e4d8', [0.04, 0.89, d - 0.04], [w / 2 - 0.02, 0.445, 0])
    for (const [i, dx] of [-0.72, -0.08].entries()) {
      kit.box('#f3f5f6', [0.6, 0.85, d - 0.06], [dx, 0.45, 0], { r: 0.02, cast: true })
      kit.cyl('#59636c', 0.2, 0.2, 0.03, [dx, 0.44, front - 0.025], { rot: [Math.PI / 2, 0, 0], seg: 28 })
      kit.cyl(cafe.blackGlass, 0.155, 0.155, 0.02, [dx, 0.44, front - 0.012], { rot: [Math.PI / 2, 0, 0], seg: 26 })
      for (let c = 0; c < 5; c += 1) kit.ball(['#c98bab', '#33617f', '#f4f1ea', '#d2b06b', '#b5533a'][(c + i) % 5]!, 0.05, [dx + Math.cos(c * 1.3) * 0.07, 0.4 + Math.sin(c * 1.3) * 0.05, front - 0.01], { scale: [1.2, 1, 0.25], seg: 8 })
      kit.box('#dfe4e6', [0.56, 0.09, 0.01], [dx, 0.8, front - 0.03])
      kit.cyl('#59636c', 0.03, 0.03, 0.02, [dx + 0.17, 0.8, front - 0.018], { rot: [Math.PI / 2, 0, 0], seg: 14 })
      kit.box('#22c55e', [0.05, 0.016, 0.004], [dx + 0.03, 0.8, front - 0.023])
    }
    // Baskets and detergent
    for (const y of [0.1, 0.48]) {
      kit.box('#b98d5c', [0.42, 0.26, 0.42], [0.62, y + 0.14, 0.02], { r: 0.02, cast: true })
      kit.box('#8d6a42', [0.38, 0.01, 0.38], [0.62, y + 0.272, 0.02])
      for (let i = 0; i < 4; i += 1) kit.box(['#f4f1ea', '#7f9fc9', '#d99f7a', '#e9e2d2'][i]!, [0.2, 0.07, 0.16], [0.55 + (i % 2) * 0.14, y + 0.3, -0.06 + Math.floor(i / 2) * 0.15], { r: 0.025, rot: [0, i, 0] })
    }
    kit.box('#2d7dd2', [0.13, 0.22, 0.08], [-0.9, 1.035, -0.1], { r: 0.02 })
    kit.cyl('#ffffff', 0.025, 0.025, 0.04, [-0.92, 1.16, -0.1], { seg: 10 })
    kit.box('#d9713a', [0.11, 0.19, 0.08], [-0.74, 1.02, -0.12], { r: 0.02 })
    for (let i = 0; i < 4; i += 1) kit.box(['#f4f1ea', '#9db98f', '#f4f1ea', '#7fa0a8'][i]!, [0.36, 0.045, 0.28], [0.1, 0.947 + i * 0.045, 0], { r: 0.02 })
    // Rail with shirts on hangers above
    kit.cyl(mats.brassAccent, 0.012, 0.012, w - 0.1, [0, 1.95, -0.02], { rot: [0, 0, Math.PI / 2], seg: 10 })
    for (const side of [-1, 1]) kit.box(mats.brassAccent, [0.02, 0.02, d / 2], [side * (w / 2 - 0.08), 1.95, -d / 4])
    for (let i = 0; i < 7; i += 1) {
      const sx = -0.75 + i * 0.22
      const color = ['#f4f1ea', '#33617f', '#b5533a', '#8fb0a0', '#d2b06b', '#7d3640', '#dfe9f2'][i]!
      kit.box(color, [0.05, 0.5, 0.34], [sx, 1.62, -0.02], { r: 0.02, cast: true })
      kit.box(color, [0.045, 0.16, 0.5], [sx, 1.77, -0.02], { r: 0.02 })
      kit.tube(mats.charcoal, [[sx, 1.86, -0.02], [sx, 1.93, -0.02], [sx, 1.965, -0.03]], 0.004)
    }
  })
}
