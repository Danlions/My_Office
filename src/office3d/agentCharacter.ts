import * as THREE from 'three'
import type { AgentStatus } from '../domain/types'
import type { ManagedAgentNavState } from './agentNavigation'
import { getRoundedBoxGeometry, makeRoundedMesh } from './props'

interface AgentAppearance {
  shirt: string
  pants: string
  hair: string
  skin: string
  accent: string
  hasHeadset?: boolean
}

const TEAM_APPEARANCES: Record<string, AgentAppearance> = {
  orchestrator: {
    shirt: '#175940',
    pants: '#1e293b',
    hair: '#1a1d22',
    skin: '#e6b89c',
    accent: '#d4a656',
  },
  'room-video': {
    shirt: '#c2410c',
    pants: '#1f2937',
    hair: '#18181b',
    skin: '#e4b392',
    accent: '#fb923c',
    hasHeadset: true,
  },
  'room-3d-uiux': {
    shirt: '#2563eb',
    pants: '#283446',
    hair: '#2b1e16',
    skin: '#f0cbb1',
    accent: '#60a5fa',
  },
  'room-dokumen': {
    shirt: '#b45309',
    pants: '#1e293b',
    hair: '#2b1e16',
    skin: '#e8bc9f',
    accent: '#fbbf24',
  },
  'room-software-iot': {
    shirt: '#0369a1',
    pants: '#1e293b',
    hair: '#18181b',
    skin: '#d9a484',
    accent: '#38bdf8',
    hasHeadset: true,
  },
  'room-research': {
    shirt: '#0f766e',
    pants: '#273240',
    hair: '#4a2c18',
    skin: '#eec6aa',
    accent: '#2dd4bf',
  },
  'room-supervisor': {
    shirt: '#4f46e5',
    pants: '#262b40',
    hair: '#27272a',
    skin: '#e2b294',
    accent: '#a5b4fc',
  },
  'room-file-manager': {
    shirt: '#475569',
    pants: '#1e293b',
    hair: '#3a2417',
    skin: '#eec6aa',
    accent: '#94a3b8',
  },
  'room-release': {
    shirt: '#047857',
    pants: '#1f2937',
    hair: '#1e293b',
    skin: '#d9a484',
    accent: '#34d399',
  },
  'room-security': {
    shirt: '#b91c1c',
    pants: '#18181b',
    hair: '#1a1d22',
    skin: '#e6b89c',
    accent: '#fca5a5',
  },
}

const SKIN_VARIATIONS = ['#e6b89c', '#eec6aa', '#d9a484', '#f0cbb1', '#e2b294']
const HAIR_VARIATIONS = ['#1a1d22', '#3a2417', '#27272a', '#4a2c18', '#2b1e16']

// Shared geometry & material pools across all 20 agents to minimize memory & shader churn
let sharedLegGeo: THREE.BoxGeometry | null = null
let sharedArmGeo: THREE.BoxGeometry | null = null
let sharedRingGeo: THREE.RingGeometry | null = null
let sharedEyeMat: THREE.MeshStandardMaterial | null = null
let sharedHitboxMat: THREE.MeshBasicMaterial | null = null
const sharedColorMats = new Map<string, THREE.MeshStandardMaterial>()

function getSharedMat(color: string, roughness: number): THREE.MeshStandardMaterial {
  const key = `${color}:${roughness.toFixed(2)}`
  const existing = sharedColorMats.get(key)
  if (existing) return existing
  const mat = new THREE.MeshStandardMaterial({ color, roughness })
  sharedColorMats.set(key, mat)
  return mat
}

function getLegGeo(): THREE.BoxGeometry {
  if (!sharedLegGeo) {
    sharedLegGeo = new THREE.BoxGeometry(0.14, 0.56, 0.16).translate(0, -0.28, 0)
  }
  return sharedLegGeo
}

function getArmGeo(): THREE.BoxGeometry {
  if (!sharedArmGeo) {
    sharedArmGeo = new THREE.BoxGeometry(0.1, 0.46, 0.12).translate(0, -0.23, 0)
  }
  return sharedArmGeo
}

function getRingGeo(): THREE.RingGeometry {
  if (!sharedRingGeo) {
    sharedRingGeo = new THREE.RingGeometry(0.4, 0.5, 20)
  }
  return sharedRingGeo
}

function getEyeMat(): THREE.MeshStandardMaterial {
  if (!sharedEyeMat) {
    sharedEyeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 })
  }
  return sharedEyeMat
}

function getHitboxMat(): THREE.MeshBasicMaterial {
  if (!sharedHitboxMat) {
    sharedHitboxMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  }
  return sharedHitboxMat
}

export function disposeCharacterSharedResources(): void {
  sharedLegGeo?.dispose()
  sharedArmGeo?.dispose()
  sharedRingGeo?.dispose()
  sharedEyeMat?.dispose()
  sharedHitboxMat?.dispose()
  for (const mat of sharedColorMats.values()) mat.dispose()
  sharedColorMats.clear()
  sharedLegGeo = null
  sharedArmGeo = null
  sharedRingGeo = null
  sharedEyeMat = null
  sharedHitboxMat = null
}

export class AgentCharacter {
  readonly group = new THREE.Group()
  readonly anchor = new THREE.Object3D()
  readonly hitbox: THREE.Mesh

  private readonly body = new THREE.Group()
  private readonly leftLeg: THREE.Mesh
  private readonly rightLeg: THREE.Mesh
  private readonly leftArm: THREE.Mesh
  private readonly rightArm: THREE.Mesh
  private readonly statusRing: THREE.Mesh
  private readonly statusRingMat: THREE.MeshBasicMaterial
  private readonly slotIndex: number

  constructor(
    agentId: string,
    initialX: number,
    initialZ: number,
    initialFacing: number,
    slotIndex = 0,
    teamId?: string,
  ) {
    this.slotIndex = slotIndex
    this.group.name = `agent_${agentId}`
    this.group.position.set(initialX, 0, initialZ)
    this.group.rotation.y = initialFacing

    const look = TEAM_APPEARANCES[teamId ?? agentId] ?? TEAM_APPEARANCES.orchestrator!
    const skinHex = SKIN_VARIATIONS[slotIndex % SKIN_VARIATIONS.length] ?? look.skin
    const hairHex = HAIR_VARIATIONS[(slotIndex * 2) % HAIR_VARIATIONS.length] ?? look.hair

    const pantsMat = getSharedMat(look.pants, 0.82)
    const shirtMat = getSharedMat(look.shirt, 0.72)
    const accentMat = getSharedMat(look.accent, 0.45)
    const skinMat = getSharedMat(skinHex, 0.68)
    const hairMat = getSharedMat(hairHex, 0.88)
    const eyeMat = getEyeMat()

    const legGeo = getLegGeo()
    const armGeo = getArmGeo()

    this.leftLeg = new THREE.Mesh(legGeo, pantsMat)
    this.leftLeg.position.set(-0.095, 0.6, 0)
    this.body.add(this.leftLeg)

    this.rightLeg = new THREE.Mesh(legGeo, pantsMat)
    this.rightLeg.position.set(0.095, 0.6, 0)
    this.body.add(this.rightLeg)

    // Only torso casts shadow to keep shadow-pass lightweight across 20 agents
    const torso = makeRoundedMesh(0.42, 0.54, 0.24, shirtMat, 0.05, true, false)
    torso.position.y = 0.92
    this.body.add(torso)

    const badge = makeRoundedMesh(0.08, 0.11, 0.02, accentMat, 0.008, false, false)
    badge.position.set(0.1, 1.02, 0.125)
    this.body.add(badge)

    this.leftArm = new THREE.Mesh(armGeo, shirtMat)
    this.leftArm.position.set(-0.27, 1.14, 0)
    this.body.add(this.leftArm)

    this.rightArm = new THREE.Mesh(armGeo, shirtMat)
    this.rightArm.position.set(0.27, 1.14, 0)
    this.body.add(this.rightArm)

    const head = makeRoundedMesh(0.34, 0.34, 0.32, skinMat, 0.07, false, false)
    head.position.y = 1.42
    this.body.add(head)

    const hairTop = makeRoundedMesh(0.37, 0.12, 0.35, hairMat, 0.04, false, false)
    hairTop.position.set(0, 1.6, -0.02)
    this.body.add(hairTop)

    if (look.hasHeadset) {
      const band = makeRoundedMesh(0.4, 0.04, 0.05, eyeMat, 0.01, false, false)
      band.position.set(0, 1.66, 0)
      this.body.add(band)
    }

    const leftEye = makeRoundedMesh(0.04, 0.05, 0.02, eyeMat, 0.005, false, false)
    leftEye.position.set(-0.07, 1.44, 0.16)
    this.body.add(leftEye)

    const rightEye = makeRoundedMesh(0.04, 0.05, 0.02, eyeMat, 0.005, false, false)
    rightEye.position.set(0.07, 1.44, 0.16)
    this.body.add(rightEye)

    this.anchor.position.set(0, 1.98, 0)
    this.body.add(this.anchor)
    this.group.add(this.body)

    this.statusRingMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    })
    this.statusRing = new THREE.Mesh(getRingGeo(), this.statusRingMat)
    this.statusRing.rotation.x = -Math.PI / 2
    this.statusRing.position.y = 0.03
    this.statusRing.visible = false
    this.group.add(this.statusRing)

    // Single lightweight hitbox for ultra-fast raycast picking
    this.hitbox = new THREE.Mesh(
      getRoundedBoxGeometry(0.68, 1.85, 0.56, 0.02),
      getHitboxMat(),
    )
    this.hitbox.position.y = 0.92
    this.hitbox.userData.agentId = agentId
    this.group.add(this.hitbox)
  }

  syncFromNav(nav: ManagedAgentNavState, elapsed: number, reducedMotion: boolean): void {
    this.group.position.set(nav.x, 0, nav.z)
    this.group.rotation.y = nav.facing

    this.updateStatusRing(nav.status)

    const seated = nav.arrived && nav.seated
    const swing = nav.walking && !reducedMotion ? Math.sin(elapsed * 9) * 0.55 : 0

    this.leftLeg.rotation.x = seated ? -Math.PI / 2.3 : swing
    this.rightLeg.rotation.x = seated ? -Math.PI / 2.3 : -swing

    if (reducedMotion) {
      this.leftArm.rotation.x = seated && nav.status === 'working' ? -0.95 : 0
      this.rightArm.rotation.x = seated && nav.status === 'working' ? -0.95 : 0
      this.body.position.y = seated ? -0.14 : 0
      return
    }

    if (nav.walking) {
      this.leftArm.rotation.x = -swing
      this.rightArm.rotation.x = swing
    } else if (nav.status === 'working') {
      this.leftArm.rotation.x = -1.05 + Math.sin(elapsed * 13 + this.slotIndex) * 0.12
      this.rightArm.rotation.x = -1.05 + Math.cos(elapsed * 13 + this.slotIndex) * 0.12
    } else if (nav.status === 'waiting_approval') {
      this.leftArm.rotation.x = -0.4 + Math.sin(elapsed * 3.5) * 0.28
      this.rightArm.rotation.x = -0.22
    } else {
      this.leftArm.rotation.x = 0
      this.rightArm.rotation.x = 0
    }

    const breathe = Math.sin(elapsed * 2.1 + this.slotIndex * 0.7) * 0.012
    const talkBounce =
      nav.status === 'waiting_approval' && nav.arrived ? Math.abs(Math.sin(elapsed * 4.5)) * 0.025 : 0
    this.body.position.y = (seated ? -0.14 : 0) + breathe + talkBounce
  }

  getAnchorWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    return this.anchor.getWorldPosition(out)
  }

  private updateStatusRing(status: AgentStatus): void {
    if (status === 'error') {
      this.statusRingMat.color.set('#dc2626')
      this.statusRing.visible = true
    } else if (status === 'waiting_approval') {
      this.statusRingMat.color.set('#7c3aed')
      this.statusRing.visible = true
    } else {
      this.statusRing.visible = false
    }
  }
}
