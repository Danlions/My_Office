import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { BARISTA_AISLE, CAFE_QUEUE } from '../data/officeLayout'
import { AgentNavigationSystem } from './agentNavigation'
import { CafeBarista } from './barista'
import { CAFE_SEATS } from './cafeService'

const IDS = AGENTS.map((a) => a.id)

function setup(idleLife = false) {
  const nav = new AgentNavigationSystem(IDS, { idleLife, seed: 5 })
  const barista = new CafeBarista(nav)
  let elapsed = 0
  const step = () => {
    elapsed += 1 / 30
    nav.step(1 / 30)
    barista.update(elapsed, 1 / 30, false)
  }
  return { nav, barista, step }
}

describe('barista kafe', () => {
  it('tanpa tamu selalu berada di balik bar dan bergerak tanpa lompatan', () => {
    const { barista, step } = setup()
    const visited = new Set<number>()
    let last = { x: barista.position.x, z: barista.position.z }
    for (let frame = 0; frame < 120 * 30; frame += 1) {
      step()
      const { x, z } = barista.position
      expect(x).toBeGreaterThan(BARISTA_AISLE.minX)
      expect(x).toBeLessThan(BARISTA_AISLE.maxX)
      expect(z).toBeGreaterThan(BARISTA_AISLE.minZ)
      expect(z).toBeLessThan(BARISTA_AISLE.maxZ)
      expect(Math.hypot(x - last.x, z - last.z)).toBeLessThan(0.05)
      last = { x, z }
      visited.add(Math.round(x * 2) / 2)
    }
    expect(visited.size).toBeGreaterThan(4)
  })

  it('melayani pesanan di kasir', () => {
    const { nav, step } = setup()
    nav.cafe.join(IDS[2]!)
    let ready = false
    for (let frame = 0; frame < 40 * 30 && !ready; frame += 1) {
      ready = nav.cafe.waitForOrder(1 / 30)
      step()
    }
    expect(ready).toBe(true)
  })

  it.each(CAFE_SEATS.map((s) => [s.spot.id, s] as const))('membersihkan %s lalu kembali ke bar', (id, seat) => {
    const { nav, barista, step } = setup()
    nav.cafe.sitDown(id)
    nav.cafe.getUp(id)
    expect(nav.cafe.place(id)).toBe('dirty')
    let last = { x: barista.position.x, z: barista.position.z }
    let clearedFrom = Infinity
    for (let frame = 0; frame < 90 * 30; frame += 1) {
      step()
      const { x, z } = barista.position
      expect(Math.hypot(x - last.x, z - last.z)).toBeLessThan(0.08)
      last = { x, z }
      if (clearedFrom === Infinity && nav.cafe.place(id) === 'clean') clearedFrom = Math.hypot(seat.cup.x - x, seat.cup.z - z)
      if (clearedFrom < Infinity && barista.behindBar) break
    }
    // Within arm's reach of the cup
    expect(clearedFrom).toBeLessThan(1)
    expect(barista.behindBar).toBe(true)
  })

  it('tamu memesan dulu, duduk di tempat bersih, dan tempatnya dibersihkan sebelum dipakai lagi', () => {
    const { nav, barista, step } = setup(true)
    const ordered = new Set<string>()
    const seated = new Set<string>()
    const before = new Map<string, string>()
    let cleaned = 0
    let first: string | undefined
    let wait = 0
    for (let frame = 0; frame < 900 * 30; frame += 1) {
      step()
      wait = first && nav.cafe.queue[0] === first ? wait + 1 / 30 : 0
      first = nav.cafe.queue[0]
      if (wait > 90) throw new Error(`${first} tidak dilayani; barista di (${barista.position.x.toFixed(2)}, ${barista.position.z.toFixed(2)})`)
      for (const a of nav.getAllAgents()) {
        if (a.activity === 'order' && a.arrived && Math.hypot(a.x - CAFE_QUEUE[0]!.x, a.z - CAFE_QUEUE[0]!.z) < 0.3) ordered.add(a.id)
      }
      for (const { spot } of CAFE_SEATS) {
        const state = nav.cafe.place(spot.id)
        const old = before.get(spot.id) ?? 'clean'
        if (state === old) continue
        before.set(spot.id, state)
        if (state === 'used') {
          expect(old).toBe('clean')
          const guest = nav.getAllAgents().find((a) => Math.hypot(a.x - spot.x, a.z - spot.z) < 0.1)!
          expect(ordered.delete(guest.id), `${guest.id} belum memesan`).toBe(true)
          seated.add(spot.id)
        }
        if (state === 'clean') cleaned += 1
      }
    }
    expect(seated.size).toBeGreaterThanOrEqual(4)
    expect(cleaned).toBeGreaterThanOrEqual(4)
    expect(barista.position.x).toBeGreaterThan(8)
  }, 180_000)
})
