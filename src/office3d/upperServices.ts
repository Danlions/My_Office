import * as THREE from 'three'
import { UPPER_OFFSET } from '../data/officeLayout'
import {
  CLEANING_CART,
  CLEANING_LOCKERS,
  CLEANING_SHELF,
  CLEANING_SINK,
  CUBICLE,
  STORE_PALLET,
  STORE_RACKS,
  TOILET_ROOMS,
  type ToiletRoomSpec,
} from '../data/upperFloor'
import type { ManagedAgentNavState } from './agentNavigation'
import type { CafeMaterials } from './cafe'
import { drawBin } from './fixtures'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'

const PARTITION = 2.05
const DOOR_HALF = 0.32
const AJAR = 0.45
const WIDE = 1.5

interface CubicleDoor {
  x: number
  leaf: THREE.Group
  angle: number
}

/** Cubicle doors: ajar while free, wide open for whoever goes in or out, and shut while in use. */
export class Toilets {
  readonly group = new THREE.Group()
  private readonly doors: CubicleDoor[] = []

  constructor(mats: PaletteMaterials, cafe: CafeMaterials) {
    this.group.name = 'toilets'
    const kit = new Kit()
    const front = CUBICLE.z + CUBICLE.depth / 2
    for (const room of TOILET_ROOMS) {
      drawToiletRoom(kit, mats, cafe, room)
      const color = room.wing === 'men' ? '#37657f' : '#b0637c'
      const leafKit = new Kit()
      leafKit.box(color, [DOOR_HALF * 2 - 0.01, PARTITION - 0.22, 0.024], [DOOR_HALF, (PARTITION - 0.22) / 2 + 0.16, 0], { r: 0.004, cast: true })
      for (const face of [-1, 1]) {
        leafKit.cyl(mats.metal, 0.02, 0.02, 0.014, [DOOR_HALF * 2 - 0.08, 1.05, face * 0.019], { rot: [Math.PI / 2, 0, 0], seg: 12 })
        leafKit.box(mats.metal, [0.09, 0.016, 0.014], [DOOR_HALF * 2 - 0.1, 1.05, face * 0.034], { r: 0.005 })
      }
      const template = leafKit.build('cubicle_door')
      for (const x of room.cubicles) {
        const leaf = template.clone()
        leaf.position.set(x - DOOR_HALF, 0, front)
        this.group.add(leaf)
        this.doors.push({ x, leaf, angle: AJAR })
      }
    }
    this.group.add(kit.build('toilet_rooms'))
    this.update([], 0, true)
  }

  update(agents: readonly ManagedAgentNavState[], delta: number, still: boolean): void {
    for (const door of this.doors) {
      const user = agents.find((a) => a.seat && a.dock !== 'none' && a.z < -9 && Math.abs(a.seat.x - UPPER_OFFSET - door.x) < 0.1)
      const goal = !user ? AJAR : user.dock === 'docked' ? 0 : WIDE
      door.angle = still ? goal : door.angle + THREE.MathUtils.clamp(goal - door.angle, -2.6 * delta, 4.2 * delta)
      // Swings into the cubicle, along the partition
      door.leaf.rotation.y = door.angle
    }
  }
}

function drawToiletRoom(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, { wing, cubicles, showers, sinks, basins }: ToiletRoomSpec): void {
  const color = wing === 'men' ? '#37657f' : '#b0637c'
  const { width: w, depth: d, z } = CUBICLE
  const front = z + d / 2
  const back = z - d / 2
  const all = [...cubicles, ...showers]
  // Partitions on steel feet, with a rail along the top
  for (let i = 0; i <= all.length; i += 1) {
    const x = all[0]! - w / 2 + i * w
    kit.box(i > cubicles.length ? cafe.steel : color, [0.03, PARTITION - 0.15, d], [x, PARTITION / 2 + 0.075, z], { cast: true })
    kit.cyl(mats.metal, 0.016, 0.016, 0.16, [x, 0.08, front - 0.05], { seg: 8 })
  }
  for (const x of cubicles) {
    for (const side of [-1, 1]) {
      const width = w / 2 - DOOR_HALF
      kit.box(color, [width, PARTITION - 0.15, 0.028], [x + side * (DOOR_HALF + width / 2), PARTITION / 2 + 0.075, front], { cast: true })
    }
    drawToilet(kit, mats, x, back)
  }
  kit.box(mats.metal, [w * all.length, 0.035, 0.045], [(all[0]! + all[all.length - 1]!) / 2, PARTITION + 0.01, front], { cast: true })
  for (const x of showers) drawShower(kit, mats, cafe, x, z)

  // Counter with basins, tall mirror, soap, taps, and towels
  const length = sinks.length
  kit.at(sinks.x, 0, sinks.z, sinks.facing, () => {
    const depth = 0.56
    kit.box(wing === 'men' ? cafe.marbleGreen : cafe.marble, [length, 0.05, depth], [0, 0.84, 0], { r: 0.008, cast: true })
    kit.box(mats.oakDark, [length - 0.04, 0.26, depth - 0.08], [0, 0.68, -0.02], { r: 0.008, cast: true })
    kit.box(mats.oakDark, [length - 0.2, 0.03, depth - 0.14], [0, 0.22, -0.02], { cast: true })
    for (const side of [-1, 0, 1]) kit.box(mats.charcoal, [0.04, 0.56, depth - 0.12], [side * (length / 2 - 0.12), 0.28, -0.02])
    for (let i = 0; i < 6; i += 1) kit.box(i % 2 ? '#ffffff' : wing === 'men' ? '#9fc0cf' : '#ecc7d1', [0.34, 0.12, 0.28], [-length / 2 + 0.4 + i * 0.44, 0.3, -0.02], { r: 0.04 })
    kit.box(mats.brassAccent, [length - 0.02, 1.12, 0.03], [0, 1.66, -depth / 2 + 0.03], { r: 0.012 })
    kit.box('#cfe0e4', [length - 0.08, 1.06, 0.006], [0, 1.66, -depth / 2 + 0.048])
    kit.box(cafe.bulb, [length - 0.3, 0.03, 0.03], [0, 2.27, -depth / 2 + 0.06])
    basins.forEach((basin, i) => {
      const bx = (basin.z - sinks.z) * -Math.sin(sinks.facing)
      kit.lathe(mats.ceramicWhite, [[0, 0.02], [0.13, 0.02], [0.2, 0.11], [0.21, 0.12], [0.19, 0.12], [0.12, 0.045], [0, 0.04]], [bx, 0.86, 0.03], { seg: 26, cast: true })
      kit.cyl(mats.metal, 0.018, 0.018, 0.012, [bx, 0.905, 0.03], { seg: 10 })
      kit.tube(mats.brassAccent, [[bx, 0.86, -0.19], [bx, 1.1, -0.19], [bx, 1.13, -0.12], [bx, 1.07, -0.05]], 0.013)
      kit.cyl(['#8fb0a0', '#d2b06b', '#8fb0a0'][i % 3]!, 0.028, 0.03, 0.12, [bx + 0.29, 0.925, -0.08], { seg: 12 })
      kit.tube(mats.charcoal, [[bx + 0.29, 0.98, -0.08], [bx + 0.29, 1.02, -0.08], [bx + 0.29, 1.02, -0.04]], 0.006)
    })
  })
  // Paper towels and a bin at the end of the counter
  const inward = Math.sin(sinks.facing)
  kit.at(sinks.x - inward * 0.26, 0, -5.45, sinks.facing, () => {
    kit.box(cafe.steel, [0.3, 0.38, 0.12], [0, 1.35, 0.06], { r: 0.015, cast: true })
    kit.box('#ffffff', [0.2, 0.05, 0.07], [0, 1.15, 0.07])
  })
  drawBin(kit, sinks.x + inward * 0.02, -5.5, '#59636c')
}

function drawToilet(kit: Kit, mats: PaletteMaterials, x: number, back: number): void {
  kit.at(x, 0, back, 0, () => {
    // In-wall cistern panel, bowl, seat, and lid
    kit.box('#dfe5e6', [0.94, 1.12, 0.12], [0, 0.56, 0.06], { cast: true })
    kit.box(mats.oak, [0.96, 0.025, 0.15], [0, 1.13, 0.075])
    kit.box(mats.metal, [0.24, 0.15, 0.012], [0, 0.96, 0.126], { r: 0.008 })
    for (const dx of [-0.05, 0.05]) kit.cyl('#eef1f3', 0.035, 0.035, 0.008, [dx, 0.96, 0.134], { rot: [Math.PI / 2, 0, 0], seg: 16 })
    kit.lathe(mats.ceramicWhite, [[0, 0.02], [0.1, 0.02], [0.12, 0.14], [0.19, 0.34], [0.2, 0.39], [0.15, 0.39], [0.1, 0.26], [0, 0.24]], [0, 0, 0.46], { seg: 24, scale: [1, 1, 1.22], cast: true })
    kit.box(mats.ceramicWhite, [0.3, 0.34, 0.26], [0, 0.2, 0.22], { r: 0.04 })
    kit.ring('#f7f8f8', 0.155, 0.035, [0, 0.405, 0.46], { scale: [1, 0.5, 1.22], seg: 24 })
    kit.box('#f7f8f8', [0.36, 0.42, 0.025], [0, 0.62, 0.19], { r: 0.05, rot: [-0.16, 0, 0] })
    // Paper and brush
    kit.cyl('#ffffff', 0.055, 0.055, 0.1, [-0.48, 0.72, 0.62], { rot: [Math.PI / 2, 0, 0], seg: 16 })
    kit.box(mats.metal, [0.03, 0.02, 0.14], [-0.52, 0.79, 0.62])
    kit.cyl(mats.ceramicWhite, 0.05, 0.055, 0.2, [0.4, 0.1, 0.24], { seg: 14 })
    kit.cyl(mats.metal, 0.007, 0.007, 0.28, [0.4, 0.32, 0.24], { seg: 6 })
  })
}

function drawShower(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, x: number, z: number): void {
  const { width: w, depth: d } = CUBICLE
  kit.at(x, 0, z, 0, () => {
    kit.box('#d3dadc', [w - 0.04, 0.05, d], [0, 0.025, 0])
    for (let i = 0; i < 6; i += 1) for (let k = 0; k < 9; k += 1) kit.box((i + k) % 2 ? '#b9c6ca' : '#c6d1d4', [0.165, 0.004, 0.165], [-0.44 + i * 0.175, 0.052, -0.7 + k * 0.175])
    kit.cyl(mats.metal, 0.05, 0.05, 0.006, [0, 0.056, 0], { seg: 18 })
    // Rail, rain shower, hand shower, mixer, and a niche with bottles
    kit.cyl(mats.brassAccent, 0.012, 0.012, 1.2, [0, 1.6, -d / 2 + 0.07], { seg: 10 })
    kit.tube(mats.brassAccent, [[0, 2.2, -d / 2 + 0.07], [0, 2.26, -d / 2 + 0.14], [0, 2.26, -0.35]], 0.012)
    kit.cyl(mats.brassAccent, 0.13, 0.13, 0.014, [0, 2.23, -0.35], { seg: 24, cast: true })
    kit.box(mats.brassAccent, [0.24, 0.05, 0.05], [0, 1.08, -d / 2 + 0.06], { r: 0.014 })
    kit.tube(mats.metal, [[0.05, 1.06, -d / 2 + 0.08], [0.16, 0.8, -d / 2 + 0.12], [0.12, 1.3, -d / 2 + 0.1], [0.05, 1.62, -d / 2 + 0.1]], 0.007)
    kit.cyl(mats.brassAccent, 0.04, 0.03, 0.03, [0.03, 1.66, -d / 2 + 0.13], { rot: [1.1, 0, 0], seg: 14 })
    kit.box(mats.brassAccent, [0.3, 0.012, 0.1], [-0.34, 1.2, -d / 2 + 0.07])
    for (const [i, color] of ['#8fb0a0', '#d2b06b', '#f4f1ea'].entries()) kit.cyl(color, 0.028, 0.03, 0.15, [-0.42 + i * 0.08, 1.285, -d / 2 + 0.07], { seg: 12 })
    // Glass front with a pivot door
    kit.box(mats.glassFrosted, [w - 0.05, 1.9, 0.012], [0, 1.0, d / 2 - 0.01])
    for (const side of [-1, 1]) kit.box(mats.brassAccent, [0.02, 1.95, 0.03], [side * (w / 2 - 0.03), 1.0, d / 2 - 0.01])
    kit.box(mats.brassAccent, [0.014, 1.9, 0.02], [-0.16, 1.0, d / 2 - 0.01])
    kit.cyl(mats.brassAccent, 0.012, 0.012, 0.4, [0.36, 1.05, d / 2 + 0.03], { seg: 10 })
    // Towel over the glass
    kit.box(x > 0 ? '#ecc7d1' : '#9fc0cf', [0.36, 0.5, 0.05], [0.1, 1.72, d / 2 - 0.01], { r: 0.018, cast: true })
    kit.box(cafe.steel, [w - 0.04, 0.03, 0.04], [0, 1.965, d / 2 - 0.01])
  })
}

/** Storage: steel racks with cartons, bottles, and linen, and a pallet with a hand truck. */
export function buildStoreRoom(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  STORE_RACKS.forEach(({ x, z, length: l, alongX }, r) => {
    const turn = alongX ? 0 : x < -14 ? Math.PI / 2 : -Math.PI / 2
    kit.at(x, 0, z, turn, () => {
      const bays = Math.round(l / 1.2)
      for (let i = 0; i <= bays; i += 1) {
        for (const dz of [-0.25, 0.25]) kit.box('#2c5d86', [0.045, 2.3, 0.045], [-l / 2 + 0.025 + (i / bays) * (l - 0.05), 1.15, dz], { cast: true })
      }
      for (let level = 0; level < 4; level += 1) {
        const y = 0.16 + level * 0.62
        for (const dz of [-0.25, 0.25]) kit.box('#d9722b', [l, 0.06, 0.03], [0, y, dz])
        kit.box('#c8b48e', [l - 0.03, 0.02, 0.5], [0, y + 0.035, 0], { cast: true })
        const slots = Math.floor(l / 0.46)
        for (let i = 0; i < slots; i += 1) {
          const px = -l / 2 + 0.3 + i * ((l - 0.14) / slots)
          const kind = (i * 5 + level * 3 + r * 7) % 8
          const top = y + 0.045
          if (kind < 4) {
            const h = 0.26 + ((i + level) % 3) * 0.07
            kit.box(['#c99a63', '#b98a52', '#d3a972'][(i + level) % 3]!, [0.37, h, 0.4], [px, top + h / 2, 0], { r: 0.006, cast: true })
            kit.box('#e6d2a8', [0.06, 0.004, 0.4], [px, top + h, 0])
            kit.box('#ffffff', [0.13, 0.08, 0.003], [px + 0.07, top + h * 0.5, 0.202])
            kit.box('#1f2937', [0.09, 0.01, 0.002], [px + 0.07, top + h * 0.53, 0.2045])
          } else if (kind === 4) {
            kit.box(['#2d7dd2', '#3f9b63', '#7f8a94'][i % 3]!, [0.38, 0.26, 0.42], [px, top + 0.13, 0], { r: 0.02, cast: true })
            kit.box('#f4f1ea', [0.39, 0.025, 0.43], [px, top + 0.27, 0], { r: 0.008 })
          } else if (kind === 5) {
            for (let n = 0; n < 4; n += 1) kit.box(n % 2 ? '#ffffff' : '#c9dbe2', [0.36, 0.085, 0.36], [px, top + 0.045 + n * 0.088, 0], { r: 0.03 })
          } else if (kind === 6) {
            for (let n = 0; n < 6; n += 1) kit.cyl('#ffffff', 0.058, 0.058, 0.11, [px - 0.12 + (n % 3) * 0.12, top + 0.056 + Math.floor(n / 3) * 0.112, 0.12], { seg: 14 })
          } else {
            for (let n = 0; n < 6; n += 1) kit.lathe(mats.waterBlue, [[0, 0], [0.04, 0], [0.042, 0.19], [0.016, 0.25], [0.016, 0.28], [0, 0.28]], [px - 0.12 + (n % 3) * 0.115, top, 0.14 - Math.floor(n / 3) * 0.12], { seg: 10 })
          }
        }
      }
    })
  })
  kit.at(STORE_PALLET.x, 0, STORE_PALLET.z, 0, () => {
    for (let i = 0; i < 7; i += 1) kit.box('#b98a52', [0.13, 0.025, 1.04], [-0.54 + i * 0.18, 0.13, 0], { cast: true })
    for (const dz of [-0.45, 0, 0.45]) kit.box('#9d713e', [1.22, 0.1, 0.09], [0, 0.065, dz])
    for (let level = 0; level < 3; level += 1) {
      for (let i = 0; i < 4; i += 1) {
        if (level === 2 && i > 1) continue
        const [px, pz] = [-0.28 + (i % 2) * 0.56, -0.24 + Math.floor(i / 2) * 0.49]
        kit.box(['#c99a63', '#d3a972'][(i + level) % 2]!, [0.54, 0.34, 0.46], [px, 0.32 + level * 0.345, pz], { r: 0.008, cast: true })
        kit.box('#e6d2a8', [0.07, 0.003, 0.46], [px, 0.491 + level * 0.345, pz])
        kit.box('#ffffff', [0.16, 0.1, 0.003], [px + 0.1, 0.34 + level * 0.345, pz + 0.232])
      }
    }
    kit.box('#1f2937', [0.24, 0.012, 0.32], [0.3, 0.842, 0.22], { r: 0.004, rot: [0, 0.3, 0] })
    kit.box('#ffffff', [0.2, 0.004, 0.27], [0.3, 0.85, 0.22], { rot: [0, 0.3, 0] })
  })
  // Hand truck leaning in the front corner
  kit.at(-15.95, 0, -5.55, Math.PI * 0.75, () => {
    for (const dx of [-0.17, 0.17]) {
      kit.box('#c2382b', [0.032, 1.2, 0.032], [dx, 0.72, -0.05], { rot: [-0.12, 0, 0], cast: true })
      kit.cyl('#15181c', 0.11, 0.11, 0.05, [dx * 1.25, 0.11, -0.05], { rot: [0, 0, Math.PI / 2], seg: 18 })
    }
    for (const y of [0.35, 0.65, 0.95, 1.28]) kit.box('#c2382b', [0.34, 0.028, 0.028], [0, y, -0.01 - y * 0.1])
    kit.box('#59636c', [0.4, 0.012, 0.22], [0, 0.05, 0.12])
  })
  return kit.build('store_room')
}

/** Cleaning service: slop sink, mop rack, shelf with supplies, trolley, and staff lockers. */
export function buildCleaningRoom(mats: PaletteMaterials, cafe: CafeMaterials): THREE.Group {
  const kit = new Kit()
  kit.at(CLEANING_SINK.x, 0, CLEANING_SINK.z, 0, () => {
    kit.box(cafe.steel, [0.78, 0.34, 0.62], [0, 0.62, 0], { r: 0.02, cast: true })
    kit.box('#59636c', [0.66, 0.012, 0.5], [0, 0.788, 0.01])
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(cafe.steel, [0.035, 0.46, 0.035], [sx * 0.34, 0.23, sz * 0.26])
    kit.box(cafe.steel, [0.78, 0.36, 0.02], [0, 0.96, -0.3])
    kit.tube(cafe.steel, [[0, 1.0, -0.29], [0, 1.14, -0.24], [0, 1.12, -0.06], [0, 1.02, -0.04]], 0.015)
    for (const [dx, color] of [[-0.12, '#dc2626'], [0.12, '#2563eb']] as const) kit.cyl(color, 0.028, 0.028, 0.04, [dx, 1.02, -0.26], { rot: [Math.PI / 2, 0, 0], seg: 12 })
    kit.lathe('#2d7dd2', [[0, 0], [0.12, 0], [0.155, 0.26], [0.145, 0.26], [0, 0.03]], [0, 0.02, 0.05], { seg: 20 })
  })
  kit.at(CLEANING_SHELF.x, 0, CLEANING_SHELF.z, 0, () => {
    const { width: w, depth: d } = CLEANING_SHELF
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl(cafe.steel, 0.018, 0.018, 2, [sx * (w / 2 - 0.04), 1, sz * (d / 2 - 0.04)], { seg: 8, cast: true })
    ;[0.22, 0.72, 1.22, 1.72].forEach((y, row) => {
      kit.box(cafe.steel, [w - 0.02, 0.022, d], [0, y, 0], { cast: true })
      for (let i = 0; i < 9; i += 1) {
        const px = -w / 2 + 0.18 + i * 0.245
        const kind = (i + row * 2) % 4
        const color = ['#2d7dd2', '#3f9b63', '#e889ad', '#f6c945', '#7d3fa0'][(i + row) % 5]!
        if (kind === 0) {
          // Spray bottle
          kit.lathe(color, [[0, 0], [0.045, 0], [0.045, 0.13], [0.018, 0.18], [0, 0.18]], [px, y + 0.012, 0.08], { seg: 12 })
          kit.box('#ffffff', [0.03, 0.04, 0.08], [px, y + 0.21, 0.1], { r: 0.008 })
        } else if (kind === 1) {
          kit.box(color, [0.15, 0.24, 0.1], [px, y + 0.13, 0.08], { r: 0.022 })
          kit.box('#ffffff', [0.1, 0.09, 0.003], [px, y + 0.11, 0.1315])
          kit.cyl('#ffffff', 0.022, 0.022, 0.03, [px + 0.03, y + 0.265, 0.08], { seg: 10 })
        } else if (kind === 2) for (let n = 0; n < 3; n += 1) kit.cyl('#ffffff', 0.062, 0.062, 0.11, [px, y + 0.068 + n * 0.112, 0.08], { seg: 14 })
        else for (let n = 0; n < 4; n += 1) kit.box(['#f6c945', '#9fc0cf'][n % 2]!, [0.19, 0.04, 0.17], [px, y + 0.034 + n * 0.042, 0.08], { r: 0.016 })
      }
    })
  })
  // Trolley with mop bucket, bag, and supplies
  kit.at(CLEANING_CART.x, 0, CLEANING_CART.z, 0, () => {
    kit.box('#59636c', [0.5, 0.05, 1.05], [0, 0.17, 0], { r: 0.012, cast: true })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl('#15181c', 0.055, 0.055, 0.035, [sx * 0.2, 0.055, sz * 0.42], { rot: [0, 0, Math.PI / 2], seg: 14 })
    kit.box('#f6c945', [0.36, 0.3, 0.34], [0, 0.35, 0.33], { r: 0.03, cast: true })
    kit.box('#d9a21b', [0.28, 0.14, 0.1], [0, 0.56, 0.4], { r: 0.012 })
    kit.box('#8fc7dd', [0.3, 0.01, 0.28], [0, 0.49, 0.31])
    for (const sx of [-1, 1]) kit.cyl(mats.metal, 0.014, 0.014, 0.86, [sx * 0.22, 0.6, 0.08], { seg: 8 })
    for (const y of [0.56, 0.98]) kit.box('#59636c', [0.48, 0.03, 0.34], [0, y, -0.06], { r: 0.008, cast: true })
    ;['#2d7dd2', '#3f9b63', '#e889ad'].forEach((color, i) => {
      kit.lathe(color, [[0, 0], [0.04, 0], [0.04, 0.13], [0.016, 0.18], [0, 0.18]], [-0.13 + i * 0.13, 0.995, -0.02], { seg: 12 })
      kit.box('#ffffff', [0.028, 0.035, 0.07], [-0.13 + i * 0.13, 1.19, 0], { r: 0.007 })
    })
    for (let i = 0; i < 3; i += 1) kit.box(['#ffffff', '#f6c945', '#9fc0cf'][i]!, [0.36, 0.05, 0.24], [0, 0.6 + i * 0.05, -0.06], { r: 0.02 })
    kit.box('#1f5f8b', [0.42, 0.62, 0.3], [0, 0.55, -0.38], { r: 0.05, cast: true })
    kit.box(mats.metal, [0.46, 0.025, 0.34], [0, 0.87, -0.38], { r: 0.008 })
    kit.cyl('#d8a562', 0.013, 0.013, 1.35, [0.14, 1.12, 0.36], { rot: [0.08, 0, -0.05], seg: 8 })
  })
  kit.at(CLEANING_LOCKERS.x, 0, CLEANING_LOCKERS.z, -Math.PI / 2, () => {
    const { depth: d, length: l } = CLEANING_LOCKERS
    const doors = 6
    const step = l / doors
    for (let i = 0; i < doors; i += 1) {
      const px = -l / 2 + step * (i + 0.5)
      kit.box('#8fa3ad', [step - 0.006, 1.8, d - 0.03], [px, 0.96, 0], { cast: true })
      kit.box(i % 2 ? '#3f7f8f' : '#4f95a5', [step - 0.024, 1.74, 0.014], [px, 0.96, d / 2 - 0.012], { r: 0.004 })
      for (let n = 0; n < 4; n += 1) kit.box('#2f5f6c', [step - 0.16, 0.01, 0.004], [px, 1.62 + n * 0.04, d / 2 - 0.003])
      kit.box(mats.metal, [0.018, 0.1, 0.018], [px + step / 2 - 0.05, 1.02, d / 2 + 0.002])
    }
    kit.box('#59636c', [l - 0.04, 0.07, d - 0.08], [0, 0.035, 0])
    kit.box('#f6c945', [0.34, 0.2, 0.26], [-0.6, 1.96, 0], { r: 0.02, cast: true })
    kit.box('#c99a63', [0.42, 0.24, 0.32], [0.4, 1.98, 0], { r: 0.008, cast: true })
  })
  // Mops, broom, and squeegee on the front wall, and the wet floor sign
  kit.at(-11.31, 0, -6.4, Math.PI / 2, () => {
    kit.box(mats.oak, [1.5, 0.1, 0.03], [0, 1.72, 0.015], { r: 0.006 })
    ;[-0.55, -0.2, 0.15, 0.5].forEach((dx, i) => {
      kit.box('#15181c', [0.05, 0.05, 0.05], [dx, 1.72, 0.05], { r: 0.01 })
      kit.cyl(['#d8a562', '#2d7dd2', '#d8a562', '#c2382b'][i]!, 0.012, 0.012, 1.35, [dx, 1.12, 0.06], { seg: 8, cast: true })
      if (i === 0) for (let n = 0; n < 9; n += 1) kit.cyl('#ece6d6', 0.014, 0.018, 0.3, [dx - 0.08 + n * 0.02, 0.32, 0.06 + (n % 2) * 0.02], { rot: [0, 0, (n - 4) * 0.05], seg: 6 })
      else if (i === 1) kit.box('#9fc0cf', [0.4, 0.04, 0.12], [dx, 0.44, 0.07], { r: 0.012 })
      else if (i === 2) kit.box('#c9973a', [0.3, 0.2, 0.06], [dx, 0.38, 0.06], { r: 0.012 })
      else kit.box('#15181c', [0.32, 0.035, 0.03], [dx, 0.45, 0.06])
    })
  })
  kit.at(-7.95, 0, -5.55, 0.5, () => {
    for (const side of [-1, 1]) {
      kit.box('#f6c945', [0.3, 0.62, 0.012], [0, 0.31, side * 0.085], { rot: [side * -0.26, 0, 0], cast: true })
      kit.box('#1f2937', [0.16, 0.13, 0.004], [0, 0.36, side * 0.082], { rot: [side * -0.26, 0, 0] })
    }
  })
  return kit.build('cleaning_room')
}
