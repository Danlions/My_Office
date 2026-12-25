import * as THREE from 'three'
import type { ManagedAgentNavState } from './agentNavigation'
import type { Placement } from './kit'

interface MovableChair {
  x: number
  z: number
  rotationY: number
  /** Distance the chair stands back from its place at the table */
  pull: number
}

/** Slides chairs back from the table and in again with whoever is sitting down or getting up. They never turn. */
export class SeatSet {
  private readonly chairs: MovableChair[]
  private readonly meshes: THREE.InstancedMesh[]
  private readonly offsetX: number
  private readonly matrix = new THREE.Matrix4()

  /** `group` holds one instanced mesh per material, all in the order of `placements`. `offsetX` is where the navigation has this floor. */
  constructor(group: THREE.Group, placements: readonly Placement[], offsetX = 0) {
    this.offsetX = offsetX
    this.chairs = placements.map(({ x, z, rotationY = 0 }) => ({ x, z, rotationY, pull: 0 }))
    this.meshes = group.children.filter((o): o is THREE.InstancedMesh => (o as THREE.InstancedMesh).isInstancedMesh)
    // Moving chairs may leave the bounds computed for their first place
    for (const mesh of this.meshes) mesh.frustumCulled = false
  }

  update(agents: readonly ManagedAgentNavState[]): void {
    this.chairs.forEach((chair, i) => {
      const user = agents.find((a) => a.seat && a.seatPull > 0 && Math.hypot(a.seat.x - this.offsetX - chair.x, a.seat.z - chair.z) < 0.1)
      const pull = user?.chairPull ?? 0
      if (pull === chair.pull) return
      chair.pull = pull
      this.matrix
        .makeRotationY(chair.rotationY)
        .setPosition(chair.x - Math.sin(chair.rotationY) * pull, 0, chair.z - Math.cos(chair.rotationY) * pull)
      for (const mesh of this.meshes) {
        mesh.setMatrixAt(i, this.matrix)
        mesh.instanceMatrix.needsUpdate = true
      }
    })
  }
}
