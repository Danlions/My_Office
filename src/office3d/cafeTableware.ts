import * as THREE from 'three'
import { CAFE_SEATS, type CafeService } from './cafeService'
import { Kit } from './kit'

/** Saucers under the cups of guests, and the used cup, plate, and napkin they leave until the barista has cleared them. */
export class CafeTableware {
  readonly group = new THREE.Group()
  private readonly places = new Map<string, { used: THREE.Object3D; dirty: THREE.Object3D }>()

  constructor() {
    this.group.name = 'cafe_tableware'
    const used = new Kit()
    drawSaucer(used)
    used.box('#c9a267', [0.02, 0.002, 0.075], [0.052, 0.013, 0], { rot: [0, 0.3, 0] })
    const usedTemplate = used.build('place_used')

    const dirty = new Kit()
    drawSaucer(dirty)
    dirty.lathe('#f4f1ea', [[0, 0], [0.018, 0], [0.034, 0.02], [0.037, 0.048], [0.033, 0.048], [0.03, 0.02], [0, 0.012]], [0, 0.008, 0], { seg: 14 })
    dirty.cyl('#5d3a22', 0.028, 0.026, 0.002, [0, 0.026, 0], { seg: 12 })
    dirty.ring('#f4f1ea', 0.017, 0.004, [0.043, 0.034, 0], { rot: [Math.PI / 2, 0, 0], seg: 10 })
    dirty.cyl('#e9e4da', 0.07, 0.045, 0.01, [-0.15, 0.005, 0.03], { seg: 18 })
    for (let i = 0; i < 7; i += 1) dirty.ball('#b9783a', 0.006 + (i % 3) * 0.002, [-0.15 + Math.cos(i * 2.4) * 0.035, 0.013, 0.03 + Math.sin(i * 2.4) * 0.035], { seg: 5 })
    dirty.ball('#ffffff', 0.032, [0.13, 0.014, 0.05], { scale: [1.2, 0.55, 0.9], seg: 7 })
    const dirtyTemplate = dirty.build('place_dirty')

    for (const { spot, cup } of CAFE_SEATS) {
      const make = (template: THREE.Group) => {
        const place = template.clone()
        place.position.set(cup.x, cup.y, cup.z)
        place.rotation.y = spot.facing
        place.visible = false
        this.group.add(place)
        return place
      }
      this.places.set(spot.id, { used: make(usedTemplate), dirty: make(dirtyTemplate) })
    }
  }

  update(cafe: CafeService): void {
    for (const [spotId, { used, dirty }] of this.places) {
      const state = cafe.place(spotId)
      used.visible = state === 'used'
      dirty.visible = state === 'dirty'
    }
  }
}

function drawSaucer(kit: Kit): void {
  kit.lathe('#f4f1ea', [[0, 0], [0.03, 0.002], [0.066, 0.011], [0.064, 0.014], [0, 0.007]], [0, 0, 0], { seg: 16 })
}
