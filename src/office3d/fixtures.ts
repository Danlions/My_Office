import * as THREE from 'three'
import { DOORS, TABLE_TENNIS, VENDING_MACHINE, WATER_DISPENSER, type DoorSpec, type Point2D } from '../data/officeLayout'
import type { SupportedLocale } from '../domain/statusPresentation'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'
import { drawSign } from './textures'

const DOOR_HEIGHT = 2.26
/** Distance at which a sliding door notices somebody */
const DOOR_SENSOR = 1.7

interface DoorHandle {
  spec: DoorSpec
  leaf: THREE.Group
  open: number
}

/** Automatic sliding doors with a header, a rail, and a name sign for every enclosed room. */
export class OfficeDoors {
  readonly group = new THREE.Group()
  private readonly doors: DoorHandle[] = []
  private readonly signs: { spec: DoorSpec; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }[] = []

  constructor(mats: PaletteMaterials, wallMat: THREE.Material, locale: SupportedLocale) {
    this.group.name = 'office_doors'
    for (const spec of DOORS) {
      const width = spec.to - spec.from
      const middle = (spec.from + spec.to) / 2
      const frame = new THREE.Group()
      // Local +x runs along the wall towards `to`, local +z points to the side the leaf hangs on
      if (spec.wall === 'x') {
        frame.position.set(middle, 0, spec.line)
        if (spec.side < 0) frame.rotation.y = Math.PI
      } else {
        frame.position.set(spec.line, 0, middle)
        frame.rotation.y = spec.side > 0 ? Math.PI / 2 : -Math.PI / 2
      }
      frame.add(buildDoorFrame(mats, wallMat, spec, width))
      const leaf = buildDoorLeaf(mats, spec, width)
      frame.add(leaf)
      frame.add(this.buildSign(spec, locale))
      this.group.add(frame)
      this.doors.push({ spec, leaf, open: 0 })
    }
  }

  setLocale(locale: SupportedLocale): void {
    for (const { spec, canvas, texture } of this.signs) {
      drawSign(canvas, spec.label[locale], '#175940', '#ffffff')
      texture.needsUpdate = true
    }
  }

  update(people: readonly Point2D[], delta: number, reducedMotion: boolean): void {
    for (const door of this.doors) {
      const { spec, leaf } = door
      const middle = (spec.from + spec.to) / 2
      const near = people.some((p) => {
        const along = spec.wall === 'x' ? p.x - middle : p.z - middle
        const across = spec.wall === 'x' ? p.z - spec.line : p.x - spec.line
        return Math.abs(along) < 1.15 && Math.abs(across) < DOOR_SENSOR
      })
      const target = near ? 1 : 0
      door.open = reducedMotion ? target : door.open + (target - door.open) * Math.min(1, delta * (near ? 7 : 2.6))
      leaf.position.x = door.open * localSlide(spec) * (spec.to - spec.from - 0.06)
    }
  }

  private buildSign(spec: DoorSpec, locale: SupportedLocale): THREE.Mesh {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 88
    drawSign(canvas, spec.label[locale], '#175940', '#ffffff')
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    this.signs.push({ spec, canvas, texture })
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.2),
      new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.35, roughness: 0.4 }),
    )
    sign.position.set(0, DOOR_HEIGHT + 0.27, 0.166)
    return sign
  }

  dispose(): void {
    for (const { texture } of this.signs) texture.dispose()
  }
}

/** Slide direction in the door's own frame, which is turned for doors that hang on the far side. */
function localSlide(spec: DoorSpec): number {
  if (spec.wall === 'x') return spec.side > 0 ? spec.slide : -spec.slide
  return spec.side > 0 ? -spec.slide : spec.slide
}

function buildDoorFrame(mats: PaletteMaterials, wallMat: THREE.Material, spec: DoorSpec, width: number): THREE.Group {
  const kit = new Kit()
  const { wallHeight, style } = spec
  const slide = localSlide(spec)
  const metal = style === 'oak' ? mats.walnut : mats.charcoal
  const depth = style === 'glass' ? 0.1 : 0.22
  for (const side of [-1, 1]) kit.box(metal, [0.06, DOOR_HEIGHT + 0.06, depth], [side * (width / 2 - 0.01), DOOR_HEIGHT / 2 + 0.03, 0], { cast: true })
  kit.box(metal, [width, 0.08, depth], [0, DOOR_HEIGHT + 0.06, 0], { cast: true })
  const above = wallHeight - DOOR_HEIGHT - 0.1
  if (style === 'glass') {
    kit.box(mats.glass, [width - 0.04, above - 0.08, 0.026], [0, DOOR_HEIGHT + 0.1 + above / 2, 0])
    kit.box(mats.charcoal, [width, 0.09, 0.08], [0, wallHeight - 0.045, 0])
  } else {
    kit.box(wallMat, [width + 0.02, above, 0.15], [0, DOOR_HEIGHT + 0.1 + above / 2, 0], { cast: true })
  }
  // Rail covers the opening and the parked leaf
  kit.box(style === 'glass' ? mats.brassAccent : mats.charcoal, [width * 2 - 0.02, 0.05, 0.035], [(slide * width) / 2, DOOR_HEIGHT + 0.03, 0.135], { r: 0.008 })
  kit.box('#175940', [1.2, 0.24, 0.03], [0, DOOR_HEIGHT + 0.27, 0.148], { r: 0.01 })
  // Motion sensor above the opening
  kit.box('#15181c', [0.16, 0.05, 0.05], [0, DOOR_HEIGHT + 0.43, 0.13], { r: 0.012 })
  kit.box('#22c55e', [0.02, 0.012, 0.004], [0.045, DOOR_HEIGHT + 0.43, 0.157])
  kit.box('#8a9097', [width, 0.012, 0.16], [0, 0.007, 0.04])
  return kit.build(`${spec.id}_frame`)
}

function buildDoorLeaf(mats: PaletteMaterials, spec: DoorSpec, width: number): THREE.Group {
  const kit = new Kit()
  const w = width + 0.02
  const z = 0.13
  const slide = localSlide(spec)
  const handleX = -slide * (w / 2 - 0.13)
  for (const side of [-1, 1]) kit.cyl(mats.metal, 0.035, 0.035, 0.02, [side * w * 0.32, DOOR_HEIGHT + 0.025, z + 0.02], { rot: [Math.PI / 2, 0, 0], seg: 14 })
  if (spec.style === 'glass') {
    for (const side of [-1, 1]) kit.box(mats.charcoal, [0.06, DOOR_HEIGHT - 0.04, 0.04], [side * (w / 2 - 0.03), DOOR_HEIGHT / 2, z], { cast: true })
    for (const [y, h] of [[0.08, 0.13], [DOOR_HEIGHT - 0.05, 0.08], [1.02, 0.04]] as const) kit.box(mats.charcoal, [w - 0.06, h, 0.036], [0, y, z])
    kit.box(mats.glass, [w - 0.1, DOOR_HEIGHT - 0.2, 0.014], [0, DOOR_HEIGHT / 2, z])
  } else if (spec.style === 'oak') {
    kit.box(mats.oak, [w, DOOR_HEIGHT - 0.03, 0.045], [0, DOOR_HEIGHT / 2, z], { r: 0.006, cast: true })
    for (const [y, h] of [[0.62, 0.84], [1.6, 0.9]] as const) {
      kit.box(mats.oakDark, [w - 0.22, h, 0.012], [0, y, z + 0.02])
      for (let i = 0; i < 6; i += 1) kit.box(mats.oak, [0.14, h - 0.06, 0.014], [-w / 2 + 0.23 + i * ((w - 0.46) / 5), y, z + 0.027], { r: 0.004 })
    }
  } else {
    kit.box(mats.steelGrey, [w, DOOR_HEIGHT - 0.03, 0.05], [0, DOOR_HEIGHT / 2, z], { r: 0.008, cast: true })
    kit.box('#0f1720', [0.24, 0.62, 0.012], [slide * -0.12, 1.5, z + 0.024], { r: 0.004 })
    kit.box('#f59e0b', [w - 0.1, 0.05, 0.006], [0, 0.98, z + 0.026])
    kit.box('#1f2937', [w - 0.1, 0.3, 0.006], [0, 0.2, z + 0.026])
  }
  kit.cyl(mats.brassAccent, 0.014, 0.014, 0.5, [handleX, 1.08, z + 0.055], { seg: 10 })
  for (const dy of [-0.2, 0.2]) kit.cyl(mats.brassAccent, 0.009, 0.009, 0.05, [handleX, 1.08 + dy, z + 0.03], { rot: [Math.PI / 2, 0, 0], seg: 8 })
  return kit.build(`${spec.id}_leaf`)
}

/** Split air conditioner on a wall. Back at local z = 0, air blows towards +z. */
function drawWallAc(kit: Kit, x: number, y: number, z: number, rotationY: number): void {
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

function drawBin(kit: Kit, x: number, z: number, color: string): void {
  kit.cyl(color, 0.15, 0.12, 0.38, [x, 0.19, z], { seg: 18, cast: true })
  kit.cyl('#15181c', 0.14, 0.14, 0.004, [x, 0.381, z], { seg: 18 })
  kit.ring('#d5dade', 0.15, 0.008, [x, 0.38, z], { seg: 18 })
}

function drawExtinguisher(kit: Kit, x: number, y: number, z: number, rotationY: number): void {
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

/** Air conditioning, drinks corner, table tennis, bins, extinguishers, and wall details. */
export function buildFixtures(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  // Split units on the solid walls of the enclosed rooms
  drawWallAc(kit, -9.075, 2.75, -6.3, -Math.PI / 2) // Orchestrator
  drawWallAc(kit, -2.075, 2.85, -8.2, -Math.PI / 2) // Meeting room
  drawWallAc(kit, 5.1, 2.95, -7.4, -Math.PI / 2) // Library
  drawWallAc(kit, 2.675, 2.86, 3.4, Math.PI / 2) // Waiting room
  // Floor units for the open plan, waiting room, and cafe
  drawTowerAc(kit, -15.9, 3.75, Math.PI / 2)
  drawTowerAc(kit, 7.7, -0.62, 0)
  drawTowerAc(kit, 15.85, 1.6, -Math.PI / 2)
  drawTowerAc(kit, 1.9, 4.65, 0)

  drawVendingMachine(kit, mats)
  drawWaterDispenser(kit, mats)
  drawTableTennis(kit)
  drawBin(kit, 4.95, 4.55, '#2563eb')
  drawBin(kit, 5.35, 4.55, '#16a34a')
  drawBin(kit, -12.75, 2.1, '#3b424a')
  drawBin(kit, -0.25, 2.1, '#3b424a')
  drawBin(kit, -9.35, -10.95, '#3b2a20')
  drawExtinguisher(kit, 2.9, 0.35, -4.92, 0)
  drawExtinguisher(kit, 13.2, 0.35, -4.9, 0)

  // Coat stand in the lead's room
  kit.at(-9.6, 0, -9.7, 0, () => {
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
