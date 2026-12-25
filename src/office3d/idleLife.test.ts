import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { IDLE_SPOTS } from '../data/idleSpots'
import { AGENT_RADIUS, AGENT_ROOM_ROUTES, CAFE_QUEUE, DOORS, MIN_AGENT_SEPARATION, OBSTACLE_BOXES } from '../data/officeLayout'
import { SCENARIO } from '../data/scenario'
import { CafeBarista } from './barista'
import { AgentNavigationSystem, buildAgentPath, findIntersectingObstacle } from './agentNavigation'

const AGENT_IDS = AGENTS.map((a) => a.id)

function assertNoCollisions(nav: AgentNavigationSystem, label: string, barista?: CafeBarista): void {
  const everyone: { id: string; x: number; z: number }[] = nav.getAllAgents().filter((a) => a.dock === 'none')
  const floor = barista?.onFloor ? [...everyone, { id: 'barista', x: barista.position.x, z: barista.position.z }] : everyone
  floor.forEach((a, i) => {
    const hit = findIntersectingObstacle(a.x, a.z, AGENT_RADIUS - 0.012, OBSTACLE_BOXES)
    if (hit) throw new Error(`[${label}] ${a.id} menabrak ${hit.id}`)
    for (const b of floor.slice(i + 1)) {
      const dist = Math.hypot(b.x - a.x, b.z - a.z)
      if (dist < MIN_AGENT_SEPARATION - 0.03) throw new Error(`[${label}] ${a.id} dan ${b.id} bertabrakan: ${dist.toFixed(3)}`)
    }
  })
}

describe('waktu luang agen', () => {
  it('setiap tempat istirahat bisa dicapai dari meja dan berada di lantai yang kosong', () => {
    const start = AGENT_ROOM_ROUTES['02-software-web']!.chair
    for (const spot of IDLE_SPOTS) {
      const floor = spot.approach ?? spot
      const hit = findIntersectingObstacle(floor.x, floor.z, AGENT_RADIUS)
      expect(hit, `${spot.id} terhalang ${hit?.id}`).toBeNull()
      expect(buildAgentPath(start, floor).at(-1), spot.id).toEqual({ x: floor.x, z: floor.z })
    }
    expect(new Set(IDLE_SPOTS.map((s) => s.id)).size).toBe(IDLE_SPOTS.length)
  })

  it('orang yang berdiri tidak menutup kursi, meja, atau tempat orang lain', () => {
    const standing = [...IDLE_SPOTS.filter((s) => !s.approach), ...CAFE_QUEUE.map((p, i) => ({ id: `antrean-${i}`, ...p }))]
    const floorPoints = [
      ...IDLE_SPOTS.map((s) => ({ id: s.id, ...(s.approach ?? { x: s.x, z: s.z }) })),
      ...Object.entries(AGENT_ROOM_ROUTES).map(([id, r]) => ({ id, ...r.approach })),
    ]
    for (const spot of standing) {
      for (const point of floorPoints) {
        if (point.id === spot.id) continue
        expect(Math.hypot(point.x - spot.x, point.z - spot.z), `${spot.id} vs ${point.id}`).toBeGreaterThan(MIN_AGENT_SEPARATION)
      }
    }
  })

  it('setiap pintu dilewati jalur yang bebas halangan', () => {
    for (const door of DOORS) {
      const middle = (door.from + door.to) / 2
      const point = door.wall === 'x' ? { x: middle, z: door.line } : { x: door.line, z: middle }
      // Room for two leaves
      expect(door.to - door.from, door.id).toBeGreaterThanOrEqual(1.6 - 1e-9)
      expect(findIntersectingObstacle(point.x, point.z, AGENT_RADIUS), door.id).toBeNull()
    }
  })

  it.each([1, 77])('6 menit tanpa tugas: agen berganti kegiatan, tidak bertabrakan, tidak macet (seed %i)', (seed) => {
    const nav = new AgentNavigationSystem(AGENT_IDS, { idleLife: true, seed })
    const barista = new CafeBarista(nav)
    const seen = new Set<string>()
    const travel = new Map<string, number>()
    let mostAtDesk = 0
    let fewestAtDesk = AGENT_IDS.length
    for (let frame = 0; frame < 360 * 30; frame += 1) {
      nav.step(1 / 30)
      barista.update(frame / 30, 1 / 30, false)
      assertNoCollisions(nav, `detik ${(frame / 30).toFixed(1)}`, barista)
      let atDesk = 0
      for (const a of nav.getAllAgents()) {
        const time = a.arrived ? 0 : (travel.get(a.id) ?? 0) + 1 / 30
        travel.set(a.id, time)
        // A trip with the lift crosses both floors and includes the wait for a free cab
        if (time > 150) throw new Error(`${a.id} macet di (${a.x.toFixed(2)}, ${a.z.toFixed(2)})`)
        if (a.arrived && a.activity) seen.add(a.activity)
        const { chair } = AGENT_ROOM_ROUTES[a.id]!
        if (Math.hypot(a.x - chair.x, a.z - chair.z) < 0.2) atDesk += 1
      }
      mostAtDesk = Math.max(mostAtDesk, atDesk)
      fewestAtDesk = Math.min(fewestAtDesk, atDesk)
    }
    expect(seen.size).toBeGreaterThanOrEqual(10)
    expect(mostAtDesk).toBe(AGENT_IDS.length)
    expect(fewestAtDesk).toBeLessThanOrEqual(6)
  }, 60000)

  it('tugas memanggil agen dari mana pun kembali ke tempat kerja, juga saat duduk di kafe', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS, { idleLife: true })
    const barista = new CafeBarista(nav)
    const waiting = new Map<string, number>()
    const run = (seconds: number, label: string) => {
      for (let frame = 0; frame < seconds * 60; frame += 1) {
        nav.step(1 / 60)
        barista.update(frame / 60, 1 / 60, false)
        assertNoCollisions(nav, label, barista)
        for (const a of nav.getAllAgents()) {
          const free = a.status === 'off'
          const time = a.arrived || free ? 0 : (waiting.get(a.id) ?? 0) + 1 / 60
          waiting.set(a.id, time)
          // Down from the dormitory with the lift, across the office, plus pulling out the chair and sitting down
          if (time > 75) throw new Error(`${a.id} belum sampai pada langkah ${label}`)
        }
      }
    }
    run(75, 'santai')
    expect(nav.getAllAgents().some((a) => a.dock === 'docked')).toBe(true)
    for (const step of SCENARIO) {
      for (const change of step.changes) nav.setAgentStatus(change.agentId, change.status)
      run((step.durationMs || 7000) / 1000, step.id)
    }
    for (const id of AGENT_IDS) nav.setAgentStatus(id, 'working')
    run(75, 'semua bekerja')
    for (const a of nav.getAllAgents()) {
      const { chair } = AGENT_ROOM_ROUTES[a.id]!
      expect(Math.hypot(a.x - chair.x, a.z - chair.z), a.id).toBeLessThan(0.15)
      expect(a.activity).toBeNull()
    }
  }, 60000)
})
