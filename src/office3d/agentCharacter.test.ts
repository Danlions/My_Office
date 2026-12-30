// @vitest-environment jsdom
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { DESK } from '../data/officeLayout'
import { AgentCharacter, solveArm } from './agentCharacter'
import { chatPose, orderPose } from './gestures'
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

    for (const [activity, prop] of [['coffee', 'prop_mug'], ['read', 'prop_book'], ['window', undefined]] as const) {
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

  it('solveArm menempatkan telapak tepat di target yang terjangkau', () => {
    const { shoulder, elbow } = solveArm(0.35, 0.2)
    const upper = 0.27
    const lower = 0.29
    expect(-Math.sin(shoulder) * upper - Math.sin(shoulder + elbow) * lower).toBeCloseTo(0.35, 5)
    expect(Math.cos(shoulder) * upper + Math.cos(shoulder + elbow) * lower).toBeCloseTo(0.2, 5)
  })

  it('membuka HP selama berjalan ke meja karena ada tugas, dan menyimpannya saat duduk', () => {
    const id = AGENTS[1]!.id
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id))
    const character = new AgentCharacter(id, 0, 0, 0, 1, AGENTS[1]!.teamId)
    const state = nav.getAgent(id)!
    const phone = () => character.group.getObjectByName('prop_phone')?.visible ?? false
    const walking = { ...state, arrived: false, walking: true, seated: false, dock: 'none' as const, activity: null, target: { ...state.target, carry: undefined } }
    let t = 0
    const run = (motion: typeof walking, seconds: number) => {
      for (const end = t + seconds; t < end; t += 1 / 60) character.syncFromNav(motion, t, false)
    }

    run({ ...walking, status: 'off' }, 1)
    expect(phone(), 'jalan santai').toBe(false)
    run({ ...walking, status: 'working' }, 2)
    expect(phone(), 'dipanggil kerja').toBe(true)
    // Held up in front of the chest while the legs keep walking
    const hand = character.group.worldToLocal(boneY(character, 'handR'))
    expect(hand.y).toBeGreaterThan(1.05)
    expect(hand.z).toBeGreaterThan(0.15)
    run({ ...walking, status: 'working', handling: true }, 0.1)
    expect(phone(), 'menggeser kursi').toBe(false)
    run({ ...walking, status: 'working', arrived: true, walking: false, seated: true, dock: 'docked' as never }, 1)
    expect(phone(), 'sudah duduk').toBe(false)
  })

  it('tangan saat mengobrol dan memesan tetap di depan badan, dan lawan bicara bergantian', () => {
    const at = (pose: ReturnType<typeof chatPose>) => Math.abs(pose.shoulderR ?? 0) + Math.abs(pose.elbowR ?? 0)
    // Only one of the two gestures at a time
    expect(chatPose(3, 0, true, 0).elbowR).toBeDefined()
    expect(chatPose(3, 1, true, 0).elbowR).toBeUndefined()
    expect(chatPose(10, 0, true, 0).elbowR).toBeUndefined()
    expect(chatPose(10, 1, true, 0).elbowR).toBeDefined()

    const moved = { chat: new Set<string>(), order: new Set<string>() }
    for (const activity of ['chat', 'order'] as const) {
      const character = new AgentCharacter('x', 0, 0, 0, 1)
      const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id)).getAgent(AGENTS[1]!.id)!
      const motion = { ...nav, x: 0, z: 0, y: 0, facing: 0, arrived: true, walking: false, seated: false, dock: 'none' as const, activity, target: { x: 0, z: 0, facing: 0, seated: false } }
      for (let t = 0; t < 45; t += 1 / 30) {
        character.syncFromNav(motion, t, false)
        for (const name of ['handL', 'handR']) {
          const hand = boneY(character, name)
          // Inside the oval of the trunk means the hand went through the body
          const inside = (hand.x / 0.14) ** 2 + (hand.z / 0.09) ** 2 < 1 && hand.y > 0.9 && hand.y < 1.4
          expect(inside, `${activity} ${name} ${t.toFixed(1)}`).toBe(false)
          moved[activity].add(`${name}${Math.round(hand.y * 5)}${Math.round(hand.x * 5)}`)
        }
      }
      expect(moved[activity].size).toBeGreaterThan(8)
    }
    expect(at(orderPose(1, 0))).toBeGreaterThan(1)
  })

  it('menggenggam HP: jari menekuk, HP menempel di telapak, dan layarnya menghadap mata', () => {
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id)).getAgent(AGENTS[1]!.id)!
    for (const seated of [true, false]) {
      const character = new AgentCharacter('x', 0, 0, 0, 1)
      const motion = { ...nav, x: 0, z: 0, y: 0, facing: 0, arrived: true, walking: false, seated, dock: 'none' as const, activity: 'phone' as const, target: { x: 0, z: 0, facing: 0, seated } }
      character.syncFromNav(motion, 0, true)
      const phone = character.group.getObjectByName('prop_phone')!
      character.group.updateWorldMatrix(true, true)
      expect(phone.parent!.name).toBe('handR')
      expect(phone.position.length()).toBeLessThan(0.1)
      expect(character.group.getObjectByName('thumbR')!.rotation.y).toBeLessThan(-0.5)
      const at = phone.getWorldPosition(new THREE.Vector3())
      const screen = new THREE.Vector3(0, 0, -1).transformDirection(phone.matrixWorld)
      const eyes = character.group.getObjectByName('head')!.localToWorld(new THREE.Vector3(0, 0.15, 0.1)).sub(at).normalize()
      expect(screen.dot(eyes), `duduk: ${seated}`).toBeGreaterThan(0.75)

      // Put away: the hand opens again
      character.syncFromNav({ ...motion, activity: 'rest' }, 1, true)
      expect(phone.visible).toBe(false)
      expect(character.group.getObjectByName('thumbR')!.rotation.y).toBeCloseTo(0)
    }
  })
})
