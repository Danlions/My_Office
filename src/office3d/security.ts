import * as THREE from 'three'
import { SECURITY_CHAIR, SECURITY_DESK } from '../data/officeLayout'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'
import type { SeatSet } from './seats'
import { cctvTexture } from './textures'
import { drawSignPlate } from './wallDecor'
import { buildTaskChairs, drawDeskLamp, drawKeyboard, drawMouse, drawMug, drawNotebook, drawPenCup, drawPhone } from './workstation'

export interface SecurityPost {
  group: THREE.Group
  seats: SeatSet
  /** The guard's mug, off the desk while in use */
  mug: THREE.Group
}

const TOP = 0.74
const MUG = [0.52, TOP, 0.12] as const

/** Bullet camera on a wall; the wall is at local z = 0. */
function drawCamera(kit: Kit, x: number, y: number, z: number, rotationY: number): void {
  kit.at(x, y, z, rotationY, () => {
    kit.box('#eef1f3', [0.1, 0.1, 0.03], [0, 0, 0.015], { r: 0.008 })
    kit.cyl('#eef1f3', 0.014, 0.014, 0.12, [0, -0.02, 0.08], { rot: [1.2, 0, 0], seg: 8 })
    kit.at(0, -0.05, 0.17, 0.35, () => {
      kit.cyl('#eef1f3', 0.042, 0.042, 0.2, [0, 0, 0], { rot: [Math.PI / 2 + 0.35, 0, 0], seg: 14, cast: true })
      kit.cyl('#12161a', 0.034, 0.034, 0.01, [0, -0.035, 0.096], { rot: [Math.PI / 2 + 0.35, 0, 0], seg: 14 })
      kit.box('#eef1f3', [0.095, 0.008, 0.25], [0, 0.044, 0.015], { rot: [0.35, 0, 0] })
      kit.ball('#ef4444', 0.006, [0.018, -0.02, 0.103], { seg: 6 })
    })
  })
}

/** Cameras in the corridors of the floor below or above */
export function buildCameras(floor: 0 | 1): THREE.Group {
  const kit = new Kit()
  if (floor === 0) {
    drawCamera(kit, 12.42, 2.95, -4.9, 0)
    drawCamera(kit, -9, 2.95, -4.925, 0)
    drawCamera(kit, 4.6, 2.95, -4.925, 0)
    drawCamera(kit, 2.525, 2.95, 3.7, -Math.PI / 2)
  } else {
    drawCamera(kit, -11.4, 2.95, -4.925, 0)
    drawCamera(kit, -1.1, 2.95, -4.925, 0)
  }
  return kit.build(`security_cameras_${floor}`)
}

/** The guard's counter with camera screens, logbook, radio, and telephone, and the big camera screen on the wall. */
export function buildSecurityPost(mats: PaletteMaterials): SecurityPost {
  const kit = new Kit()
  const feed = cctvTexture()
  const screen = new THREE.MeshStandardMaterial({ map: feed, emissiveMap: feed, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.75, roughness: 0.3 })
  const { x, z, depth: d, length: l } = SECURITY_DESK
  // Local +z is the guard's side
  kit.at(x, 0, z, Math.PI / 2, () => {
    const front = -d / 2
    kit.box('#1b2a41', [l, 1.08, 0.05], [0, 0.56, front + 0.03], { r: 0.006, cast: true })
    for (let i = 0; i < 15; i += 1) kit.box(mats.walnut, [0.07, 0.92, 0.02], [-l / 2 + 0.09 + i * ((l - 0.18) / 14), 0.56, front - 0.002])
    kit.box(mats.brassAccent, [l, 0.02, 0.012], [0, 0.1, front - 0.008])
    kit.box(mats.marbleLight, [l + 0.08, 0.04, 0.3], [0, 1.12, front + 0.08], { r: 0.01, cast: true })
    for (const side of [-1, 1]) kit.box('#1b2a41', [0.045, 1.08, d], [side * (l / 2 - 0.022), 0.56, 0], { r: 0.006, cast: true })
    kit.box(mats.walnut, [l - 0.08, 0.035, d - 0.05], [0, TOP - 0.018, 0.02], { r: 0.006, cast: true })
    kit.at(0, 0, front - 0.02, Math.PI, () => drawSignPlate(kit, mats, 'POS SATPAM', 0, 0.66, 1.5))
    // Visitors' side: a bell and a stand with badges
    kit.cyl(mats.brassAccent, 0.045, 0.05, 0.012, [0.62, 1.146, front + 0.05], { seg: 18 })
    kit.ball(mats.brassAccent, 0.038, [0.62, 1.152, front + 0.05], { scale: [1, 0.8, 1], seg: 14 })
    kit.box(mats.charcoal, [0.2, 0.025, 0.09], [-0.66, 1.15, front + 0.05], { r: 0.005 })
    for (let i = 0; i < 4; i += 1) kit.box(['#2563eb', '#16a34a', '#d4a656', '#dc2626'][i]!, [0.06, 0.085, 0.004], [-0.66, 1.195, front + 0.02 + i * 0.018], { rot: [-0.2, 0, 0] })
    // Two camera screens
    for (const side of [-1, 1]) {
      kit.at(side * 0.33 - 0.12, 0, -0.13, side * -0.16, () => {
        kit.cyl(mats.charcoal, 0.09, 0.1, 0.014, [0, TOP + 0.007, 0], { seg: 18 })
        kit.box(mats.charcoal, [0.03, 0.16, 0.02], [0, TOP + 0.09, -0.02])
        kit.box('#15191e', [0.58, 0.35, 0.028], [0, TOP + 0.31, 0], { r: 0.008, cast: true })
        kit.add(new THREE.PlaneGeometry(0.55, 0.32), screen, [0, TOP + 0.31, 0.0155])
      })
    }
    drawKeyboard(kit, -0.06, TOP + 0.002, 0.2, true)
    drawMouse(kit, 0.26, TOP + 0.002, 0.2, true)
    drawNotebook(kit, -0.52, TOP, 0.2, '#1b2a41', 0.12)
    kit.box('#fbfaf5', [0.2, 0.008, 0.26], [-0.52, TOP + 0.028, 0.2], { rot: [0, 0.12, 0] })
    drawPenCup(kit, mats, -0.8, TOP, -0.12)
    drawPhone(kit, 0.78, TOP, 0.16)
    drawDeskLamp(kit, mats, -0.84, TOP, 0.1, 1)
    // Radios on charge
    kit.box('#15181c', [0.2, 0.05, 0.1], [0.76, TOP + 0.025, -0.14], { r: 0.008 })
    for (const dx of [-0.05, 0.05]) {
      kit.box('#1b1e24', [0.055, 0.12, 0.034], [0.76 + dx, TOP + 0.1, -0.14], { r: 0.008 })
      kit.cyl('#1b1e24', 0.006, 0.008, 0.1, [0.776 + dx, TOP + 0.2, -0.14], { seg: 8 })
      kit.ball('#22c55e', 0.005, [0.744 + dx, TOP + 0.145, -0.122], { seg: 6 })
    }
  })
  // Camera wall next to the server room, on the wall behind the counter's side
  kit.at(13.98, 1.98, -4.9, 0, () => {
    kit.box(mats.charcoal, [1.5, 0.92, 0.05], [0, 0, 0.045], { r: 0.012, cast: true })
    kit.add(new THREE.PlaneGeometry(1.42, 0.84), screen, [0, 0, 0.072])
  })

  const cup = new Kit()
  drawMug(cup, 0, 0, 0, '#1b2a41')
  const mug = cup.build('guard_mug')
  // The counter is turned a quarter: local (x, z) lies at world (z, -x)
  mug.position.set(x + MUG[2], MUG[1], z - MUG[0])

  const group = new THREE.Group()
  group.name = 'security_post'
  const chair = buildTaskChairs(mats, [{ x: SECURITY_CHAIR.x, z: SECURITY_CHAIR.z, rotationY: SECURITY_CHAIR.facing }], 'security_chair')
  group.add(kit.build('security_desk'), chair.group, mug, buildCameras(0))
  return { group, seats: chair.seats, mug }
}
