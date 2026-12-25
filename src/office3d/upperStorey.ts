import * as THREE from 'three'
import { FLOOR_HEIGHT, LIFT_LOBBY, UPPER_OFFSET, WALL_HEIGHT, floorOf, type Point2D } from '../data/officeLayout'
import {
  CLEANING_ROOM,
  COMMON_ROOM,
  COMMON_TABLE,
  DINING_TABLE,
  MENS_DORM,
  MENS_TOILET,
  MINIMARKET,
  STORE_ROOM,
  UPPER_DOORS,
  UPPER_PILLARS,
  UPPER_PLANTS,
  UPPER_SEGMENTS,
  VANITY,
  WOMENS_DORM,
  WOMENS_TOILET,
} from '../data/upperFloor'
import type { SupportedLocale } from '../domain/statusPresentation'
import type { ManagedAgentNavState } from './agentNavigation'
import { buildPillars, buildWindowWalls } from './architecture'
import { buildCafeGlazing, type CafeMaterials } from './cafe'
import { OfficeDoors } from './doors'
import { buildDormitory, type DormitoryHandle } from './dormitory'
import { drawBin, drawExtinguisher, drawWallAc } from './fixtures'
import { buildPlants } from './furnishings'
import { Kit } from './kit'
import { buildMinimarket } from './minimarket'
import { buildWall, type PaletteMaterials } from './props'
import {
  concreteFloorTexture,
  herringboneFloorTexture,
  marbleFloorTexture,
  pantryTileTexture,
  roomDirectoryTexture,
  rugTexture,
  toiletSignTexture,
  wallArtTexture,
  woodFloorTexture,
} from './textures'
import { Toilets, buildCleaningRoom, buildStoreRoom } from './upperServices'
import {
  TURN,
  drawCladding,
  drawCondenser,
  drawFrame,
  drawGreenWall,
  drawNoticeBoard,
  drawPanelling,
  drawSconce,
  drawSignPlate,
  type Facing,
  type Finish,
} from './wallDecor'

/** Drawn by the lift itself, with openings for its doors */
export const LIFT_WALLS = ['elev_s', 'up_elev_s']

/** The whole second floor in its own coordinates; the scene lifts it to its height. */
export class UpperStorey {
  readonly group = new THREE.Group()
  private readonly doors: OfficeDoors
  private readonly dormitory: DormitoryHandle
  private readonly toilets: Toilets
  private readonly lamps = new THREE.Group()

  constructor(mats: PaletteMaterials, cafe: CafeMaterials, glow: THREE.Material, wallMat: THREE.Material, capMat: THREE.Material, locale: SupportedLocale) {
    this.group.name = 'upper_storey'
    this.group.position.y = FLOOR_HEIGHT
    this.doors = new OfficeDoors(mats, wallMat, capMat, locale, UPPER_DOORS)
    this.dormitory = buildDormitory(mats, cafe)
    this.toilets = new Toilets(mats, cafe)
    const walls = UPPER_SEGMENTS.filter((seg) => seg.kind !== 'glass' && !LIFT_WALLS.includes(seg.id))
    const glass = UPPER_SEGMENTS.filter((seg) => seg.kind === 'glass')
    buildLamps(this.lamps, glow)
    this.group.add(
      buildSlab(mats),
      buildFloors(),
      ...walls.map((seg) => buildWall(seg.from, seg.to, WALL_HEIGHT, wallMat, capMat, seg.thickness ?? 0.15, seg.id)),
      buildWindowWalls(mats, cafe, glass.filter((seg) => seg.id === 'up_west'), UPPER_PILLARS),
      buildCafeGlazing(mats, cafe, glass.filter((seg) => seg.id !== 'up_west')),
      buildPillars(mats, UPPER_PILLARS),
      buildDecor(mats, glow),
      buildPlants(mats, UPPER_PLANTS, 'upper_plants'),
      buildMinimarket(mats, cafe),
      buildStoreRoom(mats),
      buildCleaningRoom(mats, cafe),
      this.dormitory.group,
      this.toilets.group,
      this.doors.group,
      this.lamps,
    )
  }

  setLocale(locale: SupportedLocale): void {
    this.doors.setLocale(locale)
  }

  setLamps(on: boolean): void {
    this.lamps.visible = on
  }

  update(agents: readonly ManagedAgentNavState[], delta: number, still: boolean): void {
    const here = agents.filter((agent) => floorOf(agent.x) === 1)
    const people: Point2D[] = here.map(({ x, z }) => ({ x: x - UPPER_OFFSET, z }))
    this.doors.update(people, delta, still)
    for (const seats of this.dormitory.seats) seats.update(here)
    this.dormitory.duvets.update(here, delta, still)
    this.toilets.update(here, delta, still)
  }

  dispose(): void {
    this.doors.dispose()
  }
}

/** Floor plate between the storeys, open where the lifts pass. */
function buildSlab(mats: PaletteMaterials): THREE.Group {
  const kit = new Kit()
  const hole = { minX: 5.3, maxX: 9.9, minZ: -11.4, maxZ: -8.5 }
  const edge = { minX: -16.72, maxX: 16.72, minZ: -11.72, maxZ: 11.72 }
  const plate = (minX: number, maxX: number, minZ: number, maxZ: number) =>
    kit.box(mats.charcoal, [maxX - minX, 0.4, maxZ - minZ], [(minX + maxX) / 2, -0.21, (minZ + maxZ) / 2], { cast: true })
  plate(edge.minX, edge.maxX, hole.maxZ, edge.maxZ)
  plate(edge.minX, hole.minX, edge.minZ, hole.maxZ)
  plate(hole.maxX, edge.maxX, edge.minZ, hole.maxZ)
  plate(hole.minX, hole.maxX, edge.minZ, hole.minZ)
  for (const side of [-1, 1]) {
    kit.box(mats.brassAccent, [33.46, 0.03, 0.02], [0, -0.13, side * 11.72])
    kit.box(mats.brassAccent, [0.02, 0.03, 23.46], [side * 16.72, -0.13, 0])
  }
  return kit.build('upper_slab')
}

interface Area { minX: number; maxX: number; minZ: number; maxZ: number }

function buildFloors(): THREE.Group {
  const group = new THREE.Group()
  group.name = 'upper_floors'
  const lay = ({ minX, maxX, minZ, maxZ }: Area, y: number, material: THREE.MeshStandardMaterialParameters) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial(material))
    mesh.position.set((minX + maxX) / 2, y, (minZ + maxZ) / 2)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  /** Woven rug with a pale line near its edge */
  const rug = (x: number, z: number, w: number, d: number, color: string, repeat: [number, number]) => {
    const inset = (by: number): Area => ({ minX: x - w / 2 + by, maxX: x + w / 2 - by, minZ: z - d / 2 + by, maxZ: z + d / 2 - by })
    lay(inset(0), 0.007, { map: rugTexture(color, repeat), roughness: 0.95 })
    lay(inset(0.12), 0.009, { color: '#e6dcc6', roughness: 0.95 })
    lay(inset(0.16), 0.011, { map: rugTexture(color, repeat), roughness: 0.95 })
  }

  lay({ minX: -16.5, maxX: 16.5, minZ: LIFT_LOBBY.maxZ, maxZ: MENS_DORM.minZ }, 0.003, { map: marbleFloorTexture([14, 1.2]), roughness: 0.3, metalness: 0.03 })
  lay(LIFT_LOBBY, 0.003, { map: marbleFloorTexture([2.4, 1.7]), roughness: 0.24, metalness: 0.03 })
  lay(STORE_ROOM, 0.003, { map: concreteFloorTexture([3, 4]), roughness: 0.6 })
  lay(CLEANING_ROOM, 0.003, { map: pantryTileTexture([4, 6]), roughness: 0.4 })
  lay(MENS_TOILET, 0.003, { map: pantryTileTexture([6, 6]), color: '#c3d6df', roughness: 0.3 })
  lay(WOMENS_TOILET, 0.003, { map: pantryTileTexture([6, 6]), color: '#edd3da', roughness: 0.3 })
  lay(MINIMARKET, 0.003, { map: marbleFloorTexture([3.4, 3.4]), color: '#f7f7f2', roughness: 0.2, metalness: 0.03 })
  lay(MENS_DORM, 0.003, { map: woodFloorTexture([12, 6]), roughness: 0.52 })
  lay(COMMON_ROOM, 0.003, { map: herringboneFloorTexture([6, 7]), roughness: 0.48 })
  lay(WOMENS_DORM, 0.003, { map: woodFloorTexture([9, 6]), color: '#fff3e6', roughness: 0.52 })

  rug((LIFT_LOBBY.minX + LIFT_LOBBY.maxX) / 2, -6.7, 2.6, 1.9, '#3a5a4f', [3, 2])
  rug(-10.35, 1.75, 6.4, 1.7, '#48606e', [6, 2])
  rug(-10.35, 6.6, 6.4, 2.6, '#48606e', [6, 3])
  rug(VANITY.x, VANITY.z, 3.6, 3.4, '#c794a2', [4, 4])
  rug(COMMON_TABLE.x - 0.3, COMMON_TABLE.z, 3.6, 3.7, '#8a4a38', [4, 4])
  rug(DINING_TABLE.x, DINING_TABLE.z, 3.2, 2.7, '#b59f5f', [3, 3])
  rug(1.9, 9.7, 4.6, 1.9, '#4f7f6c', [5, 2])
  return group
}

function buildLamps(group: THREE.Group, glow: THREE.Material): void {
  const kit = new Kit()
  const bar = (x: number, z: number, w: number, d: number) => {
    kit.box('#c3cad2', [w, 0.085, d], [x, 3.14, z])
    kit.box(glow, [w - 0.06, 0.05, d - 0.06], [x, 3.08, z])
  }
  bar(-14, -7.2, 2.6, 0.16)
  bar(-9.4, -7.4, 2, 0.16)
  bar(-4.6, -8.6, 3.4, 0.14)
  bar(1.7, -8.6, 3.4, 0.14)
  bar(7.6, -6.5, 0.18, 2)
  for (const x of [12.9, 15.3]) bar(x, -8.6, 0.16, 3.6)
  for (const x of [-12, -4, 3.4, 12]) bar(x, -3.6, 3, 0.12)
  for (const x of [-13.4, -7.4]) for (const z of [0.9, 7.4]) bar(x, z, 3, 0.14)
  bar(12, 1.4, 3, 0.14)
  bar(12, 7.6, 3, 0.14)
  bar(4.9, 3.6, 0.16, 2.8)
  bar(1.9, 9, 3, 0.14)
  // Pendants above the dining table
  for (const dx of [-0.6, 0, 0.6]) {
    kit.cyl('#22282f', 0.006, 0.006, 1.16, [DINING_TABLE.x + dx, 2.52, DINING_TABLE.z], { seg: 5 })
    kit.lathe('#b98a42', [[0.15, 0], [0.12, 0.09], [0.03, 0.17], [0, 0.17]], [DINING_TABLE.x + dx, 1.8, DINING_TABLE.z], { seg: 20, cast: true })
    kit.ball(glow, 0.045, [DINING_TABLE.x + dx, 1.82, DINING_TABLE.z], { seg: 10 })
  }
  kit.box('#22282f', [1.5, 0.05, 0.06], [DINING_TABLE.x, 3.12, DINING_TABLE.z])
  group.add(kit.build('upper_lamps'))
}

/** Panelling, tiles, pictures, signs, and outdoor cladding: no wall is bare, inside or outside. */
function buildDecor(mats: PaletteMaterials, glow: THREE.Material): THREE.Group {
  const kit = new Kit()
  const art = new Map<number, THREE.Material>()
  const print = (design: number) => {
    const material = art.get(design) ?? new THREE.MeshStandardMaterial({ map: wallArtTexture(design), roughness: 0.6 })
    art.set(design, material)
    return material
  }
  const corridor: Finish = { panel: '#b9b3a6', stile: '#d3cdc0', rail: mats.oak, height: 1.02 }
  const lobby: Finish = { panel: mats.marbleLight, stile: '#d8d3c8', rail: mats.brassAccent, height: 1.02 }
  const men: Finish = { panel: '#3d5564', stile: '#4c6676', rail: mats.walnut, height: 1.02 }
  const women: Finish = { panel: '#cfa3ab', stile: '#dcb8bf', rail: mats.oak, height: 1.02 }
  const common: Finish = { panel: '#7f9a86', stile: '#93ac99', rail: mats.oak, height: 1.02 }
  const mensTile: Finish = { panel: '#b9ced8', stile: '#dbe7ec', rail: mats.brassAccent, height: 2.46 }
  const womensTile: Finish = { panel: '#eccfd6', stile: '#f8e8ec', rail: mats.brassAccent, height: 2.46 }
  const utility: Finish = { panel: '#9fb4b0', stile: '#b5c7c3', rail: mats.metal, height: 1.5 }
  const store: Finish = { panel: '#8b949b', stile: '#a0a8ae', rail: '#d9722b', height: 1.1 }
  const shop: Finish = { panel: '#e9ecec', stile: '#f7f8f8', rail: '#c2382b', height: 1.02 }

  const face = (facing: Facing, line: number, a: number, b: number, finish: Finish | null, draw?: (length: number) => void) => {
    const middle = (a + b) / 2
    const alongX = facing === 'south' || facing === 'north'
    kit.at(alongX ? middle : line, 0, alongX ? line : middle, TURN[facing], () => {
      if (finish) drawPanelling(kit, mats, b - a, finish)
      if (finish && finish.height > 2) for (let y = 0.4; y < 2.3; y += 0.3) kit.box(finish.stile, [b - a, 0.012, 0.016], [0, y, 0.008])
      draw?.(b - a)
    })
  }
  const frame = (x: number, w: number, h: number, design: number, y = 1.95) => drawFrame(kit, mats, glow, x, y, w, h, print(design))
  const sconce = (x: number) => drawSconce(kit, mats, glow, x, 2)

  // --- Corridor, side of the service rooms ---
  face('south', -4.925, -16.28, -14.94, corridor, () => frame(0, 0.94, 0.7, 4))
  face('south', -4.925, -13.06, -11.62, corridor, () => frame(0, 0.94, 0.7, 7))
  face('south', -4.925, -11.18, -10.34, corridor, () => sconce(0))
  face('south', -4.925, -8.46, -7.62, corridor, () => sconce(0))
  const pictogram = (kind: 'men' | 'women', x: number) => {
    const sign = new THREE.MeshStandardMaterial({ map: toiletSignTexture(kind), roughness: 0.4 })
    kit.box(mats.brassAccent, [0.5, 0.65, 0.03], [x, 1.98, 0.02], { r: 0.01, cast: true })
    kit.add(new THREE.PlaneGeometry(0.45, 0.6), sign, [x, 1.98, 0.037])
  }
  face('south', -4.925, -7.18, -5.14, corridor, () => {
    pictogram('men', 0.62)
    frame(-0.42, 0.94, 0.7, 2)
  })
  face('south', -4.925, -3.26, -1.32, corridor, () => frame(0, 1.2, 0.9, 9))
  face('south', -4.925, -0.88, 0.46, corridor, () => pictogram('women', 0.3))
  face('south', -4.925, 2.34, 4.98, corridor, () => {
    frame(0, 1.36, 1.02, 5)
    for (const side of [-1, 1]) sconce(side * 1.02)
  })
  // --- Corridor, side of the dormitories ---
  face('north', -2.275, -16.28, -11.29, corridor, () => {
    drawGreenWall(kit, mats, 0, 1.98, 2.5, 1.35)
    for (const side of [-1, 1]) sconce(side * 1.9)
  })
  face('north', -2.275, -9.41, -4.22, corridor, () => {
    drawSignPlate(kit, mats, 'ASRAMA TIM IKY', 0, 2.1, 2.9)
    for (const side of [-1, 1]) frame(side * 2, 0.9, 0.68, side < 0 ? 0 : 6)
  })
  face('north', -2.275, 7.72, 11.06, corridor, () => {
    kit.at(-0.7, 0, 0, 0, () => drawNoticeBoard(kit, mats))
    frame(0.85, 0.94, 0.7, 8)
  })
  face('north', -2.275, 12.94, 16.28, corridor, () => {
    frame(-0.62, 0.94, 0.7, 10)
    frame(0.62, 0.94, 0.7, 11)
  })

  // --- Lift lobby ---
  const directory = roomDirectoryTexture()
  const screen = new THREE.MeshStandardMaterial({ map: directory, emissiveMap: directory, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.4, roughness: 0.3 })
  face('east', 5.3, -8.18, -5.22, lobby, () => {
    kit.box(mats.charcoal, [1.02, 1.3, 0.045], [-0.1, 1.9, 0.024], { r: 0.012, cast: true })
    kit.add(new THREE.PlaneGeometry(0.94, 1.22), screen, [-0.1, 1.9, 0.048])
    for (const side of [-1, 1]) sconce(-0.1 + side * 0.9)
  })

  // --- Dormitories ---
  face('south', -2.125, -16.28, -11.29, men, () => {
    for (const [i, x] of [-1.52, 0, 1.5].entries()) frame(x, 0.94, 0.7, [1, 5, 3][i]!, 2.05)
  })
  face('south', -2.125, -9.41, -4.22, men, () => {
    frame(-1.1, 0.94, 0.7, 7, 2.05)
    frame(0.4, 1.2, 0.9, 6, 2.05)
  })
  face('west', -4.075, -1.98, 11.28, men, (length) => {
    kit.at(-2.4, 0, 0, 0, () => drawShelf(kit, mats, 41))
    frame(0.2, 1.36, 1.02, 2)
    frame(2.2, 1.36, 1.02, 9)
    for (const x of [-length / 2 + 1.2, length / 2 - 1.1]) sconce(x)
  })
  face('south', -2.125, 7.72, 11.06, women, () => {
    frame(-0.75, 0.94, 0.7, 8, 2.05)
    frame(0.6, 0.94, 0.7, 10, 2.05)
  })
  face('south', -2.125, 12.94, 16.28, women, () => frame(-0.6, 1.2, 0.9, 11, 2.05))
  face('east', 7.575, -1.98, 11.28, women, () => {
    frame(4.0, 1.2, 0.9, 4)
    frame(-3.3, 1.2, 0.9, 0)
  })

  // --- Common room ---
  face('east', -3.925, -1.98, 5.12, common, () => {
    frame(1.7, 1.2, 0.9, 1)
    kit.at(-0.6, 0, 0, 0, () => drawShelf(kit, mats, 13))
    frame(-2.35, 0.94, 0.7, 8)
  })
  face('east', -3.925, 8.88, 11.28, common, () => frame(0, 1.2, 0.9, 7))
  face('west', 7.425, -1.98, 1.9, common, () => {
    frame(0.75, 1.2, 0.9, 3)
    kit.at(-0.9, 0, 0, 0, () => drawShelf(kit, mats, 29))
  })
  face('west', 7.425, 5.3, 7.68, common, () => frame(0, 1.36, 1.02, 11))
  face('west', 7.425, 7.68, 9.92, { ...common, panel: '#d9e5df', stile: '#bccdc5', height: 1.5 })
  face('west', 7.425, 9.92, 11.28, common, () => frame(0, 0.94, 0.7, 5))

  // --- Toilets ---
  for (const [room, tile] of [[MENS_TOILET, mensTile], [WOMENS_TOILET, womensTile]] as const) {
    const mens = room === MENS_TOILET
    const [left, right] = [room.minX + 0.075, room.maxX - (mens ? 0.075 : 0.1)]
    face('south', -11.4, room.minX + 0.22, room.maxX - 0.22, tile)
    face('east', left, -11.28, -5.22, tile, mens ? () => drawTowels(kit, mats, '#9fc0cf', -1.7) : undefined)
    face('west', right, -11.28, mens ? -5.22 : -8.62, tile)
    if (!mens) face('west', right, -8.18, -5.22, tile, () => drawTowels(kit, mats, '#ecc7d1', 0.1))
    const door = mens ? [-5.14, -3.26] : [0.46, 2.34]
    face('north', -5.075, room.minX + 0.22, door[0]!, tile)
    face('north', -5.075, door[1]!, room.maxX - 0.22, tile)
  }

  // --- Storage and cleaning service ---
  face('south', -11.4, -16.28, -11.62, store)
  face('east', -16.4, -11.28, -5.22, store)
  face('west', -11.475, -11.28, -5.22, store)
  face('north', -5.075, -16.28, -14.94, store, () => frame(0, 0.94, 0.7, 4))
  face('north', -5.075, -13.06, -11.62, store, () => drawKeyCabinet(kit, mats))
  face('south', -11.4, -11.18, -7.62, utility)
  face('east', -11.325, -11.28, -5.22, utility)
  face('west', -7.475, -11.28, -5.22, utility)
  face('north', -5.075, -11.18, -10.34, utility, () => sconce(0))
  face('north', -5.075, -8.46, -7.62, utility, () => drawKeyCabinet(kit, mats))

  // --- Minimarket ---
  face('south', -11.4, 10.22, 16.28, shop)
  face('east', 10.1, -11.28, -8.62, shop)

  // --- Outside ---
  for (const [a, b] of [[-16.28, -11.62], [-11.18, -7.62], [-7.18, -1.32], [-0.88, 4.98], [5.42, 9.78], [10.22, 16.28]] as const) {
    face('north', -11.6, a, b, null, (length) => {
      drawCladding(kit, mats, glow, length)
      if (a === 5.42) drawSignPlate(kit, mats, 'MY OFFICE', 0, 2.3, 3)
      if (a === 10.22) for (const x of [-1.7, 1.7]) drawCondenser(kit, x, 1.35)
      if (a === -16.28) for (const x of [-1, 1]) drawCondenser(kit, x, 1.35)
    })
  }
  face('west', -16.6, -11.28, -5.22, null, (length) => {
    drawCladding(kit, mats, glow, length)
    drawSignPlate(kit, mats, 'ASRAMA', 0, 2.3, 3)
  })

  // Curtains at the dormitory windows, gathered beside the pillars and out of the way of desks and beds
  for (const side of [-1, 1]) {
    const x = side < 0 ? -16.27 : 16.35
    const color = side < 0 ? '#5f7886' : '#d9b3bb'
    kit.cyl(mats.brassAccent, 0.012, 0.012, 8.6, [x, 3.02, 4.3], { rot: [Math.PI / 2, 0, 0], seg: 8 })
    for (const z of [0.25, 4.1, 4.85, 7.6]) {
      for (let i = 0; i < 6; i += 1) kit.cyl(color, 0.036, 0.05, 2.9, [x + (i % 2 ? 0.02 : -0.02), 1.55, z + i * 0.068], { seg: 9, cast: i % 2 === 0 })
      kit.box(mats.brassAccent, [0.12, 0.03, 0.4], [x, 1.2, z + 0.17], { r: 0.01 })
    }
  }

  // --- Air conditioners, bins, extinguishers ---
  drawWallAc(kit, -4.075, 2.8, 3.2, -Math.PI / 2)
  drawWallAc(kit, 7.575, 2.8, 4.6, Math.PI / 2)
  drawWallAc(kit, -3.925, 2.8, 0.1, Math.PI / 2)
  drawWallAc(kit, 10.1, 2.85, -9.9, Math.PI / 2)
  drawBin(kit, 4.7, -4.65, '#4a525b')
  drawBin(kit, -3.7, 4.75, '#2f6b57')
  drawExtinguisher(kit, 4.72, 0.35, -4.92, 0)
  drawExtinguisher(kit, 15.9, 0.35, -2.28, Math.PI)
  return kit.build('upper_decor')
}

/** Two floating shelves with books, a trailing plant, and a trophy. */
function drawShelf(kit: Kit, mats: PaletteMaterials, seed: number): void {
  for (const [row, y] of [1.55, 2.05].entries()) {
    kit.box(mats.oak, [1.1, 0.035, 0.2], [0, y, 0.1], { r: 0.006, cast: true })
    for (let i = 0; i < 9; i += 1) {
      const h = 0.18 + ((i * 7 + seed + row * 3) % 5) * 0.022
      kit.box(['#274c77', '#8c2f39', '#2e6f58', '#b7791f', '#e9e2d2', '#5b3a5e', '#c65d3b'][(i * 3 + seed + row) % 7]!, [0.035, h, 0.14], [(row ? 0.1 : -0.45) + i * 0.04, y + 0.018 + h / 2, 0.1])
    }
    const x = row ? -0.3 : 0.3
    kit.lathe(mats.ceramicWhite, [[0, 0], [0.05, 0], [0.065, 0.09], [0, 0.08]], [x, y + 0.018, 0.1], { seg: 14 })
    for (let i = 0; i < 12; i += 1) kit.leaf(['#2f6b45', '#4c8f5f'][i % 2]!, 0.16, 0.09, [x, y + 0.1, 0.1], 1 + (i % 3) * 0.35, i * 2.4)
  }
}

function drawTowels(kit: Kit, mats: PaletteMaterials, color: string, x: number): void {
  kit.cyl(mats.brassAccent, 0.012, 0.012, 1.7, [x, 1.62, 0.08], { rot: [0, 0, Math.PI / 2], seg: 10 })
  for (const side of [-1, 1]) kit.box(mats.brassAccent, [0.03, 0.03, 0.08], [x + side * 0.8, 1.62, 0.04])
  for (let i = 0; i < 4; i += 1) kit.box(i % 2 ? '#ffffff' : color, [0.32, 0.72, 0.045], [x - 0.6 + i * 0.4, 1.28, 0.08], { r: 0.018, cast: true })
}

function drawKeyCabinet(kit: Kit, mats: PaletteMaterials): void {
  kit.box('#59636c', [0.5, 0.6, 0.09], [0, 1.95, 0.045], { r: 0.01, cast: true })
  kit.box('#dfe5e8', [0.44, 0.54, 0.006], [0, 1.95, 0.092])
  for (let i = 0; i < 12; i += 1) {
    const [x, y] = [-0.15 + (i % 4) * 0.1, 2.11 - Math.floor(i / 4) * 0.16]
    kit.cyl(mats.brassAccent, 0.016, 0.016, 0.006, [x, y, 0.1], { rot: [Math.PI / 2, 0, 0], seg: 10 })
    kit.box(['#c2382b', '#2d7dd2', '#3f9b63'][i % 3]!, [0.03, 0.055, 0.006], [x, y - 0.045, 0.1], { r: 0.003 })
  }
}
