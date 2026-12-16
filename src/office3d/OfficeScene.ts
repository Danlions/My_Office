import * as THREE from 'three'
import type { Agent, AgentState } from '../domain/types'
import { createMonitorCanvas, drawMonitor } from './monitorTexture'

export interface OfficeSceneOptions {
  container: HTMLElement
  agents: Agent[]
  onSelectAgent?: (id: string | null) => void
}

interface MonitorHandle {
  agentId: string
  canvas: HTMLCanvasElement
  texture: THREE.CanvasTexture
  mesh: THREE.Mesh
}

export class OfficeScene {
  private readonly container: HTMLElement
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly monitors: MonitorHandle[] = []
  private readonly agentsById = new Map<string, Agent>()
  private readonly raycaster = new THREE.Raycaster()
  private readonly highlight: THREE.Mesh
  private readonly onSelectAgent?: (id: string | null) => void
  private frameId = 0

  constructor(options: OfficeSceneOptions) {
    this.container = options.container
    this.onSelectAgent = options.onSelectAgent
    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#0b1020')
    this.scene.fog = new THREE.Fog('#0b1020', 24, 48)

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
    this.camera.position.set(0, 8, 11)
    this.camera.lookAt(0, 1, 0)

    this.highlight = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.6, 48),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    )
    this.highlight.rotation.x = -Math.PI / 2
    this.highlight.position.y = 0.02
    this.highlight.visible = false
    this.scene.add(this.highlight)

    this.buildRoom()
    for (const agent of options.agents) this.buildDesk(agent)

    this.handleResize()
    window.addEventListener('resize', this.handleResize)
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown)

    const renderLoop = () => {
      this.renderer.render(this.scene, this.camera)
      this.frameId = requestAnimationFrame(renderLoop)
    }
    this.frameId = requestAnimationFrame(renderLoop)
  }

  update(states: Record<string, AgentState>): void {
    for (const monitor of this.monitors) {
      const state = states[monitor.agentId]
      if (!state) continue
      drawMonitor(monitor.canvas, state)
      monitor.texture.needsUpdate = true
    }
  }

  selectAgent(id: string | null): void {
    const agent = id ? this.agentsById.get(id) : undefined
    if (!agent) {
      this.highlight.visible = false
      return
    }
    this.highlight.position.set(agent.desk.x, 0.02, agent.desk.z)
    this.highlight.visible = true
  }

  private handlePointerDown = (event: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera)
    const hits = this.raycaster.intersectObjects(this.monitors.map((m) => m.mesh), false)
    const hit = hits[0]
    const agentId = hit ? (hit.object.userData.agentId as string) : null
    this.onSelectAgent?.(agentId)
  }

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight
    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private buildRoom(): void {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 9),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.95 }),
    )
    floor.rotation.x = -Math.PI / 2
    this.scene.add(floor)

    const grid = new THREE.GridHelper(12, 12, 0x334155, 0x263248)
    grid.position.y = 0.006
    this.scene.add(grid)

    const wallMaterial = new THREE.MeshStandardMaterial({
      color: '#1c2740',
      roughness: 0.9,
      side: THREE.DoubleSide,
    })

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), wallMaterial)
    backWall.position.set(0, 2.5, -4.5)
    this.scene.add(backWall)

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), wallMaterial)
    leftWall.position.set(-6, 2.5, 0)
    leftWall.rotation.y = Math.PI / 2
    this.scene.add(leftWall)

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), wallMaterial)
    rightWall.position.set(6, 2.5, 0)
    rightWall.rotation.y = -Math.PI / 2
    this.scene.add(rightWall)

    const windowMaterial = new THREE.MeshBasicMaterial({ color: '#0e7490' })
    for (const x of [-3.6, 0, 3.6]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5), windowMaterial)
      panel.position.set(x, 3.2, -4.49)
      this.scene.add(panel)
    }

    const hemi = new THREE.HemisphereLight('#bfdbfe', '#0f172a', 1.2)
    this.scene.add(hemi)

    const sun = new THREE.DirectionalLight('#ffffff', 2.2)
    sun.position.set(5, 10, 7)
    this.scene.add(sun)
  }

  private buildDesk(agent: Agent): void {
    this.agentsById.set(agent.id, agent)
    const group = new THREE.Group()
    group.position.set(agent.desk.x, 0, agent.desk.z)

    const topMaterial = new THREE.MeshStandardMaterial({ color: '#8b5e3c', roughness: 0.8 })
    const metalMaterial = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.4 })
    const darkMaterial = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.7 })
    const chairMaterial = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 })

    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.15), topMaterial)
    top.position.y = 0.86
    group.add(top)

    const legGeometry = new THREE.BoxGeometry(0.1, 0.8, 0.1)
    const legs = [
      [-1, -0.48],
      [1, -0.48],
      [-1, 0.48],
      [1, 0.48],
    ] as const
    for (const [lx, lz] of legs) {
      const leg = new THREE.Mesh(legGeometry, metalMaterial)
      leg.position.set(lx, 0.4, lz)
      group.add(leg)
    }

    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.3), darkMaterial)
    keyboard.position.set(0, 0.94, 0.26)
    group.add(keyboard)

    const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.3), darkMaterial)
    standBase.position.set(0, 0.95, -0.28)
    group.add(standBase)

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.1), darkMaterial)
    neck.position.set(0, 1.2, -0.32)
    group.add(neck)

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.24, 0.08), darkMaterial)
    bezel.position.set(0, 1.8, -0.3)
    group.add(bezel)

    const canvas = createMonitorCanvas()
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.125),
      new THREE.MeshBasicMaterial({ map: texture }),
    )
    screen.position.set(0, 1.8, -0.255)
    screen.userData.agentId = agent.id
    group.add(screen)
    this.monitors.push({ agentId: agent.id, canvas, texture, mesh: screen })

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.75), chairMaterial)
    seat.position.set(0, 0.5, 1.2)
    group.add(seat)

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.1), chairMaterial)
    backrest.position.set(0, 0.9, 1.55)
    group.add(backrest)

    const chairPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), metalMaterial)
    chairPost.position.set(0, 0.25, 1.2)
    group.add(chairPost)

    this.scene.add(group)
  }

  dispose(): void {
    cancelAnimationFrame(this.frameId)
    window.removeEventListener('resize', this.handleResize)
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown)
    for (const monitor of this.monitors) monitor.texture.dispose()
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(material)) material.forEach((m) => m.dispose())
      else if (material) material.dispose()
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
