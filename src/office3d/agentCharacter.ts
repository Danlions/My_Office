import * as THREE from 'three'
import type { AgentStatus } from '../domain/types'
import type { ManagedAgentNavState } from './agentNavigation'
import { UPPER_OFFSET, floorOf } from '../data/officeLayout'
import { BONE, WRIST, makeRig } from './bodySculptor'
import { sculptBody, shoulderWidth } from './characterBody'
import { buildLids } from './characterHead'
import { PERSONAL_LOOKS, TEAM_APPEARANCES, isFeminine, type PersonalLook } from './characterLooks'
import { HandProps, RELAXED } from './handProps'
import { idlePose, sit, type IdlePose, phoneArm } from './idlePoses'
import { BODY, SEATED_HIP_Y, STANDING, solveArm, type Pose } from './pose'
import { getRoundedBoxGeometry } from './props'

export { solveArm }

/** The left hand slides a chair by its back; the right one may be holding a cup. */
const CHAIR_ARM = solveArm(0.4, 0.38)
const CHAIR_GRIP = { shoulderL: CHAIR_ARM.shoulder - 0.12, elbowL: CHAIR_ARM.elbow, lean: 0.12, headPitch: 0.3, armsIn: 0.05 } as const
const CUP_ARM = solveArm(0.3, 0.24)
const CARRY_ARM = { shoulderR: CUP_ARM.shoulder, elbowR: CUP_ARM.elbow, turnR: 0, rollR: 0, wristR: 0.1 } as const
/** Has work to do, but is still walking to the desk, waiting for the lift, or riding it. */
export function onTheWay(nav: Pick<CharacterMotion, 'status' | 'arrived' | 'dock' | 'handling' | 'seated'>): boolean {
  return nav.status !== 'off' && !nav.arrived && !nav.handling && !nav.seated && nav.dock === 'none'
}

/** The phone at chest height, a thumb scrolling, and a look at the way ahead every few seconds. */
function readOnTheWay(time: number): Partial<Pose> {
  const ahead = THREE.MathUtils.smoothstep(Math.sin(time * 1.25), 0.72, 0.9)
  return { ...phoneArm(0, Math.max(0, Math.sin(time * 5))), headPitch: 0.4 - ahead * 0.34, headYaw: -0.06 * (1 - ahead), armsIn: 0.04 }
}

/** Eyes close for an eighth of a second every few seconds, everybody at their own moment. */
function blinking(time: number, seed: number): boolean {
  const period = 3.1 + (seed % 5) * 0.43
  return (time + seed * 1.7) % period < 0.13
}

/** The part of the navigation state that a body needs to know. */
export type CharacterMotion = Pick<
  ManagedAgentNavState,
  'x' | 'z' | 'facing' | 'walking' | 'arrived' | 'seated' | 'status' | 'activity' | 'dock' | 'target' | 'seatHipY' | 'handling' | 'lift' | 'y'
>

/** Where the palms rest while typing, relative to the feet: over the keyboard on the desk. */
const TYPING_HAND = { y: 0.8, z: 0.46 } as const

let sharedRingGeo: THREE.RingGeometry | null = null
let sharedBodyMat: THREE.MeshStandardMaterial | null = null
let sharedHitboxMat: THREE.MeshBasicMaterial | null = null

export function disposeCharacterSharedResources(): void {
  sharedRingGeo?.dispose()
  sharedBodyMat?.dispose()
  sharedHitboxMat?.dispose()
  sharedRingGeo = null
  sharedBodyMat = null
  sharedHitboxMat = null
}

const POSE_KEYS = Object.keys(STANDING) as (keyof Pose)[]

export class AgentCharacter {
  readonly group = new THREE.Group()
  readonly anchor = new THREE.Object3D()
  readonly hitbox: THREE.Mesh

  private readonly bones: THREE.Bone[]
  private readonly skeleton: THREE.Skeleton
  private readonly statusRing: THREE.Mesh
  private readonly statusRingMat: THREE.MeshBasicMaterial
  private readonly slotIndex: number
  private readonly props: HandProps
  private readonly pose: Pose = { ...STANDING }
  private readonly grips = { left: { ...RELAXED }, right: { ...RELAXED } }
  /** Closed eyelids, shown while asleep */
  private readonly lids: THREE.Group
  private lastElapsed: number | null = null
  private stride = 0
  private speed = 0
  /** When the agent, back in its chair, finished its task */
  private doneAt = 0
  /** 0 = standing or sitting, 1 = full stride */
  private walkWeight = 0

  constructor(
    agentId: string,
    initialX: number,
    initialZ: number,
    initialFacing: number,
    slotIndex = 0,
    teamId?: string,
    person: PersonalLook = PERSONAL_LOOKS[slotIndex % PERSONAL_LOOKS.length]!,
  ) {
    this.slotIndex = slotIndex
    this.group.name = `agent_${agentId}`
    this.group.position.set(initialX, 0, initialZ)
    this.group.rotation.y = initialFacing

    const look = TEAM_APPEARANCES[teamId ?? agentId] ?? TEAM_APPEARANCES.orchestrator!

    // One skinned mesh per person: 19 bones, a single draw call
    const feminine = isFeminine(person)
    const rig = makeRig(shoulderWidth(feminine))
    this.bones = rig.map(({ parent, at }, i) => {
      const bone = new THREE.Bone()
      const origin = parent < 0 ? [0, 0, 0] : rig[parent]!.at
      bone.position.set(at[0] - origin[0]!, at[1] - origin[1]!, at[2] - origin[2]!)
      bone.name = Object.keys(BONE)[i]!
      return bone
    })
    rig.forEach(({ parent }, i) => {
      if (parent >= 0) this.bones[parent]!.add(this.bones[i]!)
    })
    sharedBodyMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide })
    const body = new THREE.SkinnedMesh(sculptBody(look, person), sharedBodyMat)
    body.name = 'body'
    body.castShadow = true
    body.receiveShadow = true
    // Poses move limbs outside the rest-pose bounds
    body.frustumCulled = false
    const root = this.bones[BONE.hips]!
    body.add(root)
    body.updateMatrixWorld(true)
    this.skeleton = new THREE.Skeleton(this.bones)
    body.bind(this.skeleton)
    // Slightly large heads keep faces and hairstyles readable from the overview camera
    this.bones[BONE.head]!.scale.setScalar(1.14)
    this.group.add(body)
    this.lids = buildLids(person.skin, feminine)
    const neck = rig[BONE.head]!.at
    this.lids.position.set(-neck[0], -neck[1], -neck[2])
    this.bones[BONE.head]!.add(this.lids)

    this.props = new HandProps(this.group, this.bones[BONE.handL]!, this.bones[BONE.handR]!)

    this.anchor.position.set(0, 1.98, 0)
    this.group.add(this.anchor)

    this.statusRingMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    })
    sharedRingGeo ??= new THREE.RingGeometry(0.4, 0.5, 28)
    this.statusRing = new THREE.Mesh(sharedRingGeo, this.statusRingMat)
    this.statusRing.rotation.x = -Math.PI / 2
    this.statusRing.position.y = 0.03
    this.statusRing.visible = false
    this.group.add(this.statusRing)

    // Single lightweight hitbox for ultra-fast raycast picking
    sharedHitboxMat ??= new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    this.hitbox = new THREE.Mesh(getRoundedBoxGeometry(0.68, 1.85, 0.56, 0.02), sharedHitboxMat)
    this.hitbox.position.y = 0.92
    this.hitbox.userData.agentId = agentId
    this.group.add(this.hitbox)
  }

  /** `override` replaces the pose that would follow from the status or the idle activity. */
  syncFromNav(nav: CharacterMotion, elapsed: number, reducedMotion: boolean, override: IdlePose | null = null): void {
    const first = this.lastElapsed === null
    const delta = first ? 0 : Math.max(0, elapsed - this.lastElapsed!)
    this.lastElapsed = elapsed

    // The body trails the navigation point by a few hundredths of a second, which irons out small corrections
    const { position, rotation } = this.group
    const x = nav.x - floorOf(nav.x) * UPPER_OFFSET
    const jump = first || reducedMotion || Math.hypot(x - position.x, nav.z - position.z) > 1
    const follow = jump ? 1 : 1 - Math.exp(-delta * 16)
    const stepX = (x - position.x) * follow
    const stepZ = (nav.z - position.z) * follow
    const turn = Math.atan2(Math.sin(nav.facing - rotation.y), Math.cos(nav.facing - rotation.y))
    position.set(position.x + stepX, nav.y, position.z + stepZ)
    rotation.y += turn * (jump ? 1 : 1 - Math.exp(-delta * 14))
    this.updateStatusRing(nav.status)
    if (nav.status !== 'done' || !nav.seated || !nav.arrived) this.doneAt = elapsed

    if (delta > 0 && !jump) {
      const covered = Math.hypot(stepX, stepZ)
      this.speed += (covered / delta - this.speed) * (1 - Math.exp(-delta * 10))
      // Steps run backwards while somebody backs into a seat
      const forwards = stepX * Math.sin(rotation.y) + stepZ * Math.cos(rotation.y) >= 0 ? 1 : -1
      this.stride += (forwards * covered * 2.3) / this.strideReach()
    }
    const walking = nav.walking && !reducedMotion ? 1 : 0
    this.walkWeight = jump ? walking : this.walkWeight + (walking - this.walkWeight) * (1 - Math.exp(-delta * 9))

    const idle = override ?? (this.isIdle(nav)
      ? idlePose(nav.activity!, nav.seated, nav.target.hipY, elapsed, this.slotIndex * 0.37, reducedMotion, Math.sin(nav.target.facing) > 0.02 ? 1 : 0)
      : null)
    const target = { ...(idle?.pose ?? this.targetPose(nav, reducedMotion ? 0 : elapsed, reducedMotion)) }
    // Turns along the bed first, and only then lies down
    const askew = Math.abs(Math.atan2(Math.sin(nav.target.facing - rotation.y), Math.cos(nav.target.facing - rotation.y)))
    if (target.recline > 0 && askew > 0.3) Object.assign(target, sit(nav.target.hipY ?? SEATED_HIP_Y, false))
    if (nav.handling) Object.assign(target, CHAIR_GRIP)
    const carrying = override === null && nav.target.carry !== undefined && (nav.lift !== null || nav.dock !== 'docked')
    if (carrying) Object.assign(target, CARRY_ARM)
    // Called to work but not there yet: reads the assignment on the phone along the way
    const reading = override === null && !carrying && onTheWay(nav)
    if (reading) Object.assign(target, readOnTheWay(reducedMotion ? 0 : elapsed + this.slotIndex * 1.3))
    // Ease between poses so sitting down and standing up read as movement
    const blend = first || reducedMotion ? 1 : 1 - Math.exp(-delta * 7.5)
    for (const key of POSE_KEYS) this.pose[key] += (target[key] - this.pose[key]) * blend
    this.applyPose(this.walkWeight > 0.002 ? this.mixWalk(override !== null || carrying || reading, reading) : this.pose)
    this.lids.visible = this.pose.recline > 1.35 || (!reducedMotion && blinking(elapsed, this.slotIndex))
    this.props.show(carrying ? nav.target.carry! : reading ? 'phone' : (idle?.prop ?? null))
    this.props.follow(idle?.tilt)
    this.closeHands(blend)
  }

  /** Fingers close around whatever is held, and open again once it is put away. */
  private closeHands(blend: number): void {
    for (const left of [true, false]) {
      const grip = this.grips[left ? 'left' : 'right']
      const wanted = this.props.grip(left)
      for (const joint of ['knuckles', 'tips', 'thumb'] as const) grip[joint] += (wanted[joint] - grip[joint]) * blend
      const towardsPalm = left ? 1 : -1
      this.bones[left ? BONE.knucklesL : BONE.knucklesR]!.rotation.z = towardsPalm * grip.knuckles
      this.bones[left ? BONE.tipsL : BONE.tipsR]!.rotation.z = towardsPalm * grip.tips
      this.bones[left ? BONE.thumbL : BONE.thumbR]!.rotation.y = towardsPalm * grip.thumb
    }
  }

  private isIdle(nav: CharacterMotion): boolean {
    return nav.activity !== null && nav.arrived && !nav.walking
  }

  getAnchorWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    return this.anchor.getWorldPosition(out)
  }

  dispose(): void {
    this.skeleton.dispose()
  }

  private targetPose(nav: CharacterMotion, time: number, still: boolean): Pose {
    const phase = this.slotIndex * 0.7
    const breathe = still ? 0 : Math.sin(time * 1.9 + phase)
    const glance = still ? 0 : Math.sin(time * 0.43 + phase * 2.3)

    // Sitting down on or getting up from a seat: knees bent, hands on the thighs
    if (nav.seated && nav.dock !== 'docked' && nav.dock !== 'none') {
      return { ...sit(nav.seatHipY ?? SEATED_HIP_Y, false), lean: 0.22, headPitch: 0.1, shoulderL: -0.5, shoulderR: -0.5, elbowL: -0.7, elbowR: -0.7, armsIn: 0.06 }
    }

    if (nav.arrived && nav.seated) {
      const working = nav.status === 'working'
      const lean = working ? 0.1 : -0.06
      const pose: Pose = {
        ...STANDING,
        hipY: SEATED_HIP_Y,
        lean: lean + breathe * 0.006,
        headPitch: working ? 0.1 + glance * 0.03 : 0.16,
        headYaw: glance * (working ? 0.1 : 0.22),
        thighL: -1.5,
        thighR: -1.5,
        shinL: 1.46,
        shinR: 1.46,
        rollL: 1.2,
        rollR: 1.2,
      }
      if (working) {
        // Reach from the leaning shoulder to the keyboard, with quick alternating key presses
        const torso = BODY.shoulderY - BODY.spineY
        const shoulderY = SEATED_HIP_Y + (BODY.spineY - BODY.hipY) + torso * Math.cos(lean)
        const shoulderZ = torso * Math.sin(lean)
        const tap = (offset: number) => (still ? 0 : Math.max(0, Math.sin(time * 11 + offset)) * 0.016)
        const left = solveArm(TYPING_HAND.z - shoulderZ, shoulderY - TYPING_HAND.y - tap(phase))
        const right = solveArm(TYPING_HAND.z - shoulderZ, shoulderY - TYPING_HAND.y - tap(phase + 2.4))
        return {
          ...pose,
          shoulderL: left.shoulder - lean,
          shoulderR: right.shoulder - lean,
          elbowL: left.elbow,
          elbowR: right.elbow,
          turnL: 0.12,
          turnR: 0.12,
          // Palms down over the keys
          rollL: 1.35,
          rollR: 1.35,
          wristL: 0.12,
          wristR: 0.12,
          armsIn: 0.12,
        }
      }
      const desk = solveArm(0.36, 0.3)
      const nod = still ? 0 : Math.max(0, Math.sin(time * 0.9 + phase)) * 0.05
      switch (nav.status) {
        case 'ready':
          // Standby: upright and attentive, forearms on the desk
          return { ...pose, lean: 0.05 + breathe * 0.006, headPitch: 0.03 + nod, headYaw: glance * 0.32, shoulderL: desk.shoulder - 0.05, shoulderR: desk.shoulder - 0.05, elbowL: desk.elbow, elbowR: desk.elbow, armsIn: 0.26 }
        case 'done':
          // Finished: a long stretch with both arms overhead, then leaning back on the armrests
          {
            const since = still ? Infinity : time - this.doneAt
            const up = THREE.MathUtils.smoothstep(since, 0.3, 1.3) * (1 - THREE.MathUtils.smoothstep(since, 4.4, 5.4))
            if (up > 0) {
              const side = Math.sin((since - 1.3) * 1.9)
              const mix = (rest: number, stretched: number) => rest + (stretched - rest) * up
              return { ...pose, lean: mix(-0.06, -0.2), headPitch: mix(0.06, -0.26), headYaw: side * 0.2 * up, twist: side * 0.12 * up, shoulderL: mix(-0.12, -2.95), shoulderR: mix(-0.12, -2.95), elbowL: mix(-1.2, -0.16), elbowR: mix(-1.2, -0.16), armsIn: mix(-0.1, 0.12), thighR: -1.42, shinL: mix(1.46, 1.05), shinR: mix(1.1, 0.95) }
            }
          }
          return { ...pose, lean: -0.15 + breathe * 0.008, headPitch: 0.06 + nod, headYaw: glance * 0.4, thighR: -1.42, shinR: 1.1, shoulderL: -0.12, shoulderR: -0.12, elbowL: -1.2, elbowR: -1.2, armsIn: -0.1 }
        case 'error':
          // Hand to the chin, studying the problem on the screen
          return { ...pose, lean: 0.12, headPitch: 0.2, headYaw: glance * 0.1, shoulderR: -0.98, elbowR: -2.28, turnR: 0.6, rollR: 0.1, wristR: 0.05, shoulderL: desk.shoulder - 0.12, elbowL: desk.elbow, armsIn: 0.24 }
        case 'waiting_approval': {
          // One hand up to ask for Iky's attention
          const wave = still ? 0 : Math.sin(time * 2.4) * 0.16
          return { ...pose, lean: 0.02, headPitch: -0.04, headYaw: glance * 0.25, shoulderR: -2.35, elbowR: -0.62 + wave, rollR: 1.4, wristR: -0.1 + wave * 0.6, shoulderL: desk.shoulder - 0.02, elbowL: desk.elbow, armsIn: -0.16 }
        }
        default:
          return { ...pose, shoulderL: -0.32, shoulderR: -0.32, elbowL: -0.95, elbowR: -0.95, armsIn: 0.12 }
      }
    }

    return {
      ...STANDING,
      hipY: BODY.hipY - 0.004,
      lean: breathe * 0.008,
      headYaw: glance * 0.3,
      shoulderL: 0.04 + breathe * 0.02,
      shoulderR: 0.04 - breathe * 0.02,
    }
  }

  /** Half of the angle a leg swings through; long at a brisk pace, short when somebody strolls. */
  private strideReach(): number {
    return THREE.MathUtils.clamp(0.26 + this.speed * 0.125, 0.28, 0.52)
  }

  /** Walk cycle driven by distance covered, so the feet do not slide when an agent slows down. */
  private walkPose(): Pose {
    const cycle = this.stride
    const reach = this.strideReach()
    const effort = reach / 0.5
    const swing = Math.sin(cycle)
    const bend = (offset: number) => 0.1 + Math.max(0, Math.cos(cycle + offset)) * 0.82 * effort
    return {
      ...STANDING,
      hipY: BODY.hipY - 0.026 + Math.abs(Math.cos(cycle)) * 0.022 * effort,
      lean: 0.045 * effort,
      headPitch: 0.01,
      thighL: -swing * reach - 0.05,
      thighR: swing * reach - 0.05,
      shinL: bend(0),
      shinR: bend(Math.PI),
      shoulderL: swing * reach * 0.86,
      shoulderR: -swing * reach * 0.86,
      elbowL: -0.36 - Math.max(0, -swing) * 0.3 * effort,
      elbowR: -0.36 - Math.max(0, swing) * 0.3 * effort,
      armsIn: -0.04,
      twist: swing * 0.11 * effort,
      sway: Math.cos(cycle) * 0.013 * effort,
    }
  }

  /** The resting pose and the stride, mixed by how much the agent is walking. */
  private mixWalk(keepArm: boolean, keepHead: boolean): Pose {
    const walk = this.walkPose()
    if (keepArm) {
      // The right hand is carrying something
      walk.shoulderR = this.pose.shoulderR
      walk.elbowR = this.pose.elbowR
      walk.turnR = this.pose.turnR
      walk.rollR = this.pose.rollR
      walk.wristR = this.pose.wristR
      walk.armsIn = this.pose.armsIn
    }
    if (keepHead) {
      walk.headPitch = this.pose.headPitch
      walk.headYaw = this.pose.headYaw
    }
    for (const key of POSE_KEYS) walk[key] = this.pose[key] + (walk[key] - this.pose[key]) * this.walkWeight
    return walk
  }

  private applyPose(pose: Pose): void {
    const { bones } = this
    bones[BONE.hips]!.position.set(pose.sway, pose.hipY, 0)
    bones[BONE.hips]!.rotation.set(-pose.recline, pose.twist * 0.6, pose.sway * 1.6)
    bones[BONE.spine]!.rotation.set(pose.lean, -pose.twist * 1.5, -pose.sway * 2.2)
    bones[BONE.head]!.rotation.set(pose.headPitch - pose.lean, pose.headYaw + pose.twist * 0.9, pose.headTilt)
    bones[BONE.thighL]!.rotation.x = pose.thighL
    bones[BONE.thighR]!.rotation.x = pose.thighR
    bones[BONE.shinL]!.rotation.x = pose.shinL
    bones[BONE.shinR]!.rotation.x = pose.shinR
    // An arm that just hangs stays beside the hip while the other one reaches across the body
    const inwards = (shoulder: number, elbow: number) =>
      THREE.MathUtils.lerp(Math.min(pose.armsIn, STANDING.armsIn), pose.armsIn, THREE.MathUtils.smoothstep(Math.abs(shoulder) + Math.abs(elbow), 0.35, 0.9))
    // The order lets `turn` spin the upper arm around its own length, which carries a bent forearm across the body
    bones[BONE.upperArmL]!.rotation.set(pose.shoulderL, pose.turnL, inwards(pose.shoulderL, pose.elbowL), 'XZY')
    bones[BONE.upperArmR]!.rotation.set(pose.shoulderR, -pose.turnR, -inwards(pose.shoulderR, pose.elbowR), 'XZY')
    bones[BONE.foreArmL]!.rotation.x = pose.elbowL
    bones[BONE.foreArmR]!.rotation.x = pose.elbowR
    bones[BONE.handL]!.rotation.set(0, pose.rollL, pose.wristL, 'YXZ')
    bones[BONE.handR]!.rotation.set(0, -pose.rollR, -pose.wristR, 'YXZ')
    this.anchor.position.y = pose.hipY + 1.1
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
