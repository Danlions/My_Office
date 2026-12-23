// @vitest-environment jsdom
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { DESK } from '../data/officeLayout'
import { AgentCharacter, solveArm } from './agentCharacter'
import { AgentNavigationSystem } from './agentNavigation'
import { tennisBallAt, tennisSwing } from './tableTennis'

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

  it('duduk setinggi kursi pada setiap status tugas', () => {
    const id = AGENTS[1]!.id
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id))
    const character = new AgentCharacter(id, 0, 0, 0, 1, AGENTS[1]!.teamId)
    nav.setAgentStatus(id, 'working')
    nav.step(0.016, true)
    character.syncFromNav(nav.getAgent(id)!, 0, true)
    expect(boneY(character, 'hips').y).toBeCloseTo(0.545, 2)
    // Forearms stay above the desk surface instead of cutting through it
    expect(boneY(character, 'foreArmL').y).toBeGreaterThan(DESK.height)

    for (const status of ['ready', 'waiting_approval', 'error', 'done'] as const) {
      nav.setAgentStatus(id, status)
      nav.step(0.016, true)
      character.syncFromNav(nav.getAgent(id)!, 1, true)
      expect(boneY(character, 'hips').y, status).toBeCloseTo(0.545, 2)
    }
  })

  it('meregangkan kedua tangan ke atas setelah selesai, lalu bersandar', () => {
    const id = AGENTS[1]!.id
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id))
    const character = new AgentCharacter(id, 0, 0, 0, 1, AGENTS[1]!.teamId)
    nav.setAgentStatus(id, 'working')
    nav.step(0.016, true)
    character.syncFromNav(nav.getAgent(id)!, 0, false)
    nav.setAgentStatus(id, 'done')
    const handAboveHead = () => boneY(character, 'foreArmL').y > boneY(character, 'head').y && boneY(character, 'foreArmR').y > boneY(character, 'head').y
    const raised: number[] = []
    for (let t = 1 / 60; t < 7; t += 1 / 60) {
      character.syncFromNav(nav.getAgent(id)!, t, false)
      if (handAboveHead()) raised.push(t)
    }
    expect(raised.length / 60).toBeGreaterThan(2)
    expect(raised.at(-1)!).toBeLessThan(6)
  })

  it('memegang benda sesuai kegiatan santai dan menaruhnya lagi saat bekerja', () => {
    const id = AGENTS[1]!.id
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id))
    const character = new AgentCharacter(id, 0, 0, 0, 1, AGENTS[1]!.teamId)
    const state = nav.getAgent(id)!
    const shown = () => character.group.children.filter((o) => o.name.startsWith('prop_') && o.visible).map((o) => o.name)

    for (const [activity, prop] of [['coffee', 'prop_mug'], ['read', 'prop_book'], ['tennis', 'prop_paddle'], ['window', undefined]] as const) {
      character.syncFromNav({ ...state, arrived: true, walking: false, seated: false, activity }, 0, true)
      expect(shown()).toEqual(prop ? [prop] : [])
      if (prop) {
        const held = character.group.getObjectByName(prop)!.position
        const elbow = character.group.worldToLocal(boneY(character, 'foreArmR'))
        // Within a forearm's length of the elbow, so it never floats away from the hand
        expect(held.distanceTo(elbow)).toBeLessThan(0.37)
      }
    }
    character.syncFromNav({ ...state, arrived: true, status: 'working', activity: null }, 1, true)
    expect(shown()).toEqual([])
  })

  it('bola tenis meja memantul di meja dan dipukul bergantian', () => {
    const steps = Array.from({ length: 340 }, (_, i) => i * 0.005)
    const ys = steps.map((time) => tennisBallAt(time).y)
    expect(Math.min(...ys)).toBeGreaterThan(0.77)
    const ballAtHit = (side: 'west' | 'east') => tennisBallAt(steps.find((time) => tennisSwing(time, side) > 0.99)!).x
    expect(ballAtHit('west')).toBeLessThan(-1.37)
    expect(ballAtHit('east')).toBeGreaterThan(1.37)
  })

  it('solveArm menempatkan telapak tepat di target yang terjangkau', () => {
    const { shoulder, elbow } = solveArm(0.35, 0.2)
    const upper = 0.27
    const lower = 0.29
    expect(-Math.sin(shoulder) * upper - Math.sin(shoulder + elbow) * lower).toBeCloseTo(0.35, 5)
    expect(Math.cos(shoulder) * upper + Math.cos(shoulder + elbow) * lower).toBeCloseTo(0.2, 5)
  })
})
