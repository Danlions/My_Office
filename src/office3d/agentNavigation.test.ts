import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import {
  AGENT_RADIUS,
  AGENT_ROOM_ROUTES,
  MIN_AGENT_SEPARATION,
  OBSTACLE_BOXES,
} from '../data/officeLayout'
import { SCENARIO } from '../data/scenario'
import type { AgentStatus } from '../domain/types'
import { IDLE_SPOTS } from '../data/idleSpots'
import {
  AgentNavigationSystem,
  buildAgentPath,
  findIntersectingObstacle,
  getDeskTarget,
  segmentIntersectsObstacle,
} from './agentNavigation'

const AGENT_IDS = AGENTS.map((a) => a.id)

function assertZeroCollisions(nav: AgentNavigationSystem, label: string): void {
  // Whoever is on or beside a seat is inside a furniture footprint on purpose
  const list = nav.getAllAgents().filter((a) => a.dock === 'none')
  for (const a of list) {
    const hit = findIntersectingObstacle(a.x, a.z, AGENT_RADIUS - 0.01, OBSTACLE_BOXES)
    if (hit) {
      throw new Error(
        `[${label}] Agent ${a.id} at (${a.x.toFixed(2)}, ${a.z.toFixed(2)}) hit obstacle ${hit.id}`,
      )
    }
  }
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const a = list[i]!
      const b = list[j]!
      const dist = Math.hypot(b.x - a.x, b.z - a.z)
      if (dist < MIN_AGENT_SEPARATION - 0.02) {
        throw new Error(
          `[${label}] Agents ${a.id} and ${b.id} collided: dist=${dist.toFixed(3)}m < ${MIN_AGENT_SEPARATION}m`,
        )
      }
    }
  }
}

describe('AgentNavigationSystem anti-collision & offline desk behavior (19 agen)', () => {
  it('seluruh 19 agen offline memulai duduk di meja masing-masing tanpa tabrakan', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    assertZeroCollisions(nav, 'initial-off')

    for (const a of nav.getAllAgents()) {
      expect(a.status).toBe('off')
      expect(a.seated).toBe(true)
      const { chair } = AGENT_ROOM_ROUTES[a.id]!
      expect({ x: a.x, z: a.z }).toEqual(chair)
    }
  })

  it('titik turun dari kursi kerja setiap agen berada di lantai yang bebas dari dinding dan furnitur', () => {
    AGENT_IDS.forEach((id, slotIndex) => {
      const { approach } = getDeskTarget(id, slotIndex)
      const hit = findIntersectingObstacle(approach!.x, approach!.z, AGENT_RADIUS, OBSTACLE_BOXES)
      expect(hit, `${id} terhalang ${hit?.id}`).toBeNull()
    })
  })

  it('jalur dari setiap meja ke setiap tempat santai tidak menembus dinding atau furnitur', () => {
    AGENT_IDS.forEach((id, slotIndex) => {
      const from = getDeskTarget(id, slotIndex).approach!
      for (const spot of IDLE_SPOTS) {
        const to = spot.approach ?? spot
        const waypoints = buildAgentPath(from, to)
        if (Math.hypot(to.x - from.x, to.z - from.z) >= 0.12) {
          expect(waypoints.at(-1), `${id} -> ${spot.id} tidak ditemukan`).toEqual({ x: to.x, z: to.z })
        }
        let prev: { x: number; z: number } = from
        for (const wp of waypoints) {
          const hit = segmentIntersectsObstacle(prev, wp, AGENT_RADIUS - 0.01, OBSTACLE_BOXES)
          expect(hit, `${id} -> ${spot.id} menembus ${hit?.id}`).toBeNull()
          prev = wp
        }
      }
    })
  }, 60000)

  it('semua status selain santai membuat agen tetap duduk di mejanya', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    const statuses: AgentStatus[] = ['ready', 'working', 'waiting_approval', 'error', 'done', 'off']
    for (const status of statuses) {
      for (const id of AGENT_IDS) nav.setAgentStatus(id, status)
      for (let frame = 0; frame < 120; frame += 1) {
        nav.step(1 / 60)
        for (const a of nav.getAllAgents()) {
          const { chair } = AGENT_ROOM_ROUTES[a.id]!
          expect(a.seated && a.arrived && !a.walking, `${a.id} ${status}`).toBe(true)
          expect({ x: a.x, z: a.z }).toEqual(chair)
        }
      }
    }
  })

  it('19 agen yang tersebar pulang bersamaan ke meja tanpa tabrakan, dan geraknya tidak tersentak', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    const spots = IDLE_SPOTS.filter((s) => s.approach && /^(cafe-table|library-table|lounge-sofa|waiting-sofa|huddle)/.test(s.id))
    AGENT_IDS.forEach((id, i) => {
      const s = spots[i]!
      nav.stroll(id, { x: s.x, z: s.z, facing: s.facing, seated: true, hipY: s.hipY, approach: s.approach }, s.activity)
    })
    nav.step(0, true)
    AGENT_IDS.forEach((id) => nav.setAgentStatus(id, 'working'))

    const before = new Map(nav.getAllAgents().map((a) => [a.id, { x: a.x, z: a.z, facing: a.facing }]))
    for (let frame = 0; frame < 40 * 60; frame += 1) {
      nav.step(1 / 60)
      assertZeroCollisions(nav, `pulang-frame-${frame}`)
      for (const a of nav.getAllAgents()) {
        const last = before.get(a.id)!
        const turn = Math.abs(Math.atan2(Math.sin(a.facing - last.facing), Math.cos(a.facing - last.facing)))
        expect(Math.hypot(a.x - last.x, a.z - last.z), `${a.id} melompat`).toBeLessThan(0.12)
        expect(turn, `${a.id} berputar seketika`).toBeLessThan(0.12)
        before.set(a.id, { x: a.x, z: a.z, facing: a.facing })
      }
    }
    for (const a of nav.getAllAgents()) {
      const { chair } = AGENT_ROOM_ROUTES[a.id]!
      expect(a.arrived && a.seated, a.id).toBe(true)
      expect(Math.hypot(a.x - chair.x, a.z - chair.z), a.id).toBeLessThan(0.02)
    }
  })

  it('seluruh skenario simulasi pada 60 fps berjalan tanpa tabrakan dan tanpa agen yang macet', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    const travelSeconds = new Map<string, number>()
    const run = (seconds: number, label: string) => {
      for (let frame = 0; frame < seconds * 60; frame += 1) {
        nav.step(1 / 60, false)
        assertZeroCollisions(nav, `${label}-frame-${frame}`)
        for (const a of nav.getAllAgents()) {
          const travel = a.arrived ? 0 : (travelSeconds.get(a.id) ?? 0) + 1 / 60
          travelSeconds.set(a.id, travel)
          expect(travel, `${a.id} macet pada langkah ${label}`).toBeLessThan(12)
        }
      }
    }

    for (const step of SCENARIO) {
      for (const change of step.changes) nav.setAgentStatus(change.agentId, change.status)
      // The approval step waits for a click; give it as long as a typical timed step
      run((step.durationMs || 7000) / 1000, step.id)
    }
    run(12, 'akhir')
    for (const a of nav.getAllAgents()) expect(a.arrived, a.id).toBe(true)
  })
})
