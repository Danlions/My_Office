import * as THREE from 'three'
import { DESK, rowOffsetX, type DeskBlockSpec } from '../data/officeLayout'
import { Kit, joinGeometries, type Placement } from './kit'
import type { PaletteMaterials } from './props'
import { SeatSet } from './seats'

const DESK_TOP = DESK.height + 0.018
const SCREEN = { width: 0.64, height: 0.36 } as const

/**
 * Screen plus a light bar on the back of the housing. The bar samples the solid corner of the
 * status texture, so the status colour can also be read from behind the monitor.
 */
function makeStatusScreen(width: number, height: number): THREE.Mesh {
  const front = new THREE.PlaneGeometry(width, height)
  const bar = new THREE.PlaneGeometry(width * 0.72, 0.03)
    .rotateY(Math.PI)
    .translate(0, height * 0.24, -0.052)
  const barUv = bar.getAttribute('uv')
  for (let i = 0; i < barUv.count; i += 1) barUv.setXY(i, 0.012, 0.98)
  const geometry = joinGeometries([front, bar], false)
  front.dispose()
  bar.dispose()
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.16,
      roughness: 0.25,
    }),
  )
}

/** Monitor standing at (x, z) on a surface of height `y`, facing +z. Returns the screen position. */
function drawMonitorBody(kit: Kit, mats: PaletteMaterials, x: number, y: number, z: number, w: number, h: number): THREE.Vector3 {
  const centreY = y + 0.13 + h / 2
  kit.box(mats.steelGrey, [0.24, 0.012, 0.17], [x, y + 0.006, z - 0.02], { r: 0.005 })
  kit.box(mats.steelGrey, [0.05, 0.3, 0.02], [x, y + 0.15, z - 0.07], { r: 0.008 })
  kit.box('#15181d', [w + 0.024, h + 0.03, 0.022], [x, centreY - 0.003, z - 0.012], { r: 0.009, cast: true })
  kit.box('#22272e', [w * 0.62, h * 0.62, 0.026], [x, centreY, z - 0.034], { r: 0.012 })
  kit.box('#3f4752', [0.03, 0.004, 0.003], [x, centreY - h / 2 - 0.01, z])
  return new THREE.Vector3(x, centreY, z + 0.0015)
}

export function drawKeyboard(kit: Kit, x: number, y: number, z: number, dark: boolean): void {
  const body = dark ? '#262b33' : '#d5d9de'
  const key = dark ? '#4a525e' : '#fbfbfa'
  kit.box(body, [0.43, 0.014, 0.14], [x, y + 0.008, z], { r: 0.005, rot: [0.05, 0, 0] })
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 14; col += 1) {
      const accent = (row === 0 && col === 0) || (row === 2 && col === 13)
      kit.box(accent ? '#e08a3c' : key, [0.024, 0.008, 0.022], [
        x - 0.19 + col * 0.0292,
        y + 0.0185 - row * 0.0013,
        z - 0.045 + row * 0.0265,
      ])
    }
  }
  kit.box(key, [0.16, 0.008, 0.02], [x - 0.02, y + 0.013, z + 0.057])
  for (const side of [-1, 1]) {
    for (const i of [0, 1, 2]) {
      kit.box(key, [0.032, 0.008, 0.02], [x - 0.02 + side * (0.103 + i * 0.037), y + 0.013, z + 0.057])
    }
  }
}

export function drawMouse(kit: Kit, x: number, y: number, z: number, dark: boolean): void {
  kit.box('#2f3640', [0.24, 0.004, 0.2], [x, y + 0.002, z], { r: 0.0015 })
  kit.ball(dark ? '#1d2127' : '#eceef0', 0.03, [x, y + 0.008, z], { scale: [1, 0.75, 1.75], seg: 12 })
  kit.box('#8b95a1', [0.006, 0.01, 0.018], [x, y + 0.028, z - 0.022])
}

export function drawMug(kit: Kit, x: number, y: number, z: number, color: string): void {
  kit.lathe(color, [[0, 0], [0.034, 0.002], [0.039, 0.02], [0.039, 0.09], [0.034, 0.09], [0.034, 0.078], [0, 0.078]], [x, y, z], { seg: 14 })
  kit.cyl('#3b2415', 0.033, 0.033, 0.002, [x, y + 0.079, z], { seg: 12 })
  kit.ring(color, 0.024, 0.006, [x + 0.046, y + 0.047, z], { rot: [Math.PI / 2, 0, 0], seg: 12 })
}

export function drawDeskLamp(kit: Kit, mats: PaletteMaterials, x: number, y: number, z: number, side: number): void {
  kit.cyl(mats.charcoal, 0.065, 0.075, 0.018, [x, y + 0.009, z])
  kit.tube(mats.brassAccent, [[x, y + 0.01, z], [x + side * 0.05, y + 0.22, z - 0.01], [x - side * 0.03, y + 0.42, z + 0.05]], 0.008)
  kit.ball(mats.brassAccent, 0.014, [x + side * 0.05, y + 0.22, z - 0.01], { seg: 8 })
  kit.lathe(mats.charcoal, [[0.062, 0], [0.05, 0.035], [0.022, 0.07], [0, 0.075]], [x - side * 0.045, y + 0.385, z + 0.075], { rot: [0.3, 0, side * 0.25] })
  kit.cyl(mats.studioLightGlow, 0.05, 0.05, 0.006, [x - side * 0.045, y + 0.388, z + 0.077], { rot: [0.3, 0, side * 0.25], seg: 12 })
}

export function drawPenCup(kit: Kit, mats: PaletteMaterials, x: number, y: number, z: number): void {
  kit.cyl(mats.charcoal, 0.034, 0.03, 0.09, [x, y + 0.045, z], { seg: 12 })
  const pens = ['#2563eb', '#dc2626', '#f2c21b', '#15803d', '#e5e7eb']
  pens.forEach((color, i) => {
    const angle = (i / pens.length) * Math.PI * 2
    kit.cyl(color, 0.0045, 0.0045, 0.14, [x + Math.cos(angle) * 0.016, y + 0.1, z + Math.sin(angle) * 0.016], {
      seg: 6,
      rot: [Math.sin(angle) * 0.18, 0, -Math.cos(angle) * 0.18],
    })
  })
}

export function drawPhone(kit: Kit, x: number, y: number, z: number): void {
  kit.box('#1f242b', [0.17, 0.035, 0.18], [x, y + 0.022, z], { r: 0.012, rot: [0.18, 0, 0] })
  kit.box('#12151a', [0.045, 0.034, 0.19], [x - 0.055, y + 0.056, z], { r: 0.014, rot: [0.18, 0, 0] })
  kit.box('#7fb7a5', [0.07, 0.004, 0.035], [x + 0.03, y + 0.05, z - 0.05], { rot: [0.18, 0, 0] })
  for (let i = 0; i < 12; i += 1) {
    kit.box('#cbd2da', [0.015, 0.006, 0.013], [
      x + 0.008 + (i % 3) * 0.022,
      y + 0.046 - Math.floor(i / 3) * 0.0036,
      z - 0.015 + Math.floor(i / 3) * 0.02,
    ])
  }
}

function drawPaperTray(kit: Kit, x: number, y: number, z: number): void {
  for (const level of [0, 1]) {
    const base = y + 0.006 + level * 0.075
    kit.box('#2b3139', [0.25, 0.006, 0.31], [x, base, z])
    kit.box('#2b3139', [0.25, 0.04, 0.006], [x, base + 0.02, z - 0.152])
    for (const side of [-1, 1]) kit.box('#2b3139', [0.006, 0.04, 0.31], [x + side * 0.122, base + 0.02, z])
    kit.box('#f6f4ee', [0.21, 0.018 + level * 0.008, 0.285], [x, base + 0.015, z + 0.005], { rot: [0, 0.03 - level * 0.05, 0] })
  }
}

export function drawNotebook(kit: Kit, x: number, y: number, z: number, cover: string, turn: number): void {
  kit.at(x, y, z, turn, () => {
    kit.box('#f8f6f0', [0.14, 0.013, 0.2], [0.002, 0.008, 0])
    kit.box(cover, [0.148, 0.004, 0.208], [0, 0.0165, 0], { r: 0.0015 })
    kit.box('#1f2937', [0.004, 0.005, 0.208], [0.055, 0.0175, 0])
    kit.cyl('#111827', 0.004, 0.004, 0.14, [-0.01, 0.024, 0], { rot: [Math.PI / 2, 0, 0.2], seg: 6 })
  })
}

function drawSucculent(kit: Kit, mats: PaletteMaterials, x: number, y: number, z: number): void {
  kit.lathe(mats.ceramicWhite, [[0, 0], [0.036, 0], [0.048, 0.07], [0.042, 0.07], [0.04, 0.06], [0, 0.06]], [x, y, z], { seg: 12 })
  for (let i = 0; i < 14; i += 1) {
    const inner = i >= 8
    kit.leaf(i % 2 ? '#5b9a6b' : '#3f7f54', inner ? 0.065 : 0.09, 0.09, [x, y + 0.062, z], inner ? 1.1 : 0.5, i * 2.4)
  }
}

function drawPedestal(kit: Kit, mats: PaletteMaterials, x: number, z: number): void {
  kit.box(mats.ceramicWhite, [0.38, 0.52, 0.5], [x, 0.31, z], { r: 0.012, cast: true })
  const drawers = [0.13, 0.13, 0.22]
  let top = 0.56
  for (const h of drawers) {
    kit.box('#e4e2dc', [0.36, h - 0.012, 0.012], [x, top - h / 2, z + 0.254], { r: 0.004 })
    kit.box(mats.metal, [0.12, 0.01, 0.014], [x, top - 0.03, z + 0.264])
    top -= h + 0.006
  }
  for (const dx of [-0.15, 0.15]) {
    for (const dz of [-0.2, 0.2]) kit.ball('#1a1d22', 0.025, [x + dx, 0.025, z + dz], { seg: 8 })
  }
}

function drawPcTower(kit: Kit, x: number, z: number): void {
  kit.box('#1b1f25', [0.19, 0.42, 0.4], [x, 0.25, z], { r: 0.01, cast: true })
  kit.box('#2c333c', [0.15, 0.36, 0.006], [x, 0.25, z + 0.202])
  kit.box('#38bdf8', [0.09, 0.006, 0.004], [x, 0.41, z + 0.207])
  for (let i = 0; i < 7; i += 1) kit.box('#0f1216', [0.11, 0.008, 0.004], [x, 0.14 + i * 0.024, z + 0.207])
  kit.box('#1b1f25', [0.2, 0.03, 0.36], [x, 0.018, z])
}

/** One small thing on each desk that hints at what its owner does. */
const DESK_ACCESSORY: Record<string, (kit: Kit, mats: PaletteMaterials, x: number, y: number, z: number) => void> = {
  // Breadboard with a microcontroller and jumper wires
  '01-iot-mekatronika': (kit, _mats, x, y, z) => {
    kit.box('#f4f1ea', [0.17, 0.012, 0.09], [x, y + 0.006, z], { r: 0.003 })
    kit.box('#14532d', [0.07, 0.006, 0.035], [x - 0.02, y + 0.018, z])
    kit.box('#cbd5e1', [0.022, 0.006, 0.02], [x - 0.03, y + 0.023, z])
    const wires = ['#dc2626', '#facc15', '#2563eb', '#16a34a']
    wires.forEach((color, i) =>
      kit.tube(color, [[x + 0.01 + i * 0.006, y + 0.015, z - 0.02], [x + 0.04, y + 0.05 + i * 0.008, z], [x + 0.065, y + 0.013, z - 0.03 + i * 0.02]], 0.0025),
    )
    kit.cyl('#ef4444', 0.006, 0.006, 0.016, [x + 0.07, y + 0.02, z + 0.02], { seg: 8 })
  },
  // Rubber duck for debugging
  '02-software-web': (kit, _mats, x, y, z) => {
    kit.ball('#facc15', 0.04, [x, y + 0.032, z], { scale: [1, 0.8, 1.25] })
    kit.ball('#facc15', 0.026, [x, y + 0.078, z + 0.02])
    kit.ball('#f97316', 0.012, [x, y + 0.074, z + 0.047], { scale: [1.1, 0.5, 1], seg: 8 })
    for (const side of [-1, 1]) kit.ball('#111827', 0.004, [x + side * 0.012, y + 0.086, z + 0.041], { seg: 6 })
  },
  // Pen tablet and colour swatches
  '03-ui-ux': (kit, _mats, x, y, z) => {
    kit.box('#23272e', [0.24, 0.008, 0.16], [x, y + 0.004, z], { r: 0.003 })
    kit.box('#343b45', [0.19, 0.002, 0.125], [x + 0.01, y + 0.009, z])
    kit.cyl('#e5e7eb', 0.004, 0.003, 0.14, [x + 0.03, y + 0.014, z + 0.01], { rot: [Math.PI / 2, 0, 0.7], seg: 6 })
    const swatches = ['#2563eb', '#60a5fa', '#f97316', '#facc15', '#16a34a']
    swatches.forEach((color, i) => kit.box(color, [0.03, 0.002, 0.1], [x - 0.19, y + 0.002 + i * 0.002, z], { rot: [0, 0.5 - i * 0.22, 0] }))
  },
  // Stacked reports with a stapler
  '04-dokumen': (kit, _mats, x, y, z) => {
    const covers = ['#b45309', '#1d4ed8', '#f8f6f0', '#0f766e']
    covers.forEach((color, i) => kit.box(color, [0.21, 0.018, 0.28], [x, y + 0.009 + i * 0.019, z], { rot: [0, (i - 1.5) * 0.07, 0] }))
    kit.box('#111827', [0.035, 0.03, 0.12], [x + 0.02, y + 0.1, z], { r: 0.01 })
  },
  // Render reference: sphere, cube, and cone
  '05-3d-animasi': (kit, mats, x, y, z) => {
    kit.ball(mats.metal, 0.04, [x - 0.07, y + 0.04, z], { seg: 18 })
    kit.box('#f97316', [0.06, 0.06, 0.06], [x + 0.01, y + 0.03, z], { r: 0.004, rot: [0, 0.6, 0] })
    kit.cyl('#2563eb', 0.001, 0.035, 0.08, [x + 0.09, y + 0.04, z], { seg: 16 })
  },
  // Clapperboard and studio headphones
  '06-video-motion': (kit, _mats, x, y, z) => {
    kit.box('#111418', [0.2, 0.14, 0.012], [x, y + 0.075, z], { rot: [-0.25, 0, 0] })
    for (let i = 0; i < 6; i += 1) {
      kit.box(i % 2 ? '#111418' : '#f8fafc', [0.034, 0.022, 0.014], [x - 0.085 + i * 0.034, y + 0.158, z - 0.018], { rot: [-0.25, 0, 0.08] })
    }
  },
  // Microphone on a stand
  '07-konten-edukasi-motivasi': (kit, mats, x, y, z) => {
    kit.cyl(mats.charcoal, 0.05, 0.055, 0.014, [x, y + 0.007, z])
    kit.cyl(mats.metal, 0.006, 0.006, 0.16, [x, y + 0.09, z], { seg: 8 })
    kit.cyl('#23272e', 0.028, 0.028, 0.08, [x, y + 0.21, z], { rot: [0.35, 0, 0] })
    kit.ball(mats.metal, 0.03, [x, y + 0.255, z + 0.016], { seg: 12 })
    kit.ring('#e2582a', 0.029, 0.004, [x, y + 0.235, z + 0.009], { rot: [0.35, 0, 0] })
  },
  // Open reference book and a magnifier
  '08-researcher-rekomendasi': (kit, mats, x, y, z) => {
    for (const side of [-1, 1]) {
      kit.box('#faf7ef', [0.12, 0.014, 0.18], [x + side * 0.06, y + 0.012, z], { rot: [0, 0, side * 0.12] })
      for (let i = 0; i < 6; i += 1) kit.box('#9aa3ad', [0.085, 0.001, 0.004], [x + side * 0.06, y + 0.0205, z - 0.06 + i * 0.023], { rot: [0, 0, side * 0.12] })
    }
    kit.ring(mats.brassAccent, 0.034, 0.005, [x + 0.17, y + 0.008, z])
    kit.cyl('#5b3a22', 0.006, 0.007, 0.08, [x + 0.17, y + 0.008, z + 0.075], { rot: [Math.PI / 2, 0, 0], seg: 8 })
  },
  // Upright binders
  '09-file-manager': (kit, _mats, x, y, z) => {
    const spines = ['#475569', '#64748b', '#b45309', '#0f766e', '#334155']
    spines.forEach((color, i) => {
      kit.box(color, [0.042, 0.27, 0.22], [x - 0.1 + i * 0.047, y + 0.135, z], { r: 0.003 })
      kit.box('#f5f3ec', [0.026, 0.09, 0.002], [x - 0.1 + i * 0.047, y + 0.18, z + 0.111])
    })
  },
  // Model rocket
  '10-release': (kit, _mats, x, y, z) => {
    kit.lathe('#f1f5f9', [[0.018, 0.03], [0.03, 0.07], [0.03, 0.14], [0.016, 0.2], [0, 0.225]], [x, y, z])
    kit.lathe('#dc2626', [[0.0165, 0.2], [0.008, 0.215], [0, 0.23]], [x, y, z])
    kit.ball('#0ea5e9', 0.012, [x, y + 0.135, z + 0.027], { seg: 8 })
    for (let i = 0; i < 3; i += 1) {
      kit.at(x, y, z, (i * Math.PI * 2) / 3, () => kit.box('#dc2626', [0.006, 0.07, 0.04], [0, 0.035, 0.038]))
    }
    kit.cyl('#1f2937', 0.05, 0.055, 0.01, [x, y + 0.005, z])
  },
  // Padlock
  '11-security': (kit, mats, x, y, z) => {
    kit.box(mats.brassAccent, [0.09, 0.075, 0.04], [x, y + 0.038, z], { r: 0.01 })
    kit.tube(mats.metal, [[x - 0.028, y + 0.07, z], [x - 0.026, y + 0.115, z], [x, y + 0.135, z], [x + 0.026, y + 0.115, z], [x + 0.028, y + 0.07, z]], 0.008, { seg: 8 })
    kit.cyl('#1f2937', 0.008, 0.008, 0.004, [x, y + 0.042, z + 0.021], { rot: [Math.PI / 2, 0, 0], seg: 10 })
  },
  // Checklist clipboard
  '12-supervisor': (kit, mats, x, y, z) => {
    kit.box('#7a4f2f', [0.19, 0.006, 0.26], [x, y + 0.003, z], { r: 0.002 })
    kit.box('#fbfaf5', [0.17, 0.003, 0.225], [x, y + 0.0075, z + 0.008])
    kit.box(mats.metal, [0.07, 0.012, 0.025], [x, y + 0.013, z - 0.11], { r: 0.004 })
    for (let i = 0; i < 5; i += 1) {
      kit.box('#16a34a', [0.014, 0.002, 0.014], [x - 0.06, y + 0.0095, z - 0.07 + i * 0.036])
      kit.box('#8d97a3', [0.09, 0.002, 0.005], [x + 0.01, y + 0.0095, z - 0.07 + i * 0.036])
    }
  },
}

const MUG_COLORS = ['#e8e4da', '#2e6f58', '#c2410c', '#27446b', '#d9a441', '#8b3a4a']
const COVER_COLORS = ['#274c77', '#7a2e2e', '#2e6f58', '#b7791f', '#4b3f72', '#334155']

/** Everything on and under one desk. The sitter is at +z and looks towards -z. */
function drawStation(kit: Kit, mats: PaletteMaterials, agentId: string, variant: number): THREE.Vector3 {
  const { width: w, depth: d } = DESK
  // Desk: wooden top with a dark bevel, steel legs, and a cable grommet
  kit.box(mats.oak, [w - 0.012, 0.036, d - 0.02], [0, DESK.height, d / 2], { r: 0.01, cast: true })
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.07)
    kit.box(mats.charcoal, [0.05, 0.03, d - 0.1], [x, DESK.height - 0.035, d / 2], { r: 0.006 })
    kit.box(mats.charcoal, [0.05, DESK.height - 0.05, 0.05], [x, (DESK.height - 0.05) / 2, d - 0.1], { r: 0.008, cast: true })
    kit.box(mats.charcoal, [0.05, DESK.height - 0.05, 0.05], [x, (DESK.height - 0.05) / 2, 0.08], { r: 0.008 })
    kit.cyl('#15181d', 0.03, 0.034, 0.012, [x, 0.006, d - 0.1], { seg: 10 })
  }
  kit.box(mats.charcoal, [w - 0.24, 0.05, 0.1], [0, 0.6, 0.1])
  kit.cyl('#1f242b', 0.035, 0.035, 0.004, [0.2, DESK_TOP + 0.001, 0.1])

  const screen = drawMonitorBody(kit, mats, 0, DESK_TOP, 0.24, SCREEN.width, SCREEN.height)
  kit.tube('#15181d', [[0, DESK_TOP + 0.15, 0.15], [0.08, DESK_TOP + 0.02, 0.12], [0.2, DESK_TOP, 0.1]], 0.005)

  const dark = variant % 2 === 0
  kit.box(variant % 3 === 0 ? '#3b4654' : variant % 3 === 1 ? '#5a4a3c' : '#3f5a4f', [0.84, 0.004, 0.32], [0.09, DESK_TOP + 0.002, 0.59], { r: 0.0015 })
  drawKeyboard(kit, 0, DESK_TOP + 0.004, 0.58, dark)
  drawMouse(kit, 0.36, DESK_TOP + 0.004, 0.58, dark)

  // Alternate which side holds the tall things so neighbouring desks do not look copied
  const side = variant % 2 === 0 ? 1 : -1
  drawDeskLamp(kit, mats, -side * 0.66, DESK_TOP, 0.16, -side)
  drawPaperTray(kit, side * 0.63, DESK_TOP, 0.2)
  drawPenCup(kit, mats, -side * 0.46, DESK_TOP, 0.14)
  drawSucculent(kit, mats, side * 0.43, DESK_TOP, 0.12)
  if (side > 0) drawPhone(kit, 0.65, DESK_TOP, 0.52)
  else drawPhone(kit, 0.66, DESK_TOP, 0.24)
  drawMug(kit, side > 0 ? -0.36 : -0.44, DESK_TOP, 0.44, MUG_COLORS[variant % MUG_COLORS.length]!)
  drawNotebook(kit, -0.62, DESK_TOP, 0.63, COVER_COLORS[variant % COVER_COLORS.length]!, 0.18)
  DESK_ACCESSORY[agentId]?.(kit, mats, side > 0 ? -0.6 : 0.64, DESK_TOP, side > 0 ? 0.38 : 0.5)

  drawPedestal(kit, mats, side * 0.52, 0.42)
  drawPcTower(kit, -side * 0.58, 0.34)
  return screen
}

export interface DeskBlockHandle {
  group: THREE.Group
  /** Status screen of each agent sitting at this block. */
  screens: Map<string, THREE.Mesh>
}

/** Six desks: three in front and three behind, separated by a low fabric screen. */
export function buildDeskBlock(mats: PaletteMaterials, spec: DeskBlockSpec): DeskBlockHandle {
  const kit = new Kit()
  const screens = new Map<string, THREE.Mesh>()
  spec.rows.forEach((row, rowIndex) => {
    row.agentIds.forEach((agentId, index) => {
      const x = rowOffsetX(index, row.agentIds.length)
      const rotationY = row.side === 'south' ? 0 : Math.PI
      let anchor = new THREE.Vector3()
      kit.at(x, 0, 0, rotationY, () => {
        anchor = drawStation(kit, mats, agentId, rowIndex * 3 + index + (spec.id === 'desk-block-b' ? 1 : 0))
      })
      const mesh = makeStatusScreen(SCREEN.width, SCREEN.height)
      mesh.name = `monitor_${agentId}`
      mesh.position.copy(anchor.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)).add(new THREE.Vector3(x, 0, 0))
      mesh.rotation.y = rotationY
      screens.set(agentId, mesh)
    })
  })

  // Shared screen between the rows, with pinned notes
  const width = DESK.width * 3
  kit.box(mats.sageAccent, [width - 0.06, 0.34, 0.034], [0, DESK.height + 0.2, 0], { r: 0.012, cast: true })
  kit.box(mats.oakDark, [width - 0.04, 0.018, 0.05], [0, DESK.height + 0.378, 0], { r: 0.005 })
  const notes = ['#fde68a', '#bfdbfe', '#fecaca', '#bbf7d0', '#f8fafc']
  for (let i = 0; i < 24; i += 1) {
    const front = i % 2 === 0 ? 1 : -1
    const station = (i % 3) - 1
    kit.box(notes[i % notes.length]!, [0.055, 0.055, 0.002], [
      station * DESK.width + (i % 4 < 2 ? -0.44 : 0.4) + (Math.floor(i / 6) % 2) * 0.07,
      DESK.height + 0.24 + (Math.floor(i / 12) % 2) * 0.065,
      front * 0.0185,
    ], { rot: [0, 0, ((i * 7) % 5) * 0.05 - 0.1] })
  }

  const group = kit.build(spec.id)
  for (const mesh of screens.values()) group.add(mesh)
  return { group, screens }
}

/** Wide monitor, keyboard, and mouse for the Orchestrator. Sits on a surface of height `y`, facing +z. */
export function buildLeadWorkstation(mats: PaletteMaterials, y: number): { group: THREE.Group; screen: THREE.Mesh } {
  const kit = new Kit()
  const width = 0.86
  const height = 0.46
  const position = drawMonitorBody(kit, mats, 0, y, -0.2, width, height)
  kit.box('#4a3426', [0.9, 0.004, 0.36], [0.06, y + 0.002, 0.24], { r: 0.0015 })
  drawKeyboard(kit, 0, y + 0.004, 0.24, true)
  drawMouse(kit, 0.36, y + 0.004, 0.24, true)
  drawMug(kit, -0.42, y, 0.1, '#175940')
  drawPhone(kit, 0.78, y, 0.02)
  drawPenCup(kit, mats, -0.62, y, -0.2)
  drawNotebook(kit, -0.72, y, 0.22, '#175940', 0.15)
  drawDeskLamp(kit, mats, -0.96, y, -0.25, -1)
  const group = kit.build('lead_workstation')
  const screen = makeStatusScreen(width, height)
  screen.position.copy(position)
  group.add(screen)
  return { group, screen }
}

/** Ergonomic task chairs. The sitter faces local +z. */
export function buildTaskChairs(mats: PaletteMaterials, placements: readonly Placement[], name: string): { group: THREE.Group; seats: SeatSet } {
  const kit = new Kit()
  const frame = '#23282f'
  // Five-star base on castors
  for (let i = 0; i < 5; i += 1) {
    kit.at(0, 0, 0, (i * Math.PI * 2) / 5, () => {
      kit.box(frame, [0.045, 0.03, 0.28], [0, 0.085, 0.15], { r: 0.012, rot: [0.1, 0, 0] })
      kit.ball('#101317', 0.028, [0, 0.03, 0.27], { seg: 8, scale: [1.1, 1, 1] })
    })
  }
  kit.cyl(mats.metal, 0.022, 0.022, 0.24, [0, 0.22, 0])
  kit.cyl(frame, 0.04, 0.045, 0.14, [0, 0.16, 0])
  kit.box(frame, [0.24, 0.04, 0.26], [0, 0.355, 0], { r: 0.012 })
  // Seat cushion with a softer front edge
  kit.box('#39424e', [0.49, 0.085, 0.47], [0, 0.415, 0.02], { r: 0.036, cast: true })
  kit.box('#2c333d', [0.46, 0.03, 0.44], [0, 0.375, 0.02], { r: 0.012 })
  // Mesh back inside a frame, lumbar support, headrest
  kit.shell('#4b5563', 0.36, 0.5, 0.018, 1.25, [0, 0.53, 0.14], { rot: [-0.12, 0, 0], cast: true })
  for (const side of [-1, 1]) {
    kit.box(frame, [0.03, 0.54, 0.032], [side * 0.215, 0.79, -0.18], { r: 0.012, rot: [-0.12, 0, 0] })
  }
  for (const y of [0.52, 1.02]) kit.shell(frame, 0.366, 0.022, 0.028, 1.27, [0, y, 0.14 - (y - 0.53) * 0.12], { rot: [-0.12, 0, 0] })
  kit.shell('#39424e', 0.345, 0.09, 0.02, 0.9, [0, 0.64, 0.127], { rot: [-0.12, 0, 0] })
  kit.tube(frame, [[0, 0.36, -0.08], [0, 0.4, -0.24], [0, 0.6, -0.255], [0, 0.78, -0.255]], 0.02)
  kit.box('#39424e', [0.26, 0.13, 0.05], [0, 1.17, -0.26], { r: 0.024, cast: true })
  kit.box(frame, [0.04, 0.1, 0.02], [0, 1.08, -0.265])
  // Armrests
  for (const side of [-1, 1]) {
    kit.tube(frame, [[side * 0.14, 0.36, -0.02], [side * 0.28, 0.38, -0.02], [side * 0.285, 0.6, -0.02]], 0.014)
    kit.box('#14171b', [0.065, 0.025, 0.24], [side * 0.285, 0.615, 0.02], { r: 0.011 })
  }
  const group = kit.buildInstanced(name, placements)
  return { group, seats: new SeatSet(group, placements) }
}
