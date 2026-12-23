import * as THREE from 'three'
import {
  CAFE_BANQUETTE,
  CAFE_BANQUETTE_TABLES,
  CAFE_ISLAND,
  CAFE_ROOM,
  CAFE_TABLES,
  KITCHEN_COUNTER,
  type WallSegmentSpec,
} from '../data/officeLayout'
import { Kit, type Placement } from './kit'
import type { PaletteMaterials } from './props'
import { cafeMenuTexture, marbleSlabTexture } from './textures'

interface CafeMaterials {
  marble: THREE.MeshStandardMaterial
  marbleGreen: THREE.MeshStandardMaterial
  velvet: THREE.MeshStandardMaterial
  velvetBlush: THREE.MeshStandardMaterial
  steel: THREE.MeshStandardMaterial
  clearGlass: THREE.MeshStandardMaterial
  blackGlass: THREE.MeshStandardMaterial
  /** Lit bulbs and the pastry case strip; shares the ceiling-light material so themes dim it. */
  bulb: THREE.Material
}

export function createCafeMaterials(bulb: THREE.Material): CafeMaterials {
  return {
    marble: new THREE.MeshStandardMaterial({ map: marbleSlabTexture('white'), roughness: 0.16, metalness: 0.02 }),
    marbleGreen: new THREE.MeshStandardMaterial({ map: marbleSlabTexture('green'), roughness: 0.18, metalness: 0.02 }),
    velvet: new THREE.MeshStandardMaterial({ color: '#23594a', roughness: 0.82 }),
    velvetBlush: new THREE.MeshStandardMaterial({ color: '#b9745c', roughness: 0.84 }),
    steel: new THREE.MeshStandardMaterial({ color: '#c3c9cf', roughness: 0.24, metalness: 0.85 }),
    clearGlass: new THREE.MeshStandardMaterial({
      color: '#d6eaf0',
      transparent: true,
      opacity: 0.13,
      roughness: 0.03,
      metalness: 0.1,
      depthWrite: false,
    }),
    blackGlass: new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.08, metalness: 0.3 }),
    bulb,
  }
}

/** Slim black-and-brass glazing. Clear from floor to beam so the room can be seen from outside. */
export function buildCafeGlazing(mats: PaletteMaterials, cafe: CafeMaterials, segments: readonly WallSegmentSpec[]): THREE.Group {
  const kit = new Kit()
  for (const { from, to, height, panels = 4 } of segments) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
    kit.at((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2, -angle, () => {
      kit.box(mats.charcoal, [length + 0.06, 0.1, 0.07], [0, 0.05, 0])
      kit.box(mats.charcoal, [length + 0.06, 0.1, 0.09], [0, height - 0.05, 0], { cast: true })
      kit.box(mats.brassAccent, [length, 0.014, 0.096], [0, height - 0.112, 0])
      kit.box(mats.charcoal, [length, 0.025, 0.045], [0, 2.35, 0])
      for (let i = 0; i <= panels; i += 1) {
        kit.box(mats.charcoal, [0.045, height, 0.06], [-length / 2 + (i / panels) * length, height / 2, 0], { cast: true })
      }
      kit.box(cafe.clearGlass, [length - 0.05, height - 0.2, 0.014], [0, height / 2, 0])
    })
  }

  // Doorway: header beam, transom glass, and a glass door left open against the wall
  const { minX: x, doorFrom, doorTo } = CAFE_ROOM
  const middle = (doorFrom + doorTo) / 2
  const width = doorTo - doorFrom
  kit.box(mats.charcoal, [0.09, 0.1, width], [x, 3.15, middle])
  kit.box(mats.charcoal, [0.07, 0.05, width], [x, 2.35, middle])
  kit.box(cafe.clearGlass, [0.014, 0.7, width - 0.06], [x, 2.75, middle])
  kit.at(x, 0, doorFrom, -0.22, () => {
    for (const dz of [0.03, width - 0.09]) kit.box(mats.charcoal, [0.04, 2.24, 0.05], [0.08 + 0, 1.14, -dz], { cast: true })
    for (const y of [0.06, 2.24]) kit.box(mats.charcoal, [0.04, 0.07, width - 0.08], [0.08, y, -width / 2 + 0.03])
    kit.box(cafe.clearGlass, [0.012, 2.12, width - 0.14], [0.08, 1.14, -width / 2 + 0.03])
    for (const side of [-1, 1]) kit.cyl(mats.brassAccent, 0.012, 0.012, 0.5, [0.08 + side * 0.05, 1.1, -width + 0.2])
  })
  return kit.build('cafe_glazing')
}

function drawCabinetRun(kit: Kit, mats: PaletteMaterials, x0: number, x1: number, frontZ: number, doors: number): void {
  const step = (x1 - x0) / doors
  for (let i = 0; i < doors; i += 1) {
    const x = x0 + step * (i + 0.5)
    const drawers = i % 3 === 1
    if (drawers) {
      const heights = [0.2, 0.24, 0.3]
      let y = 0.88
      for (const h of heights) {
        kit.box('#23493d', [step - 0.012, h - 0.012, 0.02], [x, y - h / 2, frontZ + 0.01], { r: 0.005 })
        kit.box(mats.brassAccent, [step * 0.4, 0.012, 0.018], [x, y - 0.05, frontZ + 0.034])
        y -= h
      }
    } else {
      kit.box('#23493d', [step - 0.012, 0.735, 0.02], [x, 0.51, frontZ + 0.01], { r: 0.005 })
      kit.box('#1d3f35', [step - 0.13, 0.6, 0.006], [x, 0.51, frontZ + 0.021])
      kit.box(mats.brassAccent, [0.012, 0.16, 0.018], [x + (i % 2 ? -1 : 1) * (step / 2 - 0.045), 0.74, frontZ + 0.034])
    }
  }
}

/** Kitchen run along the north glass: fridge, oven tower, sink, hob with hood, and open shelves. */
export function buildKitchen(mats: PaletteMaterials, cafe: CafeMaterials): THREE.Group {
  const kit = new Kit()
  const { x: cx, z: cz, width, depth } = KITCHEN_COUNTER
  const left = cx - width / 2
  const right = cx + width / 2
  const back = cz - depth / 2
  const front = cz + depth / 2
  const baseLeft = left + 1.62

  // Base cabinets, toe kick, marble top, and backsplash
  kit.box('#1a1d21', [right - baseLeft, 0.1, depth - 0.1], [(baseLeft + right) / 2, 0.05, cz - 0.04])
  kit.box('#1d3f35', [right - baseLeft, 0.8, depth - 0.04], [(baseLeft + right) / 2, 0.5, cz - 0.02], { cast: true })
  kit.box(cafe.marble, [right - baseLeft + 0.02, 0.045, depth + 0.02], [(baseLeft + right) / 2, 0.922, cz], { r: 0.008, cast: true })
  kit.box(cafe.marble, [right - baseLeft, 0.62, 0.025], [(baseLeft + right) / 2, 1.255, back + 0.013])
  kit.box(mats.brassAccent, [right - baseLeft, 0.016, 0.035], [(baseLeft + right) / 2, 1.573, back + 0.017])

  const hobX = 13.85
  const sinkX = 11.75
  drawCabinetRun(kit, mats, baseLeft + 0.01, hobX - 0.38, front - 0.02, 5)
  drawCabinetRun(kit, mats, hobX + 0.38, right - 0.01, front - 0.02, 3)

  // Tall fridge (french doors) and the oven tower
  const fridgeX = left + 0.45
  kit.box(cafe.steel, [0.88, 2.05, depth - 0.02], [fridgeX, 1.045, cz], { r: 0.015, cast: true })
  for (const side of [-1, 1]) {
    kit.box(cafe.steel, [0.43, 1.25, 0.03], [fridgeX + side * 0.219, 1.42, front + 0.004], { r: 0.012 })
    kit.cyl(mats.charcoal, 0.011, 0.011, 0.7, [fridgeX + side * 0.045, 1.35, front + 0.05], { seg: 8 })
  }
  for (const y of [0.6, 0.27]) {
    kit.box(cafe.steel, [0.87, 0.32, 0.03], [fridgeX, y, front + 0.004], { r: 0.012 })
    kit.box(mats.charcoal, [0.6, 0.02, 0.02], [fridgeX, y + 0.11, front + 0.045])
  }
  kit.box(cafe.blackGlass, [0.14, 0.2, 0.004], [fridgeX - 0.24, 1.55, front + 0.021])
  kit.box('#7dd3fc', [0.06, 0.02, 0.003], [fridgeX - 0.24, 1.6, front + 0.024])

  const towerX = left + 1.26
  kit.box('#1d3f35', [0.7, 2.05, depth - 0.02], [towerX, 1.045, cz], { cast: true })
  kit.box('#23493d', [0.68, 0.42, 0.02], [towerX, 1.84, front], { r: 0.005 })
  kit.box('#23493d', [0.68, 0.5, 0.02], [towerX, 0.34, front], { r: 0.005 })
  for (const y of [1.67, 0.55]) kit.box(mats.brassAccent, [0.24, 0.012, 0.018], [towerX, y, front + 0.022])
  for (const [y, h] of [[0.9, 0.56], [1.41, 0.4]] as const) {
    kit.box(cafe.steel, [0.62, h, 0.03], [towerX, y, front + 0.004], { r: 0.008 })
    kit.box(cafe.blackGlass, [0.52, h - 0.17, 0.008], [towerX, y - 0.05, front + 0.022])
    kit.cyl(cafe.steel, 0.01, 0.01, 0.5, [towerX, y + h / 2 - 0.1, front + 0.05], { rot: [0, 0, Math.PI / 2], seg: 8 })
    kit.box('#fbbf24', [0.08, 0.018, 0.003], [towerX, y + h / 2 - 0.045, front + 0.021])
  }

  // Undermount sink, brass gooseneck tap, and a drying rack
  const top = 0.945
  kit.box(cafe.steel, [0.62, 0.006, 0.4], [sinkX, top + 0.002, cz + 0.02], { r: 0.002 })
  kit.box('#6d767f', [0.56, 0.004, 0.34], [sinkX, top + 0.006, cz + 0.02])
  kit.cyl('#30363d', 0.022, 0.022, 0.004, [sinkX, top + 0.009, cz + 0.02])
  kit.tube(mats.brassAccent, [[sinkX, top, back + 0.09], [sinkX, top + 0.3, back + 0.09], [sinkX, top + 0.37, back + 0.16], [sinkX, top + 0.3, back + 0.23]], 0.011, { seg: 8 })
  kit.cyl(mats.brassAccent, 0.008, 0.008, 0.07, [sinkX + 0.06, top + 0.05, back + 0.09], { rot: [0, 0, 0.9], seg: 8 })
  kit.box(cafe.steel, [0.36, 0.012, 0.3], [sinkX + 0.56, top + 0.01, cz])
  for (let i = 0; i < 6; i += 1) {
    kit.cyl(i % 2 ? '#e9e5dc' : '#c9d6cf', 0.105, 0.105, 0.01, [sinkX + 0.43 + i * 0.045, top + 0.115, cz], { rot: [0, 0, Math.PI / 2 - 0.16], seg: 18 })
  }

  // Gas hob, oven below, pots, and a chimney hood
  kit.box(cafe.blackGlass, [0.74, 0.012, 0.5], [hobX, top + 0.006, cz], { r: 0.004 })
  for (const [dx, dz, r] of [[-0.21, -0.11, 0.075], [0.21, -0.11, 0.09], [-0.21, 0.12, 0.09], [0.21, 0.12, 0.065]] as const) {
    kit.cyl('#30353c', r * 0.55, r * 0.6, 0.018, [hobX + dx, top + 0.02, cz + dz], { seg: 14 })
    kit.ring('#1a1d21', r, 0.007, [hobX + dx, top + 0.038, cz + dz], { seg: 16 })
    for (const turn of [0, Math.PI / 2]) kit.box('#1a1d21', [r * 2.2, 0.01, 0.01], [hobX + dx, top + 0.038, cz + dz], { rot: [0, turn, 0] })
  }
  kit.box(cafe.steel, [0.74, 0.76, 0.03], [hobX, 0.51, front - 0.012], { r: 0.008 })
  kit.box(cafe.blackGlass, [0.6, 0.38, 0.008], [hobX, 0.42, front + 0.006])
  kit.cyl(cafe.steel, 0.012, 0.012, 0.6, [hobX, 0.68, front + 0.045], { rot: [0, 0, Math.PI / 2], seg: 8 })
  for (let i = 0; i < 5; i += 1) kit.cyl(mats.brassAccent, 0.02, 0.022, 0.024, [hobX - 0.26 + i * 0.13, 0.8, front + 0.014], { rot: [Math.PI / 2, 0, 0], seg: 12 })
  kit.lathe('#b5532f', [[0, 0], [0.1, 0.002], [0.112, 0.02], [0.112, 0.12], [0.118, 0.122], [0.07, 0.15], [0, 0.16]], [hobX + 0.21, top + 0.044, cz - 0.11], { seg: 20, cast: true })
  kit.ball(mats.brassAccent, 0.016, [hobX + 0.21, top + 0.212, cz - 0.11], { seg: 8 })
  for (const side of [-1, 1]) kit.box('#b5532f', [0.045, 0.016, 0.05], [hobX + 0.21 + side * 0.13, top + 0.135, cz - 0.11], { r: 0.006 })
  kit.lathe('#23272d', [[0, 0], [0.095, 0], [0.12, 0.045], [0.115, 0.045], [0.092, 0.008], [0, 0.008]], [hobX - 0.21, top + 0.044, cz + 0.12], { seg: 20 })
  kit.box('#3a2a20', [0.03, 0.018, 0.2], [hobX - 0.27, top + 0.085, cz + 0.31], { r: 0.007, rot: [0.1, -0.3, 0] })
  kit.cyl(cafe.steel, 0.16, 0.4, 0.26, [hobX, 1.96, back + 0.27], { seg: 4, rot: [0, Math.PI / 4, 0], scale: [1.1, 1, 0.82], cast: true })
  kit.box(cafe.steel, [0.62, 0.05, 0.46], [hobX, 1.81, back + 0.25], { r: 0.008 })
  kit.box(cafe.steel, [0.24, 1.0, 0.22], [hobX, 2.58, back + 0.15], { cast: true })
  kit.box(cafe.bulb, [0.4, 0.008, 0.05], [hobX, 1.783, back + 0.32])

  // Open oak shelves on brass brackets, full of crockery and jars
  const shelfRuns = [[baseLeft + 0.12, hobX - 0.55], [hobX + 0.55, right - 0.08]] as const
  shelfRuns.forEach(([x0, x1], run) => {
    for (const y of [1.72, 2.08]) {
      kit.box(mats.oak, [x1 - x0, 0.032, 0.24], [(x0 + x1) / 2, y, back + 0.13], { r: 0.006, cast: true })
      for (const x of [x0 + 0.12, x1 - 0.12]) kit.box(mats.brassAccent, [0.016, 0.42, 0.016], [x, y - 0.06, back + 0.02])
    }
    const slots = Math.floor((x1 - x0 - 0.1) / 0.15)
    for (let i = 0; i < slots; i += 1) {
      const x = x0 + 0.1 + i * 0.15
      const kind = (i * 5 + run * 3) % 7
      const low = 1.737
      const high = 2.097
      if (kind < 2) {
        for (let p = 0; p < 5; p += 1) kit.cyl(p % 2 ? '#e9e5dc' : '#d4dfd8', 0.062, 0.045, 0.011, [x, low + 0.007 + p * 0.013, back + 0.14], { seg: 14 })
      } else if (kind < 4) {
        kit.cyl('#d8c39c', 0.04, 0.04, 0.11, [x, low + 0.056, back + 0.14], { seg: 12 })
        kit.cyl(mats.oakDark, 0.043, 0.043, 0.02, [x, low + 0.122, back + 0.14], { seg: 12 })
      } else {
        kit.lathe('#eee9df', [[0, 0], [0.026, 0], [0.036, 0.02], [0.038, 0.075], [0.033, 0.075], [0.03, 0.02], [0, 0.015]], [x, low, back + 0.14], { seg: 12 })
      }
      if (i % 3 === 0) {
        kit.lathe(i % 2 ? '#2e6f58' : '#7a3b2a', [[0, 0], [0.03, 0], [0.032, 0.13], [0.012, 0.17], [0.012, 0.215], [0, 0.215]], [x, high, back + 0.13], { seg: 12 })
      } else if (i % 3 === 1) {
        kit.lathe(mats.ceramicWhite, [[0, 0], [0.04, 0], [0.055, 0.07], [0.047, 0.07], [0, 0.06]], [x, high, back + 0.13], { seg: 12 })
        for (let l = 0; l < 10; l += 1) kit.leaf(l % 2 ? '#4f8f5f' : '#3c7a4e', 0.11, 0.09, [x, high + 0.06, back + 0.14], 0.9 - l * 0.13, l * 2.4)
      } else {
        for (let g = 0; g < 2; g += 1) kit.cyl(cafe.clearGlass, 0.03, 0.026, 0.12, [x - 0.03 + g * 0.065, high + 0.06, back + 0.13], { seg: 12 })
      }
    }
  })

  // Things in daily use on the counter
  const kettleX = baseLeft + 0.35
  kit.lathe(cafe.steel, [[0, 0], [0.085, 0], [0.088, 0.03], [0.065, 0.17], [0.03, 0.2], [0, 0.205]], [kettleX, top, cz - 0.08], { seg: 18, cast: true })
  kit.tube('#23272d', [[kettleX - 0.075, top + 0.05, cz - 0.08], [kettleX - 0.135, top + 0.12, cz - 0.08], [kettleX - 0.05, top + 0.185, cz - 0.08]], 0.011)
  kit.tube(cafe.steel, [[kettleX + 0.07, top + 0.08, cz - 0.08], [kettleX + 0.125, top + 0.17, cz - 0.08]], 0.011)
  kit.box('#c9b9a0', [0.28, 0.19, 0.17], [kettleX + 0.42, top + 0.1, cz - 0.1], { r: 0.035, cast: true })
  for (const dz of [-0.035, 0.035]) kit.box('#1a1d21', [0.2, 0.004, 0.024], [kettleX + 0.42, top + 0.196, cz - 0.1 + dz])
  kit.box(mats.walnut, [0.13, 0.2, 0.09], [hobX + 0.56, top + 0.1, cz - 0.16], { r: 0.012, rot: [-0.2, 0, 0], cast: true })
  for (let i = 0; i < 4; i += 1) kit.box('#15181c', [0.016, 0.085, 0.022], [hobX + 0.515 + i * 0.03, top + 0.235, cz - 0.21], { rot: [-0.2, 0, 0] })
  kit.box(mats.oakDark, [0.42, 0.022, 0.27], [hobX + 1.08, top + 0.012, cz + 0.05], { r: 0.008 })
  for (let i = 0; i < 4; i += 1) kit.ball(['#d9432f', '#e8622f', '#d9432f', '#7da63d'][i]!, 0.036, [hobX + 0.97 + i * 0.068, top + 0.056, cz + 0.02 + (i % 2) * 0.06], { seg: 10 })
  kit.lathe(mats.walnut, [[0, 0], [0.06, 0.004], [0.145, 0.07], [0.138, 0.072], [0.055, 0.016], [0, 0.014]], [hobX + 1.62, top, cz], { seg: 20 })
  const fruit = ['#f2a93b', '#f2a93b', '#c23b2e', '#e8d04a', '#7da63d', '#f2a93b']
  fruit.forEach((color, i) => kit.ball(color, 0.04, [hobX + 1.62 + Math.cos(i * 1.1) * 0.062, top + 0.066 + (i === 5 ? 0.05 : 0), cz + Math.sin(i * 1.1) * 0.062], { seg: 10 }))
  return kit.build('cafe_kitchen')
}

/** Waterfall marble bar with an espresso station, pastry case, and till. */
export function buildCafeBarIsland(mats: PaletteMaterials, cafe: CafeMaterials): THREE.Group {
  const kit = new Kit()
  const { x, z, width: w, depth: d } = CAFE_ISLAND
  const h = 1.06
  kit.at(x, 0, z, 0, () => {
    kit.box(cafe.marble, [w, 0.055, d], [0, h - 0.028, 0], { r: 0.008, cast: true })
    for (const side of [-1, 1]) kit.box(cafe.marble, [0.055, h - 0.05, d], [side * (w / 2 - 0.028), (h - 0.05) / 2, 0], { r: 0.008, cast: true })
    kit.box('#1a3c32', [w - 0.12, h - 0.16, d - 0.34], [0, (h - 0.16) / 2 + 0.1, -0.08], { cast: true })
    kit.box('#15181c', [w - 0.14, 0.1, d - 0.4], [0, 0.05, -0.08])
    // Fluted walnut front with brass rails
    const flutes = Math.floor((w - 0.14) / 0.075)
    for (let i = 0; i < flutes; i += 1) {
      kit.cyl(mats.walnut, 0.034, 0.034, h - 0.2, [-w / 2 + 0.1 + i * 0.075, (h - 0.2) / 2 + 0.12, d / 2 - 0.25], { seg: 8 })
    }
    kit.box(mats.brassAccent, [w - 0.12, 0.018, 0.02], [0, 0.115, d / 2 - 0.212])
    kit.cyl(mats.brassAccent, 0.02, 0.02, w - 0.2, [0, 0.24, d / 2 - 0.07], { rot: [0, 0, Math.PI / 2], seg: 10 })
    for (let i = 0; i < 4; i += 1) kit.box(mats.brassAccent, [0.02, 0.02, 0.16], [-w / 2 + 0.35 + i * ((w - 0.7) / 3), 0.24, d / 2 - 0.15])
    // Barista side
    drawBaristaDoors(kit, mats, w, d)

    drawEspressoMachine(kit, mats, cafe, -1.45, h, -0.1)
    drawGrinder(kit, mats, cafe, -0.92, h, -0.16)
    drawPastryCase(kit, mats, cafe, 0.55, h, -0.08)
    drawTill(kit, mats, cafe, 1.5, h, -0.1)

    // Cups stacked for service, a tip jar, and a flower vase
    for (let i = 0; i < 5; i += 1) {
      for (let level = 0; level < 3 - (i % 2); level += 1) {
        kit.lathe('#f4f1ea', [[0.018, 0], [0.03, 0.012], [0.036, 0.05], [0.032, 0.05], [0.026, 0.014], [0, 0.012]], [-0.62 + i * 0.085, h + level * 0.034, -0.27], { seg: 12 })
      }
    }
    kit.cyl(cafe.clearGlass, 0.05, 0.045, 0.13, [1.92, h + 0.065, 0.1], { seg: 16 })
    kit.lathe('#d7e3dd', [[0, 0], [0.035, 0], [0.05, 0.05], [0.026, 0.12], [0.032, 0.15], [0.026, 0.15], [0, 0.03]], [2.15, h, -0.16], { seg: 16 })
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4
      const tip: [number, number, number] = [2.15 + Math.cos(a) * 0.075, h + 0.3 + (i % 3) * 0.035, -0.16 + Math.sin(a) * 0.075]
      kit.tube('#4d8a57', [[2.15, h + 0.13, -0.16], tip], 0.003)
      kit.ball(['#f3b6a5', '#fbe7d8', '#d9674f'][i % 3]!, 0.026, tip, { seg: 8, scale: [1, 0.75, 1] })
    }
  })
  return kit.build('cafe_bar_island')
}

function drawBaristaDoors(kit: Kit, mats: PaletteMaterials, w: number, d: number): void {
  const doors = 8
  const step = (w - 0.16) / doors
  for (let i = 0; i < doors; i += 1) {
    const x = -w / 2 + 0.08 + step * (i + 0.5)
    kit.box('#23493d', [step - 0.012, 0.82, 0.018], [x, 0.54, -d / 2 + 0.085], { r: 0.005 })
    kit.box(mats.brassAccent, [0.14, 0.012, 0.016], [x, 0.88, -d / 2 + 0.07])
  }
}

function drawEspressoMachine(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, x: number, y: number, z: number): void {
  kit.box(cafe.steel, [0.78, 0.07, 0.48], [x, y + 0.075, z], { r: 0.015, cast: true })
  for (const dx of [-0.34, 0.34]) for (const dz of [-0.2, 0.2]) kit.cyl(mats.charcoal, 0.018, 0.022, 0.045, [x + dx, y + 0.022, z + dz], { seg: 8 })
  kit.box('#1a3c32', [0.76, 0.2, 0.2], [x, y + 0.2, z + 0.13], { r: 0.02, cast: true })
  kit.box('#1a3c32', [0.8, 0.17, 0.48], [x, y + 0.385, z], { r: 0.035, cast: true })
  kit.box(mats.brassAccent, [0.805, 0.014, 0.484], [x, y + 0.31, z])
  kit.box(cafe.steel, [0.72, 0.012, 0.42], [x, y + 0.476, z])
  // Brass gallery rail with warming cups
  for (const dz of [-0.2, 0.2]) kit.cyl(mats.brassAccent, 0.006, 0.006, 0.72, [x, y + 0.53, z + dz], { rot: [0, 0, Math.PI / 2], seg: 6 })
  for (const dx of [-0.35, 0, 0.35]) for (const dz of [-0.2, 0.2]) kit.cyl(mats.brassAccent, 0.005, 0.005, 0.055, [x + dx, y + 0.505, z + dz], { seg: 6 })
  for (let i = 0; i < 12; i += 1) kit.cyl('#f4f1ea', 0.034, 0.026, 0.05, [x - 0.28 + (i % 6) * 0.112, y + 0.508, z - 0.08 + Math.floor(i / 6) * 0.16], { seg: 12 })
  // Two brewing groups with portafilters over the drip tray (barista side)
  kit.box('#2a2f36', [0.66, 0.012, 0.2], [x, y + 0.116, z - 0.12])
  for (const dx of [-0.19, 0.19]) {
    kit.cyl(cafe.steel, 0.045, 0.045, 0.07, [x + dx, y + 0.28, z - 0.12])
    kit.cyl(cafe.steel, 0.04, 0.032, 0.03, [x + dx, y + 0.232, z - 0.12])
    kit.cyl(mats.walnut, 0.012, 0.016, 0.14, [x + dx, y + 0.232, z - 0.23], { rot: [Math.PI / 2 - 0.12, 0, 0], seg: 8 })
    kit.cyl('#f4f1ea', 0.03, 0.022, 0.048, [x + dx, y + 0.147, z - 0.12], { seg: 12 })
    kit.cyl('#f7f7f2', 0.026, 0.026, 0.006, [x + dx * 0.4, y + 0.4, z - 0.242], { rot: [Math.PI / 2, 0, 0], seg: 14 })
  }
  for (const side of [-1, 1]) {
    kit.tube(cafe.steel, [[x + side * 0.35, y + 0.31, z - 0.18], [x + side * 0.38, y + 0.23, z - 0.23], [x + side * 0.36, y + 0.13, z - 0.2]], 0.006)
    kit.cyl(mats.walnut, 0.018, 0.018, 0.035, [x + side * 0.35, y + 0.4, z - 0.25], { rot: [Math.PI / 2, 0, 0], seg: 10 })
  }
  // Brass badge towards the guests
  kit.box(mats.brassAccent, [0.24, 0.05, 0.008], [x, y + 0.39, z + 0.243], { r: 0.003 })
}

function drawGrinder(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, x: number, y: number, z: number): void {
  kit.box(mats.charcoal, [0.17, 0.05, 0.24], [x, y + 0.025, z], { r: 0.012 })
  kit.box(mats.charcoal, [0.13, 0.26, 0.13], [x, y + 0.17, z + 0.03], { r: 0.03, cast: true })
  kit.cyl(cafe.clearGlass, 0.09, 0.05, 0.18, [x, y + 0.39, z + 0.02], { seg: 16 })
  kit.cyl('#4a2c18', 0.075, 0.048, 0.11, [x, y + 0.36, z + 0.02], { seg: 14 })
  kit.cyl(mats.charcoal, 0.094, 0.094, 0.016, [x, y + 0.488, z + 0.02], { seg: 16 })
}

function drawPastryCase(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, x: number, y: number, z: number): void {
  const w = 1.1
  kit.box(mats.brassAccent, [w + 0.03, 0.03, 0.47], [x, y + 0.015, z], { r: 0.006 })
  kit.box(mats.brassAccent, [w + 0.03, 0.02, 0.47], [x, y + 0.45, z], { r: 0.006 })
  kit.box(cafe.bulb, [w - 0.06, 0.008, 0.03], [x, y + 0.436, z + 0.16])
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) kit.box(mats.brassAccent, [0.014, 0.42, 0.014], [x + dx * (w / 2), y + 0.24, z + dz * 0.22])
  kit.box(cafe.clearGlass, [w, 0.4, 0.42], [x, y + 0.24, z])
  kit.box(cafe.clearGlass, [w - 0.04, 0.008, 0.36], [x, y + 0.235, z])
  // Lower shelf: croissants and cake; upper shelf: muffins and macarons
  for (let i = 0; i < 6; i += 1) {
    const px = x - 0.44 + i * 0.1
    for (const dz of [-0.09, 0.09]) {
      kit.ball('#c9843c', 0.034, [px, y + 0.056, z + dz], { scale: [0.8, 0.75, 1.25], seg: 10 })
      for (const s of [-1, 1]) kit.ball('#b87430', 0.02, [px + 0.012, y + 0.05, z + dz + s * 0.042], { scale: [0.9, 0.8, 1], seg: 8 })
    }
  }
  kit.cyl('#f4f1ea', 0.13, 0.11, 0.014, [x + 0.34, y + 0.04, z], { seg: 20 })
  kit.cyl('#5a3322', 0.1, 0.1, 0.09, [x + 0.34, y + 0.092, z], { seg: 20 })
  kit.cyl('#f6e6d2', 0.103, 0.103, 0.014, [x + 0.34, y + 0.142, z], { seg: 20 })
  for (let i = 0; i < 6; i += 1) kit.ball('#c3272b', 0.013, [x + 0.34 + Math.cos(i * 1.047) * 0.075, y + 0.158, z + Math.sin(i * 1.047) * 0.075], { seg: 8 })
  for (let i = 0; i < 8; i += 1) {
    const px = x - 0.44 + i * 0.125
    kit.cyl('#8a4f2b', 0.03, 0.022, 0.035, [px, y + 0.258, z - 0.09], { seg: 10 })
    kit.ball(['#6b3a20', '#d99a5b', '#7a3b46'][i % 3]!, 0.034, [px, y + 0.284, z - 0.09], { scale: [1, 0.7, 1], seg: 10 })
    kit.cyl(['#e9a6b4', '#b7d3a8', '#f0d58a', '#c5b0dc'][i % 4]!, 0.026, 0.026, 0.026, [px, y + 0.254, z + 0.09], { seg: 12 })
  }
}

function drawTill(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, x: number, y: number, z: number): void {
  kit.box(mats.walnut, [0.2, 0.03, 0.16], [x, y + 0.015, z], { r: 0.008 })
  kit.box(mats.charcoal, [0.03, 0.14, 0.03], [x, y + 0.09, z + 0.03])
  kit.box(mats.charcoal, [0.3, 0.2, 0.014], [x, y + 0.21, z], { r: 0.006, rot: [0.35, 0, 0], cast: true })
  kit.box('#dcefe6', [0.27, 0.17, 0.004], [x, y + 0.213, z - 0.009], { rot: [0.35, 0, 0] })
  kit.box(cafe.blackGlass, [0.08, 0.02, 0.15], [x + 0.26, y + 0.012, z + 0.1], { r: 0.006 })
}

/** Bar stools, dining chairs, tables, banquette, pendant lights, and the menu board. */
export function buildCafeSeating(mats: PaletteMaterials, cafe: CafeMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'cafe_seating'

  const stool = new Kit()
  stool.cyl(mats.brassAccent, 0.2, 0.21, 0.018, [0, 0.009, 0], { seg: 24 })
  stool.cyl(mats.brassAccent, 0.024, 0.024, 0.68, [0, 0.35, 0], { seg: 10, cast: true })
  stool.ring(mats.brassAccent, 0.15, 0.01, [0, 0.27, 0])
  for (const turn of [0, Math.PI / 2]) stool.box(mats.brassAccent, [0.3, 0.012, 0.012], [0, 0.27, 0], { rot: [0, turn, 0] })
  stool.cyl(cafe.velvet, 0.19, 0.175, 0.075, [0, 0.72, 0], { seg: 22, cast: true })
  stool.ball(cafe.velvet, 0.188, [0, 0.757, 0], { scale: [1, 0.16, 1], seg: 20 })
  stool.ring(mats.brassAccent, 0.186, 0.007, [0, 0.688, 0], { seg: 24 })
  stool.shell(cafe.velvet, 0.2, 0.18, 0.035, 2.5, [0, 0.79, 0], { cast: true })
  const stools: Placement[] = [-1.8, -0.9, 0, 0.9, 1.8].map((dx) => ({
    x: CAFE_ISLAND.x + dx,
    z: CAFE_ISLAND.z + 0.72,
    rotationY: Math.PI,
  }))
  group.add(stool.buildInstanced('cafe_stools', stools))

  const chair = new Kit()
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      chair.cyl(mats.brassAccent, 0.013, 0.009, 0.42, [sx * 0.185, 0.21, sz * 0.175], { seg: 8, rot: [sz * -0.09, 0, sx * 0.09], cast: true })
    }
  }
  chair.box(cafe.velvetBlush, [0.47, 0.09, 0.46], [0, 0.45, 0.01], { r: 0.04, cast: true })
  chair.shell(cafe.velvetBlush, 0.265, 0.34, 0.05, 3.3, [0, 0.47, 0.02], { cast: true, seg: 14 })
  const chairs: Placement[] = CAFE_TABLES.flatMap(({ x, z }, t) =>
    [0, 1, 2].map((i) => {
      const angle = t * 0.5 + 0.4 + (i * Math.PI * 2) / 3
      return { x: x + Math.sin(angle) * 0.68, z: z + Math.cos(angle) * 0.68, rotationY: angle + Math.PI }
    }),
  )
  for (const { x, z } of CAFE_BANQUETTE_TABLES) chairs.push({ x, z: z - 0.62, rotationY: 0 })
  group.add(chair.buildInstanced('cafe_chairs', chairs))

  const kit = new Kit()
  CAFE_TABLES.forEach(({ x, z }, i) => drawBistroTable(kit, mats, cafe, x, z, 0.47, i))
  CAFE_BANQUETTE_TABLES.forEach(({ x, z }, i) => drawBistroTable(kit, mats, cafe, x, z, 0.36, i + 2))

  // Channel-tufted banquette along the south glass
  const { x: bx, z: bz, width: bw, depth: bd } = CAFE_BANQUETTE
  kit.box(mats.walnut, [bw, 0.26, bd - 0.06], [bx, 0.15, bz + 0.02], { cast: true })
  kit.box(mats.brassAccent, [bw + 0.01, 0.018, bd - 0.05], [bx, 0.285, bz + 0.02])
  const cushions = 4
  for (let i = 0; i < cushions; i += 1) {
    kit.box(cafe.velvet, [bw / cushions - 0.01, 0.16, bd - 0.1], [bx - bw / 2 + (i + 0.5) * (bw / cushions), 0.375, bz - 0.02], { r: 0.045, cast: true })
  }
  const channels = 40
  for (let i = 0; i < channels; i += 1) {
    kit.box(cafe.velvet, [bw / channels - 0.003, 0.52, 0.12], [bx - bw / 2 + (i + 0.5) * (bw / channels), 0.72, bz + bd / 2 - 0.08], { r: 0.045 })
  }
  kit.box(mats.walnut, [bw + 0.02, 0.98, 0.03], [bx, 0.5, bz + bd / 2], { cast: true })
  ;[-2.6, -1.1, 0.5, 2.5].forEach((dx, i) =>
    kit.box(['#d9a441', '#efe6d6', '#b9745c', '#efe6d6'][i]!, [0.38, 0.36, 0.12], [bx + dx, 0.62, bz + 0.12], { r: 0.055, rot: [0.22, (i - 1.5) * 0.12, 0] }),
  )

  // Pendant lights on brass rods from the ceiling beams
  const beam = (x: number, z: number, length: number) => {
    kit.box(mats.charcoal, [length, 0.05, 0.05], [x, 3.12, z])
  }
  const roomCentre = (CAFE_ROOM.minX + CAFE_ROOM.maxX) / 2
  const roomWidth = CAFE_ROOM.maxX - CAFE_ROOM.minX
  for (const z of [CAFE_ISLAND.z, CAFE_TABLES[0]!.z, CAFE_BANQUETTE_TABLES[0]!.z]) beam(roomCentre, z, roomWidth)
  const pendant = (x: number, z: number, y: number, dome: boolean) => {
    kit.cyl(mats.brassAccent, 0.006, 0.006, 3.1 - y - 0.12, [x, (3.1 + y + 0.12) / 2, z], { seg: 6 })
    if (dome) {
      kit.lathe('#1a3c32', [[0.2, 0], [0.185, 0.06], [0.12, 0.13], [0.03, 0.165], [0, 0.17]], [x, y, z], { seg: 22 })
      kit.lathe(mats.brassAccent, [[0.182, 0.002], [0.165, 0.055], [0.1, 0.118], [0, 0.13]], [x, y, z], { seg: 22, scale: [1, 1, 1] })
      kit.ring(mats.brassAccent, 0.199, 0.005, [x, y, z], { seg: 24 })
      kit.ball(cafe.bulb, 0.055, [x, y + 0.03, z], { seg: 12 })
    } else {
      kit.ball(cafe.bulb, 0.115, [x, y + 0.02, z], { seg: 18 })
      kit.cyl(mats.brassAccent, 0.03, 0.045, 0.06, [x, y + 0.14, z], { seg: 14 })
    }
  }
  for (const dx of [-1.6, 0, 1.6]) pendant(CAFE_ISLAND.x + dx, CAFE_ISLAND.z, 2.12, true)
  for (const { x, z } of CAFE_TABLES) pendant(x, z, 2.0, false)
  for (const { x, z } of CAFE_BANQUETTE_TABLES) pendant(x, z, 1.95, false)

  // Menu on an easel beside the door
  kit.at(8.75, 0, 3.6, 0.5, () => {
    for (const side of [-1, 1]) kit.box(mats.walnut, [0.035, 1.55, 0.035], [side * 0.42, 0.76, 0], { rot: [-0.1, 0, side * -0.05], cast: true })
    kit.box(mats.walnut, [0.035, 1.45, 0.035], [0, 0.7, -0.26], { rot: [0.22, 0, 0] })
    kit.box(mats.walnut, [1.02, 0.67, 0.03], [0, 1.1, 0.0], { r: 0.008, rot: [-0.1, 0, 0], cast: true })
  })
  group.add(kit.build('cafe_furniture'))

  const menu = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.59),
    new THREE.MeshStandardMaterial({ map: cafeMenuTexture(), roughness: 0.6 }),
  )
  menu.position.set(8.75 + Math.sin(0.5) * 0.019, 1.1, 3.6 + Math.cos(0.5) * 0.019)
  menu.rotation.set(-0.1, 0.5, 0, 'YXZ')
  group.add(menu)
  return group
}

function drawBistroTable(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials, x: number, z: number, r: number, variant: number): void {
  const y = 0.745
  kit.cyl(variant % 2 ? cafe.marble : cafe.marbleGreen, r, r, 0.024, [x, y - 0.012, z], { seg: 32, cast: true })
  kit.ring(mats.brassAccent, r, 0.011, [x, y - 0.013, z], { seg: 32 })
  kit.lathe(mats.brassAccent, [[0.24, 0], [0.235, 0.014], [0.05, 0.03], [0.026, 0.07], [0.026, 0.62], [0.08, 0.71], [0, 0.715]], [x, 0, z], { seg: 22, cast: true })
  // Coffee for two, a croissant plate, and a bud vase
  for (const side of [-1, 1]) {
    const cx = x + side * r * 0.52
    const cz = z + side * r * 0.22
    kit.lathe('#f4f1ea', [[0, 0], [0.03, 0.002], [0.066, 0.011], [0.064, 0.014], [0, 0.007]], [cx, y, cz], { seg: 16 })
    kit.lathe('#f4f1ea', [[0, 0], [0.018, 0], [0.034, 0.02], [0.037, 0.048], [0.033, 0.048], [0.03, 0.04], [0, 0.04]], [cx, y + 0.008, cz], { seg: 14 })
    kit.cyl('#7a4a28', 0.031, 0.031, 0.002, [cx, y + 0.049, cz], { seg: 12 })
    kit.ring('#f4f1ea', 0.017, 0.004, [cx + 0.043, y + 0.034, cz], { rot: [Math.PI / 2, 0, 0], seg: 10 })
  }
  if (variant % 2 === 0) {
    kit.cyl('#f4f1ea', 0.08, 0.05, 0.012, [x + 0.05, y + 0.006, z - r * 0.55], { seg: 18 })
    kit.ball('#c9843c', 0.04, [x + 0.05, y + 0.033, z - r * 0.55], { scale: [1.35, 0.7, 0.8], seg: 10 })
  }
  kit.lathe(mats.ceramicWhite, [[0, 0], [0.026, 0], [0.034, 0.03], [0.014, 0.085], [0.018, 0.1], [0, 0.02]], [x - 0.02, y, z], { seg: 12 })
  for (let i = 0; i < 5; i += 1) {
    const a = i * 2.5
    const tip: [number, number, number] = [x - 0.02 + Math.cos(a) * 0.035, y + 0.17 + (i % 2) * 0.03, z + Math.sin(a) * 0.035]
    kit.tube('#4d8a57', [[x - 0.02, y + 0.08, z], tip], 0.0025)
    kit.ball(['#f3b6a5', '#fbe7d8', '#e0a53a'][i % 3]!, 0.016, tip, { seg: 8 })
  }
}
