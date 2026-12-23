// @vitest-environment jsdom
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { DESK } from '../data/officeLayout'
import { AgentCharacter, solveArm } from './agentCharacter'
import { AgentNavigationSystem } from './agentNavigation'

function boneY(character: AgentCharacter, name: string): THREE.Vector3 {
  character.group.updateMatrixWorld(true)
  return character.group.getObjectByName(name)!.getWorldPosition(new THREE.Vector3())
}

describe('AgentCharacter', () => {
  it('membuat setiap agen dengan satu mesh tubuh dan hitbox yang membawa id agen', () => {
    AGENTS.forEach((agent, i) => {
      const character = new AgentCharacter(agent.id, 0, 0, 0, i, agent.teamId)
      let bodies = 0
      character.group.traverse((o) => {
        if ((o as THREE.SkinnedMesh).isSkinnedMesh) bodies += 1
      })
      expect(bodies).toBe(1)
      expect(character.hitbox.userData.agentId).toBe(agent.id)
    })
  })

  it('duduk setinggi kursi saat bekerja dan berdiri kembali saat siaga', () => {
    const id = AGENTS[1]!.id
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id))
    const character = new AgentCharacter(id, 0, 0, 0, 1, AGENTS[1]!.teamId)
    nav.setAgentStatus(id, 'working')
    nav.step(0.016, true)
    character.syncFromNav(nav.getAgent(id)!, 0, true)
    expect(boneY(character, 'hips').y).toBeCloseTo(0.545, 2)
    // Forearms stay above the desk surface instead of cutting through it
    expect(boneY(character, 'foreArmL').y).toBeGreaterThan(DESK.height)

    nav.setAgentStatus(id, 'ready')
    nav.step(0.016, true)
    character.syncFromNav(nav.getAgent(id)!, 1, true)
    expect(boneY(character, 'hips').y).toBeGreaterThan(0.9)
  })

  it('solveArm menempatkan telapak tepat di target yang terjangkau', () => {
    const { shoulder, elbow } = solveArm(0.35, 0.2)
    const upper = 0.27
    const lower = 0.29
    expect(-Math.sin(shoulder) * upper - Math.sin(shoulder + elbow) * lower).toBeCloseTo(0.35, 5)
    expect(Math.cos(shoulder) * upper + Math.cos(shoulder + elbow) * lower).toBeCloseTo(0.2, 5)
  })
})
