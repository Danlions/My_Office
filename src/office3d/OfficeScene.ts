import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { MCP_SERVERS } from '../data/mcpServers'
import {
  AGENT_ROOM_ROUTES,
  ARCHITECTURAL_SEGMENTS,
  CEO_DESK,
  MEETING_SEATS,
  MEETING_TABLE,
  WORKBENCHES,
} from '../data/officeLayout'
import { OFFICE_ROOMS, type RoomId } from '../data/rooms'
import type { SupportedLocale } from '../domain/statusPresentation'
import type { Agent, AgentState, AgentStatus, McpHealthStatus } from '../domain/types'
import { AgentCharacter, disposeCharacterSharedResources } from './agentCharacter'
import { AgentNavigationSystem } from './agentNavigation'
import { createMonitorCanvas, drawMonitor } from './monitorTexture'
import { resolveTimeMode, type OfficeTheme, type TimeMode } from './timeMode'
import {
  buildArchiveWarehouseRacks,
  buildAuditorium,
  buildBarStool,
  buildBeanbagLounge,
  buildBookshelf,
  buildBriefingCorner,
  buildCafeBar,
  buildCafeIsland,
  buildCorporateReception,
  buildCredenza,
  buildElevatorBank,
  buildExecutiveDesk,
  buildFridge,
  buildGalonDispenser,
  buildGlassPartition,
  buildInstancedChairs,
  buildLargeMeetingTable,
  buildLEDStrip,
  buildLoftGlassRailing,
  buildLoftWindowWall,
  buildMcpServerRack,
  buildMcpTelemetryBoard,
  buildOfficeChair,
  buildPantryCounter,
  buildPantryIsland,
  buildPlant,
  buildPrinterStation,
  buildReadingTable,
  buildResearchPinboard,
  buildServerRoomExtras,
  buildSideTable,
  buildCoffeeTable,
  buildStudioKeyLight,
  buildTimelineSideMonitor,
  buildWall,
  buildWallProps,
  buildWoodSlatWallWithTv,
  buildWorkBench,
  createOfficeMaterials,
  disposeRoundedGeometryCache,
  makeRoundedMesh,
  type ChairPlacement,
  type McpRackHandle,
  type PaletteMaterials,
  type WorkBenchStation,
} from './props'
import {
  concreteFloorTexture,
  disposeCachedTextures,
  marbleFloorTexture,
  pantryTileTexture,
  rugTexture,
  serverFloorTexture,
  woodFloorTexture,
} from './textures'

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
}

const OVERVIEW_PRESET = OFFICE_ROOMS[0]!
const INITIAL_CAMERA_POS = new THREE.Vector3(...OVERVIEW_PRESET.cameraPos)
const INITIAL_CAMERA_TARGET = new THREE.Vector3(...OVERVIEW_PRESET.cameraTarget)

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
  private readonly workStations = new Map<string, WorkBenchStation>()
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
  private readonly onProjectLabel?: (agentId: string, pos: ProjectedAgentLabel) => void

  private readonly mats: PaletteMaterials
  private readonly wallMat: THREE.MeshStandardMaterial
  private readonly wallCapMat: THREE.MeshStandardMaterial
  private readonly windowGlassMat: THREE.MeshStandardMaterial
  private readonly ceilingLedMat: THREE.MeshStandardMaterial
  private readonly hemiLight: THREE.HemisphereLight
  private readonly sunLight: THREE.DirectionalLight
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
    this.theme = options.theme ?? 'day'
    this.locale = options.locale ?? 'id'
    this.wallpaperMode = options.wallpaperMode ?? false
    this.hideLights = options.hideLights ?? false
    this.hideNames = options.hideNames ?? false
    this.mcpStatuses = options.mcpStatuses ? { ...options.mcpStatuses } : {}

    this.navigation = new AgentNavigationSystem(options.agents.map((a) => a.id))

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
    this.container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.lampsGroup.name = 'office_lamps_group'
    this.scene.add(this.lampsGroup)

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.2, 190)
    this.camera.position.copy(INITIAL_CAMERA_POS)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.target.copy(INITIAL_CAMERA_TARGET)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.screenSpacePanning = false
    this.controls.minDistance = 6.5
    this.controls.maxDistance = 60
    this.controls.minPolarAngle = 0.24
    this.controls.maxPolarAngle = 1.28
    this.controls.update()
    this.controls.saveState()
    this.controls.addEventListener('start', this.handleControlsStart)

    this.mats = createOfficeMaterials()
    this.wallMat = new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.84 })
    this.wallCapMat = new THREE.MeshStandardMaterial({ color: '#c4c9cf', roughness: 0.68 })
    this.windowGlassMat = new THREE.MeshStandardMaterial({
      color: '#a9d0e0',
      emissive: '#5d98b0',
      emissiveIntensity: 0.22,
      roughness: 0.12,
    })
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
    this.scene.add(this.sunLight)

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

    this.buildCorporateOffice()
    options.agents.forEach((agent, index) => {
      this.buildAgentDeskAndCharacter(agent, index)
    })
    this.applyTheme(this.theme)
    this.applyHideLightsState()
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
        this.camera.position.y = 22.8 + Math.sin(elapsed * 0.22) * 0.5
        this.controls.target.copy(INITIAL_CAMERA_TARGET)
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
      this.clampControlsTarget()

      // Step strict multi-agent anti-collision navigation and sync 3D characters
      this.navigation.step(delta, reducedMotion)
      for (const [agentId, handle] of this.characters.entries()) {
        const navState = this.navigation.getAgent(agentId)
        if (navState) {
          handle.character.syncFromNav(navState, elapsed, reducedMotion)
        }
      }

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
  }

  setLocale(locale: SupportedLocale): void {
    if (this.locale === locale) return
    this.locale = locale
    this.redrawMonitors()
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
    }
  }

  flyToRoom(roomId: RoomId): void {
    const preset = OFFICE_ROOMS.find((room) => room.id === roomId) ?? OVERVIEW_PRESET
    this.cameraFlight = {
      pos: new THREE.Vector3(...preset.cameraPos),
      target: new THREE.Vector3(...preset.cameraTarget),
    }
  }

  resetView(): void {
    this.cameraFlight = null
    this.controls.enableDamping = false
    this.controls.reset()
    this.camera.position.copy(INITIAL_CAMERA_POS)
    this.controls.target.copy(INITIAL_CAMERA_TARGET)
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
    disposeCharacterSharedResources()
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
    for (const light of this.eveningFillLights) {
      if (this.hideLights) {
        light.intensity = 0
      } else {
        light.intensity = this.theme === 'evening' ? 14.0 : this.theme === 'sunset' ? 6.5 : 1.0
      }
    }
  }

  private syncSelectionRings(elapsed: number, reducedMotion: boolean): void {
    const pulse = reducedMotion ? 1 : 1 + Math.sin(elapsed * 4.5) * 0.05

    if (this.selectedAgentId) {
      const nav = this.navigation.getAgent(this.selectedAgentId)
      if (nav) {
        this.highlight.position.set(nav.x, 0.032, nav.z)
        this.highlight.scale.setScalar(pulse)
        this.highlight.visible = true
      }
    } else if (this.selectedMcpId) {
      const rack = this.mcpRacks.get(this.selectedMcpId)
      if (rack) {
        this.highlight.position.set(rack.group.position.x, 0.032, rack.group.position.z)
        this.highlight.scale.setScalar(pulse * 1.12)
        this.highlight.visible = true
      }
    } else {
      this.highlight.visible = false
    }

    if (this.hoveredAgentId && this.hoveredAgentId !== this.selectedAgentId) {
      const nav = this.navigation.getAgent(this.hoveredAgentId)
      if (nav) {
        this.hoverRing.position.set(nav.x, 0.028, nav.z)
        this.hoverRing.scale.setScalar(1)
        this.hoverRing.visible = true
      }
    } else if (this.hoveredMcpId && this.hoveredMcpId !== this.selectedMcpId) {
      const rack = this.mcpRacks.get(this.hoveredMcpId)
      if (rack) {
        this.hoverRing.position.set(rack.group.position.x, 0.028, rack.group.position.z)
        this.hoverRing.scale.setScalar(1.12)
        this.hoverRing.visible = true
      }
    } else {
      this.hoverRing.visible = false
    }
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
      this.windowGlassMat.color.set('#1f3448')
      this.windowGlassMat.emissive.set('#1a334d')
      this.windowGlassMat.emissiveIntensity = 0.62
      this.ceilingLedMat.emissiveIntensity = 1.85
      this.hemiLight.color.set('#8db4dc')
      this.hemiLight.groundColor.set('#2c241d')
      this.hemiLight.intensity = 0.82
      this.sunLight.position.set(18, 28, -14)
      this.sunLight.color.set('#9ab8df')
      this.sunLight.intensity = 0.85
    } else if (theme === 'sunset') {
      this.scene.background = new THREE.Color('#3b232d')
      this.scene.fog = new THREE.Fog('#3b232d', 56, 124)
      this.wallMat.color.set('#e5d5c6')
      this.wallCapMat.color.set('#b49582')
      this.windowGlassMat.color.set('#d98a5f')
      this.windowGlassMat.emissive.set('#c25d36')
      this.windowGlassMat.emissiveIntensity = 0.45
      this.ceilingLedMat.emissiveIntensity = 1.15
      this.hemiLight.color.set('#ffd5b0')
      this.hemiLight.groundColor.set('#4a3126')
      this.hemiLight.intensity = 1.02
      this.sunLight.position.set(-28, 11, 16)
      this.sunLight.color.set('#ff9d5c')
      this.sunLight.intensity = 2.05
    } else {
      this.scene.background = new THREE.Color('#e3e6e9')
      this.scene.fog = new THREE.Fog('#e3e6e9', 64, 134)
      this.wallMat.color.set('#eceae4')
      this.wallCapMat.color.set('#c4c9cf')
      this.windowGlassMat.color.set('#a9d0e0')
      this.windowGlassMat.emissive.set('#5d98b0')
      this.windowGlassMat.emissiveIntensity = 0.22
      this.ceilingLedMat.emissiveIntensity = 0.55
      this.hemiLight.color.set('#f8fafc')
      this.hemiLight.groundColor.set('#745e49')
      this.hemiLight.intensity = 1.24
      this.sunLight.position.set(22, 28, 18)
      this.sunLight.color.set('#fff8ed')
      this.sunLight.intensity = 2.1
    }
  }

  private clampControlsTarget(): void {
    this.controls.target.x = Math.min(20.5, Math.max(-20.5, this.controls.target.x))
    this.controls.target.z = Math.min(13.0, Math.max(-13.0, this.controls.target.z))
    this.controls.target.y = Math.min(3.2, Math.max(0.2, this.controls.target.y))
  }

  private projectLabels(): void {
    if (!this.onProjectLabel) return
    const width = this.renderer.domElement.clientWidth || this.container.clientWidth
    const height = this.renderer.domElement.clientHeight || this.container.clientHeight
    if (width === 0 || height === 0) return

    const placements: { agentId: string; x: number; y: number; visible: boolean }[] = []
    for (const [agentId, handle] of this.characters.entries()) {
      handle.character.getAnchorWorldPosition(this.projectedVec)
      this.projectedVec.project(this.camera)
      const visible =
        this.projectedVec.z < 1 &&
        Math.abs(this.projectedVec.x) <= 0.96 &&
        Math.abs(this.projectedVec.y) <= 0.96
      placements.push({
        agentId,
        x: ((this.projectedVec.x + 1) / 2) * width,
        y: ((1 - this.projectedVec.y) / 2) * height,
        visible,
      })
    }

    // Map-style label collision: keep the topmost label of a cluster and hide the
    // ones that would overlap it, instead of piling 13 name tags on top of each other.
    const LABEL_W = 92
    const LABEL_H = 24
    const placed: { x: number; y: number }[] = []
    for (const item of placements.filter((p) => p.visible).sort((a, b) => a.y - b.y)) {
      const overlaps = placed.some(
        (other) => Math.abs(other.x - item.x) < LABEL_W && Math.abs(other.y - item.y) < LABEL_H,
      )
      if (overlaps) {
        item.visible = false
      } else {
        placed.push({ x: item.x, y: item.y })
      }
    }

    for (const { agentId, x, y, visible } of placements) {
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
    if (picked.mcpId) {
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
    this.renderer.domElement.style.cursor = picked.agentId || picked.mcpId ? 'pointer' : 'grab'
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
    if (rect.width === 0 || rect.height === 0) return { agentId: null, mcpId: null }
    this.pointerNdc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const hits = this.raycaster.intersectObjects(this.clickableMeshes, false)
    const hit = hits[0]
    if (!hit) return { agentId: null, mcpId: null }
    return {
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

    // --- PERIMETER ARCHITECTURE ---
    // North wall: steel-grid loft windows (6 bays)
    this.scene.add(buildLoftWindowWall([-BUILD_W/2, -BUILD_D/2], [BUILD_W/2, -BUILD_D/2], 4.2, this.mats, this.windowGlassMat, 6))
    // West wall: steel-grid loft windows (4 bays)
    this.scene.add(buildLoftWindowWall([-BUILD_W/2, -BUILD_D/2], [-BUILD_W/2, BUILD_D/2], 4.2, this.mats, this.windowGlassMat, 4))
    // South edge: glass railing with oak curb
    this.scene.add(buildLoftGlassRailing([-BUILD_W/2, BUILD_D/2], [BUILD_W/2, BUILD_D/2], this.mats))
    // East edge: glass railing with oak curb
    this.scene.add(buildLoftGlassRailing([BUILD_W/2, -BUILD_D/2], [BUILD_W/2, BUILD_D/2], this.mats))
    // Corner columns
    const corners: [number, number][] = [[-BUILD_W/2, -BUILD_D/2], [BUILD_W/2, -BUILD_D/2], [-BUILD_W/2, BUILD_D/2], [BUILD_W/2, BUILD_D/2]]
    for (const [cx, cz] of corners) {
      const col = makeRoundedMesh(0.5, 4.2, 0.5, this.mats.steelGrey, 0.02, true, true)
      col.position.set(cx, 2.1, cz)
      this.scene.add(col)
    }

    // --- FLOOR ZONES (room-specific finishes) ---
    // 1. CEO Room (NW): oak parquet + carpet
    this.addFloorZone('ceo_oak', 7, 6.5, -12.5, -8.25, 0.004, new THREE.MeshStandardMaterial({ map: woodFloorTexture([7, 3]), roughness: 0.52 }))
    this.addFloorZone('ceo_carpet', 4.4, 3.4, -13, -7.8, 0.005, new THREE.MeshStandardMaterial({ map: rugTexture('#3a5a4f', [4, 3]), roughness: 0.9 }))

    // 2. Meeting Room (North center): oak parquet + carpet
    this.addFloorZone('meeting_oak', 7, 6.5, -5.5, -8.25, 0.004, new THREE.MeshStandardMaterial({ map: woodFloorTexture([7, 3]), roughness: 0.52 }))
    this.addFloorZone('meeting_carpet', 5.8, 4, -5.2, -8.2, 0.005, new THREE.MeshStandardMaterial({ map: rugTexture('#44546a', [4, 5]), roughness: 0.92 }))

    // 3. Library (NE): oak parquet
    this.addFloorZone('library_oak', 7, 6.5, 1.5, -8.25, 0.004, new THREE.MeshStandardMaterial({ map: woodFloorTexture([7, 3]), roughness: 0.52 }))

    // 4. Elevator lobby (North center-east): concrete
    // (base concrete already covers)

    // 5. Server Room (NE corner): raised anti-static tile
    this.addFloorZone('server_floor', 6, 6.5, 13, -8.25, 0.006, new THREE.MeshStandardMaterial({ map: serverFloorTexture([6, 6]), roughness: 0.34, metalness: 0.16 }))

    // 6. Work Benches (Central): concrete (base)
    // 7. Lounge (SW): rami woven rug
    this.addFloorZone('lounge_rami', 6.4, 5.6, -11.5, 7.2, 0.006, new THREE.MeshStandardMaterial({ map: rugTexture('#b59f5f', [6, 5]), roughness: 0.94 }))

    // 8. Cafe/Kitchen (SE): concrete + tile at bar
    this.addFloorZone('cafe_tile', 5.3, 0.9, 12, 1, 0.004, new THREE.MeshStandardMaterial({ map: pantryTileTexture([5, 1]), roughness: 0.36 }))

    // --- INTERIOR PARTITIONS ---
    // Built from the same segments that drive agent collision, so walls and doors always agree
    for (const seg of ARCHITECTURAL_SEGMENTS) {
      if (seg.id.startsWith('outer_')) continue
      this.scene.add(
        seg.kind === 'glass'
          ? buildGlassPartition(seg.from, seg.to, seg.height, this.mats, seg.panels ?? 3, seg.id)
          : buildWall(seg.from, seg.to, seg.height, this.wallMat, this.wallCapMat, seg.thickness ?? 0.15, seg.id),
      )
    }

    // Cafe bar front: wood slat screen on west side of bar
    // (handled in buildCafeBar)

    // --- FURNITURE & PROPS ---

    // 1. CEO ROOM (NW: -16..-9, -11..-5)
    // Executive desk facing glass front
    const execDesk = buildExecutiveDesk(this.mats)
    execDesk.position.set(CEO_DESK.x, 0, CEO_DESK.z)
    execDesk.rotation.y = Math.PI // facing south toward glass
    this.scene.add(execDesk)

    const orchestratorSeat = AGENT_ROOM_ROUTES['00-orchestrator']!.chair
    const execChair = buildOfficeChair(this.mats, this.mats.leatherDark, 0, false)
    execChair.position.set(orchestratorSeat.x, 0, orchestratorSeat.z)
    this.scene.add(execChair)

    // Credenza behind desk
    const credenza = buildCredenza(this.mats)
    credenza.position.set(-13, 0, -7.5)
    this.scene.add(credenza)

    // Bookshelf on east wall
    const ceoShelf = buildBookshelf(this.mats, Math.PI / 2)
    ceoShelf.position.set(-9.3, 0, -8)
    this.scene.add(ceoShelf)

    // 2 guest chairs in front of desk
    const guestChair1 = buildOfficeChair(this.mats, this.mats.leatherDark, 0, false)
    guestChair1.position.set(-14.2, 0, -10.1)
    guestChair1.rotation.y = 0
    this.scene.add(guestChair1)
    const guestChair2 = buildOfficeChair(this.mats, this.mats.leatherDark, 0, false)
    guestChair2.position.set(-11.8, 0, -10.1)
    guestChair2.rotation.y = 0
    this.scene.add(guestChair2)

    // Side table with plant
    const sideTable1 = buildSideTable(this.mats)
    sideTable1.position.set(-15.2, 0, -6.5)
    this.scene.add(sideTable1)

    // Plants
    const plant1 = buildPlant(this.mats, 1.1)
    plant1.position.set(-15.3, 0, -10.2)
    this.scene.add(plant1)
    const plant2 = buildPlant(this.mats, 0.9)
    plant2.position.set(-9.8, 0, -5.7)
    this.scene.add(plant2)

    // 2. MEETING ROOM (North center: -9..-2, -11..-5)
    // Large meeting table (6 each side = 12 seats)
    const mtgTable = buildLargeMeetingTable(this.mats)
    mtgTable.position.set(MEETING_TABLE.x, 0, MEETING_TABLE.z)
    this.scene.add(mtgTable)

    // Wood slat TV wall on west wall
    const mtgTvWall = buildWoodSlatWallWithTv(this.mats)
    mtgTvWall.position.set(-8.9, 0, -8.2) // screen already faces east
    this.scene.add(mtgTvWall)

    // 12 conference chairs - instanced (chair backrests sit opposite to the seated heading)
    this.scene.add(
      buildInstancedChairs(
        this.mats,
        this.mats.creamFabric,
        MEETING_SEATS.map(({ x, z, facing }) => ({ x, z, rotationY: facing + Math.PI })),
        'meeting_chairs_instanced',
      ),
    )

    // Plants
    const mtgPlant = buildPlant(this.mats, 1.0)
    mtgPlant.position.set(-2.6, 0, -10.3)
    this.scene.add(mtgPlant)

    // 3. LIBRARY (NE: -2..5, -11..-5)
    // Double bookshelves on east wall
    const libShelf1 = buildBookshelf(this.mats, -Math.PI / 2)
    libShelf1.position.set(3.2, 0, -8)
    this.scene.add(libShelf1)
    const libShelf2 = buildBookshelf(this.mats, -Math.PI / 2)
    libShelf2.position.set(3.2, 0, -6.4)
    this.scene.add(libShelf2)

    // Two reading tables with chairs
    const readingTable1 = buildReadingTable(this.mats, 2, true)
    readingTable1.position.set(-0.7, 0, -8.7)
    readingTable1.rotation.y = Math.PI / 2
    this.scene.add(readingTable1)
    const readingTable2 = buildReadingTable(this.mats, 2, true)
    readingTable2.position.set(1.5, 0, -8.7)
    readingTable2.rotation.y = -Math.PI / 2
    this.scene.add(readingTable2)

    // Reading chairs (4 total) - instanced
    const readingChairs: ChairPlacement[] = [-0.7, 1.5].flatMap((x) => [
      { x: x - 0.75, z: -8.7, rotationY: -Math.PI / 2 },
      { x: x + 0.75, z: -8.7, rotationY: Math.PI / 2 },
    ])
    this.scene.add(buildInstancedChairs(this.mats, this.mats.creamFabric, readingChairs, 'reading_chairs_instanced'))

    // Small side table
    const libSide = buildSideTable(this.mats)
    libSide.position.set(-0.9, 0, -6.3)
    this.scene.add(libSide)

    // Plant
    const libPlant = buildPlant(this.mats, 1.0)
    libPlant.position.set(4.3, 0, -5.7)
    this.scene.add(libPlant)

    // 4. ELEVATOR (North center-east: 5.2..9.8, -11..-8.4)
    const elevator = buildElevatorBank(this.mats)
    elevator.position.set(7.5, 0, -8.2) // doors on the shaft's south face
    this.scene.add(elevator)

    // 5. SERVER ROOM (NE corner: 10..16, -11..-5)
    // One rack per MCP server, at the same position used for agent collision
    const ledStrips: THREE.Group[] = []
    for (const server of MCP_SERVERS) {
      const status = this.mcpStatuses[server.id] ?? server.initialStatus
      const rack = buildMcpServerRack(this.mats, server.id, status)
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

    // Server room extras (cable tray, AC, badge reader, extinguisher)
    this.scene.add(buildServerRoomExtras(this.mats))

    // 6. WORK BENCHES (Central open plan: two benches × 6 stations)
    const benchChairs: ChairPlacement[] = []
    for (const spec of WORKBENCHES) {
      const bench = buildWorkBench(this.mats, spec.agentIds.length, spec.facingNorth)
      bench.group.position.set(spec.x, 0, spec.z)
      this.scene.add(bench.group)
      spec.agentIds.forEach((agentId, index) => {
        this.workStations.set(agentId, bench.stations[index]!)
        const route = AGENT_ROOM_ROUTES[agentId]!
        benchChairs.push({ x: route.chair.x, z: route.chair.z, rotationY: route.seatFacing + Math.PI })
      })
    }
    this.scene.add(buildInstancedChairs(this.mats, this.mats.chairFabric, benchChairs, 'bench_chairs_instanced'))

    // 7. LOUNGE (SW: -16..-7, 5..11)
    const beanbags = buildBeanbagLounge(this.mats)
    beanbags.position.set(-11.5, 0, 7.2)
    this.scene.add(beanbags)

    // Side tables with plants
    const sideTables: [number, number][] = [
      [-12.2, 6.9], [-10.3, 7.1], [-13.2, 9.7], [-9.3, 8.9]
    ]
    for (const [x, z] of sideTables) {
      const st = buildSideTable(this.mats)
      st.position.set(x, 0, z)
      this.scene.add(st)
      // Small plant on some
      if (Math.random() > 0.5) {
        const p = buildPlant(this.mats, 0.6)
        p.position.set(x + 0.1, 0, z + 0.1)
        this.scene.add(p)
      }
    }

    // Coffee table with succulents
    const coffeeTable = buildCoffeeTable(this.mats)
    coffeeTable.position.set(-11.5, 0, 3.6)
    this.scene.add(coffeeTable)

    // Floor plants in lounge corners
    const loungePlants: [number, number][] = [
      [-15.3, 3.6], [-15.3, 10.2], [-8, 10.2]
    ]
    for (const [x, z] of loungePlants) {
      const p = buildPlant(this.mats, 1.0)
      p.position.set(x, 0, z)
      this.scene.add(p)
    }

    // 8. CAFE / KITCHEN (SE: 7..15, 0..11)
    // L-Bar (horizontal along z=0 from x=9.6 to 14.4, vertical along x=14.8 from z=0.3 to 4.3)
    const cafeBar = buildCafeBar(this.mats)
    cafeBar.position.set(12, 0, 0) // center of horizontal bar
    cafeBar.rotation.y = 0
    this.scene.add(cafeBar)

    // Vertical bar segment (separate group for the L-shape)
    const cafeBarV = buildCafeBar(this.mats)
    cafeBarV.position.set(14.8, 0, 2.3)
    cafeBarV.rotation.y = -Math.PI / 2
    this.scene.add(cafeBarV)

    // Cafe Island with sink
    const cafeIsland = buildCafeIsland(this.mats)
    cafeIsland.position.set(11, 0, 7.6)
    this.scene.add(cafeIsland)

    // Bar stools (horizontal bar: 4, vertical bar: 3, island: 2)
    const stoolOffsets: ChairPlacement[] = [
      { x: 9.6, z: -0.9, rotationY: -Math.PI/2 },
      { x: 11.4, z: -0.9, rotationY: -Math.PI/2 },
      { x: 13.4, z: -0.9, rotationY: -Math.PI/2 },
      { x: 14.4, z: -0.9, rotationY: -Math.PI/2 }, // horizontal
      { x: 14.8, z: 1.4, rotationY: 0 },
      { x: 14.8, z: 2.4, rotationY: 0 },
      { x: 14.8, z: 3.4, rotationY: 0 }, // vertical
      { x: 10.6, z: 7.6, rotationY: Math.PI },
      { x: 11.4, z: 7.6, rotationY: Math.PI }, // island
    ]
    const stoolsGroup = new THREE.Group()
    for (const { x, z, rotationY } of stoolOffsets) {
      const stool = buildBarStool(this.mats, 0.78)
      stool.position.set(x, 0, z)
      stool.rotation.y = rotationY
      stoolsGroup.add(stool)
    }
    this.scene.add(stoolsGroup)

    // Fridge & coffee machine near vertical bar
    const cafeFridge = buildFridge(this.mats)
    cafeFridge.position.set(13.4, 0, 7.6)
    this.scene.add(cafeFridge)

    // Plants in cafe corners
    const cafePlants: [number, number][] = [[15.2, 10.2], [8, 2.6]]
    for (const [x, z] of cafePlants) {
      const p = buildPlant(this.mats, 1.0)
      p.position.set(x, 0, z)
      this.scene.add(p)
    }

    // --- CEILING LIGHTS (Architectural linear LED bars in housings) ---
    const linearLights: [number, number, number, number][] = [
      [-12.5, -8, 3.5, 0.2],   // CEO Room
      [-5.5, -8, 3.5, 0.2],    // Meeting Room
      [1.5, -8, 3.5, 0.2],     // Library
      [7.5, -9.6, 2.5, 0.2],   // Elevator lobby
      [13.65, -8, 3, 0.2],     // Server Room
      [-1, 1.2, 8, 0.18],      // Work Bench 1
      [-1, 5.8, 8, 0.18],      // Work Bench 2
      [-11.5, 7.2, 3.2, 0.2],  // Lounge
      [12, 1.2, 5.5, 0.2],     // Cafe horizontal
      [14.8, 2.3, 4, 0.2],     // Cafe vertical
      [11, 7.6, 2.4, 0.18],    // Cafe Island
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
    for (const [px, pz] of [[-6, 0], [8, 0]] as const) {
      const point = new THREE.PointLight('#fff0d6', 1.0, 36, 1.35)
      point.position.set(px, 4.4, pz)
      this.scene.add(point)
      this.eveningFillLights.push(point)
    }

    // --- CORNER PLANTS (architectural) ---
    const cornerPlants: [number, number, number][] = [
      [-16.2, -10.5, 1.2],  // NW corner
      [15.5, -10.5, 1.1],   // NE corner
      [-15.5, 10.5, 1.1],   // SW corner
      [15.5, 10.5, 1.0],    // SE corner
    ]
    for (const [px, pz, scale] of cornerPlants) {
      const plant = buildPlant(this.mats, scale)
      plant.position.set(px, 0, pz)
      this.scene.add(plant)
    }

    // --- SHARED WALL PROPS ---
    this.scene.add(buildWallProps(this.mats))
  }

  private buildAgentDeskAndCharacter(
    agent: Agent,
    slotIndex: number,
  ): void {
    this.agentsById.set(agent.id, agent)

    const isLead = agent.id === '00-orchestrator'

    if (isLead) {
      // Orchestrator: Executive desk already built in buildCorporateOffice at (-13, 0, -9.2)
      // Add monitor on the executive desk
      const monitorGroup = new THREE.Group()
      monitorGroup.name = `monitor_${agent.id}`
      monitorGroup.position.set(CEO_DESK.x, 0, CEO_DESK.z)

      const neck = makeRoundedMesh(0.075, 0.34, 0.075, this.mats.charcoal, 0.01, false, false)
      neck.position.set(0, 0.98, -0.22)
      monitorGroup.add(neck)

      const bezelW = 1.56
      const bezelH = 1.12
      const bezel = makeRoundedMesh(bezelW, bezelH, 0.065, this.mats.charcoal, 0.02, false, false)
      bezel.position.set(0, 1.44, -0.2)
      monitorGroup.add(bezel)

      const initialTex = this.getSharedMonitorTexture('off', this.locale)
      const screenMat = new THREE.MeshStandardMaterial({
        map: initialTex,
        emissiveMap: initialTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.16,
        roughness: 0.25,
      })
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(bezelW - 0.1, bezelH - 0.1),
        screenMat,
      )
      screen.position.set(0, 1.44, -0.165)
      screen.userData.agentId = agent.id
      monitorGroup.add(screen)

      // Side monitor
      const sideMon = buildTimelineSideMonitor(this.mats)
      sideMon.position.set(0.92, 0.82, -0.16)
      sideMon.rotation.y = -0.35
      monitorGroup.add(sideMon)

      this.monitors.push({
        agentId: agent.id,
        mesh: screen,
        screenMat,
        lastKey: `off:${this.locale}`,
      })
      this.clickableMeshes.push(screen)

      this.scene.add(monitorGroup)

    } else {
      // Workbench agents: the left monitor of their station shows the live status
      const station = this.workStations.get(agent.id)
      if (station) {
        const initialTex = this.getSharedMonitorTexture('off', this.locale)
        const screenMat = station.statusScreen.material as THREE.MeshStandardMaterial
        screenMat.map = initialTex
        screenMat.emissiveMap = initialTex
        this.monitors.push({
          agentId: agent.id,
          mesh: station.statusScreen,
          screenMat,
          lastKey: `off:${this.locale}`,
        })
        for (const screen of [station.statusScreen, station.sideScreen]) {
          screen.userData.agentId = agent.id
          this.clickableMeshes.push(screen)
        }
      }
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
