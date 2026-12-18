import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { MCP_SERVERS } from '../data/mcpServers'
import {
  AGENT_ROOM_ROUTES,
  ARCHITECTURAL_SEGMENTS,
  OFFICE_BOUNDS,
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
  buildBeanbagLounge,
  buildBookshelf,
  buildBriefingCorner,
  buildCorporateReception,
  buildElevatorBank,
  buildFridge,
  buildGalonDispenser,
  buildGlassPartition,
  buildInstancedChairs,
  buildLargeMeetingTable,
  buildLoftGlassRailing,
  buildLoftWindowWall,
  buildMcpServerRack,
  buildMcpTelemetryBoard,
  buildOfficeChair,
  buildPantryCounter,
  buildPantryIsland,
  buildPlant,
  buildPrinterStation,
  buildResearchPinboard,
  buildServerRoomExtras,
  buildStudioKeyLight,
  buildTimelineSideMonitor,
  buildWall,
  buildWallProps,
  buildWoodSlatWallWithTv,
  createOfficeMaterials,
  disposeRoundedGeometryCache,
  makeRoundedMesh,
  type ChairPlacement,
  type McpRackHandle,
  type PaletteMaterials,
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
    const specialistChairPlacements: ChairPlacement[] = []
    options.agents.forEach((agent, index) => {
      this.buildAgentDeskAndCharacter(agent, index, specialistChairPlacements)
    })
    if (specialistChairPlacements.length > 0) {
      this.scene.add(
        buildInstancedChairs(
          this.mats,
          this.mats.chairFabric,
          specialistChairPlacements,
          'specialist_desk_chairs_instanced',
        ),
      )
    }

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
    // 44m x 28m architectural base plinth & warm European oak parquet main floor
    const plinth = makeRoundedMesh(
      OFFICE_BOUNDS.width + 0.6,
      0.3,
      OFFICE_BOUNDS.depth + 0.6,
      this.mats.charcoal,
      0.04,
      false,
      true,
      'office_plinth',
    )
    plinth.position.set(0, -0.16, 0)
    this.scene.add(plinth)

    this.addFloorZone(
      'workspace_concrete_floor',
      OFFICE_BOUNDS.width,
      OFFICE_BOUNDS.depth,
      0,
      0,
      0,
      new THREE.MeshStandardMaterial({ map: concreteFloorTexture([22, 14]), roughness: 0.46, metalness: 0.03 }),
    )

    // Warm European oak parquet in Executive Meeting, Orchestrator & Research/Library zones
    this.addFloorZone(
      'north_west_oak_floor',
      21.0,
      8.8,
      -11.5,
      -9.6,
      0.004,
      new THREE.MeshStandardMaterial({ map: woodFloorTexture([7, 3]), roughness: 0.52 }),
    )
    this.addFloorZone(
      'research_oak_floor',
      6.8,
      7.0,
      11.8,
      1.1,
      0.004,
      new THREE.MeshStandardMaterial({ map: woodFloorTexture([3, 3]), roughness: 0.52 }),
    )

    // Lobby & Reception polished light marble floor (-5.6..+5.6, +7.0..+14.0)
    this.addFloorZone(
      'lobby_marble_floor',
      11.2,
      7.0,
      0,
      10.5,
      0.005,
      new THREE.MeshStandardMaterial({ map: marbleFloorTexture([5, 3]), roughness: 0.24, metalness: 0.06 }),
    )

    // Auditorium stone/marble floor (+6.5..+22.0, -14.0..-5.2)
    this.addFloorZone(
      'auditorium_marble_floor',
      15.5,
      8.8,
      14.25,
      -9.6,
      0.005,
      new THREE.MeshStandardMaterial({ map: marbleFloorTexture([6, 4]), roughness: 0.28, metalness: 0.05 }),
    )

    // Pantry terrazzo stone tile floor (-1.0..+6.5, -14.0..-5.2)
    this.addFloorZone(
      'pantry_tile_floor',
      7.5,
      8.8,
      2.75,
      -9.6,
      0.005,
      new THREE.MeshStandardMaterial({ map: pantryTileTexture([4, 5]), roughness: 0.36 }),
    )

    // Ruangan Server MCP anti-static technical raised tile floor (+13.6..+22.0, +7.0..+14.0)
    this.addFloorZone(
      'server_room_floor',
      8.4,
      7.0,
      17.8,
      10.5,
      0.006,
      new THREE.MeshStandardMaterial({ map: serverFloorTexture([5, 4]), roughness: 0.34, metalness: 0.16 }),
    )

    // Executive architectural carpets
    this.addFloorZone(
      'meeting_carpet',
      12.4,
      6.4,
      -15.1,
      -9.6,
      0.006,
      new THREE.MeshStandardMaterial({ map: rugTexture('#44546a', [6, 3]), roughness: 0.92 }),
    )
    this.addFloorZone(
      'orchestrator_carpet',
      5.6,
      6.2,
      -4.5,
      -9.6,
      0.006,
      new THREE.MeshStandardMaterial({ map: rugTexture('#3a5a4f', [3, 3]), roughness: 0.9 }),
    )
    this.addFloorZone(
      'security_carpet',
      6.8,
      5.6,
      9.6,
      10.5,
      0.006,
      new THREE.MeshStandardMaterial({ map: rugTexture('#3f4e5d', [3, 3]), roughness: 0.9 }),
    )

    // Build perimeter walls with Industrial Loft steel-grid windows (N/W) & sleek glass railings (S/E),
    // and interior partitions directly from ARCHITECTURAL_SEGMENTS
    for (const seg of ARCHITECTURAL_SEGMENTS) {
      if (seg.id === 'outer_wall_north') {
        this.scene.add(buildLoftWindowWall(seg.from, seg.to, seg.height, this.mats, this.windowGlassMat, 8))
      } else if (seg.id === 'outer_wall_west') {
        this.scene.add(buildLoftWindowWall(seg.from, seg.to, seg.height, this.mats, this.windowGlassMat, 5))
      } else if (
        seg.id === 'outer_wall_south_west' ||
        seg.id === 'outer_wall_south_east' ||
        seg.id === 'outer_wall_east'
      ) {
        this.scene.add(buildLoftGlassRailing(seg.from, seg.to, this.mats))
      } else if (seg.kind === 'wall') {
        this.scene.add(
          buildWall(
            seg.from,
            seg.to,
            seg.height,
            this.wallMat,
            this.wallCapMat,
            seg.thickness ?? 0.24,
            seg.id,
          ),
        )
      } else {
        this.scene.add(
          buildGlassPartition(seg.from, seg.to, seg.height, this.mats, seg.panels ?? 3, seg.id),
        )
      }
    }

    // Architectural navy accent feature panel behind Meeting Room board
    const meetingAccent = makeRoundedMesh(13.6, 3.2, 0.08, this.mats.slateNavy, 0.01, false, true)
    meetingAccent.position.set(-15.0, 1.6, -13.86)
    this.scene.add(meetingAccent)

    // 1. Main Meeting Room (20 seats + Wood Slat TV Wall!)
    this.scene.add(buildLargeMeetingTable(this.mats))
    const slatTvWall = buildWoodSlatWallWithTv(this.mats)
    slatTvWall.position.set(-21.75, 0, -9.6)
    this.scene.add(slatTvWall)

    // 2. Orchestrator Suite
    const briefingCorner = buildBriefingCorner(this.mats)
    briefingCorner.position.set(-2.5, 0, -11.8)
    this.scene.add(briefingCorner)

    const orchShelf = buildBookshelf(this.mats, Math.PI / 2)
    orchShelf.position.set(-7.6, 0, -10.2)
    this.scene.add(orchShelf)

    // 3. Pantry / Coffee Bar & Loft Elevator
    const pantryCounter = buildPantryCounter(this.mats)
    pantryCounter.position.set(2.5, 0, -13.35)
    this.scene.add(pantryCounter)

    const fridge = buildFridge(this.mats)
    fridge.position.set(5.3, 0, -13.3)
    this.scene.add(fridge)

    const galon = buildGalonDispenser(this.mats)
    galon.position.set(-0.2, 0, -13.35)
    this.scene.add(galon)

    const pantryIsland = buildPantryIsland(this.mats)
    pantryIsland.position.set(2.6, 0, -9.2)
    this.scene.add(pantryIsland)

    const elevator = buildElevatorBank(this.mats)
    elevator.position.set(7.9, 0, -13.72)
    this.scene.add(elevator)

    // 4. Auditorium / Town Hall
    this.scene.add(buildAuditorium(this.mats))

    // 5. Tim VideoProducer Studio Softbox Key Light (inside lampsGroup so Hide Lampu hides it too!)
    const studioLight = buildStudioKeyLight(this.mats)
    studioLight.position.set(-21.3, 0, -1.6)
    this.lampsGroup.add(studioLight)

    // 6. Research & Library Pinboard + Bookshelves
    const pinboard = buildResearchPinboard(this.mats)
    pinboard.position.set(12.2, 1.48, 4.44)
    this.scene.add(pinboard)

    const researchShelf = buildBookshelf(this.mats, -Math.PI / 2)
    researchShelf.position.set(14.8, 0, 1.6)
    this.scene.add(researchShelf)

    // 7. Gudang Arsip & File Manager (stacked archive boxes & steel racks) + Printer in Dokumen
    this.scene.add(buildArchiveWarehouseRacks(this.mats))

    const docsPrinter = buildPrinterStation(this.mats)
    docsPrinter.position.set(-7.1, 0, 3.85)
    this.scene.add(docsPrinter)

    // 8. Lobby, Reception & Beanbag Lounge on Woven Rami Rug
    this.scene.add(buildCorporateReception(this.mats))
    this.addFloorZone(
      'beanbag_rami_rug',
      3.8,
      3.1,
      -3.1,
      11.4,
      0.006,
      new THREE.MeshStandardMaterial({ map: rugTexture('#c2ac82', [3, 3]), roughness: 0.94 }),
    )
    const beanbags = buildBeanbagLounge(this.mats)
    beanbags.position.set(-3.1, 0, 11.4)
    this.scene.add(beanbags)

    // 9. Ruangan Server (MCP) — 12 interactive Healthy & Error MCP Racks + Extras + Telemetry Board
    for (const mcp of MCP_SERVERS) {
      const status = this.mcpStatuses[mcp.id] ?? mcp.initialStatus
      const rack = buildMcpServerRack(this.mats, mcp.id, status)
      rack.group.position.set(mcp.position.x, 0, mcp.position.z)
      rack.group.rotation.y = mcp.rotationY
      this.scene.add(rack.group)
      this.mcpRacks.set(mcp.id, rack)
      this.clickableMeshes.push(rack.hitbox)
    }
    this.scene.add(buildServerRoomExtras(this.mats))

    const telemetryBoard = buildMcpTelemetryBoard(this.mats)
    telemetryBoard.position.set(21.75, 1.8, 10.6)
    telemetryBoard.rotation.y = -Math.PI / 2
    this.scene.add(telemetryBoard)

    // Shared wall props (Meeting Whiteboard, Pantry Clock, Executive Art)
    this.scene.add(buildWallProps(this.mats))

    // Architectural corner plants placed cleanly outside all walkways
    const plantCoords: [number, number, number][] = [
      [-21.2, -13.1, 1.1],
      [-8.5, -13.1, 0.95],
      [-1.5, -13.1, 0.95],
      [7.2, -13.1, 1.05],
      [-4.9, 13.1, 1.05],
      [4.9, 13.1, 1.05],
    ]
    for (const [px, pz, scale] of plantCoords) {
      const plant = buildPlant(this.mats, scale)
      plant.position.set(px, 0, pz)
      this.scene.add(plant)
    }

    // Linear Architectural Ceiling LED Light Bars (inside lampsGroup so Hide Lampu hides them cleanly!)
    const linearLights: [number, number, number, number][] = [
      [-15.0, -9.6, 5.2, 0.24], // Meeting Room
      [-4.5, -9.6, 2.8, 0.22],  // Orchestrator Suite
      [2.7, -9.6, 2.6, 0.22],   // Pantry
      [14.4, -9.6, 5.2, 0.24],  // Auditorium
      [-10.5, -3.8, 6.4, 0.2],  // Main Corridor West
      [10.5, -3.8, 6.4, 0.2],   // Main Corridor East
      [-18.2, 1.2, 3.2, 0.22],  // Tim VideoProducer
      [-11.0, 1.2, 2.4, 0.22],  // Tim Script
      [-4.8, 1.2, 2.4, 0.22],   // Team Design
      [5.0, 1.2, 2.4, 0.22],    // Tim Dev
      [11.8, 1.2, 2.4, 0.22],   // Tim Research
      [18.6, 1.2, 2.4, 0.22],   // Tim Reviewer
      [-17.8, 10.5, 2.8, 0.22], // Tim Report
      [-9.6, 10.5, 2.8, 0.22],  // Tim Deploy & Git
      [0.0, 10.5, 3.4, 0.24],   // Lobby
      [9.6, 10.5, 2.8, 0.22],   // Tim Security
      [18.0, 10.5, 3.0, 0.22],  // Ruangan Server MCP
    ]
    // Batch all 17 architectural ceiling LED light bars into single draw calls,
    // each wrapped in a slim charcoal housing so it reads as a luminaire instead of
    // a white slab floating over the floor.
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

    // Performance optimization: Only 2 wide strategic non-shadow evening fill lights (vs 13 PointLights!)
    for (const [px, pz] of [
      [-11.0, 0.0],
      [11.0, 0.0],
    ] as const) {
      const point = new THREE.PointLight('#fff0d6', 1.0, 36, 1.35)
      point.position.set(px, 4.4, pz)
      this.scene.add(point)
      this.eveningFillLights.push(point)
    }
  }

  private buildAgentDeskAndCharacter(
    agent: Agent,
    slotIndex: number,
    specialistChairs: ChairPlacement[],
  ): void {
    this.agentsById.set(agent.id, agent)

    const isLead = agent.id === '00-orchestrator'
    const deskWidth = isLead ? 2.35 : 1.48
    const deskDepth = isLead ? 1.08 : 0.82
    const route = AGENT_ROOM_ROUTES[agent.id]

    const deskGroup = new THREE.Group()
    deskGroup.name = `desk_${agent.id}`
    deskGroup.position.set(agent.desk.x, 0, agent.desk.z)

    const top = makeRoundedMesh(
      deskWidth,
      0.08,
      deskDepth,
      isLead ? this.mats.walnut : this.mats.oak,
      0.025,
      true,
      true,
    )
    top.position.y = 0.78
    deskGroup.add(top)

    const pedestal = makeRoundedMesh(
      0.34,
      0.72,
      deskDepth - 0.12,
      isLead ? this.mats.charcoal : this.mats.drawer,
      0.02,
      false,
      true,
    )
    pedestal.position.set(deskWidth / 2 - 0.2, 0.36, 0)
    deskGroup.add(pedestal)

    const leftLeg = makeRoundedMesh(0.07, 0.72, deskDepth - 0.14, this.mats.charcoal, 0.02, false, true)
    leftLeg.position.set(-deskWidth / 2 + 0.08, 0.36, 0)
    deskGroup.add(leftLeg)

    const keyboard = makeRoundedMesh(0.54, 0.03, 0.2, this.mats.charcoal, 0.01, false, false)
    keyboard.position.set(0, 0.835, 0.18)
    deskGroup.add(keyboard)

    // Main interactive status monitor
    const neck = makeRoundedMesh(0.075, 0.34, 0.075, this.mats.charcoal, 0.01, false, false)
    neck.position.set(0, 0.98, -0.22)
    deskGroup.add(neck)

    const bezelW = isLead ? 1.56 : 1.04
    const bezelH = isLead ? 1.12 : 0.78
    const bezel = makeRoundedMesh(bezelW, bezelH, 0.065, this.mats.charcoal, 0.02, false, false)
    bezel.position.set(0, 1.44, -0.2)
    deskGroup.add(bezel)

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
    deskGroup.add(screen)

    // Signature side monitor for Orchestrator & Video & Motion
    if (agent.id === '00-orchestrator' || agent.id === '06-video-motion') {
      const sideMon = buildTimelineSideMonitor(this.mats)
      sideMon.position.set(isLead ? 0.92 : -0.56, 0.82, -0.16)
      sideMon.rotation.y = isLead ? -0.35 : 0.32
      deskGroup.add(sideMon)
    }

    this.monitors.push({
      agentId: agent.id,
      mesh: screen,
      screenMat,
      lastKey: `off:${this.locale}`,
    })
    this.clickableMeshes.push(screen)

    const chairOffsetZ = route ? route.chair.z - agent.desk.z : 1.08
    if (isLead) {
      const chair = buildOfficeChair(this.mats, this.mats.leatherDark, 0, false)
      chair.position.set(0, 0, chairOffsetZ)
      deskGroup.add(chair)
    } else {
      specialistChairs.push({
        x: agent.desk.x,
        z: agent.desk.z + chairOffsetZ,
        rotationY: 0,
      })
    }

    this.scene.add(deskGroup)

    // Spawn character seated neatly at its assigned Main Meeting Room chair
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
