import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { MEETING_SEATS } from '../data/officeLayout'
import type { McpHealthStatus } from '../domain/types'
import {
  acousticWoodTexture,
  framedArtTexture,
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
    oak: new THREE.MeshStandardMaterial({ color: '#c49464', roughness: 0.55 }),
    oakDark: new THREE.MeshStandardMaterial({ color: '#8a5d3b', roughness: 0.6 }),
    walnut: new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.52 }),
    drawer: new THREE.MeshStandardMaterial({ color: '#a9794c', roughness: 0.62 }),
    metal: new THREE.MeshStandardMaterial({ color: '#788696', roughness: 0.32, metalness: 0.62 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#1e242b', roughness: 0.48, metalness: 0.2 }),
    brassAccent: new THREE.MeshStandardMaterial({ color: '#c8a35a', roughness: 0.3, metalness: 0.72 }),
    marbleLight: new THREE.MeshStandardMaterial({ color: '#edeae4', roughness: 0.28, metalness: 0.05 }),
    slateNavy: new THREE.MeshStandardMaterial({ color: '#273545', roughness: 0.78 }),
    leatherDark: new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.52 }),
    glass: new THREE.MeshStandardMaterial({
      color: '#cfe4ee',
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.12,
    }),
    glassFrosted: new THREE.MeshStandardMaterial({
      color: '#e2edf2',
      transparent: true,
      opacity: 0.36,
      roughness: 0.32,
      metalness: 0.05,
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

  const postCount = Math.min(panels, 2)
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

  // Table centered at (-15.8, -9.6), width 10.4m, depth 1.5m
  const tableTop = makeRoundedMesh(10.4, 0.09, 1.5, mats.walnut, 0.35, true, true)
  tableTop.position.set(-15.8, 0.74, -9.6)
  group.add(tableTop)

  const brassInlay = makeRoundedMesh(8.0, 0.015, 0.24, mats.brassAccent, 0.005, false, false)
  brassInlay.position.set(-15.8, 0.79, -9.6)
  group.add(brassInlay)

  for (const bx of [-19.4, -17.0, -14.6, -12.2]) {
    const base = new THREE.Mesh(getCachedCylinder(0.16, 0.24, 0.7, 12), mats.charcoal)
    base.position.set(bx, 0.35, -9.6)
    group.add(base)
  }

  group.add(
    buildInstancedChairs(
      mats,
      mats.creamFabric,
      MEETING_SEATS.map((seat) => ({
        x: seat.x,
        z: seat.z,
        rotationY: seat.row === 'north' ? Math.PI : 0,
      })),
      'meeting_chairs_instanced',
    ),
  )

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

  // Executive waiting lounge on west side of Lobby
  const sofaSeat = makeRoundedMesh(2.5, 0.36, 0.88, mats.sofaFabric, 0.08, false, true)
  sofaSeat.position.set(-3.1, 0.24, 12.15)
  group.add(sofaSeat)

  const sofaBack = makeRoundedMesh(2.5, 0.46, 0.22, mats.sofaFabric, 0.07, false, true)
  sofaBack.position.set(-3.1, 0.56, 12.5)
  group.add(sofaBack)

  const coffeeTable = buildCoffeeTable(mats)
  coffeeTable.position.set(-3.1, 0, 10.95)
  group.add(coffeeTable)

  return group
}

export function buildWallProps(mats: PaletteMaterials): THREE.Group {
  const group = new THREE.Group()
  group.name = 'office_wall_props'

  // Large executive whiteboard on Main Meeting Room north wall
  const wbFrame = makeRoundedMesh(4.4, 1.85, 0.07, mats.charcoal, 0.02, false, false, 'meeting_whiteboard')
  wbFrame.position.set(-15.0, 1.92, -13.82)
  group.add(wbFrame)

  const wbPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.22, 1.66),
    new THREE.MeshStandardMaterial({ map: whiteboardTexture(), roughness: 0.24 }),
  )
  wbPlane.position.set(-15.0, 1.92, -13.78)
  group.add(wbPlane)

  // Wall clock above Pantry coffee bar
  const clockDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 20),
    new THREE.MeshStandardMaterial({ map: wallClockTexture(), roughness: 0.3 }),
  )
  clockDisc.position.set(2.8, 2.48, -13.82)
  group.add(clockDisc)

  // Framed architectural art in Orchestrator Executive Suite
  const artFrame = makeRoundedMesh(1.4, 0.95, 0.05, mats.walnut, 0.01, false, false)
  artFrame.position.set(-4.6, 2.0, -13.82)
  group.add(artFrame)

  const artPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.26, 0.82),
    new THREE.MeshStandardMaterial({ map: framedArtTexture(), roughness: 0.38 }),
  )
  artPlane.position.set(-4.6, 2.0, -13.79)
  group.add(artPlane)

  return group
}
