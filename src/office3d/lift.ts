import * as THREE from 'three'
import { LIFT_LOBBY, LIFT_X, LOBBY_BENCH, LOBBY_CONSOLE } from '../data/officeLayout'
import type { CafeMaterials } from './cafe'
import { LEAF_GREENS } from './furnishings'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'
import { liftIndicatorTexture, roomDirectoryTexture } from './textures'

const DOOR_WIDTH = 1.12
const DOOR_TOP = 2.3
const CAB = { width: 1.72, depth: 1.62, height: 2.5 } as const

/** Two lifts with their cabs, the machinery in the shaft behind them, and the furnished lobby in front. */
export function buildLift(mats: PaletteMaterials, cafe: CafeMaterials, glow: THREE.Material): THREE.Group {
  const kit = new Kit()
  const front = LIFT_LOBBY.minZ + 0.1
  drawFront(kit, mats, front)
  LIFT_X.forEach((x) => {
    kit.at(x, 0, LIFT_LOBBY.minZ - 0.14 - CAB.depth / 2, 0, () => drawCab(kit, mats, cafe, glow))
    drawHoist(kit, mats, x)
  })
  drawShaft(kit, mats)
  drawLobby(kit, mats)
  return kit.build('lift')
}

/** Portals and stone cladding on the lobby side of the shaft wall. */
function drawFront(kit: Kit, mats: PaletteMaterials, z: number): void {
  const middle = (LIFT_X[0]! + LIFT_X[1]!) / 2
  const indicator = liftIndicatorTexture()
  const indicatorMat = new THREE.MeshStandardMaterial({ map: indicator, emissiveMap: indicator, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.8, roughness: 0.3 })
  for (const x of LIFT_X) {
    kit.at(x, 0, z, 0, () => {
      kit.box(mats.marbleLight, [DOOR_WIDTH + 0.64, 2.92, 0.05], [0, 1.46, 0.025], { r: 0.008, cast: true })
      for (const side of [-1, 1]) {
        kit.box(mats.brassAccent, [0.07, DOOR_TOP + 0.07, 0.09], [side * (DOOR_WIDTH / 2 + 0.035), (DOOR_TOP + 0.07) / 2, 0.055], { cast: true })
        kit.box(mats.metal, [DOOR_WIDTH / 2 - 0.006, DOOR_TOP, 0.03], [(side * DOOR_WIDTH) / 4, DOOR_TOP / 2, 0.06])
        for (const y of [0.5, 1.15, 1.8]) kit.box(mats.steelGrey, [DOOR_WIDTH / 2 - 0.12, 0.008, 0.004], [(side * DOOR_WIDTH) / 4, y, 0.0765])
      }
      kit.box(mats.brassAccent, [DOOR_WIDTH + 0.14, 0.07, 0.09], [0, DOOR_TOP + 0.035, 0.055], { cast: true })
      kit.box(mats.charcoal, [0.62, 0.24, 0.05], [0, DOOR_TOP + 0.32, 0.07], { r: 0.012 })
      kit.add(new THREE.PlaneGeometry(0.56, 0.18), indicatorMat, [0, DOOR_TOP + 0.32, 0.0965])
      kit.box(mats.brassAccent, [DOOR_WIDTH, 0.008, 0.16], [0, 0.012, 0.09])
    })
  }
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

/** Guide rails, ropes, counterweight, and the hoist machine of one lift. */
function drawHoist(kit: Kit, mats: PaletteMaterials, x: number): void {
  const cabZ = LIFT_LOBBY.minZ - 0.14 - CAB.depth / 2
  const backZ = -10.82
  for (const side of [-1, 1]) {
    kit.box(mats.metal, [0.05, 3.3, 0.09], [x + side * (CAB.width / 2 + 0.05), 1.65, cabZ])
    kit.box(mats.metal, [0.05, 3.3, 0.07], [x + side * 0.5, 1.65, backZ])
  }
  // Counterweight of stacked iron plates in a yellow frame
  for (let i = 0; i < 9; i += 1) kit.box('#4a525b', [0.86, 0.12, 0.2], [x, 0.75 + i * 0.13, backZ], { r: 0.008, cast: true })
  for (const y of [0.66, 1.9]) kit.box('#d9a21b', [0.94, 0.06, 0.24], [x, y, backZ])
  kit.cyl('#d9a21b', 0.09, 0.11, 0.42, [x, 0.21, backZ], { seg: 14 })
  // Machine beam with motor and traction sheave
  for (const dz of [-0.2, 0.2]) kit.box(mats.steelGrey, [2.04, 0.12, 0.08], [x, 2.83, -10.35 + dz], { cast: true })
  kit.cyl('#2f6f58', 0.17, 0.17, 0.5, [x + 0.46, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 20, cast: true })
  for (let i = 0; i < 4; i += 1) kit.cyl('#25594a', 0.182, 0.182, 0.02, [x + 0.3 + i * 0.1, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 20 })
  kit.cyl('#c2382b', 0.3, 0.3, 0.12, [x, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 28, cast: true })
  kit.cyl('#4a525b', 0.09, 0.09, 0.16, [x, 3.05, -10.35], { rot: [0, 0, Math.PI / 2], seg: 16 })
  for (const dx of [-0.04, 0, 0.04]) {
    kit.tube('#20262c', [[x + dx, 3.13, -10.08], [x + dx, CAB.height + 0.18, cabZ]], 0.009, { seg: 5 })
    kit.tube('#20262c', [[x + dx, 3.03, -10.63], [x + dx, 1.92, backZ]], 0.009, { seg: 5 })
  }
}

/** Control cabinet, divider, ladder, and work lights along the shaft walls. */
function drawShaft(kit: Kit, mats: PaletteMaterials): void {
  const middle = (LIFT_X[0]! + LIFT_X[1]!) / 2
  kit.box('#8d949b', [4.6, 0.01, 2.8], [7.6, 0.008, -9.95])
  for (const z of [-8.75, -9.75, -10.75]) kit.box('#d9a21b', [0.07, 3.2, 0.07], [middle, 1.6, z], { cast: true })
  for (const y of [1.2, 2.4]) kit.box('#d9a21b', [0.05, 0.05, 2.1], [middle, y, -9.75])
  kit.box('#e3e7e9', [0.4, 1.5, 0.24], [middle, 1.05, -11.22], { r: 0.012, cast: true })
  kit.box('#0a0f14', [0.2, 0.1, 0.01], [middle, 1.55, -11.095])
  for (const [i, color] of ['#22c55e', '#22c55e', '#e8b53a'].entries()) kit.box(color, [0.03, 0.03, 0.01], [middle - 0.07 + i * 0.07, 1.4, -11.095])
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
