import * as THREE from 'three'
import { AGENTS, TEAM_DEFINITIONS } from '../data/agents'
import {
  LIBRARY_ARMCHAIR,
  LIBRARY_CHAIRS,
  LIBRARY_COFFEE_TABLE,
  LIBRARY_KIOSK,
  LIBRARY_LADDER,
  LIBRARY_LAMP,
  LIBRARY_SHELF,
  LIBRARY_SHELVES,
  LIBRARY_SOFA,
  LIBRARY_TABLE,
} from '../data/officeLayout'
import { BOOK_COLORS, drawArmchair, drawBooks, drawFloorLamp, drawSofa } from './furnishings'
import { Kit, type Placement } from './kit'
import type { PaletteMaterials } from './props'
import { SeatSet } from './seats'
import { SHELF_ATLAS, catalogScreenTexture, shelfAtlasLayout, shelfRows, skillShelfAtlasTexture } from './textures'

export interface LibraryHandle {
  group: THREE.Group
  /** Invisible click targets: one per shelf (`userData.shelfAgentId`), plus the catalogue screen. */
  hitboxes: THREE.Mesh[]
  seats: SeatSet
}

type Layout = ReturnType<typeof shelfAtlasLayout>

/** Plane showing a piece of the atlas, given in pixels from its top left corner. */
function atlasPlane(width: number, height: number, layout: Layout, px: number, py: number, pw: number, ph: number): THREE.PlaneGeometry {
  const plane = new THREE.PlaneGeometry(width, height)
  const uv = plane.getAttribute('uv')
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, (px + uv.getX(i) * pw) / layout.width, 1 - (py + (1 - uv.getY(i)) * ph) / layout.height)
  }
  return plane
}

/** Walnut shelf section with one labelled SKILL.md volume per skill of an agent, from the eye-level row on. */
function drawSkillShelf(kit: Kit, mats: PaletteMaterials, art: THREE.Material, layout: Layout, index: number, volumes: number, accent: string): void {
  const { width: w, height: h, depth: d } = LIBRARY_SHELF
  const inner = w - 0.09
  const face = d / 2
  for (const side of [-1, 1]) kit.box(mats.walnut, [0.045, h, d], [side * (w / 2 - 0.022), h / 2, 0], { cast: true })
  kit.box(mats.walnut, [w, 0.05, d], [0, h - 0.025, 0], { cast: true })
  kit.box('#3b2a20', [w - 0.05, h - 0.05, 0.014], [0, h / 2, -face + 0.008])
  // Closed cupboard at the bottom with brass pulls
  kit.box(mats.oakDark, [inner, 0.5, d - 0.04], [0, 0.31, -0.01], { cast: true })
  kit.box('#1d1a18', [inner, 0.06, d - 0.08], [0, 0.03, -0.02])
  for (const side of [-1, 1]) {
    kit.box(mats.walnut, [inner / 2 - 0.012, 0.46, 0.016], [(side * inner) / 4, 0.31, face - 0.014], { r: 0.005 })
    kit.box(mats.brassAccent, [0.012, 0.13, 0.016], [side * 0.04, 0.34, face + 0.002])
  }
  const rows = [0.58, 0.98, 1.44, 1.84]
  for (const y of rows) {
    kit.box(mats.walnut, [inner, 0.028, d - 0.03], [0, y, 0])
    kit.box(mats.brassAccent, [inner, 0.007, 0.006], [0, y + 0.008, face - 0.013])
  }
  const { rows: skillRows, slots } = shelfRows(volumes)
  if (skillRows < 3) drawBooks(kit, -inner / 2 + 0.02, inner / 2 - 0.02, 0.594, 0.06, 0.32, index * 7 + 5)
  drawBooks(kit, -inner / 2 + 0.02, inner / 2 - (index % 2 ? 0.34 : 0.05), 1.854, 0.06, 0.3, index * 11 + 3)
  if (index % 2) {
    kit.lathe(mats.ceramicWhite, [[0, 0], [0.05, 0], [0.075, 0.09], [0.04, 0.17], [0.045, 0.19], [0, 0.12]], [inner / 2 - 0.17, 1.854, 0.03], { seg: 16 })
  }
  if (skillRows < 2) {
    drawBooks(kit, -inner / 2 + 0.02, 0.02, 1.454, 0.06, 0.28, index * 5 + 9)
    for (let b = 0; b < 4; b += 1) {
      kit.box(BOOK_COLORS[(index + b * 3) % BOOK_COLORS.length]!, [0.25 - b * 0.015, 0.035, 0.18], [0.22, 1.472 + b * 0.036, 0.04], { rot: [0, b * 0.09 - 0.12, 0] })
    }
  }

  // Skill volumes: cloth-bound books in the agent's colour with the skill name on the spine
  const { cols, cellW, titleH, rowH } = SHELF_ATLAS
  const pitch = inner / slots
  const spine = cellW / slots
  for (let v = 0; v < volumes; v += 1) {
    const row = Math.floor(v / slots)
    const x = -inner / 2 + ((v % slots) + 0.5) * pitch
    const y = [0.994, 1.454, 0.594][row]!
    const bookH = (row ? 0.325 : 0.37) + (v % 3) * 0.013
    const cell = layout.firstRow[index]! + row
    kit.box(accent, [pitch - 0.012, bookH, 0.23], [x, y + bookH / 2, 0.035], { r: 0.006, cast: true })
    kit.box('#f3ead6', [pitch - 0.03, 0.012, 0.2], [x, y + bookH, 0.03])
    const face = atlasPlane(pitch - 0.02, bookH - 0.012, layout, (cell % cols) * cellW + (v % slots) * spine, layout.titlesH + Math.floor(cell / cols) * rowH, spine, rowH)
    kit.add(face, art, [x, y + bookH / 2, 0.1515])
  }

  // Ordinary books fill the rest of the last skill row
  const used = volumes - (skillRows - 1) * slots
  if (used < slots) drawBooks(kit, -inner / 2 + used * pitch + 0.02, inner / 2 - 0.02, [0.994, 1.454, 0.594][skillRows - 1]!, 0.06, 0.31, index * 13 + 1)

  // Lit title plate on the crown
  kit.box('#16211c', [inner, 0.17, 0.05], [0, h - 0.16, face - 0.03], { r: 0.008 })
  kit.add(atlasPlane(inner - 0.02, 0.148, layout, (index % cols) * cellW, Math.floor(index / cols) * titleH, cellW, titleH), art, [0, h - 0.16, face - 0.0035])
  kit.box(mats.studioLightGlow, [inner - 0.06, 0.012, 0.02], [0, h - 0.255, face - 0.04])
}

/** The skill library: a labelled shelf per agent, reading tables, a ladder, and a catalogue screen. */
export function buildLibrary(mats: PaletteMaterials): LibraryHandle {
  const kit = new Kit()
  const sections = AGENTS.map((agent) => ({
    agentId: agent.id,
    title: `${agent.id.slice(0, 2)}  ${agent.name}`,
    accent: TEAM_DEFINITIONS.find((team) => team.id === agent.teamId)?.accent ?? '#175940',
    volumes: (agent.skills ?? []).map((skill) => skill.name),
  }))
  const atlas = skillShelfAtlasTexture(sections)
  const layout = shelfAtlasLayout(sections.map((s) => s.volumes.length))
  const art = new THREE.MeshStandardMaterial({
    map: atlas,
    emissiveMap: atlas,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.22,
    roughness: 0.6,
  })
  const hitboxes: THREE.Mesh[] = []
  const { width: w, height: h, depth: d } = LIBRARY_SHELF
  LIBRARY_SHELVES.forEach(({ x, z, rotationY }, i) => {
    const section = sections[i]
    if (!section) return
    kit.at(x, 0, z, rotationY, () => drawSkillShelf(kit, mats, art, layout, i, section.volumes.length, section.accent))
    const hitbox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d + 0.04), mats.hitboxInvisible)
    hitbox.position.set(x, h / 2, z)
    hitbox.rotation.y = rotationY
    hitbox.userData.shelfAgentId = section.agentId
    hitboxes.push(hitbox)
  })

  kit.at(LIBRARY_TABLE.x, 0, LIBRARY_TABLE.z, Math.PI / 2, () => drawReadingTable(kit, mats, 0))

  // Rolling ladder leaning on the north shelves
  kit.at(LIBRARY_LADDER.x, 0, LIBRARY_LADDER.z, 0, () => {
    for (const side of [-1, 1]) kit.box(mats.oak, [0.04, 2.35, 0.06], [side * 0.21, 1.16, -0.02], { rot: [-0.16, 0, 0], cast: true })
    for (let i = 0; i < 7; i += 1) kit.box(mats.oak, [0.4, 0.03, 0.09], [0, 0.28 + i * 0.3, 0.12 - i * 0.049], { r: 0.006 })
    for (const side of [-1, 1]) kit.cyl('#15181c', 0.04, 0.04, 0.025, [side * 0.21, 0.04, 0.17], { rot: [0, 0, Math.PI / 2], seg: 12 })
  })

  const { x: ax, z: az, rotationY } = LIBRARY_ARMCHAIR
  kit.at(ax, 0, az, rotationY, () => drawArmchair(kit, mats, '#a4573a'))
  const sofaFabric = new THREE.MeshStandardMaterial({ color: '#2f5a4a', roughness: 0.84 })
  kit.at(LIBRARY_SOFA.x, 0, LIBRARY_SOFA.z, LIBRARY_SOFA.rotationY, () => drawSofa(kit, mats, sofaFabric))
  drawFloorLamp(kit, mats, LIBRARY_LAMP.x, LIBRARY_LAMP.z)

  // Low walnut table with an open book, a stack, and a cup
  const { x: cx, z: cz } = LIBRARY_COFFEE_TABLE
  kit.cyl(mats.walnut, 0.36, 0.36, 0.03, [cx, 0.42, cz], { seg: 36, cast: true })
  kit.ring(mats.brassAccent, 0.36, 0.009, [cx, 0.42, cz], { seg: 36 })
  kit.lathe(mats.brassAccent, [[0.22, 0], [0.21, 0.015], [0.035, 0.04], [0.03, 0.34], [0.12, 0.405]], [cx, 0, cz], { seg: 22, cast: true })
  for (let b = 0; b < 3; b += 1) kit.box(BOOK_COLORS[(b * 3 + 1) % BOOK_COLORS.length]!, [0.22, 0.032, 0.16], [cx + 0.14, 0.452 + b * 0.033, cz - 0.1], { rot: [0, 0.3 - b * 0.22, 0] })
  for (const page of [-1, 1]) kit.box('#faf6ea', [0.12, 0.012, 0.17], [cx - 0.12 + page * 0.06, 0.445, cz + 0.08], { rot: [0, 0, page * 0.1] })
  kit.lathe('#f4f1ea', [[0, 0], [0.026, 0], [0.036, 0.03], [0.036, 0.07], [0.031, 0.07], [0, 0.055]], [cx + 0.12, 0.436, cz + 0.19], { seg: 14 })

  // Catalogue kiosk beside the door, its screen towards the reader
  const { x: kx, z: kz } = LIBRARY_KIOSK
  const screen = catalogScreenTexture(sections.reduce((sum, s) => sum + s.volumes.length, 0), sections.length)
  const screenMat = new THREE.MeshStandardMaterial({ map: screen, emissiveMap: screen, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5, roughness: 0.3 })
  kit.at(kx, 0, kz, Math.PI, () => {
    kit.box(mats.charcoal, [0.5, 0.03, 0.38], [0, 0.015, 0], { r: 0.01, cast: true })
    kit.box(mats.walnut, [0.16, 0.98, 0.1], [0, 0.5, -0.04], { r: 0.02, cast: true })
    kit.box(mats.charcoal, [0.42, 0.54, 0.03], [0, 1.18, 0.02], { r: 0.012, rot: [-0.42, 0, 0], cast: true })
    kit.add(new THREE.PlaneGeometry(0.38, 0.5), screenMat, [0, 1.187, 0.0365], { rot: [-0.42, 0, 0] })
  })
  const kioskHit = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.5, 0.5), mats.hitboxInvisible)
  kioskHit.position.set(kx, 0.75, kz)
  kioskHit.userData.shelfAgentId = 'catalog'
  hitboxes.push(kioskHit)

  const chair = new Kit()
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) chair.cyl(mats.walnut, 0.018, 0.013, 0.44, [sx * 0.19, 0.22, sz * 0.18], { seg: 8, rot: [sz * -0.07, 0, sx * 0.07], cast: true })
  chair.box(mats.creamFabric, [0.46, 0.06, 0.44], [0, 0.465, 0], { r: 0.026, cast: true })
  for (const side of [-1, 1]) chair.box(mats.walnut, [0.028, 0.46, 0.028], [side * 0.2, 0.68, -0.2], { rot: [-0.12, 0, 0], cast: true })
  for (const y of [0.66, 0.77, 0.88]) chair.box(mats.walnut, [0.4, 0.055, 0.018], [0, y, -0.2 - (y - 0.68) * 0.12], { r: 0.007, rot: [-0.12, 0, 0] })
  const seats: Placement[] = LIBRARY_CHAIRS.map(({ x, z, facing }) => ({ x, z, rotationY: facing }))

  const group = new THREE.Group()
  group.name = 'library_furniture'
  const chairs = chair.buildInstanced('library_chairs', seats)
  group.add(kit.build('library_static'), chairs, ...hitboxes)
  return { group, hitboxes, seats: new SeatSet(chairs, seats) }
}

function drawReadingTable(kit: Kit, mats: PaletteMaterials, index: number): void {
  kit.box(mats.walnut, [1.8, 0.04, 0.9], [0, 0.745, 0], { r: 0.012, cast: true })
  kit.box(mats.leatherDark, [1.5, 0.003, 0.6], [0, 0.766, 0])
  kit.box(mats.oakDark, [1.62, 0.07, 0.74], [0, 0.69, 0])
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.cyl(mats.walnut, 0.032, 0.02, 0.68, [sx * 0.8, 0.34, sz * 0.36], { seg: 10, cast: true })
  // Banker's lamp with a green shade
  kit.cyl(mats.brassAccent, 0.075, 0.085, 0.02, [0, 0.776, 0], { seg: 18 })
  kit.cyl(mats.brassAccent, 0.009, 0.009, 0.28, [0, 0.92, 0], { seg: 8 })
  kit.cyl('#1f6b4d', 0.055, 0.075, 0.3, [0, 1.07, 0], { rot: [0, 0, Math.PI / 2], scale: [0.8, 1, 1], seg: 16 })
  kit.box(mats.studioLightGlow, [0.24, 0.008, 0.05], [0, 1.012, 0])
  // Open books at both ends and a stack
  for (const side of [-1, 1]) {
    const bx = side * 0.5
    for (const page of [-1, 1]) {
      kit.box('#faf6ea', [0.13, 0.012, 0.19], [bx + page * 0.066, 0.776, side * 0.16], { rot: [0, 0, page * 0.1] })
      for (let l = 0; l < 7; l += 1) kit.box('#a8b0b8', [0.09, 0.001, 0.004], [bx + page * 0.066, 0.7835, side * 0.16 - 0.07 + l * 0.023], { rot: [0, 0, page * 0.1] })
    }
  }
  for (let b = 0; b < 4; b += 1) kit.box(BOOK_COLORS[(index * 4 + b * 2) % BOOK_COLORS.length]!, [0.2, 0.032, 0.15], [0.74, 0.782 + b * 0.033, -0.22], { rot: [0, b * 0.14, 0] })
}
