import * as THREE from 'three'
import { WALL_PILLARS, WALL_TOP, type PillarSpec, type WallSegmentSpec } from '../data/officeLayout'
import type { CafeMaterials } from './cafe'
import { Kit } from './kit'
import type { PaletteMaterials } from './props'

/** Square pillars on every corner and branch of the walls. They cover the wall ends and rise just above the coping. */
export function buildPillars(mats: PaletteMaterials, pillars: readonly PillarSpec[] = WALL_PILLARS): THREE.Group {
  const kit = new Kit()
  for (const { x, z, size } of pillars) {
    kit.box(mats.steelGrey, [size, WALL_TOP, size], [x, WALL_TOP / 2, z], { r: 0.015, cast: true })
    kit.box(mats.charcoal, [size + 0.05, 0.16, size + 0.05], [x, 0.08, z], { r: 0.012 })
    kit.box(mats.brassAccent, [size + 0.014, 0.018, size + 0.014], [x, 0.172, z])
    kit.box(mats.brassAccent, [size + 0.014, 0.018, size + 0.014], [x, WALL_TOP - 0.13, z])
    kit.box(mats.charcoal, [size + 0.05, 0.05, size + 0.05], [x, WALL_TOP - 0.012, z], { r: 0.012, cast: true })
  }
  return kit.build('wall_pillars')
}

/**
 * Steel-framed windows of the north and west sides, with one row of bays from pillar to pillar.
 * The inner walls meet the outside only at a pillar, never in the middle of the glass.
 */
export function buildWindowWalls(mats: PaletteMaterials, cafe: CafeMaterials, segments: readonly WallSegmentSpec[], pillars: readonly PillarSpec[] = WALL_PILLARS): THREE.Group {
  const kit = new Kit()
  for (const { from, to } of segments) {
    const alongX = from[1] === to[1]
    const line = alongX ? from[1] : from[0]
    const [start, end] = alongX ? [from[0], to[0]] : [from[1], to[1]]
    const stops = pillars.filter((p) => Math.abs((alongX ? p.z : p.x) - line) < 0.01)
      .map((p) => (alongX ? p.x : p.z))
      .filter((at) => at > start - 0.01 && at < end + 0.01)
      .sort((a, b) => a - b)
    for (let i = 1; i < stops.length; i += 1) {
      const width = stops[i]! - stops[i - 1]!
      const middle = (stops[i]! + stops[i - 1]!) / 2
      const place = alongX ? [middle, line, 0] as const : [line, middle, -Math.PI / 2] as const
      kit.at(place[0], 0, place[1], place[2], () => {
        const paneHeight = WALL_TOP - 0.6
        const paneY = 0.32 + paneHeight / 2
        kit.box(mats.steelGrey, [width, 0.32, 0.26], [0, 0.16, 0], { cast: true })
        kit.box(mats.oak, [width, 0.03, 0.32], [0, 0.332, 0], { r: 0.008 })
        kit.box(mats.steelGrey, [width, 0.28, 0.26], [0, WALL_TOP - 0.14, 0], { cast: true })
        kit.box(mats.brassAccent, [width, 0.014, 0.27], [0, WALL_TOP - 0.29, 0])
        kit.box(cafe.clearGlass, [width, paneHeight, 0.014], [0, paneY, 0])
        for (const y of [1.35, 2.35]) kit.box(mats.charcoal, [width, 0.045, 0.07], [0, y, 0])
        const panes = Math.max(2, Math.round(width / 1.6))
        for (let p = 1; p < panes; p += 1) kit.box(mats.charcoal, [0.045, paneHeight, 0.07], [-width / 2 + (p / panes) * width, paneY, 0], { cast: true })
      })
    }
  }
  return kit.build('window_walls')
}
