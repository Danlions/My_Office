import * as THREE from 'three'
import type { ManagedAgentNavState } from './agentNavigation'
import { seatHeading } from './agentNavigation'
import type { Placement } from './kit'

interface MovableChair {
  x: number
  z: number
  rest: number
  yaw: number
}

const TURN_SPEED = 8

/** Turns a chair together with whoever is sitting down, working, or getting up, and back when it is empty. */
export class SeatSet {
  private readonly chairs: MovableChair[]
  private readonly meshes: THREE.InstancedMesh[]
  private readonly matrix = new THREE.Matrix4()

  /** `group` holds one instanced mesh per material, all in the order of `placements`. */
  constructor(group: THREE.Group, placements: readonly Placement[]) {
    this.chairs = placements.map(({ x, z, rotationY = 0 }) => ({ x, z, rest: rotationY, yaw: rotationY }))
    this.meshes = group.children.filter((o): o is THREE.InstancedMesh => (o as THREE.InstancedMesh).isInstancedMesh)
    // Turning chairs may leave the bounds computed for their first pose
    for (const mesh of this.meshes) mesh.frustumCulled = false
  }

  update(agents: readonly ManagedAgentNavState[], delta: number, still: boolean): void {
    this.chairs.forEach((chair, i) => {
      const user = agents.find((a) => a.seat && Math.hypot(a.seat.x - chair.x, a.seat.z - chair.z) < 0.1)
      const wanted = !user ? chair.rest : user.dock === 'docked' ? user.facing : seatHeading(user.seat!, user.dockExit!)
      const diff = Math.atan2(Math.sin(wanted - chair.yaw), Math.cos(wanted - chair.yaw))
      if (Math.abs(diff) < 0.001) return
      // An occupied chair is locked to its owner's hips
      const locked = still || (user !== undefined && user.dock === 'docked')
      chair.yaw += locked ? diff : diff * Math.min(1, delta * TURN_SPEED)
      this.matrix.makeRotationY(chair.yaw).setPosition(chair.x, 0, chair.z)
      for (const mesh of this.meshes) {
        mesh.setMatrixAt(i, this.matrix)
        mesh.instanceMatrix.needsUpdate = true
      }
    })
  }
}
