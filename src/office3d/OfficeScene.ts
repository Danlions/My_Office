import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MCP_SERVERS } from '../data/mcpServers'
import {
  AGENT_ROOM_ROUTES,
  ARCHITECTURAL_SEGMENTS,
  CAFE_ROOM,
  CEO_DESK,
  DESK_BLOCKS,
  FLOOR_HEIGHT,
  HUDDLE_TABLE,
  LIFT_LOBBY,
  LOUNGE_X,
  OFFICE_PLANTS,
  TABLE_TENNIS,
  UPPER_OFFSET,
  WAITING_ROOM,
  WAITING_TABLE,
  WALL_HEIGHT,
  WINDOW_BENCHES,
  floorOf,
  type FloorIndex,
} from '../data/officeLayout'
import type { IdleActivity } from '../data/idleSpots'
import { FLOOR_OVERVIEWS, OFFICE_ROOMS, type RoomId } from '../data/rooms'
import type { SupportedLocale } from '../domain/statusPresentation'
import type { Agent, AgentState, AgentStatus, McpHealthStatus } from '../domain/types'
import { placeLabels, type LabelItem } from './labelPlacement'
import { buildPillars, buildWindowWalls } from './architecture'
import { AgentCharacter, disposeCharacterSharedResources } from './agentCharacter'
import { AgentNavigationSystem } from './agentNavigation'
import { CafeBarista } from './barista'
import { CafeTableware } from './cafeTableware'
import { Cleaner } from './cleaner'
import { createMonitorCanvas, drawMonitor } from './monitorTexture'
import { resolveTimeMode, type OfficeTheme, type TimeMode } from './timeMode'
import { buildCafeBarIsland, buildCafeGlazing, buildCafeSeating, buildKitchen, createCafeMaterials } from './cafe'
import {
  buildCeoSuite,
  buildHuddleArea,
  buildLounge,
  buildMeetingSet,
  buildPlants,
  buildWindowBenches,
  type Furnished,
} from './furnishings'
import { OfficeDoors } from './doors'
import { buildFixtures } from './fixtures'
import { SecurityGuard } from './guard'
import { disposeHandProps } from './handProps'
import { disposeKitResources, type Placement } from './kit'
import { buildLibrary } from './library'
import { LiftView } from './lift'
import {
  buildLEDStrip,
  buildMcpServerRack,
  buildServerRoomExtras,
  buildWall,
  buildWallProps,
  buildWoodSlatWallWithTv,
  createOfficeMaterials,
  disposeRoundedGeometryCache,
  makeRoundedMesh,
  type McpRackHandle,
  type PaletteMaterials,
} from './props'
import type { SeatSet } from './seats'
import { buildSecurityPost } from './security'
import { Shopkeeper } from './shopkeeper'
import { TennisBall } from './tableTennis'
import {
  concreteFloorTexture,
  disposeCachedTextures,
  herringboneFloorTexture,
  marbleFloorTexture,
  rugTexture,
  serverFloorTexture,
  woodFloorTexture,
} from './textures'
import { LIFT_WALLS, UpperStorey } from './upperStorey'
import { buildWaitingRoom } from './waitingRoom'
import { buildWallDecor } from './wallDecor'
import { buildDeskBlock, buildLeadWorkstation, buildTaskChairs } from './workstation'

export { resolveTimeMode }
export type { OfficeTheme, TimeMode }

export interface ProjectedAgentLabel {
  x: number
  y: number
  visible: boolean
}

export interface OfficeSceneOptions {
  container: HTMLElement
  agents: Agent[]
  onSelectAgent?: (id: string | null) => void
  onHoverAgent?: (id: string | null) => void
  onSelectMcp?: (id: string | null) => void
  onHoverMcp?: (id: string | null) => void
  /** A library shelf was clicked: the id of its agent, or 'catalog' for the kiosk */
  onSelectShelf?: (id: string) => void
  /** An agent without a task started or stopped something */
  onActivityChange?: (agentId: string, activity: IdleActivity | null) => void
  /** The viewed floor changed, or somebody took the lift */
  onFloorChange?: (floor: FloorIndex, people: readonly [number, number]) => void
  theme?: OfficeTheme
  locale?: SupportedLocale
  wallpaperMode?: boolean
  hideLights?: boolean
  hideNames?: boolean
  mcpStatuses?: Record<string, McpHealthStatus>
  onProjectLabel?: (agentId: string, pos: ProjectedAgentLabel) => void
}

interface MonitorHandle {
  agentId: string
  mesh: THREE.Mesh
  screenMat: THREE.MeshStandardMaterial
  lastKey: string
}

interface CharacterHandle {
  agent: Agent
  character: AgentCharacter
  status: AgentStatus
}

interface PickResult {
  agentId: string | null
  mcpId: string | null
  shelfId: string | null
}

const NOTHING: PickResult = { agentId: null, mcpId: null, shelfId: null }
const OVERVIEW_PRESET = OFFICE_ROOMS[0]!
const INITIAL_CAMERA_POS = new THREE.Vector3(...OVERVIEW_PRESET.cameraPos)
const INITIAL_CAMERA_TARGET = new THREE.Vector3(...OVERVIEW_PRESET.cameraTarget)
/** On the office floor, lift cabs that leave upwards vanish at this height, just above the walls */
const OFFICE_CUT = 3.62
const NO_CUT = 1000
/** Lamps that make it bright after dark: x, height, z */
const FILL_LIGHTS = [[-6, 4.4, 0], [8, 4.4, 0], [12.2, 2.7, 6.5]] as const

/** The north and west sides have framed windows; every other glass wall is slim floor-to-beam glazing. */
function isWindowWall(segmentId: string): boolean {
  return segmentId === 'outer_north' || segmentId === 'outer_west'
}

export class OfficeScene {
  private readonly container: HTMLElement
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly controls: OrbitControls
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointerNdc = new THREE.Vector2()

  private readonly monitors: MonitorHandle[] = []
  private readonly sharedMonitorTextures = new Map<string, THREE.CanvasTexture>()
  private readonly characters = new Map<string, CharacterHandle>()
  private readonly statusScreens = new Map<string, THREE.Mesh>()
  private readonly mcpRacks = new Map<string, McpRackHandle>()
  private readonly agentsById = new Map<string, Agent>()
  private readonly clickableMeshes: THREE.Object3D[] = []
  private readonly navigation: AgentNavigationSystem
  private readonly lastProjectedLabels = new Map<string, ProjectedAgentLabel>()

  private readonly lampsGroup = new THREE.Group()
  private readonly highlight: THREE.Mesh
  private readonly hoverRing: THREE.Mesh
  private readonly onSelectAgent?: (id: string | null) => void
  private readonly onHoverAgent?: (id: string | null) => void
  private readonly onSelectMcp?: (id: string | null) => void
  private readonly onHoverMcp?: (id: string | null) => void
  private readonly onSelectShelf?: (id: string) => void
  private readonly onActivityChange?: (agentId: string, activity: IdleActivity | null) => void
  private readonly lastActivities = new Map<string, IdleActivity | null>()
  private readonly doors: OfficeDoors
  private readonly tennisBall = new TennisBall()
  private readonly barista: CafeBarista
  private readonly tableware = new CafeTableware()
  private readonly shopkeeper: Shopkeeper
  private readonly cleaner: Cleaner
  private readonly guard: SecurityGuard
  private guardMug!: THREE.Object3D
  private lift!: LiftView
  private upperStorey!: UpperStorey
  private readonly cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), OFFICE_CUT)
  private floor: FloorIndex = 0
  private people: [number, number] = [0, 0]
  /** Chairs that turn along with the people using them */
  private readonly seatSets: SeatSet[] = []
  /** Walls that hide the library shelves from the pointer */
  private readonly shelfScreens: THREE.Object3D[] = []
  private readonly onFloorChange?: OfficeSceneOptions['onFloorChange']
  private readonly onProjectLabel?: (agentId: string, pos: ProjectedAgentLabel) => void

  private readonly mats: PaletteMaterials
  private readonly wallMat: THREE.MeshStandardMaterial
  private readonly wallCapMat: THREE.MeshStandardMaterial
  private readonly ceilingLedMat: THREE.MeshStandardMaterial
  private readonly hemiLight: THREE.HemisphereLight
  private readonly sunLight: THREE.DirectionalLight
  private readonly sunOffset = new THREE.Vector3()
  private readonly eveningFillLights: THREE.PointLight[] = []

  private readonly clock = new THREE.Clock()
  private readonly projectedVec = new THREE.Vector3()
  private pointerDownPos: { x: number; y: number } | null = null
  private lastPointerMoveAt = 0
  private cameraFlight: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null
  private frameId = 0
  private theme: OfficeTheme
  private locale: SupportedLocale
  private wallpaperMode: boolean
  private hideLights: boolean
  private hideNames: boolean
  private selectedAgentId: string | null = null
  private hoveredAgentId: string | null = null
  private selectedMcpId: string | null = null
  private hoveredMcpId: string | null = null
  private lastStates: Record<string, AgentState> = {}
  private mcpStatuses: Record<string, McpHealthStatus> = {}

  constructor(options: OfficeSceneOptions) {
    this.container = options.container
    this.onSelectAgent = options.onSelectAgent
    this.onHoverAgent = options.onHoverAgent
    this.onSelectMcp = options.onSelectMcp
    this.onHoverMcp = options.onHoverMcp
    this.onProjectLabel = options.onProjectLabel
    this.onSelectShelf = options.onSelectShelf
    this.onActivityChange = options.onActivityChange
    this.onFloorChange = options.onFloorChange
    this.theme = options.theme ?? 'day'
    this.locale = options.locale ?? 'id'
    this.wallpaperMode = options.wallpaperMode ?? false
    this.hideLights = options.hideLights ?? false
    this.hideNames = options.hideNames ?? false
    this.mcpStatuses = options.mcpStatuses ? { ...options.mcpStatuses } : {}

    this.navigation = new AgentNavigationSystem(options.agents.map((a) => a.id), { idleLife: true })
    this.barista = new CafeBarista(this.navigation)
    this.shopkeeper = new Shopkeeper(this.navigation)
    this.cleaner = new Cleaner(this.navigation)
    this.guard = new SecurityGuard(this.navigation)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    // Cap DPR at 1.5 to keep fill-rate light and silky-smooth on Retina/HiDPI displays
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.06
    // One plane at all times: only its height changes, so switching floors needs no new shaders
    this.renderer.clippingPlanes = [this.cut]
    this.container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.lampsGroup.name = 'office_lamps_group'
    this.scene.add(this.lampsGroup)

    // Soft studio reflections so metal, marble, and glass do not look flat
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const studio = new RoomEnvironment()
    this.scene.environment = pmrem.fromScene(studio, 0.04).texture
    studio.dispose()
    pmrem.dispose()

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.2, 190)
    this.camera.position.copy(INITIAL_CAMERA_POS)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.target.copy(INITIAL_CAMERA_TARGET)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.screenSpacePanning = false
    this.controls.minDistance = 3
    this.controls.maxDistance = 60
    this.controls.minPolarAngle = 0.24
    this.controls.maxPolarAngle = 1.28
    this.controls.update()
    this.controls.saveState()
    this.controls.addEventListener('start', this.handleControlsStart)

    this.mats = createOfficeMaterials()
    this.wallMat = new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.84 })
    this.wallCapMat = new THREE.MeshStandardMaterial({ color: '#c4c9cf', roughness: 0.68 })
    this.ceilingLedMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fff8eb',
      emissiveIntensity: 0.55,
      roughness: 0.2,
    })

    this.hemiLight = new THREE.HemisphereLight('#f6f8fa', '#6e5c4b', 1.22)
    this.scene.add(this.hemiLight)

    this.sunLight = new THREE.DirectionalLight('#fff8ed', 1.9)
    this.sunLight.position.set(17, 34, 14)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.set(2048, 2048)
    this.sunLight.shadow.camera.left = -24
    this.sunLight.shadow.camera.right = 24
    this.sunLight.shadow.camera.top = 18
    this.sunLight.shadow.camera.bottom = -18
    this.sunLight.shadow.camera.near = 2
    this.sunLight.shadow.camera.far = 90
    this.sunLight.shadow.normalBias = 0.035
    this.sunLight.shadow.bias = -0.0002
    this.scene.add(this.sunLight, this.sunLight.target)

    this.highlight = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 28),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
    )
    this.highlight.rotation.x = -Math.PI / 2
    this.highlight.position.y = 0.032
    this.highlight.visible = false
    this.scene.add(this.highlight)

    this.hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.68, 24),
      new THREE.MeshBasicMaterial({
        color: '#10b981',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      }),
    )
    this.hoverRing.rotation.x = -Math.PI / 2
    this.hoverRing.position.y = 0.028
    this.hoverRing.visible = false
    this.scene.add(this.hoverRing)

    this.doors = new OfficeDoors(this.mats, this.wallMat, this.wallCapMat, this.locale)
    this.scene.add(this.doors.group, this.tennisBall.mesh, this.barista.character.group, this.tableware.group)
    this.buildCorporateOffice()
    this.scene.add(this.shopkeeper.character.group, this.cleaner.character.group, this.guard.character.group)
    options.agents.forEach((agent, index) => {
      this.buildAgentDeskAndCharacter(agent, index)
    })
    this.applyTheme(this.theme)
    this.applyHideLightsState()
    this.applyFloor()
    this.handleResize()

    window.addEventListener('resize', this.handleResize)
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown)
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp)
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove)
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave)

    const renderLoop = () => {
      const delta = Math.min(this.clock.getDelta(), 0.1)
      const elapsed = this.clock.elapsedTime
      const reducedMotion =
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

      if (this.wallpaperMode && !reducedMotion) {
        this.cameraFlight = null
        const angle = elapsed * 0.045
        const radius = 38.5
        this.camera.position.x = Math.sin(angle + 0.72) * radius
        this.camera.position.z = Math.cos(angle + 0.72) * radius
        this.camera.position.y = this.floorY + 22.8 + Math.sin(elapsed * 0.22) * 0.5
        this.controls.target.copy(INITIAL_CAMERA_TARGET)
        this.controls.target.y += this.floorY
      } else if (this.cameraFlight) {
        const factor = reducedMotion ? 1 : Math.min(1, delta * 5.2)
        this.camera.position.lerp(this.cameraFlight.pos, factor)
        this.controls.target.lerp(this.cameraFlight.target, factor)
        if (
          this.camera.position.distanceTo(this.cameraFlight.pos) < 0.05 &&
          this.controls.target.distanceTo(this.cameraFlight.target) < 0.05
        ) {
          this.camera.position.copy(this.cameraFlight.pos)
          this.controls.target.copy(this.cameraFlight.target)
          this.cameraFlight = null
        }
      }
      this.controls.update()
      if (!this.cameraFlight) this.clampControlsTarget()

      // Step strict multi-agent anti-collision navigation and sync 3D characters
      this.navigation.step(delta, reducedMotion)
      const people: [number, number] = [0, 0]
      for (const [agentId, handle] of this.characters.entries()) {
        const navState = this.navigation.getAgent(agentId)
        if (navState) {
          handle.character.syncFromNav(navState, elapsed, reducedMotion)
          people[floorOf(navState.x)] += 1
          // Whoever is above the cut would still cast a shadow
          handle.character.group.visible = this.floor === 1 || navState.y < OFFICE_CUT - 0.2
          const activity = navState.lift ? 'lift' : navState.arrived ? navState.activity : null
          if (this.lastActivities.get(agentId) !== activity) {
            this.lastActivities.set(agentId, activity)
            this.onActivityChange?.(agentId, activity)
          }
        }
      }
      if (people[0] !== this.people[0] || people[1] !== this.people[1]) {
        this.people = people
        this.onFloorChange?.(this.floor, people)
      }
      // Everybody who opens doors and pulls out chairs
      const agents = [...this.navigation.getAllAgents(), this.cleaner.motion, this.guard.motion]
      this.lift.update(this.navigation.lifts.cars)
      this.shopkeeper.update(elapsed, delta, reducedMotion)
      for (const staff of [this.cleaner, this.guard]) {
        staff.update(elapsed, delta, reducedMotion)
        staff.character.group.visible = this.floor === 1 || staff.motion.y < OFFICE_CUT - 0.2
      }
      this.guardMug.visible = !this.guard.drinking
      this.upperStorey.update(agents, delta, reducedMotion)
      this.barista.update(elapsed, delta, reducedMotion)
      this.tableware.update(this.navigation.cafe)
      for (const seats of this.seatSets) seats.update(agents)
      this.doors.update(agents, delta, reducedMotion)
      let players = 0
      for (const activity of this.lastActivities.values()) if (activity === 'tennis') players += 1
      this.tennisBall.update(elapsed, players === 2 && !reducedMotion)

      // Subtle pulse on Error MCP LEDs so faulty racks stand out clearly in 3D
      if (!reducedMotion) {
        this.mats.ledRed.emissiveIntensity = 1.15 + Math.sin(elapsed * 5.5) * 0.55
      } else {
        this.mats.ledRed.emissiveIntensity = 1.45
      }

      // Animate Server Room LED strips (green/amber scrolling)
      const serverStrips = this.lampsGroup.userData.serverLedStrips as THREE.Group[] | undefined
      if (serverStrips && !reducedMotion) {
        for (const strip of serverStrips) {
          const ledMeshes = strip.userData.ledMeshes as THREE.Mesh[] | undefined
          const matGreen = strip.userData.ledMatGreen as THREE.MeshBasicMaterial | undefined
          const matAmber = strip.userData.ledMatAmber as THREE.MeshBasicMaterial | undefined
          if (ledMeshes && matGreen && matAmber) {
            for (let i = 0; i < ledMeshes.length; i += 1) {
              // Scroll pattern: shift colors based on time
              const phase = (elapsed * 3 + i * 0.8) % 2
              const mesh = ledMeshes[i]
              if (mesh) mesh.material = phase < 1 ? matGreen : matAmber
            }
          }
        }
      }

      this.syncSelectionRings(elapsed, reducedMotion)
      if (!this.hideNames && !this.wallpaperMode) {
        this.projectLabels()
      }
      this.renderer.render(this.scene, this.camera)
      this.frameId = requestAnimationFrame(renderLoop)
    }
    this.frameId = requestAnimationFrame(renderLoop)
  }

  setTheme(theme: OfficeTheme): void {
    if (this.theme === theme) return
    this.theme = theme
    this.applyTheme(theme)
    this.applyHideLightsState()
    this.applyFloor()
  }

  setLocale(locale: SupportedLocale): void {
    if (this.locale === locale) return
    this.locale = locale
    this.redrawMonitors()
    this.doors.setLocale(locale)
    this.upperStorey.setLocale(locale)
  }

  setWallpaperMode(enabled: boolean): void {
    this.wallpaperMode = enabled
    if (!enabled) {
      this.resetView()
    }
  }

  setHideLights(hidden: boolean): void {
    if (this.hideLights === hidden) return
    this.hideLights = hidden
    this.applyHideLightsState()
  }

  setHideNames(hidden: boolean): void {
    this.hideNames = hidden
    if (!hidden) {
      this.lastProjectedLabels.clear()
    }
  }

  updateMcpStatuses(statuses: Record<string, McpHealthStatus>): void {
    this.mcpStatuses = { ...statuses }
    for (const [mcpId, rack] of this.mcpRacks.entries()) {
      const next = statuses[mcpId]
      if (next) rack.setStatus(next)
    }
  }

  selectMcp(id: string | null): void {
    this.selectedMcpId = id && this.mcpRacks.has(id) ? id : null
    if (this.selectedMcpId) {
      this.selectedAgentId = null
      this.setFloor(0)
    }
  }

  flyToRoom(roomId: RoomId): void {
    const preset = OFFICE_ROOMS.find((room) => room.id === roomId) ?? OVERVIEW_PRESET
    this.showFloor(preset.floor ?? 0)
    this.cameraFlight = {
      pos: new THREE.Vector3(...preset.cameraPos).setY(preset.cameraPos[1] + this.floorY),
      target: new THREE.Vector3(...preset.cameraTarget).setY(preset.cameraTarget[1] + this.floorY),
    }
  }

  /** Shows the other floor from the same angle. */
  setFloor(floor: FloorIndex): void {
    if (floor === this.floor) return
    const pos = (this.cameraFlight?.pos ?? this.camera.position).clone()
    const target = (this.cameraFlight?.target ?? this.controls.target).clone()
    const rise = (floor - this.floor) * FLOOR_HEIGHT
    this.showFloor(floor)
    pos.y += rise
    target.y += rise
    this.cameraFlight = { pos, target }
  }

  private get floorY(): number {
    return this.floor * FLOOR_HEIGHT
  }

  private showFloor(floor: FloorIndex): void {
    if (floor === this.floor) return
    this.floor = floor
    this.applyFloor()
    this.onFloorChange?.(floor, this.people)
  }

  private applyFloor(): void {
    this.upperStorey.group.visible = this.floor === 1
    this.shopkeeper.character.group.visible = this.floor === 1
    this.cut.constant = this.floor ? NO_CUT : OFFICE_CUT
    this.sunLight.target.position.y = this.floorY
    this.sunLight.position.copy(this.sunOffset)
    this.sunLight.position.y += this.floorY
    this.eveningFillLights.forEach((light, i) => { light.position.y = FILL_LIGHTS[i]![1] + this.floorY })
    this.lastProjectedLabels.clear()
  }

  resetView(): void {
    this.cameraFlight = null
    this.controls.enableDamping = false
    this.controls.reset()
    const { cameraPos, cameraTarget } = OFFICE_ROOMS.find((room) => room.id === FLOOR_OVERVIEWS[this.floor])!
    this.camera.position.set(cameraPos[0], cameraPos[1] + this.floorY, cameraPos[2])
    this.controls.target.set(cameraTarget[0], cameraTarget[1] + this.floorY, cameraTarget[2])
    this.controls.update()
    this.controls.enableDamping = true
  }

  getRenderStats(): { drawCalls: number; triangles: number } {
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    }
  }

  update(states: Record<string, AgentState>): void {
    this.lastStates = states
    this.redrawMonitors()

    for (const [agentId, handle] of this.characters.entries()) {
      const state = states[agentId]
      if (!state) continue
      handle.status = state.status
      this.navigation.setAgentStatus(agentId, state.status)
    }
  }

  selectAgent(id: string | null): void {
    this.selectedAgentId = id && this.agentsById.has(id) ? id : null
    if (this.selectedAgentId) {
      this.selectedMcpId = null
      if (!this.isOnView(this.selectedAgentId)) this.setFloor(this.floor === 0 ? 1 : 0)
    }
    if (!this.selectedAgentId && !this.selectedMcpId) {
      this.highlight.visible = false
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.frameId)
    window.removeEventListener('resize', this.handleResize)
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown)
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp)
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove)
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave)
    this.controls.removeEventListener('start', this.handleControlsStart)
    this.controls.dispose()

    for (const tex of this.sharedMonitorTextures.values()) tex.dispose()
    this.sharedMonitorTextures.clear()

    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(material)) material.forEach((m) => m.dispose())
      else if (material) material.dispose()
    })
    for (const { character } of this.characters.values()) character.dispose()
    this.barista.character.dispose()
    this.shopkeeper.character.dispose()
    this.cleaner.character.dispose()
    this.guard.character.dispose()
    this.doors.dispose()
    this.upperStorey.dispose()
    disposeHandProps()
    this.scene.environment?.dispose()
    disposeCharacterSharedResources()
    disposeKitResources()
    disposeRoundedGeometryCache()
    disposeCachedTextures()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private getSharedMonitorTexture(status: AgentStatus, locale: SupportedLocale): THREE.CanvasTexture {
    const key = `${status}:${locale}`
    const cached = this.sharedMonitorTextures.get(key)
    if (cached) return cached

    const canvas = createMonitorCanvas()
    drawMonitor(canvas, { status, activeNodeIds: [] }, locale)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    this.sharedMonitorTextures.set(key, texture)
    return texture
  }

  private redrawMonitors(): void {
    for (const monitor of this.monitors) {
      const state = this.lastStates[monitor.agentId]
      if (!state) continue
      const key = `${state.status}:${this.locale}`
      if (monitor.lastKey === key) continue
      monitor.lastKey = key
      const tex = this.getSharedMonitorTexture(state.status, this.locale)
      monitor.screenMat.map = tex
      monitor.screenMat.emissiveMap = tex
      monitor.screenMat.emissiveIntensity = state.status === 'off' ? 0.16 : 0.78
      monitor.screenMat.needsUpdate = true
    }
  }

  private applyHideLightsState(): void {
    this.lampsGroup.visible = !this.hideLights
    this.upperStorey.setLamps(!this.hideLights)
    for (const light of this.eveningFillLights) {
      if (this.hideLights) {
        light.intensity = 0
      } else {
        light.intensity = this.theme === 'evening' ? 14.0 : this.theme === 'sunset' ? 6.5 : 1.0
      }
    }
  }

  /** Whether an agent is on the floor that is being looked at; in the lift it changes halfway. */
  private isOnView(agentId: string): boolean {
    const nav = this.navigation.getAgent(agentId)
    return !!nav && Math.round(nav.y / FLOOR_HEIGHT) === this.floor
  }

  private placeRing(ring: THREE.Mesh, height: number, scale: number, agentId: string | null, mcpId: string | null): void {
    const nav = agentId && this.isOnView(agentId) ? this.navigation.getAgent(agentId) : undefined
    const rack = !agentId && mcpId && this.floor === 0 ? this.mcpRacks.get(mcpId)?.group.position : undefined
    ring.visible = !!(nav ?? rack)
    if (nav) ring.position.set(nav.x - floorOf(nav.x) * UPPER_OFFSET, nav.y + height, nav.z)
    else if (rack) ring.position.set(rack.x, height, rack.z)
    ring.scale.setScalar(rack ? scale * 1.12 : scale)
  }

  private syncSelectionRings(elapsed: number, reducedMotion: boolean): void {
    const pulse = reducedMotion ? 1 : 1 + Math.sin(elapsed * 4.5) * 0.05
    const other = <T>(hovered: T, selected: T) => (hovered === selected ? null : hovered)
    this.placeRing(this.highlight, 0.032, pulse, this.selectedAgentId, this.selectedMcpId)
    this.placeRing(this.hoverRing, 0.028, 1, other(this.hoveredAgentId, this.selectedAgentId), other(this.hoveredMcpId, this.selectedMcpId))
  }

  private handleControlsStart = (): void => {
    this.cameraFlight = null
  }

  private applyTheme(theme: OfficeTheme): void {
    if (theme === 'evening') {
      this.scene.background = new THREE.Color('#0f1722')
      this.scene.fog = new THREE.Fog('#0f1722', 58, 128)
      this.wallMat.color.set('#808790')
      this.wallCapMat.color.set('#535f6b')
      this.ceilingLedMat.emissiveIntensity = 1.85
      this.hemiLight.color.set('#8db4dc')
      this.hemiLight.groundColor.set('#2c241d')
      this.hemiLight.intensity = 0.74
      this.scene.environmentIntensity = 0.16
      this.sunOffset.set(18, 28, -14)
      this.sunLight.color.set('#9ab8df')
      this.sunLight.intensity = 0.85
    } else if (theme === 'sunset') {
      this.scene.background = new THREE.Color('#3b232d')
      this.scene.fog = new THREE.Fog('#3b232d', 56, 124)
      this.wallMat.color.set('#e5d5c6')
      this.wallCapMat.color.set('#b49582')
      this.ceilingLedMat.emissiveIntensity = 1.15
      this.hemiLight.color.set('#ffd5b0')
      this.hemiLight.groundColor.set('#4a3126')
      this.hemiLight.intensity = 0.86
      this.scene.environmentIntensity = 0.24
      this.sunOffset.set(-28, 11, 16)
      this.sunLight.color.set('#ff9d5c')
      this.sunLight.intensity = 2.05
    } else {
      this.scene.background = new THREE.Color('#e3e6e9')
      this.scene.fog = new THREE.Fog('#e3e6e9', 64, 134)
      this.wallMat.color.set('#eceae4')
      this.wallCapMat.color.set('#c4c9cf')
      this.ceilingLedMat.emissiveIntensity = 0.55
      this.hemiLight.color.set('#f8fafc')
      this.hemiLight.groundColor.set('#745e49')
      this.hemiLight.intensity = 0.96
      this.scene.environmentIntensity = 0.38
      this.sunOffset.set(22, 28, 18)
      this.sunLight.color.set('#fff8ed')
      this.sunLight.intensity = 2.1
    }
  }

  private clampControlsTarget(): void {
    this.controls.target.x = Math.min(20.5, Math.max(-20.5, this.controls.target.x))
    this.controls.target.z = Math.min(13.0, Math.max(-13.0, this.controls.target.z))
    this.controls.target.y = this.floorY + Math.min(3.2, Math.max(0.2, this.controls.target.y - this.floorY))
  }

  private projectLabels(): void {
    if (!this.onProjectLabel) return
    const width = this.renderer.domElement.clientWidth || this.container.clientWidth
    const height = this.renderer.domElement.clientHeight || this.container.clientHeight
    if (width === 0 || height === 0) return

    const placements: LabelItem[] = []
    for (const [agentId, handle] of this.characters.entries()) {
      handle.character.getAnchorWorldPosition(this.projectedVec)
      this.projectedVec.project(this.camera)
      const visible =
        this.isOnView(agentId) &&
        this.projectedVec.z < 1 &&
        Math.abs(this.projectedVec.x) <= 0.96 &&
        Math.abs(this.projectedVec.y) <= 0.96
      placements.push({
        agentId,
        x: ((this.projectedVec.x + 1) / 2) * width,
        y: ((1 - this.projectedVec.y) / 2) * height,
        visible,
        nameLength: this.agentsById.get(agentId)?.name.length ?? 8,
        status: handle.status,
      })
    }

    for (const { agentId, x, y, visible } of placeLabels(placements)) {
      const prev = this.lastProjectedLabels.get(agentId)
      if (
        prev &&
        prev.visible === visible &&
        (!visible || (Math.abs(prev.x - x) < 0.45 && Math.abs(prev.y - y) < 0.45))
      ) {
        continue
      }
      const next = { x, y, visible }
      this.lastProjectedLabels.set(agentId, next)
      this.onProjectLabel(agentId, next)
    }
  }

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY }
    if (!this.hoveredAgentId && !this.hoveredMcpId) {
      this.renderer.domElement.style.cursor = 'grabbing'
    }
  }

  private handlePointerUp = (event: PointerEvent): void => {
    if (!this.pointerDownPos) return
    const dist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y,
    )
    this.pointerDownPos = null
    this.renderer.domElement.style.cursor =
      this.hoveredAgentId || this.hoveredMcpId ? 'pointer' : 'grab'
    if (dist > 6) return

    const picked = this.pickTargetAt(event)
    if (picked.shelfId) {
      this.onSelectShelf?.(picked.shelfId)
    } else if (picked.mcpId) {
      this.onSelectMcp?.(picked.mcpId)
    } else if (picked.agentId) {
      this.onSelectAgent?.(picked.agentId)
    } else {
      this.onSelectAgent?.(null)
      this.onSelectMcp?.(null)
    }
  }

  private handlePointerMove = (event: PointerEvent): void => {
    const now = performance.now()
    if (now - this.lastPointerMoveAt < 40) return
    this.lastPointerMoveAt = now

    const picked = this.pickTargetAt(event)
    if (picked.agentId !== this.hoveredAgentId) {
      this.hoveredAgentId = picked.agentId
      this.onHoverAgent?.(picked.agentId)
    }
    if (picked.mcpId !== this.hoveredMcpId) {
      this.hoveredMcpId = picked.mcpId
      this.onHoverMcp?.(picked.mcpId)
    }
    this.renderer.domElement.style.cursor = picked.agentId || picked.mcpId || picked.shelfId ? 'pointer' : 'grab'
  }

  private handlePointerLeave = (): void => {
    if (this.hoveredAgentId !== null) {
      this.hoveredAgentId = null
      this.onHoverAgent?.(null)
    }
    if (this.hoveredMcpId !== null) {
      this.hoveredMcpId = null
      this.onHoverMcp?.(null)
    }
    this.renderer.domElement.style.cursor = 'grab'
  }

  private pickTargetAt(event: PointerEvent): PickResult {
    const rect = this.renderer.domElement.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return NOTHING
    this.pointerNdc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const [hit] = this.raycaster.intersectObjects(this.clickableMeshes, false).filter(({ object }) => {
      const { agentId } = object.userData as { agentId?: string }
      // Screens, racks, and shelves belong to the office floor
      return agentId && !this.monitors.some(({ mesh }) => mesh === object) ? this.isOnView(agentId) : this.floor === 0
    })
    if (!hit) return NOTHING
    const shelfId = (hit.object.userData.shelfAgentId as string) ?? null
    if (shelfId) {
      const [wall] = this.raycaster.intersectObjects(this.shelfScreens, true)
      if (wall && wall.distance < hit.distance) return NOTHING
    }
    return {
      shelfId,
      agentId: (hit.object.userData.agentId as string) ?? null,
      mcpId: (hit.object.userData.mcpId as string) ?? null,
    }
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight
    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.lastProjectedLabels.clear()
  }

  private addFloorZone(
    name: string,
    w: number,
    d: number,
    x: number,
    z: number,
    y: number,
    material: THREE.Material,
  ): void {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material)
    mesh.name = name
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    this.scene.add(mesh)
  }

  private buildCorporateOffice(): void {
    // Building envelope: 33m x 23m footprint (loft interior), plinth & base floor
    const BUILD_W = 33
    const BUILD_D = 23
    const plinth = makeRoundedMesh(BUILD_W + 0.6, 0.3, BUILD_D + 0.6, this.mats.charcoal, 0.04, false, true, 'office_plinth')
    plinth.position.set(0, -0.16, 0)
    this.scene.add(plinth)

    // Base concrete floor (entire footprint)
    this.addFloorZone(
      'base_concrete_floor',
      BUILD_W,
      BUILD_D,
      0, 0, 0,
      new THREE.MeshStandardMaterial({ map: concreteFloorTexture([17, 12]), roughness: 0.46, metalness: 0.03 }),
    )

    // --- FLOOR ZONES (room-specific finishes) ---
    // 1. CEO Room (NW): oak parquet + carpet
    this.addFloorZone('ceo_oak', 7, 6.5, -12.5, -8.25, 0.004, new THREE.MeshStandardMaterial({ map: woodFloorTexture([7, 3]), roughness: 0.52 }))
    this.addFloorZone('ceo_carpet', 4.6, 3.8, CEO_DESK.x, -8.2, 0.005, new THREE.MeshStandardMaterial({ map: rugTexture('#3a5a4f', [4, 3]), roughness: 0.9 }))

    // 2. Meeting Room (North center): oak parquet + carpet
    this.addFloorZone('meeting_oak', 7, 6.5, -5.5, -8.25, 0.004, new THREE.MeshStandardMaterial({ map: woodFloorTexture([7, 3]), roughness: 0.52 }))
    this.addFloorZone('meeting_carpet', 5.8, 4, -5.2, -8.2, 0.005, new THREE.MeshStandardMaterial({ map: rugTexture('#44546a', [4, 5]), roughness: 0.92 }))

    // 3. Library (NE): oak parquet
    this.addFloorZone('library_oak', 7, 6.5, 1.5, -8.25, 0.004, new THREE.MeshStandardMaterial({ map: woodFloorTexture([7, 3]), roughness: 0.52 }))

    // 4. Lift lobby (North center-east): marble with a runner in front of the doors
    const lobbyW = LIFT_LOBBY.maxX - LIFT_LOBBY.minX
    const lobbyD = LIFT_LOBBY.maxZ - LIFT_LOBBY.minZ
    const lobbyX = (LIFT_LOBBY.minX + LIFT_LOBBY.maxX) / 2
    const lobbyZ = (LIFT_LOBBY.minZ + LIFT_LOBBY.maxZ) / 2
    this.addFloorZone('lobby_marble', lobbyW, lobbyD, lobbyX, lobbyZ, 0.005, new THREE.MeshStandardMaterial({ map: marbleFloorTexture([2.4, 1.7]), roughness: 0.24, metalness: 0.03 }))
    this.addFloorZone('lobby_runner', 2.6, 1.9, lobbyX, lobbyZ, 0.007, new THREE.MeshStandardMaterial({ map: rugTexture('#3a5a4f', [3, 2]), roughness: 0.94 }))

    // 5. Server Room (NE corner): raised anti-static tile
    this.addFloorZone('server_floor', 6.5, 6.5, 13.25, -8.25, 0.006, new THREE.MeshStandardMaterial({ map: serverFloorTexture([6, 6]), roughness: 0.34, metalness: 0.16 }))

    this.addFloorZone('library_rug', 3, 3.4, 3.35, -7.35, 0.006, new THREE.MeshStandardMaterial({ map: rugTexture('#7a3b46', [5, 3]), roughness: 0.94 }))

    // 6. Work area: one carpet under the two northern desk blocks, one under the third, clear of the corridor along the rooms
    this.addFloorZone('work_carpet', 13.6, 5.8, -6.5, 1.2, 0.005, new THREE.MeshStandardMaterial({ map: rugTexture('#7d8c93', [14, 6]), roughness: 0.96 }))
    this.addFloorZone('work_carpet_south', 6.7, 5.6, -5, 7.9, 0.005, new THREE.MeshStandardMaterial({ map: rugTexture('#7d8c93', [7, 6]), roughness: 0.96 }))
    // 7. Break area (S): lounge rug, huddle rug, and a sports floor under the table tennis
    this.addFloorZone('lounge_rami', 6.8, 5.6, LOUNGE_X, 7.8, 0.006, new THREE.MeshStandardMaterial({ map: rugTexture('#b59f5f', [6, 5]), roughness: 0.94 }))
    this.addFloorZone('huddle_rug', 3.6, 3.2, HUDDLE_TABLE.x, HUDDLE_TABLE.z, 0.006, new THREE.MeshStandardMaterial({ map: rugTexture('#6f7f86', [4, 3]), roughness: 0.94 }))
    this.addFloorZone('tennis_floor', 5.4, 3.3, TABLE_TENNIS.x, TABLE_TENNIS.z, 0.006, new THREE.MeshStandardMaterial({ color: '#4f7f6c', roughness: 0.8 }))
    // Waiting room: oak floor with a round rug under the coffee table
    const waitW = WAITING_ROOM.maxX - WAITING_ROOM.minX
    const waitD = WAITING_ROOM.maxZ - WAITING_ROOM.minZ
    this.addFloorZone('waiting_oak', waitW, waitD, (WAITING_ROOM.minX + WAITING_ROOM.maxX) / 2, (WAITING_ROOM.minZ + WAITING_ROOM.maxZ) / 2, 0.005, new THREE.MeshStandardMaterial({ map: woodFloorTexture([6, 3]), roughness: 0.5 }))
    const waitRug = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: rugTexture('#c9bfa8', [3, 3]), roughness: 0.96 }),
    )
    waitRug.name = 'waiting_rug'
    waitRug.position.set(WAITING_TABLE.x, 0.007, WAITING_TABLE.z)
    waitRug.receiveShadow = true
    this.scene.add(waitRug)

    // 8. Glass room (SE): marble tiles in the kitchen, herringbone wood in the cafe
    const cafeW = CAFE_ROOM.maxX - CAFE_ROOM.minX
    const cafeX = (CAFE_ROOM.minX + CAFE_ROOM.maxX) / 2
    const floorSplit = 3.9
    this.addFloorZone('kitchen_marble', cafeW, floorSplit - CAFE_ROOM.minZ, cafeX, (CAFE_ROOM.minZ + floorSplit) / 2, 0.006, new THREE.MeshStandardMaterial({ map: marbleFloorTexture([4, 2.4]), roughness: 0.22, metalness: 0.03 }))
    this.addFloorZone('cafe_herringbone', cafeW, CAFE_ROOM.maxZ - floorSplit, cafeX, (CAFE_ROOM.maxZ + floorSplit) / 2, 0.006, new THREE.MeshStandardMaterial({ map: herringboneFloorTexture([4, 3.6]), roughness: 0.46 }))

    // --- WALLS, GLASS, AND PILLARS ---
    // Built from the same segments that drive agent collision, so walls and doors always agree
    for (const seg of ARCHITECTURAL_SEGMENTS) {
      if (seg.kind === 'glass' || LIFT_WALLS.includes(seg.id)) continue
      const wall = buildWall(seg.from, seg.to, WALL_HEIGHT, this.wallMat, this.wallCapMat, seg.thickness ?? 0.15, seg.id)
      this.scene.add(wall)
      this.shelfScreens.push(wall)
    }
    const cafe = createCafeMaterials(this.ceilingLedMat)
    const glazed = ARCHITECTURAL_SEGMENTS.filter((seg) => seg.kind === 'glass')
    this.scene.add(
      buildWindowWalls(this.mats, cafe, glazed.filter((seg) => isWindowWall(seg.id))),
      buildCafeGlazing(this.mats, cafe, glazed.filter((seg) => !isWindowWall(seg.id))),
      buildPillars(this.mats),
      buildWallDecor(this.mats, this.ceilingLedMat),
    )

    // --- FURNITURE & PROPS ---

    // 1. CEO ROOM (NW: -16..-9, -11..-5)
    const leadRoute = AGENT_ROOM_ROUTES['00-orchestrator']!
    this.addFurnished(buildCeoSuite(this.mats, { ...leadRoute.chair, rotationY: leadRoute.seatFacing }))

    // 2. MEETING ROOM (North center: -9..-2, -11..-5)
    this.addFurnished(buildMeetingSet(this.mats))

    // Wood slat TV wall on west wall
    const mtgTvWall = buildWoodSlatWallWithTv(this.mats)
    mtgTvWall.position.set(-8.9, 0, -8.2) // screen already faces east
    this.scene.add(mtgTvWall)

    // 3. LIBRARY (NE: -2..5, -11..-5)
    const library = buildLibrary(this.mats)
    this.addFurnished(library)
    this.clickableMeshes.push(...library.hitboxes)

    // 4. LIFT (North center-east): two cabs that run between the floors, the shaft, and the lobby
    this.lift = new LiftView(this.mats, cafe, this.ceilingLedMat, this.wallMat, this.wallCapMat)
    this.upperStorey = new UpperStorey(this.mats, cafe, this.ceilingLedMat, this.wallMat, this.wallCapMat, this.locale)
    this.upperStorey.group.add(this.lift.upper)
    this.scene.add(this.lift.group, this.upperStorey.group)

    // 5. SERVER ROOM (NE corner: 10..16, -11..-5)
    // One rack per MCP server, at the same position used for agent collision
    const ledStrips: THREE.Group[] = []
    for (const server of MCP_SERVERS) {
      const status = this.mcpStatuses[server.id] ?? server.initialStatus
      const rack = buildMcpServerRack(this.mats, server.id, server.name, status)
      rack.group.position.set(server.position.x, 0, server.position.z)
      rack.group.rotation.y = server.rotationY
      this.scene.add(rack.group)
      this.mcpRacks.set(server.id, rack)
      this.clickableMeshes.push(rack.hitbox)

      const led = buildLEDStrip(this.mats, 2.1, 9)
      rack.group.add(led)
      ledStrips.push(led)
    }
    // Store for animation
    this.lampsGroup.userData.serverLedStrips = ledStrips

    // Server room extras (cable tray, badge reader)
    this.scene.add(buildServerRoomExtras(this.mats))

    // 6. OPEN PLAN: two blocks of six desks (three in front, three behind)
    const chairs: Placement[] = []
    for (const spec of DESK_BLOCKS) {
      const block = buildDeskBlock(this.mats, spec)
      block.group.position.set(spec.x, 0, spec.z)
      this.scene.add(block.group)
      for (const [agentId, screen] of block.screens) {
        this.statusScreens.set(agentId, screen)
        const route = AGENT_ROOM_ROUTES[agentId]!
        chairs.push({ ...route.chair, rotationY: route.seatFacing })
      }
    }
    this.addFurnished(buildTaskChairs(this.mats, chairs, 'desk_chairs'))
    this.addFurnished(buildHuddleArea(this.mats))
    this.scene.add(buildWindowBenches(this.mats, WINDOW_BENCHES))

    // 7. LOUNGE (SW: -16..-7, 5..11)
    this.scene.add(buildLounge(this.mats))
    this.scene.add(buildWaitingRoom(this.mats))
    this.scene.add(buildFixtures(this.mats))
    const security = buildSecurityPost(this.mats)
    this.addFurnished(security)
    this.guardMug = security.mug

    // 8. CAFE & KITCHEN in the glass room (SE: 8..16, -1..11)
    const seating = buildCafeSeating(this.mats, cafe)
    this.scene.add(buildKitchen(this.mats, cafe), buildCafeBarIsland(this.mats, cafe), seating.group)
    this.seatSets.push(...seating.seats)

    // Plants throughout the office
    this.scene.add(buildPlants(this.mats, OFFICE_PLANTS, 'office_plants'))

    // --- CEILING LIGHTS (Architectural linear LED bars in housings) ---
    const linearLights: [number, number, number, number][] = [
      [-12.5, -8, 3.5, 0.2],   // CEO Room
      [-5.5, -8, 3.5, 0.2],    // Meeting Room
      [7.6, -6.7, 2.5, 0.2],   // Lift lobby
      ...DESK_BLOCKS.flatMap(({ x, z }): [number, number, number, number][] => [
        [x, z - 0.7, 4.4, 0.14],
        [x, z + 0.7, 4.4, 0.14],
      ]),
      [LOUNGE_X, 7.6, 3.2, 0.2],
      [HUDDLE_TABLE.x, HUDDLE_TABLE.z, 1.8, 0.16],
      [TABLE_TENNIS.x, TABLE_TENNIS.z, 2.6, 0.2],
      [5.3, 1.6, 3, 0.16],     // Waiting room
      [12.2, 0.6, 5.5, 0.16],  // Kitchen
    ]
    const housingGeo = new THREE.BoxGeometry(1, 0.085, 1)
    const housingMat = new THREE.MeshStandardMaterial({ color: '#c3cad2', roughness: 0.4, metalness: 0.5 })
    const housingInst = new THREE.InstancedMesh(housingGeo, housingMat, linearLights.length)
    housingInst.name = 'ceiling_led_housings_instanced'
    const ledGeo = new THREE.BoxGeometry(1, 0.05, 1)
    const ledInst = new THREE.InstancedMesh(ledGeo, this.ceilingLedMat, linearLights.length)
    ledInst.name = 'ceiling_led_bars_instanced'
    const ledDummy = new THREE.Object3D()
    linearLights.forEach(([lx, lz, w, d], idx) => {
      ledDummy.position.set(lx, 3.14, lz)
      ledDummy.scale.set(w + 0.06, 1, d + 0.05)
      ledDummy.updateMatrix()
      housingInst.setMatrixAt(idx, ledDummy.matrix)

      ledDummy.position.set(lx, 3.08, lz)
      ledDummy.scale.set(w - 0.08, 1, d - 0.06)
      ledDummy.updateMatrix()
      ledInst.setMatrixAt(idx, ledDummy.matrix)
    })
    housingInst.instanceMatrix.needsUpdate = true
    ledInst.instanceMatrix.needsUpdate = true
    this.lampsGroup.add(housingInst)
    this.lampsGroup.add(ledInst)

    // Evening fill lights
    for (const [px, py, pz] of FILL_LIGHTS) {
      const point = new THREE.PointLight('#fff0d6', 1.0, 36, 1.35)
      point.position.set(px, py, pz)
      if (px > 10) {
        // Warm light that stays inside the glass room
        point.color.set('#ffc98a')
        point.distance = 13
      }
      this.scene.add(point)
      this.eveningFillLights.push(point)
    }

    // --- SHARED WALL PROPS ---
    this.scene.add(buildWallProps(this.mats))
  }

  private addFurnished({ group, seats }: Furnished): void {
    this.scene.add(group)
    this.seatSets.push(seats)
  }

  private buildAgentDeskAndCharacter(
    agent: Agent,
    slotIndex: number,
  ): void {
    this.agentsById.set(agent.id, agent)

    if (agent.id === '00-orchestrator') {
      const lead = buildLeadWorkstation(this.mats, 0.78)
      lead.group.position.set(CEO_DESK.x, 0, CEO_DESK.z)
      // The screen faces the lead, who sits north of the desk
      lead.group.rotation.y = Math.PI
      this.scene.add(lead.group)
      this.statusScreens.set(agent.id, lead.screen)
    }

    // The one monitor on every desk shows its owner's live status
    const screen = this.statusScreens.get(agent.id)
    if (screen) {
      const screenMat = screen.material as THREE.MeshStandardMaterial
      screenMat.map = this.getSharedMonitorTexture('off', this.locale)
      screenMat.emissiveMap = screenMat.map
      screen.userData.agentId = agent.id
      this.monitors.push({ agentId: agent.id, mesh: screen, screenMat, lastKey: `off:${this.locale}` })
      this.clickableMeshes.push(screen)
    }

    // Spawn character at its assigned chair (from navigation system)
    const initialNav = this.navigation.getAgent(agent.id)!
    const character = new AgentCharacter(
      agent.id,
      initialNav.x,
      initialNav.z,
      initialNav.facing,
      slotIndex,
      agent.teamId,
    )
    this.scene.add(character.group)
    this.clickableMeshes.push(character.hitbox)
    this.characters.set(agent.id, { agent, character, status: 'off' })
  }
}
