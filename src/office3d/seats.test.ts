import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { IDLE_SPOTS } from '../data/idleSpots'
import { AGENT_ROOM_ROUTES } from '../data/officeLayout'
import { AgentNavigationSystem } from './agentNavigation'
import { SeatSet } from './seats'

const ID = '02-software-web'

function chairAt(x: number, z: number, rotationY: number) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1)
  mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationY(rotationY).setPosition(x, 0, z))
  const group = new THREE.Group()
  group.add(mesh)
  return { mesh, seats: new SeatSet(group, [{ x, z, rotationY }]) }
}

function read(mesh: THREE.InstancedMesh) {
  const m = new THREE.Matrix4()
  mesh.getMatrixAt(0, m)
  const position = new THREE.Vector3()
  const rotation = new THREE.Quaternion()
  m.decompose(position, rotation, new THREE.Vector3())
  return { position, forward: new THREE.Vector3(0, 0, 1).applyQuaternion(rotation) }
}

describe('kursi', () => {
  const spots = IDLE_SPOTS.filter((s) => s.pull)
  it('semua kursi di meja bisa mundur', () => {
    expect(spots.length).toBeGreaterThan(10)
    for (const s of spots) expect(s.pull!, s.id).toBeGreaterThanOrEqual(0.29)
  })

  it.each(spots.map((s) => [s.id, s] as const))('%s mundur, agen duduk, lalu maju bersama tanpa berputar', (_, spot) => {
    const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id))
    const a = nav.getAllAgents().find((x) => x.id === ID)!
    const { mesh, seats } = chairAt(spot.x, spot.z, spot.facing)
    const f = new THREE.Vector3(Math.sin(spot.facing), 0, Math.cos(spot.facing))
    const { x, z, facing, hipY, approach, pull } = spot
    nav.stroll(ID, { x, z, facing, seated: true, hipY, approach, pull }, spot.activity)
    const slides: number[] = []
    let satWhilePulled = false
    const run = (until: () => boolean) => {
      let last = { x: a.x, z: a.z }
      for (let frame = 0; frame < 60 * 60 && !until(); frame += 1) {
        nav.step(1 / 60)
        seats.update(nav.getAllAgents())
        expect(Math.hypot(a.x - last.x, a.z - last.z)).toBeLessThan(0.06)
        last = { x: a.x, z: a.z }
        const chair = read(mesh)
        expect(chair.forward.dot(f)).toBeCloseTo(1, 5)
        const slide = new THREE.Vector3(x, 0, z).sub(chair.position).dot(f)
        slides.push(slide)
        // Moving with somebody on it: chair and person stay together
        if (a.seated && slide > 0.02 && Math.hypot(a.x - chair.position.x, a.z - chair.position.z) < 0.01) satWhilePulled = true
      }
      expect(until()).toBe(true)
    }
    run(() => a.arrived)
    expect(Math.max(...slides)).toBeCloseTo(pull!, 3)
    expect(slides.at(-1)).toBeCloseTo(0, 5)
    expect(satWhilePulled).toBe(true)

    // Getting up: back out, and the chair is pushed in again
    slides.length = 0
    nav.stroll(ID, { ...AGENT_ROOM_ROUTES[ID]!.approach, facing: 0, seated: false }, 'stretch')
    run(() => a.dock === 'none')
    seats.update(nav.getAllAgents())
    expect(Math.max(...slides)).toBeCloseTo(pull!, 3)
    expect(read(mesh).position.distanceTo(new THREE.Vector3(x, 0, z))).toBeLessThan(1e-4)
  })
})
