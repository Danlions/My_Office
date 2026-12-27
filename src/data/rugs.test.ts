import { describe, expect, it } from 'vitest'
import { ARCHITECTURAL_SEGMENTS, DOORS, FURNITURE_OBSTACLES, OFFICE_RUGS, centeredRect, doorLeafObstacles, segmentToRect, type Rect2D } from './officeLayout'
import { UPPER_DOORS, UPPER_FURNITURE, UPPER_RUGS, UPPER_SEGMENTS } from './upperFloor'

/** Free floor between a rug and a wall or a piece of furniture beside it, and between two rugs */
const CLEARANCE = 0.33
const BETWEEN_RUGS = 0.9
/** Bare rug around the things that stand on it */
const MARGIN = 0.15

/** Distance between two boxes along the axis that separates them; negative when they overlap */
const gap = (a: Rect2D, b: Rect2D) => Math.max(a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ)
const margin = (rug: Rect2D, o: Rect2D) => Math.min(o.minX - rug.minX, rug.maxX - o.maxX, o.minZ - rug.minZ, rug.maxZ - o.maxZ)

describe('karpet', () => {
  it.each([
    ['lantai 1', OFFICE_RUGS, FURNITURE_OBSTACLES, ARCHITECTURAL_SEGMENTS, DOORS],
    ['lantai 2', UPPER_RUGS, UPPER_FURNITURE, UPPER_SEGMENTS, UPPER_DOORS],
  ] as const)('%s: tidak mepet ke dinding, perabot, atau karpet lain', (_floor, specs, furniture, segments, doors) => {
    const rugs = specs.map(({ id, x, z, width, depth }) => centeredRect(id, x, z, width, depth))
    const things = [...furniture, ...segments.map(segmentToRect), ...doorLeafObstacles(doors)]
    rugs.forEach((rug, i) => {
      for (const o of things) {
        if (gap(rug, o) < CLEARANCE) expect(margin(rug, o), `${o.id} di karpet ${rug.id}`).toBeGreaterThan(MARGIN)
      }
      for (const other of rugs.slice(i + 1)) expect(gap(rug, other), `${rug.id} dan ${other.id}`).toBeGreaterThan(BETWEEN_RUGS)
    })
  })
})
