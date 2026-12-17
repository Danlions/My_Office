import * as THREE from 'three'
import { makeRoundedMesh, type PaletteMaterials } from './props'

export interface OutdoorEnvironmentHandle {
  group: THREE.Group
  lampsGroup: THREE.Group
  waterMesh: THREE.Mesh
  updateWater: (elapsed: number) => void
}

/**
 * Builds the lightweight outdoor environment surrounding the 44m x 28m My_Office studio:
 * - Grass grounds + front stepping stone walkway & canopy (South, z > 14)
 * - Instanced stylized low-poly trees (only 2 draw calls for 18 trees)
 * - West Cedar Timber Deck + Swimming Pool + Poolside Loungers (x < -22)
 * - East Outdoor Game & Chill Terrace with Billiard & Ping-Pong tables (x > 22)
 * All placed strictly outside [-22..22] x [-14..14] so indoor agent navigation stays 100% collision-free.
 */
export function buildOutdoorEnvironment(mats: PaletteMaterials): OutdoorEnvironmentHandle {
  const group = new THREE.Group()
  group.name = 'outdoor_environment'

  const lampsGroup = new THREE.Group()
  lampsGroup.name = 'outdoor_lamps'

  // 1. Lush lawn ground plane
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#4c6b3b',
    roughness: 0.96,
    metalness: 0,
  })
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(78, 54), grassMat)
  lawn.rotation.x = -Math.PI / 2
  lawn.position.set(0, -0.055, 1.5)
  lawn.receiveShadow = true
  group.add(lawn)

  // 2. Front entrance canopy + instanced stepping stones (South Lobby entrance x=0, z=14..23)
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.55,
    metalness: 0.25,
  })
  const canopyRoof = makeRoundedMesh(6.2, 0.18, 2.8, canopyMat, 0.04, true, true)
  canopyRoof.position.set(0, 3.35, 15.4)
  group.add(canopyRoof)

  for (const px of [-2.7, 2.7]) {
    const pillar = makeRoundedMesh(0.18, 3.35, 0.18, canopyMat, 0.03, true, true)
    pillar.position.set(px, 1.675, 16.5)
    group.add(pillar)
  }

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 })
  const stoneGeo = new THREE.BoxGeometry(2.6, 0.08, 0.88)
  const stoneInst = new THREE.InstancedMesh(stoneGeo, stoneMat, 7)
  stoneInst.receiveShadow = true
  const dummy = new THREE.Object3D()
  for (let i = 0; i < 7; i += 1) {
    dummy.position.set(0, 0.0, 15.0 + i * 1.25)
    dummy.scale.set(1, 1, 1)
    dummy.rotation.set(0, 0, 0)
    dummy.updateMatrix()
    stoneInst.setMatrixAt(i, dummy.matrix)
  }
  stoneInst.instanceMatrix.needsUpdate = true
  group.add(stoneInst)

  // Front park benches
  for (const [bx, bz] of [
    [3.8, 18.6],
    [3.8, 21.0],
    [-3.8, 19.8],
  ] as const) {
    const bench = new THREE.Group()
    const seat = makeRoundedMesh(1.9, 0.1, 0.55, mats.walnut, 0.025, true, true)
    seat.position.y = 0.46
    bench.add(seat)
    for (const lx of [-0.72, 0.72]) {
      const leg = makeRoundedMesh(0.1, 0.44, 0.46, mats.charcoal, 0.02, false, true)
      leg.position.set(lx, 0.22, 0)
      bench.add(leg)
    }
    bench.position.set(bx, 0, bz)
    group.add(bench)
  }

  // 3. West Cedar Timber Deck + Swimming Pool (x: -29..-22.15, z: -12..12)
  const deckMat = new THREE.MeshStandardMaterial({ color: '#8f5934', roughness: 0.82 })
  const deck = makeRoundedMesh(7.2, 0.16, 25.0, deckMat, 0.03, false, true)
  deck.position.set(-25.8, 0.02, 0)
  group.add(deck)

  const poolBorderMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 })
  const poolBasinMat = new THREE.MeshStandardMaterial({ color: '#1d788c', roughness: 0.5 })
  const poolGroup = new THREE.Group()
  poolGroup.position.set(-25.9, 0.05, 1.5)

  // Pool coping border (4 slim bars framing the water)
  const borderN = makeRoundedMesh(4.2, 0.14, 0.34, poolBorderMat, 0.03, false, true)
  borderN.position.set(0, 0.08, -5.05)
  const borderS = borderN.clone()
  borderS.position.set(0, 0.08, 5.05)
  const borderW = makeRoundedMesh(0.34, 0.14, 10.4, poolBorderMat, 0.03, false, true)
  borderW.position.set(-1.95, 0.08, 0)
  const borderE = borderW.clone()
  borderE.position.set(1.95, 0.08, 0)
  poolGroup.add(borderN, borderS, borderW, borderE)

  // Pool floor
  const poolFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 9.8), poolBasinMat)
  poolFloor.rotation.x = -Math.PI / 2
  poolFloor.position.y = 0.06
  poolGroup.add(poolFloor)

  // Animated shimmering water surface
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    opacity: 0.84,
  })
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.56, 9.76), waterMat)
  waterMesh.rotation.x = -Math.PI / 2
  waterMesh.position.y = 0.11
  poolGroup.add(waterMesh)
  group.add(poolGroup)

  // Poolside sun loungers
  const loungerMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.78 })
  for (const lz of [-7.5, -5.6]) {
    const lounger = new THREE.Group()
    const base = makeRoundedMesh(1.85, 0.16, 0.78, loungerMat, 0.04, true, true)
    base.position.y = 0.34
    const back = makeRoundedMesh(0.62, 0.12, 0.74, loungerMat, 0.03, true, true)
    back.position.set(-0.62, 0.56, 0)
    back.rotation.z = -0.52
    lounger.add(base, back)
    lounger.position.set(-25.8, 0.08, lz)
    group.add(lounger)
  }

  // 4. East Outdoor Game & Chill Terrace (x: 22.15..29.2, z: -11..11)
  const terraceMat = new THREE.MeshStandardMaterial({ color: '#5c2d31', roughness: 0.86 })
  const terrace = makeRoundedMesh(7.0, 0.16, 22.0, terraceMat, 0.03, false, true)
  terrace.position.set(25.7, 0.02, 0)
  group.add(terrace)

  // Billiard table
  const billiardGroup = new THREE.Group()
  const feltMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 })
  const bFrame = makeRoundedMesh(2.4, 0.22, 1.38, mats.walnut, 0.03, true, true)
  bFrame.position.y = 0.84
  const bFelt = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.04, 1.14), feltMat)
  bFelt.position.y = 0.95
  billiardGroup.add(bFrame, bFelt)
  for (const [lx, lz] of [
    [-0.95, -0.5],
    [0.95, -0.5],
    [-0.95, 0.5],
    [0.95, 0.5],
  ] as const) {
    const leg = makeRoundedMesh(0.14, 0.74, 0.14, mats.walnut, 0.02, false, true)
    leg.position.set(lx, 0.37, lz)
    billiardGroup.add(leg)
  }
  billiardGroup.position.set(25.6, 0.08, -3.5)
  group.add(billiardGroup)

  // Ping-pong table
  const pingPongGroup = new THREE.Group()
  const ppMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.55 })
  const ppTop = makeRoundedMesh(2.5, 0.08, 1.4, ppMat, 0.02, true, true)
  ppTop.position.y = 0.78
  const ppNet = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.16, 1.42),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 }),
  )
  ppNet.position.y = 0.89
  const ppBase = makeRoundedMesh(1.4, 0.72, 0.8, mats.charcoal, 0.02, false, true)
  ppBase.position.y = 0.36
  pingPongGroup.add(ppTop, ppNet, ppBase)
  pingPongGroup.position.set(25.6, 0.08, 3.6)
  group.add(pingPongGroup)

  // 5. Instanced stylized garden trees (2 draw calls total for 18 trees)
  const treeCoords: [number, number, number][] = [
    [-26, -16.5, 1.1],
    [-18, -17.0, 0.95],
    [-9, -17.2, 1.15],
    [2, -17.0, 1.0],
    [12, -17.2, 1.12],
    [22, -16.8, 1.0],
    [-21, 17.2, 1.05],
    [-13, 18.2, 1.15],
    [-7.5, 17.8, 0.92],
    [7.5, 17.8, 1.0],
    [13.5, 18.4, 1.15],
    [20.5, 17.4, 0.98],
    [-31.5, -6, 1.08],
    [-31.8, 4, 0.95],
    [-31.2, 13, 1.1],
    [31.2, -7, 1.05],
    [31.5, 3, 1.12],
    [31.0, 12, 0.96],
  ]

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.92 })
  const crownMat = new THREE.MeshStandardMaterial({ color: '#65853b', roughness: 0.86 })
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.24, 1.35, 7), trunkMat, treeCoords.length)
  const crownInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.15, 1), crownMat, treeCoords.length)
  trunkInst.castShadow = true
  crownInst.castShadow = true
  crownInst.receiveShadow = true

  treeCoords.forEach(([tx, tz, scale], idx) => {
    dummy.position.set(tx, 0.65 * scale, tz)
    dummy.scale.set(scale, scale, scale)
    dummy.rotation.set(0, idx * 0.7, 0)
    dummy.updateMatrix()
    trunkInst.setMatrixAt(idx, dummy.matrix)

    dummy.position.set(tx, 1.95 * scale, tz)
    dummy.scale.set(scale * 1.05, scale * 1.15, scale * 1.05)
    dummy.updateMatrix()
    crownInst.setMatrixAt(idx, dummy.matrix)
  })
  trunkInst.instanceMatrix.needsUpdate = true
  crownInst.instanceMatrix.needsUpdate = true
  group.add(trunkInst, crownInst)

  // 6. Garden bollard lamps along stepping stones & pool deck (placed in lampsGroup so Hide Lampu toggles them)
  const bollardCoords: [number, number][] = [
    [-1.85, 16.5],
    [1.85, 16.5],
    [-1.85, 19.0],
    [1.85, 19.0],
    [-1.85, 21.5],
    [1.85, 21.5],
    [-23.2, -5.0],
    [-23.2, 5.0],
    [23.2, -5.0],
    [23.2, 5.0],
  ]
  const poleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.72, 6),
    canopyMat,
    bollardCoords.length,
  )
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 1.5,
    roughness: 0.3,
  })
  const glowInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    glowMat,
    bollardCoords.length,
  )
  bollardCoords.forEach(([bx, bz], idx) => {
    dummy.position.set(bx, 0.36, bz)
    dummy.scale.set(1, 1, 1)
    dummy.rotation.set(0, 0, 0)
    dummy.updateMatrix()
    poleInst.setMatrixAt(idx, dummy.matrix)

    dummy.position.set(bx, 0.76, bz)
    dummy.updateMatrix()
    glowInst.setMatrixAt(idx, dummy.matrix)
  })
  poleInst.instanceMatrix.needsUpdate = true
  glowInst.instanceMatrix.needsUpdate = true
  lampsGroup.add(poleInst, glowInst)

  return {
    group,
    lampsGroup,
    waterMesh,
    updateWater: (elapsed: number) => {
      waterMesh.position.y = 0.11 + Math.sin(elapsed * 2.1) * 0.014
      waterMat.emissiveIntensity = 0.18 + Math.sin(elapsed * 1.6) * 0.06
    },
  }
}
