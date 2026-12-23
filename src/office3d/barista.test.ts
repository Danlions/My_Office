import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { BARISTA_AISLE, CAFE_STOOLS } from '../data/officeLayout'
import { AgentNavigationSystem } from './agentNavigation'
import { CafeBarista } from './barista'

describe('barista kafe', () => {
  it('selalu berada di balik bar dan bergerak tanpa lompatan', () => {
    const agents = new AgentNavigationSystem(AGENTS.map((a) => a.id)).getAllAgents()
    const barista = new CafeBarista()
    const visited = new Set<number>()
    let last = { x: barista.position.x, z: barista.position.z }
    for (let frame = 0; frame < 120 * 30; frame += 1) {
      barista.update(agents, frame / 30, 1 / 30, false)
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

  it('mengantar kopi kepada agen yang duduk di bar', () => {
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id))
    const stool = CAFE_STOOLS[3]!
    nav.stroll(AGENTS[2]!.id, { ...stool, facing: Math.PI, seated: true, hipY: 0.86, approach: { x: stool.x, z: stool.z + 0.8 } }, 'coffee')
    nav.step(0, true)
    const barista = new CafeBarista()
    let served = false
    for (let frame = 0; frame < 25 * 30 && !served; frame += 1) {
      barista.update(nav.getAllAgents(), frame / 30, 1 / 30, false)
      served = frame > 200 && Math.abs(barista.position.x - stool.x) < 0.02
    }
    expect(served).toBe(true)
  })
})
