import * as THREE from 'three'
import {
  MARKET_BACK_UNIT,
  MARKET_BASKETS,
  MARKET_COUNTER,
  MARKET_FREEZER,
  MARKET_FRIDGES,
  MARKET_GONDOLA,
  MARKET_TILL_X,
  MARKET_WALL_SHELF,
  MINIMARKET,
} from '../data/upperFloor'
import type { CafeMaterials } from './cafe'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'
import { drawSignPlate } from './wallDecor'

const PACKS = ['#d9432f', '#e8c23a', '#2d7dd2', '#f4f1ea', '#3f9b63', '#8b5a3c', '#e2742f', '#7d3fa0', '#e889ad', '#22a6a6'] as const
const RED = '#c2382b'

/** Goods standing on a shelf that runs along local x; the customer looks from +z. */
function drawGoods(kit: Kit, x0: number, x1: number, y: number, z: number, height: number, seed: number): void {
  let x = x0
  let i = seed
  while (x < x1 - 0.06) {
    const kind = (i * 5 + seed) % 4
    const color = PACKS[(i * 3 + seed) % PACKS.length]!
    const label = PACKS[(i * 3 + seed + 4) % PACKS.length]!
    const w = [0.15, 0.09, 0.12, 0.085][kind]!
    const facings = Math.min(kind === 1 || kind === 3 ? 3 : 2, Math.floor((x1 - x) / w))
    if (facings < 1) break
    for (let f = 0; f < facings; f += 1) {
      const px = x + w * (f + 0.5)
      if (kind === 0) {
        // Pillow packs of crisps
        kit.box(color, [w - 0.012, height * 0.85, 0.07], [px, y + height * 0.43, z], { r: 0.022 })
        kit.box(label, [w * 0.6, height * 0.3, 0.004], [px, y + height * 0.45, z + 0.036])
      } else if (kind === 1) {
        kit.cyl(color, 0.036, 0.036, height * 0.62, [px, y + height * 0.31, z + 0.01], { seg: 10 })
        kit.cyl('#d5dade', 0.03, 0.03, 0.006, [px, y + height * 0.63, z + 0.01], { seg: 10 })
        kit.cyl(label, 0.0368, 0.0368, height * 0.24, [px, y + height * 0.3, z + 0.01], { seg: 10 })
      } else if (kind === 2) {
        kit.box(color, [w - 0.01, height * 0.72, 0.09], [px, y + height * 0.36, z])
        kit.box(label, [w * 0.62, height * 0.26, 0.004], [px, y + height * 0.42, z + 0.046])
      } else {
        kit.lathe(color, [[0, 0], [0.032, 0], [0.034, height * 0.55], [0.013, height * 0.74], [0.013, height * 0.86], [0, height * 0.86]], [px, y, z + 0.01], { seg: 10 })
      }
    }
    x += w * facings + 0.012
    i += 1
  }
}

/** Price strip along the front edge of a shelf. */
function drawPriceStrip(kit: Kit, x0: number, x1: number, y: number, z: number): void {
  kit.box('#ffffff', [x1 - x0, 0.034, 0.008], [(x0 + x1) / 2, y, z])
  const tags = Math.floor((x1 - x0) / 0.24)
  for (let i = 0; i < tags; i += 1) kit.box(i % 4 === 1 ? '#f6c945' : '#dfe4e6', [0.07, 0.026, 0.004], [x0 + 0.13 + i * 0.24, y, z + 0.005])
}

/** The minimarket beside the lift: fridges, shelves, a freezer, and the counter of the keeper. */
export function buildMinimarket(mats: PaletteMaterials, cafe: CafeMaterials): THREE.Group {
  const kit = new Kit()
  drawFridges(kit, mats, cafe)
  drawGondola(kit, mats)
  drawWallShelf(kit, mats)
  drawFreezer(kit, mats, cafe)
  drawBackUnit(kit, mats)
  drawCounter(kit, mats, cafe)

  // Baskets with a stack of flyers above
  kit.at(MARKET_BASKETS.x, 0, MARKET_BASKETS.z, 0, () => {
    for (let i = 0; i < 6; i += 1) {
      const y = 0.09 + i * 0.075
      for (const side of [-1, 1]) {
        kit.box(RED, [0.018, 0.11, 0.46], [side * 0.165, y, 0], { rot: [0, 0, side * -0.12] })
        kit.box(RED, [0.32, 0.11, 0.018], [0, y, side * 0.225], { rot: [side * 0.12, 0, 0] })
      }
      kit.box('#a52e23', [0.36, 0.016, 0.5], [0, y + 0.056, 0], { r: 0.006, cast: i === 5 })
    }
    kit.box('#7d241b', [0.31, 0.01, 0.43], [0, 0.42, 0])
    kit.tube(mats.charcoal, [[-0.17, 0.52, 0.03], [-0.15, 0.68, 0.03], [0.15, 0.68, 0.03], [0.17, 0.52, 0.03]], 0.01)
  })

  // Shop sign above the glass front towards the corridor, and one towards the lift
  const middle = (12.3 + MINIMARKET.maxX) / 2
  kit.at(middle, 0, MINIMARKET.maxZ + 0.02, 0, () => drawSignPlate(kit, mats, 'MINIMARKET', 0, 2.86, 2.6))
  kit.at(MINIMARKET.minX - 0.02, 0, -6.75, -Math.PI / 2, () => drawSignPlate(kit, mats, 'MINIMARKET', 0, 2.86, 2.2))
  // Red and yellow stripes on the glass at waist height, so nobody walks into it
  for (const [y, color, h] of [[1.02, RED, 0.07], [0.95, '#f6c945', 0.035]] as const) {
    kit.box(color, [MINIMARKET.maxX - 12.4, h, 0.004], [(MINIMARKET.maxX + 12.3) / 2, y, MINIMARKET.maxZ + 0.012])
    kit.box(color, [0.004, h, 3.2], [MINIMARKET.minX - 0.012, y, -6.7])
  }
  return kit.build('minimarket')
}

/** Six glass doors with cold drinks, along the north wall. */
function drawFridges(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const { x, z, width: w, depth: d } = MARKET_FRIDGES
  const doors = 6
  const step = w / doors
  kit.at(x, 0, z, 0, () => {
    kit.box('#20262c', [w, 0.2, d], [0, 0.1, 0], { cast: true })
    kit.box('#eef2f4', [w, 1.9, 0.05], [0, 1.15, -d / 2 + 0.025])
    kit.box('#20262c', [w, 0.32, d], [0, 2.24, 0], { r: 0.012, cast: true })
    kit.box(RED, [w - 0.02, 0.2, 0.012], [0, 2.24, d / 2 + 0.004])
    for (const side of [-1, 1]) kit.box('#20262c', [0.05, 1.9, d], [side * (w / 2 - 0.025), 1.15, 0], { cast: true })
    kit.box(cafe.bulb, [w - 0.14, 0.014, 0.04], [0, 2.07, d / 2 - 0.1])
    for (let i = 0; i < doors; i += 1) {
      const cx = -w / 2 + step * (i + 0.5)
      for (let row = 0; row < 5; row += 1) {
        const y = 0.24 + row * 0.36
        kit.box('#c6ced3', [step - 0.05, 0.014, d - 0.2], [cx, y, -0.03])
        for (let n = 0; n < 8; n += 1) {
          const color = PACKS[(Math.floor(n / 2) * 3 + row * 2 + i * 5) % PACKS.length]!
          const px = cx - step / 2 + 0.075 + n * 0.113
          if ((row + i) % 3 === 0) kit.cyl(color, 0.034, 0.034, 0.13, [px, y + 0.075, 0.18], { seg: 9 })
          else {
            kit.lathe(color, [[0, 0], [0.036, 0], [0.037, 0.15], [0.014, 0.2], [0.014, 0.235], [0, 0.235]], [px, y + 0.007, 0.18], { seg: 9 })
            kit.cyl('#ffffff', 0.016, 0.016, 0.018, [px, y + 0.245, 0.18], { seg: 8 })
          }
        }
        kit.box('#f6c945', [step - 0.1, 0.026, 0.004], [cx, y - 0.005, d / 2 - 0.115])
      }
      for (const side of [-1, 1]) kit.box('#2b333c', [0.035, 1.86, 0.04], [cx + side * (step / 2 - 0.022), 1.14, d / 2 - 0.005])
      for (const y of [0.225, 2.055]) kit.box('#2b333c', [step - 0.05, 0.04, 0.04], [cx, y, d / 2 - 0.005])
      kit.box(cafe.clearGlass, [step - 0.08, 1.8, 0.01], [cx, 1.14, d / 2 - 0.005])
      kit.cyl(mats.metal, 0.012, 0.012, 0.6, [cx + (i % 2 ? -1 : 1) * (step / 2 - 0.07), 1.15, d / 2 + 0.045], { seg: 10 })
    }
  })
}

/** Shelf island stocked on both long sides and at the head. */
function drawGondola(kit: Kit, mats: PaletteMaterials): void {
  const { x, z, width: w, length: l } = MARKET_GONDOLA
  kit.at(x, 0, z, Math.PI / 2, () => {
    kit.box('#4a525b', [l, 0.12, w], [0, 0.06, 0], { cast: true })
    kit.box('#e6e9ea', [l, 1.36, 0.03], [0, 0.76, 0], { cast: true })
    for (const side of [-1, 1]) kit.box('#4a525b', [0.03, 1.4, w - 0.04], [side * (l / 2 - 0.015), 0.76, 0], { cast: true })
    kit.box(RED, [l, 0.05, 0.12], [0, 1.47, 0], { r: 0.012, cast: true })
    for (const turn of [0, Math.PI]) {
      kit.at(0, 0, 0, turn, () => {
        ;[0.14, 0.5, 0.83, 1.13].forEach((y, row) => {
          const depth = row === 0 ? 0.27 : 0.23
          kit.box('#f3f5f6', [l - 0.06, 0.02, depth], [0, y, depth / 2 + 0.015], { cast: true })
          drawPriceStrip(kit, -l / 2 + 0.04, l / 2 - 0.04, y + 0.004, depth + 0.02)
          drawGoods(kit, -l / 2 + 0.06, l / 2 - 0.06, y + 0.01, depth - 0.06, [0.27, 0.25, 0.23, 0.22][row]!, row * 5 + (turn ? 3 : 1))
        })
      })
    }
  })
  // Fruit crates at the head, towards the door
  kit.at(x, 0, z + l / 2 - 0.02, 0, () => {
    kit.box(mats.oakDark, [w, 0.03, 0.02], [0, 0.98, 0.012])
    kit.box('#f6c945', [w * 0.8, 0.2, 0.012], [0, 1.18, 0.01], { r: 0.004 })
    kit.box(RED, [w * 0.6, 0.035, 0.004], [0, 1.21, 0.018])
    kit.box(RED, [w * 0.4, 0.025, 0.004], [0, 1.15, 0.018])
  })
}

function drawWallShelf(kit: Kit, mats: PaletteMaterials): void {
  const { x, z, depth: d, length: l } = MARKET_WALL_SHELF
  kit.at(x, 0, z, Math.PI / 2, () => {
    kit.box('#4a525b', [l, 0.12, d], [0, 0.06, 0])
    kit.box('#e6e9ea', [l, 1.94, 0.02], [0, 1.09, -d / 2 + 0.012])
    for (const side of [-1, 1]) kit.box('#4a525b', [0.03, 2.02, d], [side * (l / 2 - 0.015), 1.05, 0], { cast: true })
    kit.box(RED, [l, 0.14, d - 0.02], [0, 2.12, 0], { r: 0.01, cast: true })
    ;[0.14, 0.52, 0.88, 1.24, 1.6].forEach((y, row) => {
      kit.box('#f3f5f6', [l - 0.06, 0.02, d - 0.05], [0, y, 0.01], { cast: true })
      drawPriceStrip(kit, -l / 2 + 0.04, l / 2 - 0.04, y + 0.004, d / 2 - 0.01)
      drawGoods(kit, -l / 2 + 0.06, l / 2 - 0.06, y + 0.01, d / 2 - 0.09, 0.27, row * 7 + 2)
    })
    kit.box(mats.studioLightGlow, [l - 0.2, 0.012, 0.03], [0, 2.045, d / 2 - 0.05])
  })
}

/** Ice cream chest with sliding glass lids. */
function drawFreezer(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const { x, z, width: w, length: l } = MARKET_FREEZER
  kit.box('#f3f7f9', [w, 0.72, l], [x, 0.42, z], { r: 0.03, cast: true })
  kit.box('#20262c', [w - 0.06, 0.07, l - 0.06], [x, 0.035, z])
  kit.box('#2d7dd2', [0.006, 0.34, l - 0.16], [x + w / 2 + 0.002, 0.45, z])
  for (let i = 0; i < 4; i += 1) {
    const cz = z - l / 2 + 0.28 + i * 0.38
    kit.ball(['#f6c945', '#e889ad', '#ffffff', '#8b5a3c'][i]!, 0.075, [x + w / 2 + 0.004, 0.52, cz], { scale: [0.08, 1, 1], seg: 16 })
    kit.add(new THREE.ConeGeometry(0.06, 0.16, 12), '#d8a562', [x + w / 2 + 0.004, 0.41, cz], { rot: [Math.PI, 0, 0], scale: [0.08, 1, 1] })
  }
  kit.box('#cfe3ec', [w - 0.1, 0.02, l - 0.12], [x, 0.7, z])
  for (let i = 0; i < 24; i += 1) kit.box(PACKS[(i * 7) % PACKS.length]!, [0.12, 0.03, 0.17], [x - 0.17 + (i % 4) * 0.115, 0.725 + (i % 3) * 0.012, z - l / 2 + 0.2 + Math.floor(i / 4) * 0.26], { r: 0.01, rot: [0, (i % 5) * 0.2 - 0.4, 0] })
  for (const side of [-1, 1]) kit.box(cafe.clearGlass, [w - 0.06, 0.012, l / 2], [x, 0.8 + side * 0.008, z + (side * l) / 4.2])
  for (const side of [-1, 1]) kit.box(mats.metal, [0.03, 0.045, l], [x + side * (w / 2 - 0.02), 0.795, z])
  for (const side of [-1, 1]) kit.box(mats.metal, [w, 0.045, 0.03], [x, 0.795, z + side * (l / 2 - 0.015)])
}

/** Low unit behind the keeper: cosmetics towards the counter, bread towards the shop. */
function drawBackUnit(kit: Kit, mats: PaletteMaterials): void {
  const { x, z, width: w, depth: d } = MARKET_BACK_UNIT
  kit.at(x, 0, z, 0, () => {
    kit.box(mats.oakDark, [w, 0.1, d], [0, 0.05, 0])
    kit.box(mats.oak, [w, 1.2, 0.025], [0, 0.7, 0], { cast: true })
    for (const side of [-1, 1]) kit.box(mats.oak, [0.03, 1.24, d], [side * (w / 2 - 0.015), 0.68, 0], { cast: true })
    kit.box(mats.oak, [w + 0.02, 0.035, d + 0.02], [0, 1.315, 0], { r: 0.008, cast: true })
    for (const turn of [0, Math.PI]) {
      kit.at(0, 0, 0, turn, () => {
        ;[0.12, 0.52, 0.92].forEach((y, row) => {
          kit.box(mats.oak, [w - 0.06, 0.02, d / 2 - 0.02], [0, y, d / 4])
          drawPriceStrip(kit, -w / 2 + 0.05, w / 2 - 0.05, y + 0.002, d / 2 - 0.006)
          if (turn && row > 0) {
            // Bread and pastries in trays
            for (let i = 0; i < 13; i += 1) kit.ball(['#c98a45', '#e6b06b', '#a86a30'][(i + row) % 3]!, 0.075, [-w / 2 + 0.2 + i * 0.217, y + 0.055, d / 4], { scale: [1.15, 0.7, 0.95], seg: 10 })
          } else drawGoods(kit, -w / 2 + 0.06, w / 2 - 0.06, y + 0.01, d / 4 + 0.02, 0.27, row * 4 + (turn ? 6 : 2))
        })
      })
    }
    for (let i = 0; i < 5; i += 1) kit.box(['#c99a63', '#b98a52'][i % 2]!, [0.36, 0.2, 0.3], [-1.1 + i * 0.55, 1.43, 0], { r: 0.008, cast: true })
  })
}

function drawCounter(kit: Kit, mats: PaletteMaterials, cafe: CafeMaterials): void {
  const { x, z, width: w, depth: d } = MARKET_COUNTER
  kit.at(x, 0, z, 0, () => {
    const front = d / 2
    kit.box(mats.oak, [w - 0.04, 0.84, d - 0.06], [0, 0.45, 0], { r: 0.012, cast: true })
    kit.box(cafe.marble, [w, 0.04, d], [0, 0.9, 0], { r: 0.01, cast: true })
    kit.box(RED, [w - 0.08, 0.12, 0.012], [0, 0.78, front - 0.026])
    kit.box('#f6c945', [w - 0.08, 0.03, 0.014], [0, 0.7, front - 0.026])
    for (let i = 0; i < 17; i += 1) kit.box(mats.oakDark, [0.02, 0.56, 0.012], [-w / 2 + 0.12 + i * 0.157, 0.38, front - 0.026])
    kit.box('#1a1d21', [w - 0.1, 0.07, d - 0.1], [0, 0.035, 0])

    const till = MARKET_TILL_X - x
    // Till with a screen for the keeper and a small one for the customer, card reader, scanner
    kit.box('#22282f', [0.38, 0.09, 0.32], [till + 0.42, 0.965, -0.06], { r: 0.012, cast: true })
    kit.cyl('#22282f', 0.022, 0.022, 0.16, [till + 0.42, 1.08, -0.02], { seg: 10 })
    kit.box('#22282f', [0.36, 0.25, 0.028], [till + 0.42, 1.24, -0.03], { r: 0.01, rot: [0.2, 0, 0], cast: true })
    kit.box('#dff3ea', [0.32, 0.21, 0.003], [till + 0.42, 1.237, -0.046], { rot: [0.2, 0, 0] })
    for (let i = 0; i < 6; i += 1) kit.box(PACKS[i]!, [0.07, 0.05, 0.003], [till + 0.33 + (i % 3) * 0.09, 1.28 - Math.floor(i / 3) * 0.07, -0.047 + Math.floor(i / 3) * 0.013], { rot: [0.2, 0, 0] })
    kit.box('#0b1117', [0.18, 0.07, 0.02], [till + 0.42, 1.12, 0.02], { r: 0.004 })
    kit.box('#67e8f9', [0.13, 0.03, 0.003], [till + 0.42, 1.12, 0.0315])
    kit.box('#2b3138', [0.085, 0.03, 0.16], [till + 0.04, 0.945, 0.17], { r: 0.01, rot: [0.18, 0, 0] })
    kit.box('#38bdf8', [0.06, 0.004, 0.05], [till + 0.04, 0.966, 0.135], { rot: [0.18, 0, 0] })
    kit.box(cafe.blackGlass, [0.24, 0.006, 0.26], [till - 0.02, 0.923, -0.13])
    kit.box('#ef4444', [0.18, 0.002, 0.008], [till - 0.02, 0.927, -0.13])
    // Sweets, lighters, and a jar for coins
    for (const [i, dx] of [0.86, 1.06, 1.26, 1.46].entries()) {
      if (till + dx > w / 2 - 0.1) continue
      kit.box(['#f6c945', '#2d7dd2', '#e889ad', '#3f9b63'][i]!, [0.17, 0.07, 0.14], [till + dx, 0.955, 0.16], { r: 0.006 })
      for (let n = 0; n < 6; n += 1) kit.ball(PACKS[(n * 3 + i) % PACKS.length]!, 0.022, [till + dx - 0.05 + (n % 3) * 0.05, 0.997, 0.13 + Math.floor(n / 3) * 0.055], { seg: 7 })
    }
    kit.lathe(mats.glass, [[0, 0], [0.055, 0], [0.06, 0.08], [0.045, 0.12], [0.05, 0.13]], [till - 0.32, 0.92, 0.14], { seg: 16 })
    for (let n = 0; n < 9; n += 1) kit.cyl(n % 2 ? '#d5dade' : '#d9a21b', 0.014, 0.014, 0.003, [till - 0.32 + Math.cos(n * 2.4) * 0.025, 0.925 + n * 0.005, 0.14 + Math.sin(n * 2.4) * 0.025], { seg: 8 })
    // Rack of paper bags at the keeper's side
    for (let n = 0; n < 5; n += 1) kit.box('#c99a63', [0.24, 0.012, 0.3], [w / 2 - 0.3, 0.927 + n * 0.012, -0.1], { rot: [0, (n % 2) * 0.05, 0] })
  })
}
