import * as THREE from 'three'
import { BINS, SERVER_COOLER, TABLE_TENNIS, TOWER_ACS, VENDING_MACHINE, WATER_DISPENSER } from '../data/officeLayout'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'

/** Split air conditioner on a wall. Back at local z = 0, air blows towards +z. */
export function drawWallAc(kit: Kit, x: number, y: number, z: number, rotationY: number): void {
  kit.at(x, y, z, rotationY, () => {
    kit.box('#f7f8f8', [1.02, 0.3, 0.21], [0, 0, 0.105], { r: 0.045, cast: true })
    kit.box('#e3e7e9', [0.96, 0.004, 0.17], [0, 0.151, 0.1])
    kit.box('#23292f', [0.88, 0.035, 0.05], [0, -0.128, 0.165], { rot: [0.5, 0, 0] })
    kit.box('#f7f8f8', [0.88, 0.012, 0.075], [0, -0.155, 0.2], { r: 0.004, rot: [0.55, 0, 0] })
    kit.box('#d5dade', [0.94, 0.004, 0.003], [0, -0.06, 0.2105])
    kit.box('#38bdf8', [0.05, 0.016, 0.003], [0.38, -0.03, 0.2115])
    kit.box('#22c55e', [0.012, 0.012, 0.003], [0.32, -0.03, 0.2115])
    // Refrigerant pipe cover running up the wall
    kit.box('#eceeef', [0.07, 0.42, 0.05], [0.46, 0.34, 0.028], { r: 0.012 })
  })
}

/** Floor-standing air conditioner, as used in larger open rooms. */
function drawTowerAc(kit: Kit, x: number, z: number, rotationY: number): void {
  kit.at(x, 0, z, rotationY, () => {
    kit.box('#f4f5f5', [0.46, 1.78, 0.34], [0, 0.9, 0], { r: 0.05, cast: true })
    kit.box('#2a3036', [0.36, 0.34, 0.02], [0, 1.5, 0.166], { r: 0.008 })
    for (let i = 0; i < 7; i += 1) kit.box('#dfe3e5', [0.34, 0.012, 0.03], [0, 1.37 + i * 0.044, 0.174], { rot: [0.5, 0, 0] })
    kit.box('#1b2026', [0.17, 0.07, 0.006], [0, 1.2, 0.172], { r: 0.002 })
    kit.box('#67e8f9', [0.06, 0.03, 0.003], [0, 1.2, 0.1765])
    for (let i = 0; i < 9; i += 1) kit.box('#cfd5d8', [0.34, 0.01, 0.006], [0, 0.22 + i * 0.045, 0.171])
    kit.box('#30363c', [0.4, 0.03, 0.3], [0, 0.015, 0])
  })
}

export function drawBin(kit: Kit, x: number, z: number, color: string): void {
  kit.cyl(color, 0.15, 0.12, 0.38, [x, 0.19, z], { seg: 18, cast: true })
  kit.cyl('#15181c', 0.14, 0.14, 0.004, [x, 0.381, z], { seg: 18 })
  kit.ring('#d5dade', 0.15, 0.008, [x, 0.38, z], { seg: 18 })
}

export function drawExtinguisher(kit: Kit, x: number, y: number, z: number, rotationY: number): void {
  kit.at(x, y, z, rotationY, () => {
    kit.cyl('#c81e1e', 0.075, 0.075, 0.4, [0, 0.2, 0.09], { seg: 16, cast: true })
    kit.ball('#c81e1e', 0.075, [0, 0.4, 0.09], { scale: [1, 0.6, 1] })
    kit.cyl('#15181c', 0.018, 0.022, 0.07, [0, 0.47, 0.09], { seg: 8 })
    kit.box('#15181c', [0.03, 0.02, 0.12], [0, 0.51, 0.12], { r: 0.006 })
    kit.tube('#15181c', [[0.02, 0.47, 0.1], [0.1, 0.4, 0.12], [0.085, 0.18, 0.12]], 0.01)
    kit.box('#ffffff', [0.08, 0.11, 0.003], [0, 0.24, 0.166])
  })
}

function drawVendingMachine(kit: Kit, mats: PaletteMaterials): void {
  kit.at(VENDING_MACHINE.x, 0, VENDING_MACHINE.z, 0, () => {
    kit.box('#175940', [0.92, 1.92, 0.74], [0, 0.98, 0], { r: 0.025, cast: true })
    kit.box('#0f1614', [0.62, 1.32, 0.02], [-0.11, 1.18, 0.365], { r: 0.008 })
    kit.box(mats.studioLightGlow, [0.58, 0.02, 0.012], [-0.11, 1.81, 0.378])
    const drinks = ['#d9432f', '#e8c23a', '#2d7dd2', '#f4f1ea', '#3f9b63', '#8b5a3c', '#e2742f']
    for (let row = 0; row < 5; row += 1) {
      const y = 0.6 + row * 0.24
      kit.box('#cfd6d3', [0.58, 0.012, 0.05], [-0.11, y, 0.39])
      for (let i = 0; i < 7; i += 1) {
        const color = drinks[(i + row * 3) % drinks.length]!
        const px = -0.35 + i * 0.08
        if (row % 2) kit.cyl(color, 0.028, 0.028, 0.12, [px, y + 0.066, 0.395], { seg: 10 })
        else kit.lathe(color, [[0, 0], [0.026, 0], [0.027, 0.1], [0.011, 0.14], [0.011, 0.165], [0, 0.165]], [px, y + 0.006, 0.395], { seg: 10 })
      }
    }
    kit.box('#0f1614', [0.18, 0.42, 0.012], [0.33, 1.3, 0.372], { r: 0.006 })
    kit.box('#67e8f9', [0.13, 0.06, 0.004], [0.33, 1.44, 0.38])
    for (let i = 0; i < 9; i += 1) kit.box('#dfe5e2', [0.03, 0.025, 0.006], [0.29 + (i % 3) * 0.042, 1.34 - Math.floor(i / 3) * 0.04, 0.38])
    kit.box('#0b0f0e', [0.6, 0.16, 0.014], [-0.11, 0.3, 0.37], { r: 0.005 })
    kit.box('#e7c987', [0.9, 0.025, 0.012], [0, 0.46, 0.372])
  })
}

function drawWaterDispenser(kit: Kit, mats: PaletteMaterials): void {
  kit.at(WATER_DISPENSER.x, 0, WATER_DISPENSER.z, 0, () => {
    kit.box('#f7f8f8', [0.34, 0.98, 0.34], [0, 0.5, 0], { r: 0.025, cast: true })
    kit.box('#d7dcde', [0.28, 0.24, 0.02], [0, 0.78, 0.165], { r: 0.006 })
    for (const [dx, color] of [[-0.07, '#dc2626'], [0.07, '#2563eb']] as const) {
      kit.cyl(color, 0.016, 0.016, 0.03, [dx, 0.85, 0.185], { seg: 10 })
      kit.cyl('#f7f8f8', 0.011, 0.011, 0.045, [dx, 0.82, 0.19], { seg: 8 })
    }
    kit.box('#9aa3a8', [0.24, 0.012, 0.07], [0, 0.67, 0.195])
    kit.lathe(mats.waterBlue, [[0.05, 0], [0.055, 0.04], [0.135, 0.09], [0.135, 0.36], [0.12, 0.4], [0, 0.405]], [0, 0.985, 0], { seg: 22, cast: true })
    for (const y of [1.14, 1.26]) kit.ring(mats.waterBlue, 0.136, 0.006, [0, y, 0], { seg: 22 })
    kit.cyl('#f4f1ea', 0.034, 0.026, 0.22, [0.21, 0.78, 0.04], { seg: 12 })
  })
}

function drawTableTennis(kit: Kit): void {
  const { x, z, width: w, depth: d } = TABLE_TENNIS
  const y = 0.76
  kit.at(x, 0, z, 0, () => {
    kit.box('#1f5f8b', [w, 0.03, d], [0, y - 0.015, 0], { cast: true })
    for (const side of [-1, 1]) {
      kit.box('#ffffff', [w, 0.002, 0.02], [0, y + 0.001, side * (d / 2 - 0.01)])
      kit.box('#ffffff', [0.02, 0.002, d], [side * (w / 2 - 0.01), y + 0.001, 0])
      for (const lx of [0.45, 1.1]) {
        kit.box('#22282f', [0.05, y - 0.05, 0.05], [side * lx, (y - 0.05) / 2, d / 2 - 0.2], { cast: true })
        kit.box('#22282f', [0.05, y - 0.05, 0.05], [side * lx, (y - 0.05) / 2, -d / 2 + 0.2], { cast: true })
      }
      kit.box('#22282f', [0.02, 0.17, 0.02], [0, y + 0.075, side * (d / 2 + 0.06)])
    }
    kit.box('#ffffff', [w, 0.002, 0.008], [0, y + 0.001, 0])
    kit.box('#2b333b', [0.006, 0.14, d + 0.12], [0, y + 0.08, 0])
    kit.box('#ffffff', [0.01, 0.014, d + 0.12], [0, y + 0.153, 0])
  })
}

/** Dark in-row cooling cabinet in the style of the racks, with a perforated door and a small display. */
function drawServerCooler(kit: Kit): void {
  const { x, z, width: w, depth: d } = SERVER_COOLER
  kit.at(x, 0, z, 0, () => {
    kit.box('#1d232a', [w, 2.08, d], [0, 1.04, 0], { r: 0.02, cast: true })
    kit.box('#2a323b', [w - 0.06, 1.92, 0.014], [0, 1.02, d / 2 + 0.004], { r: 0.004 })
    for (let i = 0; i < 26; i += 1) kit.box('#11161b', [w - 0.16, 0.022, 0.006], [0, 0.2 + i * 0.05, d / 2 + 0.012])
    kit.box('#0a0f14', [0.26, 0.15, 0.008], [0, 1.72, d / 2 + 0.013], { r: 0.003 })
    kit.box('#38bdf8', [0.18, 0.05, 0.004], [0, 1.74, d / 2 + 0.018])
    for (const [i, color] of ['#34d399', '#38bdf8'].entries()) kit.box(color, [0.018, 0.018, 0.004], [-0.06 + i * 0.05, 1.685, d / 2 + 0.018])
    kit.box('#8a949e', [0.02, 0.3, 0.024], [w / 2 - 0.06, 1.05, d / 2 + 0.024], { r: 0.006 })
  })
}

/** Air conditioning, drinks corner, table tennis, bins, extinguishers, and wall details. */
export function buildFixtures(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  // Split units on the solid walls of the enclosed rooms
  drawWallAc(kit, -9.075, 2.75, -6.3, -Math.PI / 2) // Orchestrator
  drawWallAc(kit, -2.075, 2.85, -8.2, -Math.PI / 2) // Meeting room
  drawWallAc(kit, 5.1, 2.95, -7.4, -Math.PI / 2) // Library
  drawWallAc(kit, 2.675, 2.86, 3.4, Math.PI / 2) // Waiting room
  // Floor units for the open plan and the cafe
  for (const { x, z, rotationY } of TOWER_ACS) drawTowerAc(kit, x, z, rotationY)
  drawServerCooler(kit)

  drawVendingMachine(kit, mats)
  drawWaterDispenser(kit, mats)
  drawTableTennis(kit)
  for (const { x, z, color } of BINS) drawBin(kit, x, z, color)
  drawExtinguisher(kit, 2.9, 0.35, -4.92, 0)
  drawExtinguisher(kit, 13.2, 0.35, -4.9, 0)

  // Coat stand in the lead's room
  kit.at(-9.6, 0, -9.6, 0, () => {
    kit.cyl(mats.walnut, 0.018, 0.024, 1.7, [0, 0.86, 0], { seg: 10, cast: true })
    kit.cyl(mats.walnut, 0.18, 0.2, 0.03, [0, 0.015, 0], { seg: 20 })
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + 0.4
      kit.tube(mats.brassAccent, [[0, 1.6, 0], [Math.cos(a) * 0.13, 1.62, Math.sin(a) * 0.13], [Math.cos(a) * 0.17, 1.7, Math.sin(a) * 0.17]], 0.009)
    }
    kit.box('#334155', [0.3, 0.72, 0.1], [0.12, 1.22, 0.08], { r: 0.045, rot: [0, 0.6, 0], cast: true })
  })
  return kit.build('office_fixtures')
}
