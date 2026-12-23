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
import {
  AgentNavigationSystem,
  buildAgentPath,
  findIntersectingObstacle,
  getTargetForStatus,
  segmentIntersectsObstacle,
} from './agentNavigation'

const AGENT_IDS = AGENTS.map((a) => a.id)

function assertZeroCollisions(nav: AgentNavigationSystem, label: string): void {
  const list = nav.getAllAgents()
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

describe('AgentNavigationSystem anti-collision & offline desk behavior (13 agen)', () => {
  it('seluruh 13 agen offline memulai duduk di meja masing-masing tanpa tabrakan', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    assertZeroCollisions(nav, 'initial-off')

    for (const a of nav.getAllAgents()) {
      expect(a.status).toBe('off')
      expect(a.seated).toBe(true)
      const { chair } = AGENT_ROOM_ROUTES[a.id]!
      expect({ x: a.x, z: a.z }).toEqual(chair)
    }
  })

  it('semua posisi target untuk setiap status bebas dari dinding, kaca, rak MCP, dan furnitur', () => {
    const statuses: AgentStatus[] = ['off', 'ready', 'working', 'done', 'error', 'waiting_approval']
    AGENT_IDS.forEach((id, slotIndex) => {
      for (const status of statuses) {
        const target = getTargetForStatus(id, slotIndex, status)
        const hit = findIntersectingObstacle(target.x, target.z, AGENT_RADIUS, OBSTACLE_BOXES)
        expect(hit, `Agent ${id} status=${status} target hit ${hit?.id}`).toBeNull()
      }
    })
  })

  it('setiap segmen jalur waypoint 13 agen melewati pintu & koridor tanpa menembus dinding atau furnitur', () => {
    const statuses: AgentStatus[] = ['off', 'ready', 'working', 'done', 'waiting_approval']
    AGENT_IDS.forEach((id, slotIndex) => {
      for (const fromStatus of statuses) {
        for (const toStatus of statuses) {
          if (fromStatus === toStatus) continue
          const from = getTargetForStatus(id, slotIndex, fromStatus)
          const to = getTargetForStatus(id, slotIndex, toStatus)
          const waypoints = buildAgentPath(from, to)
          if (Math.hypot(to.x - from.x, to.z - from.z) >= 0.12) {
            expect(waypoints.at(-1), `Path ${id} (${fromStatus}->${toStatus}) tidak ditemukan`).toEqual({ x: to.x, z: to.z })
          }
          let prev = { x: from.x, z: from.z }
          for (const wp of waypoints) {
            const hit = segmentIntersectsObstacle(prev, wp, AGENT_RADIUS - 0.01, OBSTACLE_BOXES)
            expect(
              hit,
              `Path ${id} (${fromStatus}->${toStatus}) segment (${prev.x.toFixed(2)},${prev.z.toFixed(2)})->(${wp.x.toFixed(2)},${wp.z.toFixed(2)}) hit ${hit?.id}`,
            ).toBeNull()
            prev = wp
          }
        }
      }
    })
  })

  it('perpindahan massal bersamaan 13 agen dari meja ke titik siaga lalu kembali bekerja berlangsung tanpa tabrakan', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    AGENT_IDS.forEach((id) => {
      nav.setAgentStatus(id, 'ready')
    })
    for (let frame = 0; frame < 1900; frame += 1) {
      nav.step(0.025, false)
      assertZeroCollisions(nav, `mass-ready-frame-${frame}`)
    }
    for (const a of nav.getAllAgents()) {
      expect(a.arrived, `Agent ${a.id} did not arrive at ready spot`).toBe(true)
    }

    AGENT_IDS.forEach((id) => {
      nav.setAgentStatus(id, 'working')
    })
    for (let frame = 0; frame < 1900; frame += 1) {
      nav.step(0.025, false)
      assertZeroCollisions(nav, `mass-depart-frame-${frame}`)
    }

    for (const a of nav.getAllAgents()) {
      expect(a.arrived, `Agent ${a.id} did not arrive at desk`).toBe(true)
      expect(a.seated).toBe(true)
      expect(Math.hypot(a.x - a.target.x, a.z - a.target.z)).toBeLessThan(0.15)
    }
  })

  it('kepulangan massal bersamaan 13 agen saat Reset (off) ke meja masing-masing berlangsung tanpa tabrakan', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    AGENT_IDS.forEach((id) => {
      nav.setAgentStatus(id, 'done')
    })
    nav.step(0.016, true)
    assertZeroCollisions(nav, 'at-done-spots')

    AGENT_IDS.forEach((id) => {
      nav.setAgentStatus(id, 'off')
    })

    for (let frame = 0; frame < 2400; frame += 1) {
      nav.step(0.025, false)
      assertZeroCollisions(nav, `mass-return-frame-${frame}`)
    }

    for (const a of nav.getAllAgents()) {
      expect(a.arrived, `Agent ${a.id} did not return to desk`).toBe(true)
      expect(a.seated).toBe(true)
      const { chair } = AGENT_ROOM_ROUTES[a.id]!
      expect(Math.hypot(a.x - chair.x, a.z - chair.z)).toBeLessThan(0.15)
    }
  })

  it('lalu lintas koridor dua arah simultan + presentasi waiting_approval bebas tabrakan dan bebas deadlock', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    nav.setAgentStatus('00-orchestrator', 'working')
    nav.setAgentStatus('06-video-motion', 'working')
    nav.setAgentStatus('02-software-web', 'working')
    nav.setAgentStatus('11-security', 'working')
    nav.setAgentStatus('04-dokumen', 'working')
    nav.step(0.016, true)

    nav.setAgentStatus('00-orchestrator', 'waiting_approval')
    nav.setAgentStatus('06-video-motion', 'off')
    nav.setAgentStatus('04-dokumen', 'off')
    nav.setAgentStatus('11-security', 'off')
    nav.setAgentStatus('07-konten-edukasi-motivasi', 'working')
    nav.setAgentStatus('03-ui-ux', 'working')
    nav.setAgentStatus('05-3d-animasi', 'ready')
    nav.setAgentStatus('10-release', 'working')
    nav.setAgentStatus('12-supervisor', 'working')

    for (let frame = 0; frame < 1900; frame += 1) {
      nav.step(0.025, false)
      assertZeroCollisions(nav, `cross-traffic-frame-${frame}`)
    }

    for (const a of nav.getAllAgents()) {
      expect(a.arrived, `Agent ${a.id} stuck in cross traffic`).toBe(true)
    }
    const orch = nav.getAgent('00-orchestrator')!
    // Orchestrator presents inside the Meeting Room (-9..-2, -11.5..-5)
    expect(orch.x).toBeGreaterThan(-9)
    expect(orch.x).toBeLessThan(-2)
    expect(orch.z).toBeLessThan(-5)
    expect(orch.seated).toBe(false)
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
