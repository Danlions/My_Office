import * as THREE from 'three'
import { DOORS, WALL_HEIGHT, WALL_TOP, type DoorSpec, type Point2D } from '../data/officeLayout'
import type { SupportedLocale } from '../domain/statusPresentation'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'
import { drawSign } from './textures'

const DOOR_HEIGHT = 2.32
const OPEN_ANGLE = 1.52
/** Distance from the wall at which the leaves start to swing, early enough to be clear of whoever comes */
const SENSOR_DEPTH = 2.1
const OPEN_SECONDS = 0.55
const CLOSE_SECONDS = 1.3
const SIGN_GREEN = '#175940'

interface DoorHandle {
  spec: DoorSpec
  leaves: readonly [THREE.Group, THREE.Group]
  /** 0 = closed, 1 = open */
  progress: number
}

/** Double swing doors with a casing, long pull handles, and a name sign for every enclosed room. */
export class OfficeDoors {
  readonly group = new THREE.Group()
  private readonly doors: DoorHandle[] = []
  private readonly signs: { spec: DoorSpec; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }[] = []

  constructor(mats: PaletteMaterials, wallMat: THREE.Material, capMat: THREE.Material, locale: SupportedLocale, specs: readonly DoorSpec[] = DOORS) {
    this.group.name = 'office_doors'
    for (const spec of specs) {
      const width = spec.to - spec.from
      const middle = (spec.from + spec.to) / 2
      const frame = new THREE.Group()
      // Local x runs along the wall; local +z points out of the room, towards the sign
      if (spec.wall === 'x') {
        frame.position.set(middle, 0, spec.line)
        if (spec.side < 0) frame.rotation.y = Math.PI
      } else {
        frame.position.set(spec.line, 0, middle)
        frame.rotation.y = spec.side > 0 ? Math.PI / 2 : -Math.PI / 2
      }
      frame.add(buildCasing(mats, wallMat, capMat, spec, width), this.buildSign(spec, locale))
      const leaves = [1, -1].map((dir) => {
        const leaf = buildLeaf(mats, spec, width / 2 - jambDepth(spec) - 0.005, dir)
        leaf.position.x = -dir * (width / 2 - jambDepth(spec))
        frame.add(leaf)
        return leaf
      }) as [THREE.Group, THREE.Group]
      this.group.add(frame)
      this.doors.push({ spec, leaves, progress: 0 })
    }
  }

  setLocale(locale: SupportedLocale): void {
    for (const { spec, canvas, texture } of this.signs) {
      drawSign(canvas, spec.label[locale], SIGN_GREEN, '#ffffff')
      texture.needsUpdate = true
    }
  }

  update(people: readonly Point2D[], delta: number, reducedMotion: boolean): void {
    for (const door of this.doors) {
      const { spec, leaves } = door
      const middle = (spec.from + spec.to) / 2
      const reach = (spec.to - spec.from) / 2 + 0.75
      const near = people.some((p) => {
        const along = spec.wall === 'x' ? p.x - middle : p.z - middle
        const across = spec.wall === 'x' ? p.z - spec.line : p.x - spec.line
        return Math.abs(along) < reach && Math.abs(across) < SENSOR_DEPTH
      })
      if (reducedMotion) door.progress = near ? 1 : 0
      else door.progress = THREE.MathUtils.clamp(door.progress + (near ? delta / OPEN_SECONDS : -delta / CLOSE_SECONDS), 0, 1)
      const angle = THREE.MathUtils.smootherstep(door.progress, 0, 1) * OPEN_ANGLE
      leaves[0].rotation.y = angle
      leaves[1].rotation.y = -angle
    }
  }

  private buildSign(spec: DoorSpec, locale: SupportedLocale): THREE.Mesh {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 88
    drawSign(canvas, spec.label[locale], SIGN_GREEN, '#ffffff')
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    this.signs.push({ spec, canvas, texture })
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.224),
      new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.35, roughness: 0.4 }),
    )
    sign.position.set(0, DOOR_HEIGHT + 0.36, 0.142)
    return sign
  }

  dispose(): void {
    for (const { texture } of this.signs) texture.dispose()
  }
}

/** How far a jamb reaches into the opening. Solid walls end a little inside it, and the jamb covers that end. */
function jambDepth({ style }: DoorSpec): number {
  return style === 'glass' ? 0.04 : style === 'steel' ? 0.11 : 0.085
}

function buildCasing(mats: PaletteMaterials, wallMat: THREE.Material, capMat: THREE.Material, spec: DoorSpec, width: number): THREE.Group {
  const kit = new Kit()
  const { style } = spec
  const glazed = style === 'glass'
  const trim = style === 'walnut' ? mats.walnut : style === 'oak' ? mats.oakDark : mats.charcoal
  const depth = glazed ? 0.1 : 0.24
  const jamb = jambDepth(spec) + 0.01
  const above = (glazed ? WALL_TOP : WALL_HEIGHT) - DOOR_HEIGHT - 0.1

  // Jambs and head, with a wider architrave and a thin brass line on both faces of the wall
  for (const side of [-1, 1]) kit.box(trim, [jamb, DOOR_HEIGHT + 0.05, depth], [side * (width / 2 + 0.01 - jamb / 2), (DOOR_HEIGHT + 0.05) / 2, 0], { cast: true })
  kit.box(trim, [width, 0.08, depth], [0, DOOR_HEIGHT + 0.055, 0], { cast: true })
  if (glazed) {
    kit.box(mats.glass, [width - 0.04, above - 0.08, 0.02], [0, DOOR_HEIGHT + 0.1 + above / 2, 0])
    kit.box(mats.charcoal, [width, 0.1, 0.09], [0, WALL_TOP - 0.05, 0])
    kit.box(mats.brassAccent, [width, 0.014, 0.106], [0, DOOR_HEIGHT + 0.012, 0])
  } else {
    kit.box(wallMat, [width + 0.02, above, style === 'steel' ? 0.2 : 0.15], [0, DOOR_HEIGHT + 0.1 + above / 2, 0], { cast: true })
    // The coping of the wall carries on above the door
    kit.box(capMat, [width, 0.058, style === 'steel' ? 0.238 : 0.188], [0, WALL_HEIGHT + 0.025, 0], { r: 0.01 })
    for (const face of [-1, 1]) {
      const z = face * (depth / 2 - 0.005)
      for (const side of [-1, 1]) {
        kit.box(trim, [0.12, DOOR_HEIGHT + 0.06, 0.03], [side * (width / 2 + 0.045), (DOOR_HEIGHT + 0.06) / 2, z], { r: 0.008, cast: true })
        kit.box(style === 'steel' ? mats.metal : mats.brassAccent, [0.01, DOOR_HEIGHT, 0.034], [side * (width / 2 + 0.012), DOOR_HEIGHT / 2, z])
        kit.box(trim, [0.15, 0.2, 0.04], [side * (width / 2 + 0.045), 0.1, z], { r: 0.008 })
      }
      kit.box(trim, [width + 0.26, 0.13, 0.036], [0, DOOR_HEIGHT + 0.115, z], { r: 0.008, cast: true })
      if (style !== 'steel') kit.box(trim, [width + 0.34, 0.035, 0.07], [0, DOOR_HEIGHT + 0.195, z + face * 0.012], { r: 0.01, cast: true })
    }
  }
  // Sign board, lit from a slim brass gooseneck rail
  kit.box(SIGN_GREEN, [1.36, 0.28, 0.05], [0, DOOR_HEIGHT + 0.36, 0.115], { r: 0.014 })
  kit.box(mats.brassAccent, [1.38, 0.012, 0.056], [0, DOOR_HEIGHT + 0.226, 0.115])
  kit.box(mats.brassAccent, [1.38, 0.012, 0.056], [0, DOOR_HEIGHT + 0.494, 0.115])
  // Threshold
  kit.box(style === 'steel' ? '#8a9097' : mats.brassAccent, [width - 0.04, 0.01, 0.12], [0, 0.006, 0])
  return kit.build(`${spec.id}_frame`)
}

/** One leaf. The hinge is at local x = 0 and the leaf runs towards `dir`; both faces are finished. */
function buildLeaf(mats: PaletteMaterials, spec: DoorSpec, w: number, dir: number): THREE.Group {
  const kit = new Kit()
  const h = DOOR_HEIGHT - 0.03
  const mid = dir * (w / 2)
  const cy = h / 2 + 0.015
  const brass = mats.brassAccent

  switch (spec.style) {
    case 'walnut': {
      kit.box(mats.walnut, [w, h, 0.046], [mid, cy, 0], { r: 0.006, cast: true })
      for (const face of [-1, 1]) {
        // Tall upper and square lower panel, each inside a fine brass moulding
        for (const [y, ph] of [[1.52, 1.24], [0.5, 0.58]] as const) {
          const pw = w - 0.26
          kit.box(mats.oakDark, [pw, ph, 0.008], [mid, y, face * 0.0245], { r: 0.003 })
          kit.box(mats.walnut, [pw - 0.09, ph - 0.09, 0.012], [mid, y, face * 0.0275], { r: 0.005 })
          for (const s of [-1, 1]) {
            kit.box(brass, [0.008, ph, 0.01], [mid + (s * pw) / 2, y, face * 0.027])
            kit.box(brass, [pw + 0.008, 0.008, 0.01], [mid, y + (s * ph) / 2, face * 0.027])
          }
        }
      }
      break
    }
    case 'oak': {
      // Fluted lower half, glazed upper half with slim muntins
      for (const x of [0.045, w - 0.045]) kit.box(mats.oak, [0.09, h, 0.046], [dir * x, cy, 0], { r: 0.006, cast: true })
      for (const [y, rh] of [[0.09, 0.15], [0.98, 0.1], [h - 0.045, 0.12]] as const) kit.box(mats.oak, [w - 0.17, rh, 0.046], [mid, y, 0], { cast: true })
      kit.box(mats.oakDark, [w - 0.17, 0.78, 0.026], [mid, 0.55, 0], { cast: true })
      for (let i = 0; i < 9; i += 1) kit.cyl(mats.oak, 0.024, 0.024, 0.77, [mid - (w - 0.23) / 2 + (i * (w - 0.23)) / 8, 0.55, 0], { seg: 10 })
      kit.box(mats.glass, [w - 0.17, h - 1.13, 0.012], [mid, 1.02 + (h - 1.13) / 2, 0])
      kit.box(mats.oak, [0.018, h - 1.13, 0.03], [mid, 1.02 + (h - 1.13) / 2, 0])
      for (const y of [1.41, 1.8]) kit.box(mats.oak, [w - 0.17, 0.018, 0.03], [mid, y, 0])
      break
    }
    case 'glass': {
      for (const x of [0.03, w - 0.03]) kit.box(mats.charcoal, [0.06, h, 0.044], [dir * x, cy, 0], { r: 0.005, cast: true })
      for (const [y, rh] of [[0.11, 0.19], [h - 0.025, 0.08]] as const) kit.box(mats.charcoal, [w - 0.11, rh, 0.044], [mid, y, 0], { cast: true })
      kit.box(mats.glass, [w - 0.11, h - 0.28, 0.012], [mid, 0.2 + (h - 0.28) / 2, 0])
      for (const y of [0.76, 1.3, 1.84]) kit.box(brass, [w - 0.11, 0.014, 0.022], [mid, y, 0])
      kit.box(brass, [0.014, h - 0.28, 0.022], [mid, 0.2 + (h - 0.28) / 2, 0])
      break
    }
    case 'steel': {
      kit.box('#2b333c', [w, h, 0.05], [mid, cy, 0], { r: 0.006, cast: true })
      for (const face of [-1, 1]) {
        kit.box('#39434e', [w - 0.12, h - 0.16, 0.006], [mid, cy, face * 0.0265], { r: 0.002 })
        kit.box('#0b1117', [0.13, 0.86, 0.006], [dir * (w - 0.2), 1.62, face * 0.031], { r: 0.002 })
        kit.box('#34d399', [w - 0.2, 0.014, 0.006], [mid, 0.92, face * 0.031])
        kit.box(mats.metal, [w - 0.12, 0.24, 0.006], [mid, 0.18, face * 0.031])
      }
      break
    }
  }

  // Long pull handles where the leaves meet, and three hinges
  const grip = spec.style === 'steel' ? mats.metal : brass
  const handleX = dir * (w - 0.065)
  const handleY = spec.style === 'steel' ? 1.06 : 1.14
  const length = spec.style === 'steel' ? 0.5 : 0.86
  for (const face of [-1, 1]) {
    kit.cyl(grip, 0.013, 0.013, length, [handleX, handleY, face * 0.078], { seg: 12, cast: true })
    for (const s of [-1, 1]) {
      kit.cyl(grip, 0.009, 0.009, 0.055, [handleX, handleY + s * (length / 2 - 0.09), face * 0.05], { rot: [Math.PI / 2, 0, 0], seg: 10 })
      kit.ball(grip, 0.0155, [handleX, handleY + (s * length) / 2, face * 0.078], { seg: 10 })
    }
  }
  for (const y of [0.26, 1.16, 2.06]) kit.cyl(grip, 0.011, 0.011, 0.11, [0, y, 0], { seg: 8 })
  const leaf = kit.build(`${spec.id}_leaf`)
  return leaf
}
