import * as THREE from 'three'
import { LEAF_GREENS } from './furnishings'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'
import { networkMapTexture, wallArtTexture, wallSignTexture } from './textures'

/** Which way a wall face looks. */
export type Facing = 'south' | 'north' | 'east' | 'west'
export const TURN: Record<Facing, number> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }

/** Finish of a wall: painted wainscot with stiles, a rail above it, and a skirting. */
export interface Finish {
  panel: THREE.Material | string
  stile: THREE.Material | string
  rail: THREE.Material | string
  height: number
}

/**
 * Finishes the solid walls on both faces: wainscoting everywhere, and in every bay a feature such as
 * art, a planted wall, a notice board, or a sign. Pieces keep clear of doors, pillars, and wall units.
 */
export function buildWallDecor(mats: PaletteMaterials, glow: THREE.Material): THREE.Group {
  const kit = new Kit()
  const art = new Map<number, THREE.Material>()
  const print = (design: number) => {
    const material = art.get(design) ?? new THREE.MeshStandardMaterial({ map: wallArtTexture(design), roughness: 0.6 })
    art.set(design, material)
    return material
  }
  const corridor: Finish = { panel: '#b9b3a6', stile: '#d3cdc0', rail: mats.oak, height: 1.02 }
  const lead: Finish = { panel: '#2f4a40', stile: '#3b5b4f', rail: mats.brassAccent, height: 1.02 }
  const meeting: Finish = { panel: '#33475b', stile: '#42586d', rail: mats.oak, height: 1.02 }
  const library: Finish = { panel: mats.walnut, stile: mats.oakDark, rail: mats.brassAccent, height: 1.02 }
  const lobby: Finish = { panel: mats.marbleLight, stile: '#d8d3c8', rail: mats.brassAccent, height: 1.02 }
  const server: Finish = { panel: '#1f272f', stile: '#2c3640', rail: '#22b8d6', height: 2.3 }

  /** Draws on the face that lies on `line`, from `a` to `b` along the wall, with x = 0 in the middle. */
  const face = (facing: Facing, line: number, a: number, b: number, finish: Finish | null, draw?: () => void) => {
    const middle = (a + b) / 2
    const alongX = facing === 'south' || facing === 'north'
    kit.at(alongX ? middle : line, 0, alongX ? line : middle, TURN[facing], () => {
      if (finish) drawPanelling(kit, mats, b - a, finish)
      draw?.()
    })
  }
  const frame = (x: number, w: number, h: number, design: number, y = 1.95) => drawFrame(kit, mats, glow, x, y, w, h, print(design))

  // Corridor side of the enclosed rooms
  face('south', -4.925, -16.28, -13.54, corridor, () => {
    frame(-0.62, 0.94, 0.7, 1)
    frame(0.62, 0.94, 0.7, 5)
  })
  face('south', -4.925, -11.66, -9.15, corridor, () => {
    frame(0, 1.5, 1.12, 3)
    for (const side of [-1, 1]) drawSconce(kit, mats, glow, side * 1.02, 2)
  })
  face('south', -4.925, -8.85, -6.94, corridor, () => drawNoticeBoard(kit, mats))
  face('south', -4.925, -5.06, -2.15, corridor, () => drawSignWall(kit, mats, 'TIM AGENT IKY'))
  face('south', -4.925, -1.85, 0.46, corridor, () => frame(0, 1.36, 1.02, 2))
  face('south', -4.925, 2.34, 5.05, corridor, () => {
    frame(0.28, 1.36, 1.02, 7)
    drawSconce(kit, mats, glow, 1.18, 2)
  })
  face('south', -4.9, 12.14, 16.28, { ...server, panel: '#28323c', height: 1.02 }, () => drawNetworkMap(kit, mats, 1.35, 1.98, 1.3, 0.82))
  // Desk side of the waiting room
  face('west', 2.525, -0.85, 4.05, corridor, () => drawGreenWall(kit, mats, 0.72, 1.98, 2.5, 1.35))

  // Orchestrator
  face('north', -5.075, -16.28, -13.54, lead, () => {
    frame(0, 1.5, 1.12, 6)
    for (const side of [-1, 1]) drawSconce(kit, mats, glow, side * 1.06, 2)
  })
  face('north', -5.075, -11.66, -9.15, lead, () => frame(0, 1.2, 0.9, 8))
  face('west', -9.075, -11.28, -5.15, lead)
  // Meeting room
  face('north', -5.075, -8.85, -6.94, meeting, () => frame(-0.2, 1.1, 0.82, 4))
  face('north', -5.075, -5.06, -2.15, meeting, () => {
    for (const [i, x] of [-0.86, 0, 0.86].entries()) frame(x, 0.68, 0.9, [9, 10, 11][i]!)
  })
  face('west', -2.075, -11.28, -5.15, meeting, () => {
    frame(-1.9, 1.3, 0.98, 0)
    frame(1.95, 1.3, 0.98, 5)
  })
  // Library: shelves cover the other two walls
  face('north', -5.075, -1.85, 0.46, library, () => frame(0, 1.2, 0.9, 11))
  face('north', -5.075, 2.34, 5.05, library, () => {
    frame(-0.6, 0.94, 0.7, 2)
    frame(0.6, 0.94, 0.7, 8)
  })
  face('west', 5.1, -7.15, -5.15, library, () => frame(0.35, 0.94, 0.7, 6))
  // Lift lobby
  face('east', 5.3, -8.24, -5.15, lobby, () => {
    frame(-0.34, 1.36, 1.02, 9)
    for (const side of [-1, 1]) drawSconce(kit, mats, glow, -0.34 + side * 0.96, 2)
  })
  face('west', 9.9, -8.24, -5.15, lobby)
  // Server room
  face('east', 10.1, -11.28, -8.55, server)
  face('east', 10.1, -8.24, -5.15, server, () => drawNetworkMap(kit, mats, 0, 1.6, 1.9, 1.18))
  face('north', -5.1, 12.14, 16.28, server)
  face('west', 16.4, -11.28, -5.22, server)
  face('south', -11.4, 10.22, 16.28, server)

  // Finished backs of the bookshelves, seen through the library window
  face('north', -11.262, -1.68, 4.86, null, () => {
    kit.box(mats.oak, [6.54, 2.46, 0.012], [0, 1.25, 0.004])
    for (let i = 0; i <= 6; i += 1) kit.box(mats.oakDark, [0.07, 2.46, 0.02], [-3.235 + i * 1.0783, 1.25, 0.012])
    for (const at of [0.38, 1.35, 2.44]) kit.box(mats.oakDark, [6.54, 0.07, 0.02], [0, at, 0.012])
  })

  // Outside of the building, behind the lifts and the server room
  face('north', -11.6, 5.42, 9.78, null, () => {
    drawCladding(kit, mats, glow, 4.36)
    drawSignPlate(kit, mats, 'MY OFFICE', 0, 2.3, 3)
  })
  face('north', -11.6, 10.22, 16.28, null, () => {
    drawCladding(kit, mats, glow, 6.06)
    for (const x of [-1.7, 0, 1.7]) drawCondenser(kit, x, 1.35)
  })
  face('east', 16.6, -11.28, -5.22, null, () => {
    drawCladding(kit, mats, glow, 6.06)
    drawSignPlate(kit, mats, 'MY OFFICE', 0, 2.3, 3.4)
  })
  return kit.build('wall_decor')
}

export function drawPanelling(kit: Kit, mats: PaletteMaterials, length: number, { panel, stile, rail, height }: Finish): void {
  kit.box(panel, [length, height, 0.012], [0, height / 2, 0.006])
  const bays = Math.max(1, Math.round(length / 0.78))
  for (let i = 0; i <= bays; i += 1) {
    const x = THREE.MathUtils.clamp(-length / 2 + (i / bays) * length, -length / 2 + 0.035, length / 2 - 0.035)
    kit.box(stile, [0.07, height, 0.024], [x, height / 2, 0.012])
  }
  kit.box(stile, [length, 0.08, 0.024], [0, height - 0.04, 0.012])
  kit.box(rail, [length, 0.035, 0.045], [0, height + 0.012, 0.0225], { r: 0.008 })
  kit.box(mats.charcoal, [length, 0.13, 0.032], [0, 0.065, 0.016])
  // Picture rail that ties the bays together under the coping
  kit.box(rail, [length, 0.022, 0.024], [0, 3.16, 0.012])
}

export function drawFrame(kit: Kit, mats: PaletteMaterials, glow: THREE.Material, x: number, y: number, w: number, h: number, print: THREE.Material): void {
  kit.box(mats.walnut, [w, h, 0.045], [x, y, 0.024], { r: 0.008, cast: true })
  kit.box('#f7f4ed', [w - 0.07, h - 0.07, 0.006], [x, y, 0.047])
  kit.add(new THREE.PlaneGeometry(w - 0.19, h - 0.19), print, [x, y, 0.052])
  // Picture light
  kit.box(mats.brassAccent, [0.02, 0.05, 0.12], [x, y + h / 2 + 0.05, 0.06])
  kit.cyl(mats.brassAccent, 0.02, 0.02, w * 0.42, [x, y + h / 2 + 0.07, 0.125], { rot: [0, 0, Math.PI / 2], seg: 10 })
  kit.box(glow, [w * 0.38, 0.006, 0.02], [x, y + h / 2 + 0.05, 0.125])
}

export function drawSconce(kit: Kit, mats: PaletteMaterials, glow: THREE.Material, x: number, y: number): void {
  kit.box(mats.brassAccent, [0.09, 0.16, 0.02], [x, y, 0.01], { r: 0.006 })
  kit.cyl(mats.brassAccent, 0.045, 0.045, 0.24, [x, y, 0.075], { seg: 16, cast: true })
  for (const side of [-1, 1]) kit.cyl(glow, 0.036, 0.036, 0.006, [x, y + side * 0.121, 0.075], { seg: 16 })
}

export function drawNoticeBoard(kit: Kit, mats: PaletteMaterials): void {
  kit.box(mats.oak, [1.5, 1.08, 0.04], [0, 1.9, 0.02], { r: 0.008, cast: true })
  kit.box('#c49a68', [1.4, 0.98, 0.006], [0, 1.9, 0.042])
  const papers = ['#ffffff', '#f6d978', '#bfe0c6', '#f3b9a4', '#ffffff', '#bcd7ec', '#ffffff', '#f6d978', '#ffffff']
  papers.forEach((color, i) => {
    const px = -0.5 + (i % 5) * 0.25 + (i > 4 ? 0.12 : 0)
    const py = i > 4 ? 1.64 : 2.12
    const tilt = ((i * 7) % 5) * 0.03 - 0.06
    kit.box(color, [0.19, 0.27, 0.003], [px, py, 0.047], { rot: [0, 0, tilt] })
    for (let line = 0; line < 4; line += 1) kit.box('#9aa3ab', [0.13 - (line % 2) * 0.03, 0.008, 0.002], [px, py + 0.06 - line * 0.04, 0.05], { rot: [0, 0, tilt] })
    kit.ball(['#d9432f', '#2d6fd6', '#2fa84f'][i % 3]!, 0.013, [px, py + 0.11, 0.054], { seg: 8 })
  })
}

export function drawSignPlate(kit: Kit, mats: PaletteMaterials, text: string, x: number, y: number, w: number): void {
  const texture = wallSignTexture(text)
  const material = new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.75, roughness: 0.4 })
  const h = (w * 160) / 1024
  kit.box(mats.brassAccent, [w + 0.05, h + 0.05, 0.05], [x, y, 0.085], { r: 0.01, cast: true })
  kit.add(new THREE.PlaneGeometry(w, h), material, [x, y, 0.112])
}

/** Oak slats over the full height with the team sign. */
export function drawSignWall(kit: Kit, mats: PaletteMaterials, text: string): void {
  for (let i = 0; i < 24; i += 1) kit.box(mats.walnut, [0.05, 2.02, 0.04], [-1.265 + i * 0.11, 2.1, 0.03], { cast: i % 3 === 0 })
  drawSignPlate(kit, mats, text, 0, 2.1, 2.3)
}

/** Framed planted panel of moss cushions and leaves. */
export function drawGreenWall(kit: Kit, mats: PaletteMaterials, x: number, y: number, w: number, h: number): void {
  kit.box(mats.walnut, [w, h, 0.06], [x, y, 0.03], { r: 0.01, cast: true })
  kit.box('#23402f', [w - 0.1, h - 0.1, 0.01], [x, y, 0.063])
  // Scattered evenly but irregularly, in drifts of one shade
  const columns = 17
  const rows = 9
  const noise = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1
  for (let i = 0; i < columns * rows; i += 1) {
    const px = x - w / 2 + 0.17 + (((i % columns) + noise(i) * 0.8 - 0.4) / (columns - 1)) * (w - 0.34)
    const py = y - h / 2 + 0.16 + ((Math.floor(i / columns) + noise(i + 500) * 0.8 - 0.4) / (rows - 1)) * (h - 0.32)
    const drift = Math.sin(px * 3.1 + Math.sin(py * 4) * 1.4) * 0.5 + 0.5
    kit.ball(['#2f5a3b', '#3f6b3a', '#4d7a42', '#5f8a48'][Math.floor(drift * 3.99)]!, 0.07 + noise(i + 90) * 0.045, [px, py, 0.06], { scale: [1.2, 1, 0.4], seg: 7 })
    for (let leaf = 0; leaf < 3; leaf += 1) {
      const color = drift > 0.72 ? '#8fb35a' : LEAF_GREENS[(i + leaf) % 4]!
      kit.leaf(color, 0.11 + noise(i * 3 + leaf) * 0.1, 0.1, [px, py, 0.075], 0.2 + noise(i + leaf * 40) * 0.9, (noise(i * 5 + leaf) - 0.5) * 2.8)
    }
  }
}

function drawNetworkMap(kit: Kit, mats: PaletteMaterials, x: number, y: number, w: number, h: number): void {
  const map = networkMapTexture()
  const material = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.7, roughness: 0.3 })
  kit.box(mats.charcoal, [w, h, 0.05], [x, y, 0.045], { r: 0.012, cast: true })
  kit.add(new THREE.PlaneGeometry(w - 0.07, h - 0.07), material, [x, y, 0.072])
}

/** Weatherboards in two tones, a planter strip of lights, and corner battens. */
export function drawCladding(kit: Kit, mats: PaletteMaterials, glow: THREE.Material, length: number): void {
  kit.box('#2b333b', [length, 3.36, 0.02], [0, 1.68, 0.01])
  for (let i = 0; i < 17; i += 1) {
    const y = 0.22 + i * 0.19
    kit.box(i > 7 && i < 15 ? mats.walnut : '#3d4852', [length, 0.165, 0.036], [0, y, 0.034], { cast: i % 4 === 0 })
  }
  kit.box(mats.brassAccent, [length, 0.02, 0.05], [0, 1.645, 0.04])
  for (const side of [-1, 1]) drawOutdoorLight(kit, mats, glow, side * (length / 2 - 0.4), 2.3)
}

function drawOutdoorLight(kit: Kit, mats: PaletteMaterials, glow: THREE.Material, x: number, y: number): void {
  kit.box(mats.charcoal, [0.12, 0.42, 0.12], [x, y, 0.11], { r: 0.012, cast: true })
  for (const side of [-1, 1]) kit.box(glow, [0.09, 0.01, 0.09], [x, y + side * 0.211, 0.11])
}

/** Outdoor unit of the server room cooling, on wall brackets. */
export function drawCondenser(kit: Kit, x: number, y: number): void {
  for (const side of [-1, 1]) kit.box('#59636c', [0.04, 0.05, 0.42], [x + side * 0.32, y - 0.36, 0.25])
  kit.box('#e6e9ea', [0.92, 0.66, 0.32], [x, y, 0.28], { r: 0.025, cast: true })
  kit.cyl('#30383f', 0.26, 0.26, 0.012, [x - 0.12, y, 0.442], { rot: [Math.PI / 2, 0, 0], seg: 28 })
  for (const r of [0.08, 0.16, 0.25]) kit.ring('#c7cdd1', r, 0.006, [x - 0.12, y, 0.452], { rot: [Math.PI / 2, 0, 0], seg: 28 })
  for (let i = 0; i < 4; i += 1) kit.box('#aab2b7', [0.5, 0.05, 0.004], [x - 0.12, y, 0.447], { rot: [0, 0, (i * Math.PI) / 4 + 0.3] })
  for (let i = 0; i < 7; i += 1) kit.box('#aab2b7', [0.16, 0.012, 0.006], [x + 0.32, y + 0.18 - i * 0.05, 0.442])
  kit.tube('#d7dcde', [[x + 0.4, y - 0.1, 0.14], [x + 0.52, y - 0.05, 0.1], [x + 0.52, y + 0.7, 0.07]], 0.022)
}
