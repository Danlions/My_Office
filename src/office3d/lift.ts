import * as THREE from 'three'
import { FLOOR_HEIGHT, LIFT_CAB, LIFT_LOBBY, LIFT_X, LOBBY_BENCH, LOBBY_CONSOLE, WALL_HEIGHT, type FloorIndex } from '../data/officeLayout'
import type { CafeMaterials } from './cafe'
import { LEAF_GREENS } from './furnishings'
import { Kit } from './kit'
import type { LiftCar } from './liftService'
import type { PaletteMaterials } from './props'
import { liftIndicatorTexture, roomDirectoryTexture } from './textures'

const DOOR_WIDTH = 1.12
const DOOR_TOP = 2.3
/** How far each leaf slides */
const DOOR_TRAVEL = 0.54
/** The cab ends a little before the wall, which leaves room for its own doors */
const CAB = { width: LIFT_CAB.width, depth: LIFT_CAB.depth - 0.04, height: LIFT_CAB.height } as const
const CAB_Z = LIFT_CAB.z - 0.02
const WEIGHT_Z = -10.82
const SHEAVE_Y = FLOOR_HEIGHT + 3.05
const WALL_FRONT = LIFT_LOBBY.minZ + 0.1

interface CarView {
  cab: THREE.Group
  weight: THREE.Group
  ropes: readonly [THREE.Object3D, THREE.Object3D]
  /** Left and right leaves of the cab and of both landings */
  leaves: { left: THREE.Object3D[]; right: THREE.Object3D[] }[]
  indicator: THREE.MeshStandardMaterial
}

/** The two lifts: cabs and counterweights that travel between the floors, doors, floor marks, and the lobby. */
export class LiftView {
  /** Everything of the office floor, and what moves between the floors */
  readonly group = new THREE.Group()
  /** What belongs to the upper floor, in its own coordinates */
  readonly upper = new THREE.Group()
  private readonly cars: CarView[]

  constructor(mats: PaletteMaterials, cafe: CafeMaterials, glow: THREE.Material, wallMat: THREE.Material, capMat: THREE.Material) {
    this.group.name = 'lift'
    this.upper.name = 'lift_upper'
    const indicators = LIFT_X.map(() => {
      const texture = liftIndicatorTexture(1, 'none')
      return new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.8, roughness: 0.3 })
    })
    for (const floor of [0, 1] as const) {
      const kit = new Kit()
      drawShaftWall(kit, wallMat, capMat)
      drawFront(kit, mats, WALL_FRONT, indicators)
      drawShaft(kit, mats, floor)
      LIFT_X.forEach((x) => drawRails(kit, mats, x, floor))
      if (floor) LIFT_X.forEach((x) => drawHoist(kit, mats, x))
      else drawLobby(kit, mats)
      ;(floor ? this.upper : this.group).add(kit.build(`lift_floor_${floor + 1}`))
    }

    const landingLeaf = new Kit()
    landingLeaf.box(mats.metal, [DOOR_WIDTH / 2 + 0.01, DOOR_TOP + 0.02, 0.026], [0, DOOR_TOP / 2, 0], { cast: true })
    for (const y of [0.5, 1.15, 1.8]) landingLeaf.box(mats.steelGrey, [DOOR_WIDTH / 2 - 0.12, 0.008, 0.004], [0, y, 0.0145])
    const leaf = landingLeaf.build('landing_leaf')
    const cabLeafKit = new Kit()
    cabLeafKit.box(cafe.steel, [DOOR_WIDTH / 2 + 0.01, DOOR_TOP, 0.018], [0, DOOR_TOP / 2 + 0.05, 0])
    const cabLeaf = cabLeafKit.build('cab_leaf')

    const cabKit = new Kit()
    drawCab(cabKit, mats, cafe, glow)
    const cabTemplate = cabKit.build('lift_cab')
    const weightKit = new Kit()
    drawCounterweight(weightKit)
    const weightTemplate = weightKit.build('lift_counterweight')
    const ropeKit = new Kit()
    for (const dx of [-0.04, 0, 0.04]) ropeKit.cyl('#20262c', 0.009, 0.009, 1, [dx, 0.5, 0], { seg: 5 })
    const ropeTemplate = ropeKit.build('lift_ropes')

    this.cars = LIFT_X.map((x, i) => {
      const cab = cabTemplate.clone()
      cab.position.set(x, 0, CAB_Z)
      const weight = weightTemplate.clone()
      weight.position.set(x, 0, WEIGHT_Z)
      const ropes = [ropeTemplate.clone(), ropeTemplate.clone()] as const
      ropes[0].position.set(x, 0, CAB_Z - 0.72)
      ropes[1].position.set(x, 0, WEIGHT_Z)
      this.group.add(cab, weight, ...ropes)
      const pair = (parent: THREE.Object3D, template: THREE.Group, at: number, z: number) => {
        const [left, right] = [template.clone(), template.clone()]
        left.position.set(at, 0, z)
        right.position.set(at, 0, z)
        parent.add(left, right)
        return { left: [left], right: [right] }
      }
      return {
        cab,
        weight,
        ropes,
        leaves: [
          pair(cab, cabLeaf, 0, CAB.depth / 2 + 0.014),
          pair(this.group, leaf, x, WALL_FRONT - 0.216),
          pair(this.upper, leaf, x, WALL_FRONT - 0.216),
        ],
        indicator: indicators[i]!,
      }
    })
    this.update(LIFT_X.map(() => ({ level: 0, door: 0, floor: 0, phase: 'idle' })))
  }

  update(states: readonly Pick<LiftCar, 'level' | 'door' | 'floor' | 'phase'>[]): void {
    this.cars.forEach((car, i) => {
      const { level, door, floor, phase } = states[i]!
      const y = level * FLOOR_HEIGHT
      const weightY = (1 - level) * FLOOR_HEIGHT
      car.cab.position.y = y
      car.weight.position.y = weightY
      const ends = [y + CAB.height + 0.16, weightY + 1.92]
      car.ropes.forEach((rope, k) => {
        rope.position.y = ends[k]!
        rope.scale.y = Math.max(0.05, SHEAVE_Y - ends[k]!)
      })
      const x = LIFT_X[i]!
      const open = THREE.MathUtils.smootherstep(door, 0, 1) * DOOR_TRAVEL
      car.leaves.forEach(({ left, right }, k) => {
        const moving = k === 0 || floor === k - 1 ? open : 0
        const middle = k === 0 ? 0 : x
        for (const leaf of left) leaf.position.x = middle - DOOR_WIDTH / 4 - moving
        for (const leaf of right) leaf.position.x = middle + DOOR_WIDTH / 4 + moving
      })
      const texture = liftIndicatorTexture(level > 0.5 ? 2 : 1, phase !== 'moving' ? 'none' : floor === 0 ? 'up' : 'down')
      if (car.indicator.map !== texture) {
        car.indicator.map = texture
        car.indicator.emissiveMap = texture
      }
    })
  }
}

/** The shaft wall on the lobby side, with an opening for each lift. */
function drawShaftWall(kit: Kit, wallMat: THREE.Material, capMat: THREE.Material): void {
  const z = LIFT_LOBBY.minZ
  const half = DOOR_WIDTH / 2
  const edges = [LIFT_LOBBY.minX, ...LIFT_X.flatMap((x) => [x - half, x + half]), LIFT_LOBBY.maxX]
  for (let i = 0; i < edges.length; i += 2) {
    const [from, to] = [edges[i]!, edges[i + 1]!]
    kit.box(wallMat, [to - from, WALL_HEIGHT, 0.2], [(from + to) / 2, WALL_HEIGHT / 2, z], { cast: true })
  }
  for (const x of LIFT_X) kit.box(wallMat, [DOOR_WIDTH, WALL_HEIGHT - DOOR_TOP, 0.2], [x, (WALL_HEIGHT + DOOR_TOP) / 2, z], { cast: true })
  kit.box(capMat, [LIFT_LOBBY.maxX - LIFT_LOBBY.minX, 0.06, 0.24], [(LIFT_LOBBY.minX + LIFT_LOBBY.maxX) / 2, WALL_HEIGHT + 0.025, z], { r: 0.01 })
}

/** Portals and stone cladding on the lobby side of the shaft wall. */
function drawFront(kit: Kit, mats: PaletteMaterials, z: number, indicators: readonly THREE.Material[]): void {
  const middle = (LIFT_X[0]! + LIFT_X[1]!) / 2
  LIFT_X.forEach((x, i) => {
    kit.at(x, 0, z, 0, () => {
      for (const side of [-1, 1]) {
        kit.box(mats.marbleLight, [0.32, 2.92, 0.05], [side * (DOOR_WIDTH / 2 + 0.16), 1.46, 0.025], { cast: true })
        kit.box(mats.brassAccent, [0.07, DOOR_TOP + 0.07, 0.28], [side * (DOOR_WIDTH / 2 + 0.03), (DOOR_TOP + 0.07) / 2, -0.04], { cast: true })
      }
      kit.box(mats.marbleLight, [DOOR_WIDTH, 0.62, 0.05], [0, DOOR_TOP + 0.31, 0.025])
      kit.box(mats.brassAccent, [DOOR_WIDTH + 0.13, 0.07, 0.28], [0, DOOR_TOP + 0.035, -0.04], { cast: true })
      kit.box(mats.charcoal, [0.62, 0.24, 0.05], [0, DOOR_TOP + 0.32, 0.07], { r: 0.012 })
      kit.add(new THREE.PlaneGeometry(0.56, 0.18), indicators[i]!, [0, DOOR_TOP + 0.32, 0.0965])
      kit.box(mats.brassAccent, [DOOR_WIDTH, 0.012, 0.3], [0, 0.008, -0.08])
    })
  })
  // Walnut slats and the call panel between the two doors
  for (let i = 0; i < 5; i += 1) kit.box(mats.walnut, [0.045, 2.92, 0.05], [middle - 0.16 + i * 0.08, 1.46, z + 0.025], { cast: true })
  kit.box(mats.metal, [0.15, 0.36, 0.03], [middle, 1.18, z + 0.065], { r: 0.008 })
  for (const dy of [-0.06, 0.06]) {
    kit.cyl(mats.brassAccent, 0.03, 0.03, 0.012, [middle, 1.18 + dy, z + 0.083], { rot: [Math.PI / 2, 0, 0], seg: 18 })
    kit.cyl(mats.studioLightGlow, 0.019, 0.019, 0.014, [middle, 1.18 + dy, z + 0.085], { rot: [Math.PI / 2, 0, 0], seg: 18 })
  }
}

/** Open-topped cab, so the room above shows its floor, mirror, handrails, and button panel. Doors at local +z. */
function drawCab(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, glow: THREE.Material): void {
  const { width: w, depth: d, height: h } = CAB
  kit.box(mats.charcoal, [w, 0.05, d], [0, 0.03, 0])
  kit.box(cafe.marble, [w - 0.1, 0.012, d - 0.1], [0, 0.061, 0])
  kit.box(cafe.marbleGreen, [w - 0.5, 0.004, d - 0.5], [0, 0.069, 0])
  for (const side of [-1, 1]) {
    kit.box(mats.walnut, [0.05, h, d], [side * (w / 2 - 0.025), h / 2, 0], { cast: true })
    for (let i = -1; i <= 1; i += 1) kit.box(mats.brassAccent, [0.006, h - 0.2, 0.012], [side * (w / 2 - 0.052), h / 2, i * 0.45])
    kit.tube(mats.brassAccent, [[side * (w / 2 - 0.11), 0.95, -d / 2 + 0.2], [side * (w / 2 - 0.11), 0.95, d / 2 - 0.4]], 0.018, { seg: 8 })
    kit.box(glow, [0.03, 0.02, d - 0.16], [side * (w / 2 - 0.07), h - 0.06, 0])
    kit.box(mats.metal, [0.28, h, 0.05], [side * (w / 2 - 0.14), h / 2, d / 2 - 0.025])
  }
  kit.box(mats.walnut, [w, h, 0.05], [0, h / 2, -d / 2 + 0.025], { cast: true })
  kit.box('#c9d8de', [w - 0.44, 1.35, 0.012], [0, 1.62, -d / 2 + 0.058], { r: 0.004 })
  kit.box(mats.brassAccent, [w - 0.4, 0.014, 0.018], [0, 0.94, -d / 2 + 0.06])
  kit.tube(mats.brassAccent, [[-w / 2 + 0.22, 0.86, -d / 2 + 0.12], [w / 2 - 0.22, 0.86, -d / 2 + 0.12]], 0.018, { seg: 8 })
  // Button panel beside the door
  kit.box(mats.steelGrey, [0.02, 0.62, 0.2], [w / 2 - 0.062, 1.3, d / 2 - 0.2], { r: 0.006 })
  for (let i = 0; i < 6; i += 1) {
    kit.cyl(i === 0 ? mats.studioLightGlow : mats.brassAccent, 0.021, 0.021, 0.012, [w / 2 - 0.076, 1.12 + Math.floor(i / 2) * 0.09, d / 2 - 0.235 + (i % 2) * 0.07], { rot: [0, 0, Math.PI / 2], seg: 14 })
  }
  kit.box('#0a0f14', [0.008, 0.09, 0.14], [w / 2 - 0.074, 1.48, d / 2 - 0.2])
  // Frame the ropes are fixed to
  for (const side of [-1, 1]) kit.box(mats.steelGrey, [0.08, 0.1, d], [side * 0.5, h + 0.05, 0], { cast: true })
  kit.box(mats.steelGrey, [w + 0.1, 0.12, 0.14], [0, h + 0.12, 0], { cast: true })
}

/** Guide rails of cab and counterweight; they run through both storeys. */
function drawRails(kit: Kit, mats: PaletteMaterials, x: number, floor: FloorIndex): void {
  const bottom = floor ? -0.45 : 0
  const top = floor ? 3.3 : FLOOR_HEIGHT - 0.45
  for (const side of [-1, 1]) {
    kit.box(mats.metal, [0.05, top - bottom, 0.09], [x + side * (CAB.width / 2 + 0.05), (top + bottom) / 2, CAB_Z])
    kit.box(mats.metal, [0.05, top - bottom, 0.07], [x + side * 0.5, (top + bottom) / 2, WEIGHT_Z])
  }
  // Buffer below the counterweight
  if (!floor) kit.cyl('#d9a21b', 0.09, 0.11, 0.42, [x, 0.21, WEIGHT_Z], { seg: 14 })
}

/** Stacked iron plates in a yellow frame. */
function drawCounterweight(kit: Kit): void {
  for (let i = 0; i < 9; i += 1) kit.box('#4a525b', [0.86, 0.12, 0.2], [0, 0.75 + i * 0.13, 0], { r: 0.008, cast: true })
  for (const y of [0.66, 1.9]) kit.box('#d9a21b', [0.94, 0.06, 0.24], [0, y, 0])
}

/** Machine beam with motor and traction sheave, at the top of the shaft. */
function drawHoist(kit: Kit, mats: PaletteMaterials, x: number): void {
  for (const dz of [-0.2, 0.2]) kit.box(mats.steelGrey, [2.04, 0.12, 0.08], [x, 2.83, -10.35 + dz], { cast: true })
  kit.cyl('#2f6f58', 0.17, 0.17, 0.5, [x + 0.46, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 20, cast: true })
  for (let i = 0; i < 4; i += 1) kit.cyl('#25594a', 0.182, 0.182, 0.02, [x + 0.3 + i * 0.1, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 20 })
  kit.cyl('#c2382b', 0.3, 0.3, 0.12, [x, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 28, cast: true })
  kit.cyl('#4a525b', 0.09, 0.09, 0.16, [x, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 16 })
}

/** Control cabinet, divider, ladder, and work lights along the shaft walls. */
function drawShaft(kit: Kit, mats: PaletteMaterials, floor: FloorIndex): void {
  const middle = (LIFT_X[0]! + LIFT_X[1]!) / 2
  if (!floor) kit.box('#8d949b', [4.6, 0.01, 2.8], [7.6, 0.008, -9.95])
  for (const z of [-8.75, -9.75, -10.75]) kit.box('#d9a21b', [0.07, 3.2, 0.07], [middle, 1.6, z], { cast: true })
  for (const y of [0.03, 1.2, 2.4]) kit.box('#d9a21b', [0.05, 0.05, 2.1], [middle, y, -9.75])
  if (floor) {
    kit.box('#e3e7e9', [0.4, 1.5, 0.24], [middle, 1.05, -11.22], { r: 0.012, cast: true })
    kit.box('#0a0f14', [0.2, 0.1, 0.01], [middle, 1.55, -11.095])
    for (const [i, color] of ['#22c55e', '#22c55e', '#e8b53a'].entries()) kit.box(color, [0.03, 0.03, 0.01], [middle - 0.07 + i * 0.07, 1.4, -11.095])
  }
  for (const x of [5.62, 9.58]) {
    for (const dx of [-0.16, 0.16]) kit.box(mats.metal, [0.03, 3.1, 0.03], [x + dx, 1.6, -11.28])
    for (let i = 0; i < 11; i += 1) kit.box(mats.metal, [0.32, 0.025, 0.025], [x, 0.3 + i * 0.27, -11.28])
  }
}

function drawLobby(kit: Kit, mats: PaletteMaterials): void {
  // Upholstered bench along the library wall
  kit.at(LOBBY_BENCH.x, 0, LOBBY_BENCH.z, Math.PI / 2, () => {
    const { width: w, depth: d } = LOBBY_BENCH
    kit.box(mats.walnut, [w, 0.06, d], [0, 0.34, 0], { r: 0.012, cast: true })
    kit.box(mats.sageAccent, [w - 0.04, 0.1, d - 0.04], [0, 0.42, 0], { r: 0.035, cast: true })
    for (const side of [-1, 1]) {
      kit.box(mats.brassAccent, [0.035, 0.31, d - 0.08], [side * (w / 2 - 0.16), 0.155, 0], { cast: true })
      kit.box(side < 0 ? '#d9a441' : '#e9e3d6', [0.36, 0.3, 0.12], [side * 0.5, 0.62, -0.12], { r: 0.045, rot: [-0.25, 0, 0] })
    }
  })
  // Console with an orchid, brochures, and the room directory above it
  const texture = roomDirectoryTexture()
  const screen = new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.4, roughness: 0.3 })
  kit.at(LOBBY_CONSOLE.x, 0, LOBBY_CONSOLE.z, -Math.PI / 2, () => {
    const { width: w, depth: d } = LOBBY_CONSOLE
    kit.box(mats.marbleLight, [w, 0.035, d], [0, 0.84, 0], { r: 0.008, cast: true })
    kit.box(mats.walnut, [w - 0.06, 0.16, d - 0.04], [0, 0.74, 0], { r: 0.008, cast: true })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(mats.brassAccent, [0.025, 0.68, 0.025], [sx * (w / 2 - 0.07), 0.34, sz * (d / 2 - 0.05)], { cast: true })
    kit.box(mats.brassAccent, [w - 0.14, 0.02, d - 0.1], [0, 0.16, 0])
    kit.lathe(mats.ceramicWhite, [[0, 0], [0.07, 0], [0.085, 0.09], [0.07, 0.15]], [-0.48, 0.858, 0], { seg: 18 })
    for (let i = 0; i < 7; i += 1) kit.leaf(LEAF_GREENS[i % LEAF_GREENS.length]!, 0.24, 0.12, [-0.48, 1, 0], 0.7 + (i % 3) * 0.2, i * 0.9)
    for (const dir of [-1, 1]) {
      kit.tube('#5d7f4b', [[-0.48, 1, 0], [-0.48 + dir * 0.06, 1.2, 0.02], [-0.48 + dir * 0.16, 1.32, 0.04]], 0.006)
      for (let i = 0; i < 4; i += 1) kit.ball(i % 2 ? '#f3e8f2' : '#d99fc6', 0.035, [-0.48 + dir * (0.05 + i * 0.035), 1.18 + i * 0.045, 0.03], { scale: [1, 1, 0.5], seg: 8 })
    }
    for (const [i, color] of ['#175940', '#c2410c', '#1f4e79'].entries()) kit.box(color, [0.15, 0.01, 0.21], [0.4 + i * 0.015, 0.862 + i * 0.01, 0], { rot: [0, i * 0.18, 0] })
    kit.box(mats.charcoal, [1.02, 1.3, 0.045], [0.12, 1.82, -d / 2 - 0.012], { r: 0.012, cast: true })
    kit.add(new THREE.PlaneGeometry(0.94, 1.22), screen, [0.12, 1.82, -d / 2 + 0.013])
  })
}
