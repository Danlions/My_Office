import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { McpHealthStatus } from '../domain/types'
import { MEETING_TABLE, stationOffsetX, WORKBENCH } from '../data/officeLayout'
import {
  acousticWoodTexture,
  framedArtTexture,
  furnitureWoodTexture,
  mcpTelemetryTexture,
  researchPinboardTexture,
  slidePreviewTexture,
  staticScreenTexture,
  timelineScreenTexture,
  wallClockTexture,
  whiteboardTexture,
} from './textures'

const roundedGeomCache = new Map<string, THREE.BufferGeometry>()
const sharedPrimitiveCache = new Map<string, THREE.BufferGeometry>()

export function getRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.03,
): THREE.BufferGeometry {
  const key = `${width.toFixed(3)}x${height.toFixed(3)}x${depth.toFixed(3)}:${radius.toFixed(3)}`
  const cached = roundedGeomCache.get(key)
  if (cached) return cached
  const safeRadius = Math.min(radius, width / 2 - 0.002, height / 2 - 0.002, depth / 2 - 0.002)
  // 1 segment gives crisp beveled edges with ~60% fewer triangles than 2 segments
  const geom = new RoundedBoxGeometry(width, height, depth, 1, Math.max(0.002, safeRadius))
  roundedGeomCache.set(key, geom)
  return geom
}

function getCachedCylinder(
  rTop: number,
  rBot: number,
  h: number,
  segs = 10,
): THREE.BufferGeometry {
  const key = `cyl:${rTop.toFixed(3)}:${rBot.toFixed(3)}:${h.toFixed(3)}:${segs}`
  const existing = sharedPrimitiveCache.get(key)
  if (existing) return existing
  const geom = new THREE.CylinderGeometry(rTop, rBot, h, segs)
  sharedPrimitiveCache.set(key, geom)
  return geom
}

function getCachedIco(radius: number, detail = 0): THREE.BufferGeometry {
  const key = `ico:${radius.toFixed(3)}:${detail}`
  const existing = sharedPrimitiveCache.get(key)
  if (existing) return existing
  const geom = new THREE.IcosahedronGeometry(radius, detail)
  sharedPrimitiveCache.set(key, geom)
  return geom
}

export function disposeRoundedGeometryCache(): void {
  for (const geom of roundedGeomCache.values()) {
    geom.dispose()
  }
  roundedGeomCache.clear()
  for (const geom of sharedPrimitiveCache.values()) {
    geom.dispose()
  }
  sharedPrimitiveCache.clear()
}

export function makeRoundedMesh(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
  radius = 0.03,
  castShadow = true,
  receiveShadow = true,
  name?: string,
): THREE.Mesh {
  const mesh = new THREE.Mesh(getRoundedBoxGeometry(width, height, depth, radius), material)
  mesh.castShadow = castShadow
  mesh.receiveShadow = receiveShadow
  if (name) mesh.name = name
  return mesh
}

export interface PaletteMaterials {
  oak: THREE.MeshStandardMaterial
  oakDark: THREE.MeshStandardMaterial
  walnut: THREE.MeshStandardMaterial
  drawer: THREE.MeshStandardMaterial
  metal: THREE.MeshStandardMaterial
  charcoal: THREE.MeshStandardMaterial
  brassAccent: THREE.MeshStandardMaterial
  marbleLight: THREE.MeshStandardMaterial
  slateNavy: THREE.MeshStandardMaterial
  leatherDark: THREE.MeshStandardMaterial
  glass: THREE.MeshStandardMaterial
  glassFrosted: THREE.MeshStandardMaterial
  chairFabric: THREE.MeshStandardMaterial
  creamFabric: THREE.MeshStandardMaterial
  sofaFabric: THREE.MeshStandardMaterial
  ceramicWhite: THREE.MeshStandardMaterial
  waterBlue: THREE.MeshStandardMaterial
  sageAccent: THREE.MeshStandardMaterial
  steelGrey: THREE.MeshStandardMaterial
  leafGreen: THREE.MeshStandardMaterial
  potTerracotta: THREE.MeshStandardMaterial
  coffee: THREE.MeshStandardMaterial
  ledGreen: THREE.MeshStandardMaterial
  ledRed: THREE.MeshStandardMaterial
  studioLightGlow: THREE.MeshStandardMaterial
  bookPalette: THREE.MeshStandardMaterial[]
  hitboxInvisible: THREE.MeshBasicMaterial
}

export function createOfficeMaterials(): PaletteMaterials {
  const bookColors = ['#1d4ed8', '#b91c1c', '#15803d', '#b45309', '#475569']
  return {
    oak: new THREE.MeshStandardMaterial({
      map: furnitureWoodTexture('oak'),
      roughness: 0.52,
      metalness: 0.02,
    }),
    oakDark: new THREE.MeshStandardMaterial({
      map: furnitureWoodTexture('oakDark'),
      roughness: 0.56,
      metalness: 0.02,
    }),
    walnut: new THREE.MeshStandardMaterial({
      map: furnitureWoodTexture('walnut'),
      roughness: 0.48,
      metalness: 0.03,
    }),
    drawer: new THREE.MeshStandardMaterial({ color: '#a9794c', roughness: 0.62 }),
    metal: new THREE.MeshStandardMaterial({ color: '#788696', roughness: 0.32, metalness: 0.62 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#1e242b', roughness: 0.48, metalness: 0.2 }),
    brassAccent: new THREE.MeshStandardMaterial({ color: '#c8a35a', roughness: 0.3, metalness: 0.72 }),
    marbleLight: new THREE.MeshStandardMaterial({ color: '#edeae4', roughness: 0.28, metalness: 0.05 }),
    slateNavy: new THREE.MeshStandardMaterial({ color: '#273545', roughness: 0.78 }),
    leatherDark: new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.52 }),
    glass: new THREE.MeshStandardMaterial({
      color: '#c3ddea',
      transparent: true,
      opacity: 0.34,
      roughness: 0.05,
      metalness: 0.06,
      depthWrite: false,
    }),
    glassFrosted: new THREE.MeshStandardMaterial({
      color: '#e6eff4',
      transparent: true,
      opacity: 0.5,
      roughness: 0.4,
      metalness: 0.04,
      depthWrite: false,
    }),
    chairFabric: new THREE.MeshStandardMaterial({ color: '#dcd7ce', roughness: 0.85 }),
    creamFabric: new THREE.MeshStandardMaterial({ color: '#d4cec2', roughness: 0.86 }),
    sofaFabric: new THREE.MeshStandardMaterial({ color: '#334252', roughness: 0.9 }),
    ceramicWhite: new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.38 }),
    waterBlue: new THREE.MeshStandardMaterial({
      color: '#5ec8e5',
      transparent: true,
      opacity: 0.72,
      roughness: 0.15,
    }),
    sageAccent: new THREE.MeshStandardMaterial({ color: '#2e6f58', roughness: 0.65 }),
    steelGrey: new THREE.MeshStandardMaterial({ color: '#5f6b78', roughness: 0.42, metalness: 0.3 }),
    leafGreen: new THREE.MeshStandardMaterial({ color: '#356f49', roughness: 0.8 }),
    potTerracotta: new THREE.MeshStandardMaterial({ color: '#3e3b37', roughness: 0.82 }),
    coffee: new THREE.MeshStandardMaterial({ color: '#3b2415', roughness: 0.4 }),
    ledGreen: new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#10b981',
      emissiveIntensity: 1.15,
      roughness: 0.24,
    }),
    ledRed: new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 1.5,
      roughness: 0.22,
    }),
    studioLightGlow: new THREE.MeshStandardMaterial({
      color: '#fffdf7',
      emissive: '#fff4d6',
      emissiveIntensity: 1.15,
      roughness: 0.2,
    }),
    bookPalette: bookColors.map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.75 }),
    ),
    hitboxInvisible: new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  }
}

export interface ChairPlacement {
  x: number
  z: number
  rotationY: number
}

/**
 * Renders many identical static office chairs using only 4 InstancedMeshes total
 * (drastically reducing WebGL draw calls for the 20-seat Meeting Room & 15-seat Auditorium).
 */
export function buildInstancedChairs(
  mats: PaletteMaterials,
  fabricMat: THREE.Material,
  placements: readonly ChairPlacement[],
  name: string,
): THREE.Group {
  const group = new THREE.Group()
  group.name = name
  const count = placements.length
  if (count === 0) return group

  const seatInst = new THREE.InstancedMesh(getRoundedBoxGeometry(0.46, 0.08, 0.44, 0.03), fabricMat, count)
  const backInst = new THREE.InstancedMesh(getRoundedBoxGeometry(0.44, 0.52, 0.075, 0.03), fabricMat, count)
  const postInst = new THREE.InstancedMesh(getCachedCylinder(0.032, 0.032, 0.4, 8), mats.metal, count)
  const baseInst = new THREE.InstancedMesh(getCachedCylinder(0.22, 0.24, 0.04, 10), mats.charcoal, count)

  seatInst.receiveShadow = true
  backInst.receiveShadow = true

  const dummy = new THREE.Object3D()
  placements.forEach((p, idx) => {
    const sin = Math.sin(p.rotationY)
    const cos = Math.cos(p.rotationY)

    dummy.rotation.set(0, p.rotationY, 0)
    dummy.scale.set(1, 1, 1)

    dummy.position.set(p.x, 0.48, p.z)
    dummy.updateMatrix()
    seatInst.setMatrixAt(idx, dummy.matrix)

    // Backrest offset (0, 0.78, +0.19) in local chair space rotated around Y
    dummy.position.set(p.x + sin * 0.19, 0.78, p.z + cos * 0.19)
    dummy.updateMatrix()
    backInst.setMatrixAt(idx, dummy.matrix)

    dummy.position.set(p.x, 0.24, p.z)
    dummy.updateMatrix()
    postInst.setMatrixAt(idx, dummy.matrix)

    dummy.position.set(p.x, 0.03, p.z)
    dummy.updateMatrix()
    baseInst.setMatrixAt(idx, dummy.matrix)
  })

  seatInst.instanceMatrix.needsUpdate = true
  backInst.instanceMatrix.needsUpdate = true
  postInst.instanceMatrix.needsUpdate = true
  baseInst.instanceMatrix.needsUpdate = true

  group.add(seatInst, backInst, postInst, baseInst)
  return group
}

export function buildOfficeChair(
  mats: PaletteMaterials,
  fabricMat: THREE.Material = mats.chairFabric,
  rotationY = 0,
  castShadow = false,
): THREE.Group {
  const group = new THREE.Group()
  group.rotation.y = rotationY

  const seat = makeRoundedMesh(0.46, 0.08, 0.44, fabricMat, 0.03, castShadow, true)
  seat.position.y = 0.48
  group.add(seat)

  const backrest = makeRoundedMesh(0.44, 0.52, 0.075, fabricMat, 0.03, castShadow, true)
  backrest.position.set(0, 0.78, 0.19)
  group.add(backrest)

  const post = new THREE.Mesh(getCachedCylinder(0.032, 0.032, 0.4, 8), mats.metal)
  post.position.y = 0.24
  group.add(post)

  const base = new THREE.Mesh(getCachedCylinder(0.22, 0.24, 0.04, 10), mats.charcoal)
  base.position.y = 0.03
  group.add(base)

  return group
}

export function buildStaticDesk(
  mats: PaletteMaterials,
  options: { width?: number; depth?: number; withMonitor?: boolean; dualMonitor?: boolean; walnut?: boolean } = {},
): THREE.Group {
  const w = options.width ?? 1.9
  const d = options.depth ?? 0.95
  const group = new THREE.Group()

  const top = makeRoundedMesh(w, 0.07, d, options.walnut ? mats.walnut : mats.oak, 0.025, true, true)
  top.position.y = 0.74
  group.add(top)

  const pedestal = makeRoundedMesh(0.42, 0.68, d - 0.1, options.walnut ? mats.charcoal : mats.drawer, 0.02, false, true)
  pedestal.position.set(w / 2 - 0.24, 0.35, 0)
  group.add(pedestal)

  const leftLeg = makeRoundedMesh(0.07, 0.7, d - 0.12, mats.charcoal, 0.02, false, true)
  leftLeg.position.set(-w / 2 + 0.08, 0.35, 0)
  group.add(leftLeg)

  const keyboard = makeRoundedMesh(0.52, 0.025, 0.17, mats.charcoal, 0.008, false, false)
  keyboard.position.set(0, 0.79, 0.18)
  group.add(keyboard)

  if (options.withMonitor !== false) {
    const offsets = options.dualMonitor ? [-0.46, 0.46] : [0]
    const screenMat = new THREE.MeshStandardMaterial({ map: staticScreenTexture(), roughness: 0.26 })
    for (const ox of offsets) {
      const bezel = makeRoundedMesh(0.82, 0.48, 0.04, mats.charcoal, 0.015, false, false)
      bezel.position.set(ox, 1.14, -0.24)
      group.add(bezel)

      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.42), screenMat)
      screen.position.set(ox, 1.14, -0.218)
      group.add(screen)
    }
  }

  return group
}

export function buildWall(
  from: [number, number],
  to: [number, number],
  height: number,
  wallMat: THREE.Material,
  capMat: THREE.Material,
  thickness = 0.24,
  name?: string,
): THREE.Group {
  const [x1, z1] = from
  const [x2, z2] = to
  const len = Math.hypot(x2 - x1, z2 - z1)
  const angle = Math.atan2(z2 - z1, x2 - x1)

  const group = new THREE.Group()
  if (name) group.name = name
  group.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2)
  group.rotation.y = -angle

  const body = makeRoundedMesh(len + thickness, height, thickness, wallMat, 0.02, true, true)
  body.position.y = height / 2
  group.add(body)

  const cap = makeRoundedMesh(len + thickness + 0.02, 0.06, thickness + 0.04, capMat, 0.01, false, true)
  cap.position.y = height + 0.025
  group.add(cap)

  return group
}

export function buildGlassPartition(
  from: [number, number],
  to: [number, number],
  height: number,
  mats: PaletteMaterials,
  panels = 3,
  name?: string,
): THREE.Group {
  const [x1, z1] = from
  const [x2, z2] = to
  const len = Math.hypot(x2 - x1, z2 - z1)
  const angle = Math.atan2(z2 - z1, x2 - x1)

  const group = new THREE.Group()
  if (name) group.name = name
  group.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2)
  group.rotation.y = -angle

  const bottomBar = makeRoundedMesh(len, 0.09, 0.08, mats.charcoal, 0.01, false, true)
  bottomBar.position.y = 0.045
  group.add(bottomBar)

  const topBar = makeRoundedMesh(len, 0.09, 0.08, mats.charcoal, 0.01, false, false)
  topBar.position.y = height - 0.045
  group.add(topBar)

  // One vertical mullion per glass panel so long runs read as real glazing,
  // not as a bare floating frame.
  const postCount = Math.max(2, Math.min(panels, 12))
  for (let i = 0; i <= postCount; i += 1) {
    const px = -len / 2 + (i / postCount) * len
    const post = makeRoundedMesh(0.06, height, 0.08, mats.charcoal, 0.01, false, false)
    post.position.set(px, height / 2, 0)
    group.add(post)
  }

  const pane = makeRoundedMesh(Math.max(0.08, len - 0.04), height - 0.16, 0.028, mats.glass, 0.005, false, false)
  pane.position.y = height / 2
  group.add(pane)

  if (len > 0.6 && height > 1.8) {
    const frostBand = makeRoundedMesh(len - 0.06, 0.34, 0.032, mats.glassFrosted, 0.004, false, false)
    frostBand.position.y = 1.25
    group.add(frostBand)
  }

  return group
}

export function buildPlant(mats: PaletteMaterials, scale = 1): THREE.Group {
  const group = new THREE.Group()
  group.scale.setScalar(scale)

  const pot = new THREE.Mesh(getCachedCylinder(0.2, 0.15, 0.38, 10), mats.potTerracotta)
  pot.position.y = 0.19
  pot.receiveShadow = true
  group.add(pot)

  const foliageOffsets: [number, number, number, number][] = [
    [0, 0.62, 0, 0.25],
    [-0.14, 0.54, 0.1, 0.18],
    [0.14, 0.56, -0.08, 0.18],
  ]
  for (const [fx, fy, fz, r] of foliageOffsets) {
    const leaf = new THREE.Mesh(getCachedIco(r, 0), mats.leafGreen)
    leaf.position.set(fx, fy, fz)
    group.add(leaf)
  }
  return group
}

export function buildBookshelf(mats: PaletteMaterials, rotationY = 0): THREE.Group {
  const group = new THREE.Group()
  group.rotation.y = rotationY

  const frame = makeRoundedMesh(1.35, 1.65, 0.36, mats.walnut, 0.025, true, true)
  frame.position.y = 0.825
  group.add(frame)

  for (let shelf = 0; shelf < 3; shelf += 1) {
    const sy = 0.38 + shelf * 0.45
    const bookMat = mats.bookPalette[shelf % mats.bookPalette.length]!
    const bookBlock = makeRoundedMesh(1.06, 0.24, 0.2, bookMat, 0.01, false, false)
    bookBlock.position.set(0, sy - 0.02, 0.12)
    group.add(bookBlock)
  }
  return group
}

export function buildFilingCabinets(mats: PaletteMaterials, count = 3): THREE.Group {
  const group = new THREE.Group()
  group.name = 'docs_cabinets'
  for (let i = 0; i < count; i += 1) {
    const cabinet = makeRoundedMesh(0.56, 1.5, 0.9, mats.steelGrey, 0.025, true, true)
    cabinet.position.set(0, 0.75, i * 0.98)
    group.add(cabinet)
  }
  return group
}

export function buildGalonDispenser(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'pantry_galon'

  const body = makeRoundedMesh(0.42, 0.98, 0.42, mats.ceramicWhite, 0.025, true, true)
  body.position.y = 0.49
  group.add(body)

  const jug = new THREE.Mesh(getCachedCylinder(0.16, 0.16, 0.44, 12), mats.waterBlue)
  jug.position.y = 1.2
  group.add(jug)

  return group
}

export function buildPantryCounter(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'pantry_counter'

  const base = makeRoundedMesh(3.4, 0.9, 0.66, mats.walnut, 0.025, true, true)
  base.position.y = 0.45
  group.add(base)

  const counterTop = makeRoundedMesh(3.48, 0.07, 0.72, mats.marbleLight, 0.02, false, true)
  counterTop.position.y = 0.935
  group.add(counterTop)

  const espressoBody = makeRoundedMesh(0.56, 0.42, 0.38, mats.charcoal, 0.025, false, false)
  espressoBody.position.set(-0.98, 1.18, -0.05)
  group.add(espressoBody)

  const espressoTrim = makeRoundedMesh(0.52, 0.08, 0.03, mats.brassAccent, 0.008, false, false)
  espressoTrim.position.set(-0.98, 1.32, 0.15)
  group.add(espressoTrim)

  const sink = makeRoundedMesh(0.76, 0.03, 0.44, mats.metal, 0.01, false, true)
  sink.position.set(0.92, 0.98, 0)
  group.add(sink)

  const faucetPost = new THREE.Mesh(getCachedCylinder(0.02, 0.02, 0.28, 8), mats.metal)
  faucetPost.position.set(0.92, 1.11, -0.22)
  group.add(faucetPost)

  return group
}

export function buildPantryIsland(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'pantry_island'

  const base = makeRoundedMesh(2.6, 0.92, 0.84, mats.slateNavy, 0.03, true, true)
  base.position.y = 0.46
  group.add(base)

  const top = makeRoundedMesh(2.74, 0.08, 1.0, mats.marbleLight, 0.025, false, true)
  top.position.y = 0.96
  group.add(top)

  for (const sx of [-0.8, 0, 0.8]) {
    const stool = new THREE.Group()
    stool.position.set(sx, 0, 0.62)
    const stem = new THREE.Mesh(getCachedCylinder(0.03, 0.03, 0.64, 8), mats.charcoal)
    stem.position.y = 0.32
    stool.add(stem)
    const cushion = new THREE.Mesh(getCachedCylinder(0.19, 0.19, 0.07, 12), mats.oak)
    cushion.position.y = 0.66
    stool.add(cushion)
    group.add(stool)
  }

  return group
}

export function buildFridge(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'pantry_fridge'

  const body = makeRoundedMesh(0.86, 1.92, 0.78, mats.steelGrey, 0.04, true, true)
  body.position.y = 0.96
  group.add(body)

  for (const hx of [-0.07, 0.07]) {
    const handle = makeRoundedMesh(0.025, 0.56, 0.04, mats.metal, 0.01, false, false)
    handle.position.set(hx, 1.18, 0.41)
    group.add(handle)
  }

  return group
}

export interface McpRackHandle {
  mcpId: string
  group: THREE.Group
  hitbox: THREE.Mesh
  ledMeshes: THREE.Mesh[]
  beaconMesh: THREE.Mesh
  setStatus: (status: McpHealthStatus) => void
}

/**
 * Interactive MCP Server Rack inside Ruangan Server.
 * Clearly shows emerald-green LEDs & top beacon when Healthy, or red alert LEDs & beacon when Error.
 */
export function buildMcpServerRack(
  mats: PaletteMaterials,
  mcpId: string,
  initialStatus: McpHealthStatus,
): McpRackHandle {
  const group = new THREE.Group()
  group.name = `mcp_rack_${mcpId}`

  const frame = makeRoundedMesh(0.88, 2.08, 0.74, mats.charcoal, 0.03, true, true)
  frame.position.y = 1.04
  group.add(frame)

  // Top status beacon bar visible from overview camera
  const beaconMesh = makeRoundedMesh(
    0.78,
    0.09,
    0.62,
    initialStatus === 'healthy' ? mats.ledGreen : mats.ledRed,
    0.02,
    false,
    false,
  )
  beaconMesh.position.set(0, 2.12, 0)
  group.add(beaconMesh)

  const ledMeshes: THREE.Mesh[] = []
  for (let u = 0; u < 5; u += 1) {
    const blade = makeRoundedMesh(0.74, 0.22, 0.04, mats.steelGrey, 0.01, false, false)
    blade.position.set(0, 0.36 + u * 0.34, 0.37)
    group.add(blade)

    const led = makeRoundedMesh(
      0.22,
      0.035,
      0.02,
      initialStatus === 'healthy' ? mats.ledGreen : mats.ledRed,
      0.005,
      false,
      false,
    )
    led.position.set(-0.2, 0.36 + u * 0.34, 0.395)
    group.add(led)
    ledMeshes.push(led)
  }

  // Lightweight single raycast hitbox for fast picking
  const hitbox = new THREE.Mesh(
    getRoundedBoxGeometry(0.98, 2.25, 0.86, 0.02),
    mats.hitboxInvisible,
  )
  hitbox.position.y = 1.12
  hitbox.userData.mcpId = mcpId
  group.add(hitbox)

  const setStatus = (status: McpHealthStatus) => {
    const nextMat = status === 'healthy' ? mats.ledGreen : mats.ledRed
    beaconMesh.material = nextMat
    for (const led of ledMeshes) {
      led.material = nextMat
    }
  }

  return { mcpId, group, hitbox, ledMeshes, beaconMesh, setStatus }
}

export function buildMcpTelemetryBoard(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'mcp_telemetry_board'
  const bezel = makeRoundedMesh(2.4, 1.35, 0.07, mats.charcoal, 0.02, false, false)
  group.add(bezel)
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 1.22),
    new THREE.MeshStandardMaterial({
      map: mcpTelemetryTexture(),
      emissiveMap: mcpTelemetryTexture(),
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.45,
      roughness: 0.22,
    }),
  )
  screen.position.z = 0.04
  group.add(screen)
  return group
}

export function buildPrinterStation(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'docs_printer'

  const cabinet = makeRoundedMesh(0.95, 0.78, 0.52, mats.walnut, 0.02, false, true)
  cabinet.position.y = 0.39
  group.add(cabinet)

  const printer = makeRoundedMesh(0.56, 0.28, 0.4, mats.ceramicWhite, 0.02, false, false)
  printer.position.set(0, 0.92, 0)
  group.add(printer)

  return group
}

/**
 * Main Meeting Room 20-seat executive conference table placed in world space.
 * Chairs sit at EXACT `MEETING_SEATS` coordinates so all 20 offline agents align seamlessly.
 */
export function buildLargeMeetingTable(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'meeting_furniture'

  const { width, depth } = MEETING_TABLE
  const tableTop = makeRoundedMesh(width, 0.09, depth, mats.walnut, 0.3, true, true)
  tableTop.position.set(0, 0.74, 0)
  group.add(tableTop)

  const brassInlay = makeRoundedMesh(width - 1.2, 0.015, 0.24, mats.brassAccent, 0.005, false, false)
  brassInlay.position.set(0, 0.79, 0)
  group.add(brassInlay)

  for (const bx of [-width / 2 + 0.8, 0, width / 2 - 0.8]) {
    const base = new THREE.Mesh(getCachedCylinder(0.16, 0.24, 0.7, 12), mats.charcoal)
    base.position.set(bx, 0.35, 0)
    group.add(base)
  }

  return group
}

export function buildAuditorium(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'auditorium_hall'

  // Raised warm timber stage at north end (X = +8.6 .. +21.0, Z = -13.6 .. -11.5)
  const stage = makeRoundedMesh(11.8, 0.28, 2.0, mats.walnut, 0.03, true, true)
  stage.position.set(14.8, 0.14, -12.55)
  group.add(stage)

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(13.8, 3.0),
    new THREE.MeshStandardMaterial({ map: acousticWoodTexture([6, 1]), roughness: 0.72 }),
  )
  backdrop.position.set(14.3, 1.65, -13.82)
  group.add(backdrop)

  const screenBezel = makeRoundedMesh(7.2, 2.15, 0.09, mats.charcoal, 0.025, false, false, 'auditorium_screen')
  screenBezel.position.set(14.8, 1.85, -13.72)
  group.add(screenBezel)

  const screenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(6.92, 1.9),
    new THREE.MeshStandardMaterial({
      map: slidePreviewTexture(),
      emissiveMap: slidePreviewTexture(),
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.38,
      roughness: 0.22,
    }),
  )
  screenFace.position.set(14.8, 1.85, -13.66)
  group.add(screenFace)

  const podiumBase = makeRoundedMesh(0.68, 1.05, 0.52, mats.oakDark, 0.02, false, false)
  podiumBase.position.set(10.6, 0.8, -12.1)
  group.add(podiumBase)

  // 3 neat rows x 5 audience seats facing North toward stage (instanced into 4 draw calls total!)
  const rowZs = [-9.7, -8.3, -6.9]
  const colXs = [10.6, 12.6, 14.6, 16.6, 18.6]
  const audChairs: ChairPlacement[] = []
  for (const rz of rowZs) {
    for (const cx of colXs) {
      audChairs.push({ x: cx, z: rz, rotationY: 0 })
    }
  }
  group.add(buildInstancedChairs(mats, mats.slateNavy, audChairs, 'auditorium_chairs_instanced'))

  return group
}

export function buildBriefingCorner(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'orchestrator_briefing_corner'

  const top = new THREE.Mesh(getCachedCylinder(0.66, 0.66, 0.06, 16), mats.walnut)
  top.position.y = 0.74
  top.receiveShadow = true
  group.add(top)

  const stem = new THREE.Mesh(getCachedCylinder(0.08, 0.22, 0.7, 10), mats.charcoal)
  stem.position.y = 0.35
  group.add(stem)

  const c1 = buildOfficeChair(mats, mats.leatherDark, Math.PI * 0.25, false)
  c1.position.set(0.56, 0, 0.56)
  group.add(c1)

  const c2 = buildOfficeChair(mats, mats.leatherDark, -Math.PI * 0.75, false)
  c2.position.set(-0.56, 0, -0.56)
  group.add(c2)

  return group
}

export function buildStudioKeyLight(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'team_video_studio_light'

  const pole = new THREE.Mesh(getCachedCylinder(0.025, 0.03, 1.95, 8), mats.charcoal)
  pole.position.y = 0.98
  group.add(pole)

  const head = new THREE.Group()
  head.position.set(0, 1.95, 0)
  head.rotation.y = Math.PI * 0.35
  head.rotation.x = 0.25

  const hood = makeRoundedMesh(0.58, 0.44, 0.24, mats.charcoal, 0.02, false, false)
  head.add(hood)
  const diffuser = makeRoundedMesh(0.52, 0.38, 0.03, mats.studioLightGlow, 0.01, false, false)
  diffuser.position.z = 0.12
  head.add(diffuser)
  group.add(head)

  return group
}

export function buildTimelineSideMonitor(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  const bezel = makeRoundedMesh(0.76, 0.44, 0.04, mats.charcoal, 0.015, false, false)
  bezel.position.y = 0.32
  group.add(bezel)
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.38),
    new THREE.MeshStandardMaterial({
      map: timelineScreenTexture(),
      emissiveMap: timelineScreenTexture(),
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.4,
      roughness: 0.2,
    }),
  )
  screen.position.set(0, 0.32, 0.022)
  group.add(screen)
  return group
}

export function buildResearchPinboard(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'research_pinboard'
  const frame = makeRoundedMesh(2.4, 1.25, 0.06, mats.walnut, 0.015, false, false)
  group.add(frame)
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 1.12),
    new THREE.MeshStandardMaterial({ map: researchPinboardTexture(), roughness: 0.72 }),
  )
  board.position.z = -0.035
  board.rotation.y = Math.PI
  group.add(board)
  return group
}

export function buildCoffeeTable(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'lobby_coffee_table'

  const top = makeRoundedMesh(1.3, 0.06, 0.7, mats.marbleLight, 0.04, false, true)
  top.position.y = 0.42
  group.add(top)

  for (const [lx, lz] of [
    [-0.52, -0.25],
    [0.52, -0.25],
    [-0.52, 0.25],
    [0.52, 0.25],
  ] as const) {
    const leg = makeRoundedMesh(0.05, 0.4, 0.05, mats.brassAccent, 0.01, false, false)
    leg.position.set(lx, 0.2, lz)
    group.add(leg)
  }
  return group
}

export function buildCorporateReception(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'lobby_reception'

  const counterBase = makeRoundedMesh(3.2, 1.02, 0.76, mats.walnut, 0.06, true, true)
  counterBase.position.set(2.5, 0.51, 11.4)
  group.add(counterBase)

  const counterMarble = makeRoundedMesh(3.28, 0.1, 0.84, mats.marbleLight, 0.03, false, true)
  counterMarble.position.set(2.5, 1.05, 11.4)
  group.add(counterMarble)

  const brassStrip = makeRoundedMesh(3.0, 0.06, 0.03, mats.brassAccent, 0.008, false, false)
  brassStrip.position.set(2.5, 0.58, 11.79)
  group.add(brassStrip)

  const receptionMonitor = makeRoundedMesh(0.76, 0.46, 0.04, mats.charcoal, 0.015, false, false)
  receptionMonitor.position.set(2.2, 1.34, 11.32)
  group.add(receptionMonitor)

  const receptionChair = buildOfficeChair(mats, mats.leatherDark, Math.PI, false)
  receptionChair.position.set(2.3, 0, 10.65)
  group.add(receptionChair)

  return group
}

export function buildWallProps(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'office_wall_props'

  // Large executive whiteboard at the north side of the Meeting Room
  const wbFrame = makeRoundedMesh(4.4, 1.85, 0.07, mats.charcoal, 0.02, false, false, 'meeting_whiteboard')
  wbFrame.position.set(-5.2, 1.92, -11.1)
  group.add(wbFrame)

  const wbPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.22, 1.66),
    new THREE.MeshStandardMaterial({ map: whiteboardTexture(), roughness: 0.24 }),
  )
  wbPlane.position.set(-5.2, 1.92, -11.06)
  group.add(wbPlane)

  // Wall clock on the Server Room front wall, facing the cafe
  const clockDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 20),
    new THREE.MeshStandardMaterial({ map: wallClockTexture(), roughness: 0.3 }),
  )
  clockDisc.position.set(13.7, 2.48, -4.88)
  group.add(clockDisc)

  // Framed architectural art on the CEO Room east wall, facing west
  const artFrame = makeRoundedMesh(1.4, 0.95, 0.05, mats.walnut, 0.01, false, false)
  artFrame.rotation.y = -Math.PI / 2
  artFrame.position.set(-9.11, 2.2, -10.0)
  group.add(artFrame)

  const artPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.26, 0.82),
    new THREE.MeshStandardMaterial({ map: framedArtTexture(), roughness: 0.38 }),
  )
  artPlane.rotation.y = -Math.PI / 2
  artPlane.position.set(-9.145, 2.2, -10.0)
  group.add(artPlane)

  return group
}


/**
 * Gudang Arsip & File Manager: steel industrial shelving packed with labeled cardboard boxes,
 * wooden pallets with stacked archive cartons, and a warehouse hand-truck.
 * Uses InstancedMesh for boxes so 40+ boxes render in only 2 draw calls.
 */
export function buildArchiveWarehouseRacks(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'archive_warehouse_racks'

  const steelMat = mats.charcoal
  const shelfWoodMat = mats.oakDark
  const boxMat = new THREE.MeshStandardMaterial({ color: '#c89e6c', roughness: 0.78 })
  const boxDarkMat = new THREE.MeshStandardMaterial({ color: '#b08352', roughness: 0.82 })
  const labelMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 })

  const rackSpecs: { x: number; z: number; ry: number; width: number }[] = [
    { x: -21.15, z: 9.0, ry: Math.PI / 2, width: 2.8 },
    { x: -21.15, z: 12.1, ry: Math.PI / 2, width: 2.8 },
    { x: -16.6, z: 13.35, ry: 0, width: 2.6 },
  ]

  const boxMatrices: THREE.Matrix4[] = []
  const boxDarkMatrices: THREE.Matrix4[] = []
  const labelMatrices: THREE.Matrix4[] = []
  const dummy = new THREE.Object3D()

  for (const spec of rackSpecs) {
    const rack = new THREE.Group()
    rack.position.set(spec.x, 0, spec.z)
    rack.rotation.y = spec.ry

    const w = spec.width
    const d = 0.72
    const h = 2.25

    // 4 vertical steel uprights
    for (const sx of [-w / 2 + 0.04, w / 2 - 0.04]) {
      for (const sz of [-d / 2 + 0.04, d / 2 - 0.04]) {
        const post = makeRoundedMesh(0.06, h, 0.06, steelMat, 0.008, true, true)
        post.position.set(sx, h / 2, sz)
        rack.add(post)
      }
    }

    // 4 shelf tiers
    const tiers = [0.18, 0.78, 1.38, 1.98]
    for (const ty of tiers) {
      const board = makeRoundedMesh(w - 0.04, 0.04, d - 0.04, shelfWoodMat, 0.01, false, true)
      board.position.set(0, ty, 0)
      rack.add(board)
    }
    group.add(rack)

    // Populate each shelf tier with neat archive boxes
    rack.updateMatrixWorld(true)
    const cols = Math.floor((w - 0.25) / 0.52)
    tiers.forEach((ty, tierIdx) => {
      for (let c = 0; c < cols; c += 1) {
        const bx = -w / 2 + 0.36 + c * 0.52
        const bh = tierIdx === 3 ? 0.28 : 0.34
        const localPos = new THREE.Vector3(bx, ty + 0.02 + bh / 2, 0)
        localPos.applyEuler(new THREE.Euler(0, spec.ry, 0)).add(new THREE.Vector3(spec.x, 0, spec.z))

        dummy.position.copy(localPos)
        dummy.rotation.set(0, spec.ry, 0)
        dummy.scale.set(0.42, bh, 0.46)
        dummy.updateMatrix()
        if ((c + tierIdx) % 2 === 0) {
          boxMatrices.push(dummy.matrix.clone())
        } else {
          boxDarkMatrices.push(dummy.matrix.clone())
        }

        // Front white archive label strip
        const lblOffset = new THREE.Vector3(0, 0.03, 0.235).applyEuler(new THREE.Euler(0, spec.ry, 0))
        dummy.position.copy(localPos).add(lblOffset)
        dummy.scale.set(0.22, 0.1, 0.015)
        dummy.updateMatrix()
        labelMatrices.push(dummy.matrix.clone())
      }
    })
  }

  // Floor wooden pallet with stacked archive boxes in SW corner (-19.5, 12.8)
  const pallet = makeRoundedMesh(1.2, 0.11, 1.0, mats.oakDark, 0.01, false, true)
  pallet.position.set(-19.5, 0.055, 12.85)
  group.add(pallet)

  const palletBoxes: [number, number, number, number, number, number][] = [
    [-19.78, 0.31, 12.82, 0.48, 0.38, 0.48],
    [-19.22, 0.31, 12.82, 0.48, 0.38, 0.48],
    [-19.52, 0.69, 12.82, 0.5, 0.36, 0.48],
  ]
  palletBoxes.forEach(([px, py, pz, sx, sy, sz], idx) => {
    dummy.position.set(px, py, pz)
    dummy.rotation.set(0, idx * 0.08, 0)
    dummy.scale.set(sx, sy, sz)
    dummy.updateMatrix()
    boxMatrices.push(dummy.matrix.clone())
  })

  if (boxMatrices.length > 0) {
    const boxInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, boxMatrices.length)
    boxInst.castShadow = true
    boxInst.receiveShadow = true
    boxMatrices.forEach((m, i) => boxInst.setMatrixAt(i, m))
    boxInst.instanceMatrix.needsUpdate = true
    group.add(boxInst)
  }
  if (boxDarkMatrices.length > 0) {
    const boxDarkInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxDarkMat, boxDarkMatrices.length)
    boxDarkInst.castShadow = true
    boxDarkInst.receiveShadow = true
    boxDarkMatrices.forEach((m, i) => boxDarkInst.setMatrixAt(i, m))
    boxDarkInst.instanceMatrix.needsUpdate = true
    group.add(boxDarkInst)
  }
  if (labelMatrices.length > 0) {
    const lblInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), labelMat, labelMatrices.length)
    labelMatrices.forEach((m, i) => lblInst.setMatrixAt(i, m))
    lblInst.instanceMatrix.needsUpdate = true
    group.add(lblInst)
  }

  // Warehouse hand-truck / trolley parked near pallet (-18.4, 13.0)
  const trolley = new THREE.Group()
  trolley.position.set(-18.4, 0, 13.1)
  trolley.rotation.y = 0.35
  const plate = makeRoundedMesh(0.46, 0.03, 0.34, mats.metal, 0.005, false, true)
  plate.position.set(0, 0.08, 0.14)
  const frameL = makeRoundedMesh(0.04, 1.12, 0.04, mats.charcoal, 0.005, false, false)
  frameL.position.set(-0.18, 0.62, -0.02)
  const frameR = frameL.clone()
  frameR.position.x = 0.18
  const handleBar = makeRoundedMesh(0.4, 0.04, 0.04, mats.charcoal, 0.005, false, false)
  handleBar.position.set(0, 1.16, -0.02)
  trolley.add(plate, frameL, frameR, handleBar)
  group.add(trolley)

  return group
}

/**
 * Vertical oak wood slat wall (kisi kayu) + large flatscreen TV for the Meeting Room.
 */
export function buildWoodSlatWallWithTv(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'meeting_wood_slat_tv'

  // 26 vertical oak slats instanced in 1 draw call
  const slatCount = 26
  const slatInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.07, 2.75, 0.06),
    mats.oak,
    slatCount,
  )
  slatInst.castShadow = true
  slatInst.receiveShadow = true
  const dummy = new THREE.Object3D()
  for (let i = 0; i < slatCount; i += 1) {
    dummy.position.set(0, 1.4, -2.5 + i * 0.2)
    dummy.updateMatrix()
    slatInst.setMatrixAt(i, dummy.matrix)
  }
  slatInst.instanceMatrix.needsUpdate = true
  group.add(slatInst)

  // Large 75-inch conference TV mounted on the slat wall
  const tvFrame = makeRoundedMesh(0.07, 1.15, 2.1, mats.charcoal, 0.02, true, false)
  tvFrame.position.set(0.07, 1.72, 0)
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 1.0),
    new THREE.MeshStandardMaterial({
      map: slidePreviewTexture(),
      emissiveMap: slidePreviewTexture(),
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.42,
      roughness: 0.25,
    }),
  )
  tvScreen.rotation.y = Math.PI / 2
  tvScreen.position.set(0.11, 1.72, 0)
  group.add(tvFrame, tvScreen)

  return group
}

/**
 * Cozy Beanbag Lounge on woven jute/rami rug (placed cleanly in West Lobby lounge area).
 */
export function buildBeanbagLounge(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'beanbag_lounge'

  const bagColors = ['#2fa84f', '#e2582a', '#2d6fd6', '#f2c21b']
  const bagOffsets: [number, number, string][] = [
    [-1.1, -0.75, bagColors[0]!],
    [0.95, -0.8, bagColors[1]!],
    [-1.05, 0.75, bagColors[2]!],
    [1.0, 0.7, bagColors[3]!],
  ]

  bagOffsets.forEach(([bx, bz, hex]) => {
    const bag = new THREE.Mesh(
      getCachedIco(0.46, 1),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.88 }),
    )
    bag.scale.set(1.05, 0.68, 1.05)
    bag.position.set(bx, 0.31, bz)
    bag.castShadow = true
    bag.receiveShadow = true
    group.add(bag)
  })

  // Low round oak coffee table in center
  const top = new THREE.Mesh(getCachedCylinder(0.42, 0.42, 0.045, 16), mats.oak)
  top.position.set(0, 0.42, 0)
  top.castShadow = true
  top.receiveShadow = true
  const stem = new THREE.Mesh(getCachedCylinder(0.045, 0.045, 0.38, 10), mats.charcoal)
  stem.position.set(0, 0.21, 0)
  const base = new THREE.Mesh(getCachedCylinder(0.22, 0.22, 0.03, 12), mats.charcoal)
  base.position.set(0, 0.015, 0)
  group.add(top, stem, base)

  return group
}

/**
 * Modern Loft Elevator Bank landmark along the north corridor wall.
 */
export function buildElevatorBank(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'loft_elevator'

  const housing = makeRoundedMesh(2.6, 2.9, 0.36, mats.charcoal, 0.02, true, true)
  housing.position.set(0, 1.45, 0)
  group.add(housing)

  for (const dx of [-0.52, 0.52]) {
    const door = makeRoundedMesh(0.96, 2.35, 0.06, mats.metal, 0.01, false, true)
    door.position.set(dx, 1.18, 0.18)
    group.add(door)
  }

  const indicator = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.14, 0.04),
    new THREE.MeshBasicMaterial({ color: '#ff6a3d' }),
  )
  indicator.position.set(0, 2.58, 0.19)
  group.add(indicator)

  const callPanel = makeRoundedMesh(0.14, 0.24, 0.04, mats.charcoal, 0.01, false, false)
  callPanel.position.set(1.16, 1.18, 0.19)
  group.add(callPanel)

  return group
}

/**
 * Server Room technical extras: overhead cable tray, wall AC unit, badge reader, and fire extinguisher.
 */
export function buildServerRoomExtras(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'server_room_extras'

  // Overhead cable tray spanning above the 12 racks
  const tray = makeRoundedMesh(4.4, 0.08, 0.42, mats.charcoal, 0.01, false, false)
  tray.position.set(13.65, 2.38, -8.9)
  group.add(tray)

  // Wall-mounted precision AC unit on East wall
  const ac = makeRoundedMesh(0.42, 0.85, 1.6, mats.ceramicWhite, 0.04, true, false)
  ac.position.set(15.68, 2.7, -8.9)
  group.add(ac)

  // Door badge reader
  const reader = makeRoundedMesh(0.12, 0.2, 0.05, mats.charcoal, 0.01, false, false)
  reader.position.set(11.65, 1.32, -4.87)
  const readerLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), mats.ledGreen)
  readerLed.position.set(11.65, 1.38, -4.84)
  group.add(reader, readerLed)

  // Red fire extinguisher near entrance
  const tankMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.42 })
  const tank = new THREE.Mesh(getCachedCylinder(0.09, 0.09, 0.46, 12), tankMat)
  tank.position.set(12.1, 0.23, -4.78)
  group.add(tank)

  return group
}


/**
 * Steel-grid Loft Window Wall (like classic industrial loft studio perimeter on North & West).
 */
export function buildLoftWindowWall(
  from: [number, number],
  to: [number, number],
  height: number,
  mats: PaletteMaterials,
  windowGlassMat: THREE.Material,
  bays: number,
): THREE.Group {
  const group = new THREE.Group()
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const length = Math.hypot(dx, dz)
  const cx = (from[0] + to[0]) / 2
  const cz = (from[1] + to[1]) / 2
  const angle = Math.atan2(dz, dx)

  group.position.set(cx, 0, cz)
  group.rotation.y = -angle

  // Concrete perimeter columns + top beam + low concrete sill
  const bayW = length / bays
  for (let i = 0; i <= bays; i += 1) {
    const px = -length / 2 + i * bayW
    const col = makeRoundedMesh(0.36, height, 0.36, mats.steelGrey, 0.02, true, true)
    col.position.set(px, height / 2, 0)
    group.add(col)
  }

  const topBeam = makeRoundedMesh(length, 0.32, 0.36, mats.steelGrey, 0.02, true, true)
  topBeam.position.set(0, height - 0.16, 0)
  group.add(topBeam)

  const sill = makeRoundedMesh(length, 0.32, 0.28, mats.steelGrey, 0.02, true, true)
  sill.position.set(0, 0.16, 0)
  group.add(sill)

  // Glass panes + black steel mullions
  const paneH = height - 0.64
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(length - 0.4, paneH), windowGlassMat)
  glass.position.set(0, 0.32 + paneH / 2, 0)
  group.add(glass)

  // Horizontal steel mullions (2 tiers)
  for (const my of [1.35, 2.45]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(length - 0.3, 0.05, 0.09), mats.charcoal)
    bar.position.set(0, my, 0)
    group.add(bar)
  }

  // Vertical steel mullions (2 per bay, instanced)
  const vCount = bays * 2
  const vInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.05, paneH, 0.09),
    mats.charcoal,
    vCount,
  )
  const dummy = new THREE.Object3D()
  let idx = 0
  for (let b = 0; b < bays; b += 1) {
    const bayStart = -length / 2 + b * bayW
    for (const frac of [0.33, 0.67]) {
      dummy.position.set(bayStart + bayW * frac, 0.32 + paneH / 2, 0)
      dummy.updateMatrix()
      vInst.setMatrixAt(idx, dummy.matrix)
      idx += 1
    }
  }
  vInst.instanceMatrix.needsUpdate = true
  group.add(vInst)

  return group
}

/**
 * Sleek Loft Perimeter Glass Railing with oak base curb & black steel top rail (South & East edges).
 */
export function buildLoftGlassRailing(
  from: [number, number],
  to: [number, number],
  mats: PaletteMaterials,
): THREE.Group {
  const group = new THREE.Group()
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const length = Math.hypot(dx, dz)
  const cx = (from[0] + to[0]) / 2
  const cz = (from[1] + to[1]) / 2
  const angle = Math.atan2(dz, dx)

  group.position.set(cx, 0, cz)
  group.rotation.y = -angle

  const oakCurb = makeRoundedMesh(length, 0.34, 0.16, mats.oak, 0.02, true, true)
  oakCurb.position.set(0, 0.17, 0)
  group.add(oakCurb)

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.92), mats.glass)
  glass.position.set(0, 0.8, 0)
  group.add(glass)

  const topRail = makeRoundedMesh(length, 0.05, 0.08, mats.charcoal, 0.01, false, false)
  topRail.position.set(0, 1.28, 0)
  group.add(topRail)

  const postCount = Math.max(2, Math.floor(length / 2.4) + 1)
  const postInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.05, 0.94, 0.08),
    mats.charcoal,
    postCount,
  )
  const dummy = new THREE.Object3D()
  for (let i = 0; i < postCount; i += 1) {
    const px = -length / 2 + (i * length) / Math.max(1, postCount - 1)
    dummy.position.set(px, 0.8, 0)
    dummy.updateMatrix()
    postInst.setMatrixAt(i, dummy.matrix)
  }
  postInst.instanceMatrix.needsUpdate = true
  group.add(postInst)

  return group
}

/**
 * Long Work Bench with 6 dual-monitor workstations (open-plan loft style).
 * Each station: desk surface, dual monitors, keyboard, ergonomic chair, divider.
 */
/** Per-station screens; `statusScreen` shows the live status of the agent sitting there. */
export interface WorkBenchStation {
  statusScreen: THREE.Mesh
  sideScreen: THREE.Mesh
}

export interface WorkBenchHandle {
  group: THREE.Group
  stations: WorkBenchStation[]
}

export function buildWorkBench(
  mats: PaletteMaterials,
  stations = 6,
  facingNorth = true,
): WorkBenchHandle {
  const group = new THREE.Group()
  group.name = `workbench_${stations}stations`
  const stationScreens: WorkBenchStation[] = []

  const spacing = WORKBENCH.stationSpacing
  const benchW = WORKBENCH.width
  const benchD = WORKBENCH.depth
  const deskH = 0.74
  const deskThick = 0.04

  // Main desk surface (single long slab)
  const top = makeRoundedMesh(benchW, deskThick, benchD, mats.oak, 0.02, true, true)
  top.position.set(0, deskH, 0)
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  // Legs at ends + middle supports
  const legCount = Math.max(3, Math.floor(stations / 2) + 2)
  for (let i = 0; i < legCount; i += 1) {
    const px = -benchW / 2 + 0.2 + (i / Math.max(1, legCount - 1)) * (benchW - 0.4)
    const leg = makeRoundedMesh(0.07, deskH, benchD - 0.14, mats.charcoal, 0.02, false, true)
    leg.position.set(px, deskH / 2, 0)
    leg.castShadow = true
    leg.receiveShadow = true
    group.add(leg)
  }

  // Cable tray under desk
  const tray = makeRoundedMesh(benchW - 0.4, 0.08, 0.22, mats.charcoal, 0.01, false, false)
  tray.position.set(0, 0.52, 0)
  group.add(tray)

  // Per-station equipment
  for (let i = 0; i < stations; i += 1) {
    const sx = stationOffsetX(i, stations, spacing)
    const isNorth = facingNorth
    const monitorZ = isNorth ? -0.35 : 0.35
    const monitorRotY = isNorth ? 0 : Math.PI

    // Monitor arms (dual)
    const armBase = makeRoundedMesh(0.12, 0.06, 0.12, mats.charcoal, 0.01, false, false)
    armBase.position.set(sx - 0.35, deskH + 0.03, monitorZ)
    group.add(armBase)
    const armBase2 = armBase.clone()
    armBase2.position.set(sx + 0.35, deskH + 0.03, monitorZ)
    group.add(armBase2)

    // Dual monitors: a housing (visible from behind) plus a front-facing screen
    const addMonitor = (dx: number, material: THREE.Material): THREE.Mesh => {
      const monitor = new THREE.Group()
      monitor.position.set(sx + dx, deskH + 0.44, monitorZ)
      monitor.rotation.order = 'YXZ'
      monitor.rotation.set(-0.15, monitorRotY, 0)
      const housing = makeRoundedMesh(0.62, 0.42, 0.04, mats.charcoal, 0.01, false, false)
      const neck = makeRoundedMesh(0.05, 0.24, 0.04, mats.charcoal, 0.01, false, false)
      neck.position.set(0, -0.3, -0.02)
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.36), material)
      screen.position.z = 0.024
      monitor.add(housing, neck, screen)
      group.add(monitor)
      return screen
    }
    const statusScreen = addMonitor(
      -0.35,
      new THREE.MeshStandardMaterial({
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.16,
        roughness: 0.25,
      }),
    )
    const sideScreen = addMonitor(
      0.35,
      new THREE.MeshStandardMaterial({
        map: slidePreviewTexture(),
        emissiveMap: slidePreviewTexture(),
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.35,
        roughness: 0.25,
      }),
    )
    stationScreens.push({ statusScreen, sideScreen })

    // Keyboard
    const kb = makeRoundedMesh(0.48, 0.02, 0.16, mats.charcoal, 0.005, false, false)
    kb.position.set(sx, deskH + 0.025, isNorth ? 0.2 : -0.2)
    group.add(kb)

    // Desk divider between stations (except last)
    if (i < stations - 1) {
      const div = makeRoundedMesh(0.03, 0.35, 0.5, mats.glassFrosted, 0.005, false, false)
      div.position.set(sx + spacing / 2, deskH + 0.175, 0)
      group.add(div)
    }
  }

  return { group, stations: stationScreens }
}

/**
 * Library Reading Table with 2 chairs (face-to-face or side-by-side).
 */
export function buildReadingTable(
  mats: PaletteMaterials,
  chairs = 2,
  facingEachOther = true,
): THREE.Group {
  const group = new THREE.Group()
  group.name = 'reading_table'

  const tableW = 1.8
  const tableD = 0.9
  const tableH = 0.74

  const top = makeRoundedMesh(tableW, 0.04, tableD, mats.walnut, 0.02, true, true)
  top.position.set(0, tableH, 0)
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  // 4 legs
  for (const lx of [-tableW / 2 + 0.1, tableW / 2 - 0.1]) {
    for (const lz of [-tableD / 2 + 0.1, tableD / 2 - 0.1]) {
      const leg = makeRoundedMesh(0.055, tableH, 0.055, mats.charcoal, 0.02, false, true)
      leg.position.set(lx, tableH / 2, lz)
      leg.castShadow = true
      leg.receiveShadow = true
      group.add(leg)
    }
  }

  // Table lamp
  const lampBase = makeRoundedMesh(0.12, 0.03, 0.12, mats.brassAccent, 0.01, false, false)
  lampBase.position.set(0, tableH + 0.015, -0.25)
  group.add(lampBase)
  const lampShade = makeRoundedMesh(0.28, 0.18, 0.28, mats.creamFabric, 0.02, false, false)
  lampShade.position.set(0, tableH + 0.16, -0.25)
  group.add(lampShade)
  const lampGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#fff8e0', transparent: true, opacity: 0.15 })
  )
  lampGlow.position.set(0, tableH + 0.22, -0.25)
  group.add(lampGlow)

  // Book stack
  const bookColors = ['#1d4ed8', '#b91c1c', '#15803d', '#b45309', '#475569']
  for (let b = 0; b < 3; b += 1) {
    const book = makeRoundedMesh(0.18, 0.02 + b * 0.01, 0.24, new THREE.MeshStandardMaterial({
      color: bookColors[b % bookColors.length]!, roughness: 0.75
    }), 0.005, false, false)
    book.position.set(0.4 - b * 0.15, tableH + 0.02 + b * 0.03, 0.2)
    group.add(book)
  }

  return group
}

/**
 * Cafe L-Bar with wood slat front (oak slats on charcoal frame).
 * Includes countertop, bar stools positions, back bar shelving.
 */
export function buildCafeBar(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'cafe_bar'

  // Main bar: 5m long, 0.7m deep, 1.1m high
  const barW = 5.0
  const barD = 0.7
  const barH = 1.1
  const counterThick = 0.04

  // Countertop (light stone)
  const counter = makeRoundedMesh(barW, counterThick, barD, mats.marbleLight, 0.015, true, true)
  counter.position.set(0, barH, 0)
  counter.castShadow = true
  counter.receiveShadow = true
  group.add(counter)

  // Front face: wood slats
  const slatCount = 24
  const slatInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.05, 0.9, 0.04),
    mats.oak,
    slatCount,
  )
  slatInst.castShadow = true
  slatInst.receiveShadow = true
  const dummy = new THREE.Object3D()
  for (let i = 0; i < slatCount; i += 1) {
    dummy.position.set(-barW / 2 + 0.1 + i * (barW - 0.2) / (slatCount - 1), barH / 2, -barD / 2 - 0.02)
    dummy.updateMatrix()
    slatInst.setMatrixAt(i, dummy.matrix)
  }
  slatInst.instanceMatrix.needsUpdate = true
  group.add(slatInst)

  // Base cabinet
  const base = makeRoundedMesh(barW - 0.2, barH - counterThick, barD - 0.1, mats.charcoal, 0.02, true, true)
  base.position.set(0, (barH - counterThick) / 2, 0)
  group.add(base)

  // Back bar shelving (bottles, glasses)
  const backBar = makeRoundedMesh(barW - 0.3, 1.6, 0.3, mats.oakDark, 0.02, true, true)
  backBar.position.set(0, barH + 0.8, barD / 2 + 0.15)
  group.add(backBar)

  // Bottles on back bar (instanced)
  const bottleCount = 12
  const bottleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.025, 0.035, 0.28, 8),
    new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.1 }),
    bottleCount,
  )
  const bottleDummy = new THREE.Object3D()
  for (let i = 0; i < bottleCount; i += 1) {
    const bx = -barW / 2 + 0.25 + (i % 6) * (barW - 0.5) / 5
    const bz = barD / 2 + 0.15 + (i >= 6 ? 0.1 : 0)
    bottleDummy.position.set(bx, barH + 0.9, bz)
    bottleDummy.scale.set(1, 1, 1)
    bottleDummy.updateMatrix()
    bottleInst.setMatrixAt(i, bottleDummy.matrix)
  }
  bottleInst.instanceMatrix.needsUpdate = true
  group.add(bottleInst)

  // Espresso machine (left side)
  const espresso = makeRoundedMesh(0.45, 0.55, 0.4, mats.metal, 0.1, true, false)
  espresso.position.set(-barW / 2 + 0.5, barH + 0.275, -0.05)
  group.add(espresso)
  const portafilter = makeRoundedMesh(0.08, 0.08, 0.15, mats.charcoal, 0.01, false, false)
  portafilter.position.set(-barW / 2 + 0.5, barH + 0.35, -0.25)
  group.add(portafilter)

  // Grinder (next to espresso)
  const grinder = makeRoundedMesh(0.2, 0.38, 0.2, mats.charcoal, 0.1, true, false)
  grinder.position.set(-barW / 2 + 0.9, barH + 0.19, -0.05)
  group.add(grinder)

  return group
}

/**
 * Cafe Island with sink, tap, and prep area.
 */
export function buildCafeIsland(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'cafe_island'

  const w = 2.4
  const d = 1.2
  const h = 0.9
  const topThick = 0.035

  // Countertop
  const top = makeRoundedMesh(w, topThick, d, mats.marbleLight, 0.01, true, true)
  top.position.set(0, h, 0)
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  // Base
  const base = makeRoundedMesh(w - 0.2, h - topThick, d - 0.15, mats.oak, 0.02, true, true)
  base.position.set(0, (h - topThick) / 2, 0)
  group.add(base)

  // Sink (integrated)
  const sink = makeRoundedMesh(0.45, 0.03, 0.38, mats.metal, 0.02, false, false)
  sink.position.set(-0.6, h + 0.015, 0)
  group.add(sink)
  const sinkBowl = makeRoundedMesh(0.4, 0.18, 0.33, new THREE.MeshStandardMaterial({
    color: '#e8e8e8', roughness: 0.1, metalness: 0.85
  }), 0.03, false, false)
  sinkBowl.position.set(-0.6, h - 0.08, 0)
  group.add(sinkBowl)

  // Tap
  const tap = makeRoundedMesh(0.03, 0.25, 0.03, mats.brassAccent, 0.01, false, false)
  tap.position.set(-0.6, h + 0.25, 0.22)
  group.add(tap)

  // Microwave on right
  const microwave = makeRoundedMesh(0.38, 0.28, 0.35, mats.charcoal, 0.02, true, false)
  microwave.position.set(0.8, h + 0.14, -0.15)
  group.add(microwave)
  const mwDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 0.06),
    new THREE.MeshBasicMaterial({ color: '#00ff44' })
  )
  mwDisplay.position.set(0.8, h + 0.2, -0.33)
  mwDisplay.rotation.y = Math.PI / 2
  group.add(mwDisplay)

  // Coffee machine on far right
  const coffee = makeRoundedMesh(0.32, 0.42, 0.3, mats.metal, 0.15, true, false)
  coffee.position.set(1.15, h + 0.21, 0.15)
  group.add(coffee)

  return group
}

/**
 * Bar Stool (low back, metal frame, oak seat).
 */
export function buildBarStool(mats: PaletteMaterials, height = 0.78): THREE.Group {
  const group = new THREE.Group()
  group.name = 'bar_stool'

  const seatH = height
  const seatW = 0.36
  const seatD = 0.36

  // Seat
  const seat = makeRoundedMesh(seatW, 0.04, seatD, mats.oak, 0.02, true, true)
  seat.position.set(0, seatH, 0)
  seat.castShadow = true
  seat.receiveShadow = true
  group.add(seat)

  // Foot ring
  const footRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.012, 8, 16),
    mats.metal
  )
  footRing.rotation.x = -Math.PI / 2
  footRing.position.set(0, seatH * 0.38, 0)
  group.add(footRing)

  // 4 legs
  for (const lx of [-seatW / 2 + 0.04, seatW / 2 - 0.04]) {
    for (const lz of [-seatD / 2 + 0.04, seatD / 2 - 0.04]) {
      const leg = makeRoundedMesh(0.025, seatH, 0.025, mats.metal, 0.01, false, true)
      leg.position.set(lx, seatH / 2, lz)
      leg.castShadow = true
      leg.receiveShadow = true
      group.add(leg)
    }
  }

  // Low back
  const back = makeRoundedMesh(seatW, 0.28, 0.03, mats.oak, 0.02, false, false)
  back.position.set(0, seatH + 0.14, seatD / 2 - 0.015)
  group.add(back)

  return group
}

/**
 * Executive Desk (large, walnut, with pedestal drawer unit).
 */
export function buildExecutiveDesk(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'executive_desk'

  const w = 2.4
  const d = 1.1
  const h = 0.76
  const topThick = 0.05

  // Top
  const top = makeRoundedMesh(w, topThick, d, mats.walnut, 0.02, true, true)
  top.position.set(0, h, 0)
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  // Left pedestal (3 drawers)
  const pedW = 0.42
  const pedH = h - topThick
  const pedD = d - 0.12
  const pedestal = makeRoundedMesh(pedW, pedH, pedD, mats.oakDark, 0.02, false, true)
  pedestal.position.set(-w / 2 + pedW / 2 + 0.05, pedH / 2, 0)
  group.add(pedestal)
  // Drawer fronts
  for (let i = 0; i < 3; i += 1) {
    const front = makeRoundedMesh(pedW - 0.04, 0.18, 0.03, mats.oakDark, 0.01, false, false)
    front.position.set(-w / 2 + pedW / 2 + 0.05, 0.15 + i * 0.22, pedD / 2 + 0.02)
    group.add(front)
    const handle = makeRoundedMesh(0.1, 0.015, 0.02, mats.brassAccent, 0.005, false, false)
    handle.position.set(-w / 2 + pedW / 2 + 0.05, 0.15 + i * 0.22, pedD / 2 + 0.04)
    group.add(handle)
  }

  // Right legs (2)
  for (const lx of [w / 2 - 0.1]) {
    for (const lz of [-d / 2 + 0.1, d / 2 - 0.1]) {
      const leg = makeRoundedMesh(0.06, h - topThick, 0.06, mats.charcoal, 0.02, false, true)
      leg.position.set(lx, (h - topThick) / 2, lz)
      leg.castShadow = true
      leg.receiveShadow = true
      group.add(leg)
    }
  }

  // Modesty panel
  const modesty = makeRoundedMesh(w - pedW - 0.2, 0.45, 0.03, mats.walnut, 0.01, false, false)
  modesty.position.set(0.1, h - 0.25, 0)
  group.add(modesty)

  return group
}

/**
 * Credenza / Sideboard (low storage behind executive desk).
 */
export function buildCredenza(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'credenza'

  const w = 2.0
  const d = 0.5
  const h = 0.72

  const body = makeRoundedMesh(w, h, d, mats.walnut, 0.02, true, true)
  body.position.set(0, h / 2, 0)
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  // 4 doors
  for (let i = 0; i < 4; i += 1) {
    const door = makeRoundedMesh(w / 4 - 0.03, h - 0.1, 0.03, mats.walnut, 0.01, false, false)
    door.position.set(-w / 2 + w / 8 + i * w / 4, 0, d / 2 + 0.02)
    group.add(door)
    const handle = makeRoundedMesh(0.08, 0.015, 0.02, mats.brassAccent, 0.005, false, false)
    handle.position.set(-w / 2 + w / 8 + i * w / 4, -0.05, d / 2 + 0.04)
    group.add(handle)
  }

  // Top decor: plant + lamp
  const plant = buildPlant(mats, 0.8)
  plant.position.set(-0.6, h + 0.05, -0.1)
  group.add(plant)

  const lampBase = makeRoundedMesh(0.1, 0.03, 0.1, mats.brassAccent, 0.01, false, false)
  lampBase.position.set(0.6, h + 0.015, -0.1)
  group.add(lampBase)
  const lampShade = makeRoundedMesh(0.25, 0.16, 0.25, mats.creamFabric, 0.02, false, false)
  lampShade.position.set(0.6, h + 0.15, -0.1)
  group.add(lampShade)

  return group
}

/**
 * Side Table (small, oak, for lounge).
 */
export function buildSideTable(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'side_table'

  const w = 0.45
  const d = 0.45
  const h = 0.55

  const top = makeRoundedMesh(w, 0.03, d, mats.oak, 0.01, true, true)
  top.position.set(0, h, 0)
  top.castShadow = true
  top.receiveShadow = true
  group.add(top)

  // Single central stem
  const stem = makeRoundedMesh(0.05, h - 0.03, 0.05, mats.charcoal, 0.01, false, true)
  stem.position.set(0, (h - 0.03) / 2, 0)
  group.add(stem)
  const base = makeRoundedMesh(0.25, 0.02, 0.25, mats.charcoal, 0.01, false, true)
  base.position.set(0, 0.01, 0)
  group.add(base)

  return group
}

/**
 * LED Strip for Server Rack (animated green/amber).
 * Returns a group with userData.ledMeshes for per-frame animation.
 */
export function buildLEDStrip(mats: PaletteMaterials, rackHeight = 2.1, ledCount = 9): THREE.Group {
  const group = new THREE.Group()
  group.name = 'led_strip'

  const strip = makeRoundedMesh(0.55, 0.04, 0.02, mats.charcoal, 0.01, false, false)
  strip.position.set(0, 0.2, 0.395)
  group.add(strip)

  const ledGeo = new THREE.BoxGeometry(0.045, 0.025, 0.015)
  const ledMatGreen = new THREE.MeshBasicMaterial({ color: '#4fd18a' })
  const ledMatAmber = new THREE.MeshBasicMaterial({ color: '#ffd166' })
  const ledMeshes: THREE.Mesh[] = []

  for (let i = 0; i < ledCount; i += 1) {
    const led = new THREE.Mesh(ledGeo, i % 2 === 0 ? ledMatGreen : ledMatAmber)
    led.position.set(0.3, 0.3 + (i * (rackHeight - 0.4)) / (ledCount - 1), 0.4)
    group.add(led)
    ledMeshes.push(led)
  }

  // Store reference for animation
  group.userData.ledMeshes = ledMeshes
  group.userData.ledMatGreen = ledMatGreen
  group.userData.ledMatAmber = ledMatAmber

  return group
}
