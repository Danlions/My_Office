import { MCP_SERVERS } from './mcpServers'

export interface Rect2D {
  id: string
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface Point2D {
  x: number
  z: number
}

export interface WallSegmentSpec {
  id: string
  from: [number, number]
  to: [number, number]
  height: number
  thickness?: number
  kind: 'wall' | 'glass'
  panels?: number
}

export interface MeetingSeatSpec {
  x: number
  z: number
  facing: number
  row: 'north' | 'south'
}

export interface AgentRoomRouteSpec {
  roomId: string
  /** Exact interior room bounds (walls/glass borders) for unambiguous zone detection */
  roomBounds: Rect2D
  desk: Point2D
  chair: Point2D
  readySpot: Point2D
  doneSpot: Point2D
  /** Vertical aisle X inside the room leading straight to the doorway */
  roomAisleX: number
  /** Horizontal aisle Z in front of desks (clear of readySpot & doneSpot) */
  frontAisleZ: number
  /** Horizontal aisle Z behind chairs */
  backAisleZ: number
  /** Point just inside the room doorway */
  doorInside: Point2D
  /** Point just outside the room doorway in the corridor */
  doorOutside: Point2D
  /** Room band: 'north' (Orchestrator), 'middle' (E-W main corridor), 'south' (South corridor + central spine) */
  band: 'north' | 'middle' | 'south'
}

/** Global building footprint (1 unit = 1 meter): 44m x 28m */
export const OFFICE_BOUNDS = {
  width: 44,
  depth: 28,
  minX: -22,
  maxX: 22,
  minZ: -14,
  maxZ: 14,
} as const

/** Physical agent collision metrics (in meters) */
export const AGENT_RADIUS = 0.32
export const MIN_AGENT_SEPARATION = 0.78
export const PREFERRED_AGENT_SEPARATION = 0.98

/** Directional corridor lanes (separated by >= 0.9m to prevent head-on conflicts) */
export const CORRIDOR_LANES = {
  /** Westbound traffic (-X) inside the 2.8m-wide North E-W main corridor (Z = -5.2 .. -2.4) */
  westboundZ: -4.25,
  /** Eastbound traffic (+X) inside the 2.8m-wide North E-W main corridor */
  eastboundZ: -3.35,
  /** Northbound traffic (-Z) inside the 3.2m-wide Central N-S spine (X = -1.6 .. +1.6) */
  northboundX: 0.6,
  /** Southbound traffic (+Z) inside the 3.2m-wide Central N-S spine */
  southboundX: -0.6,
  /** Westbound traffic (-X) inside the 2.4m-wide South E-W corridor (Z = +4.6 .. +7.0) */
  southWestboundZ: 5.35,
  /** Eastbound traffic (+X) inside the 2.4m-wide South E-W corridor */
  southEastboundZ: 6.25,
} as const

/** Main Meeting Room (-22..-8.0, -14..-5.2) navigation landmarks */
export const MEETING_NAV = {
  doorOutside: { x: -9.5, z: -4.25 } as Point2D,
  doorInside: { x: -9.5, z: -6.15 } as Point2D,
  northAisleZ: -12.65,
  southAisleZ: -6.4,
  eastAisleX: -9.85,
  /** Presentation spots along east showcase area, leaving 1.33m clear lane along eastAisleX (-9.85) */
  presenterSpots: [
    { x: -8.52, z: -10.4, facing: -Math.PI * 0.55 },
    { x: -8.52, z: -8.9, facing: -Math.PI * 0.52 },
  ] as readonly { x: number; z: number; facing: number }[],
} as const

/**
 * 20 executive conference chairs around the Grand Meeting Table (-15.8, -9.6, size 10.4m x 1.5m).
 * Ordered east-to-west (closest to doorway first) with 1.00m center-to-center spacing so all 20
 * offline agents sit neatly with zero overlap and depart smoothly.
 */
const MEETING_COL_XS = [
  -11.3, -12.3, -13.3, -14.3, -15.3, -16.3, -17.3, -18.3, -19.3, -20.3,
] as const

export const MEETING_SEATS: readonly MeetingSeatSpec[] = [
  ...MEETING_COL_XS.map((x) => ({ x, z: -11.15, facing: 0, row: 'north' as const })),
  ...MEETING_COL_XS.map((x) => ({ x, z: -8.05, facing: Math.PI, row: 'south' as const })),
]

function makeMiddleRoute(
  roomId: string,
  minX: number,
  maxX: number,
  deskX: number,
  roomAisleX: number,
  doorX: number,
): AgentRoomRouteSpec {
  return {
    roomId,
    roomBounds: { id: roomId, minX, maxX, minZ: -2.4, maxZ: 4.6 },
    desk: { x: deskX, z: 1.6 },
    chair: { x: deskX, z: 2.68 },
    readySpot: { x: deskX, z: -1.4 },
    doneSpot: { x: deskX, z: 0.3 },
    roomAisleX,
    frontAisleZ: -0.55,
    backAisleZ: 3.8,
    doorInside: { x: doorX, z: -1.5 },
    doorOutside: { x: doorX, z: CORRIDOR_LANES.eastboundZ },
    band: 'middle',
  }
}

function makeSouthRoute(
  roomId: string,
  minX: number,
  maxX: number,
  deskX: number,
  roomAisleX: number,
  doorX: number,
): AgentRoomRouteSpec {
  return {
    roomId,
    roomBounds: { id: roomId, minX, maxX, minZ: 7.0, maxZ: 14.0 },
    desk: { x: deskX, z: 10.6 },
    chair: { x: deskX, z: 11.68 },
    readySpot: { x: deskX, z: 7.95 },
    doneSpot: { x: deskX, z: 9.65 },
    roomAisleX,
    frontAisleZ: 8.8,
    backAisleZ: 12.85,
    doorInside: { x: doorX, z: 7.95 },
    doorOutside: { x: doorX, z: CORRIDOR_LANES.southEastboundZ },
    band: 'south',
  }
}

/** Exact routing & workstation layout for all 20 agents across Orchestrator + 9 multi-agent teams */
export const AGENT_ROOM_ROUTES: Record<string, AgentRoomRouteSpec> = {
  // Executive Command Suite (-8.0..-1.0, -14.0..-5.2)
  orchestrator: {
    roomId: 'orchestrator-suite',
    roomBounds: { id: 'orchestrator-suite', minX: -8.0, maxX: -1.0, minZ: -14.0, maxZ: -5.2 },
    desk: { x: -5.0, z: -10.2 },
    chair: { x: -5.0, z: -8.9 },
    readySpot: { x: -3.2, z: -8.1 },
    doneSpot: { x: -3.8, z: -6.9 },
    roomAisleX: -2.1,
    frontAisleZ: -7.2,
    backAisleZ: -7.2,
    doorInside: { x: -2.1, z: -6.2 },
    doorOutside: { x: -2.1, z: CORRIDOR_LANES.westboundZ },
    band: 'north',
  },

  // 1. Tim VideoProducer (3 agents) — West Middle (-22.0..-14.0)
  'video-editor': makeMiddleRoute('team-video', -22.0, -14.0, -20.2, -14.85, -14.85),
  'video-colorist': makeMiddleRoute('team-video', -22.0, -14.0, -18.3, -14.85, -14.85),
  'video-motion': makeMiddleRoute('team-video', -22.0, -14.0, -16.4, -14.85, -14.85),

  // 2. Tim Script & Technical Writer (2 agents) — Middle West-Center (-14.0..-7.8)
  'script-trend': makeMiddleRoute('team-script', -14.0, -7.8, -12.35, -8.7, -8.7),
  'script-writer': makeMiddleRoute('team-script', -14.0, -7.8, -10.35, -8.7, -8.7),

  // 3. Team Design (2 agents) — Middle Center-West (-7.8..-1.6)
  'design-3d': makeMiddleRoute('team-design', -7.8, -1.6, -6.15, -2.5, -2.5),
  'design-visual': makeMiddleRoute('team-design', -7.8, -1.6, -4.15, -2.5, -2.5),

  // 4. Tim Programmer Software (2 agents) — Middle Center-East (+1.6..+8.4)
  'dev-coder': makeMiddleRoute('team-dev', 1.6, 8.4, 4.35, 2.5, 2.5),
  'dev-debugger': makeMiddleRoute('team-dev', 1.6, 8.4, 6.45, 2.5, 2.5),

  // 5. Tim Research (2 agents) — Middle East-Center (+8.4..+15.2)
  'research-analyst': makeMiddleRoute('team-research', 8.4, 15.2, 11.15, 9.3, 9.3),
  'research-synth': makeMiddleRoute('team-research', 8.4, 15.2, 13.25, 9.3, 9.3),

  // 6. Tim Reviewer (2 agents) — Middle East (+15.2..+22.0)
  'reviewer-qa': makeMiddleRoute('team-reviewer', 15.2, 22.0, 17.95, 16.1, 16.1),
  'reviewer-ux': makeMiddleRoute('team-reviewer', 15.2, 22.0, 20.05, 16.1, 16.1),

  // 7. Tim Report (2 agents) — South West (-22.0..-13.6)
  'report-analyst': makeSouthRoute('team-report', -22.0, -13.6, -18.8, -14.55, -14.55),
  'report-template': makeSouthRoute('team-report', -22.0, -13.6, -16.6, -14.55, -14.55),

  // 8. Tim Deploy & Git (2 agents) — South West-Center (-13.6..-5.6)
  'deploy-git': makeSouthRoute('team-deploy', -13.6, -5.6, -11.0, -6.6, -6.6),
  'deploy-ops': makeSouthRoute('team-deploy', -13.6, -5.6, -8.8, -6.6, -6.6),

  // 9. Tim Security (2 agents) — South East-Center (+5.6..+13.6)
  'sec-auditor': makeSouthRoute('team-security', 5.6, 13.6, 8.8, 6.6, 6.6),
  'sec-compliance': makeSouthRoute('team-security', 5.6, 13.6, 11.0, 6.6, 6.6),
}

/** Architectural walls & glass partitions (single source of truth for 3D scene & collision boxes) */
export const ARCHITECTURAL_SEGMENTS: readonly WallSegmentSpec[] = [
  // Outer perimeter cutaway walls (44m x 28m)
  { id: 'outer_wall_north', from: [-22, -14], to: [22, -14], height: 3.3, thickness: 0.24, kind: 'wall' },
  { id: 'outer_wall_west', from: [-22, -14], to: [-22, 14], height: 3.3, thickness: 0.24, kind: 'wall' },
  { id: 'outer_wall_south_west', from: [-22, 14], to: [-2.4, 14], height: 1.15, thickness: 0.24, kind: 'wall' },
  { id: 'outer_wall_south_east', from: [2.4, 14], to: [22, 14], height: 0.8, thickness: 0.24, kind: 'wall' },
  { id: 'outer_wall_east', from: [22, -14], to: [22, 14], height: 0.95, thickness: 0.24, kind: 'wall' },

  // North band vertical dividers (Z = -14.0 .. -5.2)
  { id: 'div_meeting_orch', from: [-8.0, -14], to: [-8.0, -5.2], height: 2.9, kind: 'glass', panels: 4 },
  { id: 'div_orch_pantry', from: [-1.0, -14], to: [-1.0, -5.2], height: 2.9, kind: 'glass', panels: 4 },
  { id: 'div_pantry_auditorium', from: [6.5, -14], to: [6.5, -5.2], height: 3.1, thickness: 0.22, kind: 'wall' },

  // North band south glass facade along Main E-W Corridor (Z = -5.2)
  { id: 'meeting_glass_south_w', from: [-22, -5.2], to: [-10.45, -5.2], height: 2.9, kind: 'glass', panels: 5 },
  { id: 'meeting_glass_south_e', from: [-8.55, -5.2], to: [-8.0, -5.2], height: 2.9, kind: 'glass', panels: 1 },
  { id: 'orch_glass_south_w', from: [-8.0, -5.2], to: [-3.0, -5.2], height: 2.9, kind: 'glass', panels: 3 },
  { id: 'orch_glass_south_e', from: [-1.2, -5.2], to: [-1.0, -5.2], height: 2.9, kind: 'glass', panels: 1 },
  { id: 'pantry_glass_south_w', from: [-1.0, -5.2], to: [1.2, -5.2], height: 2.9, kind: 'glass', panels: 1 },
  { id: 'pantry_glass_south_e', from: [4.2, -5.2], to: [6.5, -5.2], height: 2.9, kind: 'glass', panels: 1 },
  { id: 'aud_glass_south_w', from: [6.5, -5.2], to: [7.4, -5.2], height: 2.9, kind: 'glass', panels: 1 },
  { id: 'aud_glass_south_e', from: [9.6, -5.2], to: [22.0, -5.2], height: 2.9, kind: 'glass', panels: 5 },

  // Middle band north glass facade along Main E-W Corridor (Z = -2.4)
  { id: 'video_glass_north_w', from: [-22.0, -2.4], to: [-15.7, -2.4], height: 2.8, kind: 'glass', panels: 3 },
  { id: 'script_glass_north_w', from: [-14.0, -2.4], to: [-9.55, -2.4], height: 2.8, kind: 'glass', panels: 2 },
  { id: 'design_glass_north_w', from: [-7.8, -2.4], to: [-3.35, -2.4], height: 2.8, kind: 'glass', panels: 2 },
  { id: 'dev_glass_north_e', from: [3.35, -2.4], to: [8.4, -2.4], height: 2.8, kind: 'glass', panels: 2 },
  { id: 'research_glass_north_e', from: [10.15, -2.4], to: [15.2, -2.4], height: 2.8, kind: 'glass', panels: 2 },
  { id: 'reviewer_glass_north_e', from: [16.95, -2.4], to: [22.0, -2.4], height: 2.8, kind: 'glass', panels: 2 },

  // Middle band vertical dividers (Z = -2.4 .. +4.6)
  { id: 'div_video_script', from: [-14.0, -2.4], to: [-14.0, 4.6], height: 2.8, kind: 'glass', panels: 3 },
  { id: 'div_script_design', from: [-7.8, -2.4], to: [-7.8, 4.6], height: 2.8, kind: 'glass', panels: 3 },
  { id: 'div_design_spine', from: [-1.6, -2.4], to: [-1.6, 4.6], height: 2.8, kind: 'glass', panels: 3 },
  { id: 'div_spine_dev', from: [1.6, -2.4], to: [1.6, 4.6], height: 2.8, kind: 'glass', panels: 3 },
  { id: 'div_dev_research', from: [8.4, -2.4], to: [8.4, 4.6], height: 2.8, kind: 'glass', panels: 3 },
  { id: 'div_research_reviewer', from: [15.2, -2.4], to: [15.2, 4.6], height: 2.8, kind: 'glass', panels: 3 },

  // Middle band south divider along South Corridor (Z = +4.6)
  { id: 'mid_wall_south_w', from: [-22.0, 4.6], to: [-1.6, 4.6], height: 2.2, thickness: 0.18, kind: 'wall' },
  { id: 'mid_wall_south_e', from: [1.6, 4.6], to: [22.0, 4.6], height: 2.2, thickness: 0.18, kind: 'wall' },

  // South band north glass facade along South Corridor (Z = +7.0)
  { id: 'report_glass_north_w', from: [-22.0, 7.0], to: [-15.45, 7.0], height: 2.7, kind: 'glass', panels: 3 },
  { id: 'deploy_glass_north_w', from: [-13.6, 7.0], to: [-7.5, 7.0], height: 2.7, kind: 'glass', panels: 3 },
  { id: 'security_glass_north_e', from: [7.5, 7.0], to: [13.6, 7.0], height: 2.7, kind: 'glass', panels: 3 },
  { id: 'server_glass_north_e', from: [15.5, 7.0], to: [22.0, 7.0], height: 2.7, kind: 'glass', panels: 3 },

  // South band vertical dividers (Z = +7.0 .. +14.0)
  { id: 'div_report_deploy', from: [-13.6, 7.0], to: [-13.6, 14.0], height: 2.7, kind: 'glass', panels: 3 },
  { id: 'div_deploy_lobby', from: [-5.6, 7.0], to: [-5.6, 14.0], height: 2.7, kind: 'glass', panels: 3 },
  { id: 'div_lobby_security', from: [5.6, 7.0], to: [5.6, 14.0], height: 2.7, kind: 'glass', panels: 3 },
  { id: 'div_security_server', from: [13.6, 7.0], to: [13.6, 14.0], height: 2.7, kind: 'glass', panels: 3 },
]

function segmentToRect(seg: WallSegmentSpec): Rect2D {
  const half = (seg.thickness ?? 0.1) / 2
  return {
    id: seg.id,
    minX: Math.min(seg.from[0], seg.to[0]) - half,
    maxX: Math.max(seg.from[0], seg.to[0]) + half,
    minZ: Math.min(seg.from[1], seg.to[1]) - half,
    maxZ: Math.max(seg.from[1], seg.to[1]) + half,
  }
}

function buildAgentDeskObstacles(): Rect2D[] {
  const out: Rect2D[] = []
  for (const [id, route] of Object.entries(AGENT_ROOM_ROUTES)) {
    const isLead = id === 'orchestrator'
    const halfW = isLead ? 1.2 : 0.76
    const halfD = isLead ? 0.56 : 0.43
    out.push({
      id: `desk_${id}`,
      minX: route.desk.x - halfW,
      maxX: route.desk.x + halfW,
      minZ: route.desk.z - halfD,
      maxZ: route.desk.z + halfD,
    })
  }
  return out
}

function buildMcpRackObstacles(): Rect2D[] {
  return MCP_SERVERS.map((server) => ({
    id: `rack_${server.id}`,
    minX: server.position.x - 0.46,
    maxX: server.position.x + 0.46,
    minZ: server.position.z - 0.4,
    maxZ: server.position.z + 0.4,
  }))
}

/** Solid furniture collision footprints (tables, desks, counters, sofas, racks, stage) */
export const FURNITURE_OBSTACLES: readonly Rect2D[] = [
  // Grand 20-seat Meeting Table (-15.8, -9.6, size 10.4m x 1.5m)
  { id: 'meeting_table', minX: -21.0, maxX: -10.6, minZ: -10.35, maxZ: -8.85 },
  // Orchestrator briefing corner
  { id: 'orch_briefing_table', minX: -3.2, maxX: -1.8, minZ: -12.5, maxZ: -11.1 },
  // Pantry fixtures
  { id: 'pantry_north_bar', minX: -0.5, maxX: 5.8, minZ: -13.8, maxZ: -12.7 },
  { id: 'pantry_island', minX: 1.2, maxX: 4.0, minZ: -9.9, maxZ: -8.6 },
  // Auditorium stage & audience rows
  { id: 'auditorium_stage', minX: 8.6, maxX: 21.0, minZ: -13.6, maxZ: -11.5 },
  { id: 'auditorium_seats', minX: 9.8, maxX: 19.6, minZ: -10.2, maxZ: -6.4 },
  // Specialist room architectural fixtures placed neatly along perimeter walls
  { id: 'archive_team_report', minX: -21.8, maxX: -20.8, minZ: 8.2, maxZ: 12.8 },
  // Lobby reception & guest lounge (south of Z = +9.8 so South Corridor Z = +4.6..+7.0 is completely clear)
  { id: 'lobby_reception', minX: 0.7, maxX: 4.3, minZ: 10.5, maxZ: 12.3 },
  { id: 'lobby_lounge', minX: -4.8, maxX: -1.4, minZ: 10.2, maxZ: 12.8 },
  // All 20 agent desks
  ...buildAgentDeskObstacles(),
  // All 6 MCP server racks in Ruangan Server
  ...buildMcpRackObstacles(),
]

/** Complete list of static solid obstacles (walls + glass partitions + furniture + racks) */
export const OBSTACLE_BOXES: readonly Rect2D[] = [
  ...ARCHITECTURAL_SEGMENTS.map(segmentToRect),
  ...FURNITURE_OBSTACLES,
]
