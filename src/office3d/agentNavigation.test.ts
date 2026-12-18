import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import {
  AGENT_RADIUS,
  MEETING_SEATS,
  MIN_AGENT_SEPARATION,
  OBSTACLE_BOXES,
} from '../data/officeLayout'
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
        `[${label}] Agent ${a.agentId} at (${a.x.toFixed(2)}, ${a.z.toFixed(2)}) hit obstacle ${hit.id}`,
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
          `[${label}] Agents ${a.agentId} and ${b.agentId} collided: dist=${dist.toFixed(3)}m < ${MIN_AGENT_SEPARATION}m`,
        )
      }
    }
  }
}

describe('AgentNavigationSystem anti-collision & offline meeting behavior (13 agen)', () => {
  it('seluruh 13 agen offline memulai duduk rapi di Ruang Meeting Utama tanpa tabrakan', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    assertZeroCollisions(nav, 'initial-off')

    for (const a of nav.getAllAgents()) {
      expect(a.status).toBe('off')
      expect(a.seated).toBe(true)
      expect(a.x).toBeLessThan(-8.0)
      expect(a.z).toBeLessThan(-5.2)
    }
    expect(MEETING_SEATS.length).toBeGreaterThanOrEqual(AGENT_IDS.length)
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
          const waypoints = buildAgentPath(id, from, to)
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

  it('keberangkatan massal bersamaan 13 agen dari Ruang Meeting ke ruang tim berlangsung tanpa tabrakan', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    AGENT_IDS.forEach((id, slotIndex) => {
      nav.setAgentStatus(id, 'working', slotIndex)
    })

    for (let frame = 0; frame < 1900; frame += 1) {
      nav.step(0.025, false)
      assertZeroCollisions(nav, `mass-depart-frame-${frame}`)
    }

    for (const a of nav.getAllAgents()) {
      expect(a.arrived, `Agent ${a.agentId} did not arrive at desk`).toBe(true)
      expect(a.seated).toBe(true)
      expect(Math.hypot(a.x - a.targetPose.x, a.z - a.targetPose.z)).toBeLessThan(0.15)
    }
  })

  it('kepulangan massal bersamaan 13 agen saat Reset (off) ke Ruang Meeting Utama berlangsung tanpa tabrakan', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    AGENT_IDS.forEach((id, slotIndex) => {
      nav.setAgentStatus(id, 'working', slotIndex)
    })
    nav.step(0.016, true)
    assertZeroCollisions(nav, 'at-desks')

    AGENT_IDS.forEach((id, slotIndex) => {
      nav.setAgentStatus(id, 'off', slotIndex)
    })

    for (let frame = 0; frame < 2400; frame += 1) {
      nav.step(0.025, false)
      assertZeroCollisions(nav, `mass-return-frame-${frame}`)
    }

    for (const a of nav.getAllAgents()) {
      expect(a.arrived, `Agent ${a.agentId} did not return to Meeting Room`).toBe(true)
      expect(a.seated).toBe(true)
      expect(a.x).toBeLessThan(-8.0)
      expect(a.z).toBeLessThan(-5.2)
    }
  })

  it('lalu lintas koridor dua arah simultan + presentasi waiting_approval bebas tabrakan dan bebas deadlock', () => {
    const nav = new AgentNavigationSystem(AGENT_IDS)
    nav.setAgentStatus('00-orchestrator', 'working', 0)
    nav.setAgentStatus('06-video-motion', 'working', 5)
    nav.setAgentStatus('02-software-web', 'working', 1)
    nav.setAgentStatus('11-security', 'working', 10)
    nav.setAgentStatus('04-dokumen', 'working', 3)
    nav.step(0.016, true)

    nav.setAgentStatus('00-orchestrator', 'waiting_approval', 0)
    nav.setAgentStatus('06-video-motion', 'off', 5)
    nav.setAgentStatus('04-dokumen', 'off', 3)
    nav.setAgentStatus('11-security', 'off', 10)
    nav.setAgentStatus('07-konten-edukasi-motivasi', 'working', 6)
    nav.setAgentStatus('03-ui-ux', 'working', 2)
    nav.setAgentStatus('05-3d-animasi', 'ready', 4)
    nav.setAgentStatus('10-release', 'working', 9)
    nav.setAgentStatus('12-supervisor', 'working', 11)

    for (let frame = 0; frame < 1900; frame += 1) {
      nav.step(0.025, false)
      assertZeroCollisions(nav, `cross-traffic-frame-${frame}`)
    }

    for (const a of nav.getAllAgents()) {
      expect(a.arrived, `Agent ${a.agentId} stuck in cross traffic`).toBe(true)
    }
    const orch = nav.getAgent('00-orchestrator')!
    expect(orch.x).toBeLessThan(-8.0)
    expect(orch.z).toBeLessThan(-5.2)
    expect(orch.seated).toBe(false)
  })
})
