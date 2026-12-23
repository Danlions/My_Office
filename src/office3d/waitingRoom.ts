import * as THREE from 'three'
import { WAITING_ARMCHAIRS, WAITING_ROOM, WAITING_SOFAS, WAITING_TABLE } from '../data/officeLayout'
import { LEAF_GREENS, drawArmchair, drawFloorLamp, drawSofa } from './furnishings'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'
import { welcomeScreenTexture } from './textures'

/** Guest waiting room: two sofas and armchairs around a marble table, facing a media wall with an aquarium. */
export function buildWaitingRoom(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  const wallX = WAITING_ROOM.minX + 0.075
  const sage = new THREE.MeshStandardMaterial({ color: '#5f7f70', roughness: 0.86 })
  for (const { x, z, rotationY } of WAITING_SOFAS) kit.at(x, 0, z, rotationY, () => drawSofa(kit, mats, sage))
  WAITING_ARMCHAIRS.forEach(({ x, z }, i) => kit.at(x, 0, z, i ? -0.1 : 0.1, () => drawArmchair(kit, mats, mats.creamFabric)))

  // Media wall: walnut slats, a large TV, and a floating console
  for (let i = 0; i < 32; i += 1) kit.box(mats.walnut, [0.035, 2.9, 0.075], [wallX + 0.02, 1.5, -0.82 + i * 0.156], { cast: i % 4 === 0 })
  const screen = welcomeScreenTexture()
  const screenMat = new THREE.MeshStandardMaterial({ map: screen, emissiveMap: screen, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.55, roughness: 0.25 })
  kit.at(wallX, 0, 1.6, Math.PI / 2, () => {
    kit.box('#0f1216', [2.02, 1.16, 0.05], [0, 1.78, 0.08], { r: 0.012, cast: true })
    kit.add(new THREE.PlaneGeometry(1.95, 1.09), screenMat, [0, 1.78, 0.1065])
    kit.box(mats.walnut, [2.2, 0.36, 0.42], [0, 0.42, 0.25], { r: 0.014, cast: true })
    kit.box(mats.marbleLight, [2.24, 0.025, 0.45], [0, 0.612, 0.25], { r: 0.006 })
    for (let i = 0; i < 4; i += 1) {
      kit.box(mats.oakDark, [0.52, 0.3, 0.012], [-0.81 + i * 0.54, 0.42, 0.465], { r: 0.004 })
      kit.box(mats.brassAccent, [0.14, 0.012, 0.014], [-0.81 + i * 0.54, 0.53, 0.476])
    }
    drawAquarium(kit, mats, 0.62, 0.625, 0.25)
    // Reed diffuser and a framed photo
    kit.lathe(mats.glass, [[0, 0], [0.04, 0], [0.042, 0.07], [0.014, 0.1], [0.016, 0.12]], [-0.5, 0.625, 0.28], { seg: 14 })
    for (let i = 0; i < 6; i += 1) kit.cyl('#8a6a48', 0.0022, 0.0022, 0.24, [-0.5 + (i - 2.5) * 0.008, 0.76, 0.28], { rot: [0.1 * (i % 3), 0, (i - 2.5) * 0.09], seg: 5 })
    kit.box(mats.brassAccent, [0.2, 0.26, 0.014], [-0.85, 0.755, 0.2], { r: 0.004, rot: [-0.14, 0, 0] })
    kit.box('#dfe9e2', [0.17, 0.23, 0.004], [-0.85, 0.756, 0.2085], { rot: [-0.14, 0, 0] })
    kit.ball('#2e6f58', 0.045, [-0.85, 0.75, 0.212], { scale: [1, 1.2, 0.06], seg: 14 })
  })

  // Marble coffee table with magazines, tissue box, and a tray of sweets
  const { x: tx, z: tz } = WAITING_TABLE
  kit.cyl(mats.marbleLight, 0.55, 0.55, 0.035, [tx, 0.4, tz], { seg: 44, cast: true })
  kit.ring(mats.brassAccent, 0.55, 0.012, [tx, 0.4, tz], { seg: 44 })
  kit.lathe(mats.brassAccent, [[0.34, 0], [0.33, 0.02], [0.13, 0.05], [0.1, 0.2], [0.17, 0.36], [0.3, 0.385]], [tx, 0, tz], { seg: 26, cast: true })
  ;['#c2410c', '#f4f1ea', '#1f4e79', '#2e6f58'].forEach((color, i) => {
    kit.box(color, [0.21, 0.008, 0.28], [tx - 0.24 + (i % 2) * 0.03, 0.423 + i * 0.008, tz + 0.12], { rot: [0, 0.5 - i * 0.22, 0] })
  })
  kit.box('#e9e3d6', [0.23, 0.08, 0.12], [tx + 0.24, 0.458, tz - 0.22], { r: 0.012, rot: [0, 0.5, 0] })
  kit.box('#ffffff', [0.07, 0.05, 0.004], [tx + 0.24, 0.52, tz - 0.22], { rot: [0.2, 0.5, 0] })
  kit.lathe(mats.walnut, [[0, 0], [0.08, 0.004], [0.13, 0.035], [0.122, 0.036], [0, 0.014]], [tx + 0.22, 0.418, tz + 0.18], { seg: 20 })
  for (let i = 0; i < 9; i += 1) kit.ball(['#d9432f', '#e8c23a', '#3f9b63'][i % 3]!, 0.018, [tx + 0.22 + Math.cos(i * 2.4) * 0.05, 0.443, tz + 0.18 + Math.sin(i * 2.4) * 0.05], { seg: 6 })

  // Magazine rack on the wall beside the door, and a coat stand with an umbrella
  kit.at(2.95, 0, -0.35, Math.PI / 2, () => {
    for (const side of [-1, 1]) kit.box(mats.walnut, [0.03, 1.25, 0.26], [side * 0.3, 0.63, -0.06], { cast: true })
    for (let row = 0; row < 4; row += 1) {
      const y = 0.18 + row * 0.29
      kit.box(mats.walnut, [0.58, 0.02, 0.2], [0, y, -0.06])
      kit.box(mats.brassAccent, [0.58, 0.012, 0.012], [0, y + 0.08, 0.05])
      for (let m = 0; m < 2; m += 1) {
        const color = ['#1f4e79', '#c2410c', '#e8d9b5', '#7a3b46', '#2e6f58', '#d9a441', '#475569', '#f0ece2'][row * 2 + m]!
        kit.box(color, [0.21, 0.26, 0.008], [-0.14 + m * 0.28, y + 0.14, 0], { rot: [-0.2, 0, 0] })
        kit.box('#ffffff', [0.15, 0.03, 0.003], [-0.14 + m * 0.28, y + 0.215, -0.01], { rot: [-0.2, 0, 0] })
      }
    }
  })
  drawFloorLamp(kit, mats, 6.35, 3.72)
  return kit.build('waiting_room')
}

function drawAquarium(kit: Kit, mats: PaletteMaterials, x: number, y: number, z: number): void {
  const w = 0.72
  kit.box('#15181c', [w + 0.02, 0.03, 0.32], [x, y + 0.015, z], { r: 0.005 })
  kit.box('#c9b48a', [w - 0.03, 0.035, 0.27], [x, y + 0.045, z])
  kit.box(mats.waterBlue, [w - 0.02, 0.32, 0.28], [x, y + 0.2, z])
  kit.box('#15181c', [w + 0.02, 0.035, 0.32], [x, y + 0.4, z], { r: 0.005 })
  kit.box(mats.studioLightGlow, [w - 0.1, 0.006, 0.05], [x, y + 0.379, z])
  for (let i = 0; i < 16; i += 1) kit.leaf(LEAF_GREENS[i % 4]!, 0.12 + (i % 4) * 0.04, 0.08, [x - 0.28 + (i % 8) * 0.08, y + 0.06, z - 0.08 + (i % 3) * 0.05], 1.35, i * 2.4)
  for (const [dx, dy, r] of [[-0.12, 0.08, 0.05], [0.18, 0.075, 0.04]] as const) kit.ball('#6b7280', r, [x + dx, y + dy, z], { scale: [1.2, 0.8, 1], seg: 8 })
  const fish = [[-0.2, 0.24, '#f97316'], [0.02, 0.17, '#f97316'], [0.17, 0.28, '#facc15'], [0.26, 0.2, '#ef4444'], [-0.05, 0.31, '#facc15']] as const
  fish.forEach(([dx, dy, color], i) => {
    const dir = i % 2 ? 1 : -1
    kit.ball(color, 0.024, [x + dx, y + dy, z + 0.145], { scale: [1.5, 0.85, 0.35], seg: 8 })
    kit.box(color, [0.018, 0.026, 0.004], [x + dx - dir * 0.038, y + dy, z + 0.145], { rot: [0, 0, 0.78] })
  })
}
