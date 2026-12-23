import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type Vec3 = readonly [number, number, number]

/** A shared material, or a hex colour painted into the vertices of one shared material. */
export type KitSurface = THREE.Material | string

export interface PartOptions {
  /** Rotation in radians, applied in XYZ order. */
  rot?: Vec3
  scale?: Vec3
  /** Small parts skip the shadow pass. Default false. */
  cast?: boolean
}

export interface BoxOptions extends PartOptions {
  /** Edge radius; omit for a plain 12-triangle box. */
  r?: number
}

export interface RoundOptions extends PartOptions {
  seg?: number
}

export interface Placement {
  x: number
  z: number
  y?: number
  rotationY?: number
}

interface Bucket {
  material: THREE.Material
  cast: boolean
  parts: THREE.BufferGeometry[]
}

const baseGeometry = new Map<string, THREE.BufferGeometry>()
let paintMaterial: THREE.MeshStandardMaterial | null = null

function cached(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let geometry = baseGeometry.get(key)
  if (!geometry) {
    geometry = make()
    baseGeometry.set(key, geometry)
  }
  return geometry
}

function getPaintMaterial(): THREE.MeshStandardMaterial {
  paintMaterial ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })
  return paintMaterial
}

export function disposeKitResources(): void {
  for (const geometry of baseGeometry.values()) geometry.dispose()
  baseGeometry.clear()
  paintMaterial?.dispose()
  paintMaterial = null
}

/** Joins geometries into one indexed geometry; `color` is filled with white where a part has none. */
export function joinGeometries(parts: readonly THREE.BufferGeometry[], withColor: boolean): THREE.BufferGeometry {
  let vertexCount = 0
  let indexCount = 0
  for (const part of parts) {
    const count = part.getAttribute('position').count
    vertexCount += count
    indexCount += part.index ? part.index.count : count
  }
  const position = new Float32Array(vertexCount * 3)
  const normal = new Float32Array(vertexCount * 3)
  const uv = new Float32Array(vertexCount * 2)
  const color = withColor ? new Float32Array(vertexCount * 3).fill(1) : null
  const index = vertexCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount)

  let v = 0
  let i = 0
  for (const part of parts) {
    const count = part.getAttribute('position').count
    position.set(part.getAttribute('position').array, v * 3)
    normal.set(part.getAttribute('normal').array, v * 3)
    const partUv = part.getAttribute('uv')
    if (partUv) uv.set(partUv.array, v * 2)
    const partColor = part.getAttribute('color')
    if (color && partColor) color.set(partColor.array, v * 3)
    if (part.index) {
      for (let k = 0; k < part.index.count; k += 1) index[i++] = part.index.getX(k) + v
    } else {
      for (let k = 0; k < count; k += 1) index[i++] = k + v
    }
    v += count
  }

  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(position, 3))
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  if (color) out.setAttribute('color', new THREE.BufferAttribute(color, 3))
  out.setIndex(new THREE.BufferAttribute(index, 1))
  return out
}

export function paintGeometry(geometry: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const { r, g, b } = new THREE.Color(hex)
  const count = geometry.getAttribute('position').count
  const color = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 1) color.set([r, g, b], i * 3)
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3))
  return geometry
}

/** Leaf of length 1 along +z, folded along the midrib and drooping towards the tip. Visible from both sides. */
function makeLeafGeometry(): THREE.BufferGeometry {
  const rows = [
    { z: 0, w: 0.03, y: 0 },
    { z: 0.3, w: 0.2, y: 0.05 },
    { z: 0.65, w: 0.17, y: 0.03 },
    { z: 1, w: 0.01, y: -0.12 },
  ]
  const points = rows.flatMap(({ z, w, y }) => [-w, y + w * 0.25, z, 0, y, z, w, y + w * 0.25, z])
  const faces: number[] = []
  for (let r = 0; r < rows.length - 1; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      const a = r * 3 + c
      faces.push(a, a + 3, a + 1, a + 1, a + 3, a + 4)
    }
  }
  const back = faces.map((_, i) => faces[i - (i % 3) + (2 - (i % 3))]! + rows.length * 3)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([...points, ...points], 3))
  geometry.setIndex([...faces, ...back])
  geometry.computeVertexNormals()
  return geometry
}

/**
 * Collects many small parts and merges them per material, so a richly detailed piece of
 * furniture costs only a handful of draw calls.
 */
export class Kit {
  private readonly buckets = new Map<string, Bucket>()
  private frame = new THREE.Matrix4()

  /** Runs `draw` with the origin moved to (x, y, z) and turned by `rotationY`. */
  at(x: number, y: number, z: number, rotationY: number, draw: () => void): this {
    const outer = this.frame
    this.frame = outer
      .clone()
      .multiply(new THREE.Matrix4().makeRotationY(rotationY).setPosition(x, y, z))
    draw()
    this.frame = outer
    return this
  }

  add(source: THREE.BufferGeometry, surface: KitSurface, [x, y, z]: Vec3, options: PartOptions = {}): this {
    const { rot = [0, 0, 0], scale = [1, 1, 1], cast = false } = options
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])),
      new THREE.Vector3(scale[0], scale[1], scale[2]),
    )
    const geometry = source.clone().applyMatrix4(local.premultiply(this.frame))
    const painted = typeof surface === 'string'
    const material = painted ? getPaintMaterial() : surface
    if (painted) paintGeometry(geometry, surface)
    const key = `${material.uuid}:${cast}`
    const bucket = this.buckets.get(key)
    if (bucket) bucket.parts.push(geometry)
    else this.buckets.set(key, { material, cast, parts: [geometry] })
    return this
  }

  box(surface: KitSurface, [w, h, d]: Vec3, position: Vec3, options: BoxOptions = {}): this {
    const r = options.r ? Math.min(options.r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001) : 0
    const geometry =
      r > 0
        ? cached(`rbox:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, r > 0.03 ? 2 : 1, r))
        : cached('box', () => new THREE.BoxGeometry(1, 1, 1))
    return this.add(geometry, surface, position, r > 0 ? options : { ...options, scale: [w, h, d] })
  }

  cyl(surface: KitSurface, rTop: number, rBottom: number, h: number, position: Vec3, options: RoundOptions = {}): this {
    const seg = options.seg ?? 14
    return this.add(
      cached(`cyl:${rTop}:${rBottom}:${h}:${seg}`, () => new THREE.CylinderGeometry(rTop, rBottom, h, seg)),
      surface,
      position,
      options,
    )
  }

  ball(surface: KitSurface, radius: number, position: Vec3, options: RoundOptions = {}): this {
    const seg = options.seg ?? 12
    const [sx, sy, sz] = options.scale ?? [1, 1, 1]
    return this.add(
      cached(`ball:${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.7)))),
      surface,
      position,
      { ...options, scale: [radius * sx, radius * sy, radius * sz] },
    )
  }

  /** Ring lying flat on the ground plane (rotate it with `rot`). */
  ring(surface: KitSurface, radius: number, tube: number, position: Vec3, options: RoundOptions = {}): this {
    const seg = options.seg ?? 20
    return this.add(
      cached(`ring:${radius}:${tube}:${seg}`, () =>
        new THREE.TorusGeometry(radius, tube, 6, seg).rotateX(Math.PI / 2),
      ),
      surface,
      position,
      options,
    )
  }

  /** Solid of revolution from [radius, height] pairs, bottom to top. */
  lathe(surface: KitSurface, profile: readonly (readonly [number, number])[], position: Vec3, options: RoundOptions = {}): this {
    const seg = options.seg ?? 16
    return this.add(
      cached(`lathe:${profile.flat().join(',')}:${seg}`, () =>
        new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg),
      ),
      surface,
      position,
      options,
    )
  }

  /** Round bar through the given points. */
  tube(surface: KitSurface, points: readonly Vec3[], radius: number, options: RoundOptions = {}): this {
    const seg = options.seg ?? 6
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2)
    const geometry = cached(`tube:${points.flat().join(',')}:${radius}:${seg}`, () =>
      new THREE.TubeGeometry(curve, Math.max(2, (points.length - 1) * 4), radius, seg),
    )
    return this.add(geometry, surface, [0, 0, 0], options)
  }

  /** Curved upright shell (chair backs): an arc of `angle` radians centred on -z. */
  shell(surface: KitSurface, radius: number, h: number, thickness: number, angle: number, position: Vec3, options: RoundOptions = {}): this {
    const seg = options.seg ?? 10
    const geometry = cached(`shell:${radius}:${h}:${thickness}:${angle}:${seg}`, () => {
      const shape = new THREE.Shape()
      const start = Math.PI / 2 - angle / 2
      shape.absarc(0, 0, radius, start, start + angle, false)
      shape.absarc(0, 0, radius - thickness, start + angle, start, true)
      return new THREE.ExtrudeGeometry(shape, {
        depth: h,
        curveSegments: seg,
        bevelEnabled: true,
        bevelSize: thickness * 0.25,
        bevelThickness: thickness * 0.4,
        bevelSegments: 1,
      })
        .rotateX(-Math.PI / 2)
    })
    return this.add(geometry, surface, position, options)
  }

  leaf(surface: KitSurface, length: number, width: number, position: Vec3, pitch: number, yaw: number): this {
    return this.add(cached('leaf', makeLeafGeometry), surface, position, leafPose(length, width, pitch, yaw))
  }

  /** One merged mesh per material. */
  build(name: string): THREE.Group {
    return this.assemble(name, (geometry, material) => new THREE.Mesh(geometry, material))
  }

  /** The same merged parts drawn at every placement through instancing. */
  buildInstanced(name: string, placements: readonly Placement[]): THREE.Group {
    const matrices = placements.map(({ x, z, y = 0, rotationY = 0 }) =>
      new THREE.Matrix4().makeRotationY(rotationY).setPosition(x, y, z),
    )
    return this.assemble(name, (geometry, material) => {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length)
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
      return mesh
    })
  }

  private assemble(
    name: string,
    makeMesh: (geometry: THREE.BufferGeometry, material: THREE.Material) => THREE.Mesh,
  ): THREE.Group {
    const group = new THREE.Group()
    group.name = name
    for (const { material, cast, parts } of this.buckets.values()) {
      const painted = material === paintMaterial
      const mesh = makeMesh(joinGeometries(parts, painted), material)
      mesh.castShadow = cast
      mesh.receiveShadow = !material.transparent
      group.add(mesh)
      for (const part of parts) part.dispose()
    }
    this.buckets.clear()
    return group
  }
}

function leafPose(length: number, width: number, pitch: number, yaw: number): PartOptions {
  // Pitch first (around the leaf's own x axis), then yaw around the plant
  const euler = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ')),
  )
  return { rot: [euler.x, euler.y, euler.z], scale: [width, length, length] }
}
